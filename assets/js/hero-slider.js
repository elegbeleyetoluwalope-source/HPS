// Home hero: alternates between two photos
(function () {
  var box = document.querySelector('.hero-slides');
  if (!box) return;

  var HOLD_MS = 5000; // time each photo stays
  var pictures = box.querySelectorAll('picture');
  var first = pictures[0].querySelector('img');
  var slide = pictures[1];
  var second = slide.querySelector('img');
  var running = false;

  function run() {
    if (running) return; // a second timer would flip the photos twice and hide the change
    running = true;
    setInterval(function () {
      if (!document.hidden) box.classList.toggle('is-second');
    }, HOLD_MS + 900);
  }

  function fetchSecond() {
    second.addEventListener('load', run);
    slide.querySelectorAll('source[data-srcset]').forEach(function (s) { s.srcset = s.getAttribute('data-srcset'); });
    second.src = second.getAttribute('data-src');
  }

  // fetch the second photo as soon as the first is in, without waiting for the rest of the page
  if (first.complete) fetchSecond();
  else {
    first.addEventListener('load', fetchSecond, { once: true });
    first.addEventListener('error', fetchSecond, { once: true });
  }
})();
