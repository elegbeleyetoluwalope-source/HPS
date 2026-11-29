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
// Derive plan tier from a request row's special_notes / learner_details
function deriveEngagementTier(req) {
  if (!req) return { tier: 'basic', label: 'Basic', sla: 48 };
  var notes = (req.special_notes || '').toUpperCase();
  var tier = 'basic';
  if (notes.indexOf('[PLAN: PREMIUM') !== -1) tier = 'premium';
  else if (notes.indexOf('[PLAN: MIXED') !== -1) tier = 'mixed';
  else if (notes.indexOf('[PLAN: BASIC') !== -1) tier = 'basic';
  else {
    // Fallback: parse learner_details JSON
    try {
      var ld = typeof req.learner_details === 'string' ? JSON.parse(req.learner_details) : req.learner_details;
      if (Array.isArray(ld) && ld.length) {
        var hasP = ld.some(function(x){ return x && x.tier === 'premium'; });
        var hasB = ld.some(function(x){ return x && x.tier === 'basic'; });
        tier = (hasP && hasB) ? 'mixed' : (hasP ? 'premium' : 'basic');
      }
    } catch(e) {}
  }
  return {
    tier:  tier,
    label: tier === 'premium' ? 'Premium ⭐' : (tier === 'mixed' ? 'Mixed' : 'Basic'),
    sla:   tier === 'basic' ? 48 : 24
  };
}

function tierBadgeHTML(tier, size) {
  size = size || 'md';
  var fs = size === 'sm' ? '9px' : '10px';
  var py = size === 'sm' ? '2px' : '3px';
  var px = size === 'sm' ? '7px' : '9px';
  if (tier === 'premium') {
    return '<span style="display:inline-block;background:#100e08;color:#FFD700;font-size:'+fs+';font-weight:800;padding:'+py+' '+px+';border-radius:10px;letter-spacing:.4px;vertical-align:middle;">PREMIUM ⭐</span>';
  }
  if (tier === 'mixed') {
    return '<span style="display:inline-block;background:linear-gradient(90deg,var(--g100) 0%,#100e08 100%);color:var(--white);font-size:'+fs+';font-weight:800;padding:'+py+' '+px+';border-radius:10px;letter-spacing:.4px;vertical-align:middle;">MIXED</span>';
  }
  return '<span style="display:inline-block;background:var(--g100);color:var(--g800);font-size:'+fs+';font-weight:800;padding:'+py+' '+px+';border-radius:10px;letter-spacing:.4px;vertical-align:middle;">BASIC</span>';
}

async function getActiveEngagement(parentId) {
  var rows = await db('hps_engagements','GET',null,
    'parent_id=eq.'+parentId+'&status=eq.active&select=id,monthly_fee,tutor_id,parent_id,parent_confirmed,request_id,hps_tutors(full_name,subjects,degree,state,lga,gender,class_levels,profile_photo_url),hps_tutor_requests(special_notes,learner_details)&limit=1');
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

    // Session confirmation register (load async, non-blocking)
    loadParentSessionsConfirm().catch(function(){});

    // Engagement card
    var body = document.getElementById('par-engagement-body');
    if (body) {
      if (eng) {
        var t = eng.hps_tutors || {};
        var subj = (t.subjects||[]).join(', ') || '—';
        var avatarHtml = photoImg(t.profile_photo_url, 56, 'flex-shrink:0;', t.full_name);
        var ti = deriveEngagementTier(eng.hps_tutor_requests);
        body.innerHTML =
          // Jaclyn-style card: photo top + details
          '<div style="display:flex;align-items:flex-start;gap:16px;">' +
            '<div style="display:flex;flex-direction:column;align-items:center;gap:6px;">' +
              avatarHtml +
              '<span class="bdg bdg-g" style="font-size:10px;white-space:nowrap;">&#9679; Active</span>' +
            '</div>' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="font-size:15px;font-weight:800;margin-bottom:2px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' + (t.full_name||'—') + tierBadgeHTML(ti.tier,'sm') + '</div>' +
              '<div class="tmut" style="font-size:12px;margin-bottom:8px;">' + subj + '</div>' +
              '<div style="display:flex;gap:14px;font-size:12px;color:var(--g600);flex-wrap:wrap;">' +
                '<span>&#127891; ' + (t.degree||'—') + '</span>' +
                '<span>&#128205; ' + ((t.lga||'') + (t.state ? ', '+t.state : '') || '—') + '</span>' +
                (t.gender ? '<span style="text-transform:capitalize;">&#9679; ' + t.gender + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div style="text-align:right;flex-shrink:0;">' +
              '<div style="font-size:18px;font-weight:900;color:var(--ydark);">&#8358;'+parseFloat(eng.monthly_fee||0).toLocaleString()+'</div>' +
              '<div style="font-size:10px;color:var(--g400);margin-top:2px;">per month · '+ti.label+'</div>' +
            '</div>' +
          '</div>' +
          (eng.parent_confirmed ? '' : '<div style="font-size:11px;color:var(--g400);margin-top:10px;padding-top:10px;border-top:1px solid var(--g100);">Has the skills you need</div>');
      } else {
        body.innerHTML = '<div style="text-align:center;padding:24px;color:var(--g400);font-size:13px;">No active engagement yet. <span style="color:var(--ydark);font-weight:600;cursor:pointer;" onclick="showPP(\'parent\',\'request\',document.querySelector(\'#parent-portal .sitem:nth-child(2)\'))">Submit a tutor request →</span></div>';
      }
    }
  } catch(err) { console.warn('Parent dashboard:', err.message); }
}

async function loadMyTutor() {
  var el = document.getElementById('par-tutor-content'); if (!el) return;
  el.innerHTML = '<div style="text-align:center;padding:32px;color:var(--g400);font-size:13px;">Loading tutor details…</div>';
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng) {
      el.innerHTML = '<div class="al al-i">No tutor assigned yet. Please submit a tutor request and admin will match you with the best available tutor.</div>';
      return;
    }
    var t = eng.hps_tutors || {};
    var subj = (t.subjects||[]).join(', ') || '—';
    // Premium payment gate: sessions require confirmed payment
    var _epay2 = null;
    try { _epay2 = await db('hps_payments','GET',null,'engagement_id=eq.'+eng.id+'&admin_confirmed=eq.true&select=id&limit=1'); } catch(e2) {}
    var _payOk = (_epay2 && _epay2.length > 0);

    var confirmSection;
    if (!eng.parent_confirmed) {
      if (!_payOk) {
        confirmSection = '<div class="dvdr"></div>' +
          '<div style="background:#FEF9C3;border:1.5px solid rgba(212,168,0,.6);border-radius:10px;padding:12px 16px;margin-bottom:14px;">' +
          '<div style="font-size:13px;font-weight:700;color:var(--black);margin-bottom:4px;">⏳ Payment Pending Confirmation</div>' +
          '<div style="font-size:12px;color:var(--g700);line-height:1.7;">Sessions will begin once your payment is confirmed by admin. Please use the <strong>Payments</strong> tab to submit payment if you have not done so yet.</div>' +
          '</div>';
      } else {
        confirmSection = '<div class="dvdr"></div>' +
          '<div class="al al-i" style="margin-bottom:14px;">Please confirm your tutor to activate the engagement. Once confirmed, sessions can begin.</div>' +
          '<button class="btn btn-p btn-sm" onclick="confirmTutor(this)">&#10003; Confirm My Tutor</button>';
      }
    } else {
      confirmSection = '';
    }
    var photoHtml = photoImg(t.profile_photo_url, 100, 'flex-shrink:0;', t.full_name);
    var ti2 = deriveEngagementTier(eng.hps_tutor_requests);
    el.innerHTML =
      '<div class="card" style="max-width:560px;">' +
        // Jaclyn-style card header: photo + name + status chip
        '<div style="display:flex;align-items:flex-start;gap:18px;margin-bottom:20px;">' +
          '<div>' +
            photoHtml +
          '</div>' +
          '<div style="flex:1;min-width:0;">' +
            '<div style="font-size:19px;font-weight:900;letter-spacing:-.02em;margin-bottom:4px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' + (t.full_name||'—') + tierBadgeHTML(ti2.tier) + '</div>' +
            '<div style="display:flex;align-items:center;gap:6px;margin-bottom:10px;">' +
              '<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:#15803D;">' +
                '<span style="width:7px;height:7px;border-radius:50%;background:#22C55E;display:inline-block;"></span>' +
                'Available' +
              '</span>' +
            '</div>' +
            '<div style="display:flex;gap:12px;font-size:12px;color:var(--g600);flex-wrap:wrap;margin-bottom:8px;">' +
              '<span style="display:flex;align-items:center;gap:4px;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' + (t.degree||'Degree') + '</span>' +
              '<span style="display:flex;align-items:center;gap:4px;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>' + ((t.lga||'')+(t.state?', '+t.state:'')||'Location') + '</span>' +
            '</div>' +
            '<div style="margin-top:4px;">' +
              (eng.parent_confirmed
                ? '<span class="bdg bdg-g">&#10003; Confirmed</span>'
                : '<span class="bdg bdg-y">Pending Confirmation</span>') +
            '</div>' +
          '</div>' +
          '<div style="text-align:right;flex-shrink:0;">' +
            '<div style="font-size:20px;font-weight:900;color:var(--ydark);">&#8358;'+parseFloat(eng.monthly_fee||0).toLocaleString()+'</div>' +
            '<div style="font-size:10px;color:var(--g400);">/ month · '+ti2.label+'</div>' +
          '</div>' +
        '</div>' +
        // Show skills tag only before parent confirms
        (!eng.parent_confirmed ? '<div style="background:var(--ypale);border:1px solid rgba(212,168,0,.3);border-radius:8px;padding:8px 14px;margin-bottom:20px;font-size:12px;font-weight:700;color:var(--ydark);">&#10003; Has the skills you need</div>' : '') +
        '<div class="dvdr"></div>' +
        // Details grid
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:16px;font-size:13px;">' +
          '<div><div class="tmut">Subjects</div><div style="font-weight:600;margin-top:5px;">' + subj + '</div></div>' +
          '<div><div class="tmut">Class Levels</div><div style="font-weight:600;margin-top:5px;">' + ((t.class_levels||[]).join(', ')||'—') + '</div></div>' +
          '<div><div class="tmut">Qualification</div><div style="font-weight:600;margin-top:5px;">' + (t.degree||'—') + '</div></div>' +
          '<div><div class="tmut">Gender</div><div style="font-weight:600;margin-top:5px;text-transform:capitalize;">' + (t.gender||'—') + '</div></div>' +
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
      var subj = s.hps_engagements && s.hps_engagements.hps_tutors ? (s.hps_engagements.hps_tutors.subjects||[]).join(', ') : '—';
      return '<tr><td>'+dt(s.session_date)+'</td><td>'+(s.session_time||'—')+'</td><td>'+subj+'</td><td>'+badge(s.status)+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(4, err.message); }
}

function payShowTab(tab) {
  var bodyMake = document.getElementById('pay-tab-body-make');
  var bodyHist = document.getElementById('pay-tab-body-hist');
  var btnMake  = document.getElementById('pay-tab-btn-make');
  var btnHist  = document.getElementById('pay-tab-btn-hist');
  if (!bodyMake || !bodyHist) return;
  var isMake = (tab === 'make');
  bodyMake.style.display = isMake ? '' : 'none';
  bodyHist.style.display = isMake ? 'none' : '';
  if (btnMake) { btnMake.className = isMake ? 'btn btn-p btn-sm' : 'btn btn-o btn-sm'; }
  if (btnHist) { btnHist.className = isMake ? 'btn btn-o btn-sm' : 'btn btn-p btn-sm'; }
  if (!isMake) loadPaymentHistory();
}

async function loadPaymentHistory() {
  var tbody = document.getElementById('pay-hist-tbody'); if (!tbody) return;
  try {
    var pid = await getParentId();
    // Select only columns that are guaranteed to exist on hps_payments.
    // Optional columns (payment_method, tutor_payout_amount, proof_url) are
    // fetched in a second best-effort call so a missing column never breaks the table.
    var rows = await db('hps_payments','GET',null,
      'parent_id=eq.'+pid+'&order=created_at.desc&limit=20' +
      '&select=id,amount,month_covered,admin_confirmed,receipt_url,created_at');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(6,'No payments recorded yet.'); return; }

    // Best-effort: try to fetch extra columns. Silently ignore if they don't exist yet.
    var extraMap = {};
    try {
      var extras = await db('hps_payments','GET',null,
        'parent_id=eq.'+pid+'&order=created_at.desc&limit=20' +
        '&select=id,payment_method,proof_url,tutor_payout_amount');
      if (extras && extras.length) {
        extras.forEach(function(e){ extraMap[e.id] = e; });
      }
    } catch(e2) { /* columns not yet added — degrade gracefully */ }

    tbody.innerHTML = rows.map(function(p) {
      var ex = extraMap[p.id] || {};
      var method = (ex.payment_method === 'paystack')
        ? '<span class="bdg bdg-g" style="font-size:10px;">Paystack</span>'
        : '<span class="bdg bdg-b" style="font-size:10px;">Transfer</span>';
      var refHtml = p.receipt_url
        ? '<a href="'+p.receipt_url+'" target="_blank" style="color:var(--ydark);font-size:12px;font-weight:600;">View Receipt</a>'
        : (ex.proof_url ? '<span style="font-size:12px;color:var(--g600);">Ref: '+ex.proof_url+'</span>' : '<span style="color:var(--g400);font-size:12px;">—</span>');
      var tutorAmt = (ex.tutor_payout_amount != null)
        ? '<span style="color:var(--green);font-weight:700;">'+money(ex.tutor_payout_amount)+'</span>'
        : '<span style="color:var(--g400);font-size:12px;">Pending</span>';
      return '<tr>' +
        '<td>'+(p.month_covered||'—')+'</td>' +
        '<td>'+money(p.amount)+'</td>' +
        '<td>'+method+'</td>' +
        '<td>'+refHtml+'</td>' +
        '<td>'+badge(p.admin_confirmed?'confirmed':'pending')+'</td>' +
        '<td>'+tutorAmt+'</td>' +
      '</tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(6, '⚠ ' + err.message); }
}

async function loadRatings() {
  var tbody = document.getElementById('ratings-tbody'); if (!tbody) return;
  try {
    var rows = await db('hps_ratings','GET',null,'rated_by=eq.'+currentUser.id+'&order=created_at.desc&limit=10');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(4,'No ratings submitted yet.'); return; }
    tbody.innerHTML = rows.map(function(r) {
      return '<tr><td>'+r.subject+'</td><td style="color:var(--ymid);">'+stars(r.rating)+'</td><td>'+(r.comment||'—')+'</td><td>'+dt(r.created_at)+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(4, err.message); }
}

function previewPayReceipt(input) {
  var file = input.files[0]; if (!file) return;
  var label = document.getElementById('pay-receipt-label');
  if (label) label.textContent = '✓ ' + file.name;
  var drop = document.getElementById('pay-receipt-drop');
  if (drop) drop.style.borderColor = 'var(--ymid)';
  if (file.type.startsWith('image/')) {
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = document.getElementById('pay-receipt-img');
      var prev = document.getElementById('pay-receipt-preview');
      if (img) { img.src = e.target.result; }
      if (prev) prev.style.display = 'block';
    };
    reader.readAsDataURL(file);
  }
}

function previewTutorId(input) {
  var file = input.files[0]; if (!file) return;
  var label = document.getElementById('t-id-label');
  if (label) label.textContent = '✓ ' + file.name;
  var drop = document.getElementById('t-id-drop');
  if (drop) drop.style.borderColor = 'var(--ymid)';
  if (file.type.startsWith('image/')) {
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = document.getElementById('t-id-img');
      var prev = document.getElementById('t-id-preview');
      if (img) { img.src = e.target.result; }
      if (prev) prev.style.display = 'block';
    };
    reader.readAsDataURL(file);
  }
}

async function uploadFileToStorage(file, bucket) {
  // Shrink images before upload (safe no-op for non-image files like PDFs --
  // compressImageFile only touches file.type starting with 'image/').
  // ID docs get gentler settings (larger/higher quality) so details stay legible.
  if (bucket === 'tutor-id-docs') {
    file = await compressImageFile(file, 1200, 0.82);
  } else if (bucket === 'payment-receipts') {
    file = await compressImageFile(file, 1000, 0.8);
  } else {
    file = await compressImageFile(file, 1200, 0.8);
  }
  // Hard size cap so a single upload can never eat the storage allowance.
  // Images are already shrunk above; this mostly catches big PDFs/scans.
  var maxBytes = 2.5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('That file is too large (' + (file.size / 1048576).toFixed(1) + ' MB). Please upload a file under 2.5 MB, or take a smaller photo.');
  }
  var ext = (file.name.split('.').pop() || 'bin').toLowerCase();
  var filename = bucket + '-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + ext;
  var url = SUPA_URL + '/storage/v1/object/' + bucket + '/' + filename;
  var res = await fetch(url, {
    method: 'POST',
    headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'true', 'Cache-Control': 'public, max-age=31536000, immutable' },
    body: file
  });
  if (!res.ok) { var err = await res.text(); throw new Error('Upload failed (' + res.status + '): ' + err); }
  return SUPA_URL + '/storage/v1/object/public/' + bucket + '/' + filename;
}

async function submitPayment() {
  var amount = document.getElementById('pay-amount').value.trim();
  var ref    = document.getElementById('pay-ref').value.trim();
  var month  = document.getElementById('pay-month').value;
  if (!amount || !ref) { showAl('pay-alert','Please enter the amount and payment reference.','e'); return; }
  var btn = document.querySelector('#parent-page-payments .btn-p');
  btn.textContent = 'Saving…'; btn.disabled = true;
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng) throw new Error('No active engagement found. Please contact support.');

    // Upload receipt if provided
    var receiptUrl = null;
    var receiptInput = document.getElementById('pay-receipt-input');
    if (receiptInput && receiptInput.files && receiptInput.files[0]) {
      btn.textContent = 'Uploading receipt…';
      receiptUrl = await uploadFileToStorage(receiptInput.files[0], 'payment-receipts');
    }

    btn.textContent = 'Saving…';
    await db('hps_payments','POST',{
      engagement_id: eng.id, parent_id: pid,
      amount: parseFloat(amount), month_covered: month,
      payment_date: new Date().toISOString().split('T')[0],
      proof_url: ref, receipt_url: receiptUrl,
      parent_claimed: true, status: 'pending'
    });
    showAl('pay-alert','✅ Payment recorded! Admin will confirm within 24 hours.','s');
    ['pay-amount','pay-ref'].forEach(function(id){ var el=document.getElementById(id); if(el) el.value=''; });
    if (receiptInput) receiptInput.value = '';
    var lbl = document.getElementById('pay-receipt-label'); if (lbl) lbl.textContent = '📎 Click to attach receipt (image or PDF)';
    var prev = document.getElementById('pay-receipt-preview'); if (prev) prev.style.display = 'none';
    var drop = document.getElementById('pay-receipt-drop'); if (drop) drop.style.borderColor = '';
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

// Populate the "Student & Tutor" dropdown with the parent's actual active
// engagements (real child name + class, real tutor), and derive the subject
// list per engagement from what the child needs and the tutor actually
// teaches — replacing the old hardcoded "Chioma — SS2" / Math-Physics-Chemistry.
async function loadRatingEngagements() {
  var sel = document.getElementById('rate-engagement'); if (!sel) return;
  sel.innerHTML = '<option value="">Loading…</option>';
  try {
    var pid = await getParentId();
    var engs = await db('hps_engagements','GET',null,
      'parent_id=eq.'+pid+'&status=eq.active&select=id,tutor_id,request_id,'+
      'hps_tutors(full_name,subjects),'+
      'hps_tutor_requests(child_id,child_name,class_level,subjects,hps_children(full_name,class_level,subjects))');

    if (!engs || engs.length === 0) {
      sel.innerHTML = '<option value="">No active tutor engagement found</option>';
      document.getElementById('rate-subject').innerHTML = '<option value="">—</option>';
      var btn = document.querySelector('#parent-page-ratings .btn-p');
      if (btn) btn.disabled = true;
      return;
    }

    sel.innerHTML = engs.map(function(e) {
      var req = e.hps_tutor_requests || {};
      var child = req.hps_children || null;
      var studentName = (child && child.full_name) || req.child_name || 'Student';
      var classLevel  = (child && child.class_level) || req.class_level || '';
      var tutorName   = e.hps_tutors ? e.hps_tutors.full_name : 'Unknown Tutor';

      // Subjects the child actually needs, intersected with what this tutor teaches.
      var childSubjects = (child && child.subjects) || req.subjects || [];
      var tutorSubjects = (e.hps_tutors && e.hps_tutors.subjects) || [];
      var subjects = childSubjects.filter(function(s){ return tutorSubjects.indexOf(s) !== -1; });
      if (!subjects.length) subjects = tutorSubjects.length ? tutorSubjects : childSubjects;

      var label = studentName + (classLevel ? ' — ' + classLevel : '') + ' (Tutor: ' + tutorName + ')';
      return '<option value="'+e.id+'" data-subjects="'+encodeURIComponent(JSON.stringify(subjects))+'">'+label+'</option>';
    }).join('');

    onRatingEngagementChange();
  } catch(err) {
    sel.innerHTML = '<option value="">Error loading students</option>';
  }
}

function onRatingEngagementChange() {
  var sel = document.getElementById('rate-engagement');
  var subjSel = document.getElementById('rate-subject');
  if (!sel || !subjSel) return;
  var opt = sel.options[sel.selectedIndex];
  var subjects = [];
  try { subjects = opt ? JSON.parse(decodeURIComponent(opt.getAttribute('data-subjects') || '[]')) : []; } catch(e) {}
  subjSel.innerHTML = subjects.length
    ? subjects.map(function(s){ return '<option>'+s+'</option>'; }).join('')
    : '<option value="">—</option>';
}

async function submitRating(btn) {
  var engSel  = document.getElementById('rate-engagement');
  var engId   = engSel ? engSel.value : '';
  var subject = document.getElementById('rate-subject').value;
  var score   = parseInt(document.getElementById('rate-score').value);
  var comment = document.getElementById('rate-comment').value.trim();
  var btn = document.querySelector('#parent-page-ratings .btn-p');
  if (!engId) { showAl('rating-alert','No active tutor engagement to rate.','e'); return; }
  if (!subject) { showAl('rating-alert','Please select a subject.','e'); return; }
  btn.textContent = 'Saving…'; btn.disabled = true;
  try {
    await db('hps_ratings','POST',{ engagement_id: engId, subject, rating: score, comment: comment||null, rated_by: currentUser.id });
    showAl('rating-alert','✅ Rating submitted! Thank you for your feedback.','s');
    document.getElementById('rate-comment').value = '';
    loadRatings();
    var ra = document.getElementById('rating-alert');
    if(ra) ra.scrollIntoView({ behavior:'smooth', block:'center' });
  } catch(err) { showAl('rating-alert', err.message, 'e'); }
  finally { btn.textContent = 'Submit Rating'; btn.disabled = false; }
}

async function loadReportTutorSelect() {
  var sel = document.getElementById('report-tutor-select'); if (!sel) return;
  try {
    var pid = await getParentId();
    var engs = await db('hps_engagements','GET',null,
      'parent_id=eq.'+pid+'&status=eq.active&select=id,tutor_id,hps_tutors(id,full_name)');
    if (!engs || engs.length === 0) {
      sel.innerHTML = '<option value="">No assigned tutor found</option>'; return;
    }
    sel.innerHTML = engs.map(function(e){
      var tname = e.hps_tutors ? e.hps_tutors.full_name : 'Unknown Tutor';
      var tid = e.hps_tutors ? e.hps_tutors.id : e.tutor_id;
      return '<option value="'+tid+'" data-engid="'+e.id+'">'+tname+'</option>';
    }).join('');
  } catch(err) {
    sel.innerHTML = '<option value="">Error loading tutor</option>';
  }
}

async function submitReport() {
  var text = document.getElementById('report-text').value.trim();
  var sel  = document.getElementById('report-tutor-select');
  if (!text) { showAl('report-alert','Please describe the issue before submitting.','e'); return; }
  if (!sel || !sel.value) { showAl('report-alert','No assigned tutor found. Please contact support.','e'); return; }
  var selectedOpt = sel.options[sel.selectedIndex];
  var tutorId = sel.value;
  var engId   = selectedOpt ? selectedOpt.getAttribute('data-engid') : null;
  var btn = document.querySelector('#parent-page-report .btn-red');
  btn.textContent = 'Submitting…'; btn.disabled = true;
  try {
    var pid = await getParentId();
    if (!engId) {
      var eng = await getActiveEngagement(pid);
      if (!eng) throw new Error('No active engagement found.');
      engId = eng.id;
    }
    await db('hps_reports','POST',{ engagement_id: engId, reported_by: currentUser.id, tutor_id: tutorId, report_text: text, status: 'open' });
    showAl('report-alert','✅ Report submitted confidentially. Our team will respond within 24 hours.','s');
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

// ================================================================
// PARENT PROFILE & PHOTO UPLOAD
// ================================================================
var _parPhotoFile = null;

function previewParentPhoto(input) {
  var file = input.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { alert('Photo must be under 5MB.'); input.value=''; return; }
  _parPhotoFile = file;
  var reader = new FileReader();
  reader.onload = function(e) {
    var wrap = document.getElementById('par-photo-display');
    if (wrap) { wrap.innerHTML = '<img src="'+e.target.result+'" style="width:80px;height:80px;border-radius:50%;object-fit:cover;" />'; }
    var btn = document.getElementById('par-photo-upload-btn');
    if (btn) btn.style.display = '';
  };
  reader.readAsDataURL(file);
}

async function uploadParentPhoto() {
  if (!_parPhotoFile) return;
  var btn = document.getElementById('par-photo-upload-btn');
  btn.textContent = 'Uploading…'; btn.disabled = true;
  try {
    var fileToUpload = await compressImageFile(_parPhotoFile, 500, 0.75);
    var ext = fileToUpload.name.split('.').pop() || 'jpg';
    var filename = 'parent-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + ext;
    var uploadUrl = SUPA_URL + '/storage/v1/object/parent-photos/' + filename;
    var res = await fetch(uploadUrl, {
      method: 'POST',
      headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY, 'Content-Type': fileToUpload.type || 'image/jpeg', 'x-upsert': 'true', 'Cache-Control': 'public, max-age=31536000, immutable' },
      body: fileToUpload
    });
    if (!res.ok) throw new Error('Upload failed: ' + res.status);
    var publicUrl = SUPA_URL + '/storage/v1/object/public/parent-photos/' + filename;
    // Save to hps_parents
    var pid = await getParentId();
    await db('hps_parents?id=eq.'+pid, 'PATCH', { profile_photo_url: publicUrl });
    // Also save to hps_users for consistency
    await db('hps_users?id=eq.'+currentUser.id, 'PATCH', { profile_photo_url: publicUrl });
    _parPhotoFile = null;
    btn.textContent = '✓ Saved'; btn.style.background = 'var(--green)'; btn.style.color = '#fff';
    setTimeout(function(){ btn.style.background=''; btn.style.color=''; btn.disabled=false; btn.textContent='Save Photo'; btn.style.display='none'; }, 2000);
    showAl('par-profile-alert','✅ Profile photo updated!','s');
  } catch(err) { btn.textContent='Save Photo'; btn.disabled=false; showAl('par-profile-alert',err.message,'e'); }
}

async function loadParentProfile() {
  try {
    var pid = await getParentId();
    var parRows = await db('hps_parents','GET',null,'id=eq.'+pid+'&select=id,state,lga,profile_photo_url,hps_users(full_name,email,phone,profile_photo_url)');
    if (!parRows || parRows.length === 0) return;
    var p = parRows[0];
    var u = p.hps_users || {};
    // Set name/email display
    var nd = document.getElementById('par-profile-name-disp'); if(nd) nd.textContent = u.full_name || '—';
    var ed = document.getElementById('par-profile-email-disp'); if(ed) ed.textContent = u.email || '—';
    // Set form values
    var nf = document.getElementById('par-profile-name'); if(nf) nf.value = u.full_name || '';
    var ph = document.getElementById('par-profile-phone'); if(ph) ph.value = u.phone || '';
    var lg = document.getElementById('par-profile-lga'); if(lg) lg.value = p.lga || '';
    // Set state — detect country from saved state value, populate regions first
    var st = document.getElementById('par-profile-state');
    var pc = document.getElementById('par-profile-country');
    if (p.state) {
      // Detect which country owns this state
      var detectedCountry = 'NG';
      Object.keys(HPS_REGIONS).forEach(function(cc){ if(HPS_REGIONS[cc].indexOf(p.state)!==-1) detectedCountry=cc; });
      if (pc) pc.value = detectedCountry;
      populateRegions('par-profile-country','par-profile-state','par-profile-zip-wrap');
      if(st){ for(var i=0;i<st.options.length;i++){if(st.options[i].value===p.state||st.options[i].text===p.state){st.selectedIndex=i;break;}} }
    }
    // Set photo
    var photoUrl = p.profile_photo_url || u.profile_photo_url || null;
    var wrap = document.getElementById('par-photo-display');
    if (wrap) {
      if (photoUrl) {
        var imgHtml = parentPhotoImg(photoUrl, 80, 'border:2px solid var(--g200);', u.full_name||'?');
        wrap.outerHTML = '<div id="par-photo-display" style="width:80px;height:80px;border-radius:50%;overflow:hidden;position:relative;border:2px solid var(--g200);">' + imgHtml + '</div>';
      } else {
        var init = document.getElementById('par-photo-init');
        if(init) init.textContent = (u.full_name||'?')[0].toUpperCase();
      }
    }
  } catch(e) { console.warn('loadParentProfile:', e.message); }
}

async function saveParentProfile() {
  var btn = document.querySelector('#parent-page-profile .btn-p');
  btn.textContent='Saving…'; btn.disabled=true;
  try {
    var name = document.getElementById('par-profile-name').value.trim();
    var phone = document.getElementById('par-profile-phone').value.trim();
    var state = document.getElementById('par-profile-state').value;
    var lga = document.getElementById('par-profile-lga').value.trim();
    var zip = (document.getElementById('par-profile-zip') ? document.getElementById('par-profile-zip').value.trim() : '') || null;
    if (!name) { showAl('par-profile-alert','Please enter your name.','e'); return; }
    await db('hps_users?id=eq.'+currentUser.id,'PATCH',{ full_name:name, phone:phone||null });
    var pid = await getParentId();
    var country_code = document.getElementById('par-profile-country') ? document.getElementById('par-profile-country').value || null : null;
    await db('hps_parents?id=eq.'+pid,'PATCH',{ country_code:country_code, state:state||null, lga:lga||null, zip:zip });
    currentUser.full_name = name;
    localStorage.setItem('hps_user', JSON.stringify(currentUser));
    showAl('par-profile-alert','✅ Profile updated successfully!','s');
    var nd=document.getElementById('par-profile-name-disp'); if(nd) nd.textContent=name;
    // Update sidebar name
    var sn=document.getElementById('par-nm'); if(sn) sn.textContent=name;
    var ra=document.getElementById('par-profile-alert'); if(ra) ra.scrollIntoView({behavior:'smooth',block:'center'});
  } catch(err) { showAl('par-profile-alert',err.message,'e'); }
  finally { btn.textContent='Save Changes'; btn.disabled=false; }
}

async function changeParentPassword() {
  var oldPass=document.getElementById('par-chg-old').value.trim();
  var newPass=document.getElementById('par-chg-new').value.trim();
  var confPass=document.getElementById('par-chg-conf').value.trim();
  if(!oldPass||!newPass||!confPass){showAl('par-chg-alert','Please fill all fields.','e');return;}
  if(newPass.length<8){showAl('par-chg-alert','New password must be at least 8 characters.','e');return;}
  if(newPass!==confPass){showAl('par-chg-alert','Passwords do not match.','e');return;}
  var btn=document.querySelector('#parent-page-profile .btn-d'); btn.textContent='Saving…'; btn.disabled=true;
  try {
    var oldHash=await sha256(oldPass);
    var newHash=await sha256(newPass);
    await db('rpc/hps_change_password','POST',{ p_user_id: currentUser.id, p_old_password_hash: oldHash, p_new_password_hash: newHash });
    showAl('par-chg-alert','✅ Password changed successfully!','s');
    ['par-chg-old','par-chg-new','par-chg-conf'].forEach(function(id){var el=document.getElementById(id);if(el)el.value='';});
  } catch(err) { showAl('par-chg-alert',err.message,'e'); }  finally { btn.textContent='Change Password'; btn.disabled=false; }
}

// ================================================================
