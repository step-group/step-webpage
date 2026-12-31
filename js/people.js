// People page: shortens long biographies, and marks the group in view on the side list.
(function () {
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  var checks = [];
  all('.tm-bio').forEach(function (bio) {
    var text = bio.querySelector('p');
    bio.classList.add('cut');
    if (bio.parentNode.querySelector('.tm-full')) return;   // the full biography is on its own page
    var more = document.createElement('button');
    more.type = 'button'; more.className = 'tm-more'; more.textContent = 'Read more';
    more.setAttribute('aria-expanded', 'false');
    more.addEventListener('click', function () {
      var cut = bio.classList.toggle('cut');
      more.textContent = cut ? 'Read more' : 'Read less';
      more.setAttribute('aria-expanded', String(!cut));
    });
    bio.parentNode.querySelector('.tm-links').appendChild(more);
    // The button only shows when the text does not fit in three lines
    checks.push(function () { if (bio.classList.contains('cut')) more.hidden = text.scrollHeight <= text.clientHeight + 2; });
  });
  function check() { checks.forEach(function (f) { f(); }); }
  check();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(check);
  addEventListener('load', check);
  addEventListener('resize', check);

  var links = all('#team nav a'), sections = all('#team section');
  function mark() {
    var current = sections[0];
    sections.forEach(function (s) { if (s.getBoundingClientRect().top < 220) current = s; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1];
    links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + current.id); });
  }
  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      document.querySelector(a.getAttribute('href')).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    });
  });
  addEventListener('scroll', mark, { passive: true });
  mark();
})();
