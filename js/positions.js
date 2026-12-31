// Positions page: shows the steps of the chosen profile. Without JavaScript, all profiles are listed.
(function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.ps-who button'));
  var paths = Array.prototype.slice.call(document.querySelectorAll('.ps-path'));
  function choose(n) {
    buttons.forEach(function (b, i) { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', String(i === n)); });
    paths.forEach(function (p, i) { p.hidden = i !== n; });
  }
  paths.forEach(function (p) { p.classList.add('ready'); });
  buttons.forEach(function (b, i) { b.addEventListener('click', function () { choose(i); }); });
  choose(0);
})();
