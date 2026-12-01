// ================================================================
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
