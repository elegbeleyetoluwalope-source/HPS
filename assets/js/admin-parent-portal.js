// ================================================================
// PARENT PORTAL
// ================================================================
async function getParentId() {
  var rows = await db('hps_parents','GET',null,'user_id=eq.'+currentUser.id+'&select=id');
  if (!rows || rows.length === 0) {
    // Auto-create parent profile if missing (e.g. legacy registration)
    var created = await db('hps_parents','POST',{ user_id: currentUser.id, state: '' });
    if (!created || created.length === 0) throw new Error('Could not create parent profile. Please contact support.');
    return created[0].id;
  }
  return rows[0].id;
}
async function getActiveEngagement(parentId) {
  var rows = await db('hps_engagements','GET',null,
    'parent_id=eq.'+parentId+'&status=eq.active&select=id,monthly_fee,tutor_id,parent_confirmed,hps_tutors(full_name,subjects,degree,state,lga,gender,class_levels)&limit=1');
  return (rows && rows.length > 0) ? rows[0] : null;
}

async function loadParentDashboard() {
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);

    // Stats
    var tutorCount = document.querySelector('.par-tutor-count');
    var sessCount  = document.querySelector('.par-sess-count');
    var payStatus  = document.querySelector('.par-pay-status');
    var openReps   = document.querySelector('.par-open-reports');

    if (eng) {
      if (tutorCount) tutorCount.textContent = '1';
      var sessions = await db('hps_sessions','GET',null,'engagement_id=eq.'+eng.id+'&status=eq.completed&select=id');
      if (sessCount) sessCount.textContent = sessions ? sessions.length : '0';
      // Payment status
      var latestPay = await db('hps_payments','GET',null,'parent_id=eq.'+pid+'&order=created_at.desc&select=admin_confirmed&limit=1');
      if (payStatus) {
        if (latestPay && latestPay.length > 0) {
          payStatus.innerHTML = latestPay[0].admin_confirmed
            ? '<span class="bdg bdg-g">Confirmed</span>'
            : '<span class="bdg bdg-y">Pending</span>';
        } else {
          payStatus.innerHTML = '<span class="bdg bdg-b">None</span>';
        }
      }
    } else {
      if (tutorCount) tutorCount.textContent = '0';
      if (sessCount) sessCount.textContent = '0';
      if (payStatus) payStatus.innerHTML = '<span class="bdg bdg-b">None</span>';
    }

    var openReports = await db('hps_reports','GET',null,'reported_by=eq.'+currentUser.id+'&status=eq.open&select=id');
    if (openReps) openReps.textContent = openReports ? openReports.length : '0';

    // Engagement card
    var body = document.getElementById('par-engagement-body');
    if (body) {
      if (eng) {
        var t = eng.hps_tutors || {};
        var init = t.full_name ? t.full_name.split(' ').map(function(w){return w[0];}).join('').substring(0,2).toUpperCase() : '??';
        var subj = (t.subjects||[]).join(', ') || '&mdash;';
        body.innerHTML =
          '<div class="fxb" style="margin-bottom:16px;">' +
            '<div class="flex">' +
              '<div style="width:44px;height:44px;border-radius:50%;background:var(--ypale);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;color:var(--ydark);">' + init + '</div>' +
              '<div><div style="font-size:15px;font-weight:700;">' + (t.full_name||'&mdash;') + '</div><div class="tmut">' + subj + '</div></div>' +
            '</div>' +
            '<span class="bdg bdg-g">Active</span>' +
          '</div>' +
          '<div class="dvdr"></div>' +
          '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:16px;font-size:13px;">' +
            '<div><div class="tmut">Qualification</div><div style="font-weight:600;margin-top:5px;">' + (t.degree||'&mdash;') + '</div></div>' +
            '<div><div class="tmut">Monthly Fee</div><div style="font-weight:600;margin-top:5px;">&#8358;' + parseFloat(eng.monthly_fee||0).toLocaleString() + '</div></div>' +
            '<div><div class="tmut">Location</div><div style="font-weight:600;margin-top:5px;">' + ((t.lga||'') + (t.state ? ', '+t.state : '') || '&mdash;') + '</div></div>' +
            '<div><div class="tmut">Gender</div><div style="font-weight:600;margin-top:5px;">' + (t.gender||'&mdash;') + '</div></div>' +
          '</div>';
      } else {
        body.innerHTML = '<div style="text-align:center;padding:24px;color:var(--g400);font-size:13px;">No active engagement yet. <span style="color:var(--ydark);font-weight:600;cursor:pointer;" onclick="showPP(\'parent\',\'request\',document.querySelector(\'#parent-portal .sitem:nth-child(2)\'))">Submit a tutor request &rarr;</span></div>';
      }
    }
  } catch(err) { console.warn('Parent dashboard:', err.message); }
}

async function loadMyTutor() {
  var el = document.getElementById('par-tutor-content'); if (!el) return;
  el.innerHTML = '<div style="text-align:center;padding:32px;color:var(--g400);font-size:13px;">Loading tutor details&hellip;</div>';
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng) {
      el.innerHTML = '<div class="al al-i">No tutor assigned yet. Please submit a tutor request and admin will match you with the best available tutor.</div>';
      return;
    }
    var t = eng.hps_tutors || {};
    var init = t.full_name ? t.full_name.split(' ').map(function(w){return w[0];}).join('').substring(0,2).toUpperCase() : '??';
    var subj = (t.subjects||[]).join(', ') || '&mdash;';
    // Premium payment gate: check if admin has confirmed a payment for this engagement
    var engPayConfirmed = true; // default true (allow for basic)
    try {
      var _epays = await db('hps_payments','GET',null,'engagement_id=eq.'+eng.id+'&admin_confirmed=eq.true&select=id&limit=1');
      // Only gate if premium or mixed: check for any confirmed payment
      // For basic: payment is confirmed at request stage by admin before matching
      engPayConfirmed = (_epays && _epays.length > 0);
    } catch(e2) { engPayConfirmed = true; } // fail open on error

    var confirmSection;
    if (!eng.parent_confirmed) {
      if (!engPayConfirmed) {
        confirmSection = '<div class="dvdr"></div>' +
          '<div class="al al-i" style="margin-bottom:14px;background:#FEF9C3;border:1.5px solid rgba(212,168,0,.6);padding:12px 16px;border-radius:10px;">' +
          '<strong>&#9203; Payment Pending Confirmation</strong><br>' +
          '<span style="font-size:12px;color:var(--g700);">Sessions will begin once your payment is confirmed by admin. Please submit payment via the Payments tab if you have not done so yet.</span>' +
          '</div>';
      } else {
        confirmSection = '<div class="dvdr"></div>' +
          '<div class="al al-i" style="margin-bottom:14px;">Please confirm your tutor to activate the engagement. Once confirmed, sessions can begin.</div>' +
          '<button class="btn btn-p btn-sm" onclick="confirmTutor(this)">&#10003; Confirm My Tutor</button>';
      }
    } else {
      confirmSection = '';
    }
    el.innerHTML =
      '<div class="card" style="max-width:540px;">' +
        '<div class="fxb" style="margin-bottom:20px;">' +
          '<div class="flex">' +
            '<div style="width:50px;height:50px;border-radius:50%;background:var(--ypale);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;color:var(--ydark);">' + init + '</div>' +
            '<div><div style="font-size:15px;font-weight:700;">' + (t.full_name||'&mdash;') + '</div><div class="tmut">Assigned to you</div></div>' +
          '</div>' +
          '<span class="bdg ' + (eng.parent_confirmed?'bdg-g':'bdg-y') + '">' + (eng.parent_confirmed?'Confirmed':'Pending Confirmation') + '</span>' +
        '</div>' +
        '<div class="dvdr"></div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:16px;font-size:13px;">' +
          '<div><div class="tmut">Subjects</div><div style="font-weight:600;margin-top:5px;">' + subj + '</div></div>' +
          '<div><div class="tmut">Class Levels</div><div style="font-weight:600;margin-top:5px;">' + ((t.class_levels||[]).join(', ')||'&mdash;') + '</div></div>' +
          '<div><div class="tmut">Qualification</div><div style="font-weight:600;margin-top:5px;">' + (t.degree||'&mdash;') + '</div></div>' +
          '<div><div class="tmut">Location</div><div style="font-weight:600;margin-top:5px;">' + ((t.lga||'')+(t.state?', '+t.state:'')||'&mdash;') + '</div></div>' +
          '<div><div class="tmut">Gender</div><div style="font-weight:600;margin-top:5px;">' + (t.gender||'&mdash;') + '</div></div>' +
          '<div><div class="tmut">Monthly Fee</div><div style="font-weight:600;margin-top:5px;">&#8358;' + parseFloat(eng.monthly_fee||0).toLocaleString() + '</div></div>' +
        '</div>' +
        '<div class="dvdr"></div>' +
        '<p style="font-size:13px;color:var(--g600);">Not satisfied? <span style="color:var(--ydark);font-weight:600;cursor:pointer;" onclick="showPP(\'parent\',\'report\',null)">Submit a confidential report to admin.</span></p>' +
        confirmSection +
      '</div>';
  } catch(err) { el.innerHTML = '<div class="al al-e">' + err.message + '</div>'; }
}

async function loadSchedule() {
  var tbody = document.getElementById('sched-tbody'); if (!tbody) return;
  try {
    var pid = await getParentId();
    var engs = await db('hps_engagements','GET',null,'parent_id=eq.'+pid+'&select=id');
    if (!engs || engs.length === 0) { tbody.innerHTML = emptyRow(4,'No sessions yet.'); return; }
    var ids = engs.map(function(e){return e.id;}).join(',');
    var rows = await db('hps_sessions','GET',null,'engagement_id=in.('+ids+')&order=session_date.desc&limit=20&select=session_date,session_time,status,hps_engagements(hps_tutors(subjects))');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(4,'No sessions scheduled.'); return; }
    tbody.innerHTML = rows.map(function(s) {
      var subj = s.hps_engagements && s.hps_engagements.hps_tutors ? (s.hps_engagements.hps_tutors.subjects||[]).join(', ') : '&mdash;';
      return '<tr><td>'+dt(s.session_date)+'</td><td>'+(s.session_time||'&mdash;')+'</td><td>'+subj+'</td><td>'+badge(s.status)+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(4, err.message); }
}

async function loadPaymentHistory() {
  var tbody = document.getElementById('pay-hist-tbody'); if (!tbody) return;
  try {
    var pid = await getParentId();
    var rows = await db('hps_payments','GET',null,'parent_id=eq.'+pid+'&order=created_at.desc&limit=20');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(4,'No payments recorded yet.'); return; }
    tbody.innerHTML = rows.map(function(p) {
      return '<tr><td>'+(p.month_covered||'&mdash;')+'</td><td>'+money(p.amount)+'</td><td>'+(p.parent_claimed?'Yes':'No')+'</td><td>'+badge(p.admin_confirmed?'confirmed':'pending')+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(4, err.message); }
}

async function loadRatings() {
  var tbody = document.getElementById('ratings-tbody'); if (!tbody) return;
  try {
    var rows = await db('hps_ratings','GET',null,'rated_by=eq.'+currentUser.id+'&order=created_at.desc&limit=10');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(4,'No ratings submitted yet.'); return; }
    tbody.innerHTML = rows.map(function(r) {
      return '<tr><td>'+r.subject+'</td><td style="color:var(--ymid);">'+stars(r.rating)+'</td><td>'+(r.comment||'&mdash;')+'</td><td>'+dt(r.created_at)+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(4, err.message); }
}

async function submitRequest(btn) {
  var subj = document.getElementById('req-subjects').value.trim();
  var lga  = document.getElementById('req-lga').value.trim();
  if (!subj || !lga) { showAl('req-alert','Please complete all required fields.','e'); return; }
  var btn = document.querySelector('#parent-page-request .btn-p');
  btn.textContent = 'Submitting...'; btn.disabled = true;
  try {
    var pid = await getParentId();
    var isAdult = document.getElementById('req-type').value === 'adult';
    await db('hps_tutor_requests','POST',{
      parent_id: pid,
      subjects: subj.split(',').map(function(s){return s.trim();}).filter(Boolean),
      preferred_gender: document.getElementById('req-gender').value || null,
      budget_range: document.getElementById('req-budget').value,
      state: document.getElementById('req-state').value,
      lga: lga,
      preferred_days: document.getElementById('req-days').value ? document.getElementById('req-days').value.split(',').map(function(s){return s.trim();}) : [],
      preferred_time: document.getElementById('req-time').value || null,
      is_adult_learning: isAdult,
      adult_learner_name: isAdult ? document.getElementById('req-adult-name').value.trim() : null,
      special_notes: document.getElementById('req-notes').value.trim() || null,
      status: 'pending'
    });
    showAl('req-alert','Request submitted. Our team will match you within 24&ndash;48 hours.','s');
    // notify admin
    var adminUser = await db('hps_users','GET',null,'role=eq.admin&select=id&limit=1');
    if (adminUser && adminUser.length > 0) {
      await db('hps_notifications','POST',{ user_id: adminUser[0].id, title:'New Tutor Request', message:'A new tutor request has been submitted and needs matching.' });
      // Auto-match removed: admin reviews payment first, then matches manually
    }
  } catch(err) { showAl('req-alert', err.message, 'e'); }
  finally { btn.textContent = 'Submit Request'; btn.disabled = false; }
}

async function submitPayment() {
  var amount = document.getElementById('pay-amount').value.trim();
  var ref    = document.getElementById('pay-ref').value.trim();
  var month  = document.getElementById('pay-month').value;
  if (!amount || !ref) { showAl('pay-alert','Please enter the amount and payment reference.','e'); return; }
  var btn = document.querySelector('#parent-page-payments .btn-p');
  btn.textContent = 'Saving...'; btn.disabled = true;
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng) throw new Error('No active engagement found. Please contact support.');
    await db('hps_payments','POST',{
      engagement_id: eng.id, parent_id: pid,
      amount: parseFloat(amount), month_covered: month,
      payment_date: new Date().toISOString().split('T')[0],
      proof_url: ref, parent_claimed: true, status: 'pending'
    });
    showAl('pay-alert','&#9989; Payment recorded! Admin will confirm within 24 hours.','s');
    // Clear payment form
    ['pay-amount','pay-ref'].forEach(function(id){ var el=document.getElementById(id); if(el) el.value=''; });
    loadPaymentHistory();
    var ra = document.getElementById('pay-alert');
    if(ra) ra.scrollIntoView({ behavior:'smooth', block:'center' });
    var adminUser = await db('hps_users','GET',null,'role=eq.admin&select=id&limit=1');
    if (adminUser && adminUser.length > 0) {
      await db('hps_notifications','POST',{ user_id: adminUser[0].id, title:'Payment Claimed', message:'A parent has recorded a payment. Please confirm.' });
    }
  } catch(err) { showAl('pay-alert', err.message, 'e'); }
  finally { btn.textContent = 'Mark Payment as Made'; btn.disabled = false; }
}

async function submitRating(btn) {
  var subject = document.getElementById('rate-subject').value;
  var score   = parseInt(document.getElementById('rate-score').value);
  var comment = document.getElementById('rate-comment').value.trim();
  var btn = document.querySelector('#parent-page-ratings .btn-p');
  btn.textContent = 'Saving...'; btn.disabled = true;
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng) throw new Error('No active engagement to rate.');
    await db('hps_ratings','POST',{ engagement_id: eng.id, subject, rating: score, comment: comment||null, rated_by: currentUser.id });
    showAl('rating-alert','&#9989; Rating submitted! Thank you for your feedback.','s');
    document.getElementById('rate-comment').value = '';
    loadRatings();
    var ra = document.getElementById('rating-alert');
    if(ra) ra.scrollIntoView({ behavior:'smooth', block:'center' });
  } catch(err) { showAl('rating-alert', err.message, 'e'); }
  finally { btn.textContent = 'Submit Rating'; btn.disabled = false; }
}

async function submitReport() {
  var text = document.getElementById('report-text').value.trim();
  if (!text) { showAl('report-alert','Please describe the issue before submitting.','e'); return; }
  var btn = document.querySelector('#parent-page-report .btn-red');
  btn.textContent = 'Submitting...'; btn.disabled = true;
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng) throw new Error('No active engagement found.');
    await db('hps_reports','POST',{ engagement_id: eng.id, reported_by: currentUser.id, tutor_id: eng.tutor_id, report_text: text, status: 'open' });
    showAl('report-alert','&#9989; Report submitted confidentially. Our team will respond within 24 hours.','s');
    document.getElementById('report-text').value = '';
    // Scroll to confirmation
    var ra = document.getElementById('report-alert');
    if(ra) ra.scrollIntoView({ behavior:'smooth', block:'center' });
    var adminUser = await db('hps_users','GET',null,'role=eq.admin&select=id,email&limit=1');
    if (adminUser && adminUser.length > 0) {
      await db('hps_notifications','POST',{ user_id: adminUser[0].id, title:'New Tutor Report', message:'A parent has filed a confidential report about a tutor.' });
      if (adminUser[0].email) {
        emailNewReport(adminUser[0].email, currentUser.full_name||'A parent', '(see portal for details)').catch(function(){});
      }
    }
  } catch(err) { showAl('report-alert', err.message, 'e'); }
  finally { btn.textContent = 'Submit Confidential Report'; btn.disabled = false; }
}
