import { BOARD_SIZE, DIFFICULTIES, createBoard } from './grid.js';

export function createGameState(diff = 'normal') {
  const cfg = DIFFICULTIES[diff];
  const board = createBoard(cfg);

  return {
    board,
    cfg,
    difficulty: diff,
    catId: board.centerId,
    moveCount: 0,
    setupBlocksPlaced: 0,
    noPathStreak: 0,
    lastCatSteps: 0,
    status: 'setup', // 'setup' | 'playing' | 'player-won' | 'cat-won'
    message: `Setup phase: place ${cfg.setupBlocks} opening blocks.`,
    isResolving: false,
    showSearch: false,
    showProtected: false,
    lastSearch: {
      path: null,
      visitedOrder: [],
      targetGateId: null,
    },
  };
}

export function resetGameState(state, diff) {
  const nextDiff = diff ?? state.difficulty;
  const nextState = createGameState(nextDiff);
  Object.assign(state, nextState);
  return state;
}

export function canBlockTile(state, tile) {
  const canAct =
    (state.status === 'setup' || state.status === 'playing') && !state.isResolving;
  return (
    canAct &&
    Boolean(tile) &&
    tile.id !== state.catId &&
    tile.state === 'empty' &&
    !state.board.isProtected(tile)
  );
}
