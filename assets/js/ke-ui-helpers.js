// ──────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────
function showDashAlert(msg, type) {
  var el = document.getElementById('dash-alert');
  if (!el) return;
  el.className = 'al al-'+(type||'i');
  el.textContent = msg;
  setTimeout(function(){ el.className=''; el.textContent=''; }, 6000);
}

function toggleFaq(btn) {
  var ans = btn.nextElementSibling;
  var tog = btn.querySelector('.faqtog');
  var open = ans.classList.contains('open');
  document.querySelectorAll('.faqa').forEach(function(a){ a.classList.remove('open'); });
  document.querySelectorAll('.faqtog').forEach(function(t){ t.classList.remove('open'); });
  if (!open) { ans.classList.add('open'); tog.classList.add('open'); }
}

function openMobNav() {
  document.getElementById('mob-nav-overlay').classList.add('open');
  document.getElementById('mob-nav-drawer').classList.add('open');
}
function closeMobNav() {
  document.getElementById('mob-nav-overlay').classList.remove('open');
  document.getElementById('mob-nav-drawer').classList.remove('open');
}
