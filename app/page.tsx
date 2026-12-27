import { Suspense } from 'react';
import { connection, NextRequest } from 'next/server';
import { GET } from './api/sync/route';
import { Refresh } from './refresh';
import { ResultsDialog } from './results-dialog';
import { SYNC_CODE } from '@/lib/code';
import { sessionsFromPayload, toBoard, type Board, type GroupMatch, type PlayoffCard, type StandingGroup } from '@/lib/board';
import './board.css';

function signed(value: number) {
  return `${value > 0 ? '+' : ''}${value}`;
}

function End({ names, won }: { names: string[]; won: boolean }) {
  return (
    <ul className={won ? 'end won' : 'end'}>
      {names.map((name, index) => (
        <li className="player" key={index}>
          {name}
        </li>
      ))}
    </ul>
  );
}

type CourtProps = {
  left: string[];
  right: string[];
  scoreA?: number;
  scoreB?: number;
  winner?: 'A' | 'B';
  unset?: boolean;
};

/** A match drawn on the court: one player per service box, scores in the kitchen. */
function Court({ left, right, scoreA, scoreB, winner, unset = false }: CourtProps) {
  const scored = scoreA !== undefined && scoreB !== undefined;
  return (
    <div className={unset ? 'court unset' : 'court'}>
      <div className="court-lines">
        <End names={left} won={winner === 'A'} />
        <div className="kitchen">
          <span className="net" aria-hidden="true" />
          {scored ? (
            <>
              <span className={winner === 'A' ? 'score won' : 'score'}>
                {scoreA}
                {winner === 'A' && <span className="sr-only"> won</span>}
              </span>
              <span className={winner === 'B' ? 'score won' : 'score'}>
                {scoreB}
                {winner === 'B' && <span className="sr-only"> won</span>}
              </span>
            </>
          ) : (
            <span className="sr-only">versus</span>
          )}
        </div>
        <End names={right} won={winner === 'B'} />
      </div>
    </div>
  );
}

function playoffPlace(card: PlayoffCard) {
  if (card.court) return `Court ${card.court}`;
  return card.projected ? 'Court not set' : 'Waiting for teams';
}

function ResultSide({ names, won }: { names: string[]; won: boolean }) {
  return (
    <span className={won ? 'result-side won' : 'result-side'}>
      {names.map((name, index) => (
        <span key={index}>{name}</span>
      ))}
      {won && <span className="sr-only">won</span>}
    </span>
  );
}

function MatchResults({ matches, showCourt }: { matches: GroupMatch[]; showCourt: boolean }) {
  const rounds = [...new Set(matches.map((match) => match.round))];
  return rounds.map((round) => (
    <section className="result-round" key={round}>
      <h3 className="result-round-title">Round {round}</h3>
      <ul>
        {matches
          .filter((match) => match.round === round)
          .map((match) => (
            <li className="result" key={match.id}>
              {showCourt && <span className="result-court">Court {match.court}</span>}
              <ResultSide names={match.left} won={match.winner === 'A'} />
              {match.scoreA !== undefined && match.scoreB !== undefined ? (
                <span className="result-score">
                  <span className={match.winner === 'A' ? 'won' : undefined}>{match.scoreA}</span>
                  <span className="sr-only"> to </span>
                  <span className={match.winner === 'B' ? 'won' : undefined}>{match.scoreB}</span>
                </span>
              ) : (
                <span className="result-pending">No score yet</span>
              )}
              <ResultSide names={match.right} won={match.winner === 'B'} />
            </li>
          ))}
      </ul>
    </section>
  ));
}

function Standings({ group }: { group: StandingGroup }) {
  const lastIn = group.rows.findLastIndex((row) => row.mark);
  return (
    <div>
      {group.title && <h3 className="group-title">{group.title}</h3>}
      <table className="standings" aria-label={group.title ? `${group.title} standings` : 'Standings'}>
        <thead>
          <tr>
            <th scope="col" className="rank">
              <span className="sr-only">Rank</span>
            </th>
            <th scope="col" className="team">
              Team
            </th>
            <th scope="col">W–L</th>
            <th scope="col">Diff</th>
            <th scope="col">Pts</th>
          </tr>
        </thead>
        <tbody>
          {group.rows.map((row, index) => (
            <tr key={row.id} className={index === lastIn ? 'cut' : undefined}>
              <td className="rank">
                {row.played > 0 && <span className={row.mark ? 'rank-number in' : 'rank-number'}>{index + 1}</span>}
              </td>
              <th scope="row" className="team">
                {row.name}
                {row.mark && <span className="team-mark">{row.mark}</span>}
              </th>
              <td>
                {row.wins}–{row.losses}
              </td>
              <td>{signed(row.pointDifference)}</td>
              <td className="points">{row.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {group.matches.length > 0 && (
        <ResultsDialog title={group.title ? `${group.title} results` : 'Match results'} context={group.title}>
          <MatchResults matches={group.matches} showCourt={!group.title} />
        </ResultsDialog>
      )}
    </div>
  );
}

function Session({ board }: { board: Board }) {
  // Once every round-robin match is scored, the playoffs are what people come to see.
  const playoffsFirst = board.playoffs.length > 0 && board.total > 0 && board.scored === board.total;

  const standings = (
    <section className="block" aria-labelledby={`standings-${board.id}`}>
      <h2 className="block-title" id={`standings-${board.id}`}>
        Standings
      </h2>
      <p className="note">{board.note}</p>
      <div className={board.groups.length > 1 ? 'pair-grid' : 'mt-5'}>
        {board.groups.map((group) => (
          <Standings key={group.title ?? 'table'} group={group} />
        ))}
      </div>
    </section>
  );

  const playoffs = (
    <section className="block" aria-labelledby={`playoffs-${board.id}`}>
      <h2 className="block-title" id={`playoffs-${board.id}`}>
        {board.playoffTitle}
      </h2>
      <p className="note">{board.playoffNote}</p>
      {board.playoffs.length > 0 && (
        <div className="pair-grid">
          {board.playoffs.map((card) => (
            <article key={card.stage}>
              <header className="match-head">
                <h3 className="match-title">{card.title}</h3>
                <span className="match-place">{playoffPlace(card)}</span>
              </header>
              <Court
                left={card.left}
                right={card.right}
                scoreA={card.scoreA}
                scoreB={card.scoreB}
                winner={card.winner}
                unset={card.waiting && !card.projected}
              />
            </article>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <article className="session">
      <header>
        <h1 className="session-name">{board.name}</h1>
        <p className="session-facts">
          <strong>{board.status}</strong>
          <span>{board.dateLabel}</span>
          {board.total > 0 && (
            <span>
              {board.scored} of {board.total} round-robin matches scored
            </span>
          )}
        </p>
      </header>

      {board.champion && (
        <p className="champion">
          <strong>{board.champion}</strong> won the tournament
        </p>
      )}

      {board.next.length > 0 && (
        <section className="block" aria-labelledby={`next-${board.id}`}>
          <h2 className="block-title" id={`next-${board.id}`}>
            Next matches
          </h2>
          <div className="pair-grid">
            {board.next.map((match) => (
              <article key={match.court}>
                <header className="match-head">
                  <h3 className="match-title">Court {match.court}</h3>
                  <span className="match-place">Round {match.round}</span>
                </header>
                <Court left={match.left} right={match.right} />
              </article>
            ))}
          </div>
        </section>
      )}

      {playoffsFirst ? (
        <>
          {playoffs}
          {standings}
        </>
      ) : (
        <>
          {standings}
          {playoffs}
        </>
      )}
    </article>
  );
}

function Mast() {
  return (
    <div className="mast">
      <div className="brand">
        <svg className="brand-mark" viewBox="0 0 56 56" aria-hidden="true">
          <path d="M11 21h16M7 28h16M13 35h10" />
          <circle cx="34" cy="28" r="16" />
          <g>
            <circle cx="34" cy="28" r="3.3" />
            <ellipse cx="34" cy="18" rx="3.2" ry="2.2" />
            <ellipse cx="34" cy="38" rx="3.2" ry="2.2" />
            <ellipse cx="25" cy="23" rx="2.3" ry="3" />
            <ellipse cx="25" cy="33" rx="2.3" ry="3" />
            <ellipse cx="43" cy="23" rx="2.3" ry="3" />
            <ellipse cx="43" cy="33" rx="2.3" ry="3" />
          </g>
        </svg>
        Pickle Play
      </div>
      <Refresh />
    </div>
  );
}

export default function Home() {
  return (
    <main className="sheet">
      <Mast />
      <Suspense fallback={<p className="note">Loading scores</p>}>
        <Results />
      </Suspense>
    </main>
  );
}

async function Results() {
  await connection();
  const response = await GET(new NextRequest(`http://localhost/api/sync?code=${SYNC_CODE}`));
  if (!response.ok) {
    return (
      <section className="empty">
        <h1 className="session-name">Scores can’t load</h1>
        <p className="note">The server can’t reach the saved sessions right now. This page tries again every 20 seconds.</p>
      </section>
    );
  }
  const boards = sessionsFromPayload(await response.json()).map(toBoard);

  if (boards.length === 0) {
    return (
      <section className="empty">
        <h1 className="session-name">No session yet</h1>
        <p className="note">Sync a session from the Pickle Play app on your phone. Its matches and standings will appear here.</p>
        <Court left={['Your team']} right={['Their team']} unset />
      </section>
    );
  }

  return boards.map((board) => <Session key={board.id} board={board} />);
}
