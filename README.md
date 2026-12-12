# Smart Plant Health Inspection

**See Beyond the Leaf.** A computer vision web application that analyzes basil plant images in two ways:

1. **AI plant health classification.** Your trained MobileNetV2 model predicts *Healthy* or *Unhealthy*.
2. **Leaf color analysis.** OpenCV HSV segmentation measures the green, yellow and brown share of the leaf.

Computer Vision Final Project · BSCS 4388

---

## Architecture

```text
┌──────────────────────────────┐   multipart upload    ┌─────────────────────────────────┐
│  frontend/  (Next.js 16)      │ ────────────────────▶ │  backend/  (FastAPI)             │
│  App Router, TypeScript,      │                       │                                  │
│  Tailwind CSS, Framer Motion, │ ◀──────────────────── │  POST /api/analyze/stream        │
│  Lucide, Recharts             │   NDJSON: real stage  │    ├─ src/classification.py      │
│                               │   events, then result │    │   (your .keras model)       │
│  /           marketing site   │                       │    └─ src/color_analysis.py      │
│  /analyze    analyzer         │                       │        (OpenCV HSV pipeline)     │
│  /technology /about           │                       │  GET  /api/health                │
└──────────────────────────────┘                       └─────────────────────────────────┘
```

* `backend/src/classification.py` and `backend/src/color_analysis.py` are your existing modules, **unchanged**.
  The API only wraps them.
* The model is loaded **once** at server start-up, warmed up, and reused for every request.
* Preprocessing is exactly what `src/classification.py` does: decode to RGB, then a bilinear resize to 224 × 224
  with values left at 0–255. The saved model applies `preprocess_input` itself, so no extra normalization is added.
* If the model file is missing or fails to load, the API reports a configuration error and returns **no
  prediction**. Color analysis still runs. Nothing is ever simulated.
* The processing screen only advances when the backend reports that a step actually started or finished.

---

## Prerequisites

| Tool | Version |
|---|---|
| Python | 3.12 (the same environment you trained with: TensorFlow 2.21) |
| Node.js | 20.9 or newer |
| VS Code | with the Python extension (optional, for the one-click tasks) |

---

## Setup

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows:      .venv\Scripts\activate
# macOS/Linux:  source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env          # Windows: copy .env.example .env
```

**Copy your trained model** to `backend/models/basil_health_model.keras`, or set `MODEL_PATH` in `backend/.env` to its
location.

If you changed the HSV thresholds in your original `leaf_color_analysis.py`, put the same values in
`HSV_THRESHOLDS` at the top of `backend/src/color_analysis.py`. Also update `HSV_RANGES` in
`frontend/src/lib/project-data.ts`, which drives the interactive hue explorer.

Start the API:

```bash
uvicorn app.main:app --reload --env-file .env
```

Check <http://localhost:8000/api/health>. It should report `"loaded": true`.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

Open <http://localhost:3000>.

### One click in VS Code

Open the `smart-plant-health` folder, select your backend virtual environment as the interpreter, then run
**Terminal → Run Task… → Start Smart Plant (both)**.

---

## Preview images

The home page and the Technology page show the analyzer working on a preview image. Out of the box this is a rendered
sample basil leaf in `frontend/public/samples/`. Its leaf region, threshold mask and segmentation are **real outputs of
`src/color_analysis.py`**, and the percentages shown are the values it measured. The classifier values in the product
preview are marked as illustrative, because the sample was not run through your model.

To use one of your own basil photos instead (recommended for a portfolio):

```bash
cd backend
python scripts/prepare_showcase.py ../dataset/cleaned/test/Healthy/<a_good_photo>.jpg
```

The script runs your real color pipeline, and also your model if it is available, and writes the results to
`frontend/public/showcase/`. The site then uses them everywhere automatically, including real classifier values.
Rebuild or restart `npm run dev` afterwards.

## Photography

The site uses three free basil photos from Unsplash (Unsplash License, credited on the About page). By default they load
from Unsplash's CDN, already sized for the layout. For an offline demo, download local copies once:

```bash
cd frontend
npm run photos     # saves public/photos/basil-hero.jpg, basil-closeup.jpg, basil-texture.jpg
```

Local copies are used automatically when present. Restart `npm run dev` or rebuild afterwards.

## Design system

| Token | Value |
|---|---|
| Typeface | Manrope (one family, self-hosted); hierarchy by size and weight |
| Colors | white `#FFFFFF`, off-white `#F7FAF8`, soft mint `#E4F5EB`, primary green `#32A874` (hover `#278B5F`), yellow accent `#F3C76B` (used sparingly), text `#24372F` / `#64736A`, borders `#E4EBE5` |
| Buttons | Filled buttons use `#23845A`, a deeper shade of the brand green, so white text meets WCAG AA contrast |
| Status | Healthy `#1F8F5C` on `#E4F5EB`; Unhealthy `#C2620A` on `#FFF2E0` (kept distinct from the brand green) |
| Radius | 8 px controls, 12 px panels, 16 px photos and the results surface |
| Layout | 1200 px container, 80 px section rhythm (64 px on mobile); borders before shadows |

Tokens live in `frontend/src/app/globals.css`; layout primitives in `frontend/src/components/ui/Section.tsx`.
## Verify Everything

Run the following commands from the `backend` directory.

### Windows (PowerShell)

```powershell
.\.venv\Scripts\python.exe verify_setup.py
.\.venv\Scripts\python.exe -m pytest -q
```

### macOS / Linux

```bash
source .venv/bin/activate
python verify_setup.py
python -m pytest -q
```

### Expected Results

- Model loading and preprocessing verification.
- Test-set accuracy: 80%.
- Healthy recall: 100%.
- Unhealthy recall: 70%.
- API tests: 8 passed.

The API tests verify upload validation, image processing, streaming events, and the handling of unavailable models.

The API tests can run independently of the trained model.
---

## API

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/health` | — | model status and any configuration error |
| GET | `/api/meta` | — | classes, threshold, HSV thresholds, upload limits |
| POST | `/api/analyze` | `multipart/form-data`, field `file` | full JSON result |
| POST | `/api/analyze/stream` | same | NDJSON: `stage` events, then one `result` event |

Upload validation covers the file extension, MIME type, size limit, actual decodability, JPEG/PNG content, minimum
side length and a pixel-count limit. Errors come back as `{"error": {"code", "message"}}` with status 400, 413 or 415.
Processed images are returned as base64 data URIs: JPEG for photos, PNG for the segmentation map.

Configuration (`backend/.env`): `MODEL_PATH`, `CLASSIFICATION_THRESHOLD`, `MAX_UPLOAD_MB`, `MIN_SIDE_PX`, `CORS_ORIGINS`.

---

## Project structure

```text
smart-plant-health/
├── backend/
│   ├── app/
│   │   ├── main.py            FastAPI app, model registry, analysis pipeline
│   │   ├── imaging.py         upload validation, image encoding
│   │   └── config.py          environment settings
│   ├── src/
│   │   ├── classification.py  existing: model loading + inference (unchanged)
│   │   └── color_analysis.py  existing: OpenCV HSV analysis (unchanged)
│   ├── models/                put basil_health_model.keras here
│   ├── scripts/prepare_showcase.py
│   ├── tests/test_api.py
│   ├── verify_setup.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/app/               pages: / · /analyze · /technology · /about
│   ├── src/components/
│   │   ├── analyzer/          dropzone, processing stages, results workspace, charts
│   │   ├── home/              hero preview and home sections
│   │   ├── about/ layout/ ui/
│   ├── src/lib/               API client, project facts, summary logic
│   └── .env.example
└── .vscode/tasks.json
```

The Streamlit `app.py` and `src/ui.py` from the previous version are no longer needed.

---

## Live-demo checklist

1. Start both servers a minute early, so the model is already loaded.
2. Open `/analyze` and confirm the status shows **Model ready**.
3. Keep two or three photos from your test set on the desktop, one Healthy and one Unhealthy.
4. Use the **Compare** slider and the **Technical details** panel to explain both methods.

## Troubleshooting

* **"Analysis server offline"**: the backend is not running, or `NEXT_PUBLIC_API_URL` points elsewhere. Restart
  `npm run dev` after editing `.env.local`.
* **"Model not configured"**: the `.keras` file is not at `MODEL_PATH`. The message shows the exact path the server
  looked in.
* **CORS error in the browser console**: add your frontend URL to `CORS_ORIGINS` in `backend/.env`.
* **Port in use**: `uvicorn ... --port 8001`, and update `NEXT_PUBLIC_API_URL` to match.

## Limitations

A limited academic prototype. The classifier separates Healthy from Unhealthy only and was evaluated on 45 test
images. Color percentages depend on lighting and background. The system does not diagnose diseases or give care
advice.
