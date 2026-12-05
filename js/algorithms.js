"use strict";
/* =====================================================================
   algorithms.js – Greedy Row-Sweep and Breadth-First Search (no DOM).
   A "route" is an ordered array of rook destinations [{r, c}, ...],
   starting from the fixed top-left square (0,0).
   ===================================================================== */
const Algorithms = (() => {

  /** BFS is restricted: the state space is up to n² · 2^(n²). */
  const BFS_MAX_N = 3;

  /* ---------------- Greedy Row-Sweep (serpentine) ---------------- */
  /**
   * Row 0: sweep right. Then for every following row: step down one square,
   * sweep to the opposite end. n sweeps + (n-1) steps = 2n - 1 moves.
   */
  function greedyRowSweep(n) {
    if (n <= 1) return [];
    const route = [];
    let col = 0;
    for (let row = 0; row < n; row++) {
      if (row > 0) route.push({ r: row, c: col });      // vertical step down
      col = row % 2 === 0 ? n - 1 : 0;                  // sweep direction alternates
      route.push({ r: row, c: col });                   // horizontal sweep
    }
    return route;
  }

  /**
   * Independently simulate a route from (0,0): every move must be legal and
   * the whole board must end up visited.
   */
  function validateRoute(n, route) {
    let pos = { r: 0, c: 0 };
    const visited = new Set([Rules.key(0, 0)]);
    for (let i = 0; i < route.length; i++) {
      const check = Rules.isLegalMove(n, pos, route[i]);
      if (!check.ok) return { valid: false, reason: `Move ${i + 1}: ${check.reason}`, visited: visited.size };
      Rules.pathSquares(pos, route[i]).forEach((s) => visited.add(Rules.key(s.r, s.c)));
      pos = route[i];
    }
    const coversAll = visited.size === n * n;
    return {
      valid: coversAll,
      reason: coversAll ? "OK" : `Only ${visited.size} of ${n * n} squares visited.`,
      visited: visited.size,
    };
  }

  /* ---------------- Breadth-First Search (state space) ---------------- */
  /**
   * State = (rook square index, bitmask of visited squares).
   * Transition = one legal rook move; the mask gains every crossed square.
   * BFS expands states in increasing move count, so the first full-coverage
   * state dequeued gives a minimum-move route in this state graph.
   */
  function bfs(n) {
    if (n > BFS_MAX_N) {
      return { error: `BFS is limited to boards up to ${BFS_MAX_N}×${BFS_MAX_N}: the state space grows like n² · 2^(n²).` };
    }
    const t0 = performance.now();
    if (n <= 1) return { route: [], moves: 0, explored: 1, generated: 1, timeMs: 0 };

    const total = n * n;
    const FULL = (1 << total) - 1;
    const toIdx = (r, c) => r * n + c;
    const encode = (idx, mask) => mask * total + idx;

    // Precompute, for every square, each legal move and the squares it crosses.
    const moves = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const list = [];
        for (let r2 = 0; r2 < n; r2++) {
          for (let c2 = 0; c2 < n; c2++) {
            const from = { r, c }, to = { r: r2, c: c2 };
            if (!Rules.isLegalMove(n, from, to).ok) continue;
            let mask = 0;
            Rules.pathSquares(from, to).forEach((s) => { mask |= 1 << toIdx(s.r, s.c); });
            list.push({ to: toIdx(r2, c2), mask });
          }
        }
        moves[toIdx(r, c)] = list;
      }
    }

    const startMask = 1 << toIdx(0, 0);
    const startKey = encode(0, startMask);
    const parent = new Map([[startKey, null]]);   // visited-state set + back-pointers
    const queue = [{ idx: 0, mask: startMask }];  // FIFO queue
    let head = 0;

    while (head < queue.length) {
      const { idx, mask } = queue[head++];
      const curKey = encode(idx, mask);

      if (mask === FULL) {                         // goal: every square visited
        const route = [];
        let k = curKey;
        while (parent.get(k)) {
          const p = parent.get(k);
          route.push({ r: Math.floor(p.to / n), c: p.to % n });
          k = p.prev;
        }
        route.reverse();
        return { route, moves: route.length, explored: head, generated: parent.size, timeMs: performance.now() - t0 };
      }

      for (const mv of moves[idx]) {
        const mask2 = mask | mv.mask;
        const k2 = encode(mv.to, mask2);
        if (!parent.has(k2)) {
          parent.set(k2, { prev: curKey, to: mv.to });
          queue.push({ idx: mv.to, mask: mask2 });
        }
      }
    }
    return { error: "No solution found." };
  }

  return { BFS_MAX_N, greedyRowSweep, validateRoute, bfs };
})();