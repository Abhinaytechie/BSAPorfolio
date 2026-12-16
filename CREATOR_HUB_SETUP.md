# Creator Hub setup

The Hub uses Firebase Authentication for Google sign-in, Supabase Postgres with row-level security, and the FastAPI service in `api/`.

## Supabase project setup

1. In Firebase Console, create or select a Firebase project, add a Web app, enable Google under Authentication → Sign-in method, and add `localhost` plus your deployed host to Authentication's authorized domains. The app only offers Google sign-in, and FastAPI also rejects non-Google Firebase tokens.
2. In Supabase Dashboard → Authentication → Third-party Auth, add Firebase and enter the Firebase project ID. Supabase will then validate Firebase ID tokens sent to its Data API.
3. In the Supabase SQL Editor, run `supabase/migrations/202612160001_creator_hub.sql`, `supabase/migrations/202612160002_ai_gateway.sql`, and `supabase/migrations/202612160003_ai_gateway_smtp_alerts.sql` in order.
4. Copy your Firebase Web app values into `.env.local` and set the same Firebase project ID in `api/.env`. The publishable key is intended for browser use; never put a Supabase secret or service-role key in the frontend.
5. Configure the AI gateway server values listed below. Provider API keys are entered through the signed-in Creator Hub admin dashboard, not environment variables.

## Run locally

Create `.env.local` in the project root:

```env
VITE_SUPABASE_URL=https://lfzgrhrfwivjjhvairtv.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
VITE_FIREBASE_API_KEY=your-firebase-web-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-firebase-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-firebase-project
VITE_FIREBASE_APP_ID=your-firebase-app-id
VITE_API_URL=
```

Create `api/.env` with the same URL and publishable key, then install and run the API:

```powershell
cd api
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

In another terminal, run the frontend with `npm run dev`. The Vite development server proxies `/api` calls to FastAPI.

## AI gateway

The portfolio assistant sends requests only to `POST /api/ai/chat/stream` on this FastAPI service. The browser does not contain provider API keys. The gateway supports only Groq, Google Gemini, and OpenRouter, with the initial routing order Groq → Gemini → OpenRouter. Provider model catalogs are fetched live; there is no assumed model ID. Groq and OpenRouter catalogs are restricted to models identified as open-weight.

Set these additional values on the FastAPI service (Render in production):

```env
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-secret
AI_CONFIG_ENCRYPTION_KEY=your-generated-fernet-key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-gmail-address@gmail.com
SMTP_PASSWORD=your-google-app-password
ADMIN_ALERT_EMAIL=your-admin-email@example.com
ALERT_FROM_EMAIL=your-gmail-address@gmail.com
AI_ALERT_COOLDOWN_SECONDS=1800
AI_ADMIN_DASHBOARD_URL=https://your-portfolio.vercel.app/creator/admin
```

Generate the encryption key once with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`. Store it in Render's secret environment, keep a secure backup, and do not rotate it without first re-encrypting all stored provider keys. Use a Google App Password for `SMTP_PASSWORD` (not the Gmail account password), set `SMTP_PORT=587`, and use the Gmail address as `ALERT_FROM_EMAIL`. Supabase service-role credentials, the encryption key, SMTP credentials, and provider keys must never be added to Vercel variables or frontend code.

`AI_ALERT_COOLDOWN_SECONDS` defaults to 1800 seconds and is clamped to 0–86400 seconds. The Supabase alert-state function atomically deduplicates outage messages across API instances. The SMTP sender uses STARTTLS and runs outside the async event loop; delivery failures are logged and do not interrupt AI requests. Email sending is behind a small sender interface so another delivery service can be substituted later.

The portfolio Inquiry form posts to `POST /api/inquiries` and sends the message to `ADMIN_ALERT_EMAIL`; the visitor's email is set as Reply-To. Configure all SMTP variables on Render and redeploy. The form only reports success after SMTP accepts the message; if delivery fails, it keeps the visitor's input and shows a retry message.

After applying the AI migrations, open `/creator/admin`, add one or more keys per provider, load the live model catalog, choose the primary provider and fallback order, and save. Key additions and replacements are validated against the provider before encrypted storage. The gateway reads configuration from Supabase on each request, so key replacement and routing changes take effect without an API restart. Usage, failure/fallback history, key health, and deduplicated outage state are stored in Supabase. When all configured providers fail, the alert contains affected provider names, failure reasons, timestamp, and dashboard URL. A recovery email is sent when service succeeds again. An authenticated admin can verify delivery with `POST /api/ai/admin/test-email`.

In Vercel, set `VITE_API_URL` to the public Render API origin before building, and set `CORS_ORIGINS` on Render to include the deployed Vercel origin (for this site, `https://bsa-porfolio.vercel.app`, with no trailing slash). Leave `VITE_API_URL` blank only for local development with the Vite `/api` proxy.

The browser signs in with Firebase and sends its Firebase ID token to FastAPI. FastAPI verifies the token signature, issuer, audience, expiry, verified email, and Google provider. It forwards that token to Supabase, where Firebase third-party auth validation and RLS policies protect item writes and the student inbox. The owner policies include the `anon` database role because Firebase tokens without a custom `role` claim map to `anon`; they still require the verified allowlisted email and Google provider claims. Public requests can read visible items, submit student questions, and increment clicks on visible items. Apply the SQL migration and register the Firebase project in Supabase before using the Hub; the migration inserts the initial example shelf.

For deployment, run FastAPI as a Render service and set its `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`, `FIREBASE_PROJECT_ID`, `CORS_ORIGINS`, `AI_CONFIG_ENCRYPTION_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `ADMIN_ALERT_EMAIL`, `ALERT_FROM_EMAIL`, `AI_ALERT_COOLDOWN_SECONDS`, and `AI_ADMIN_DASHBOARD_URL`. The root `.python-version` pins Render to Python 3.13 so `pydantic-core` installs its prebuilt wheel rather than compiling from Rust source. Set Vercel's `VITE_API_URL` to the Render API origin before building.
