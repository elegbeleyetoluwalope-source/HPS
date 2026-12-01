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
  // Every call goes through the "api" gateway, which checks the signed session.
  method = (method || 'GET').toUpperCase();
  var qi = path.indexOf('?');
  if (qi > -1) { qs = path.slice(qi + 1) + (qs ? '&' + qs : ''); path = path.slice(0, qi); }
  var headers = { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' };
  var hadToken = !!(currentSession && currentSession.token);
  if (hadToken) headers['x-hps-session'] = currentSession.token;
  var opts = { method: 'POST', headers: headers, body: JSON.stringify({ path: path, method: method, qs: qs || '', body: body || null }) };
  var res;
  try {
    res = await fetch(SUPA_URL + '/functions/v1/api', opts);
  } catch (networkErr) {
    try {
      await new Promise(function(r){ setTimeout(r, 800); });
      res = await fetch(SUPA_URL + '/functions/v1/api', opts);
    } catch (retryErr) {
      throw new Error('Could not reach the server. Please check your internet connection and try again. If this keeps happening, try switching networks or disabling any VPN/ad-blocker.');
    }
  }
  var txt = await res.text();
  if (!res.ok) {
    var cleanMsg = txt || ('HTTP ' + res.status);
    try { var eb = JSON.parse(txt); cleanMsg = eb.message || eb.error || cleanMsg; } catch (pe) {}
    if (res.status === 401 && hadToken) _hpsSessionExpired();
    throw new Error(cleanMsg);
  }
  return txt ? JSON.parse(txt) : null;
}

// Signed-in session ran out (or was issued by the old system): sign out cleanly.
function _hpsSessionExpired() {
  try {
    Object.keys(localStorage).forEach(function(k){
      if (/^hps_(ke_|ug_)?(session|user)$/.test(k)) localStorage.removeItem(k);
    });
  } catch (e) {}
  currentSession = null;
  setTimeout(function(){ window.location.reload(); }, 1200);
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
