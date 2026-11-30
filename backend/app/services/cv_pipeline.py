from __future__ import annotations

import logging
import uuid
from pathlib import Path
from typing import Optional

import cv2
import numpy as np

from app.schemas import CVIngestResponse, DiagramInfo, PageInfo, Region

logger = logging.getLogger(__name__)

STORAGE_ROOT = Path(__file__).resolve().parent.parent.parent / "storage"
DIAGRAMS_DIR = STORAGE_ROOT / "diagrams"
PAGES_DIR = STORAGE_ROOT / "pages"
DIAGRAMS_DIR.mkdir(parents=True, exist_ok=True)
PAGES_DIR.mkdir(parents=True, exist_ok=True)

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

    # Ink variance across horizontal row projections
    row_sums = np.sum(thresh_roi > 0, axis=1).astype(np.float32)
    ink_variance = float(np.std(row_sums) / max(w, 1)) if len(row_sums) > 0 else 0.0

    rel_h = h / max(page_h, 1)
    rel_w = w / max(page_w, 1)

    # Large tall blocks with lower density or high structural spread -> diagram
    if (rel_h > 0.14 and rel_w > 0.22 and pixel_density < 0.28) or (
        area > 0.05 * page_w * page_h and aspect < 2.8 and pixel_density < 0.24
    ):
        return "diagram"

    # Compact, centered/medium-width blocks with moderate aspect & sparse ink -> formula
    if 1.8 <= aspect <= 7.5 and 0.025 <= rel_h <= 0.10 and ink_variance < 0.14 and pixel_density < 0.22:
        return "formula"

    return "text"


def _segment_page(
    doc_id: str,
    page_num: int,
    image_bgr: np.ndarray,
    base_url: str,
) -> tuple[PageInfo, list[DiagramInfo], list[str]]:
    deskewed_bgr, thresh = _preprocess_and_deskew(image_bgr)
    page_h, page_w = deskewed_bgr.shape[:2]

    # Save processed page image for CV Inspector overlay
    page_filename = f"{doc_id}_p{page_num}.png"
    cv2.imwrite(str(PAGES_DIR / page_filename), deskewed_bgr)
    page_image_url = f"{base_url}/storage/pages/{page_filename}"

    # Morphological dilation to group lines/blocks into layout regions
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

    # Sort top-to-bottom, left-to-right
    boxes.sort(key=lambda b: (b[1] // 40, b[0]))

    regions: list[Region] = []
    diagrams: list[DiagramInfo] = []
    page_texts: list[str] = []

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
            extracted_text, conf = _run_ocr_on_crop(roi_bgr)
            if extracted_text:
                page_texts.append(extracted_text)
            regions.append(
                Region(
                    type=reg_type,  # "text" or "formula"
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


def _pdf_bytes_to_images(pdf_bytes: bytes) -> list[np.ndarray]:
    try:
        import fitz  # PyMuPDF
    except Exception as exc:
        raise RuntimeError(f"PyMuPDF (fitz) could not be loaded: {exc}") from exc

    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    images: list[np.ndarray] = []
    for page in doc:
        pix = page.get_pixmap(dpi=180)
        img_np = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)
        if pix.n == 4:
            img_bgr = cv2.cvtColor(img_np, cv2.COLOR_RGBA2BGR)
        elif pix.n == 3:
            img_bgr = cv2.cvtColor(img_np, cv2.COLOR_RGB2BGR)
        else:
            img_bgr = cv2.cvtColor(img_np, cv2.COLOR_GRAY2BGR)
        images.append(img_bgr)
    doc.close()
    return images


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
    page_images: list[np.ndarray] = []

    if ext == ".pdf":
        page_images = _pdf_bytes_to_images(file_bytes)
    elif ext in {".png", ".jpg", ".jpeg"}:
        arr = np.frombuffer(file_bytes, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("Could not decode uploaded image.")
        page_images = [img]
    else:
        raise ValueError(f"Unsupported file type: {ext}. Allowed: .png, .jpg, .jpeg, .pdf")

    pages: list[PageInfo] = []
    all_diagrams: list[DiagramInfo] = []
    all_texts: list[str] = []

    for idx, img_bgr in enumerate(page_images, start=1):
        p_info, p_diags, p_texts = _segment_page(doc_id, idx, img_bgr, clean_base)
        pages.append(p_info)
        all_diagrams.extend(p_diags)
        all_texts.extend(p_texts)

    combined_text = "\n\n".join(all_texts).strip()
    if not combined_text:
        combined_text = (
            "OCR extracted 0 text blocks (EasyOCR/Tesseract may not be installed or image had no legible text)."
        )

    resolved_title = title or Path(filename).stem.replace("_", " ").replace("-", " ").title()

    return CVIngestResponse(
        doc_id=doc_id,
        title=resolved_title,
        raw_text=combined_text,
        pages=pages,
        diagrams=all_diagrams,
    )
