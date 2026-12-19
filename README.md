# HireMeAI

## Local development

1. Copy `.env.example` to `backend/.env` and set `GROQ_API_KEY` there. Never commit the real key.
2. Install the project dependencies with `pip install .`.
3. Run the API from this directory with `uvicorn backend.main:app --reload`.
4. Copy `frontend/.env.example` to `frontend/.env.local`, then run `npm install` and `npm run dev` from `frontend`.

The backend only loads `backend/.env`; it does not search parent folders for secrets. The frontend's `VITE_API_BASE_URL` is a public URL, not a place for API keys.

## Deployment

Create a GitHub repository containing only this `hiremeAi` project folder, then deploy the backend to Render and the frontend to Vercel:

1. Connect the GitHub repository to Render and use `render.yaml` at the repository root as the Blueprint file.
2. Set `GROQ_API_KEY` in the Render service's secret environment variables. Set `CORS_ORIGINS` to the exact Vercel origin, for example `https://your-site.vercel.app` (comma-separated if using more than one origin).
3. In Vercel, import the same repository with the root directory `frontend` and the Vite preset.
4. Set the Vercel environment variable `VITE_API_BASE_URL` to the Render service URL, without a trailing slash, then deploy.

The `/chat` endpoint has a process-local limit of five requests per client IP per minute and rejects questions longer than 2,000 characters. For a multi-instance deployment, configure a shared/edge rate limit as well; the in-process limit is not shared across instances.

## Key rotation

If a Groq key was committed, uploaded, or otherwise shared, revoke it in the Groq Console and create a replacement. Store only the replacement in Render's environment variables and in a local, ignored `backend/.env` file. Deleting a local key file does not revoke a key or remove it from any existing Git history.