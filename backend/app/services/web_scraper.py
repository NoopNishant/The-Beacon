from __future__ import annotations

import logging
from typing import Literal
from urllib.parse import urlparse

import httpx

from app.config import settings
from app.schemas import SearchPreviewResponse, SearchResultItem

logger = logging.getLogger(__name__)

BROWSER_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/128.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


def _domain_from_url(url: str) -> str:
    try:
        return urlparse(url).hostname or "web"
    except Exception:
        return "web"


def _is_pdf_url(url: str, content_type: str = "") -> bool:
    return "application/pdf" in content_type.lower() or url.lower().split("?")[0].endswith(".pdf")


async def _search_duckduckgo(query: str, max_results: int = 4) -> list[dict[str, str]]:
    try:
        from duckduckgo_search import DDGS  # type: ignore

        results: list[dict[str, str]] = []
        with DDGS() as ddgs:
            for item in ddgs.text(query, max_results=max_results):
                results.append(
                    {
                        "title": item.get("title", "Untitled"),
                        "url": item.get("href", ""),
                        "snippet": item.get("body", ""),
                    }
                )
        return [r for r in results if r["url"]]
    except Exception as exc:
        logger.warning("duckduckgo_search failed (%s)", exc)
        return []


async def _search_tavily(query: str, max_results: int = 4) -> list[dict[str, str]]:
    if not settings.tavily_api_key:
        return []
    async with httpx.AsyncClient(timeout=20.0, verify=settings.ssl_verify) as client:
        resp = await client.post(
            "https://api.tavily.com/search",
            json={
                "api_key": settings.tavily_api_key,
                "query": query,
                "max_results": max_results,
            },
        )
        resp.raise_for_status()
        data = resp.json()
        return [
            {
                "title": r.get("title", "Untitled"),
                "url": r.get("url", ""),
                "snippet": r.get("content", ""),
            }
            for r in data.get("results", [])
            if r.get("url")
        ]


async def _search_serper(query: str, max_results: int = 4) -> list[dict[str, str]]:
    if not settings.serper_api_key:
        return []
    async with httpx.AsyncClient(timeout=20.0, verify=settings.ssl_verify) as client:
        resp = await client.post(
            "https://google.serper.dev/search",
            headers={"X-API-KEY": settings.serper_api_key, "Content-Type": "application/json"},
            json={"q": query, "num": max_results},
        )
        resp.raise_for_status()
        data = resp.json()
        return [
            {
                "title": r.get("title", "Untitled"),
                "url": r.get("link", ""),
                "snippet": r.get("snippet", ""),
            }
            for r in data.get("organic", [])
            if r.get("link")
        ]


async def discover_resources(
    topics: list[str], mode: Literal["pyq", "notes"]
) -> list[SearchResultItem]:
    if not topics:
        return []

    provider = settings.search_provider.lower().strip()
    suffix = (
        '("previous year questions" OR "past exam" OR "solved question paper" OR "important questions")'
        if mode == "pyq"
        else '("lecture notes" OR "study guide" OR "pdf notes" OR "cheat sheet")'
    )

    seen_urls: set[str] = set()
    items: list[SearchResultItem] = []

    for topic in topics[:6]:
        query = f"{topic} {suffix}"
        if provider == "tavily":
            raw_results = await _search_tavily(query, max_results=6)
        elif provider == "serper":
            raw_results = await _search_serper(query, max_results=6)
        else:
            raw_results = await _search_duckduckgo(query, max_results=6)

        for r in raw_results:
            url = r["url"]
            if url in seen_urls:
                continue
            seen_urls.add(url)
            items.append(
                SearchResultItem(
                    title=r["title"],
                    url=url,
                    snippet=r["snippet"][:320],
                    source_domain=_domain_from_url(url),
                    matched_topic=topic,
                    type="pdf" if _is_pdf_url(url) else "web",
                )
            )

    return items


def _extract_pdf_markdown(pdf_bytes: bytes, url: str) -> SearchPreviewResponse:
    domain = _domain_from_url(url)
    try:
        import fitz  # PyMuPDF

        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        pages_md: list[str] = []
        for idx, page in enumerate(doc[:10], start=1):
            text = page.get_text("text").strip()
            if text:
                pages_md.append(f"### Page {idx}\n\n{text}")
        title = (doc.metadata.get("title") or "").strip() or f"PDF Document ({domain})"
        doc.close()
        return SearchPreviewResponse(
            title=title,
            author=None,
            site_name=domain,
            markdown_content="\n\n---\n\n".join(pages_md) or "No extractable text found in PDF.",
            original_url=url,
            fetch_status="ok",
        )
    except Exception as exc:
        logger.warning("PDF extraction failed for %s: %s", url, exc)
        return SearchPreviewResponse(
            title=f"PDF Resource ({domain})",
            author=None,
            site_name=domain,
            markdown_content="",
            original_url=url,
            fetch_status="blocked",
        )


def _extract_html_markdown(html: str, url: str) -> SearchPreviewResponse:
    domain = _domain_from_url(url)
    title = f"Article from {domain}"
    author = None
    site_name = domain
    markdown_content = ""

    try:
        import trafilatura  # type: ignore

        meta = trafilatura.extract_metadata(html)
        if meta:
            if meta.title:
                title = meta.title
            if meta.author:
                author = meta.author
            if meta.sitename:
                site_name = meta.sitename

        extracted = trafilatura.extract(
            html,
            output_format="markdown",
            include_links=False,
            include_tables=True,
        )
        if extracted:
            markdown_content = extracted.strip()
    except Exception as exc:
        logger.warning("Trafilatura extraction failed: %s", exc)

    if not markdown_content:
        try:
            from html.parser import HTMLParser
            import re

            class _TextExtractor(HTMLParser):
                def __init__(self):
                    super().__init__()
                    self.skip = False
                    self.in_title = False
                    self.title_parts: list[str] = []
                    self.chunks: list[str] = []

                def handle_starttag(self, tag, attrs):
                    if tag in {"script", "style", "nav", "footer", "header"}:
                        self.skip = True
                    elif tag == "title":
                        self.in_title = True

                def handle_endtag(self, tag):
                    if tag in {"script", "style", "nav", "footer", "header"}:
                        self.skip = False
                    elif tag == "title":
                        self.in_title = False
                    elif tag in {"p", "h1", "h2", "h3", "li", "div"}:
                        self.chunks.append("\n")

                def handle_data(self, data):
                    if self.in_title:
                        self.title_parts.append(data)
                    elif not self.skip and data.strip():
                        self.chunks.append(data.strip() + " ")

            parser = _TextExtractor()
            parser.feed(html)
            if parser.title_parts:
                title = "".join(parser.title_parts).strip()
            raw_md = re.sub(r"\n{3,}", "\n\n", "".join(parser.chunks)).strip()
            if len(raw_md) > 40:
                markdown_content = raw_md
        except Exception:
            pass

    if not markdown_content:
        try:
            from bs4 import BeautifulSoup  # type: ignore

            soup = BeautifulSoup(html, "html.parser")
            if soup.title and soup.title.string:
                title = soup.title.string.strip()
            for tag in soup(["script", "style", "nav", "footer", "header", "aside"]):
                tag.decompose()
            paragraphs = [
                p.get_text(" ", strip=True)
                for p in soup.find_all(["h1", "h2", "h3", "p", "li"])
                if len(p.get_text(strip=True)) > 25
            ]
            markdown_content = "\n\n".join(paragraphs[:45]).strip()
        except Exception as exc:
            logger.warning("BeautifulSoup fallback failed: %s", exc)

    if not markdown_content:
        try:
            from html.parser import HTMLParser
            import re

            class _TextExtractor(HTMLParser):
                def __init__(self):
                    super().__init__()
                    self.skip = False
                    self.in_title = False
                    self.title_parts: list[str] = []
                    self.chunks: list[str] = []

                def handle_starttag(self, tag, attrs):
                    if tag in {"script", "style", "nav", "footer", "header"}:
                        self.skip = True
                    elif tag == "title":
                        self.in_title = True

                def handle_endtag(self, tag):
                    if tag in {"script", "style", "nav", "footer", "header"}:
                        self.skip = False
                    elif tag == "title":
                        self.in_title = False
                    elif tag in {"p", "h1", "h2", "h3", "li", "div"}:
                        self.chunks.append("\n")

                def handle_data(self, data):
                    if self.in_title:
                        self.title_parts.append(data)
                    elif not self.skip and data.strip():
                        self.chunks.append(data.strip() + " ")

            parser = _TextExtractor()
            parser.feed(html)
            if parser.title_parts:
                title = "".join(parser.title_parts).strip()
            raw_md = re.sub(r"\n{3,}", "\n\n", "".join(parser.chunks)).strip()
            if len(raw_md) > 40:
                markdown_content = raw_md
        except Exception:
            pass

    if not markdown_content:
        return SearchPreviewResponse(
            title=title,
            author=author,
            site_name=site_name,
            markdown_content="",
            original_url=url,
            fetch_status="blocked",
        )

    return SearchPreviewResponse(
        title=title,
        author=author,
        site_name=site_name,
        markdown_content=markdown_content,
        original_url=url,
        fetch_status="ok",
    )


async def fetch_readability_preview(url: str) -> SearchPreviewResponse:
    domain = _domain_from_url(url)
    try:
        async with httpx.AsyncClient(
            timeout=18.0, follow_redirects=True, headers=BROWSER_HEADERS
        ) as client:
            resp = await client.get(url)
            if resp.status_code in {401, 403, 429} or resp.status_code >= 400:
                return SearchPreviewResponse(
                    title=f"Source ({domain})",
                    author=None,
                    site_name=domain,
                    markdown_content="",
                    original_url=url,
                    fetch_status="blocked",
                )

            content_type = resp.headers.get("content-type", "")
            if _is_pdf_url(url, content_type):
                return _extract_pdf_markdown(resp.content, url)

            return _extract_html_markdown(resp.text, url)
    except Exception as exc:
        logger.warning("Preview fetch failed for %s: %s", url, exc)
        return SearchPreviewResponse(
            title=f"Source ({domain})",
            author=None,
            site_name=domain,
            markdown_content="",
            original_url=url,
            fetch_status="blocked",
        )
