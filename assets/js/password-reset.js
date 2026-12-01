// PASSWORD RESET
// ================================================================
function openPwdReset() {
  closeAuth();
  document.getElementById('pwd-reset-modal').classList.remove('hidden');
  document.getElementById('pwr-form').classList.remove('hidden');
  document.getElementById('pwr-success').classList.add('hidden');
  document.getElementById('pwr-alert').innerHTML = '';
  document.getElementById('pwr-email').value = '';
}
function closePwdReset(e) {
  if (!e || e.target === e.currentTarget) document.getElementById('pwd-reset-modal').classList.add('hidden');
}

async function doPasswordReset(btn) {
  var email = document.getElementById('pwr-email').value.trim();
  if (!email) { showAl('pwr-alert','Please enter your email address.','e'); return; }
  if (!btn) btn = document.querySelector('#pwd-reset-modal .btn-p');
  btn.textContent = 'Sending...'; btn.disabled = true;
  try {
    // The server emails a one-time link; no password is created or shown here.
    var res = await fetch(SUPA_URL + '/functions/v1/password-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY },
      body: JSON.stringify({ action: 'request', email: email })
    });
    var data = await res.json().catch(function(){ return {}; });
    if (!res.ok) throw new Error(data.message || 'Could not send the reset email. Please try again.');
    document.getElementById('pwr-form').classList.add('hidden');
    document.getElementById('pwr-success').classList.remove('hidden');
  } catch(err) { showAl('pwr-alert', err.message, 'e'); }
  finally { btn.textContent = 'Email Me a Reset Link'; btn.disabled = false; }
}

// ================================================================
// showPortal — single authoritative version
// ================================================================
function showPortal(role) {
  // 1. Hard-hide landing via body class + direct style
  document.body.classList.add('in-portal');
  var landing = document.getElementById('landing');
  if (landing) { landing.classList.remove('active'); landing.style.display = 'none'; }
  var authModal = document.getElementById('auth-modal');
  if (authModal) authModal.classList.add('hidden');
  document.body.style.overflow = '';
  window.scrollTo(0, 0);

  // 2. Hide all portals
  document.querySelectorAll('.portal').forEach(function(p) { p.classList.remove('active'); });

  // 3. Show the correct portal
  var portalEl = document.getElementById(role + '-portal');
  if (!portalEl) {
    console.error('showPortal: no portal element for role "' + role + '"');
    return;
  }
  portalEl.classList.add('active');

  // 4. Populate user info (all with null-checks so nothing crashes)
  if (!currentUser) return;
  var name = currentUser.full_name || currentUser.email || 'User';
  var init = name.split(' ').map(function(w){ return w[0] || ''; }).join('').substring(0,2).toUpperCase();
  var h = new Date().getHours();
  var greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';

  function setText(id, val) { var el = document.getElementById(id); if (el) el.textContent = val; }

  if (role === 'parent') {
    setText('par-nm', name);
    setText('par-hn', name);
    setText('par-av', init);
    setText('par-greet', greet + ', ' + name.split(' ')[0]);
    loadParentDashboard().catch(function(e){ console.warn('Parent dashboard load error:', e.message); });
  } else if (role === 'tutor') {
    setText('tut-nm', name);
    setText('tut-hn', name);
    setText('tut-av', init);
    setText('tut-greet', greet + ', ' + name.split(' ')[0]);
    loadTutorDashboard().catch(function(e){ console.warn('Tutor dashboard load error:', e.message); });
  } else if (role === 'admin') {
    loadAdminDashboard().catch(function(e){ console.warn('Admin dashboard load error:', e.message); });
  }

  // 5. Load notifications
  setTimeout(function(){ try { loadNotifications(role); } catch(e){} }, 400);
}

// ================================================================
// ================================================================
