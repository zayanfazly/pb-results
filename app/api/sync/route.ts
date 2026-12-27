import type { NextRequest } from 'next/server';
import { SYNC_CODE } from '@/lib/code';
import { ID_PATTERN, readSession, readSessions, saveSession } from '@/lib/sessions';

// Browsers block cross-origin calls unless the server opts in, so allow every origin.
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const reply = (body: object, status = 200) => Response.json(body, { status, headers: CORS_HEADERS });

const isAuthorized = (request: NextRequest) => request.nextUrl.searchParams.get('code') === SYNC_CODE;

// An uncaught error would lose the CORS headers, and the browser would report it as a CORS problem.
function storageFailed(action: string, error: unknown) {
  console.error(`Could not ${action} sessions`, error);
  return reply({ error: `The server could not ${action} sessions.` }, 500);
}

// The id becomes a file name, so only accept safe characters.
const hasValidId = (session: unknown): session is { id: string } => {
  const id = (session as { id?: unknown } | null)?.id;
  return typeof id === 'string' && ID_PATTERN.test(id);
};

// Same shape the frontend posts: { schemaVersion: 1, sessions }.
// Pass ?id= to read one session; omit it to read every saved session.
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return reply({ error: 'Invalid code.' }, 401);

  const id = request.nextUrl.searchParams.get('id');
  if (id !== null && !ID_PATTERN.test(id)) return reply({ error: 'Invalid id.' }, 400);

  try {
    if (id !== null) {
      const session = await readSession(id);
      return session?.data ? reply({ schemaVersion: 1, sessions: [session.data] }) : reply({ error: 'Not found.' }, 404);
    }
    const sessions = await readSessions();
    return reply({ schemaVersion: 1, sessions: sessions.flatMap(({ data }) => (data ? [data] : [])) });
  } catch (error) {
    return storageFailed('read', error);
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

// Body: { schemaVersion: 1, sessions: Session[] }, as sent by frontend/src/sync.ts.
// Each session is saved under its id; syncing it again replaces the saved copy.
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) return reply({ error: 'Invalid code.' }, 401);

  const body = await request.json().catch(() => null);
  const sessions: unknown = body?.sessions;
  if (body?.schemaVersion !== 1 || !Array.isArray(sessions) || !sessions.length || !sessions.every(hasValidId)) {
    return reply({ error: 'Expected { schemaVersion: 1, sessions: [...] }.' }, 400);
  }

  try {
    for (const session of sessions) await saveSession(session);
  } catch (error) {
    return storageFailed('save', error);
  }
  return reply({ ok: true, saved: sessions.length });
}
