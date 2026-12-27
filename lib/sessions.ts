import { readdir, readFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { sessionsFromPayload, toBoard } from '@/lib/board';

export const DATA_DIR = path.join(process.cwd(), 'data');

// The id becomes a file name, so only accept safe characters.
export const ID_PATTERN = /^[\w-]{1,100}$/;

export type SavedSession = {
  id: string;
  /** Missing when the file can't be read as a session. */
  details?: { name: string; date: string; status: string; scored: number; total: number; updatedAt?: string };
};

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';

async function readDetails(id: string): Promise<SavedSession['details']> {
  try {
    const saved: unknown = JSON.parse(await readFile(path.join(DATA_DIR, `${id}.json`), 'utf8'));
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

/** Every saved session, latest update first. Unreadable files are listed too, so they can be deleted. */
export async function listSessions(): Promise<SavedSession[]> {
  let names: string[];
  try {
    names = await readdir(DATA_DIR);
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
  const ids = names.filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -'.json'.length));
  const sessions = await Promise.all(ids.filter((id) => ID_PATTERN.test(id)).map(async (id) => ({ id, details: await readDetails(id) })));
  return sessions.sort((a, b) => (b.details?.updatedAt ?? '').localeCompare(a.details?.updatedAt ?? ''));
}

/** Deleting a session that is already gone counts as done. */
export async function removeSession(id: string) {
  if (!ID_PATTERN.test(id)) throw new Error('Invalid session id.');
  try {
    await unlink(path.join(DATA_DIR, `${id}.json`));
  } catch (error) {
    if (!isMissing(error)) throw error;
  }
}
