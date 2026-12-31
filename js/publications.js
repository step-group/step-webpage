// Publications page: hover values in the statistics panel, and the research theme filter.
(function () {
  var one = function (s) { return document.querySelector(s); };
  var all = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var fmt = function (n) { return Number(n).toLocaleString('en-US'); };

  // ---- Statistics panel ----
  var tiles = {}, run = 0;
  all('#sp-stats .sp-tile').forEach(function (el) {
    var t = { num: el.querySelector('.sp-num'), label: el.querySelector('.sp-label'), chart: el.querySelector('.sp-chart') };
    t.total = Number(t.num.textContent); t.name = t.label.textContent;
    tiles[el.dataset.stat] = t;
  });
  function put(t, n, label, on) {
    t.num.textContent = fmt(n); t.label.textContent = label;
    t.chart.classList.toggle('sp-busy', !!on);
    all('[data-n]', t.chart).forEach(function (x) { x.classList.toggle('on', on ? on(x) : false); });
  }
  function rest() { run++; Object.keys(tiles).forEach(function (k) { put(tiles[k], tiles[k].total, tiles[k].name); }); }
  // A year lights up in both yearly charts, and the large numbers become that year's values
  function showYear(year) {
    run++;
    [['publications', 'publication'], ['citations', 'citation']].forEach(function (s) {
      var n = Number(tiles[s[0]].chart.querySelector('[data-year="' + year + '"]').dataset.n);
      put(tiles[s[0]], n, s[1] + (n === 1 ? '' : 's') + ' in ' + year, function (x) { return x.dataset.year === year; });
    });
  }
  function showCountry(el) {
    run++;
    var name = el.dataset.country;
    put(tiles.countries, el.dataset.n, 'joint papers with ' + (/^United/.test(name) ? 'the ' : '') + name, function (x) { return x === el; });
  }
  Object.keys(tiles).forEach(function (k) {
    tiles[k].chart.addEventListener('pointerover', function (e) {
      var x = e.target.closest('[data-n]');
      if (x) { if (x.dataset.year) showYear(x.dataset.year); else showCountry(x); }
    });
    tiles[k].chart.addEventListener('pointerleave', rest);
  });
  rest();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var id = ++run, start = performance.now();
    requestAnimationFrame(function step(now) {
      if (id !== run) return;
      var q = Math.min(1, Math.max(0, (now - start) / 900)), ease = 1 - Math.pow(1 - q, 3);
      Object.keys(tiles).forEach(function (k) { tiles[k].num.textContent = fmt(Math.round(tiles[k].total * ease)); });
      if (q < 1) requestAnimationFrame(step);
    });
  }

  // ---- Theme filter: a paper shows if it has any of the selected themes ----
  var picked = [], pubs = all('.sp-pub'), buttons = all('#sp-list button'), tags = all('.sp-tags button');
  function update() {
    var shown = 0;
    pubs.forEach(function (p) {
      var themes = p.dataset.themes.split(','), ok = !picked.length || themes.some(function (t) { return picked.indexOf(t) >= 0; });
      p.hidden = !ok; if (ok) shown++;
    });
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', picked.indexOf(b.dataset.theme) >= 0); });
    tags.forEach(function (b) { b.classList.toggle('on', picked.indexOf(b.dataset.theme) >= 0); });
    one('#sp-list').classList.toggle('pick', picked.length > 0);
    one('#sp-count').textContent = (picked.length ? shown + ' of ' : '') + pubs.length + ' publications';
    one('#sp-selected').textContent = picked.length ? picked.length + ' selected' : '';
    one('#sp-clear').hidden = !picked.length;
  }
  function pick(e) {
    var b = e.target.closest('button[data-theme]');
    if (!b) return;
    var i = picked.indexOf(b.dataset.theme);
    if (i >= 0) picked.splice(i, 1); else picked.push(b.dataset.theme);
    update();
  }
  one('#sp-list').addEventListener('click', pick);
  one('#sp-pubs').addEventListener('click', pick);
  one('#sp-clear').addEventListener('click', function () { picked = []; update(); });

  // On small screens the themes fold into one button
  var small = matchMedia('(max-width: 860px)'), box = one('#sp-themes');
  function fold() { box.open = !small.matches; }
  fold();
  if (small.addEventListener) small.addEventListener('change', fold);
  box.querySelector('summary').addEventListener('click', function (e) { if (!small.matches) e.preventDefault(); });
})();
