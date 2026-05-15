const TILE_W = 52;
const TILE_H = 58;
const STEP_X = 39;
const STEP_Y = 43;
const HEX_POINTS = hexSvgPoints(TILE_W, TILE_H);

function hexSvgPoints(w, h) {
  const q = w / 4;
  const hw = w / 2;
  const hh = h / 2;
  return `${q},0 ${w - q},0 ${w},${hh} ${w - q},${h} ${q},${h} 0,${hh}`;
}

function tileClasses(state, tile) {
  const cls = ['tile'];
  if (tile.state === 'blocked') cls.push('blocked');
  else if (state.board.isGate(tile)) cls.push('gate');
  if (tile.id === state.catId) cls.push('cat');
  if (state.showSearch && state.lastSearch.path?.includes(tile.id) && tile.id !== state.catId)
    cls.push('on-path');
  if (
    state.showSearch &&
    state.lastSearch.visitedOrder?.includes(tile.id) &&
    !state.lastSearch.path?.includes(tile.id)
  )
    cls.push('visited');
  if (state.status === 'cat-won' && tile.id === state.catId) cls.push('cat-won');
  if (state.showProtected && state.board.isProtected(tile)) cls.push('protected');
  return cls.join(' ');
}

// Cache so we don't rebuild the entire DOM every frame
let _renderedBoard = null;
let _tileEls = new Map();

export function renderGame(dom, state) {
  // Rebuild board DOM if board instance changed (new game)
  if (_renderedBoard !== state.board) {
    _renderedBoard = state.board;
    _tileEls = new Map();
    dom.board.innerHTML = '';

    const size = state.board.size;
    const totalW = (size - 1) * STEP_X + TILE_W;
    const totalH = (size - 1) * STEP_Y + Math.floor(STEP_Y / 2) + TILE_H;
    dom.board.style.width = totalW + 'px';
    dom.board.style.height = totalH + 'px';

    for (const tile of state.board.tiles) {
      const left = tile.col * STEP_X + (tile.row % 2) * Math.floor(STEP_X / 2);
      const top = tile.row * STEP_Y;

      const btn = document.createElement('button');
      btn.className = 'tile';
      btn.dataset.tileId = tile.id;
      btn.style.left = left + 'px';
      btn.style.top = top + 'px';
      btn.innerHTML = `
        <svg width="${TILE_W}" height="${TILE_H}" viewBox="0 0 ${TILE_W} ${TILE_H}" xmlns="http://www.w3.org/2000/svg">
          <polygon class="hex-body" points="${HEX_POINTS}"/>
        </svg>
        <span class="tile-icon"></span>
      `;
      dom.board.appendChild(btn);
      _tileEls.set(tile.id, btn);
    }
  }

  // Update each tile's appearance
  for (const tile of state.board.tiles) {
    const el = _tileEls.get(tile.id);
    if (!el) continue;

    el.className = tileClasses(state, tile);
    el.disabled =
      tile.state === 'blocked' ||
      state.isResolving ||
      !['setup', 'playing'].includes(state.status);

    const icon = el.querySelector('.tile-icon');
    if (tile.id === state.catId) icon.textContent = '🐱';
    else if (state.board.isGate(tile)) icon.textContent = '🚪';
    else icon.textContent = '';
  }

  // HUD
  const trapMax = state.cfg.trapConfirmTurns;
  const trapPct = (state.noPathStreak / trapMax) * 100;

  dom.moveCount.textContent = state.moveCount;
  dom.catSteps.textContent = state.lastCatSteps || '—';
  dom.pathLen.textContent = state.lastSearch.path ? state.lastSearch.path.length : '—';
  dom.trapFrac.textContent = `${state.noPathStreak} / ${trapMax}`;
  dom.trapFill.style.width = trapPct + '%';
  dom.messageText.textContent = state.message;

  const statusMap = {
    setup: 'Setup',
    playing: 'Playing',
    'player-won': 'Won! 🎉',
    'cat-won': 'Lost 😿',
  };
  dom.statusLabel.textContent = statusMap[state.status] ?? state.status;
  dom.statusLabel.className =
    'stat-value ' +
    (state.status === 'player-won' ? 'accent2' : state.status === 'cat-won' ? 'danger' : 'accent');

  // Win/lose overlay
  if (state.status === 'player-won' || state.status === 'cat-won') {
    const win = state.status === 'player-won';
    dom.overlayKicker.textContent = win ? 'Congratulations!' : 'Game Over';
    dom.overlayTitle.textContent = win ? 'Cat Trapped! 😼' : 'Cat Escaped! 🚪';
    dom.overlayTitle.className = 'overlay-title ' + (win ? 'win' : 'lose');
    dom.overlayMessage.textContent = win
      ? `You blocked the cat's BFS path for ${trapMax} consecutive turn(s). Algorithm mastery!`
      : "The cat found a BFS shortest path to a gate. Try blocking tiles closer to the center!";
    dom.overlay.classList.add('visible');
  } else {
    dom.overlay.classList.remove('visible');
  }
}
