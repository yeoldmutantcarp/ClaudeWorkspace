# Claude Workspace

A coding-focused Claude chat workspace that uses Vercel AI Gateway through a same-origin Vercel serverless function.

## Deploy on Vercel

1. Import this GitHub repository into your Vercel account.
2. Keep the project root at the repository root. No build command or output directory is required for this static HTML + serverless function project.
3. Deploy the project.
4. Open the deployed URL and enter an AI Gateway API key in the startup dialog.
5. Select a Claude model and send a prompt.

## Security and costs

- Do not commit API keys to this repository.
- The key entered in the startup dialog is held in page memory and sent to `/api/chat` over HTTPS for each request.
- The serverless function forwards the request to Vercel AI Gateway and does not intentionally persist or log the key.
- API usage may incur charges. Check your AI Gateway billing and spending limits.

## Local preview

Opening `index.html` directly with `file://` will not work for AI requests because the `/api/chat` serverless route is not running. Deploy to Vercel to use the full app.

## Files

- `index.html` — coding chat interface
- `api/chat.js` — server-side AI Gateway proxy
- `vercel.json` — function configuration
