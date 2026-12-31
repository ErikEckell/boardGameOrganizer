import { describe, expect, it } from 'vitest';

import { buildMatch, buildPlayer } from '../../test/buildMatch';
import { buildSides, INITIAL_RESULTS, readResults } from './matchResults';

const ERIK = 1;
const LUIS = 2;
const MARTA = 3;

describe('buildSides', () => {
  it('gives each player a side of their own in a competitive match, also with a tie', () => {
    const sides = buildSides('competitive', [ERIK, LUIS, MARTA], {
      ...INITIAL_RESULTS,
      byPlayer: {
        [ERIK]: { isWinner: true, scoreText: '61,5' },
        [LUIS]: { isWinner: true, scoreText: '61.5' },
      },
    });

    expect(sides).toEqual([
      { player_ids: [ERIK], is_winner: true, score: 61.5, name: null },
      { player_ids: [LUIS], is_winner: true, score: 61.5, name: null },
      { player_ids: [MARTA], is_winner: false, score: null, name: null },
    ]);
  });

  it('puts everyone together in a cooperative match', () => {
    const sides = buildSides('cooperative', [ERIK, LUIS], {
      ...INITIAL_RESULTS,
      everyone: { isWinner: false, scoreText: '-3' },
    });

    expect(sides).toEqual([{ player_ids: [ERIK, LUIS], is_winner: false, score: -3, name: null }]);
  });

  it('leaves out empty teams, and puts who has no team in the first one', () => {
    const sides = buildSides('team_based', [ERIK, LUIS, MARTA], {
      ...INITIAL_RESULTS,
      teams: [
        { name: ' Rojos ', isWinner: false, scoreText: '' },
        { name: 'Vacío', isWinner: true, scoreText: '9' },
        { name: '  ', isWinner: true, scoreText: '-' },
      ],
      teamByPlayer: { [LUIS]: 2 },
    });

    expect(sides).toEqual([
      { player_ids: [ERIK, MARTA], is_winner: false, score: null, name: 'Rojos' },
      { player_ids: [LUIS], is_winner: true, score: null, name: null },
    ]);
  });
});

describe('readResults', () => {
  const erik = buildPlayer(ERIK, 'erik');
  const luis = buildPlayer(LUIS, 'Luis');

  it.each([
    buildMatch(),
    buildMatch({
      mode: 'cooperative',
      sides: [{ name: null, score: 1000.25, is_winner: false, players: [erik, luis] }],
    }),
    buildMatch({
      mode: 'team_based',
      sides: [
        { name: 'Rojos', score: -3, is_winner: false, players: [luis] },
        { name: null, score: 0, is_winner: true, players: [erik] },
      ],
    }),
  ])('shows a saved $mode match so that saving it again changes nothing', (match) => {
    const playerIds = match.sides.flatMap(({ players }) =>
      players.map(({ player_id }) => player_id),
    );

    expect(buildSides(match.mode, playerIds, readResults(match))).toEqual(
      match.sides.map(({ name, score, is_winner, players }) => ({
        player_ids: players.map(({ player_id }) => player_id),
        is_winner,
        score,
        name,
      })),
    );
  });
});
