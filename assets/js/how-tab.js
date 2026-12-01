// "How It Works" lives in its own view: hidden on the main page, opened from the menu or footer
(function () {
  var landing = document.getElementById('landing');
  var how = document.getElementById('howitworks');
  if (!landing || !how) return;

  var back = document.createElement('a');
  back.href = './';
  back.className = 'how-back';
  back.textContent = '\u2190 Back to home';
  how.firstElementChild.insertBefore(back, how.firstElementChild.firstChild);

  function show() {
    var on = location.hash === '#howitworks';
    var was = landing.classList.contains('view-how');
    landing.classList.toggle('view-how', on);
    if (on) window.scrollTo({ top: 0, behavior: 'instant' });
    else if (was) {
      // returning to the main page: go to the section that was asked for, otherwise the top
      var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView({ behavior: 'instant' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function goHome() {
    history.pushState(null, '', location.pathname + location.search);
    show();
  }

  back.addEventListener('click', function (e) { e.preventDefault(); goHome(); });
  var logo = landing.querySelector('#mainnav img');
  if (logo) logo.addEventListener('click', function () {
    if (landing.classList.contains('view-how')) goHome();
  });

  window.addEventListener('hashchange', show);
  window.addEventListener('popstate', show);
  landing.classList.add('has-how-tab');
  show();
})();
