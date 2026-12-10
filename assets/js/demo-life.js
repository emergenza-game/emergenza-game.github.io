/* EMERGENZA demo D2 (World 8): Conway's Game of Life, B3/S23, 24 x 24 grid whose edges wrap around.
   Made for this website, not part of the game. Model and UI are separate so the model can be tested
   without a browser (work/tools/test_demos.js). All visible text comes from data-msg-* attributes. */
var EmergenzaLife = (function () {
  var P = {
    glider: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]],
    blinker: [[0, 1], [1, 1], [2, 1]],
    block: [[0, 0], [1, 0], [0, 1], [1, 1]]
  };
  function rng(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // Pattern on a w x h grid; the glider starts near the top-left corner, the others near the centre.
  function make(name, w, h, seed) {
    var g = new Uint8Array(w * h), i;
    if (name === 'random') { var r = rng(seed); for (i = 0; i < g.length; i++) g[i] = r() < 0.3 ? 1 : 0; return g; }
    var c = P[name] || P.glider, o = name === 'glider' ? 1 : (w >> 1) - 1, q = name === 'glider' ? 1 : (h >> 1) - 1;
    for (i = 0; i < c.length; i++) g[(q + c[i][1]) * w + o + c[i][0]] = 1;
    return g;
  }
  // One generation: birth with exactly 3 live neighbours, survival with 2 or 3; edges wrap (torus).
  function step(g, w, h) {
    var o = new Uint8Array(w * h), x, y, dx, dy, n;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      n = 0;
      for (dy = -1; dy < 2; dy++) for (dx = -1; dx < 2; dx++) if (dx || dy) n += g[((y + dy + h) % h) * w + (x + dx + w) % w];
      o[y * w + x] = n === 3 || (n === 2 && g[y * w + x]) ? 1 : 0;
    }
    return o;
  }
  function count(g) { var n = 0; for (var i = 0; i < g.length; i++) n += g[i]; return n; }
  return { rng: rng, make: make, step: step, count: count, patterns: P };
})();

(function () {
  if (typeof document === 'undefined') return;
  var fig = document.querySelector('[data-demo="life"]'); if (!fig) return;
  var ui = fig.querySelector('[data-demo-ui]'), cv = fig.querySelector('canvas');
  var cx = cv && cv.getContext ? cv.getContext('2d') : null;
  var sel = fig.querySelector('select'), res = fig.querySelector('[data-result]'), seedEl = fig.querySelector('[data-seed]');
  var playB = fig.querySelector('[data-act="play"]');
  if (!ui || !cx || !sel || !res || !seedEl || !playB) return;
  var M = EmergenzaLife, W = 24, S = cv.width / W;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var seed = 1, usedRandom = false, g, gen = 0, raf = 0, last = 0, playing = false;

  function msg(k, o) {
    var s = fig.getAttribute('data-msg-' + k) || '';
    for (var x in o) s = s.split('{' + x + '}').join(o[x]);
    return s;
  }
  function draw() {
    cx.fillStyle = '#D6CEBD'; cx.fillRect(0, 0, cv.width, cv.height);
    for (var i = 0; i < g.length; i++) {
      cx.fillStyle = g[i] ? '#1C2230' : '#F6F2E8';
      cx.fillRect((i % W) * S + 1, Math.floor(i / W) * S + 1, S - 1, S - 1);
    }
  }
  function status(announce) {
    var t = msg('result', { g: gen, n: M.count(g) });
    cv.setAttribute('aria-label', msg('canvas', { state: t }));
    if (announce) res.textContent = t;
  }
  function rate() { return mq && mq.matches ? 1000 : 500; }   // at most 1 or 2 generations per second
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function pause(announce) {
    if (!playing) return;
    playing = false; stop(); playB.textContent = msg('play');
    if (announce) status(true);
  }
  function load() {
    pause(false);
    g = M.make(sel.value, W, W, seed); gen = 0; draw();
    seedEl.hidden = sel.value !== 'random'; seedEl.textContent = msg('seed', { s: seed });
    status(true);
  }
  function once() { g = M.step(g, W, W); gen++; draw(); }
  function frame(ts) {
    raf = 0; if (!playing) return;
    if (!last) last = ts;
    if (ts - last >= rate()) { last = ts; once(); status(false); }
    raf = requestAnimationFrame(frame);
  }
  function play() { playing = true; playB.textContent = msg('pause'); last = 0; raf = requestAnimationFrame(frame); }

  sel.addEventListener('change', function () {
    if (sel.value === 'random') { if (usedRandom) seed++; usedRandom = true; }
    load();
  });
  var acts = fig.querySelectorAll('[data-act]');
  for (var i = 0; i < acts.length; i++) {
    acts[i].addEventListener('click', function () {
      var a = this.getAttribute('data-act');
      if (a === 'step') { pause(false); once(); status(true); }
      else if (a === 'play') { if (playing) pause(true); else play(); }
      else if (a === 'reset') load();
    });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(true); });

  if (sel.value === 'random') usedRandom = true;
  load();
  playB.textContent = msg('play');
  var fb = fig.querySelector('[data-demo-fallback]'); if (fb) fb.hidden = true;
  ui.hidden = false;
})();
