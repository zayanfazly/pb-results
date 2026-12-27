import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { sessionsFromPayload, toBoard } from '@/lib/board';
import { DATABASE_URL } from '@/lib/code';

// Vercel's disk is read-only, so hosted sessions live in a Neon Postgres table.
// While DATABASE_URL in lib/code.ts is empty, they are files in data/.
const sql = DATABASE_URL ? neon(DATABASE_URL) : null;
const DATA_DIR = path.join(process.cwd(), 'data');

// The id becomes a file name, so only accept safe characters.
export const ID_PATTERN = /^[\w-]{1,100}$/;

export type SavedSession = {
  id: string;
  /** Missing when the file can't be read as a session. */
  details?: { name: string; date: string; status: string; scored: number; total: number; updatedAt?: string };
};

type StoredSession = { id: string; data: unknown };

const NO_TABLE = '42P01';
const hasCode = (error: unknown, code: string) => (error as { code?: string } | null)?.code === code;
const filePath = (id: string) => path.join(DATA_DIR, `${id}.json`);

function assertId(id: string) {
  if (!ID_PATTERN.test(id)) throw new Error('Invalid session id.');
}

/** Runs a query, treating a table that doesn't exist yet as an empty one. */
async function rowsOrNone(query: PromiseLike<Record<string, unknown>[]>): Promise<StoredSession[]> {
  try {
    return (await query) as StoredSession[];
  } catch (error) {
    if (hasCode(error, NO_TABLE)) return [];
    throw error;
  }
}

async function readFileSession(id: string): Promise<StoredSession | undefined> {
  let text: string;
  try {
    text = await readFile(filePath(id), 'utf8');
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return undefined;
    throw error;
  }
  try {
    return { id, data: JSON.parse(text) };
  } catch {
    return { id, data: undefined };
  }
}

/** Every saved session in id order. `data` is undefined for a file that isn't valid JSON. */
export async function readSessions(): Promise<StoredSession[]> {
  if (sql) return rowsOrNone(sql`select id, data from play_sessions order by id`);
  let names: string[];
  try {
    names = await readdir(DATA_DIR);
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return [];
    throw error;
  }
  const ids = names
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.slice(0, -'.json'.length))
    .filter((id) => ID_PATTERN.test(id))
    .sort();
  return (await Promise.all(ids.map(readFileSession))).filter((session) => session !== undefined);
}

export async function readSession(id: string): Promise<StoredSession | undefined> {
  assertId(id);
  if (sql) return (await rowsOrNone(sql`select id, data from play_sessions where id = ${id}`))[0];
  return readFileSession(id);
}

/** Saves a session, replacing any earlier copy with the same id. */
export async function saveSession(session: { id: string }) {
  const { id } = session;
  assertId(id);
  if (sql) {
    const save = () => sql`
      insert into play_sessions (id, data) values (${id}, ${JSON.stringify(session)}::jsonb)
      on conflict (id) do update set data = excluded.data, saved_at = now()
    `;
    try {
      await save();
    } catch (error) {
      if (!hasCode(error, NO_TABLE)) throw error;
      await sql`create table if not exists play_sessions (id text primary key, data jsonb not null, saved_at timestamptz not null default now())`;
      await save();
    }
    return;
  }
  if (process.env.VERCEL) throw new Error('DATABASE_URL in lib/code.ts is empty. Paste the Neon connection string there and deploy again.');
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(filePath(id), JSON.stringify(session, null, 2));
}

function describe(saved: unknown): SavedSession['details'] {
  try {
    const [session] = sessionsFromPayload({ sessions: [saved] });
    if (!session) return undefined;
    const board = toBoard(session);
    return {
      name: board.name,
      date: board.dateLabel,
      status: board.status,
      scored: board.scored,
      total: board.total,
      updatedAt: session.updatedAt ?? session.createdAt,
    };
  } catch {
    return undefined;
  }
}

/** Every saved session, latest update first. Unreadable ones are listed too, so they can be deleted. */
export async function listSessions(): Promise<SavedSession[]> {
  const sessions = (await readSessions()).map(({ id, data }) => ({ id, details: describe(data) }));
  return sessions.sort((a, b) => (b.details?.updatedAt ?? '').localeCompare(a.details?.updatedAt ?? ''));
}

/** Deleting a session that is already gone counts as done. */
export async function removeSession(id: string) {
  assertId(id);
  if (sql) {
    await rowsOrNone(sql`delete from play_sessions where id = ${id}`);
    return;
  }
  try {
    await unlink(filePath(id));
  } catch (error) {
    if (!hasCode(error, 'ENOENT')) throw error;
  }
}
