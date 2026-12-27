// Everything shown on /handbook. Edit the text here; the page lays it out.

// Shown under the title. Set it to '' once the real details are in.
export const NOTICE = 'Sample text for now. The final details and rules will be posted here before the tournament.';

export const DETAILS: { label: string; text: string }[] = [
  { label: 'Date', text: 'Saturday, to be confirmed' },
  { label: 'Venue', text: 'Sample Sports Centre, Courts 1 and 2' },
  { label: 'Check-in', text: '8:00 am, 30 minutes before the first match' },
  { label: 'Format', text: 'Doubles. A round robin on each court, then playoffs' },
  { label: 'Bring', text: 'Your paddle, court shoes and water. Balls are provided' },
  { label: 'Contact', text: 'The organiser’s desk, next to Court 1' },
];

export const RULES: { title: string; points: string[] }[] = [
  {
    title: 'Round robin',
    points: [
      'You play every other team in your court’s group once.',
      'A win is worth 2 points. A loss is worth none.',
      'Ties are broken on point difference, then on points scored.',
      'The top 2 teams from each court go through to the playoffs.',
    ],
  },
  {
    title: 'Playoffs',
    points: [
      'The two group winners play Qualifier 1. The winner goes straight to the final.',
      'The two runners-up play the Eliminator. The loser is out.',
      'The loser of Qualifier 1 plays the winner of the Eliminator in Qualifier 2.',
      'The winner of Qualifier 2 takes the other place in the final.',
    ],
  },
  {
    title: 'Scoring',
    points: ['Games are played to 11, and you must win by 2.', 'Only the serving team can score.', 'Call the score out loud before every serve.'],
  },
  {
    title: 'Serving',
    points: [
      'Serve underarm and diagonally, from behind the baseline.',
      'The serve must land past the kitchen line in the opposite service box.',
      'The ball must bounce once on each side before anyone can volley.',
    ],
  },
  {
    title: 'The kitchen',
    points: [
      'You can’t volley while standing in the kitchen or touching its line.',
      'Your momentum can’t carry you into the kitchen after a volley.',
      'You can step in at any time to play a ball that has bounced.',
    ],
  },
  {
    title: 'On the day',
    points: [
      'Be at your court when your match is next. A team more than 10 minutes late forfeits.',
      'Players call their own lines. If the two teams can’t agree, replay the point.',
      'Both teams confirm the score before it’s entered.',
      'The organiser’s decision is final.',
    ],
  },
];
