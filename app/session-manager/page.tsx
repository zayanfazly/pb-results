import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { listSessions, type SavedSession } from '@/lib/sessions';
import { DeleteSession } from './delete-session';
import '../board.css';
import './manager.css';

export const metadata: Metadata = {
  title: 'Saved sessions',
  robots: { index: false, follow: false },
};

function updatedLabel(value: string) {
  const time = new Date(value);
  if (Number.isNaN(time.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(time);
}

function SessionRow({ session }: { session: SavedSession }) {
  const { id, details } = session;
  return (
    <li className="saved">
      <div>
        <h2 className="saved-name">{details?.name ?? 'Unreadable file'}</h2>
        {details ? (
          <p className="saved-facts">
            <span>{details.status}</span>
            <span>{details.date}</span>
            <span>
              {details.scored} of {details.total} round-robin matches scored
            </span>
            {details.updatedAt && <span>Updated {updatedLabel(details.updatedAt)}</span>}
          </p>
        ) : (
          <p className="saved-facts">{id}.json is not a valid session.</p>
        )}
      </div>
      <DeleteSession id={id} name={details?.name ?? `${id}.json`} />
    </li>
  );
}

async function SavedSessions() {
  await connection();
  const sessions = await listSessions();
  return (
    <>
      <p className="note" aria-live="polite">
        {sessions.length === 0
          ? 'Nothing is saved on the server. Sessions appear here after the phone syncs.'
          : `${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'} on the server, latest update first.`}
      </p>
      {sessions.length > 0 && (
        <ul className="saved-list">
          {sessions.map((session) => (
            <SessionRow key={session.id} session={session} />
          ))}
        </ul>
      )}
    </>
  );
}

export default function SessionManager() {
  return (
    <main className="sheet manager">
      <h1 className="session-name">Saved sessions</h1>
      <Suspense fallback={<p className="note">Loading sessions</p>}>
        <SavedSessions />
      </Suspense>
    </main>
  );
}
