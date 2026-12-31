// Research page: shows the chosen stage and project, shortens the finished list, and marks the part in view on the side.
// Without JavaScript, everything is listed.
(function () {
  function all(q) { return Array.prototype.slice.call(document.querySelectorAll(q)); }

  // Connects a row of buttons with its panels and returns the function that opens one of them.
  function selector(buttons, panels) {
    function choose(n) {
      buttons.forEach(function (b, i) { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', String(i === n)); });
      panels.forEach(function (p, i) { p.hidden = i !== n; });
    }
    panels.forEach(function (p) { p.classList.add('ready'); });
    buttons.forEach(function (b, i) { b.addEventListener('click', function () { choose(i); }); });
    choose(0);
    return choose;
  }

  selector(all('.rs-route button'), all('.rs-stage'));
  var projects = all('.rs-project');
  var openProject = selector(all('.rs-pick button'), projects);

  // Links such as #project-co2 open that project
  function openFromHash(hash) {
    for (var i = 0; i < projects.length; i++) {
      if ('#' + projects[i].id === hash) {
        openProject(i);
        document.getElementById('projects').scrollIntoView();
        return true;
      }
    }
    return false;
  }
  all('.rs-stage a').forEach(function (a) {
    a.addEventListener('click', function (e) { if (openFromHash(a.hash)) { e.preventDefault(); } });
  });
  openFromHash(location.hash);

  var more = document.querySelector('.rs-more');
  var older = all('#finished li').slice(5);
  var label = more.textContent;
  function toggle(open) {
    older.forEach(function (li) { li.hidden = !open; });
    more.setAttribute('aria-expanded', String(open));
    more.textContent = open ? 'Show fewer' : label;
  }
  if (older.length) {
    more.hidden = false;
    more.addEventListener('click', function () { toggle(more.getAttribute('aria-expanded') !== 'true'); });
    toggle(false);
  }

  // Side list
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var links = all('#research nav a');
  var parts = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  function mark() {
    var now = 0;
    parts.forEach(function (s, i) { if (s.getBoundingClientRect().top < 220) now = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) now = parts.length - 1;
    links.forEach(function (a, i) { a.classList.toggle('on', i === now); });
  }
  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      parts[i].scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    });
  });
  addEventListener('scroll', mark, { passive: true });
  mark();
})();
