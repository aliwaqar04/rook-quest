"use strict";
/* =====================================================================
   rules.js – Pure puzzle rules (no DOM).
   COORDINATES: zero-based internally (row 0..n-1, col 0..n-1).
   The UI shows one-based numbers, i.e. internal value + 1.
   ===================================================================== */
const Rules = (() => {

  /** Theoretical minimum number of moves: 2n - 1 for n > 1, 0 for n = 1. */
  const minMoves = (n) => (n <= 1 ? 0 : 2 * n - 1);

  /** Key used in the visited Set, e.g. "2,3". */
  const key = (r, c) => `${r},${c}`;

  const inBoard = (n, r, c) =>
    Number.isInteger(r) && Number.isInteger(c) && r >= 0 && c >= 0 && r < n && c < n;

  /**
   * Is moving the rook from `from` to `to` legal on an n×n board?
   * Returns { ok: true } or { ok: false, reason: "..." }.
   */
  function isLegalMove(n, from, to) {
    if (!inBoard(n, to.r, to.c)) {
      return { ok: false, reason: "That square is outside the board." };
    }
    if (from.r === to.r && from.c === to.c) {
      return { ok: false, reason: "The rook is already on that square." };
    }
    if (from.r !== to.r && from.c !== to.c) {
      return { ok: false, reason: "A rook can't move diagonally. Pick a square in the same row or column." };
    }
    return { ok: true };
  }

  /**
   * All squares crossed by a straight move, EXCLUDING the start square and
   * INCLUDING the destination. Works for left/right/up/down.
   * Returns [] if the move is not a straight line.
   */
  function pathSquares(from, to) {
    const sameRow = from.r === to.r;
    const sameCol = from.c === to.c;
    if (sameRow === sameCol) return []; // diagonal, or zero-length move
    const dr = Math.sign(to.r - from.r);
    const dc = Math.sign(to.c - from.c);
    const steps = Math.abs(to.r - from.r) + Math.abs(to.c - from.c);
    const out = [];
    for (let i = 1; i <= steps; i++) {
      out.push({ r: from.r + dr * i, c: from.c + dc * i });
    }
    return out;
  }

  return { minMoves, key, inBoard, isLegalMove, pathSquares };
})();