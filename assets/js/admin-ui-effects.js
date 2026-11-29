// ================================================================
// PREMIUM UI &mdash; scroll, cursor, counters
// ================================================================
var _lastScrollY = 0;
window.addEventListener('scroll', function() {
  var s = document.documentElement;
  var p = (s.scrollTop / (s.scrollHeight - s.clientHeight)) * 100;
  var bar = document.getElementById('spbar');
  if (bar) bar.style.width = p + '%';
  var nav = document.getElementById('mainnav');
  if (nav) {
    nav.classList.toggle('scrolled', s.scrollTop > 40);
    // Nav scrolls with page (not fixed)
    if (s.scrollTop > 80) {
      if (false) {
        nav.style.transform = '';
      } else {
        nav.style.transform = '';
      }
    } else {
      nav.style.transform = 'translateY(0)';
    }
    _lastScrollY = s.scrollTop;
  }
});
document.addEventListener('mousemove', function(e) {
  var g = document.getElementById('cglow');
  if (g) { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; }
});
var counted = false;
function runCounters() {
  document.querySelectorAll('[data-count]').forEach(function(el) {
    var target = parseInt(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    var steps = 60, step = 0;
    var t = setInterval(function() {
      step++;
      var val = Math.round((step / steps) * target);
      if (step >= steps) { val = target; clearInterval(t); }
      el.textContent = (val >= 1000 ? (val / 1000).toFixed(0) + 'K' : val) + suffix;
    }, 1600 / 60);
  });
}
var cObs = new IntersectionObserver(function(entries) {
  entries.forEach(function(e) { if (e.isIntersecting && !counted) { counted = true; runCounters(); } });
}, { threshold: 0.4 });
var fc = document.querySelector('[data-count]');
if (fc) cObs.observe(fc.closest('.stbar') || fc);

// ---- FAQ ----
function toggleFaq(btn) {
  var ans = btn.nextElementSibling;
  var tog = btn.querySelector('.faqtog');
  var open = ans.classList.toggle('open');
  tog.classList.toggle('open', open);
}
