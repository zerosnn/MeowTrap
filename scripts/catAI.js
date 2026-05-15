import { findShortestPathToGates } from './bfs.js';

/**
 * Plans the cat's next move using BFS.
 * The cat always moves one step along the shortest path to the nearest gate.
 */
export function planCatTurn(state) {
  const search = findShortestPathToGates(state.board, state.catId);
  state.lastSearch = search;

  if (!search.path) {
    return { path: null, nextId: null, search };
  }

  const nextId = search.path[1] ?? search.path[0];
  return { path: search.path, nextId, search };
}
