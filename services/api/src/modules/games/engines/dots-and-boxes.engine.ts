import {
  type BaseGameState,
  type GameEngine,
  type GameOutcome,
  type MoveValidationResult,
} from './game-engine.types';

export interface DotsAndBoxesState extends BaseGameState {
  gameType: 'dots_and_boxes';
  boxRows: number; // e.g., 3 for a 4x4 dot grid
  boxCols: number; // e.g., 3 for a 4x4 dot grid
  // Horizontal edge key: "H:r:c" (r in 0..boxRows, c in 0..boxCols-1)
  // Vertical edge key:   "V:r:c" (r in 0..boxRows-1, c in 0..boxCols)
  edges: Record<string, string>;
  // Box owner key: "B:r:c" -> accountId
  boxes: Record<string, string>;
  scores: Record<string, number>;
}

export interface DotsAndBoxesMove {
  orientation: 'H' | 'V';
  row: number;
  col: number;
}

const DEFAULT_BOX_ROWS = 3;
const DEFAULT_BOX_COLS = 3;

function edgeKey(move: DotsAndBoxesMove): string {
  return `${move.orientation}:${move.row}:${move.col}`;
}

export class DotsAndBoxesEngine implements GameEngine<DotsAndBoxesState, DotsAndBoxesMove> {
  readonly gameType = 'dots_and_boxes' as const;

  createInitialState(
    players: [string, string],
    config?: Record<string, unknown>,
  ): DotsAndBoxesState {
    if (!players[0] || !players[1] || players[0] === players[1]) {
      throw new Error('Dots & Boxes requires two distinct players.');
    }
    const rawRows = Number(config?.boxRows ?? DEFAULT_BOX_ROWS);
    const rawCols = Number(config?.boxCols ?? DEFAULT_BOX_COLS);
    const boxRows = Number.isInteger(rawRows) ? Math.max(2, Math.min(6, rawRows)) : DEFAULT_BOX_ROWS;
    const boxCols = Number.isInteger(rawCols) ? Math.max(2, Math.min(6, rawCols)) : DEFAULT_BOX_COLS;

    return {
      gameType: 'dots_and_boxes',
      players: [players[0], players[1]],
      boxRows,
      boxCols,
      edges: {},
      boxes: {},
      scores: {
        [players[0]]: 0,
        [players[1]]: 0,
      },
      currentTurnAccountId: players[0],
      moveCount: 0,
      status: 'in_progress',
      winnerAccountId: null,
    };
  }

  validateMove(
    state: DotsAndBoxesState,
    actorAccountId: string,
    move: DotsAndBoxesMove,
  ): MoveValidationResult {
    if (state.status !== 'in_progress') {
      return { valid: false, reason: 'GAME_ALREADY_FINISHED' };
    }
    if (!state.players.includes(actorAccountId)) {
      return { valid: false, reason: 'NOT_A_PARTICIPANT' };
    }
    if (state.currentTurnAccountId !== actorAccountId) {
      return { valid: false, reason: 'NOT_YOUR_TURN' };
    }
    if (!move || (move.orientation !== 'H' && move.orientation !== 'V')) {
      return { valid: false, reason: 'INVALID_EDGE_ORIENTATION' };
    }
    if (!Number.isInteger(move.row) || !Number.isInteger(move.col) || move.row < 0 || move.col < 0) {
      return { valid: false, reason: 'INVALID_EDGE_COORDS' };
    }
    if (move.orientation === 'H') {
      if (move.row > state.boxRows || move.col >= state.boxCols) {
        return { valid: false, reason: 'EDGE_OUT_OF_BOUNDS' };
      }
    } else if (move.row >= state.boxRows || move.col > state.boxCols) {
      return { valid: false, reason: 'EDGE_OUT_OF_BOUNDS' };
    }
    if (state.edges[edgeKey(move)]) {
      return { valid: false, reason: 'EDGE_ALREADY_TAKEN' };
    }
    return { valid: true };
  }

  applyMove(
    state: DotsAndBoxesState,
    actorAccountId: string,
    move: DotsAndBoxesMove,
  ): DotsAndBoxesState {
    const check = this.validateMove(state, actorAccountId, move);
    if (check.valid === false) {
      throw new Error(check.reason);
    }

    const nextEdges = { ...state.edges, [edgeKey(move)]: actorAccountId };
    const nextBoxes = { ...state.boxes };
    const nextScores = { ...state.scores };

    const isBoxComplete = (r: number, c: number): boolean => {
      if (r < 0 || r >= state.boxRows || c < 0 || c >= state.boxCols) return false;
      return Boolean(
        nextEdges[`H:${r}:${c}`] &&
          nextEdges[`H:${r + 1}:${c}`] &&
          nextEdges[`V:${r}:${c}`] &&
          nextEdges[`V:${r}:${c + 1}`],
      );
    };

    const adjacentBoxes: [number, number][] =
      move.orientation === 'H'
        ? [
            [move.row - 1, move.col],
            [move.row, move.col],
          ]
        : [
            [move.row, move.col - 1],
            [move.row, move.col],
          ];

    let completedThisTurn = 0;
    for (const [br, bc] of adjacentBoxes) {
      const bKey = `B:${br}:${bc}`;
      if (!nextBoxes[bKey] && isBoxComplete(br, bc)) {
        nextBoxes[bKey] = actorAccountId;
        completedThisTurn += 1;
      }
    }

    if (completedThisTurn > 0) {
      nextScores[actorAccountId] = (nextScores[actorAccountId] ?? 0) + completedThisTurn;
    }

    const totalBoxes = state.boxRows * state.boxCols;
    const completedTotal = Object.keys(nextBoxes).length;
    const otherPlayer = state.players[0] === actorAccountId ? state.players[1] : state.players[0];

    let status: DotsAndBoxesState['status'] = 'in_progress';
    let winnerAccountId: string | null = null;
    // Extra turn granted whenever the player completes at least one box
    let currentTurnAccountId: string | null = completedThisTurn > 0 ? actorAccountId : otherPlayer;

    if (completedTotal >= totalBoxes) {
      currentTurnAccountId = null;
      const s0 = nextScores[state.players[0]] ?? 0;
      const s1 = nextScores[state.players[1]] ?? 0;
      if (s0 > s1) {
        status = 'won';
        winnerAccountId = state.players[0];
      } else if (s1 > s0) {
        status = 'won';
        winnerAccountId = state.players[1];
      } else {
        status = 'draw';
      }
    }

    return {
      ...state,
      edges: nextEdges,
      boxes: nextBoxes,
      scores: nextScores,
      moveCount: state.moveCount + 1,
      status,
      winnerAccountId,
      currentTurnAccountId,
    };
  }

  determineOutcome(state: DotsAndBoxesState): GameOutcome {
    return {
      status: state.status,
      winnerAccountId: state.winnerAccountId,
      scores: { ...state.scores },
    };
  }

  serializeState(state: DotsAndBoxesState): string {
    return JSON.stringify(state);
  }

  restoreState(serialized: string): DotsAndBoxesState {
    const parsed = JSON.parse(serialized) as DotsAndBoxesState;
    if (!parsed || parsed.gameType !== 'dots_and_boxes' || typeof parsed.edges !== 'object') {
      throw new Error('Invalid serialized Dots & Boxes state.');
    }
    return parsed;
  }
}
