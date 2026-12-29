# BHASHA OS

Voice-first multilingual action layer. **Status: Phase 1 (foundation) of 6.**
Voice, AI, documents and records are not implemented yet.

## Run locally

Needs Node 22+ and Python 3.11+. Use two terminals.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload    # http://localhost:8000/docs
```

```bash
cd frontend
npm install
cp .env.example .env
npm run dev                      # http://localhost:5173
```

With empty `.env` files the app runs in demo mode.

## Connect Firebase (optional for now)

1. Create a project at console.firebase.google.com and add a Web app.
2. Authentication → Sign-in method → enable Email/Password.
3. Create a Cloud Firestore database, then `npx firebase-tools deploy --only firestore:rules --project YOUR_ID`.
4. Copy the web config into `frontend/.env`.
5. Set `FIREBASE_PROJECT_ID` in `backend/.env`. Download a service-account key, keep it outside the repo and export `GOOGLE_APPLICATION_CREDENTIALS`.

## Tests

`cd backend && python -m pytest`

## Layout

```
backend/app/   api/ (routes)  core/ (config, auth, envelope)  providers/ (AI adapter contracts)
frontend/src/  pages/  components/  context/  lib/
firestore.rules
```

## API (so far)

| Method | Path | Auth | Returns |
|---|---|---|---|
| GET | /api/health | none | server status and which AI capabilities are configured |
| GET | /api/me | Firebase ID token | uid and email of the caller |

## Not yet verified

Firebase sign-in against a real project, and `firestore.rules` against the emulator.
