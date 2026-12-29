<<<<<<< HEAD
# AROGYAVANI

> **Speak once. Get a safe next step.**  
> **Team ID:** AG077 · **Team Name:** VORTEX  
> **Languages:** Telugu (`తెలుగు`) & English · **Budget:** ₹0 (free tools, services & APIs only)

AROGYAVANI is a lightweight, privacy-first, multilingual healthcare voice AI assistant built for rural, semi-urban, and urban communities in India.

---

## ⚠️ Important Healthcare Safety & Privacy Commitments

* **Not a doctor:** AROGYAVANI provides general healthcare information only. It **never** diagnoses diseases, prescribes medications, or recommends changing dosages.
* **Emergency escalation first:** High-risk phrases in English or Telugu (e.g., chest pain, difficulty breathing, poisoning, mental-health crisis) immediately display verified click-to-call numbers (**`108`**, **`112`**, **`14416`**, **`1800-116-117`**) without waiting for external APIs.
* **No fake results:** Unconfigured APIs (Gemini AI, MongoDB), unavailable browser voices, scanned/image reports, and planned Phase 2 features are always reported **honestly**.
* **Privacy by default:**
  * Conversations, medical reports, and user location are **NOT saved or logged by default**.
  * Uploaded reports are checked in **memory only** (`multer.memoryStorage()`), never written to disk, and never sent to external cloud OCR.
  * Only your UI language choice (`en` / `te`) is stored in browser `localStorage`.
  * Explicit opt-in consent is required before any future database storage, with a `DELETE` endpoint to erase stored records.

---

## ✅ Phase 1 Features (Live)

1. **Bilingual Interface (`EN` / `తెలుగు`):** Responsive white, navy, and blue UI built with lightweight HTML, CSS, and Vanilla JS (low-data friendly, accessible, strict Content Security Policy).
2. **Voice Interaction (Web Speech API):** Speech-to-Text (`te-IN` / `en-IN`) and Text-to-Speech (`Listen` / `Stop` + optional auto-read) with honest capability detection and automatic text fallback when unsupported or when a Telugu voice pack is missing.
3. **Healthcare Information Assistant:** Emergency detection layer, curated verified public-health sources (WHO, MoHFW, ICMR, MedlinePlus, NHS, Tele-MANAS), and backend-only **Google Gemini API (free tier)** integration.
4. **Government Hospital & PHC Locator:** Real OpenStreetMap **Nominatim** (town/PIN search) and **Overpass API** (nearby hospitals, clinics, CHCs, PHCs) with polite caching, low-data list view, honest govt/PHC tag labeling, and lazy-loaded OpenStreetMap map embed.
5. **Verified Emergency & Healthcare Helplines:** 12 verified India / Andhra Pradesh / Telangana entries (`112`, `108`, `104`, `1075`, `14416`, `1800-599-0019`, `1800-116-117`, `1800-425-1213`, `1098`, `181`) with click-to-call `tel:` buttons, HTTPS source links, and verification dates.
6. **Medical Report Upload & Safe Explainer:** In-memory upload validation (PDF, TXT, CSV, PNG, JPG, JPEG; max 5 MB; magic-byte check), local text/PDF parsing (`pdf-parse`), paste-text mode, verified **MedlinePlus** glossary (15 common lab tests in EN/TE), and **synthetic demo reports** (`public/samples/`).

## 🗺️ Phase 2 Features (Planned — Not Operational Yet)

Architecturally reserved in `src/routes/phase2.routes.js` (returns HTTP **`501 Not Implemented`**) and documented in [docs/PHASE2_ARCHITECTURE.md](docs/PHASE2_ARCHITECTURE.md):

* Basic Symptom Guidance
* Government Medical Programmes & Vaccination
* Medicine Information
* Patient History & Doctor-Visit Summaries

---

## 📁 Folder Structure

```text
AROGYAVANI/
├── public/                    # Lightweight frontend (no build step required)
│   ├── index.html             # Home, emergency bar, live status & roadmap
│   ├── assistant.html         # Voice & text healthcare assistant
│   ├── locator.html           # OpenStreetMap hospital & PHC locator
│   ├── reports.html           # Medical report upload & safe explainer
│   ├── helplines.html         # Verified helplines directory
│   ├── css/styles.css         # White / navy / blue responsive theme
│   ├── js/                    # i18n, api, nav, voice, home, assistant, locator, reports, helplines
│   └── samples/               # Synthetic (fake) demo lab reports for safe testing
├── src/
│   ├── server.js              # Entry point & graceful shutdown
│   ├── app.js                 # Express app, Helmet CSP, CORS, rate limit, routes
│   ├── config/                # env.js, db.js (honest MongoDB connection status)
│   ├── middleware/            # error.middleware.js, upload.middleware.js
│   ├── models/                # ConsentRecord.model.js (opt-in privacy schema)
│   ├── routes/                # health, helplines, assistant, reports, locator, privacy, phase2
│   ├── services/              # ai, safety, sources, reportParser, osm
│   └── data/                  # helplines.json, trustedSources.json, labGlossary.json
├── tests/                     # Automated Node.js test suite (node --test)
├── docs/PHASE2_ARCHITECTURE.md
├── .env.example
├── .gitignore
└── package.json
```

---

## 💸 Free Services & API Key Requirements

| Feature / Service | Cost | API Key / Account Needed? | Notes |
| --- | --- | --- | --- |
| Frontend + Backend (Node/Express) | ₹0 | No | Runs locally or on free Node hosts |
| Voice STT & TTS (Web Speech API) | ₹0 | No | Browser-dependent; falls back to text |
| Helplines, Trusted Sources & Lab Glossary | ₹0 | No | Local verified JSON with source URLs |
| Hospital & PHC Locator (OpenStreetMap) | ₹0 | No | Requires internet; polite rate limits & caching |
| PDF/Text Report Parsing (`pdf-parse`) | ₹0 | No | Runs locally in memory; no cloud OCR |
| AI Assistant (Google Gemini API) | ₹0 | **Yes** (`GEMINI_API_KEY`) | Free tier via Google AI Studio (quota-limited) |
| Database (MongoDB Atlas M0) | ₹0 | **Yes** (`MONGODB_URI`) | Optional for basic Phase 1; required for consent storage |

---

## 🚀 Local Setup (Beginner-Friendly)

### 1. Prerequisites
* **Node.js** `>= 20` (tested on `v26.15.1`)
* **Git**

> **Windows PowerShell tip:** If PowerShell blocks `npm` (`npm.ps1 cannot be loaded`), use **`npm.cmd`** instead of `npm`.

### 2. Install dependencies
```powershell
npm.cmd install
```

### 3. Configure environment variables (optional for basic testing)
Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```
Open `.env` and fill in what you have:
* `GEMINI_API_KEY` — free key from **Google AI Studio** (`aistudio.google.com`) to enable live AI replies. *(If empty, the assistant still runs emergency checks and returns verified source links honestly.)*
* `MONGODB_URI` — free **MongoDB Atlas M0** connection string (or local MongoDB URI) to enable opt-in consent storage. *(If empty, `/api/health` honestly reports `not_configured`.)*

> **NEVER commit `.env` or real API keys to GitHub.** `.gitignore` already blocks `.env`.

### 4. Start the application
* Development (auto-restarts when you edit files):
  ```powershell
  npm.cmd run dev
  ```
* Standard start:
  ```powershell
  npm.cmd start
  ```

Open **`http://localhost:3000`** in your browser. Press **`Ctrl+C`** in the terminal to stop.

---

## 🧪 Testing Instructions

Run the complete automated test suite (`node --test`):
```powershell
npm.cmd test
```

### Manual Verification Checklist
1. **Home (`/`):** Confirm Live System Status matches your real `.env` setup; toggle **`తెలుగు` / `EN`**.
2. **Helplines (`/helplines.html`):** Search `108`, `poison`, `14416`; click category filters; verify source links & dates.
3. **Assistant (`/assistant.html`):**
   * Enter **`chest pain`** (or **`శ్వాస తీసుకోలేకపోతున్నాడు`**) → red emergency escalation with `108`/`112`.
   * Enter **`What is ORS?`** → verified sources + AI answer (if `GEMINI_API_KEY` is set) or honest `not_configured` message.
   * Test **Speak** mic button and **Listen** button on Chrome/Edge.
4. **Medical Reports (`/reports.html`):** Click **Try synthetic CBC sample** or upload `public/samples/synthetic-cbc-report.txt`. Confirm non-diagnostic flags and MedlinePlus links. Do **not** upload real patient reports.
5. **Hospital Locator (`/locator.html`):** Search `Guntur`, `Warangal`, or `500001` (or click **Use my location**). Toggle **Government / PHC tagged only** and click **Show map**.

---

## 🔌 API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Real server, MongoDB & AI configuration status |
| `GET` | `/api/helplines?category=&coverage=&q=` | Verified emergency & healthcare helplines |
| `GET` | `/api/assistant/status` | AI config & no-storage default status |
| `GET` | `/api/assistant/sources?lang=` | Curated public-health source portals |
| `POST` | `/api/assistant/ask` | Emergency check + sources + optional free-tier Gemini answer |
| `GET` | `/api/reports/glossary?lang=` | Verified lab terminology list |
| `POST` | `/api/reports/analyze` | In-memory file upload (`report`) or JSON `{ text, language }` |
| `GET` | `/api/locator/search?q=` | Indian place / PIN geocoding (OSM Nominatim) |
| `GET` | `/api/locator/nearby?lat=&lon=&radius=&govtOnly=` | Nearby hospitals & PHCs (OSM Overpass API) |
| `GET` | `/api/privacy/policy` | Live privacy defaults & DB readiness |
| `POST` | `/api/privacy/consent` | Record explicit opt-in consent (requires connected MongoDB) |
| `DELETE` | `/api/privacy/data` | Permanently delete consent record by token |
| `GET` | `/api/phase2` | Honest Phase 2 roadmap metadata (`operational: false`) |
| `ALL` | `/api/phase2/:module` | Returns HTTP `501 Not Implemented` |

---

## 🌐 Free Deployment Guide (e.g., Render Free Tier)

1. Push this project to a GitHub repository (see below).
2. Create a free Web Service on a Node.js host (such as Render free tier).
3. Configure:
   * **Build Command:** `npm install`
   * **Start Command:** `npm start`
4. Add environment variables in the host dashboard (do **not** upload `.env`):
   * `NODE_ENV=production`
   * `TRUST_PROXY=1`
   * `GEMINI_API_KEY=<your free key>` (optional)
   * `MONGODB_URI=<your MongoDB Atlas M0 URI>` (optional)
5. After deploy, open `https://<your-app>/api/health` to verify status. *(Note: free hosts sleep when idle and browser Speech Recognition works best over HTTPS.)*

---

## 📦 Git & GitHub Push Commands

Before pushing, **double-check `.env` is NOT listed**:
```powershell
git status
```

Stage, commit, and push to your new GitHub repository:
```powershell
git add .
git commit -m "Complete AROGYAVANI Phase 1 application"
git remote add origin https://github.com/<your-username>/AROGYAVANI.git
git push -u origin main
```

---

## License

MIT — Built by **Team VORTEX (AG077)**.
=======
# arogyavani
Bilingual AI powered healthcare voice assistant
>>>>>>> origin/main
