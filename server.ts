import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db.js';
import { createApp } from './server/app.js';

// LOCAL DEV / TRADITIONAL HOST ENTRYPOINT ONLY.
//
// This file is never run on Vercel — Vercel deploys api/index.ts as a
// serverless function instead and serves the built frontend as static
// files. This file exists for `npm run dev` locally, and for `npm start`
// if you ever run this app on a persistent host (Render, Railway, a VPS)
// instead of Vercel.

// Background worker: release any pending order whose 15-minute window has
// elapsed. Only meaningful on a persistent process — Vercel's serverless
// functions don't run this file, so on Vercel expiry is enforced lazily
// instead (getOrder() and verifyFlutterwaveTransaction() both check it).
function startExpirationWorker() {
  setInterval(async () => {
    try {
      const orders = await db.getAllOrders();
      const now = Date.now();
      for (const order of orders) {
        if (order.status === 'pending' && now > new Date(order.expiresAt).getTime()) {
          await db.expireOrder(order.id);
        }
      }
    } catch (err) {
      console.error('Expiration worker error:', err);
    }
  }, 30000);
}

async function startServer() {
  const app = createApp();
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  startExpirationWorker();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Small Steps Ticketing System running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('FATAL: failed to start server:', err.message);
  process.exit(1);
});
