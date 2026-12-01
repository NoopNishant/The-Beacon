import os
from dataclasses import dataclass
from pathlib import Path

ROOT_ENV = Path(__file__).resolve().parent.parent.parent / ".env"


def _load_root_env() -> None:
    if not ROOT_ENV.exists():
        return
    try:
        from dotenv import load_dotenv

        load_dotenv(dotenv_path=ROOT_ENV, override=False)
        return
    except Exception:
        pass

    for line in ROOT_ENV.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, val = stripped.split("=", 1)
        os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))


_load_root_env()


@dataclass
class Settings:
    llm_provider: str = os.getenv("LLM_PROVIDER", "openai")
    llm_api_key: str = os.getenv("LLM_API_KEY", "")
    llm_model: str = os.getenv("LLM_MODEL", "gpt-4o-mini")
    ollama_base_url: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")

    search_provider: str = os.getenv("SEARCH_PROVIDER", "duckduckgo")
    tavily_api_key: str = os.getenv("TAVILY_API_KEY", "")
    serper_api_key: str = os.getenv("SERPER_API_KEY", "")

    backend_host: str = os.getenv("BACKEND_HOST", "0.0.0.0")
    backend_port: int = int(os.getenv("BACKEND_PORT", "8000"))
    cors_origins: str = os.getenv("CORS_ORIGINS", "http://localhost:5173")
    ssl_verify: bool = os.getenv("SSL_VERIFY", "true").lower() not in {"0", "false", "no"}


settings = Settings()
