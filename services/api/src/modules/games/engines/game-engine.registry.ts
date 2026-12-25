import { ConnectFourEngine } from './connect-four.engine';
import { DotsAndBoxesEngine } from './dots-and-boxes.engine';
import {
  PLAY_GAME_CATALOG,
  type BaseGameState,
  type GameEngine,
  type PlayGameType,
} from './game-engine.types';
import { TicTacToeEngine } from './tic-tac-toe.engine';

const engines: Record<PlayGameType, GameEngine<BaseGameState, unknown>> = {
  tic_tac_toe: new TicTacToeEngine() as unknown as GameEngine<BaseGameState, unknown>,
  connect_four: new ConnectFourEngine() as unknown as GameEngine<BaseGameState, unknown>,
  dots_and_boxes: new DotsAndBoxesEngine() as unknown as GameEngine<BaseGameState, unknown>,
};

export function getGameEngine(gameType: PlayGameType): GameEngine<BaseGameState, unknown> {
  const engine = engines[gameType];
  if (!engine) {
    throw new Error(`Unsupported game type: ${String(gameType)}`);
  }
  return engine;
}

export function listPlayGameCatalog() {
  return PLAY_GAME_CATALOG;
}
