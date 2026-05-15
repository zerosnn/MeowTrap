/**
 * BFS (Breadth-First Search) pathfinding.
 *
 * Finds the shortest path from startId to the nearest reachable gate on the board.
 * This is the core algorithm for the cat AI — it always moves optimally toward
 * the closest escape gate.
 *
 * Time complexity:  O(V + E) where V = tiles, E = edges between tiles
 * Space complexity: O(V)
 */
export function findShortestPathToGates(board, startId) {
  const startTile = board.getTile(startId);
  if (!startTile) {
    return { path: null, visitedOrder: [], targetGateId: null };
  }

  const queue = [startTile];
  const visited = new Set([startTile.id]);
  const parent = new Map();
  const distanceById = new Map([[startTile.id, 0]]);
  const visitedOrder = [];
  const candidateGateIds = [];
  let bestDistance = null;

  while (queue.length > 0) {
    const current = queue.shift();
    const distance = distanceById.get(current.id) ?? 0;

    if (bestDistance !== null && distance > bestDistance) {
      break;
    }

    visitedOrder.push(current.id);

    if (board.isGate(current)) {
      if (bestDistance === null) bestDistance = distance;
      if (distance === bestDistance) candidateGateIds.push(current.id);
      continue;
    }

    for (const neighbor of board.getNeighbors(current)) {
      if (neighbor.state === 'blocked' || visited.has(neighbor.id)) continue;
      visited.add(neighbor.id);
      parent.set(neighbor.id, current.id);
      distanceById.set(neighbor.id, distance + 1);
      queue.push(neighbor);
    }
  }

  if (candidateGateIds.length === 0) {
    return { path: null, visitedOrder, targetGateId: null };
  }

  // Prefer the gate that appears first in board.gateIds for determinism
  let targetGateId = candidateGateIds[0];
  for (const gateId of board.gateIds) {
    if (candidateGateIds.includes(gateId)) {
      targetGateId = gateId;
      break;
    }
  }

  return {
    path: reconstructPath(parent, targetGateId),
    visitedOrder,
    targetGateId,
  };
}

function reconstructPath(parent, endId) {
  const path = [endId];
  let cursor = endId;
  while (parent.has(cursor)) {
    cursor = parent.get(cursor);
    path.push(cursor);
  }
  return path.reverse();
}
