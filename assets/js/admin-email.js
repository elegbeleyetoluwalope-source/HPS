// ================================================================
// ================================================================
// EMAIL SYSTEM &mdash; EmailJS (free, no domain, no server needed)
// ----------------------------------------------------------------
// SETUP (one-time, 2 minutes):
//  1. Sign up free at emailjs.com
//  2. Add an Email Service (Gmail/Outlook etc) &rarr; copy Service ID
//  3. Create ONE Email Template with these variables:
//       {{to_name}}   {{to_email}}   {{subject}}   {{message_html}}
//     Copy the Template ID
//  4. Account &rarr; API Keys &rarr; copy Public Key
//  Fill the three constants below:
// ================================================================
// EmailJS removed — using Resend via HPS API

// ================================================================
// EMAIL — Resend via HPS API
// ================================================================
function emailTpl(heading, bodyHtml, btnText, btnUrl) {
  return '<div style="font-family:DM Sans,Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e0;">' +
    '<div style="background:#080808;padding:24px 32px;text-align:center;">' +
      '<span style="font-family:Georgia,serif;font-size:22px;font-weight:900;color:#F5C800;letter-spacing:-.5px;">Home Prep School</span>' +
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

async function generateMagicLink(userId, email, role, fullName) {
  try {
    var res = await fetch('https://jbajsqbzrlvsptmriusg.supabase.co/functions/v1/magic-link-generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPA_KEY,
        'Authorization': 'Bearer ' + SUPA_KEY,
        'x-hps-session': (typeof currentSession !== 'undefined' && currentSession && currentSession.token) ? currentSession.token : ''
      },
      body: JSON.stringify({ userId: String(userId), email: email, role: role, fullName: fullName })
    });
    var data = await res.json();
    return data.link || 'https://homeprepschool.com';
  } catch(e) {
    return 'https://homeprepschool.com';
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

async function emailNewClientAssigned(tutorEmail, tutorName, feeStr) {
  await sendEmail(tutorEmail, 'You Have Been Assigned a New Client',
    emailTpl('Great news, '+tutorName.split(' ')[0]+'!',
      'You have been assigned to a new client at <strong>'+feeStr+'/month</strong>.<br><br>' +
      'Please log in to your tutor portal to view the client details.',
      'View My Portal', 'https://homeprepschool.com'));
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
