import {
  type BaseGameState,
  type GameEngine,
  type GameOutcome,
  type MoveValidationResult,
} from './game-engine.types';

export const CONNECT_FOUR_COLS = 7;
export const CONNECT_FOUR_ROWS = 6;

export type ConnectFourDisc = 1 | 2 | null;

export interface ConnectFourState extends BaseGameState {
  gameType: 'connect_four';
  rows: number;
  cols: number;
  // board[row][col], row 0 = bottom, row 5 = top
  board: ConnectFourDisc[][];
  discs: Record<string, 1 | 2>;
}

export interface ConnectFourMove {
  column: number; // 0..6
}

const DIRECTIONS: ReadonlyArray<[number, number]> = [
  [0, 1], // horizontal
  [1, 0], // vertical
  [1, 1], // diag up-right
  [1, -1], // diag up-left
];

function hasFourInARow(board: ConnectFourDisc[][], row: number, col: number, disc: 1 | 2): boolean {
  const rows = board.length;
  const cols = board[0].length;
  for (const [dr, dc] of DIRECTIONS) {
    let count = 1;
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < rows && c >= 0 && c < cols && board[r][c] === disc) {
        count += 1;
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (count >= 4) return true;
  }
  return false;
}

export class ConnectFourEngine implements GameEngine<ConnectFourState, ConnectFourMove> {
  readonly gameType = 'connect_four' as const;

  createInitialState(players: [string, string]): ConnectFourState {
    if (!players[0] || !players[1] || players[0] === players[1]) {
      throw new Error('Connect Four requires two distinct players.');
    }
    const board: ConnectFourDisc[][] = Array.from({ length: CONNECT_FOUR_ROWS }, () =>
      Array<ConnectFourDisc>(CONNECT_FOUR_COLS).fill(null),
    );
    return {
      gameType: 'connect_four',
      players: [players[0], players[1]],
      rows: CONNECT_FOUR_ROWS,
      cols: CONNECT_FOUR_COLS,
      discs: {
        [players[0]]: 1,
        [players[1]]: 2,
      },
      board,
      currentTurnAccountId: players[0],
      moveCount: 0,
      status: 'in_progress',
      winnerAccountId: null,
    };
  }

  validateMove(
    state: ConnectFourState,
    actorAccountId: string,
    move: ConnectFourMove,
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
    if (
      !move ||
      typeof move.column !== 'number' ||
      !Number.isInteger(move.column) ||
      move.column < 0 ||
      move.column >= state.cols
    ) {
      return { valid: false, reason: 'INVALID_COLUMN' };
    }
    if (state.board[state.rows - 1][move.column] !== null) {
      return { valid: false, reason: 'COLUMN_FULL' };
    }
    return { valid: true };
  }

  applyMove(
    state: ConnectFourState,
    actorAccountId: string,
    move: ConnectFourMove,
  ): ConnectFourState {
    const check = this.validateMove(state, actorAccountId, move);
    if (check.valid === false) {
      throw new Error(check.reason);
    }

    const nextBoard = state.board.map((r) => [...r]);
    let landRow = -1;
    for (let r = 0; r < state.rows; r += 1) {
      if (nextBoard[r][move.column] === null) {
        landRow = r;
        break;
      }
    }
    const disc = state.discs[actorAccountId];
    nextBoard[landRow][move.column] = disc;

    const nextMoveCount = state.moveCount + 1;
    const otherPlayer = state.players[0] === actorAccountId ? state.players[1] : state.players[0];

    let status: ConnectFourState['status'] = 'in_progress';
    let winnerAccountId: string | null = null;
    let currentTurnAccountId: string | null = otherPlayer;

    if (hasFourInARow(nextBoard, landRow, move.column, disc)) {
      status = 'won';
      winnerAccountId = actorAccountId;
      currentTurnAccountId = null;
    } else if (nextMoveCount >= state.rows * state.cols) {
      status = 'draw';
      currentTurnAccountId = null;
    }

    return {
      ...state,
      board: nextBoard,
      moveCount: nextMoveCount,
      status,
      winnerAccountId,
      currentTurnAccountId,
    };
  }

  determineOutcome(state: ConnectFourState): GameOutcome {
    return {
      status: state.status,
      winnerAccountId: state.winnerAccountId,
      scores: {
        [state.players[0]]: state.winnerAccountId === state.players[0] ? 1 : 0,
        [state.players[1]]: state.winnerAccountId === state.players[1] ? 1 : 0,
      },
    };
  }

  serializeState(state: ConnectFourState): string {
    return JSON.stringify(state);
  }

  restoreState(serialized: string): ConnectFourState {
    const parsed = JSON.parse(serialized) as ConnectFourState;
    if (
      !parsed ||
      parsed.gameType !== 'connect_four' ||
      !Array.isArray(parsed.board) ||
      parsed.board.length !== parsed.rows
    ) {
      throw new Error('Invalid serialized Connect Four state.');
    }
    return parsed;
  }
}
