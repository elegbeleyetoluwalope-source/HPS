// ================================================================
// AUTH MODALS
// ================================================================
function openAuth(tab) {
  var modal = document.getElementById('auth-modal');
  if (!modal) { console.error('auth-modal element not found'); return; }
  modal.classList.remove('hidden');
  switchTab(tab || 'login');
}
function closeAuth() {
  var modal = document.getElementById('auth-modal');
  if (!modal) return;
  modal.classList.add('hidden');
}
function closeAuthOv(e) { if (e.target === e.currentTarget) closeAuth(); }
function initCaptcha() {
  var a = Math.floor(Math.random()*10)+1;
  var b = Math.floor(Math.random()*10)+1;
  window._hpsCaptchaAnswer = a + b;
  var q = document.getElementById('reg-cap-q');
  if(q) q.textContent = a + ' + ' + b;
  var inp = document.getElementById('reg-captcha'); if(inp) inp.value='';
}
function switchTab(tab) {
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
  if (tab === 'register') { var s = document.getElementById('reg-success'); if(s) s.classList.add('hidden'); initCaptcha(); }
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-reg').classList.toggle('active', tab === 'register');
  document.getElementById('auth-alert').innerHTML = '';
}
function showAl(id, msg, type) {
  var el = document.getElementById(id);
  if (el) el.innerHTML = '<div class="al al-' + type + '">' + msg + '</div>';
}
async function handleLogin(btn) {
  var email = document.getElementById('login-email').value.trim();
  var pass = document.getElementById('login-password').value.trim();
  if (!email || !pass) { showAl('auth-alert', 'Please enter your email and password.', 'e'); return; }
  if (!btn) btn = document.querySelector('#form-login .btn-p');
  btn.textContent = 'Signing in...'; btn.disabled = true;
  try {
    var user = await loginUser(email, pass);
    closeAuth();
    if (user.role === 'admin') {
      showPortal('admin');
    } else {
      showPortal(user.role);
    }
  } catch(err) { showAl('auth-alert', err.message, 'e'); }
  finally { btn.textContent = 'Sign In'; btn.disabled = false; }
}

async function changePassword() {
  var oldPass = document.getElementById('chg-old').value.trim();
  var newPass = document.getElementById('chg-new').value.trim();
  var confPass = document.getElementById('chg-conf').value.trim();
  if (!oldPass || !newPass || !confPass) { showAl('chg-alert','Please fill all fields.','e'); return; }
  if (newPass.length < 8) { showAl('chg-alert','New password must be at least 8 characters.','e'); return; }
  if (newPass !== confPass) { showAl('chg-alert','New passwords do not match.','e'); return; }
  var btn = document.getElementById('chg-btn'); btn.textContent = 'Saving...'; btn.disabled = true;
  try {
    var oldHash = await sha256(oldPass);
    var newHash = await sha256(newPass);
    await db('rpc/hps_change_password','POST',{ p_user_id: currentUser.id, p_old_password_hash: oldHash, p_new_password_hash: newHash });
    showAl('chg-alert','Password changed successfully!','s');
    document.getElementById('chg-old').value=''; document.getElementById('chg-new').value=''; document.getElementById('chg-conf').value='';
  } catch(err) { showAl('chg-alert', err.message,'e'); }
  finally { btn.textContent = 'Change Password'; btn.disabled = false; }
}
async function handleRegister(btn) {
  var fname = document.getElementById('reg-fname').value.trim();
  var lname = document.getElementById('reg-lname').value.trim();
  var email = document.getElementById('reg-email').value.trim();
  var phone = document.getElementById('reg-phone').value.trim();
  var state = document.getElementById('reg-state').value;
  var pass  = document.getElementById('reg-password').value.trim();
  var conf  = document.getElementById('reg-confirm').value.trim();
  var captchaAns = document.getElementById('reg-captcha').value.trim();
  if (!fname||!lname||!email||!phone||!state||!pass||!conf) { showAl('auth-alert','Please complete all fields.','e'); return; }
  if (pass.length < 8) { showAl('auth-alert','Password must be at least 8 characters.','e'); return; }
  if (pass !== conf) { showAl('auth-alert','Passwords do not match. Please re-enter.','e'); return; }
  if (parseInt(captchaAns) !== window._hpsCaptchaAnswer) { showAl('auth-alert','Incorrect answer to the security check.','e'); return; }
  if (!btn) btn = document.querySelector('#form-register .btn-p');
  btn.textContent = 'Creating...'; btn.disabled = true;
  try {
    var user = await registerParent({ fname,lname,email,phone,state,password:pass });
    // Clear all register fields
    ['reg-fname','reg-lname','reg-email','reg-phone','reg-password','reg-confirm','reg-captcha'].forEach(function(id){
      var el = document.getElementById(id); if(el) el.value = '';
    });
    var sel = document.getElementById('reg-state'); if(sel) sel.value = '';
    initCaptcha();
    // Show welcome screen
    document.getElementById('form-register').classList.add('hidden');
    document.getElementById('reg-success').classList.remove('hidden');
  } catch(err) { showAl('auth-alert', err.message, 'e'); }
  finally { btn.textContent = 'Create Account'; btn.disabled = false; }
}
function toggleAdult() { /* no-op in admin context */ }
function openTutorApply() {
  document.getElementById('tutor-modal').classList.remove('hidden');
  document.getElementById('tutor-form').classList.remove('hidden');
  document.getElementById('tutor-success').classList.add('hidden');
  document.getElementById('tutor-alert').innerHTML = '';
}
function closeTutorApply() { document.getElementById('tutor-modal').classList.add('hidden'); }
function closeTutorOv(e) { if (e.target === e.currentTarget) closeTutorApply(); }
async function handleTutorApply(btn) {
  var ids = ['t-fname','t-lname','t-email','t-phone','t-gender','t-state','t-lga','t-degree','t-subjects','t-levels'];
  for (var i = 0; i < ids.length; i++) {
    if (!document.getElementById(ids[i]).value.trim()) { showAl('tutor-alert','Please fill all required fields.','e'); return; }
  }
  if (!btn) btn = document.querySelector('#tutor-form .btn-p');
  btn.textContent = 'Submitting...'; btn.disabled = true;
  try {
    await submitTutorApplication({
      fname: document.getElementById('t-fname').value.trim(),
      lname: document.getElementById('t-lname').value.trim(),
      email: document.getElementById('t-email').value.trim(),
      phone: document.getElementById('t-phone').value.trim(),
      gender: document.getElementById('t-gender').value,
      state: document.getElementById('t-state').value,
      lga: document.getElementById('t-lga').value.trim(),
      degree: document.getElementById('t-degree').value.trim(),
      institution: document.getElementById('t-institution') ? document.getElementById('t-institution').value.trim() : '',
      subjects: document.getElementById('t-subjects').value.trim(),
      levels: document.getElementById('t-levels').value.trim(),
      notes: document.getElementById('t-notes').value.trim(),
      linkedin: document.getElementById('t-linkedin').value.trim()
    });
    document.getElementById('tutor-form').classList.add('hidden');
    var successEl = document.getElementById('tutor-success');
    successEl.classList.remove('hidden');
    successEl.style.display = 'block';
    var mbox = document.querySelector('#tutor-modal .mbox');
    if (mbox) { mbox.scrollTop = 0; }
  } catch(err) { showAl('tutor-alert', err.message, 'e'); }
  finally { btn.textContent = 'Submit Application'; btn.disabled = false; }
}
