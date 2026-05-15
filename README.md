# MeowTrap 🐱

MeowTrap is a vanilla JavaScript hex-grid strategy game where the player controls space by blocking tiles, and a cat AI uses **BFS (Breadth-First Search)** to find the shortest escape route to a gate.

## How to Run

```bash
npm run start
```

Then open `http://localhost:3000` in your browser.

> **Requires a local server** because the game uses ES modules (`import/export`).  
> The easiest way is the **Live Server** extension in VS Code — right-click `index.html` → Open with Live Server.

---

## Algorithm: BFS (Breadth-First Search)

The cat AI uses BFS every turn to compute the **shortest path** to the nearest gate.

- **Time complexity:** O(V + E) — visits each tile and edge at most once
- **Space complexity:** O(V) — stores visited set and parent map

BFS guarantees the cat always takes the optimal move, making it a challenging opponent. The player wins by strategically blocking tiles to eliminate all BFS paths.

---

## Difficulty Levels

| Setting         | Easy | Normal | Hard |
|-----------------|------|--------|------|
| Board size      | 11×11 | 11×11 | 13×13 |
| Gates           | 2    | 3      | 4    |
| Setup blocks    | 8    | 6      | 4    |
| Trap turns needed | 1  | 2      | 2    |
| Protected radius | 0   | 0      | 1    |

---

## File Structure

```
MeowTrap/
├── index.html          # Main HTML entry point
├── style.css           # All styling
├── app.js              # Game loop, event handling
├── package.json
└── scripts/
    ├── bfs.js          # BFS pathfinding algorithm ← core algorithm
    ├── catAI.js        # Cat AI (uses BFS)
    ├── gameState.js    # State management
    ├── grid.js         # Board/tile creation, difficulty configs
    ├── renderer.js     # DOM rendering
    └── utils.js        # Utilities (pause)
```

---

## How to Play

1. **Setup phase** — click tiles to place your starting blocks
2. **Playing phase** — click 1 tile per turn to block it
3. The cat recalculates BFS each turn and moves 1 step toward the nearest gate
4. **Win:** no gate path exists for the required number of consecutive turns
5. **Lose:** the cat reaches any gate tile
# MeowTrap
