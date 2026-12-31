// Menu button of the header, on tablets and phones
(function () {
  var button = document.getElementById('site-menu'), header = document.getElementById('site-header');
  function set(open) { header.classList.toggle('open', open); button.setAttribute('aria-expanded', String(open)); }
  button.addEventListener('click', function () { set(!header.classList.contains('open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
})();
