/* EMERGENZA site.js: progressive enhancement only; every page works without it. */
(function () {
  var d = document, root = d.documentElement;
  root.className += ' js';

  // Collapsible menu (small screens; CSS only collapses when html.js is set).
  // The button keeps its visible name "Menu"; the state is exposed by aria-expanded only.
  var nav = d.querySelector('[data-nav]'), btn = nav && nav.querySelector('.nav-toggle');
  if (btn) {
    btn.hidden = false;
    var setOpen = function (open) {
      nav.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    setOpen(false);
    btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(false); btn.focus(); }
    });
  }

  // Language switch: carry the current #fragment to the twin page, rebuilt from the original href on every click
  var sw = d.querySelectorAll('[data-lang-switch]');
  for (var i = 0; i < sw.length; i++) (function (a) {
    var base = a.getAttribute('href');
    a.addEventListener('click', function () { a.setAttribute('href', base + (location.hash || '')); });
  })(sw[i]);

  // Print buttons; data-print="sheet" prints only the observation sheet (print CSS: .print-sheet-only)
  var SO = ' print-sheet-only';
  function clear() { root.className = root.className.split(SO).join(''); }
  if (window.addEventListener) window.addEventListener('afterprint', clear);
  var pb = d.querySelectorAll('button[data-print]');
  for (var j = 0; j < pb.length; j++) {
    pb[j].hidden = false;
    pb[j].addEventListener('click', function () {
      clear();
      if (this.getAttribute('data-print') === 'sheet') root.className += SO;
      window.print();
    });
  }
})();

// Play language preset (work/ARCHITECTURE.md §3): raw string, only on Start, only if unset
(function () {
  var a = document.getElementById('start-game'); if (!a) return;
  var lang = document.documentElement.lang === 'it' ? 'it' : 'en';
  function preset() {
    try { if (localStorage.getItem('emergenza-lang') === null) localStorage.setItem('emergenza-lang', lang); }
    catch (e) { /* storage blocked: game falls back to navigator.language */ }
  }
  a.addEventListener('click', preset);
  a.addEventListener('auxclick', function (e) { if (e.button === 1) preset(); });   // middle click only, not right click
})();
