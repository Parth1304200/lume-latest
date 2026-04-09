# LUME Project Dependencies & Setup Guide

LUME is a multi-component project consisting of a React frontend, a Python FastAPI backend, Firebase Cloud Functions, and a local file conversion server.

## 1. Frontend (React + Vite)
Located in the root directory.

### Dependencies
- **Core**: React 19, Vite 7, React Router Dom 7
- **UI**: Framer Motion, Lucide React, Recharts, React Quill New, Galaxy.css
- **Backend/Services**: Firebase SDK, Tesseract.js, Mammoth, PDF.js, docx, jspdf
- **Utilities**: Lodash Debounce, Classnames, File-saver

### Installation
```bash
npm install
```

### Start Command
```bash
npm run dev
```

---

## 2. AI Backend (Python FastAPI)
Located in the root directory (`main.py`).

### Dependencies
- FastAPI
- Uvicorn (Server)
- OpenAI SDK
- Python-Dotenv
- Pydantic

### Installation
1. (Recommended) Create a virtual environment:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### Start Command
```bash
python main.py
```

---

## 3. Firebase Functions
Located in the `/functions` directory.

### Dependencies
- firebase-functions
- firebase-admin
- openai
- cors

### Installation
```bash
cd functions
npm install
```

### Start Command (Local Emulator)
```bash
firebase emulators:start --only functions
```

---

## 4. Converter Server (Node.js)
Located in the `/converter-server` directory.

### Dependencies
- Express
- Multer (File uploads)
- Sharp (Image processing)
- PDF-Lib
- Cors

### Installation
```bash
cd converter-server
npm install
```

### Start Command
```bash
node server.js
```

---

## Environment Configuration
Ensure you have created a `.env` file in the root directory with the following keys:

```env
OPENAI_API_KEY=your_openai_api_key_here
```

*Note: For Firebase Cloud Functions, you may need to set the environment secrets using `firebase functions:secrets:set OPENAI_API_KEY` when deploying.*
