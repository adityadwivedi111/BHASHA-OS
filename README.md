# BHASHA OS

Voice-first multilingual action layer. **Status: Phase 2 (frontend) done.** Works: dashboard, assistant (voice or text → proposal → confirm → saved), reminders, tasks and notes, document preview with a labelled sample.
Not built: reading your own documents, business records, saved history, alerts, offline sync.

Voice uses the browser's Web Speech API (try Chrome or Edge, on `localhost` or HTTPS). The browser may send audio to its provider. Hindi speech output depends on installed voices.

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

## Gemini (optional)

Put a Google AI Studio key in `backend/.env` as `GEMINI_API_KEY`. The Assistant screen uses it to read reminder requests. It has not been run against the real service. To try it without Firebase, also set `ALLOW_GUEST_AI=true` (local testing only). Reminders then stay in the browser.

On the free tier Google may use and human-review inputs and outputs, and its terms say not to send sensitive or personal information. The API terms also require users to be 18+ and bar apps likely to be accessed by under-18s. Check the current terms before using real documents or opening the app to students.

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
| POST | /api/assistant/message | ID token (or guest if enabled) | a proposal or a question; saves nothing |
| POST | /api/assistant/execute | ID token | saves a confirmed reminder |
| GET | /api/reminders | ID token | the caller's reminders |
| PUT, DELETE | /api/reminders/{id} | ID token | edits or deletes the caller's reminder |
| GET, POST | /api/tasks, /api/notes | ID token | lists or creates records |
| PUT, DELETE | /api/tasks/{id}, /api/notes/{id} | ID token | edits or deletes the caller's record |

## Not yet verified

Real Gemini calls, real Firestore reads and writes, Firebase sign-in, and `firestore.rules` against the emulator.
