// NOTIFICATION BELL
// ================================================================
function toggleBell(bellId) {
  var all = document.querySelectorAll('.ndrop');
  all.forEach(function(d){ if(d.id !== bellId) d.classList.remove('open'); });
  document.getElementById(bellId).classList.toggle('open');
}
document.addEventListener('click', function(e) {
  if (!e.target.closest('.nbell-wrap')) {
    document.querySelectorAll('.ndrop').forEach(function(d){ d.classList.remove('open'); });
  }
});

async function loadNotifications(role) {
  if (!currentUser) return;
  var listId = role==='parent'?'par-notif-list':role==='tutor'?'tut-notif-list':'adm-notif-list';
  var badgeId = role==='parent'?'par-nbadge':role==='tutor'?'tut-nbadge':'adm-nbadge';
  var el = document.getElementById(listId);
  var badge = document.getElementById(badgeId);
  if (!el || !badge) return;
  try {
    var rows = await db('hps_notifications','GET',null,
      'user_id=eq.'+currentUser.id+'&order=created_at.desc&limit=10');
    if (!rows || rows.length === 0) {
      el.innerHTML = '<div class="nempty">No notifications yet.</div>';
      badge.classList.remove('show'); return;
    }
    var unread = rows.filter(function(r){return !r.is_read;}).length;
    badge.textContent = unread > 9 ? '9+' : unread;
    badge.classList.toggle('show', unread > 0);
    el.innerHTML = rows.map(function(r) {
      var d = r.created_at ? new Date(r.created_at).toLocaleString('en-NG',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) : '';
      return '<div class="nitem'+(r.is_read?'':' unread')+'">' +
        '<div class="ntit">'+r.title+'</div>' +
        '<div class="nmsg">'+r.message+'</div>' +
        '<div class="ntime">'+d+'</div></div>';
    }).join('');
  } catch(e) { console.warn('Notifications:', e.message); }
}

async function markAllRead(role) {
  if (!currentUser) return;
  try {
    await db('hps_notifications?user_id=eq.'+currentUser.id+'&is_read=eq.false','PATCH',{is_read:true});
    loadNotifications(role);
  } catch(e) {}
}

// ================================================================
// CONFIRM TUTOR (parent)
// ================================================================
async function confirmTutor(btn) {
  if (!btn) btn = document.querySelector('#par-tutor-content .btn-p');
  btn.textContent = 'Confirming...'; btn.disabled = true;
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng) throw new Error('No active engagement found.');
    await db('hps_engagements?id=eq.'+eng.id,'PATCH',{ parent_confirmed: true });
    var admin = await db('hps_users','GET',null,'role=eq.admin&select=id&limit=1');
    if (admin && admin.length > 0) {
      await db('hps_notifications','POST',{user_id:admin[0].id,title:'Tutor Confirmed',message:currentUser.full_name+' has confirmed their tutor. Engagement is fully active.'});
    }
    if (eng.tutor_id) {
      var tutorRow = await db('hps_tutors','GET',null,'id=eq.'+eng.tutor_id+'&select=user_id');
      if (tutorRow && tutorRow[0] && tutorRow[0].user_id) {
        await db('hps_notifications','POST',{user_id:tutorRow[0].user_id,title:'Engagement Confirmed!',message:'Your client has confirmed the engagement. Sessions can now begin.'});
      }
    }
    // Reload My Tutor page to reflect confirmed status
    loadMyTutor();
    loadParentDashboard().catch(function(){});
    // For Premium engagements: redirect to payments after confirmation
    if (eng.hps_tutor_requests) {
      var _ti = deriveEngagementTier(eng.hps_tutor_requests);
      if (_ti.tier === 'premium') {
        setTimeout(function(){
          showPP('parent','payments',document.querySelector('#parent-portal .sitem:nth-child(5)'));
        }, 900);
      }
    }
  } catch(err) { btn.textContent='Confirm My Tutor'; btn.disabled=false; alert('Error: '+err.message); }
}

// checkConfirmSection is no longer needed (confirm button is rendered dynamically in loadMyTutor)
function checkConfirmSection() { /* handled by loadMyTutor */ }

// ================================================================
// SESSION LOGGING (tutor)
// ================================================================
async function loadSessionEngDropdown() {
  var sel = document.getElementById('sess-eng'); if (!sel) return;
  try {
    var t = await getTutorRow(); if (!t) return;
    var engs = await db('hps_engagements','GET',null,
      'tutor_id=eq.'+t.id+'&status=eq.active&select=id,hps_parents(hps_users(full_name)),hps_tutor_requests(subjects)');
    if (!engs || engs.length === 0) { sel.innerHTML = '<option value="">No active clients</option>'; return; }
    // Store subjects on each option as a data attribute for sessPopulateSubjects
    sel.innerHTML = '<option value="">Select a client…</option>' + engs.map(function(e){
      var name = e.hps_parents && e.hps_parents.hps_users ? e.hps_parents.hps_users.full_name : 'Client';
      var subjs = e.hps_tutor_requests && e.hps_tutor_requests.subjects ? e.hps_tutor_requests.subjects : [];
      return '<option value="'+e.id+'" data-subjects="'+subjs.join('|')+'">'+name+(subjs.length?' ('+subjs.slice(0,2).join(', ')+(subjs.length>2?' +'+( subjs.length-2)+' more':'')+')':'')+'</option>';
    }).join('');
    // Auto-populate subjects for first real option if already selected
    sessPopulateSubjects(sel);
  } catch(err) { sel.innerHTML = '<option value="">Error loading clients</option>'; }
}

function sessPopulateSubjects(sel) {
  var subjSel = document.getElementById('sess-subj');
  if (!subjSel) return;
  var opt = sel && sel.options[sel.selectedIndex];
  var raw = opt ? (opt.getAttribute('data-subjects') || '') : '';
  var subjs = raw ? raw.split('|').filter(Boolean) : [];
  subjSel.innerHTML = '<option value="">Select subject covered…</option>' +
    subjs.map(function(s){ return '<option value="'+s+'">'+s+'</option>'; }).join('') +
    '<option value="__other__">Other / General revision</option>';
}

async function logSession(btn) {
  var engId = document.getElementById('sess-eng').value;
  var date  = document.getElementById('sess-date').value;
  var time  = document.getElementById('sess-time').value;
  var dur   = document.getElementById('sess-dur').value;
  var _subjRaw = document.getElementById('sess-subj').value;
  var subj  = (_subjRaw === '__other__' ? 'General Revision' : _subjRaw).trim();
  var notes = document.getElementById('sess-notes').value.trim();
  if (!engId || !date) { showAl('sess-alert','Please select a client and session date.','e'); return; }
  if (!btn) btn = document.querySelector('#tutor-page-session-log .btn-p');
  btn.textContent = 'Saving...'; btn.disabled = true;
  try {
    await db('hps_sessions','POST',{
      engagement_id: engId, session_date: date,
      session_time: time || null,
      duration_minutes: dur ? parseInt(dur) : null,
      notes: (subj ? 'Subject: '+subj+'\n' : '') + (notes || ''),
      status: 'completed'
    });
    showAl('sess-alert','✅ Session logged successfully!','s');
    ['sess-date','sess-time','sess-dur','sess-subj','sess-notes'].forEach(function(id){
      var el = document.getElementById(id); if(el) el.value='';
    });
    // Reset client dropdown to first option
    var sd = document.getElementById('sess-eng'); if(sd) sd.selectedIndex=0;
    var ra = document.getElementById('sess-alert');
    if(ra) ra.scrollIntoView({ behavior:'smooth', block:'center' });
    loadTutorDashboard();
  } catch(err) { showAl('sess-alert', err.message,'e'); }
  finally { btn.textContent = 'Save Session'; btn.disabled = false; }
}

// ================================================================
