// ──────────────────────────────────────────
// LOGOUT
// ──────────────────────────────────────────
// ================================================================
// EMAIL — Resend via HPS API
// ================================================================
function goToLoginAfterReg() {
  var s = document.getElementById('reg-success'); if (s) s.classList.add('hidden');
  var f = document.getElementById('form-register'); if (f) f.classList.remove('hidden');
  switchAuthTab('login');
}
function emailTpl(heading, bodyHtml, btnText, btnUrl) {
  return '<div style="font-family:DM Sans,Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e0;">' +
    '<div style="background:#080808;padding:20px 32px;text-align:center;">' +
      '<img src="data:image/png;base64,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" alt="Home Prep School" style="height:52px;width:auto;display:inline-block;object-fit:contain;" />' +
    '</div>' +
    '<div style="padding:36px 32px;">' +
      '<h2 style="font-family:Georgia,serif;font-size:22px;font-weight:800;color:#080808;margin:0 0 16px;">'+heading+'</h2>' +
      '<div style="font-size:15px;color:#5a5a5a;line-height:1.8;margin-bottom:28px;">'+bodyHtml+'</div>' +
      (btnText && btnUrl ? '<a href="'+btnUrl+'" style="display:inline-block;background:#F5C800;color:#080808;font-weight:700;font-size:14px;padding:13px 28px;border-radius:8px;text-decoration:none;letter-spacing:.2px;">'+btnText+' \u2192</a>' : '') +
    '</div>' +
    '<div style="background:#f9f9f7;border-top:1px solid #e4e4e0;padding:20px 32px;text-align:center;font-size:12px;color:#999;">' +
      'Home Prep School &middot; Africa &amp; International Home Tutoring Network<br>' +
      '<a href="https://homeprepschool.com" style="color:#B89500;text-decoration:none;">homeprepschool.com</a>' +
    '</div>' +
  '</div>';
}

async function sendEmail(toEmail, subject, htmlBody) {
  if (!toEmail) return;
  try {
    var res = await fetch('https://jbajsqbzrlvsptmriusg.supabase.co/functions/v1/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPA_KEY,
        'Authorization': 'Bearer ' + SUPA_KEY,
        'x-hps-session': (typeof currentSession !== 'undefined' && currentSession && currentSession.token) ? currentSession.token : ''
      },
      body: JSON.stringify({ to: toEmail, subject: subject, html: htmlBody })
    });
    var data = await res.json();
    console.log('Email sent to', toEmail, data);
  } catch(e) {
    console.warn('Email send failed:', e && (e.message || JSON.stringify(e)));
  }
}

async function generateMagicLink(userId, email, role, fullName, portal) {
  try {
    var res = await fetch('https://jbajsqbzrlvsptmriusg.supabase.co/functions/v1/magic-link-generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPA_KEY,
        'Authorization': 'Bearer ' + SUPA_KEY,
        'x-hps-session': (typeof currentSession !== 'undefined' && currentSession && currentSession.token) ? currentSession.token : ''
      },
      body: JSON.stringify({ userId: String(userId), email: email, role: role, fullName: fullName, portal: portal || 'ke' })
    });
    var data = await res.json();
    return data.link || 'https://homeprepschool.com/ke/';
  } catch(e) {
    return 'https://homeprepschool.com/ke/';
  }
}

async function emailTutorApproved(tutorEmail, tutorName, magicLink) {
  await sendEmail(tutorEmail, 'Your HPS Tutor Application is Approved! \uD83C\uDF89',
    emailTpl('Congratulations, '+tutorName.split(' ')[0]+'!',
      'Your application to teach on <strong>Home Prep School</strong> has been approved.<br><br>' +
      '<strong>Your login details:</strong><br>Email: <code>'+tutorEmail+'</code><br>' +
      'Default Password: <code>HPS@Tutor2026</code><br><br>' +
      'Click below to log in directly — <strong>this link works once only</strong>. After that, use your email and password.',
      'Log In to Your Portal', magicLink || 'https://homeprepschool.com'));
}

async function emailTutorAssigned(parentEmail, parentName, tutorName) {
  await sendEmail(parentEmail, 'Your Tutor Has Been Assigned — ' + tutorName,
    emailTpl('Great news, '+parentName.split(' ')[0]+'!',
      'We have assigned <strong>'+tutorName+'</strong> to your tutoring request.<br><br>' +
      'Please log in to your parent portal to view the tutor profile and confirm the engagement.',
      'View My Tutor', 'https://homeprepschool.com'));
}

async function emailPaymentConfirmed(parentEmail, parentName, amount, month) {
  await sendEmail(parentEmail, 'Payment Confirmed — ' + month,
    emailTpl('Payment Confirmed!',
      'Hi '+parentName.split(' ')[0]+', your payment of <strong>'+parseFloat(amount||0).toLocaleString()+'</strong> for <strong>'+month+'</strong> has been confirmed.<br><br>Thank you. Your tutor has been notified.',
      'View My Portal', 'https://homeprepschool.com'));
}

async function emailPasswordReset(userEmail, tmpPass) {
  await sendEmail(userEmail, 'Your HPS Temporary Password',
    emailTpl('Password Reset',
      'A temporary password has been generated for your Home Prep School account.<br><br>' +
      '<strong>Temporary Password:</strong> <span style="background:#FFF5C0;padding:3px 10px 8px;border-radius:4px;font-family:monospace;font-size:13px;">'+tmpPass+'</span><br><br>' +
      'Log in and go to your Profile page to set a permanent password.',
      'Log In Now', 'https://homeprepschool.com'));
}

async function emailNewReport(adminEmail, parentName, details) {
  await sendEmail(adminEmail, 'New Confidential Tutor Report Filed',
    emailTpl('New Report from ' + parentName,
      'A confidential report has been filed by <strong>'+parentName+'</strong>.<br><br>Please log in to the admin portal to review and take action.',
      'View Report', 'https://homeprepschool.com'));
}
