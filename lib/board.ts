export type Player = { id: string; name: string };
export type PlayoffStage = 'qualifier-1' | 'eliminator' | 'qualifier-2' | 'final';
export type Match = {
  id: string;
  court: number;
  stage?: PlayoffStage;
  teamA: string[];
  teamB: string[];
  status: string;
  scoreA?: number;
  scoreB?: number;
  winner?: 'A' | 'B';
};
export type Round = { id: string; number: number; matches: Match[] };
export type Session = {
  id: string;
  name: string;
  date: string;
  players: Player[];
  courtCount: number;
  courtPlayers?: string[][];
  format?: string;
  teams?: string[][];
  rounds: Round[];
  status?: string;
  updatedAt?: string;
  createdAt?: string;
};

const POINTS_PER_WIN = 2;

export const STAGE_NAMES: Record<PlayoffStage, string> = {
  'qualifier-1': 'Qualifier 1',
  eliminator: 'Eliminator',
  'qualifier-2': 'Qualifier 2',
  final: 'Final',
};

const GROUP_SLOTS: Record<PlayoffStage, [string, string]> = {
  'qualifier-1': ['1st on Court 1', '1st on Court 2'],
  eliminator: ['2nd on Court 1', '2nd on Court 2'],
  'qualifier-2': ['Qualifier 1 loser', 'Eliminator winner'],
  final: ['Qualifier 1 winner', 'Qualifier 2 winner'],
};

const OPEN_SLOTS: Record<PlayoffStage, [string, string]> = {
  'qualifier-1': ['1st place', '2nd place'],
  eliminator: ['3rd place', '4th place'],
  'qualifier-2': ['Qualifier 1 loser', 'Eliminator winner'],
  final: ['Qualifier 1 winner', 'Qualifier 2 winner'],
};

type Totals = {
  playerId: string;
  name: string;
  played: number;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
};

export type StandingRow = {
  id: string;
  name: string;
  played: number;
  wins: number;
  losses: number;
  pointDifference: number;
  points: number;
  mark?: 'Qualifying' | 'Through';
};

export type GroupMatch = {
  id: string;
  round: number;
  court: number;
  left: string[];
  right: string[];
  scoreA?: number;
  scoreB?: number;
  winner?: 'A' | 'B';
};

export type StandingGroup = { title?: string; rows: StandingRow[]; matches: GroupMatch[] };

export type PlayoffCard = {
  stage: PlayoffStage;
  title: string;
  court?: number;
  left: string[];
  right: string[];
  scoreA?: number;
  scoreB?: number;
  winner?: 'A' | 'B';
  waiting: boolean;
  projected: boolean;
};

export type NextMatch = { court: number; round: number; left: string[]; right: string[] };

export type CourtFixtures = { court: number; matches: GroupMatch[] };

export type Board = {
  id: string;
  /** Every round-robin match by court. Only filled before the first one starts. */
  fixtures: CourtFixtures[];
  next: NextMatch[];
  name: string;
  dateLabel: string;
  status: string;
  scored: number;
  total: number;
  groups: StandingGroup[];
  note: string;
  playoffTitle: string;
  playoffNote: string;
  playoffs: PlayoffCard[];
  champion?: string;
};

function isSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const session = value as Session;
  return typeof session.id === 'string' && typeof session.name === 'string' && Array.isArray(session.players) && Array.isArray(session.rounds);
}

export function sessionsFromPayload(payload: unknown): Session[] {
  const sessions = (payload as { sessions?: unknown } | null)?.sessions;
  if (!Array.isArray(sessions)) return [];
  return sessions.filter(isSession).sort((a, b) => (b.updatedAt ?? b.createdAt ?? '').localeCompare(a.updatedAt ?? a.createdAt ?? ''));
}

function roundRobinRounds(session: Session) {
  return session.rounds.filter((round) => round.matches.every((match) => !match.stage));
}

function roundRobinDone(session: Session) {
  const rounds = roundRobinRounds(session);
  return rounds.length > 0 && rounds.every((round) => round.matches.every((match) => match.status === 'completed'));
}

function teamStandings(session: Session): (StandingRow & { team: string[] })[] {
  const names = new Map(session.players.map((player) => [player.id, player.name]));
  const teams = new Map<string, string[]>((session.teams ?? []).map((team, index) => [`team-${index}`, team]));
  const keyOf = new Map([...teams].flatMap(([key, team]) => team.map((id) => [id, key] as const)));
  const entrants = [...teams].map(([id, team]) => ({
    id,
    name: team.map((player) => names.get(player) ?? 'Unknown player').join(' & '),
  }));
  const rounds = roundRobinRounds(session).map((round) => ({
    ...round,
    matches: round.matches.map((match) => ({
      ...match,
      teamA: [keyOf.get(match.teamA[0]) ?? ''],
      teamB: [keyOf.get(match.teamB[0]) ?? ''],
    })),
  }));

  const totals = new Map<string, Totals>(
    entrants.map((team) => [team.id, { playerId: team.id, name: team.name, played: 0, wins: 0, losses: 0, pointsFor: 0, pointsAgainst: 0 }]),
  );

  for (const round of rounds) {
    for (const match of round.matches) {
      if (match.status !== 'completed' || !Number.isInteger(match.scoreA) || !Number.isInteger(match.scoreB) || match.scoreA === match.scoreB) continue;
      const scoreA = match.scoreA!;
      const scoreB = match.scoreB!;
      const apply = (id: string, scored: number, conceded: number) => {
        const row = totals.get(id);
        if (!row) return;
        row.played += 1;
        row.wins += scored > conceded ? 1 : 0;
        row.losses += scored < conceded ? 1 : 0;
        row.pointsFor += scored;
        row.pointsAgainst += conceded;
      };
      apply(match.teamA[0], scoreA, scoreB);
      apply(match.teamB[0], scoreB, scoreA);
    }
  }

  return [...totals.values()]
    .flatMap((row) => {
      const team = teams.get(row.playerId);
      if (!team) return [];
      return [{ ...row, id: row.playerId, team, pointDifference: row.pointsFor - row.pointsAgainst, points: row.wins * POINTS_PER_WIN }];
    })
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.pointDifference - a.pointDifference ||
        b.pointsFor - a.pointsFor ||
        a.name.localeCompare(b.name),
    );
}

function playerName(session: Session, id: string) {
  return session.players.find((player) => player.id === id)?.name ?? 'Unknown player';
}

function pairNames(session: Session, ids: string[]) {
  return ids.map((id) => playerName(session, id));
}

function matchWinner(match: Match): 'A' | 'B' | undefined {
  if (match.winner === 'A' || match.winner === 'B') return match.winner;
  if (match.status !== 'completed' || !Number.isInteger(match.scoreA) || !Number.isInteger(match.scoreB) || match.scoreA === match.scoreB) return undefined;
  return match.scoreA! > match.scoreB! ? 'A' : 'B';
}

// Round-robin matches in playing order; pass a group's player ids to keep only its matches.
function groupMatches(session: Session, ids?: string[]): GroupMatch[] {
  return roundRobinRounds(session).flatMap((round) =>
    round.matches
      .filter((match) => !ids || ids.includes(match.teamA[0]))
      .map((match) => ({
        id: match.id,
        round: round.number,
        court: match.court,
        left: pairNames(session, match.teamA),
        right: pairNames(session, match.teamB),
        scoreA: match.status === 'completed' ? match.scoreA : undefined,
        scoreB: match.status === 'completed' ? match.scoreB : undefined,
        winner: matchWinner(match),
      })),
  );
}

function courtFixtures(session: Session): CourtFixtures[] {
  const matches = groupMatches(session);
  const courts = [...new Set(matches.map((match) => match.court))].sort((a, b) => a - b);
  return courts.map((court) => ({ court, matches: matches.filter((match) => match.court === court) }));
}

// The first round-robin match on each court that has no score yet.
function nextMatches(session: Session): NextMatch[] {
  if (session.status === 'completed') return [];
  const byCourt = new Map<number, NextMatch>();
  for (const round of roundRobinRounds(session)) {
    for (const match of round.matches) {
      if (match.status === 'completed' || byCourt.has(match.court)) continue;
      byCourt.set(match.court, {
        court: match.court,
        round: round.number,
        left: pairNames(session, match.teamA),
        right: pairNames(session, match.teamB),
      });
    }
  }
  return [...byCourt.values()].sort((a, b) => a.court - b.court);
}

function formatDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function toBoard(session: Session): Board {
  const tournament = session.format === 'tournament' && (session.teams?.length ?? 0) >= 2;
  const rows = tournament ? teamStandings(session) : [];
  const grouped = (session.courtPlayers?.length ?? 0) > 1;
  const places = !tournament ? 0 : grouped ? 2 : (session.teams?.length ?? 0) > 3 ? 4 : (session.teams?.length ?? 0) === 3 ? 2 : 0;
  const done = roundRobinDone(session);
  const played = rows.some((row) => row.played > 0);
  const mark = (index: number, row: StandingRow): StandingRow['mark'] =>
    row.played > 0 && index < places ? (done ? 'Through' : 'Qualifying') : undefined;

  const groups: StandingGroup[] = tournament
    ? grouped
      ? (session.courtPlayers ?? []).map((ids, index) => ({
          title: `Court ${index + 1}`,
          rows: rows.filter((row) => ids.includes(row.team[0])).map((row, rowIndex) => ({ ...row, mark: mark(rowIndex, row) })),
          matches: groupMatches(session, ids),
        }))
      : [{ rows: rows.map((row, index) => ({ ...row, mark: mark(index, row) })), matches: groupMatches(session) }]
    : [
        {
          rows: session.players.map((player) => ({
            id: player.id,
            name: player.name,
            played: 0,
            wins: 0,
            losses: 0,
            pointDifference: 0,
            points: 0,
          })),
          matches: groupMatches(session),
        },
      ];

  const robin = roundRobinRounds(session).flatMap((round) => round.matches);
  const scored = robin.filter((match) => match.status === 'completed').length;
  const notStarted = session.status !== 'completed' && robin.length > 0 && robin.every((match) => match.status === 'scheduled');
  const teamCount = session.teams?.length ?? 0;
  const stages: PlayoffStage[] = !tournament ? [] : teamCount > 3 ? ['qualifier-1', 'eliminator', 'qualifier-2', 'final'] : teamCount === 3 ? ['final'] : [];
  const slots = grouped ? GROUP_SLOTS : OPEN_SLOTS;
  const order = grouped
    ? (session.courtPlayers ?? []).map((ids) => rows.filter((row) => ids.includes(row.team[0])).map((row) => row.team))
    : [rows.map((row) => row.team)];
  const seeds = grouped && order.length === 2 ? [order[0][0], order[1][0], order[0][1], order[1][1]] : order[0];

  const playoffs: PlayoffCard[] = stages.map((stage) => {
    const match = session.rounds.flatMap((round) => round.matches).find((item) => item.stage === stage);
    if (match) {
      return {
        stage,
        title: STAGE_NAMES[stage],
        court: match.court,
        left: pairNames(session, match.teamA),
        right: pairNames(session, match.teamB),
        scoreA: match.status === 'completed' ? match.scoreA : undefined,
        scoreB: match.status === 'completed' ? match.scoreB : undefined,
        winner: matchWinner(match),
        waiting: false,
        projected: false,
      };
    }
    const seeded =
      done && stage === 'qualifier-1' && seeds[0] && seeds[1]
        ? [seeds[0], seeds[1]]
        : done && stage === 'eliminator' && seeds[2] && seeds[3]
          ? [seeds[2], seeds[3]]
          : done && stage === 'final' && teamCount === 3 && seeds[0] && seeds[1]
            ? [seeds[0], seeds[1]]
            : undefined;
    return {
      stage,
      title: STAGE_NAMES[stage],
      left: seeded ? pairNames(session, seeded[0]) : [slots[stage][0]],
      right: seeded ? pairNames(session, seeded[1]) : [slots[stage][1]],
      waiting: true,
      projected: Boolean(seeded),
    };
  });

  const final = session.rounds.flatMap((round) => round.matches).find((match) => match.stage === 'final');
  const finalWinner = final ? matchWinner(final) : undefined;
  const championTeam = final && finalWinner ? (finalWinner === 'A' ? final.teamA : final.teamB) : undefined;
  const champion = championTeam
    ? pairNames(session, championTeam).join(' & ')
    : teamCount === 2 && done
      ? rows[0]?.name
      : undefined;

  const playoffNote = !tournament
    ? 'Playoffs are for tournament sessions.'
    : stages.length === 0
      ? 'These two pairs decide it in the round robin.'
      : done
        ? 'The round robin is finished. Qualifiers below follow the table.'
        : grouped
          ? 'Teams are set when the round robin ends. The top 2 from each court go through.'
          : teamCount === 3
            ? 'Teams are set when the round robin ends. The top 2 play the final.'
            : 'Teams are set when the round robin ends. The top 4 go through.';

  return {
    id: session.id,
    name: session.name,
    dateLabel: formatDate(session.date),
    status: session.status === 'completed' ? 'Finished' : notStarted ? 'Scheduled' : 'In progress',
    fixtures: notStarted ? courtFixtures(session) : [],
    next: nextMatches(session),
    scored,
    total: robin.length,
    groups,
    note: played
      ? `${POINTS_PER_WIN} points for a win. Ties break on point difference, then points scored. Only round-robin matches count.`
      : 'Rankings appear when the first score is saved. Only round-robin matches count.',
    playoffTitle: teamCount === 3 ? 'Final' : 'Playoffs',
    playoffNote,
    playoffs,
    champion,
  };
}
