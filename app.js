import { createGameState, resetGameState, canBlockTile } from './scripts/gameState.js';
import { planCatTurn } from './scripts/catAI.js';
import { findShortestPathToGates } from './scripts/bfs.js';
import { pause } from './scripts/utils.js';
import { renderGame } from './scripts/renderer.js';

// ── DOM refs ────────────────────────────────────────────────────────────────
const dom = {
  board:        document.getElementById('board'),
  restartBtn:   document.getElementById('restartBtn'),
  ovBtn:        document.getElementById('ovBtn'),
  showSearch:   document.getElementById('chkSearch'),
  showProtected:document.getElementById('chkProtected'),
  moveCount:    document.getElementById('sMoves'),
  catSteps:     document.getElementById('sCatSteps'),
  pathLen:      document.getElementById('sPathLen'),
  statusLabel:  document.getElementById('sStatus'),
  messageText:  document.getElementById('msgText'),
  trapFrac:     document.getElementById('trapFrac'),
  trapFill:     document.getElementById('trapFill'),
  overlay:      document.getElementById('overlay'),
  overlayKicker:  document.getElementById('ovKicker'),
  overlayTitle:   document.getElementById('ovTitle'),
  overlayMessage: document.getElementById('ovMsg'),
};

// ── State ────────────────────────────────────────────────────────────────────
let currentDiff = 'normal';
let state = createGameState(currentDiff);

function sync() {
  renderGame(dom, state);
}

// ── Cat turn resolver ────────────────────────────────────────────────────────
async function resolveCatTurn() {
  state.isResolving = true;
  state.message = 'Cat is calculating BFS shortest path...';
  sync();

  const plan = planCatTurn(state);
  await pause(state.cfg.catDelay);

  if (!plan.path) {
    state.noPathStreak += 1;
    state.lastCatSteps = 0;
    if (state.noPathStreak >= state.cfg.trapConfirmTurns) {
      state.status = 'player-won';
      state.message = 'All gates blocked! Cat has no BFS path — TRAPPED!';
    } else {
      const needed = state.cfg.trapConfirmTurns - state.noPathStreak;
      state.message = `No path found! Hold for ${needed} more turn(s) to win.`;
    }
    state.isResolving = false;
    sync();
    return;
  }

  state.noPathStreak = 0;
  const destination = plan.path[1] ?? plan.path[0];
  state.catId = destination;
  state.lastCatSteps = 1;

  if (state.board.isGate(destination)) {
    state.status = 'cat-won';
    state.message = 'The cat reached an escape gate via BFS!';
  } else {
    state.message = 'Cat moved. Your turn: block another tile.';
  }

  state.isResolving = false;
  sync();
}

// ── Tile click handler ───────────────────────────────────────────────────────
async function handleTileClick(tileId) {
  if ((state.status !== 'setup' && state.status !== 'playing') || state.isResolving) return;

  const tile = state.board.getTile(tileId);
  if (!canBlockTile(state, tile)) return;

  tile.state = 'blocked';

  if (state.status === 'setup') {
    state.setupBlocksPlaced += 1;

    if (state.setupBlocksPlaced < state.cfg.setupBlocks) {
      state.message = `Setup phase: place ${state.cfg.setupBlocks - state.setupBlocksPlaced} more block(s).`;
      sync();
      return;
    }

    // Validate: setup must not instantly trap the cat
    const check = findShortestPathToGates(state.board, state.catId);
    if (!check.path) {
      tile.state = 'empty';
      state.setupBlocksPlaced -= 1;
      state.message = 'Setup cannot fully trap all gates. Choose another tile.';
      sync();
      return;
    }

    state.lastSearch = { path: null, visitedOrder: [], targetGateId: null };
    state.noPathStreak = 0;
    state.lastCatSteps = 0;
    state.status = 'playing';
    state.message = 'Setup complete. Your turn: block 1 tile.';
    sync();
    return;
  }

  state.moveCount += 1;
  state.message = "Checking cat's escape options...";
  sync();
  await resolveCatTurn();
}

// ── Restart ──────────────────────────────────────────────────────────────────
function restartGame(diff) {
  currentDiff = diff ?? currentDiff;
  state = resetGameState(state, currentDiff);
  sync();
}

// ── Event listeners ──────────────────────────────────────────────────────────
dom.board.addEventListener('click', (e) => {
  const btn = e.target.closest('.tile');
  if (btn && dom.board.contains(btn)) {
    void handleTileClick(btn.dataset.tileId);
  }
});

dom.restartBtn.addEventListener('click', () => restartGame());
dom.ovBtn.addEventListener('click', () => restartGame());

dom.showSearch.addEventListener('change', () => {
  state.showSearch = dom.showSearch.checked;
  sync();
});
dom.showProtected.addEventListener('change', () => {
  state.showProtected = dom.showProtected.checked;
  sync();
});

document.querySelectorAll('.diff-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    restartGame(btn.dataset.diff);
  });
});

// ── Init ─────────────────────────────────────────────────────────────────────
sync();
