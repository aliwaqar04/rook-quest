"use strict";
/* =====================================================================
   ui.js – Rendering, screens and events. Game rules live in rules.js,
   algorithms.js and game.js; this file only draws state and reacts.

   Two separate Game objects are used so they never mix:
     game      -> the player's own game
     demo.game -> the Greedy Row-Sweep demonstration
   ===================================================================== */
(() => {
  const LEVELS = [
    { n: 2, label: "Quick Demo" },
    { n: 3, label: "Easy" },
    { n: 4, label: "Medium" },
    { n: 5, label: "Hard" },
    { n: 6, label: "Expert" },
    { n: 8, label: "Challenge" },
  ];
  const DEFAULT_HINT = "Tip: hover a square in the rook's row or column to preview its path.";
  // Simple rook drawn with inline SVG (works offline, no external images).
  const ROOK_SVG =
    '<svg viewBox="0 0 45 45" aria-hidden="true" focusable="false">' +
    '<path d="M10 38h25v-4H10zM13 34l1-17h17l1 17zM11 17V9h5v3h4V9h5v3h4V9h5v8z"/></svg>';

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  /* ---------------- UI state ---------------- */
  let game = null;          // player's game
  let demo = null;          // { game, route, index, playing, timer } or null
  let hintMove = null;      // {r,c} highlighted by Hint
  let preview = null;       // {r,c} hovered/focused legal destination
  let finished = false;     // result dialog already triggered
  let lastMoveAt = 0;       // guards against double-click duplicates
  let cells = [];           // flat array of board buttons (index r*n+c)
  let flashKeys = new Set();
  let toastTimer = null;

  const view = () => (demo ? demo.game : game);
  const levelInfo = (n) => LEVELS.find((l) => l.n === n) || { label: "Custom" };

  /* ---------------- screens & dialogs ---------------- */
  function showScreen(name) {
    ["menu", "levels", "game"].forEach((s) => { $("screen-" + s).hidden = s !== name; });
    window.scrollTo(0, 0);
  }

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function setHintText(text, warn) {
    const box = $("hintText");
    box.textContent = text;
    box.classList.toggle("warn", !!warn);
  }

  /* ---------------- level list ---------------- */
  function buildLevels() {
    const grid = $("levelGrid");
    grid.innerHTML = "";
    LEVELS.forEach(({ n, label }) => {
      const b = el("button", "level-card");
      b.type = "button";
      b.append(
        el("span", "level-size", `${n}×${n}`),
        el("span", "level-label", label),
        el("span", "level-min", `Minimum: ${Rules.minMoves(n)} moves`)
      );
      b.addEventListener("click", () => startLevel(n));
      grid.appendChild(b);
    });
  }

  /* ---------------- starting a level ---------------- */
  function startLevel(n) {
    stopDemo();
    game = new Game(n);
    finished = false;
    hintMove = null;
    preview = null;
    flashKeys.clear();
    buildBoard(n);
    $("statLevel").textContent = `${n}×${n} · ${levelInfo(n).label}`;
    setHintText(DEFAULT_HINT);
    showScreen("game");
    render();
  }

  /** Builds the n×n grid ONCE per level (listeners are delegated on #board). */
  function buildBoard(n) {
    const board = $("board");
    board.innerHTML = "";
    board.style.setProperty("--n", n);
    cells = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cell";
        b.dataset.r = r;
        b.dataset.c = c;
        b.tabIndex = (r === 0 && c === 0) ? 0 : -1;   // roving tabindex
        board.appendChild(b);
        cells.push(b);
      }
    }
  }

  function setRoving(target) {
    cells.forEach((c) => { c.tabIndex = c === target ? 0 : -1; });
  }

  /* ---------------- rendering ---------------- */
  function render() {
    const g = view();
    renderBoard(g);
    renderStats(g);
    renderControls();
    renderStatus(g);
  }

  function renderBoard(g) {
    const n = g.n;
    const previewKeys = new Set();
    if (preview && !demo) {
      Rules.pathSquares(g.rook, preview).forEach((s) => previewKeys.add(Rules.key(s.r, s.c)));
    }
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = cells[r * n + c];
        const k = Rules.key(r, c);
        const isRook = g.rook.r === r && g.rook.c === c;
        const isVisited = g.visited.has(k);
        const legal = !demo && !g.isComplete() && Rules.isLegalMove(n, g.rook, { r, c }).ok;

        let cls = "cell " + ((r + c) % 2 === 0 ? "light" : "dark");
        if (isVisited) cls += " visited";
        if (isRook) cls += " rook";
        if (legal) cls += " legal";
        if (previewKeys.has(k)) cls += " preview";
        if (preview && !demo && preview.r === r && preview.c === c) cls += " preview-end";
        if (hintMove && !demo && hintMove.r === r && hintMove.c === c) cls += " hint";
        if (flashKeys.has(k)) cls += " flash";
        if (cell.className !== cls) cell.className = cls;

        // Content: rook icon, a check mark for visited (not colour alone), or empty.
        const sig = isRook ? "R" : isVisited ? "V" : "U";
        if (cell.dataset.sig !== sig) {
          cell.dataset.sig = sig;
          cell.innerHTML = isRook ? ROOK_SVG : isVisited ? '<span class="mark">✓</span>' : "";
        }
        cell.setAttribute(
          "aria-label",
          `Row ${r + 1}, column ${c + 1}, ${isRook ? "rook here, " : ""}${isVisited ? "visited" : "unvisited"}${legal ? ", legal move" : ""}`
        );
      }
    }
  }

  function renderStats(g) {
    $("statMoves").textContent = g.moves;
    $("statMin").textContent = g.minMoves;
    $("statVisited").textContent = `${g.visited.size} / ${g.total}`;
    $("statRemaining").textContent = g.remaining;
    $("statPercent").textContent = g.percent + "%";
    $("progressFill").style.width = g.percent + "%";
    $("progressBar").setAttribute("aria-valuenow", g.percent);
  }

  function renderControls() {
    const inDemo = !!demo;
    $("btnUndo").disabled = inDemo || game.history.length === 0;
    $("btnReset").disabled = inDemo;
    $("btnHint").disabled = inDemo || game.isComplete();
    $("btnSolution").disabled = inDemo;
  }

  function renderStatus(g) {
    let text;
    if (demo) text = "Watching the Greedy Row-Sweep solution. Your own game is untouched.";
    else if (g.isComplete()) text = "Board complete! Undo or Reset to try again.";
    else text = `Rook at row ${g.rook.r + 1}, column ${g.rook.c + 1}. Click a square in the same row or column.`;
    $("statusLine").textContent = text;
  }

  /* ---------------- player input ---------------- */
  function handleCell(r, c) {
    if (demo) return;
    const now = Date.now();
    if (now - lastMoveAt < 150) return;              // ignore rapid double-clicks

    const res = game.tryMove(r, c);
    if (!res.ok) { toast(res.reason); return; }      // invalid: state unchanged

    lastMoveAt = now;
    hintMove = null;
    preview = null;
    setHintText(DEFAULT_HINT);

    flashKeys = new Set(res.crossed.map((s) => Rules.key(s.r, s.c)));
    setTimeout(() => { flashKeys.clear(); if (game && !demo) renderBoard(game); }, 450);
    render();

    if (game.isComplete() && !finished) {
      finished = true;
      setTimeout(showResult, 500);
    }
  }

  function setPreview(r, c) {
    let next = null;
    if (game && !demo && r != null && !game.isComplete() &&
        Rules.isLegalMove(game.n, game.rook, { r, c }).ok) {
      next = { r, c };
    }
    const same = (!next && !preview) ||
      (next && preview && next.r === preview.r && next.c === preview.c);
    if (same) return;
    preview = next;
    if (game) renderBoard(view());
  }

  function cellFromEvent(e) {
    const cell = e.target.closest && e.target.closest(".cell");
    return cell && $("board").contains(cell) ? cell : null;
  }

  function initBoardEvents() {
    const board = $("board");
    board.addEventListener("click", (e) => {
      const cell = cellFromEvent(e);
      if (cell) handleCell(+cell.dataset.r, +cell.dataset.c);
    });
    board.addEventListener("mouseover", (e) => {
      const cell = cellFromEvent(e);
      if (cell) setPreview(+cell.dataset.r, +cell.dataset.c);
    });
    board.addEventListener("mouseleave", () => setPreview(null));
    board.addEventListener("focusin", (e) => {
      const cell = cellFromEvent(e);
      if (!cell) return;
      setRoving(cell);
      setPreview(+cell.dataset.r, +cell.dataset.c);
    });
    board.addEventListener("focusout", (e) => {
      if (!board.contains(e.relatedTarget)) setPreview(null);
    });
    board.addEventListener("keydown", (e) => {
      const cell = cellFromEvent(e);
      const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (!cell || !d) return;
      e.preventDefault();
      const r = +cell.dataset.r + d[0], c = +cell.dataset.c + d[1];
      if (Rules.inBoard(game.n, r, c)) cells[r * game.n + c].focus();
    });
  }

  /* ---------------- panel buttons ---------------- */
  function doUndo() {
    if (demo || !game.undo()) return;
    finished = false;
    hintMove = null;
    setHintText(DEFAULT_HINT);
    render();
  }

  function doReset() {
    if (demo) return;
    game.reset();
    finished = false;
    hintMove = null;
    preview = null;
    setHintText(DEFAULT_HINT);
    render();
    toast("Level reset.");
  }

  function doHint() {
    if (demo || game.isComplete()) return;
    const h = game.getHint();
    if (!h) return;
    hintMove = h.move;
    setHintText(h.message, !h.onRoute);
    render();
  }

  function leaveToMenu() {
    if (game && !demo && game.moves > 0 && !game.isComplete() &&
        !confirm("Leave this game? Your current progress will be lost.")) return;
    stopDemo();
    game = null;
    showScreen("menu");
  }

  /* ---------------- result dialog ---------------- */
  function showResult() {
    if (!game || !game.isComplete()) return;
    const extra = Math.max(0, game.moves - game.minMoves);
    const optimal = game.moves === game.minMoves;
    const badge = $("resultBadge");
    badge.textContent = optimal ? "★" : "✓";
    badge.className = "result-badge " + (optimal ? "optimal" : "complete");
    $("resultTitle").textContent = optimal ? "Optimal solution!" : "Board completed";
    $("resultMsg").textContent = optimal
      ? `You covered the ${game.n}×${game.n} board in ${game.moves} moves, matching the theoretical minimum of 2n − 1.`
      : `Completed, but not optimally. The minimum is ${game.minMoves} moves; you used ${game.moves}. Try Show Optimal Solution to see the Greedy Row-Sweep tour.`;
    $("rBoard").textContent = `${game.n}×${game.n}`;
    $("rMoves").textContent = game.moves;
    $("rOptimal").textContent = game.minMoves;
    $("rExtra").textContent = extra;
    const dlg = $("dlgResult");
    if (!dlg.open) dlg.showModal();
  }

  /* ---------------- optimal-solution demo ---------------- */
  function startDemo() {
    if (!game || demo) return;
    hintMove = null;
    preview = null;
    demo = {
      game: new Game(game.n),
      route: Algorithms.greedyRowSweep(game.n),
      index: 0,
      playing: true,
      timer: null,
    };
    $("demoBar").hidden = false;
    updateDemoUI();
    render();
    scheduleDemo();
    toast("Your own game is preserved while the demo runs.");
  }

  function scheduleDemo() {
    clearInterval(demo.timer);
    demo.timer = null;
    if (demo.playing) {
      demo.timer = setInterval(() => {
        if (!demoAdvance()) { demo.playing = false; clearInterval(demo.timer); demo.timer = null; updateDemoUI(); }
      }, 750);
    }
  }

  /** Performs the next route move. Returns true if more steps remain. */
  function demoAdvance() {
    if (!demo || demo.index >= demo.route.length) return false;
    const m = demo.route[demo.index];
    demo.game.tryMove(m.r, m.c);
    demo.index++;
    updateDemoUI();
    render();
    return demo.index < demo.route.length;
  }

  function updateDemoUI() {
    if (!demo) return;
    $("demoStep").textContent = `step ${demo.index} of ${demo.route.length}`;
    $("demoPlay").textContent = demo.playing ? "Pause" : (demo.index >= demo.route.length ? "Replay" : "Play");
  }

  function demoToggle() {
    if (!demo) return;
    if (demo.index >= demo.route.length) { demo.game.reset(); demo.index = 0; demo.playing = true; render(); }
    else demo.playing = !demo.playing;
    updateDemoUI();
    scheduleDemo();
  }

  function demoStepOnce() {
    if (!demo) return;
    demo.playing = false;
    scheduleDemo();
    demoAdvance();
    updateDemoUI();
  }

  function demoRestart() {
    if (!demo) return;
    demo.game.reset();
    demo.index = 0;
    demo.playing = true;
    updateDemoUI();
    render();
    scheduleDemo();
  }

  function stopDemo() {
    if (!demo) return;
    clearInterval(demo.timer);
    demo = null;
    $("demoBar").hidden = true;
    if (game) render();
  }

  /* ---------------- Algorithm Lab ---------------- */
  function updateLabNote() {
    const n = +$("labSize").value;
    const algo = $("labAlgo").value;
    $("labOutput").textContent = "";
    $("labNote").textContent =
      algo === "bfs" && n > Algorithms.BFS_MAX_N
        ? `BFS is disabled for ${n}×${n}: the state space can reach n²·2^(n²) states, which would freeze the browser. It is limited to boards up to ${Algorithms.BFS_MAX_N}×${Algorithms.BFS_MAX_N}.`
        : algo === "bfs"
          ? "BFS searches (rook position + visited set) level by level, so the first full-coverage state it reaches uses the fewest moves."
          : "Greedy Row-Sweep builds the serpentine tour directly: Θ(n) time and Θ(1) extra space.";
  }

  function showLabResult(title, n, route, rows) {
    const out = $("labOutput");
    out.textContent = "";
    out.appendChild(el("h3", "", `${title} on ${n}×${n}`));
    const dl = el("dl", "lab-stats");
    rows.forEach(([k, v]) => {
      const d = el("div");
      d.append(el("dt", "", k), el("dd", "", String(v)));
      dl.appendChild(d);
    });
    out.appendChild(dl);
    out.appendChild(el("p", "muted", "Route (row, column), starting at (1, 1):"));
    const ol = el("ol", "lab-route");
    route.forEach((m, i) => ol.appendChild(el("li", "", `${i + 1}. (${m.r + 1}, ${m.c + 1})`)));
    if (route.length === 0) ol.appendChild(el("li", "", "No moves needed"));
    out.appendChild(ol);
  }

  function runLab() {
    const n = +$("labSize").value;
    const algo = $("labAlgo").value;
    const out = $("labOutput");
    out.textContent = "";

    if (algo === "greedy") {
      const t0 = performance.now();
      const route = Algorithms.greedyRowSweep(n);
      const ms = performance.now() - t0;
      const v = Algorithms.validateRoute(n, route);
      showLabResult("Greedy Row-Sweep", n, route, [
        ["Moves", route.length],
        ["Theoretical minimum", Rules.minMoves(n)],
        ["Route valid", v.valid ? "Yes, all squares visited" : v.reason],
        ["Run time", ms.toFixed(3) + " ms"],
      ]);
    } else {
      const res = Algorithms.bfs(n);
      if (res.error) { out.appendChild(el("p", "lab-error", res.error)); return; }
      const v = Algorithms.validateRoute(n, res.route);
      showLabResult("Breadth-First Search", n, res.route, [
        ["Moves", res.moves],
        ["Theoretical minimum", Rules.minMoves(n)],
        ["States dequeued", res.explored],
        ["States generated", res.generated],
        ["Route valid", v.valid ? "Yes, all squares visited" : v.reason],
        ["Run time", res.timeMs.toFixed(2) + " ms"],
      ]);
    }
  }

  /* ---------------- init ---------------- */
  function init() {
    document.querySelectorAll("[data-rook]").forEach((e) => { e.innerHTML = ROOK_SVG; });
    buildLevels();
    initBoardEvents();

    // menu
    $("btnPlay").addEventListener("click", () => showScreen("levels"));
    $("btnHow").addEventListener("click", () => $("dlgHow").showModal());
    $("btnAlgos").addEventListener("click", () => { updateLabNote(); $("dlgAlgos").showModal(); });
    $("btnLevelsBack").addEventListener("click", () => showScreen("menu"));

    // game panel
    $("btnUndo").addEventListener("click", doUndo);
    $("btnReset").addEventListener("click", doReset);
    $("btnHint").addEventListener("click", doHint);
    $("btnSolution").addEventListener("click", startDemo);
    $("btnGameAlgos").addEventListener("click", () => { updateLabNote(); $("dlgAlgos").showModal(); });
    $("btnGameMenu").addEventListener("click", leaveToMenu);

    // demo bar
    $("demoPlay").addEventListener("click", demoToggle);
    $("demoStepBtn").addEventListener("click", demoStepOnce);
    $("demoRestart").addEventListener("click", demoRestart);
    $("demoClose").addEventListener("click", stopDemo);

    // lab
    $("labRun").addEventListener("click", runLab);
    $("labSize").addEventListener("change", updateLabNote);
    $("labAlgo").addEventListener("change", updateLabNote);

    // result dialog
    $("resultAgain").addEventListener("click", () => { $("dlgResult").close(); startLevel(game.n); });
    $("resultMenu").addEventListener("click", () => { $("dlgResult").close(); game = null; showScreen("menu"); });
    $("resultReview").addEventListener("click", () => $("dlgResult").close());

    // generic dialog behaviour: close buttons + click on backdrop
    document.querySelectorAll("dialog").forEach((dlg) => {
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    });
    document.querySelectorAll("[data-close]").forEach((b) => {
      b.addEventListener("click", () => b.closest("dialog").close());
    });

    showScreen("menu");
  }

  init();
})();