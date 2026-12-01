// ──────────────────────────────────────────
// AUTH MODAL
// ──────────────────────────────────────────
function openAuth(tab) {
  document.getElementById('auth-modal').classList.remove('hidden');
  switchAuthTab(tab || 'login');
}

function closeAuth() {
  document.getElementById('auth-modal').classList.add('hidden');
}

function closeAuthOverlay(e) {
  if (e.target === document.getElementById('auth-modal')) closeAuth();
}

function switchAuthTab(tab) {
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  clearAuthAlert();
  if (tab === 'register') initCaptcha();
}

function showAuthAlert(msg, type) {
  var el = document.getElementById('auth-alert');
  if (!el) return;
  el.className = 'al al-' + (type||'e');
  el.textContent = msg;
}

function clearAuthAlert() {
  var el = document.getElementById('auth-alert');
  if (el) { el.className = ''; el.textContent = ''; }
}

// ──────────────────────────────────────────
// LOGIN
// ──────────────────────────────────────────
async function doLogin() {
  var email = (document.getElementById('login-email').value||'').trim().toLowerCase();
  var pass = document.getElementById('login-password').value || '';
  if (!email || !pass) { showAuthAlert('Please enter your email and password.','e'); return; }
  try {
    var hash = await sha256(pass);
    var rows = await db('rpc/hps_login','POST',{ p_email: email, p_password_hash: hash });
    if (!rows || !rows.length) { showAuthAlert('Incorrect email or password.','e'); return; }
    var user = rows[0];
    var _tok = user.session_token;
    delete user.session_token;
    if (user.role !== 'parent') { showAuthAlert('This portal is for parents only. Please use the correct portal.','e'); return; }
    // Verify or set country on hps_parents
    currentSession = { token: _tok, userId: user.id, role: user.role };
    var parents = await db('hps_parents','GET',null,'user_id=eq.'+user.id+'&select=id,country_code,state&limit=1');
    if (!parents || !parents.length) {
      // First-time KE login: create parent record tagged to Kenya
      await db('hps_parents','POST',{ user_id: user.id, state: '', country_code: 'ke', registration_path: 'ke' });
    } else if (parents[0].country_code && parents[0].country_code.toLowerCase() !== 'ke') {
      // This account belongs to a different country portal — send them there instead of
      // logging them in here or reassigning their account to Kenya.
      var homeCode = parents[0].country_code.toLowerCase();
      var homePortal = (homeCode === 'ug') ? 'ug' : 'ng';
      showAuthAlert('This account belongs to a different Home Prep School portal. Redirecting you there now…','s');
      var redirLink = await generateMagicLink(user.id, user.email, 'parent', user.full_name, homePortal);
      setTimeout(function(){ window.location.href = redirLink; }, 900);
      return;
    }
    await db('hps_users?id=eq.'+user.id,'PATCH',{ last_login: new Date().toISOString() }).catch(function(){});
    currentUser = user;
    currentSession = { token: _tok, userId: user.id, role: user.role };
    localStorage.setItem('hps_ke_session', JSON.stringify(currentSession));
    localStorage.setItem('hps_ke_user', JSON.stringify(currentUser));
    showDashboard();
  } catch(err) { showAuthAlert(err.message,'e'); }
}

// ──────────────────────────────────────────
// REGISTER
// ──────────────────────────────────────────
async function doRegister() {
  var fname   = (document.getElementById('reg-fname').value||'').trim();
  var lname   = (document.getElementById('reg-lname').value||'').trim();
  var email   = (document.getElementById('reg-email').value||'').trim().toLowerCase();
  var phone   = (document.getElementById('reg-phone').value||'').trim();
  var county  = document.getElementById('reg-county').value;
  var pass    = document.getElementById('reg-password').value || '';
  var conf    = document.getElementById('reg-confirm').value || '';
  var captcha = parseInt(document.getElementById('reg-captcha').value);
  if (!fname||!lname||!email||!phone||!pass||!conf) { showAuthAlert('Please complete all fields.','e'); return; }
  if (!county) { showAuthAlert('Please select your county.','e'); return; }
  if (pass.length < 8) { showAuthAlert('Password must be at least 8 characters.','e'); return; }
  if (pass !== conf) { showAuthAlert('Passwords do not match.','e'); return; }
  if (captcha !== _captchaAnswer) { showAuthAlert('Incorrect answer to the security check.','e'); return; }
  try {
    var existing = await db('hps_users','GET',null,'email=eq.'+encodeURIComponent(email)+'&select=id');
    if (existing && existing.length) { showAuthAlert('An account with this email already exists. Please sign in.','e'); return; }
    var hash = await sha256(pass);
    var users = await db('hps_users','POST',{
      full_name: fname+' '+lname, email: email, phone: phone,
      password_hash: hash, role: 'parent', is_active: true
    });
    if (!users || !users.length) throw new Error('Registration failed. Please try again.');
    var user = users[0];
    await db('hps_parents','POST',{
      user_id: user.id, state: county, country_code: 'ke', registration_path: 'ke'
    });
    currentUser = user;
    currentSession = { token: user.session_token, userId: user.id, role: 'parent' };
    delete user.session_token;
    localStorage.setItem('hps_ke_session', JSON.stringify(currentSession));
    localStorage.setItem('hps_ke_user', JSON.stringify(currentUser));
    // Notify admin of new Kenya registration
    db('hps_users','GET',null,'role=eq.admin&select=id&limit=1').then(function(admins) {
      if (admins && admins.length) {
        db('hps_notifications','POST',{
          user_id: admins[0].id,
          title: 'New Parent Registration 🇰🇪 Kenya',
          message: (fname+' '+lname) + ' (' + email + ') has registered via the Kenya portal.'
        }).catch(function(){});
      }
    }).catch(function(){});
    // Welcome notification to new parent
    db('hps_notifications','POST',{
      user_id: user.id,
      title: 'Welcome to Home Prep School 🇰🇪',
      message: 'Your Kenya parent account is ready! Submit a tutor request to get matched with a CBC/KCPE/KCSE qualified tutor.'
    }).catch(function(){});
    // Welcome email with magic link
    generateMagicLink(user.id, user.email, 'parent', user.full_name).then(function(magicLink) {
      return sendEmail(user.email, 'Welcome to Home Prep School Kenya!', emailTpl('Welcome, '+fname+'!','Your Home Prep School Kenya parent account has been created successfully.<br><br>Click the button below to go straight to your portal — <strong>this link works once only</strong>:<br><br>&bull; Submit a tutor request<br>&bull; Add your children&#39;s details<br>&bull; Track sessions and payments<br><br>Login email: <strong>'+email+'</strong>','Go to My Portal',magicLink));
    }).catch(function(){});
    // Show Registration Successful screen
    document.getElementById('form-register').classList.add('hidden');
    var rs = document.getElementById('reg-success');
    rs.classList.remove('hidden');
    rs.style.display = 'block';
  } catch(err) { showAuthAlert(err.message,'e'); }
}
