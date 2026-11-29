function doLogout() {
  clearSession();
  showLanding();
}

// ──────────────────────────────────────────
// DASHBOARD LOAD
// ──────────────────────────────────────────
async function loadDashboard() {
  if (!currentUser) return;
  document.getElementById('dash-greeting').textContent = 'Welcome back, ' + (currentUser.full_name ? currentUser.full_name.split(' ')[0] : 'Parent') + ' 🇰🇪';
  document.getElementById('sidebar-user-name').textContent = currentUser.full_name || currentUser.email;
  loadOverviewStats();
  loadTermsOverview();
  loadNotifications();
  loadTutorSummary();
  loadPaymentSummary();
}

async function loadOverviewStats() {
  document.getElementById('stat-status').textContent = 'Active';
  document.getElementById('stat-term').textContent = 'Term 1 2025';
  try {
    var parents = await db('hps_parents','GET',null,'user_id=eq.'+currentUser.id+'&select=id');
    if (!parents || !parents.length) return;
    var pid = parents[0].id;
    var engs = await db('hps_engagements','GET',null,'parent_id=eq.'+pid+'&status=eq.active&select=id,tutor_id,hps_tutors(full_name)&limit=1');
    if (engs && engs.length) {
      var t = engs[0].hps_tutors;
      document.getElementById('stat-tutor').textContent = t ? t.full_name.split(' ')[0] : 'Assigned';
      var sessions = await db('hps_sessions','GET',null,'engagement_id=eq.'+engs[0].id+'&status=eq.completed&select=id');
      document.getElementById('stat-sessions').textContent = sessions ? sessions.length : 0;
    }
  } catch(e) {}
}

function loadTermsOverview() {
  var el = document.getElementById('ke-terms-overview');
  if (!el) return;
  var terms = [
    {name:'Term 1', dates:'January – April 2025', current:true},
    {name:'Term 2', dates:'May – August 2025', current:false},
    {name:'Term 3', dates:'September – November 2025', current:false}
  ];
  el.innerHTML = terms.map(function(t) {
    return '<div class="term-item"><div><div class="term-name">'+t.name+'</div><div class="term-dates">'+t.dates+'</div></div>' +
      '<span class="term-badge '+(t.current?'current':'upcoming')+'">'+(t.current?'● Current':'Upcoming')+'</span></div>';
  }).join('');
}

async function loadTutorSummary() {
  var el = document.getElementById('tutor-summary');
  if (!el) return;
  try {
    var parents = await db('hps_parents','GET',null,'user_id=eq.'+currentUser.id+'&select=id');
    if (!parents || !parents.length) { el.innerHTML = '<div style="color:var(--g400);font-size:13px;">No parent record found.</div>'; return; }
    var engs = await db('hps_engagements','GET',null,'parent_id=eq.'+parents[0].id+'&status=eq.active&select=id,monthly_fee,parent_confirmed,hps_tutors(full_name,subjects,state)&limit=1');
    if (!engs || !engs.length) {
      el.innerHTML = '<div style="color:var(--g400);font-size:13px;line-height:1.6;">No active tutor yet.<br><a href="#" onclick="showSection(\'request\',null)" style="color:var(--ydark);font-weight:600;">Request one now →</a></div>';
      return;
    }
    var e = engs[0]; var t = e.hps_tutors || {};
    var fee = e.monthly_fee ? 'KSh ' + Math.round(e.monthly_fee * KE.rateToNGN / 1000).toFixed(0) + ',000/mo' : ' ';
    // Convert NGN to KES: monthly_fee stored in NGN, we multiply by rate
    var feeKES = e.monthly_fee ? 'KSh ' + Math.round(e.monthly_fee * KE.rateToNGN).toLocaleString() + '/month' : ' ';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;">' +
      '<div style="width:48px;height:48px;border-radius:50%;background:linear-gradient(135deg,#1a1408,#3a2c0a);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;color:var(--yellow);">' +
      (t.full_name||'T').split(' ').map(w=>w[0]).slice(0,2).join('') + '</div>' +
      '<div><div style="font-weight:700;">' + (t.full_name||'Tutor') + '</div>' +
      '<div style="font-size:12px;color:var(--g600);">' + (t.subjects||[]).slice(0,3).join(', ') + '</div></div></div>' +
      '<div style="font-size:13px;color:var(--g600);">Monthly fee: <strong style="color:var(--ydark);">' + feeKES + '</strong></div>' +
      (!e.parent_confirmed ? '<div class="al al-i" style="margin-top:14px;">Please confirm your tutor to begin sessions. <button class="btn btn-p" style="padding:6px 14px;font-size:12px;margin-left:8px;" onclick="confirmTutor(\''+e.id+'\')">Confirm</button></div>' : '<div style="font-size:12px;color:var(--green);margin-top:8px;">✓ Tutor confirmed</div>');
  } catch(e) { el.innerHTML = '<div class="al al-e">Error loading tutor: ' + e.message + '</div>'; }
}

async function loadPaymentSummary() {
  var el = document.getElementById('payment-summary');
  if (!el) return;
  try {
    var parents = await db('hps_parents','GET',null,'user_id=eq.'+currentUser.id+'&select=id');
    if (!parents || !parents.length) return;
    var pays = await db('hps_payments','GET',null,'parent_id=eq.'+parents[0].id+'&order=created_at.desc&select=amount,month_covered,admin_confirmed,created_at&limit=3');
    if (!pays || !pays.length) { el.innerHTML = '<div style="color:var(--g400);font-size:13px;">No payments recorded yet.</div>'; return; }
    el.innerHTML = pays.map(function(p) {
      var amtKES = 'KSh ' + Math.round(p.amount * KE.rateToNGN).toLocaleString();
      return '<div class="term-item"><div><div class="term-name">' + amtKES + '</div><div class="term-dates">' + (p.month_covered||' ') + '</div></div>' +
        '<span class="term-badge '+(p.admin_confirmed?'current':'upcoming')+'">'+(p.admin_confirmed?'✓ Confirmed':'Pending')+'</span></div>';
    }).join('');
  } catch(e) {}
}

async function loadNotifications() {
  var listEl = document.getElementById('notif-list');
  var badge = document.getElementById('notif-badge');
  var overviewEl = document.getElementById('notif-overview');
  try {
    var rows = await db('hps_notifications','GET',null,'user_id=eq.'+currentUser.id+'&order=created_at.desc&limit=8');
    if (!rows || !rows.length) {
      if (overviewEl) overviewEl.innerHTML = '<div style="color:var(--g400);font-size:13px;">No announcements yet.</div>';
      if (badge) badge.style.display = 'none';
      return;
    }
    var unread = rows.filter(function(r){ return !r.is_read; });
    if (badge) { badge.textContent = unread.length; badge.style.display = unread.length ? 'flex' : 'none'; }
    var html = rows.map(function(r) {
      return '<div class="notif-item"><div class="notif-title">'+r.title+'</div><div class="notif-msg">'+r.message+'</div><div class="notif-time">'+(r.created_at||'').split('T')[0]+'</div></div>';
    }).join('');
    if (listEl) listEl.innerHTML = html;
    if (overviewEl) overviewEl.innerHTML = rows.slice(0,3).map(function(r) {
      return '<div class="term-item"><div><div class="term-name">'+r.title+'</div><div class="term-dates">'+r.message.substring(0,60)+'...</div></div></div>';
    }).join('');
  } catch(e) {}
}

function toggleNotifDrop() {
  var d = document.getElementById('notif-drop');
  if (d) d.classList.toggle('open');
}

document.addEventListener('click', function(e) {
  var d = document.getElementById('notif-drop');
  if (d && d.classList.contains('open') && !d.closest('.notif-wrap').contains(e.target)) {
    d.classList.remove('open');
  }
});

async function loadTutorDetail() {
  var el = document.getElementById('tutor-detail-panel');
  if (!el) return;
  el.innerHTML = '<div style="color:var(--g400);">Loading...</div>';
  try {
    var parents = await db('hps_parents','GET',null,'user_id=eq.'+currentUser.id+'&select=id');
    if (!parents || !parents.length) { el.innerHTML = '<div class="al al-i">No parent record found.</div>'; return; }
    var engs = await db('hps_engagements','GET',null,'parent_id=eq.'+parents[0].id+'&status=eq.active&select=id,monthly_fee,parent_confirmed,hps_tutors(full_name,subjects,state,degree,phone,email)&limit=1');
    if (!engs || !engs.length) {
      el.innerHTML = '<div class="al al-i" style="max-width:500px;">You have no active tutor yet. <a href="#" onclick="showSection(\'request\',null)" style="color:var(--ydark);font-weight:600;">Request one here →</a></div>'; return;
    }
    var e = engs[0]; var t = e.hps_tutors || {};
    var feeKES = e.monthly_fee ? 'KSh ' + Math.round(e.monthly_fee * KE.rateToNGN).toLocaleString() + '/month' : ' ';
    el.innerHTML = '<div class="card" style="max-width:520px;">' +
      '<div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;">' +
      '<div style="width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#006600,#004400);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;color:#fff;">' +
      (t.full_name||'T').split(' ').map(w=>w[0]).slice(0,2).join('') + '</div>' +
      '<div><div style="font-family:var(--fd);font-size:1.3rem;font-weight:700;">' + (t.full_name||'Your Tutor') + '</div>' +
      '<div style="font-size:12px;color:var(--g600);">Qualified CBC Tutor · Kenya</div></div></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:13px;">' +
      '<div><strong>Subjects:</strong><br>' + (t.subjects||[]).join(', ') + '</div>' +
      '<div><strong>Location:</strong><br>' + (t.state||'Kenya') + '</div>' +
      '<div><strong>Qualification:</strong><br>' + (t.degree||' ') + '</div>' +
      '<div><strong>Monthly Fee:</strong><br><span style="color:var(--ydark);font-weight:700;">' + feeKES + '</span></div>' +
      '</div>' +
      (!e.parent_confirmed ? '<div class="al al-i" style="margin-top:20px;">Confirm this tutor to start sessions. <button class="btn btn-p" style="padding:8px 18px;font-size:13px;margin-left:8px;" onclick="confirmTutor(\''+e.id+'\')">Confirm Tutor</button></div>' : '<div style="margin-top:16px;color:var(--green);font-weight:600;">✓ Tutor confirmed   sessions active</div>') +
      '</div>';
  } catch(e) { el.innerHTML = '<div class="al al-e">Error: ' + e.message + '</div>'; }
}

async function confirmTutor(engId) {
  try {
    await db('hps_engagements?id=eq.'+engId,'PATCH',{ parent_confirmed: true });
    // Notify admin
    var admin = await db('hps_users','GET',null,'role=eq.admin&select=id&limit=1');
    if (admin && admin[0]) {
      await db('hps_notifications','POST',{ user_id: admin[0].id, title:'Tutor Confirmed (KE)', message: (currentUser.full_name||'A Kenya parent') + ' has confirmed their tutor. Engagement is active.' });
    }
    showDashAlert('Tutor confirmed! Sessions can now begin. 🎉','s');
    loadTutorSummary();
    loadTutorDetail();
  } catch(e) { showDashAlert('Error: '+e.message,'e'); }
}

async function loadSessions() {
  var el = document.getElementById('sessions-panel');
  if (!el) return;
  el.innerHTML = '<div style="color:var(--g400);">Loading sessions...</div>';
  try {
    var parents = await db('hps_parents','GET',null,'user_id=eq.'+currentUser.id+'&select=id');
    if (!parents || !parents.length) { el.innerHTML = '<div class="al al-i">No parent record.</div>'; return; }
    var engs = await db('hps_engagements','GET',null,'parent_id=eq.'+parents[0].id+'&status=eq.active&select=id&limit=5');
    if (!engs || !engs.length) { el.innerHTML = '<div class="al al-i">No active engagements. Request a tutor first.</div>'; return; }
    var ids = engs.map(function(e){return e.id;}).join(',');
    var sessions = await db('hps_sessions','GET',null,'engagement_id=in.('+ids+')&order=session_date.desc&limit=15&select=session_date,session_time,status,parent_confirmed');
    if (!sessions || !sessions.length) { el.innerHTML = '<div class="al al-i">No sessions recorded yet. Your tutor will log sessions after each lesson.</div>'; return; }
    el.innerHTML = '<div class="twrap"><table><thead><tr><th>Date</th><th>Time</th><th>Status</th><th>Your Confirmation</th></tr></thead><tbody>' +
      sessions.map(function(s) {
        var statusColor = s.status==='completed'?'var(--green)':s.status==='upcoming'?'var(--ydark)':'var(--g400)';
        return '<tr><td>'+s.session_date+'</td><td>'+(s.session_time||' ')+'</td>' +
          '<td><span style="color:'+statusColor+';font-weight:600;">'+s.status+'</span></td>' +
          '<td>'+(s.parent_confirmed?'<span style="color:var(--green);font-weight:600;">✓ Confirmed</span>':' ')+'</td></tr>';
      }).join('') + '</tbody></table></div>';
  } catch(e) { el.innerHTML = '<div class="al al-e">Error: '+e.message+'</div>'; }
}

function loadTerms() {
  // Static Kenya terms   already rendered in HTML
}

function loadSubjectPrices() {
  var sec = document.getElementById('secondary-prices');
  var pri = document.getElementById('primary-prices');
  if (sec) sec.innerHTML = SECONDARY_PRICES.map(function(s) {
    return '<div class="subj-item"><span class="subj-name">'+s.name+'</span><span class="subj-price">KSh '+s.price.toLocaleString()+'</span></div>';
  }).join('');
  if (pri) pri.innerHTML = PRIMARY_PRICES.map(function(s) {
    return '<div class="subj-item"><span class="subj-name">'+s.name+'</span><span class="subj-price">KSh '+s.price.toLocaleString()+'</span></div>';
  }).join('');
}

async function loadPayments() {
  var el = document.getElementById('payment-history');
  if (!el) return;
  el.innerHTML = '<div style="color:var(--g400);">Loading...</div>';
  try {
    var parents = await db('hps_parents','GET',null,'user_id=eq.'+currentUser.id+'&select=id');
    if (!parents || !parents.length) { el.innerHTML = ''; return; }
    var pays = await db('hps_payments','GET',null,'parent_id=eq.'+parents[0].id+'&order=created_at.desc&limit=10&select=amount,month_covered,admin_confirmed,created_at,notes');
    if (!pays || !pays.length) { el.innerHTML = '<div class="al al-i">No payments recorded yet.</div>'; return; }
    el.innerHTML = '<div class="twrap"><table><thead><tr><th>Amount (KSh)</th><th>Month</th><th>Status</th><th>Date</th></tr></thead><tbody>' +
      pays.map(function(p) {
        var amtKES = 'KSh ' + Math.round(p.amount * KE.rateToNGN).toLocaleString();
        return '<tr><td style="font-weight:700;color:var(--ydark);">'+amtKES+'</td><td>'+(p.month_covered||' ')+'</td>' +
          '<td><span style="color:'+(p.admin_confirmed?'var(--green)':'var(--ydark)')+';font-weight:600;">'+(p.admin_confirmed?'✓ Confirmed':'Pending')+'</span></td>' +
          '<td style="color:var(--g600);">'+(p.created_at||'').split('T')[0]+'</td></tr>';
      }).join('') + '</tbody></table></div>';
  } catch(e) { el.innerHTML = '<div class="al al-e">Error: '+e.message+'</div>'; }
}
