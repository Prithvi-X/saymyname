export type PlayGameType = 'tic_tac_toe' | 'connect_four' | 'dots_and_boxes';

export interface PlayGameCatalogEntry {
  gameType: PlayGameType;
  title: string;
  description: string;
  playerCount: 2;
  estimatedMinutes: number;
  available: boolean;
}

export const PLAY_GAME_CATALOG: ReadonlyArray<PlayGameCatalogEntry> = [
  {
    gameType: 'tic_tac_toe',
    title: 'Tic Tac Toe',
    description: 'Classic 3 × 3 grid. Line up three marks to win.',
    playerCount: 2,
    estimatedMinutes: 2,
    available: true,
  },
  {
    gameType: 'connect_four',
    title: 'Connect Four',
    description: 'Drop pieces into a 7 × 6 board and connect four in a row.',
    playerCount: 2,
    estimatedMinutes: 4,
    available: true,
  },
  {
    gameType: 'dots_and_boxes',
    title: 'Dots & Boxes',
    description: 'Draw edges, close boxes to earn extra turns, and outscore your opponent.',
    playerCount: 2,
    estimatedMinutes: 5,
    available: true,
  },
];

export type GameOutcomeStatus = 'in_progress' | 'won' | 'draw';

export interface GameOutcome {
  status: GameOutcomeStatus;
  winnerAccountId: string | null;
  scores: Record<string, number>;
}

export type MoveValidationResult =
  | { valid: true }
  | { valid: false; reason: string };

export interface BaseGameState {
  gameType: PlayGameType;
  players: [string, string];
  currentTurnAccountId: string | null;
  moveCount: number;
  status: GameOutcomeStatus;
  winnerAccountId: string | null;
}

export interface GameEngine<TState extends BaseGameState, TMove> {
  readonly gameType: PlayGameType;
  createInitialState(players: [string, string], config?: Record<string, unknown>): TState;
  validateMove(state: TState, actorAccountId: string, move: TMove): MoveValidationResult;
  applyMove(state: TState, actorAccountId: string, move: TMove): TState;
  determineOutcome(state: TState): GameOutcome;
  serializeState(state: TState): string;
  restoreState(serialized: string): TState;
}
