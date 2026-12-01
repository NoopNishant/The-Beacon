from __future__ import annotations

import io
import logging
import re
import uuid
from pathlib import Path
from typing import Optional

import cv2
import numpy as np

from app.schemas import CVIngestResponse, DiagramInfo, PageInfo, Region

logger = logging.getLogger(__name__)

MAX_PDF_PAGES = 50
STORAGE_ROOT = Path(__file__).resolve().parent.parent.parent / "storage"
DIAGRAMS_DIR = STORAGE_ROOT / "diagrams"
PAGES_DIR = STORAGE_ROOT / "pages"
ORIGINALS_DIR = STORAGE_ROOT / "originals"
DIAGRAMS_DIR.mkdir(parents=True, exist_ok=True)
PAGES_DIR.mkdir(parents=True, exist_ok=True)
ORIGINALS_DIR.mkdir(parents=True, exist_ok=True)

_EASYOCR_READER = None
_EASYOCR_FAILED = False


def _get_easyocr_reader():
    global _EASYOCR_READER, _EASYOCR_FAILED
    if _EASYOCR_FAILED:
        return None
    if _EASYOCR_READER is None:
        try:
            import easyocr  # type: ignore

            _EASYOCR_READER = easyocr.Reader(["en"], gpu=False, verbose=False)
        except Exception as exc:
            logger.warning("EasyOCR unavailable (%s); will try pytesseract fallback.", exc)
            _EASYOCR_FAILED = True
            return None
    return _EASYOCR_READER


def _run_ocr_on_crop(crop_bgr: np.ndarray) -> tuple[str, float]:
    """Run EasyOCR (with pytesseract fallback) on a cropped region."""
    reader = _get_easyocr_reader()
    if reader is not None:
        try:
            results = reader.readtext(crop_bgr)
            if not results:
                return "", 0.0
            texts = [r[1] for r in results if r[1].strip()]
            confs = [float(r[2]) for r in results if r[1].strip()]
            joined = " ".join(texts).strip()
            avg_conf = round(sum(confs) / len(confs), 2) if confs else 0.0
            return joined, avg_conf
        except Exception as exc:
            logger.warning("EasyOCR inference failed: %s", exc)

    try:
        import pytesseract  # type: ignore

        gray = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2GRAY)
        text = pytesseract.image_to_string(gray).strip()
        return text, 0.82 if text else 0.0
    except Exception:
        return "", 0.0


def _preprocess_and_deskew(image_bgr: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Grayscale, denoise, adaptive threshold, and deskew via minAreaRect."""
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    denoised = cv2.fastNlMeansDenoising(gray, None, h=10, templateWindowSize=7, searchWindowSize=21)
    thresh = cv2.adaptiveThreshold(
        denoised,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY_INV,
        25,
        12,
    )

    coords = np.column_stack(np.where(thresh > 0))
    if len(coords) > 200:
        rect = cv2.minAreaRect(coords)
        angle = rect[-1]
        if angle < -45:
            angle = -(90 + angle)
        else:
            angle = -angle

        if 0.5 < abs(angle) < 15.0:
            h, w = image_bgr.shape[:2]
            center = (w // 2, h // 2)
            rot_mat = cv2.getRotationMatrix2D(center, angle, 1.0)
            image_bgr = cv2.warpAffine(
                image_bgr,
                rot_mat,
                (w, h),
                flags=cv2.INTER_CUBIC,
                borderMode=cv2.BORDER_REPLICATE,
            )
            thresh = cv2.warpAffine(
                thresh,
                rot_mat,
                (w, h),
                flags=cv2.INTER_NEAREST,
                borderMode=cv2.BORDER_CONSTANT,
                borderValue=0,
            )

    return image_bgr, thresh


def _classify_region(
    thresh_roi: np.ndarray,
    w: int,
    h: int,
    page_w: int,
    page_h: int,
) -> str:
    """Classify a contour bounding box into text, diagram, or formula."""
    area = w * h
    aspect = w / max(h, 1)
    pixel_density = float(np.count_nonzero(thresh_roi)) / max(area, 1)

    row_sums = np.sum(thresh_roi > 0, axis=1).astype(np.float32)
    ink_variance = float(np.std(row_sums) / max(w, 1)) if len(row_sums) > 0 else 0.0

    rel_h = h / max(page_h, 1)
    rel_w = w / max(page_w, 1)

    if (rel_h > 0.14 and rel_w > 0.22 and pixel_density < 0.28) or (
        area > 0.05 * page_w * page_h and aspect < 2.8 and pixel_density < 0.24
    ):
        return "diagram"

    if 1.8 <= aspect <= 7.5 and 0.025 <= rel_h <= 0.10 and ink_variance < 0.14 and pixel_density < 0.22:
        return "formula"

    return "text"


def _segment_page(
    doc_id: str,
    page_num: int,
    image_bgr: np.ndarray,
    base_url: str,
    *,
    embedded_text: Optional[str] = None,
) -> tuple[PageInfo, list[DiagramInfo], list[str]]:
    deskewed_bgr, thresh = _preprocess_and_deskew(image_bgr)
    page_h, page_w = deskewed_bgr.shape[:2]

    page_filename = f"{doc_id}_p{page_num}.png"
    cv2.imwrite(str(PAGES_DIR / page_filename), deskewed_bgr)
    page_image_url = f"{base_url}/storage/pages/{page_filename}"

    kx = max(15, page_w // 45)
    ky = max(8, page_h // 90)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (kx, ky))
    dilated = cv2.dilate(thresh, kernel, iterations=2)

    contours, _ = cv2.findContours(dilated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    min_area = max(900, int(0.002 * page_w * page_h))
    boxes: list[tuple[int, int, int, int]] = []
    for cnt in contours:
        x, y, w, h = cv2.boundingRect(cnt)
        if w * h >= min_area and w > 30 and h > 16:
            boxes.append((x, y, w, h))

    boxes.sort(key=lambda b: (b[1] // 40, b[0]))

    regions: list[Region] = []
    diagrams: list[DiagramInfo] = []
    page_texts: list[str] = []
    has_embedded = bool(embedded_text and len(embedded_text.strip()) > 20)

    if has_embedded and embedded_text:
        page_texts.append(f"[Page {page_num}]\n{embedded_text.strip()}")

    for idx, (x, y, w, h) in enumerate(boxes):
        roi_thresh = thresh[y : y + h, x : x + w]
        roi_bgr = deskewed_bgr[y : y + h, x : x + w]
        reg_type = _classify_region(roi_thresh, w, h, page_w, page_h)

        if reg_type == "diagram":
            diag_id = f"{doc_id}_p{page_num}_d{idx}"
            diag_filename = f"{doc_id}_{page_num}_{idx}.png"
            cv2.imwrite(str(DIAGRAMS_DIR / diag_filename), roi_bgr)
            diag_url = f"{base_url}/storage/diagrams/{diag_filename}"
            diagrams.append(
                DiagramInfo(
                    id=diag_id,
                    url=diag_url,
                    caption=f"Figure {len(diagrams) + 1} (Page {page_num})",
                    page_num=page_num,
                )
            )
            regions.append(
                Region(
                    type="diagram",
                    bbox=[int(x), int(y), int(w), int(h)],
                    confidence=0.92,
                    text=None,
                )
            )
        else:
            if has_embedded:
                # Skip slow OCR when PDF already provides crisp embedded digital text
                regions.append(
                    Region(
                        type=reg_type,
                        bbox=[int(x), int(y), int(w), int(h)],
                        confidence=0.96,
                        text=None,
                    )
                )
            else:
                extracted_text, conf = _run_ocr_on_crop(roi_bgr)
                if extracted_text:
                    page_texts.append(extracted_text)
                regions.append(
                    Region(
                        type=reg_type,
                        bbox=[int(x), int(y), int(w), int(h)],
                        confidence=conf if conf > 0 else 0.85,
                        text=extracted_text or None,
                    )
                )

    page_info = PageInfo(
        page_num=page_num,
        image_url=page_image_url,
        width=int(page_w),
        height=int(page_h),
        regions=regions,
    )
    return page_info, diagrams, page_texts


def _extract_pdf_pages(pdf_bytes: bytes) -> tuple[list[tuple[Optional[np.ndarray], str]], int]:
    """Return list of (optional_bgr_image, embedded_text) up to MAX_PDF_PAGES."""
    try:
        import fitz  # PyMuPDF

        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        total_pages = len(doc)
        cap = min(total_pages, MAX_PDF_PAGES)
        dpi = 120 if cap > 15 else 160
        out: list[tuple[Optional[np.ndarray], str]] = []
        for idx in range(cap):
            page = doc[idx]
            text = page.get_text("text").strip()
            pix = page.get_pixmap(dpi=dpi)
            img_np = np.frombuffer(pix.samples, dtype=np.uint8).reshape(
                pix.height, pix.width, pix.n
            )
            if pix.n == 4:
                img_bgr = cv2.cvtColor(img_np, cv2.COLOR_RGBA2BGR)
            elif pix.n == 3:
                img_bgr = cv2.cvtColor(img_np, cv2.COLOR_RGB2BGR)
            else:
                img_bgr = cv2.cvtColor(img_np, cv2.COLOR_GRAY2BGR)
            out.append((img_bgr, text))
        doc.close()
        return out, total_pages
    except Exception as fitz_exc:
        logger.warning("PyMuPDF failed (%s); falling back to pypdf text extraction.", fitz_exc)
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(pdf_bytes))
            total_pages = len(reader.pages)
            cap = min(total_pages, MAX_PDF_PAGES)
            out = []
            for idx in range(cap):
                txt = (reader.pages[idx].extract_text() or "").strip()
                out.append((None, txt))
            return out, total_pages
        except Exception as pypdf_exc:
            raise RuntimeError(f"Could not parse PDF: {pypdf_exc}") from pypdf_exc


def _save_embedded_image_blob(
    doc_id: str, idx: int, page_num: int, blob: bytes, base_url: str, label: str
) -> Optional[DiagramInfo]:
    try:
        arr = np.frombuffer(blob, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None or img.shape[0] < 40 or img.shape[1] < 40:
            return None
        diag_id = f"{doc_id}_emb_{idx}"
        diag_filename = f"{doc_id}_emb_{idx}.png"
        cv2.imwrite(str(DIAGRAMS_DIR / diag_filename), img)
        return DiagramInfo(
            id=diag_id,
            url=f"{base_url}/storage/diagrams/{diag_filename}",
            caption=label,
            page_num=page_num,
        )
    except Exception:
        return None


def _render_text_card_to_page(
    doc_id: str,
    page_num: int,
    heading: str,
    lines: list[str],
    base_url: str,
    *,
    width: int = 960,
    height: int = 540,
) -> PageInfo:
    """Render a slide or document page into a crisp PNG so it can be viewed & rotated like a page."""
    from PIL import Image, ImageDraw, ImageFont

    img = Image.new("RGB", (width, height), color=(250, 247, 242))
    draw = ImageDraw.Draw(img)
    draw.rectangle([(18, 18), (width - 18, height - 18)], outline=(221, 211, 194), width=2)

    try:
        font_title = ImageFont.truetype("arial.ttf", 24)
        font_body = ImageFont.truetype("arial.ttf", 17)
    except Exception:
        font_title = ImageFont.load_default()
        font_body = ImageFont.load_default()

    draw.text((42, 36), heading[:72], fill=(36, 30, 27), font=font_title)
    draw.line([(42, 74), (width - 42, 74)], fill=(196, 115, 71), width=2)

    y = 94
    for raw_line in lines:
        words = raw_line.split()
        cur = ""
        for w in words:
            test = f"{cur} {w}".strip()
            if len(test) > 88:
                draw.text((42, y), cur, fill=(36, 30, 27), font=font_body)
                y += 26
                cur = w
                if y > height - 48:
                    break
            else:
                cur = test
        if y > height - 48:
            break
        if cur:
            draw.text((42, y), cur, fill=(36, 30, 27), font=font_body)
            y += 28

    page_filename = f"{doc_id}_p{page_num}.png"
    img.save(str(PAGES_DIR / page_filename))
    return PageInfo(
        page_num=page_num,
        image_url=f"{base_url}/storage/pages/{page_filename}",
        width=width,
        height=height,
        regions=[],
    )


def _extract_pptx(
    doc_id: str, file_bytes: bytes, base_url: str
) -> tuple[str, list[DiagramInfo], list[PageInfo]]:
    from pptx import Presentation

    prs = Presentation(io.BytesIO(file_bytes))
    slide_texts: list[str] = []
    diagrams: list[DiagramInfo] = []
    pages: list[PageInfo] = []
    img_counter = 0

    for slide_num, slide in enumerate(prs.slides, start=1):
        parts: list[str] = [f"## Slide {slide_num}"]
        slide_title = f"Slide {slide_num}"
        body_lines: list[str] = []

        if slide.shapes.title and slide.shapes.title.text.strip():
            slide_title = f"Slide {slide_num}: {slide.shapes.title.text.strip()}"

        for shape in slide.shapes:
            if shape.has_text_frame:
                txt = "\n".join(
                    p.text.strip() for p in shape.text_frame.paragraphs if p.text.strip()
                )
                if txt:
                    parts.append(txt)
                    for ln in txt.splitlines():
                        if ln.strip():
                            body_lines.append(ln.strip())
            if shape.has_table:
                for row in shape.table.rows:
                    row_txt = " | ".join(c.text.strip() for c in row.cells if c.text.strip())
                    if row_txt:
                        parts.append(row_txt)
                        body_lines.append(row_txt)
            if shape.shape_type == 13:  # PICTURE
                try:
                    img_counter += 1
                    diag = _save_embedded_image_blob(
                        doc_id,
                        img_counter,
                        slide_num,
                        shape.image.blob,
                        base_url,
                        f"Slide {slide_num} Figure",
                    )
                    if diag:
                        diagrams.append(diag)
                except Exception:
                    pass

        if slide.has_notes_slide and slide.notes_slide.notes_text_frame:
            notes = slide.notes_slide.notes_text_frame.text.strip()
            if notes:
                parts.append(f"[Speaker Notes]: {notes}")

        pages.append(
            _render_text_card_to_page(
                doc_id, slide_num, slide_title, body_lines, base_url, width=960, height=540
            )
        )

        if len(parts) > 1:
            slide_texts.append("\n".join(parts))

    return "\n\n".join(slide_texts).strip(), diagrams, pages


def _extract_docx(
    doc_id: str, file_bytes: bytes, base_url: str
) -> tuple[str, list[DiagramInfo], list[PageInfo]]:
    from docx import Document

    doc = Document(io.BytesIO(file_bytes))
    chunks: list[str] = []

    for para in doc.paragraphs:
        txt = para.text.strip()
        if txt:
            chunks.append(txt)

    for table in doc.tables:
        for row in table.rows:
            row_txt = " | ".join(c.text.strip() for c in row.cells if c.text.strip())
            if row_txt:
                chunks.append(row_txt)

    diagrams: list[DiagramInfo] = []
    img_counter = 0
    for rel in doc.part.rels.values():
        if "image" in rel.target_ref:
            try:
                img_counter += 1
                diag = _save_embedded_image_blob(
                    doc_id,
                    img_counter,
                    1,
                    rel.target_part.blob,
                    base_url,
                    f"Document Figure {img_counter}",
                )
                if diag:
                    diagrams.append(diag)
            except Exception:
                pass

    pages: list[PageInfo] = []
    lines_per_page = 24
    for p_idx in range(0, max(1, len(chunks)), lines_per_page):
        p_num = (p_idx // lines_per_page) + 1
        pages.append(
            _render_text_card_to_page(
                doc_id,
                p_num,
                f"Document Page {p_num}",
                chunks[p_idx : p_idx + lines_per_page],
                base_url,
                width=800,
                height=1000,
            )
        )

    return "\n\n".join(chunks).strip(), diagrams, pages


def _extract_legacy_binary_text(file_bytes: bytes) -> str:
    """Best-effort readable text extraction for legacy binary .ppt/.doc files."""
    ascii_runs = re.findall(rb"[A-Za-z0-9 ,.;:!?()/\-\n]{6,}", file_bytes)
    utf16_runs = re.findall(rb"(?:[A-Za-z0-9 ,.;:!?()/\-]\x00){6,}", file_bytes)
    decoded_utf16 = [r.decode("utf-16-le", errors="ignore").strip() for r in utf16_runs]
    decoded_ascii = [r.decode("ascii", errors="ignore").strip() for r in ascii_runs]
    combined = [s for s in (decoded_utf16 + decoded_ascii) if len(s) >= 8]
    return "\n".join(combined[:600]).strip()


def process_cv_ingest(
    *,
    file_bytes: Optional[bytes] = None,
    filename: Optional[str] = None,
    raw_text: Optional[str] = None,
    title: Optional[str] = None,
    base_url: str = "",
) -> CVIngestResponse:
    doc_id = str(uuid.uuid4())[:8]
    clean_base = base_url.rstrip("/")

    if raw_text and not file_bytes:
        return CVIngestResponse(
            doc_id=doc_id,
            title=title or "Pasted Study Note",
            raw_text=raw_text.strip(),
            pages=[],
            diagrams=[],
        )

    if not file_bytes or not filename:
        raise ValueError("Either a file upload or raw_text must be provided.")

    ext = Path(filename).suffix.lower()
    resolved_title = title or Path(filename).stem.replace("_", " ").replace("-", " ").title()

    orig_filename = f"{doc_id}{ext}"
    (ORIGINALS_DIR / orig_filename).write_bytes(file_bytes)
    original_file_url = f"{clean_base}/storage/originals/{orig_filename}"

    if ext in {".txt", ".md"}:
        text = file_bytes.decode("utf-8", errors="replace").strip()
        return CVIngestResponse(
            doc_id=doc_id,
            title=resolved_title,
            raw_text=text,
            original_file_url=original_file_url,
            file_ext=ext,
            pages=[],
            diagrams=[],
        )

    if ext == ".pptx":
        text, diagrams, ppt_pages = _extract_pptx(doc_id, file_bytes, clean_base)
        return CVIngestResponse(
            doc_id=doc_id,
            title=resolved_title,
            raw_text=text or "No readable text found in PowerPoint deck.",
            original_file_url=original_file_url,
            file_ext=ext,
            pages=ppt_pages,
            diagrams=diagrams,
        )

    if ext == ".ppt":
        text = _extract_legacy_binary_text(file_bytes)
        return CVIngestResponse(
            doc_id=doc_id,
            title=resolved_title,
            raw_text=text or "Legacy .ppt binary file had limited readable text; save as .pptx or .pdf for full extraction.",
            original_file_url=original_file_url,
            file_ext=ext,
            pages=[],
            diagrams=[],
        )

    if ext == ".docx":
        text, diagrams, doc_pages = _extract_docx(doc_id, file_bytes, clean_base)
        return CVIngestResponse(
            doc_id=doc_id,
            title=resolved_title,
            raw_text=text or "No readable text found in Word document.",
            original_file_url=original_file_url,
            file_ext=ext,
            pages=doc_pages,
            diagrams=diagrams,
        )

    if ext == ".doc":
        text = _extract_legacy_binary_text(file_bytes)
        return CVIngestResponse(
            doc_id=doc_id,
            title=resolved_title,
            raw_text=text or "Legacy .doc binary file had limited readable text; save as .docx or .pdf for full extraction.",
            original_file_url=original_file_url,
            file_ext=ext,
            pages=[],
            diagrams=[],
        )

    pages: list[PageInfo] = []
    all_diagrams: list[DiagramInfo] = []
    all_texts: list[str] = []

    if ext == ".pdf":
        pdf_pages, total_pages = _extract_pdf_pages(file_bytes)
        for idx, (img_bgr, emb_text) in enumerate(pdf_pages, start=1):
            if img_bgr is not None:
                # For large PDFs (>15 pages), run CV layout/diagram detection on first 15 pages
                # and keep fast text extraction on pages 16..50 so 50-page PDFs stay fast
                if idx <= 15 or not emb_text:
                    p_info, p_diags, p_texts = _segment_page(
                        doc_id, idx, img_bgr, clean_base, embedded_text=emb_text
                    )
                    pages.append(p_info)
                    all_diagrams.extend(p_diags)
                    all_texts.extend(p_texts)
                elif emb_text:
                    all_texts.append(f"[Page {idx}]\n{emb_text}")
            elif emb_text:
                all_texts.append(f"[Page {idx}]\n{emb_text}")

        if total_pages > MAX_PDF_PAGES:
            all_texts.append(
                f"\n[Note: Document has {total_pages} pages; processed the first {MAX_PDF_PAGES} pages.]"
            )
    elif ext in {".png", ".jpg", ".jpeg"}:
        arr = np.frombuffer(file_bytes, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("Could not decode uploaded image.")
        p_info, p_diags, p_texts = _segment_page(doc_id, 1, img, clean_base)
        pages.append(p_info)
        all_diagrams.extend(p_diags)
        all_texts.extend(p_texts)
    else:
        raise ValueError(
            f"Unsupported file type: {ext}. Allowed: .png, .jpg, .jpeg, .pdf, .ppt, .pptx, .doc, .docx, .txt, .md"
        )

    combined_text = "\n\n".join(all_texts).strip()
    if not combined_text:
        combined_text = (
            "OCR extracted 0 text blocks (EasyOCR/Tesseract may not be installed or file had no legible text)."
        )

    return CVIngestResponse(
        doc_id=doc_id,
        title=resolved_title,
        raw_text=combined_text,
        original_file_url=original_file_url,
        file_ext=ext,
        pages=pages,
        diagrams=all_diagrams,
    )
