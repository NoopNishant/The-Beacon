# The Beacon — Modular CV + NLP Exam-Prep Workspace

**The Beacon** is a cozy, editorial Computer Vision + NLP study workspace that transforms raw lecture notes, scanned images, 50-page PDFs, PowerPoint decks, and Word documents into structured summaries, ranked high-yield topics, interactive quizzes, zero-iframe PYQ previews, Mind Maps, and a living **3D Comic Study City**.

---

## ✨ Key Features

### 1. Multi-Format Ingestion, As-Uploaded Viewer & CV Inspector
- **Supported Formats:** `.png`, `.jpg`, `.jpeg`, `.pdf` (up to **50 pages**), `.ppt`, `.pptx`, `.doc`, `.docx`, `.txt`, `.md`, or raw pasted text.
- **OpenCV + PyMuPDF + EasyOCR Pipeline:** Grayscale, denoising, adaptive thresholding, deskewing (`minAreaRect`), morphological contour segmentation (`text`, `diagram`, `formula`), and automatic diagram cropping.
- **As-Uploaded Reader & Per-Page Rotation:** Browse rendered pages/slides, switch to the inline **Original PDF** reader, download the original file, or rotate individual pages **±90°** while keeping the **CV Inspector** bounding-box overlay aligned.

### 2. Core AI & Study Modules (Manual Mode + "Illuminate All" SSE Auto Mode)
- **Elaborated Smart Summarizer:** Generates executive TL;DRs, 5–8 detailed sections with inline cropped CV diagrams, and high-yield exam takeaways.
- **Topic Extractor & PYQ Weightage:** Ranks 6–10 core exam topics (`importance_score` 1–10 + `high` / `medium` / `low` PYQ match badges) as clickable workspace filter chips.
- **Interactive Questionnaire & Exam Questions:** Conceptual & numerical MCQs with instant explanations and score tracking, short-answer cards with toggleable model answers, and 5/10-mark likely exam questions.
- **PYQs & Web Discovery (Zero-Iframe Reader):** Searches for Previous Year Questions and related study notes, rendering articles and PDFs cleanly inside a slide-over **Markdown Preview Drawer** (with graceful fallback when a source blocks automated readers).
- **Interactive Mind Map (`@xyflow/react`):** Draggable nodes (`root`, `topic`, `subtopic`, `diagram`, `question`), node inspector, and manual edge creation/deletion.
- **Resilient Gemini Multi-Model Fallback:** Automatically cycles across Gemini Flash models on transient `503`/`429` spikes, with configurable OpenAI or local Ollama support.

### 3. Cozy Sketch Aesthetic, Night Mode & 3D Study City
- **Warm Minimalist Sketch UI + Cozy Night Mode:** Paper dot-grid canvas, 3D offset sketch cards, floating 3D pastel SVG desk illustrations (`SketchBookStack3D`, `SketchDeskLamp3D`, `SketchStickyNote3D`), and a persisted **Warm Day / Cozy Night** toggle.
- **3D Comic Study City (Sidebar + Full-Screen Expand):**
  - Built with **Three.js** (`MeshToonMaterial` cel-shading, comic ink `EdgesGeometry` outlines, and hand-drawn wall hatch textures).
  - **132-Lot Asymmetric Metropolis:** Includes tall apartment towers, cafes, theaters, shopping malls, banks, government halls, hospitals, open-air markets, gas stations, parks, multi-tiered fountains, sports stadiums, an elevated metro viaduct with trains, curved river + canal with bridges & boats, and animated citizens (joggers, dog walkers, street musicians with `♪` bubbles, cyclists, and stadium players).
  - **1-to-1 Topic Window Lights:** Every extracted topic lights up a window with cozy **people silhouettes** inside; click any lit window to mark it **Mastered** or jump to **Quiz** / **PYQs**, and expand dynamically with **+ Floor** or **+ Building**.

### 4. Units / Folders, Highlights Vault & Session Persistence
- **Highlights Vault:** Select text in Source Notes, Summary, or Preview Drawer to highlight in **gold**, **clay**, or **sage** with margin notes; click any saved highlight to jump back to its source.
- **Units / Folders & Export/Import:** Group related notes into Units, auto-save progress to `localStorage` to resume right where you left off, and export/import `.beacon.json` or `.beacon-unit.json` bundles.

---

## 📁 Project Structure
- `frontend/` — React 18 + Vite + TypeScript + Tailwind CSS + Framer Motion + Zustand + React Flow + Three.js
- `backend/` — FastAPI + Uvicorn + Pydantic v2 + OpenCV + PyMuPDF + EasyOCR + `python-pptx` + `python-docx` + `httpx` + `trafilatura`
- `demo_files/` — Ready-to-run sample note image (`sample_thermo_note.png`), raw OS notes (`os_deadlocks_notes.txt`), and importable unit bundle (`os_unit_demo.beacon-unit.json`)
- `.env.example` — Environment template (copy to `.env` locally; never commit `.env`)

---

## 🚀 Local Development

### 1. Environment Setup
```powershell
Copy-Item .env.example .env
```
Set `LLM_PROVIDER` (`gemini`, `openai`, or `ollama`), `LLM_API_KEY`, and `LLM_MODEL` in `.env`.  
*(If running behind a local corporate/campus SSL-inspecting proxy on Windows, you can set `SSL_VERIFY=false` in `.env` for local development.)*

### 2. Backend
```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### 3. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173/** in your browser.

---

## ☁️ Hosting (Vercel + Backend)
1. **Frontend on Vercel:** Import this repo in Vercel (root `vercel.json` builds `frontend/` automatically). Add environment variable:
   - `VITE_API_BASE_URL=https://your-backend-url.onrender.com`
2. **Backend on Render / Railway:** Deploy `backend/` using `backend/Procfile` (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`) and set:
   - `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`
   - `CORS_ORIGINS=https://your-vercel-app.vercel.app`
