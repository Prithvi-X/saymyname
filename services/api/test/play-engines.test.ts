import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { TicTacToeEngine } from '../src/modules/games/engines/tic-tac-toe.engine';
import { ConnectFourEngine } from '../src/modules/games/engines/connect-four.engine';
import { DotsAndBoxesEngine } from '../src/modules/games/engines/dots-and-boxes.engine';
import { getGameEngine, listPlayGameCatalog } from '../src/modules/games/engines/game-engine.registry';

const P1 = '11111111-1111-4111-8111-111111111111';
const P2 = '22222222-2222-4222-8222-222222222222';
const OUTSIDER = '33333333-3333-4333-8333-333333333333';

describe('Play game engines registry & catalog', () => {
  it('exposes the 3 MVP games and resolves engines cleanly', () => {
    const catalog = listPlayGameCatalog();
    assert.deepEqual(
      catalog.map((g) => g.gameType),
      ['tic_tac_toe', 'connect_four', 'dots_and_boxes'],
    );
    assert.equal(getGameEngine('tic_tac_toe').gameType, 'tic_tac_toe');
    assert.equal(getGameEngine('connect_four').gameType, 'connect_four');
    assert.equal(getGameEngine('dots_and_boxes').gameType, 'dots_and_boxes');
  });
});

describe('TicTacToeEngine (exhaustive)', () => {
  const allWinLines: { name: string; p1: number[]; p2: number[] }[] = [
    { name: 'top row', p1: [0, 1, 2], p2: [3, 4] },
    { name: 'mid row', p1: [3, 4, 5], p2: [0, 1] },
    { name: 'bottom row', p1: [6, 7, 8], p2: [0, 1] },
    { name: 'left col', p1: [0, 3, 6], p2: [1, 2] },
    { name: 'mid col', p1: [1, 4, 7], p2: [0, 2] },
    { name: 'right col', p1: [2, 5, 8], p2: [0, 1] },
    { name: 'diag main', p1: [0, 4, 8], p2: [1, 2] },
    { name: 'diag anti', p1: [2, 4, 6], p2: [0, 1] },
  ];

  for (const line of allWinLines) {
    it(`detects win on ${line.name}`, () => {
      const engine = new TicTacToeEngine();
      let s = engine.createInitialState([P1, P2]);
      s = engine.applyMove(s, P1, { index: line.p1[0] });
      s = engine.applyMove(s, P2, { index: line.p2[0] });
      s = engine.applyMove(s, P1, { index: line.p1[1] });
      s = engine.applyMove(s, P2, { index: line.p2[1] });
      s = engine.applyMove(s, P1, { index: line.p1[2] });
      assert.equal(s.status, 'won');
      assert.equal(s.winnerAccountId, P1);
      assert.equal(engine.validateMove(s, P2, { index: 5 }).valid, false);
    });
  }

  it('rejects invalid players, out-of-turn, occupied, and out-of-range moves', () => {
    const engine = new TicTacToeEngine();
    assert.throws(() => engine.createInitialState([P1, P1]));
    let s = engine.createInitialState([P1, P2]);
    assert.equal(engine.validateMove(s, OUTSIDER, { index: 0 }).valid, false);
    assert.equal(engine.validateMove(s, P2, { index: 0 }).valid, false);
    assert.equal(engine.validateMove(s, P1, { index: -1 }).valid, false);
    assert.equal(engine.validateMove(s, P1, { index: 9 }).valid, false);
    s = engine.applyMove(s, P1, { index: 4 });
    assert.equal(engine.validateMove(s, P2, { index: 4 }).valid, false);
    const restored = engine.restoreState(engine.serializeState(s));
    assert.deepEqual(restored, s);
  });

  it('detects a full-board draw cleanly', () => {
    const engine = new TicTacToeEngine();
    let s = engine.createInitialState([P1, P2]);
    const moves: [string, number][] = [
      [P1, 0], [P2, 1], [P1, 2],
      [P2, 4], [P1, 3], [P2, 5],
      [P1, 7], [P2, 6], [P1, 8],
    ];
    for (const [p, idx] of moves) s = engine.applyMove(s, p, { index: idx });
    assert.equal(s.status, 'draw');
    assert.equal(s.winnerAccountId, null);
    assert.equal(s.currentTurnAccountId, null);
  });
});

describe('ConnectFourEngine (exhaustive)', () => {
  it('detects horizontal win', () => {
    const engine = new ConnectFourEngine();
    let s = engine.createInitialState([P1, P2]);
    const seq: [string, number][] = [
      [P1, 0], [P2, 0],
      [P1, 1], [P2, 1],
      [P1, 2], [P2, 2],
      [P1, 3],
    ];
    for (const [p, col] of seq) s = engine.applyMove(s, p, { column: col });
    assert.equal(s.status, 'won');
    assert.equal(s.winnerAccountId, P1);
    assert.equal(engine.validateMove(s, P2, { column: 4 }).valid, false);
  });

  it('detects vertical win', () => {
    const engine = new ConnectFourEngine();
    let s = engine.createInitialState([P1, P2]);
    const seq: [string, number][] = [
      [P1, 2], [P2, 3],
      [P1, 2], [P2, 3],
      [P1, 2], [P2, 3],
      [P1, 2],
    ];
    for (const [p, col] of seq) s = engine.applyMove(s, p, { column: col });
    assert.equal(s.status, 'won');
    assert.equal(s.winnerAccountId, P1);
  });

  it('detects both diagonal directions', () => {
    const engine = new ConnectFourEngine();
    // Up-right
    let s1 = engine.createInitialState([P1, P2]);
    const upRight: [string, number][] = [
      [P1, 0], [P2, 1],
      [P1, 1], [P2, 2],
      [P1, 2], [P2, 3],
      [P1, 2], [P2, 3],
      [P1, 3], [P2, 6],
      [P1, 3],
    ];
    for (const [p, col] of upRight) s1 = engine.applyMove(s1, p, { column: col });
    assert.equal(s1.status, 'won');
    assert.equal(s1.winnerAccountId, P1);

    // Down-right (mirror columns 6 - col)
    let s2 = engine.createInitialState([P1, P2]);
    for (const [p, col] of upRight) s2 = engine.applyMove(s2, p, { column: 6 - col });
    assert.equal(s2.status, 'won');
    assert.equal(s2.winnerAccountId, P1);
  });

  it('rejects invalid and full columns', () => {
    const engine = new ConnectFourEngine();
    let s = engine.createInitialState([P1, P2]);
    assert.equal(engine.validateMove(s, P1, { column: 7 }).valid, false);
    assert.equal(engine.validateMove(s, P1, { column: -1 }).valid, false);
    for (let i = 0; i < 6; i += 1) {
      s = engine.applyMove(s, i % 2 === 0 ? P1 : P2, { column: 0 });
    }
    const check = engine.validateMove(s, P1, { column: 0 });
    assert.equal(check.valid, false);
    if (check.valid === false) assert.equal(check.reason, 'COLUMN_FULL');
  });

  it('detects a full-board draw with no 4-in-a-row', () => {
    const engine = new ConnectFourEngine();
    let s = engine.createInitialState([P1, P2]);
    // Proven 21/21 Connect Four draw pattern: max run is 3 vertically, 1 horizontally, 3 diagonally.
    const rows = [
      [1, 2, 1, 2, 1, 2, 1],
      [1, 2, 1, 2, 1, 2, 1],
      [1, 2, 1, 2, 1, 2, 1],
      [2, 1, 2, 1, 2, 1, 2],
      [2, 1, 2, 1, 2, 1, 2],
      [2, 1, 2, 1, 2, 1, 2],
    ];
    // Feed exact alternating moves respecting gravity using row-by-row column picks
    const colHeight = [0, 0, 0, 0, 0, 0, 0];
    for (let m = 0; m < 42; m += 1) {
      const turn = s.currentTurnAccountId!;
      const want = turn === P1 ? 1 : 2;
      let picked = -1;
      for (let c = 0; c < 7; c += 1) {
        if (colHeight[c] < 6 && rows[colHeight[c]][c] === want) {
          picked = c;
          break;
        }
      }
      assert.ok(picked >= 0, `expected valid column for move ${m}`);
      s = engine.applyMove(s, turn, { column: picked });
      colHeight[picked] += 1;
    }
    assert.equal(s.status, 'draw');
    assert.equal(s.winnerAccountId, null);
  });
});

describe('DotsAndBoxesEngine (exhaustive)', () => {
  it('validates bounds, rejects duplicate edges, and grants extra turn on single-box completion', () => {
    const engine = new DotsAndBoxesEngine();
    let s = engine.createInitialState([P1, P2], { boxRows: 2, boxCols: 2 });
    assert.equal(engine.validateMove(s, P1, { orientation: 'H', row: 3, col: 0 }).valid, false);
    assert.equal(engine.validateMove(s, P1, { orientation: 'V', row: 0, col: 3 }).valid, false);
    assert.equal(engine.validateMove(s, P1, { orientation: 'H', row: -1, col: 0 }).valid, false);

    s = engine.applyMove(s, P1, { orientation: 'H', row: 0, col: 0 });
    assert.equal(engine.validateMove(s, P2, { orientation: 'H', row: 0, col: 0 }).valid, false);
    s = engine.applyMove(s, P2, { orientation: 'H', row: 1, col: 0 });
    s = engine.applyMove(s, P1, { orientation: 'V', row: 0, col: 0 });
    s = engine.applyMove(s, P2, { orientation: 'V', row: 0, col: 1 });
    assert.equal(s.scores[P2], 1);
    assert.equal(s.currentTurnAccountId, P2);
  });

  it('scores double-box completion in a single shared-edge move and grants extra turn', () => {
    const engine = new DotsAndBoxesEngine();
    let s = engine.createInitialState([P1, P2], { boxRows: 2, boxCols: 2 });
    // Fill outer edges of top row (boxes 0,0 and 0,1), leaving shared middle edge V:0:1 open
    const setup: { orientation: 'H' | 'V'; row: number; col: number }[] = [
      { orientation: 'H', row: 0, col: 0 },
      { orientation: 'H', row: 1, col: 0 },
      { orientation: 'V', row: 0, col: 0 },
      { orientation: 'H', row: 0, col: 1 },
      { orientation: 'H', row: 1, col: 1 },
      { orientation: 'V', row: 0, col: 2 },
    ];
    for (const move of setup) {
      s = engine.applyMove(s, s.currentTurnAccountId!, move);
    }
    const closer = s.currentTurnAccountId!;
    s = engine.applyMove(s, closer, { orientation: 'V', row: 0, col: 1 });
    assert.equal(s.scores[closer], 2);
    assert.equal(s.currentTurnAccountId, closer);
  });

  it('completes a full 2x2 grid with exact total score 4', () => {
    const engine = new DotsAndBoxesEngine();
    let s = engine.createInitialState([P1, P2], { boxRows: 2, boxCols: 2 });
    const allEdges: { orientation: 'H' | 'V'; row: number; col: number }[] = [];
    for (let r = 0; r <= 2; r += 1) {
      for (let c = 0; c < 2; c += 1) allEdges.push({ orientation: 'H', row: r, col: c });
    }
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c <= 2; c += 1) allEdges.push({ orientation: 'V', row: r, col: c });
    }
    for (const move of allEdges) {
      if (s.status !== 'in_progress') break;
      s = engine.applyMove(s, s.currentTurnAccountId!, move);
    }
    assert.notEqual(s.status, 'in_progress');
    assert.equal(s.scores[P1] + s.scores[P2], 4);
    const restored = engine.restoreState(engine.serializeState(s));
    assert.deepEqual(restored, s);
  });
});
