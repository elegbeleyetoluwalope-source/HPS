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
  btn.textContent = 'Processing...'; btn.disabled = true;
  try {
    var chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    var tmpPass = 'HPS@' + Array.from({length:8}, function(){return chars[Math.floor(Math.random()*chars.length)];}).join('');
    var hash = await sha256(tmpPass);
    var resetResult = await db('rpc/hps_reset_password_by_email','POST',{ p_email: email, p_new_password_hash: hash });
    await db('hps_notifications','POST',{
      user_id: resetResult.id, title: 'Password Reset',
      message: 'Your temporary password is: '+tmpPass+'. Log in and change it immediately from your profile page.'
    });
    document.getElementById('pwr-tmppass').textContent = tmpPass;
    document.getElementById('pwr-form').classList.add('hidden');
    document.getElementById('pwr-success').classList.remove('hidden');
    // Send email with temp password
    emailPasswordReset(email, tmpPass).catch(function(){});
  } catch(err) { showAl('pwr-alert', err.message, 'e'); }
  finally { btn.textContent = 'Reset My Password'; btn.disabled = false; }
}
