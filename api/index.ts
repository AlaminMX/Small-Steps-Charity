import { createApp } from '../server/app.js';

// VERCEL SERVERLESS ENTRYPOINT.
//
// Vercel treats any file under /api as its own serverless function. This
// is the ONLY thing that makes /api/* work on Vercel at all — without a
// file here (and the matching rewrite in vercel.json), Vercel has no
// route for any Express endpoint and returns its own platform 404 for
// every API call, including login.
//
// Express apps are directly callable as (req, res) handlers, so we can
// hand Vercel's Node runtime the app itself. Building the app validates
// required env vars (SUPER_ADMIN_PASSWORD, STAFF_PASSCODE) — if either is
// missing this throws, and we let that 500 loudly rather than silently
// falling back to a default. The app is built once per cold start and
// reused across warm invocations of the same function instance.
let app: ReturnType<typeof createApp> | null = null;

export default function handler(req: any, res: any) {
  if (!app) {
    app = createApp();
  }
  return app(req, res);
}
