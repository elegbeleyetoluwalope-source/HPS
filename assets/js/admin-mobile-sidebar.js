// ================================================================
// MOBILE SIDEBAR TOGGLE (Admin)
// ================================================================
function openAdmSidebar() {
  var sb = document.getElementById('adm-sidebar');
  var ov = document.getElementById('adm-sidebar-overlay');
  var closeBtn = document.querySelector('.adm-sidebar-close');
  if (sb) sb.classList.add('open');
  if (ov) ov.classList.add('open');
  document.body.style.overflow = 'hidden';
  if (closeBtn) closeBtn.style.display = '';
}
function closeAdmSidebar() {
  var sb = document.getElementById('adm-sidebar');
  var ov = document.getElementById('adm-sidebar-overlay');
  if (sb) sb.classList.remove('open');
  if (ov) ov.classList.remove('open');
  document.body.style.overflow = '';
}
// Auto-close sidebar on mobile nav click
document.addEventListener('click', function(e) {
  var item = e.target.closest('#adm-sidebar .sitem');
  if (item && window.innerWidth <= 900) closeAdmSidebar();
});
// Show/hide close button based on screen size
function updateAdmSidebarCloseBtn() {
  var btn = document.querySelector('.adm-sidebar-close');
  if (btn) btn.style.display = window.innerWidth <= 900 ? '' : 'none';
}
window.addEventListener('resize', function() {
  if (window.innerWidth > 900) closeAdmSidebar();
  updateAdmSidebarCloseBtn();
});

async function admLogin() {
  var email = document.getElementById('adm-email').value.trim();
  var pass  = document.getElementById('adm-password').value.trim();
  var btn   = document.getElementById('adm-btn');
  var al    = document.getElementById('adm-alert');
  al.innerHTML = '';
  if (!email || !pass) { al.innerHTML = '<div class="al al-e">Please enter your credentials.</div>'; return; }
  btn.textContent = 'Verifying...'; btn.disabled = true;
  try {
    var hash = await sha256(pass);
    var res = await fetch(SUPA_URL + '/rest/v1/rpc/hps_login', {
      method: 'POST',
      headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_email: email, p_password_hash: hash })
    });
    var rows = await res.json();
    if (!rows || rows.length === 0 || rows[0].role !== 'admin') throw new Error('Incorrect email or password.');
    currentUser = rows[0];
    currentSession = { token: SUPA_KEY, userId: rows[0].id, role: 'admin' };
    localStorage.setItem('hps_session', JSON.stringify(currentSession));
    localStorage.setItem('hps_user', JSON.stringify(currentUser));
    document.getElementById('adm-wrap').classList.add('gone');
    showPortal('admin');
  } catch(err) {
    al.innerHTML = '<div class="al al-e">' + err.message + '</div>';
    btn.textContent = 'Access Admin Portal'; btn.disabled = false;
  }
}
