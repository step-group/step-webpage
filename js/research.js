// Research page: shows the chosen stage and project, and shortens the finished list.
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
  var older = all('.rs-finished li').slice(5);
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
})();
