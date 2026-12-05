# Rook Quest

An interactive browser game based on the **Efficient Rook** puzzle (Puzzle 76) from *Algorithmic Puzzles* by Anany V. Levitin and Maria Levitin. Built for **Assignment 4 (Project Part II, CLO3)** of Digital Design and Analysis of Algorithms.

The player moves a rook around an n × n chessboard and tries to visit every square in the fewest possible moves. The theoretical minimum is **2n − 1** moves for n > 1. Two algorithms from Assignment 3, **Greedy Row-Sweep** and **Breadth-First Search (BFS)**, are included as supporting demonstrations.

- **Student:** Ali Waqar Zafar
- **Enrollment No:** 01-168262-003
- **Class:** 5C
- **Instructor:** Ms Saima Jawad

---

## 1. Technology

- HTML5, CSS3 and vanilla JavaScript (ES6+)
- No frameworks, no libraries, no backend, no build step, no installation
- All icons are inline SVG or text, so the game works fully **offline**

---

## 2. How to run

**Option A: double-click**
1. Open the `Project` folder.
2. Double-click `index.html`. It opens in your default browser.

**Option B: VS Code Live Server (recommended while developing)**
1. Install the **Live Server** extension in VS Code.
2. Right-click `index.html` and choose **Open with Live Server**.

A modern browser is required (Chrome, Edge, Firefox or Safari, recent versions). The game uses the HTML `<dialog>` element and CSS container query units, which these browsers support.

---

## 3. Project structure

```
Project/
├── index.html          Page markup: menu, level select, game screen, dialogs
├── README.md           This file
├── css/
│   └── styles.css      Design system and responsive layout
└── js/
    ├── rules.js        Pure puzzle rules (minimum moves, legality, path squares)
    ├── algorithms.js   Greedy Row-Sweep, route validation, BFS
    ├── game.js         Game state: rook, visited set, moves, undo, hint
    └── ui.js           Rendering, screens, events, demo and Algorithm Lab
```

Scripts load in this order (set in `index.html`): `rules.js` → `algorithms.js` → `game.js` → `ui.js`. Each file depends only on the ones before it.

### Separation of concerns

| Layer | File(s) | Touches the DOM? |
|---|---|---|
| Rules | `rules.js` | No |
| Algorithms | `algorithms.js` | No |
| Game state | `game.js` | No |
| Presentation | `ui.js`, `index.html`, `styles.css` | Yes |

Because the first three layers have no DOM code, they can be tested directly from the browser console.

---

## 4. Game rules

1. The board is an **n × n** grid. The rook always starts on the **top-left** square (row 1, column 1).
2. The starting square counts as **visited** from the beginning.
3. A rook moves **any distance horizontally or vertically** in one move. It never moves diagonally and cannot leave the board.
4. **Every square the rook crosses**, including the destination, becomes visited, not only the destination.
5. A move to the square the rook already occupies is **not allowed**.
6. The player **wins** when all n² squares are visited.
7. The **theoretical minimum** is `2n − 1` moves for n > 1, and `0` for n = 1.

### Result types

| Outcome | Condition | Message |
|---|---|---|
| Optimal | moves used = 2n − 1 | "Optimal solution!" |
| Completed, not optimal | moves used > 2n − 1 | "Board completed" with the number of extra moves |

Exceeding the minimum never ends the game. The player can keep going and is shown the difference at the end.

### Minimum moves by board size

| Board | Minimum |
|---|---|
| 2×2 | 3 |
| 3×3 | 5 |
| 4×4 | 7 |
| 5×5 | 9 |
| 6×6 | 11 |
| 8×8 | 15 |

The formula is calculated in code by `Rules.minMoves(n)`. No values are hard-coded.

---

## 5. Controls

### Mouse / touch
| Action | How |
|---|---|
| Move the rook | Click or tap a square in the rook's row or column |
| Preview a path | Hover a legal square. The crossed squares highlight in gold but are **not** visited until you click |

### Keyboard
| Key | Action |
|---|---|
| Arrow keys | Move focus between squares |
| Tab | Move focus between controls |
| Enter / Space | Move the rook to the focused square |
| Esc | Close an open dialog |

### Side panel buttons
| Button | What it does |
|---|---|
| **Undo** | Reverses the last move. Restores the exact previous visited set and move count. Works repeatedly back to the start. |
| **Reset** | Returns to the initial state: rook at (1,1), only the start square visited, zero moves |
| **Hint** | Highlights a suggested next square without changing the game |
| **Show Optimal Solution** | Animates the Greedy Row-Sweep route on a separate board |
| **Algorithms** | Opens the algorithm explanations and the Algorithm Lab |
| **Back to Menu** | Returns to the main menu. Asks for confirmation if a game is in progress. |

### Hint behavior
- If your moves so far match the Greedy Row-Sweep route exactly, the hint is labelled **"Optimal hint"** and gives the next step of that route.
- If you have deviated from that route, the hint is labelled **"Suggested move"** (the legal move that visits the most new squares) and the game states that it is **not guaranteed optimal**. Reset to follow the optimal route.

### Optimal solution demo
- Runs on its **own separate game object**, so your active game is never changed.
- Controls: **Pause / Play / Replay**, **Step ▶**, **Restart**, **Close demo**.
- While the demo runs, player input, Undo, Reset and Hint are disabled.

---

## 6. Screens

1. **Main menu:** title, objective, Play, How to Play, About the Algorithms
2. **Level selection:** board sizes with difficulty labels and minimum-move targets
3. **Gameplay:** board, legend, statistics panel, progress bar, controls
4. **How to Play:** movement rules with an illustrated example
5. **About the Algorithms:** explanations plus an interactive **Algorithm Lab**
6. **Result:** completion status, moves used, optimal target, extra moves, play again / menu / review board

### Board squares

| State | Appearance |
|---|---|
| Unvisited | Light or dark neutral square, no mark |
| Visited | Teal square with a ✓ mark |
| Rook | Rook icon with a gold border |
| Legal destination | Dashed gold outline |
| Path preview | Gold overlay on crossed squares, with a dot on the destination |
| Hint | Blue pulsing border with a ★ |

State is never shown by colour alone: marks, borders and icons are used as well.

### Supported board sizes

| Size | Label |
|---|---|
| 2×2 | Quick Demo |
| 3×3 | Easy |
| 4×4 | Medium |
| 5×5 | Hard |
| 6×6 | Expert |
| 8×8 | Challenge |

The Algorithm Lab also offers 4×4, 5×5, 6×6, 7×7 and 8×8 for the Greedy algorithm.

---

## 7. Algorithms

### 7.1 Greedy Row-Sweep (`Algorithms.greedyRowSweep(n)`)

**Design technique:** Greedy

Starting at (1,1), the rook sweeps the whole first row, steps down one square, sweeps the next row in the opposite direction, and repeats. A route is an ordered list of destinations.

- n horizontal sweeps + (n − 1) vertical steps = **2n − 1** moves
- **Time:** Θ(n) to build the route in terms of moves counted (each iteration does constant work)
- **Extra space:** Θ(1) beyond the output route
- For n = 1 it returns an empty route

`Algorithms.validateRoute(n, route)` independently replays any route from (0,0). It checks that every move is legal and that all n² squares end up visited.

**Optimality:** every row must be covered either by a horizontal move along it or by vertical moves crossing it, so a complete tour needs at least n moves in one direction and n − 1 in the other to switch lines. This gives a lower bound of 2n − 1, which the sweep achieves.

### 7.2 Breadth-First Search (`Algorithms.bfs(n)`)

**Design technique:** Brute force / state-space search

- **State:** the rook's square plus the set of visited squares (stored as a bitmask)
- **Transition:** one legal rook move. The mask gains every crossed square (precomputed per move and combined with bitwise OR)
- **Queue:** FIFO queue of states
- **Visited-state set:** a `Map` keyed by (square, mask) that also stores back-pointers to rebuild the route
- **Goal:** first dequeued state whose mask has all n² bits set
- **Why it is optimal in the model:** all transitions cost 1, and BFS expands states in order of increasing move count

The theoretical state space is up to **n² × 2^(n²)** states, so BFS is deliberately limited.

---

## 8. Known BFS limitation

BFS is **enabled only for boards up to 3×3** (`Algorithms.BFS_MAX_N = 3`).

- 2×2 and 3×3 run instantly.
- 4×4 and larger are blocked, and the UI explains why. A 4×4 board has 16 squares, so the state space can reach 16 × 2¹⁶ states, and the growth for 5×5 and above would freeze the browser.
- The game does **not** claim BFS was run on large boards. Results shown in the Algorithm Lab come from actual execution.
- The Lab reports real measured numbers: moves found, states dequeued, states generated, route validity and run time.

The bitmask implementation uses 32-bit integer operations, which is another reason the limit is kept small.

---

## 9. Design decisions

- **Fixed top-left start** for every level, so the rules and the row-sweep solution stay consistent.
- **Zero-based internally, one-based in the UI.** `rules.js` uses row/column 0..n−1. The UI displays internal value + 1.
- **Visited set** is a `Set` of `"r,c"` string keys. **Undo** uses a history stack where each entry stores the squares newly added by that move, so undo restores the exact previous set.
- **Board layout** uses CSS Grid, generated dynamically for n. Nothing is hidden or fixed at 8×8.
- **Event delegation:** one set of listeners on the board element, so re-rendering never attaches duplicate listeners.
- **Double-click guard:** a 150 ms window ignores rapid duplicate clicks.
- **Invalid moves** change nothing. They only show a short toast explaining why.
- **Reduced motion:** animations are disabled for users who request it.

---

## 10. Testing

A console test script (`js/tests.js`) is planned. The following behaviours are the checks to verify:

- Greedy route uses exactly 2n − 1 moves and visits every square for n = 2, 3, 4, 5, 6, 8
- Horizontal and vertical moves in both directions mark all intermediate squares
- Diagonal moves, moves to the current square, and out-of-board moves change nothing
- The start square is counted as visited
- Undo restores the exact visited set, including after multi-square moves
- Optimal and non-optimal completions show the correct result message
- BFS routes on 2×2 and 3×3 are legal and cover all squares
- BFS is blocked for n > 3 with an explanation

Results will be recorded in the Assignment 4 report once the tests have been run.

---

## 11. Troubleshooting

| Problem | Fix |
|---|---|
| Page is unstyled | Check `css/styles.css` exists and the `css` folder name is lowercase |
| Buttons do nothing | Press F12, open Console, and look for red errors. A missing or misnamed JS file is the usual cause |
| `Rules is not defined` | `rules.js` is missing or misnamed |
| `Algorithms is not defined` | `algorithms.js` is missing or misnamed |
| `Game is not defined` | `game.js` is missing or misnamed |
| Dialogs do not open | Use an up-to-date browser |

---

## 12. References

1. Levitin, A. V., & Levitin, M. (2011). *Algorithmic Puzzles*. Oxford University Press. Puzzle 76: Efficient Rook.
2. Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press.