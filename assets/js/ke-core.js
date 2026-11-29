// ──────────────────────────────────────────
// STATE
// ──────────────────────────────────────────
var currentUser = null;
var currentSession = null;
var _captchaAnswer = 0;

// ──────────────────────────────────────────
// DB HELPER
// ──────────────────────────────────────────
async function db(path, method, body, qs) {
  var url = SUPA_URL + '/rest/v1/' + path + (qs ? '?' + qs : '');
  var token = (currentSession && currentSession.token) ? currentSession.token : SUPA_KEY;
  var headers = {
    'apikey': SUPA_KEY,
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Prefer': method === 'POST' ? 'return=representation' : 'return=minimal'
  };
  if (method === 'GET') delete headers['Prefer'];
  var res = await fetch(url, {
    method: method,
    headers: headers,
    body: body ? JSON.stringify(body) : undefined
  });
  var text = await res.text();
  if (!res.ok) {
    var msg = text;
    try { msg = JSON.parse(text).message || msg; } catch(e) {}
    throw new Error(msg);
  }
  if (!text) return null;
  try { return JSON.parse(text); } catch(e) { return null; }
}

// ──────────────────────────────────────────
// CRYPTO HELPER (same as main site)
// ──────────────────────────────────────────
async function sha256(str) {
  var buf = new TextEncoder().encode(str);
  var hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,'0')).join('');
}

// ──────────────────────────────────────────
// INIT
// ──────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function() {
  initReviews();
  initCaptcha();
  checkSession();
  setDashDate();
  loadSubjectPrices();
});

function initReviews() {
  var track = document.getElementById('ke-reviews-track');
  if (!track) return;
  var html = '';
  var full = KE_REVIEWS.concat(KE_REVIEWS); // duplicate for infinite scroll
  full.forEach(function(r) {
    html += '<div class="rcard">' +
      '<div class="rtop"><div class="rstars">' + ''.padStart(5).split('').map(()=>'<span class="rstar"></span>').join('') + '</div>' +
      '<span class="rverif">✓ Verified</span></div>' +
      '<p class="rtxt">' + r.text + '</p>' +
      '<div class="rauth"><div class="rav">' + r.name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase() + '</div>' +
      '<div><div class="rname">' + r.name + '</div><div class="rrole">' + r.role + '</div></div></div>' +
      '</div>';
  });
  track.innerHTML = html;
}

function initCaptcha() {
  var a = Math.floor(Math.random()*10)+1;
  var b = Math.floor(Math.random()*10)+1;
  _captchaAnswer = a + b;
  var q = document.getElementById('captcha-q');
  if (q) q.textContent = a + ' + ' + b;
}

function setDashDate() {
  var el = document.getElementById('dash-date');
  if (el) el.textContent = new Date().toLocaleDateString('en-KE', {weekday:'long',year:'numeric',month:'long',day:'numeric'});
}

function checkSession() {
  try {
    var rawS = localStorage.getItem('hps_ke_session');
    var rawU = localStorage.getItem('hps_ke_user');
    if (!rawS || !rawU) return;
    currentSession = JSON.parse(rawS);
    currentUser = JSON.parse(rawU);
    if (!currentUser || !currentSession) { clearSession(); return; }
    showDashboard();
  } catch(e) { clearSession(); }
}

function clearSession() {
  localStorage.removeItem('hps_ke_session');
  localStorage.removeItem('hps_ke_user');
  currentUser = null; currentSession = null;
}

// ──────────────────────────────────────────
// PAGE ROUTING
// ──────────────────────────────────────────
function showDashboard() {
  document.getElementById('page-landing').style.display = 'none';
  document.getElementById('page-dashboard').style.display = 'block';
  document.getElementById('auth-modal').classList.add('hidden');
  loadDashboard();
}

function showLanding() {
  document.getElementById('page-landing').style.display = 'block';
  document.getElementById('page-dashboard').style.display = 'none';
}

function showSection(name, linkEl) {
  var sections = ['overview','tutor','request','sessions','terms','subjects','payments','profile'];
  sections.forEach(function(s) {
    var el = document.getElementById('sec-'+s);
    if (el) el.classList.toggle('hidden', s !== name);
  });
  // Update sidebar
  document.querySelectorAll('.snav a').forEach(function(a){ a.classList.remove('active'); });
  if (linkEl) linkEl.classList.add('active');
  if (name === 'terms') loadTerms();
  if (name === 'sessions') loadSessions();
  if (name === 'payments') loadPayments();
  if (name === 'tutor') loadTutorDetail();
  if (name === 'profile') loadProfile();
}

function setMobNav(name) {
  document.querySelectorAll('.mob-nav-btn').forEach(function(b){ b.classList.remove('active'); });
  var el = document.getElementById('mbn-'+name);
  if (el) el.classList.add('active');
}
