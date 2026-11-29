// PARENT SESSION CONFIRMATION
// ================================================================
async function loadParentSessionsConfirm() {
  var body = document.getElementById('par-sessions-confirm-body');
  if (!body) return;
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng) {
      body.innerHTML = '<div style="text-align:center;padding:16px;color:var(--g400);font-size:13px;">No active engagement — sessions will appear here once your tutor is matched.</div>';
      return;
    }
    var sessions = await db('hps_sessions','GET',null,
      'engagement_id=eq.'+eng.id+'&order=session_date.desc&limit=10&select=id,session_date,session_time,subject,duration_minutes,status,parent_confirmed,notes,tutor_notes');
    if (!sessions || sessions.length === 0) {
      body.innerHTML = '<div class="al al-i">No sessions have been logged yet. Sessions will appear here once your tutor records them.</div>';
      return;
    }
    var pending = sessions.filter(function(s){ return !s.parent_confirmed && s.status === 'completed'; });
    var bdg = document.getElementById('par-sessions-pending-badge');
    if (bdg) {
      bdg.textContent = pending.length + (pending.length === 1 ? ' pending' : ' pending');
      bdg.style.display = pending.length > 0 ? 'inline-block' : 'none';
    }
    var html = '<div class="twrap"><table><thead><tr><th>Date</th><th>Subject</th><th>Duration</th><th>Status</th><th>Confirmed</th></tr></thead><tbody>';
    html += sessions.map(function(s) {
      var subj = s.subject || ((s.tutor_notes||s.notes||'').match(/Subject:\s*([^\n]+)/)||[])[1] || '—';
      var dur = s.duration_minutes ? s.duration_minutes+'m' : '—';
      var confCell = s.parent_confirmed
        ? '<span class="bdg bdg-g" style="font-size:10px;">&#10003; Confirmed</span>'
        : (s.status === 'completed'
            ? '<button class="btn btn-p btn-sm" onclick="confirmSession(\''+s.id+'\',this)" style="padding:4px 12px;font-size:11px;">Confirm</button>'
            : '<span style="color:var(--g400);font-size:12px;">—</span>');
      return '<tr><td>'+dt(s.session_date)+'</td><td>'+subj+'</td><td>'+dur+'</td><td>'+badge(s.status)+'</td><td>'+confCell+'</td></tr>';
    }).join('');
    html += '</tbody></table></div>';
    body.innerHTML = html;
  } catch(err) { body.innerHTML = '<div class="al al-e">'+err.message+'</div>'; }
}

async function confirmSession(sessId, btn) {
  if (btn) { btn.textContent = '…'; btn.disabled = true; }
  try {
    await db('hps_sessions?id=eq.'+sessId, 'PATCH', { parent_confirmed: true });
    loadParentSessionsConfirm();
  } catch(err) {
    if (btn) { btn.textContent = 'Confirm'; btn.disabled = false; }
    alert('Could not confirm session: ' + err.message);
  }
}

// ================================================================
// TUTOR RECENT SESSIONS
// ================================================================
async function loadTutorRecentSessions() {
  var body = document.getElementById('tut-recent-sessions-body');
  if (!body) return;
  try {
    var t = await getTutorRow(); if (!t) return;
    var engs = await db('hps_engagements','GET',null,'tutor_id=eq.'+t.id+'&status=eq.active&select=id');
    if (!engs || engs.length === 0) {
      body.innerHTML = '<div class="al al-i">No active clients yet. Sessions will appear here once you are matched with a client.</div>';
      return;
    }
    var ids = engs.map(function(e){return e.id;}).join(',');
    var sessions = await db('hps_sessions','GET',null,
      'engagement_id=in.('+ids+')&order=session_date.desc&limit=5&select=id,session_date,session_time,subject,duration_minutes,status,parent_confirmed,notes,tutor_notes,hps_engagements(hps_parents(hps_users(full_name)))');
    if (!sessions || sessions.length === 0) {
      body.innerHTML = '<div class="al al-i" style="display:flex;align-items:center;gap:12px;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg><span>No sessions logged yet. Click <strong>+ Log New Session</strong> above to record your first session.</span></div>';
      return;
    }
    var html = '<div class="twrap"><table><thead><tr><th>Date</th><th>Subject</th><th>Duration</th><th>Parent</th><th>Status</th><th>Confirmed</th></tr></thead><tbody>';
    html += sessions.map(function(s) {
      var subj = s.subject || ((s.tutor_notes||s.notes||'').match(/Subject:\s*([^\n]+)/)||[])[1] || '—';
      var dur = s.duration_minutes ? s.duration_minutes+'m' : '—';
      var parent = (s.hps_engagements && s.hps_engagements.hps_parents && s.hps_engagements.hps_parents.hps_users) ? s.hps_engagements.hps_parents.hps_users.full_name : '—';
      var confCell = s.parent_confirmed
        ? '<span class="bdg bdg-g" style="font-size:10px;">&#10003; Yes</span>'
        : '<span class="bdg bdg-y" style="font-size:10px;">Awaiting</span>';
      return '<tr><td>'+dt(s.session_date)+'</td><td>'+subj+'</td><td>'+dur+'</td><td>'+parent+'</td><td>'+badge(s.status)+'</td><td>'+confCell+'</td></tr>';
    }).join('');
    html += '</tbody></table></div>';
    body.innerHTML = html;
  } catch(err) { body.innerHTML = '<div class="al al-e">'+err.message+'</div>'; }
}

// ================================================================
