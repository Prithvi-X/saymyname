import {
  type BaseGameState,
  type GameEngine,
  type GameOutcome,
  type MoveValidationResult,
} from './game-engine.types';

export type TicTacToeMark = 'X' | 'O';
export type TicTacToeCell = TicTacToeMark | null;

export interface TicTacToeState extends BaseGameState {
  gameType: 'tic_tac_toe';
  board: TicTacToeCell[];
  marks: Record<string, TicTacToeMark>;
}

export interface TicTacToeMove {
  index: number; // 0..8
}

const WIN_LINES: ReadonlyArray<[number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function findWinnerMark(board: TicTacToeCell[]): TicTacToeMark | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[b] === board[c]) {
      return board[a];
    }
  }
  return null;
}

export class TicTacToeEngine implements GameEngine<TicTacToeState, TicTacToeMove> {
  readonly gameType = 'tic_tac_toe' as const;

  createInitialState(players: [string, string]): TicTacToeState {
    if (!players[0] || !players[1] || players[0] === players[1]) {
      throw new Error('Tic Tac Toe requires two distinct players.');
    }
    return {
      gameType: 'tic_tac_toe',
      players: [players[0], players[1]],
      marks: {
        [players[0]]: 'X',
        [players[1]]: 'O',
      },
      board: Array<TicTacToeCell>(9).fill(null),
      currentTurnAccountId: players[0],
      moveCount: 0,
      status: 'in_progress',
      winnerAccountId: null,
    };
  }

  validateMove(
    state: TicTacToeState,
    actorAccountId: string,
    move: TicTacToeMove,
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
      typeof move.index !== 'number' ||
      !Number.isInteger(move.index) ||
      move.index < 0 ||
      move.index > 8
    ) {
      return { valid: false, reason: 'INVALID_CELL_INDEX' };
    }
    if (state.board[move.index] !== null) {
      return { valid: false, reason: 'CELL_ALREADY_OCCUPIED' };
    }
    return { valid: true };
  }

  applyMove(
    state: TicTacToeState,
    actorAccountId: string,
    move: TicTacToeMove,
  ): TicTacToeState {
    const check = this.validateMove(state, actorAccountId, move);
    if (check.valid === false) {
      throw new Error(check.reason);
    }

    const nextBoard = [...state.board];
    nextBoard[move.index] = state.marks[actorAccountId];
    const nextMoveCount = state.moveCount + 1;
    const winnerMark = findWinnerMark(nextBoard);
    const otherPlayer = state.players[0] === actorAccountId ? state.players[1] : state.players[0];

    let status: TicTacToeState['status'] = 'in_progress';
    let winnerAccountId: string | null = null;
    let currentTurnAccountId: string | null = otherPlayer;

    if (winnerMark) {
      status = 'won';
      winnerAccountId = actorAccountId;
      currentTurnAccountId = null;
    } else if (nextMoveCount >= 9) {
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

  determineOutcome(state: TicTacToeState): GameOutcome {
    const scores: Record<string, number> = {
      [state.players[0]]: state.winnerAccountId === state.players[0] ? 1 : 0,
      [state.players[1]]: state.winnerAccountId === state.players[1] ? 1 : 0,
    };
    return {
      status: state.status,
      winnerAccountId: state.winnerAccountId,
      scores,
    };
  }

  serializeState(state: TicTacToeState): string {
    return JSON.stringify(state);
  }

  restoreState(serialized: string): TicTacToeState {
    const parsed = JSON.parse(serialized) as TicTacToeState;
    if (
      !parsed ||
      parsed.gameType !== 'tic_tac_toe' ||
      !Array.isArray(parsed.board) ||
      parsed.board.length !== 9 ||
      !Array.isArray(parsed.players) ||
      parsed.players.length !== 2
    ) {
      throw new Error('Invalid serialized Tic Tac Toe state.');
    }
    return parsed;
  }
}
