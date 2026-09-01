// server/authMiddleware.ts
//
// Every /api/admin/* and /api/checkin/* route must be wrapped with these.
// Before this file existed, NOTHING checked the login token on any request
// after the login call itself — admin routes were wide open to anyone who
// knew the URL.

import { Request, Response, NextFunction } from 'express';
import { supabase } from './supabaseClient';
import { hashToken } from './crypto';

export interface AuthedRequest extends Request {
  authUser?: { role: 'admin' | 'staff'; displayName: string };
}

async function resolveSession(token: string): Promise<{ role: 'admin' | 'staff'; displayName: string } | null> {
  const tokenHash = hashToken(token);
  const { data, error } = await supabase
    .from('admin_sessions')
    .select('role, display_name, expires_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (error || !data) return null;
  if (new Date(data.expires_at).getTime() < Date.now()) {
    // Expired — clean it up, fail closed
    await supabase.from('admin_sessions').delete().eq('token_hash', tokenHash);
    return null;
  }
  return { role: data.role as 'admin' | 'staff', displayName: data.display_name };
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

/** Requires a valid session of either role (admin or staff). */
export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ success: false, error: 'Authentication required.' });
  }
  const session = await resolveSession(token);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Invalid or expired session. Please log in again.' });
  }
  req.authUser = session;
  next();
}

/** Requires a valid session with the 'admin' role specifically. */
export async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ success: false, error: 'Authentication required.' });
  }
  const session = await resolveSession(token);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Invalid or expired session. Please log in again.' });
  }
  if (session.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Admin access required.' });
  }
  req.authUser = session;
  next();
}
