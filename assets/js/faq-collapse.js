// FAQ section starts folded; one click opens it
(function () {
  var section = document.getElementById('faq');
  if (!section) return;
  var inner = section.firstElementChild;
  if (!inner || inner.children.length < 2) return;

  var body = document.createElement('div');
  body.id = 'faq-body';
  while (inner.children.length > 1) body.appendChild(inner.children[1]);

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'faq-fold';
  btn.setAttribute('aria-controls', 'faq-body');
  btn.innerHTML = '<span></span><i aria-hidden="true"></i>';

  function set(open) {
    body.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.firstChild.textContent = open ? 'Hide questions' : 'View questions';
  }
  btn.addEventListener('click', function () { set(body.hidden); });

  inner.appendChild(btn);
  inner.appendChild(body);
  set(location.hash === '#faq');

  // the "FAQ" links in the menu and footer open it too
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a[href="#faq"]')) set(true);
  });
})();
