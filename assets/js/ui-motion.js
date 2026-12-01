// Gentle fade-up as sections scroll into view on the home page.
// If anything goes wrong, or the browser has no IntersectionObserver,
// the class that hides elements is never added, so nothing stays invisible.
(function () {
  try {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var sel = '#landing .shd, #landing .eb-card, #landing .sc, #landing .trust-card, ' +
              '#landing .outcomes-row, #landing .placedat, #landing .cblk';
    // on phones the exam-board and step cards sit in swipeable rows, so only reveal the headings and strips
    if (window.innerWidth <= 768) sel = '#landing .shd, #landing .outcomes-row, #landing .placedat';
    var els = Array.prototype.slice.call(document.querySelectorAll(sel));
    if (!els.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('rv-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    els.forEach(function (el, i) {
      el.classList.add('rv');
      el.style.setProperty('--rv-delay', ((i % 6) * 70) + 'ms');
      io.observe(el);
    });
    document.documentElement.classList.add('hps-motion');
  } catch (e) { /* leave the page as it was */ }
})();
