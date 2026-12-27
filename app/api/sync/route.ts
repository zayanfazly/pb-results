import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { NextRequest } from 'next/server';
import { SYNC_CODE } from '@/lib/code';
import { DATA_DIR, ID_PATTERN } from '@/lib/sessions';

// Browsers block cross-origin calls unless the server opts in, so allow every origin.
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const reply = (body: object, status = 200) => Response.json(body, { status, headers: CORS_HEADERS });

const isAuthorized = (request: NextRequest) => request.nextUrl.searchParams.get('code') === SYNC_CODE;

// The id becomes a file name, so only accept safe characters.
const hasValidId = (session: unknown): session is { id: string } => {
  const id = (session as { id?: unknown } | null)?.id;
  return typeof id === 'string' && ID_PATTERN.test(id);
};

// Same shape the frontend posts: { schemaVersion: 1, sessions }.
// Pass ?id= to read one file; omit it to read every saved session.
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return reply({ error: 'Invalid code.' }, 401);

  const id = request.nextUrl.searchParams.get('id');
  if (id !== null && !ID_PATTERN.test(id)) return reply({ error: 'Invalid id.' }, 400);

  let names: string[];
  try {
    names = await readdir(DATA_DIR);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return id ? reply({ error: 'Not found.' }, 404) : reply({ schemaVersion: 1, sessions: [] });
    }
    throw error;
  }

  const files = id
    ? [`${id}.json`]
    : names.filter((name) => name.endsWith('.json') && ID_PATTERN.test(name.slice(0, -'.json'.length)));
  const sessions = [];
  for (const file of files.sort()) {
    try {
      sessions.push(JSON.parse(await readFile(path.join(DATA_DIR, file), 'utf8')));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        if (id) return reply({ error: 'Not found.' }, 404);
        continue;
      }
      throw error;
    }
  }

  return reply({ schemaVersion: 1, sessions });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

// Body: { schemaVersion: 1, sessions: Session[] }, as sent by frontend/src/sync.ts.
// Each session is saved to data/<id>.json; syncing it again overwrites the file.
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) return reply({ error: 'Invalid code.' }, 401);

  const body = await request.json().catch(() => null);
  const sessions: unknown = body?.sessions;
  if (body?.schemaVersion !== 1 || !Array.isArray(sessions) || !sessions.length || !sessions.every(hasValidId)) {
    return reply({ error: 'Expected { schemaVersion: 1, sessions: [...] }.' }, 400);
  }

  try {
    await mkdir(DATA_DIR, { recursive: true });
    for (const session of sessions) {
      await writeFile(path.join(DATA_DIR, `${session.id}.json`), JSON.stringify(session, null, 2));
    }
  } catch(error) {
    console.error('Error saving sessions:', error);
    return reply({ error: 'Failed to save sessions.' }, 500);
  }
  
  return reply({ ok: true, saved: sessions.length });
}
