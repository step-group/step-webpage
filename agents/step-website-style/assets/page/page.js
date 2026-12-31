// PAGE_TITLE page: shows the panel of the chosen card. Without JavaScript, all panels are listed.
(function () {
  function all(q) { return Array.prototype.slice.call(document.querySelectorAll('#PAGE_NAME ' + q)); }
  var cards = all('.st-cards button'), panels = all('.st-panel');
  function choose(n) {
    cards.forEach(function (c, i) { c.classList.toggle('on', i === n); c.setAttribute('aria-pressed', String(i === n)); });
    panels.forEach(function (p, i) { p.hidden = i !== n; });
  }
  if (!cards.length) return;
  panels.forEach(function (p) { p.classList.add('ready'); });
  cards.forEach(function (c, i) { c.addEventListener('click', function () { choose(i); }); });
  choose(0);
})();
