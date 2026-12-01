// "How It Works" and "FAQ" each live in their own view: hidden on the main page, opened from the menu or footer
(function () {
  var landing = document.getElementById('landing');
  if (!landing) return;

  var views = ['howitworks', 'faq'].map(function (id) { return document.getElementById(id); }).filter(Boolean);

  views.forEach(function (section) {
    var back = document.createElement('a');
    back.href = './';
    back.className = 'view-back';
    back.textContent = '← Back to home';
    back.addEventListener('click', function (e) { e.preventDefault(); goHome(); });
    section.firstElementChild.insertBefore(back, section.firstElementChild.firstChild);
    section.classList.add('page-view');
  });

  function show() {
    var was = landing.classList.contains('in-view');
    var current = null;
    views.forEach(function (section) {
      var on = location.hash === '#' + section.id;
      section.classList.toggle('is-current', on);
      if (on) current = section;
    });
    landing.classList.toggle('in-view', !!current);
    if (current) window.scrollTo({ top: 0, behavior: 'instant' });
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

  var logo = landing.querySelector('#mainnav img');
  if (logo) logo.addEventListener('click', function () {
    if (landing.classList.contains('in-view')) goHome();
  });

  window.addEventListener('hashchange', show);
  window.addEventListener('popstate', show);
  landing.classList.add('has-views');
  show();
})();
