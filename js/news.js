// News page: the types of news on the side filter the list. An item shows if its type is selected.
(function () {
  var one = function (s) { return document.querySelector(s); };
  var all = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var picked = [], items = all('#news li[data-type]'), buttons = all('#nw-types button');
  function update() {
    var shown = 0;
    items.forEach(function (x) { x.hidden = picked.length > 0 && picked.indexOf(x.dataset.type) < 0; if (!x.hidden) shown++; });
    all('#news .nw-year').forEach(function (y) { y.hidden = !y.querySelector('li:not([hidden])'); });
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', picked.indexOf(b.dataset.type) >= 0); });
    one('#nw-types').classList.toggle('pick', picked.length > 0);
    one('#nw-count').textContent = (picked.length ? shown + ' of ' : '') + items.length + ' news items';
    one('#nw-clear').hidden = !picked.length;
  }
  one('#nw-types').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var i = picked.indexOf(b.dataset.type);
    if (i >= 0) picked.splice(i, 1); else picked.push(b.dataset.type);
    update();
  });
  one('#nw-clear').addEventListener('click', function () { picked = []; update(); });
})();
