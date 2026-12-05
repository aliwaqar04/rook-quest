"use strict";
/* =====================================================================
   game.js – Game state for one board (no DOM).
   Visited squares: Set of "r,c" keys. Undo: stack of history entries.
   ===================================================================== */
class Game {
  constructor(n) {
    this.n = n;
    this.reset();
  }

  /** Rook on top-left (0,0); only the start square visited; zero moves. */
  reset() {
    this.rook = { r: 0, c: 0 };
    this.visited = new Set([Rules.key(0, 0)]);
    this.moves = 0;
    this.history = []; // entries: { from, to, added: [keys newly visited] }
  }

  get total() { return this.n * this.n; }
  get remaining() { return this.total - this.visited.size; }
  get percent() { return Math.round((this.visited.size / this.total) * 100); }
  get minMoves() { return Rules.minMoves(this.n); }

  isComplete() { return this.visited.size === this.total; }

  /**
   * Attempt a move. Invalid moves change NOTHING.
   * Returns { ok:false, reason } or { ok:true, crossed, newlyVisited }.
   */
  tryMove(r, c) {
    if (this.isComplete()) {
      return { ok: false, reason: "Board already complete. Undo or Reset to try again." };
    }
    const to = { r, c };
    const check = Rules.isLegalMove(this.n, this.rook, to);
    if (!check.ok) return check;

    const crossed = Rules.pathSquares(this.rook, to);
    const added = [];
    crossed.forEach((s) => {
      const k = Rules.key(s.r, s.c);
      if (!this.visited.has(k)) { this.visited.add(k); added.push(k); }
    });

    this.history.push({ from: { ...this.rook }, to: { ...to }, added });
    this.rook = to;
    this.moves++;                        // exactly once per valid move
    return { ok: true, crossed, newlyVisited: added.length };
  }

  /** Undo the last move, restoring the exact previous visited set. */
  undo() {
    if (this.history.length === 0) return false;
    const h = this.history.pop();
    h.added.forEach((k) => this.visited.delete(k));
    this.rook = h.from;
    this.moves--;
    return true;
  }

  /**
   * Hint. If the player's moves so far are exactly the Greedy Row-Sweep
   * prefix, suggest the next route step. Otherwise suggest the legal move
   * that visits the most new squares, and say it is NOT guaranteed optimal.
   */
  getHint() {
    if (this.isComplete()) return null;

    const route = Algorithms.greedyRowSweep(this.n);
    const i = this.history.length;
    const onRoute = i < route.length &&
      this.history.every((h, k) => h.to.r === route[k].r && h.to.c === route[k].c);

    if (onRoute) {
      const m = route[i];
      return {
        move: m, onRoute: true,
        message: `Optimal hint: move to row ${m.r + 1}, column ${m.c + 1}. Your moves so far follow the Greedy Row-Sweep route.`,
      };
    }

    let best = null, bestGain = -1;
    for (let r = 0; r < this.n; r++) {
      for (let c = 0; c < this.n; c++) {
        const to = { r, c };
        if (!Rules.isLegalMove(this.n, this.rook, to).ok) continue;
        const gain = Rules.pathSquares(this.rook, to)
          .filter((s) => !this.visited.has(Rules.key(s.r, s.c))).length;
        if (gain > bestGain) { bestGain = gain; best = to; }
      }
    }
    return {
      move: best, onRoute: false,
      message: `Suggested move: row ${best.r + 1}, column ${best.c + 1} (visits ${bestGain} new square${bestGain === 1 ? "" : "s"}). You've left the optimal route, so this isn't guaranteed optimal. Reset to follow the optimal route.`,
    };
  }
}
