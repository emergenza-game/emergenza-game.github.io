/* EMERGENZA demo D1 (World 5): site percolation on a 50 x 50 grid. Made for this website, not part of the game.
   Model and UI are separate so the model can be tested without a browser (work/tools/test_demos.js).
   All visible text comes from data-msg-* attributes in the HTML. */
var EmergenzaPerc = (function () {
  // mulberry32 seeded PRNG
  function rng(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // 0 = empty, 1 = tree. One draw per cell, so for a fixed seed a higher density only adds trees.
  function grow(n, p, seed) {
    var r = rng(seed), g = new Uint8Array(n * n);
    for (var i = 0; i < g.length; i++) g[i] = r() < p ? 1 : 0;
    return g;
  }
  // Fire starts in every tree of the left column and spreads to trees up, down, left or right.
  // Returns cells in burning order, layer boundaries, counts and whether a right-column tree burned.
  function burn(g, n) {
    var seen = new Uint8Array(n * n), order = [], ends = [], trees = 0, crossed = false, i, k, x, y, s = 0, e;
    function add(j) { if (g[j] && !seen[j]) { seen[j] = 1; order.push(j); } }
    for (i = 0; i < g.length; i++) trees += g[i];
    for (y = 0; y < n; y++) add(y * n);
    while (s < order.length) {
      e = order.length; ends.push(e);
      for (k = s; k < e; k++) {
        i = order[k]; x = i % n; y = (i - x) / n;
        if (x === n - 1) crossed = true;
        if (x > 0) add(i - 1);
        if (x < n - 1) add(i + 1);
        if (y > 0) add(i - n);
        if (y < n - 1) add(i + n);
      }
      s = e;
    }
    return { order: order, ends: ends, burned: order.length, trees: trees, crossed: crossed };
  }
  // Number of forests (seeds seed .. seed+count-1) in which the fire crosses
  function batch(n, p, seed, count) {
    var c = 0;
    for (var k = 0; k < count; k++) if (burn(grow(n, p, seed + k), n).crossed) c++;
    return c;
  }
  return { rng: rng, grow: grow, burn: burn, batch: batch };
})();

(function () {
  if (typeof document === 'undefined') return;
  var fig = document.querySelector('[data-demo="percolation"]'); if (!fig) return;
  var ui = fig.querySelector('[data-demo-ui]'), cv = fig.querySelector('canvas');
  var cx = cv && cv.getContext ? cv.getContext('2d') : null;
  var range = fig.querySelector('input[type="range"]'), out = fig.querySelector('output');
  var res = fig.querySelector('[data-result]'), seedEl = fig.querySelector('[data-seed]');
  if (!ui || !cx || !range || !out || !res || !seedEl) return;
  var M = EmergenzaPerc, N = 50, S = cv.width / N, COL = ['#EDE7DA', '#3E7D32', '#2A1A10'];
  var dec = fig.getAttribute('data-decimal') || '.';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var seed = 1, grid, fire = null, shown = 0, raf = 0, last = 0;

  function msg(k, o) {
    var s = fig.getAttribute('data-msg-' + k) || '';
    for (var x in o) s = s.split('{' + x + '}').join(o[x]);
    return s;
  }
  function p() { return +range.value; }
  function fmt(v) { return v.toFixed(2).replace('.', dec); }
  function cell(i, c) { cx.fillStyle = COL[c]; cx.fillRect((i % N) * S, Math.floor(i / N) * S, S, S); }
  function draw() { for (var i = 0; i < grid.length; i++) cell(i, grid[i]); }
  function trees() { var t = 0; for (var i = 0; i < grid.length; i++) t += grid[i]; return t; }
  function label(t) { cv.setAttribute('aria-label', msg('canvas', { state: t })); }
  function say(t) { res.textContent = t; label(t); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function showSeed(a, b) { seedEl.textContent = b ? msg('seeds', { a: a, b: b }) : msg('seed', { s: a }); }
  function grow(announce) {
    stop(); grid = M.grow(N, p(), seed); fire = null; shown = 0; draw(); showSeed(seed);
    var t = msg('grown', { d: fmt(p()), trees: trees() });
    if (announce) say(t); else label(t);
  }
  function done() {
    stop();
    var pct = Math.round(100 * fire.burned / Math.max(1, fire.trees));
    say(msg(fire.crossed ? 'crossed' : 'stopped', { d: fmt(p()), pct: pct }));
  }
  function layer() {
    var a = shown ? fire.ends[shown - 1] : 0, b = fire.ends[shown];
    for (var k = a; k < b; k++) cell(fire.order[k], 2);
    shown++;
  }
  function frame(ts) {
    raf = 0;
    if (ts - last >= 100) { last = ts; layer(); }   // about 10 layers per second; each cell changes once
    if (shown < fire.ends.length) raf = requestAnimationFrame(frame); else done();
  }
  function light() {
    if (fire) { stop(); draw(); }
    fire = M.burn(grid, N); shown = 0;
    if ((mq && mq.matches) || document.hidden) { while (shown < fire.ends.length) layer(); done(); }
    else { last = 0; raf = requestAnimationFrame(frame); }
  }
  function run20() {
    stop();
    var a = seed + 1, c = M.batch(N, p(), a, 20);
    seed = a + 19; grid = M.grow(N, p(), seed); draw();
    fire = M.burn(grid, N); shown = 0; while (shown < fire.ends.length) layer();
    showSeed(a, seed);
    say(msg('batch', { d: fmt(p()), n: c }));
  }

  // The slider's spoken value uses the page's decimal separator; the live region speaks only on 'change'
  function showValue() { out.textContent = fmt(p()); range.setAttribute('aria-valuetext', fmt(p())); }
  range.addEventListener('input', function () { showValue(); grow(false); });
  range.addEventListener('change', function () { showValue(); grow(true); });
  var acts = fig.querySelectorAll('[data-act]');
  for (var i = 0; i < acts.length; i++) {
    acts[i].addEventListener('click', function () {
      var a = this.getAttribute('data-act');
      if (a === 'grow') { seed++; grow(true); } else if (a === 'fire') light(); else if (a === 'batch') run20();
    });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (fire && shown < fire.ends.length && !raf) raf = requestAnimationFrame(frame);
  });

  showValue();
  grow(false);
  var fb = fig.querySelector('[data-demo-fallback]'); if (fb) fb.hidden = true;
  ui.hidden = false;
})();
