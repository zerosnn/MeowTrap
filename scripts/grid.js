export const BOARD_SIZE = 11;

export const DIFFICULTIES = {
  easy: {
    boardSize: 11,
    gateCount: 2,
    protectedRadius: 0,
    setupBlocks: 8,
    trapConfirmTurns: 1,
    catDelay: 220,
    label: 'Easy',
  },
  normal: {
    boardSize: 11,
    gateCount: 3,
    protectedRadius: 0,
    setupBlocks: 6,
    trapConfirmTurns: 2,
    catDelay: 180,
    label: 'Normal',
  },
  hard: {
    boardSize: 13,
    gateCount: 4,
    protectedRadius: 1,
    setupBlocks: 4,
    trapConfirmTurns: 2,
    catDelay: 140,
    label: 'Hard',
  },
};

export const TILE_STATE = {
  EMPTY: 'empty',
  BLOCKED: 'blocked',
};

const AXIAL_DIRECTIONS = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

const CORNER_BUFFER = 1;
const MIN_GATE_DISTANCE = 4;
const MAX_GATE_ATTEMPTS = 400;

function tileId(row, col) {
  return `${row}:${col}`;
}

function axialKey(q, r) {
  return `${q}:${r}`;
}

function createTile(row, col) {
  const r = row;
  const q = col - Math.floor((row - (row & 1)) / 2);
  return { id: tileId(row, col), row, col, q, r, state: TILE_STATE.EMPTY };
}

function cornerDist(tile, size) {
  const corners = [
    { row: 0, col: 0 },
    { row: 0, col: size - 1 },
    { row: size - 1, col: 0 },
    { row: size - 1, col: size - 1 },
  ];
  return Math.min(
    ...corners.map((c) => Math.max(Math.abs(tile.row - c.row), Math.abs(tile.col - c.col)))
  );
}

function hexDistance(a, b) {
  return Math.max(
    Math.abs(a.q - b.q),
    Math.abs(a.r - b.r),
    Math.abs(a.q + a.r - (b.q + b.r))
  );
}

function mirrorTileId(tile, size) {
  return tileId(size - 1 - tile.row, size - 1 - tile.col);
}

function isPerfectlyMirrorSymmetric(gates, size) {
  const ids = new Set(gates.map((g) => g.id));
  return gates.every((g) => ids.has(mirrorTileId(g, size)));
}

function createFallbackGateIds(size, count) {
  const mid = Math.floor(size / 2);
  return [
    tileId(0, mid - 1),
    tileId(mid, size - 1),
    tileId(size - 1, mid + 1),
    tileId(mid - 1, 0),
  ].slice(0, count);
}

function pickGateIds(tileById, size, gateCount) {
  const edges = [];
  for (const tile of tileById.values()) {
    const isEdge =
      tile.row === 0 || tile.col === 0 || tile.row === size - 1 || tile.col === size - 1;
    if (!isEdge) continue;
    if (cornerDist(tile, size) <= CORNER_BUFFER) continue;
    edges.push(tile);
  }

  for (let attempt = 0; attempt < MAX_GATE_ATTEMPTS; attempt++) {
    const shuffled = [...edges].sort(() => Math.random() - 0.5);
    const picked = [];
    for (const c of shuffled) {
      if (picked.every((g) => hexDistance(g, c) >= MIN_GATE_DISTANCE)) {
        picked.push(c);
        if (picked.length === gateCount) break;
      }
    }
    if (picked.length < gateCount) continue;
    if (isPerfectlyMirrorSymmetric(picked, size)) continue;
    return picked.map((t) => t.id);
  }

  return createFallbackGateIds(size, gateCount);
}

function buildProtectedGateIds(tileById, tileByAxial, gateIds, radius) {
  const protectedIds = new Set(gateIds);
  if (radius <= 0) return protectedIds;

  for (const gateId of gateIds) {
    const gate = tileById.get(gateId);
    if (!gate) continue;
    const queue = [{ tile: gate, depth: 0 }];
    const seen = new Set([gate.id]);

    while (queue.length > 0) {
      const { tile, depth } = queue.shift();
      protectedIds.add(tile.id);
      if (depth >= radius) continue;
      for (const dir of AXIAL_DIRECTIONS) {
        const nb = tileByAxial.get(axialKey(tile.q + dir.q, tile.r + dir.r)) ?? null;
        if (!nb || seen.has(nb.id)) continue;
        seen.add(nb.id);
        queue.push({ tile: nb, depth: depth + 1 });
      }
    }
  }

  return protectedIds;
}

export function createBoard(cfg) {
  const { boardSize: size, gateCount, protectedRadius } = cfg;
  const tiles = [];
  const tileById = new Map();
  const tileByAxial = new Map();

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const tile = createTile(row, col);
      tiles.push(tile);
      tileById.set(tile.id, tile);
      tileByAxial.set(axialKey(tile.q, tile.r), tile);
    }
  }

  const centerId = tileId(Math.floor(size / 2), Math.floor(size / 2));
  const gateIds = pickGateIds(tileById, size, gateCount);
  const gateIdSet = new Set(gateIds);
  const protectedGateIds = buildProtectedGateIds(tileById, tileByAxial, gateIds, protectedRadius);

  return {
    size,
    tiles,
    tileById,
    tileByAxial,
    centerId,
    gateIds,
    protectedGateIds,
    getTile(id) { return tileById.get(id) ?? null; },
    getNeighbors(tile) {
      return AXIAL_DIRECTIONS.map((dir) =>
        tileByAxial.get(axialKey(tile.q + dir.q, tile.r + dir.r)) ?? null
      ).filter(Boolean);
    },
    isEdge(tile) {
      return tile.row === 0 || tile.col === 0 || tile.row === size - 1 || tile.col === size - 1;
    },
    isGate(tileOrId) {
      const id = typeof tileOrId === 'string' ? tileOrId : tileOrId?.id;
      return id ? gateIdSet.has(id) : false;
    },
    isProtected(tileOrId) {
      const id = typeof tileOrId === 'string' ? tileOrId : tileOrId?.id;
      return id ? protectedGateIds.has(id) : false;
    },
    resetTiles() {
      for (const tile of tiles) tile.state = TILE_STATE.EMPTY;
    },
  };
}
