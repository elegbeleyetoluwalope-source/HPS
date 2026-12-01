// Home hero: slides back and forth between two photos
(function () {
  var box = document.querySelector('#landing .hero-slides') || document.querySelector('.hero-slides');
  if (!box) return;
  // visitors who ask their device for less motion keep the first photo
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var HOLD_MS = 5000; // time each photo stays before sliding

  function start() {
    var slide = box.querySelectorAll('picture')[1];
    var img = slide.querySelector('img');
    // the second photo is fetched only after the page has loaded; sliding starts once it has arrived
    img.onload = function () {
      setInterval(function () {
        if (!document.hidden) box.classList.toggle('is-second');
      }, HOLD_MS + 900);
    };
    slide.querySelectorAll('source[data-srcset]').forEach(function (s) { s.srcset = s.getAttribute('data-srcset'); });
    img.src = img.getAttribute('data-src');
  }

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
