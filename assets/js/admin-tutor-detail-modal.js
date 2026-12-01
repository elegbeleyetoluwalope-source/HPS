// ================================================================
// TUTOR DETAIL MODAL
// ================================================================
var _tdmTutorId = null;

function escHtml(str) {
  return (str||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

async function saveTdmCredentials(userId) {
  var emailEl = document.getElementById('tdm-edit-email');
  var passEl  = document.getElementById('tdm-edit-pass');
  var pass2El = document.getElementById('tdm-edit-pass2');
  var alertEl = document.getElementById('tdm-creds-alert');
  var newEmail = (emailEl ? emailEl.value.trim() : '');
  var newPass  = (passEl  ? passEl.value.trim()  : '');
  var newPass2 = (pass2El ? pass2El.value.trim() : '');
  if (!newEmail) { alertEl.innerHTML='<div class="al al-e">Email cannot be empty.</div>'; return; }
  if (newPass && newPass.length < 8) { alertEl.innerHTML='<div class="al al-e">Password must be at least 8 characters.</div>'; return; }
  if (newPass && newPass !== newPass2) { alertEl.innerHTML='<div class="al al-e">Passwords do not match.</div>'; return; }
  var btn = event.target; btn.textContent='Saving...'; btn.disabled=true;
  try {
    var newPassHash = newPass ? await sha256(newPass) : null;
    await db('rpc/hps_admin_update_user','POST',{ p_admin_user_id: currentUser.id, p_target_user_id: userId, p_full_name: null, p_email: newEmail, p_new_password_hash: newPassHash });
    if (_tdmTutorId) await db('hps_tutors?id=eq.'+_tdmTutorId,'PATCH',{ email: newEmail }).catch(function(){});
    alertEl.innerHTML='<div class="al al-s">Login details updated successfully.</div>';
    if (passEl) passEl.value='';
    if (pass2El) pass2El.value='';
  } catch(err) { alertEl.innerHTML='<div class="al al-e">'+err.message+'</div>'; }
  finally { btn.textContent='Save Login Changes'; btn.disabled=false; }
}

async function saveTdmAdminNotes(tutorId) {
  var notes = document.getElementById('tdm-admin-notes');
  if (!notes) return;
  var btn = event.target; btn.textContent='Saving...'; btn.disabled=true;
  try {
    await db('hps_tutors?id=eq.'+tutorId,'PATCH',{ admin_notes: notes.value.trim() });
    btn.textContent='&#10003; Saved'; btn.style.background='var(--green)'; btn.style.color='#fff';
    setTimeout(function(){ btn.textContent='Save Notes'; btn.style.background=''; btn.style.color=''; btn.disabled=false; },2000);
  } catch(err) { btn.textContent='Save Notes'; btn.disabled=false; alert('Error: '+err.message); }
}

async function deleteTutorAndClose(tutorId, userId) {
  try {
    await db('hps_tutor_availability?tutor_id=eq.'+tutorId,'DELETE',null);
    await db('hps_tutor_payouts?tutor_id=eq.'+tutorId,'DELETE',null);
    await db('hps_tutor_matches?tutor_id=eq.'+tutorId,'DELETE',null);
    await db('hps_engagements?tutor_id=eq.'+tutorId,'DELETE',null);
    await db('hps_tutors?id=eq.'+tutorId,'DELETE',null);
    if (userId) await db('hps_users?id=eq.'+userId,'DELETE',null).catch(function(){});
    closeTutorDetail();
    loadAdminTutors();
    loadAdminDashboard().catch(function(){});
  } catch(err) { alert('Delete failed: '+err.message); }
}

function closeTutorDetail() {
  document.getElementById('tutor-detail-modal').style.display = 'none';
  _tdmTutorId = null;
}

// ---- Tutor photo upload (admin-initiated) ----
async function uploadTutorPhoto(event, tutorId) {
  var file = event.target.files && event.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { alert('Image must be under 5MB'); return; }
  try {
    file = await compressImageFile(file, 500, 0.75);
    // the server removes this tutor's earlier photo when the new one is saved
    var publicUrl = await hpsUpload(file, 'tutor-photos', tutorId);
    var patchRes = await db('hps_tutors?id=eq.' + tutorId, 'PATCH', { profile_photo_url: publicUrl });
    if (patchRes === null || patchRes === undefined) throw new Error('DB save failed &mdash; photo uploaded but not linked');
    // Refresh the modal
    openTutorDetail(tutorId);
  } catch(err) { alert('Photo upload error: ' + err.message); }
}

function switchTdmTab(tab, btn) {
  document.querySelectorAll('.tdm-tab-content').forEach(function(el){ el.style.display = 'none'; });
  document.querySelectorAll('.tdm-tab').forEach(function(b){
    b.style.borderBottomColor = 'transparent'; b.style.color = 'var(--g400)';
  });
  document.getElementById('tdm-tab-'+tab).style.display = 'block';
  btn.style.borderBottomColor = 'var(--black)'; btn.style.color = 'var(--black)';
  if (tab === 'clients' && _tdmTutorId) loadTdmClients(_tdmTutorId);
  if (tab === 'sessions' && _tdmTutorId) loadTdmSessions(_tdmTutorId);
  if (tab === 'earnings' && _tdmTutorId) loadTdmEarnings(_tdmTutorId);
}

function tdmInfoBox(label, value) {
  return '<div style="background:var(--g50);border-radius:8px;padding:10px 14px;">' +
    '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">'+label+'</div>' +
    '<div style="font-size:13px;word-break:break-all;">'+(value||'<span style="color:var(--g300);">&mdash;</span>')+'</div>' +
  '</div>';
}

async function openTutorDetail(tutorId) {
  _tdmTutorId = tutorId;
  var modal = document.getElementById('tutor-detail-modal');
  modal.style.display = 'block';
  // Reset tabs
  document.querySelectorAll('.tdm-tab-content').forEach(function(el){ el.style.display = 'none'; });
  document.getElementById('tdm-tab-profile').style.display = 'block';
  document.querySelectorAll('.tdm-tab').forEach(function(b,i){
    b.style.borderBottomColor = i===0 ? 'var(--black)' : 'transparent';
    b.style.color = i===0 ? 'var(--black)' : 'var(--g400)';
  });
  // Reset content
  document.getElementById('tdm-profile-grid').innerHTML = '<div style="color:var(--g400);padding:24px;text-align:center;">Loading&hellip;</div>';
  document.getElementById('tdm-account-grid').innerHTML = '<div style="color:var(--g400);padding:24px;text-align:center;">Loading&hellip;</div>';
  document.getElementById('tdm-clients-content').innerHTML = '<div style="color:var(--g400);padding:24px;text-align:center;">Loading&hellip;</div>';
  document.getElementById('tdm-sessions-content').innerHTML = '<div style="color:var(--g400);padding:24px;text-align:center;">Loading&hellip;</div>';
  document.getElementById('tdm-earnings-content').innerHTML = '<div style="color:var(--g400);padding:24px;text-align:center;">Loading&hellip;</div>';

  try {
    var tutors = await db('hps_tutors','GET',null,
      'id=eq.'+tutorId+'&select=id,user_id,full_name,email,phone,gender,state,lga,address,degree,institution,qualifications,subjects,class_levels,hourly_rate,status,application_notes,admin_notes,linkedin_url,profile_photo_url,id_document_url,id_document_type,id_document_number,created_at,approved_at');
    if (!tutors || tutors.length === 0) throw new Error('Tutor not found.');
    var t = tutors[0];

    // --- Header: photo + name + badge + action buttons ---
    var photoHtml = photoImg(t.profile_photo_url, 48, 'border:2px solid rgba(255,255,255,.25);flex-shrink:0;margin-right:14px;', t.full_name);
    document.getElementById('tdm-header-photo').innerHTML = photoHtml;
    document.getElementById('tdm-name').textContent = t.full_name;
    document.getElementById('tdm-badge').innerHTML = badge(t.status) +
      (t.approved_at ? ' <span style="font-size:11px;color:rgba(255,255,255,.5);margin-left:6px;">Approved '+dt(t.approved_at)+'</span>' : '');

    // Action buttons in header &mdash; based on status field (is_active doesn't exist on hps_tutors)
    var isActive = (t.status === 'approved');
    var headerActions = document.getElementById('tdm-header-actions');
    if (headerActions) {
      headerActions.innerHTML =
        (t.user_id
          ? (isActive
              ? '<button class="btn btn-sm" style="background:#FEF3C7;color:#92400E;border:none;" onclick="toggleTutorActive(\''+t.id+'\',\''+t.user_id+'\',false,this)">Deactivate</button>'
              : '<button class="btn btn-sm" style="background:#D1FAE5;color:#065F46;border:none;" onclick="toggleTutorActive(\''+t.id+'\',\''+t.user_id+'\',true,this)">Activate</button>')
          : '') +
        '<button class="btn btn-red btn-sm" onclick="if(confirm(\'Permanently delete this tutor?\'))deleteTutorAndClose(\''+t.id+'\',\''+t.user_id+'\')">Delete</button>';
    }

    // --- Profile tab: Jaclyn-style card + info grid ---
    var subj = (t.subjects||[]).join(', ') || '&mdash;';
    var levels = (t.class_levels||[]).join(', ') || '&mdash;';
    var linkedin = t.linkedin_url
      ? '<a href="'+t.linkedin_url+'" target="_blank" style="color:var(--ydark);">'+t.linkedin_url+'</a>'
      : null;

    // Build a rich profile card at top (like the screenshot reference)
    var photoUrl = t.profile_photo_url ? t.profile_photo_url.split('?')[0] : null;
    var bigPhoto =
      '<div style="grid-column:1/-1;background:var(--g50);border:1px solid var(--g200);border-radius:14px;padding:20px;display:flex;align-items:flex-start;gap:20px;flex-wrap:wrap;">' +
        // Photo + upload controls column
        '<div style="display:flex;flex-direction:column;align-items:center;gap:8px;">' +
          '<div style="position:relative;display:inline-flex;">' +
            (photoUrl
              ? '<img src="'+photoUrl+'" style="width:90px;height:90px;border-radius:50%;object-fit:cover;border:3px solid var(--g200);flex-shrink:0;cursor:zoom-in;" onclick="(function(u){var o=document.createElement(\'div\');o.style=\'position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:9999;display:flex;align-items:center;justify-content:center;cursor:zoom-out;\';o.onclick=function(){document.body.removeChild(o);};var i=document.createElement(\'img\');i.src=u;i.style=\'max-width:90vw;max-height:90vh;border-radius:12px;box-shadow:0 8px 40px rgba(0,0,0,.6);\';o.appendChild(i);document.body.appendChild(o);})(\''+photoUrl+'\')" title="Click to enlarge" loading="eager" fetchpriority="high"/>'
              : photoImg(t.profile_photo_url, 90, 'border:3px solid var(--g200);flex-shrink:0;', t.full_name)) +
            '<label title="Change photo" style="position:absolute;bottom:0;right:0;background:var(--yellow);border-radius:50%;width:26px;height:26px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.2);">'+
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#080808" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>'+
              '<input type="file" accept="image/*" style="position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;" onchange="uploadTutorPhoto(event,\''+t.id+'\')"/>'+
            '</label>'+
          '</div>'+
          '<div style="font-size:10px;color:var(--g400);text-align:center;max-width:90px;line-height:1.4;">Click photo to enlarge &middot; camera to change</div>'+
        '</div>'+
        // Info column
        '<div style="flex:1;min-width:160px;">' +
          '<div style="font-size:17px;font-weight:800;color:var(--black);">'+t.full_name+'</div>'+
          '<div style="font-size:12px;color:var(--g400);margin-top:3px;">'+(t.email||'')+'</div>'+
          '<div style="display:flex;align-items:center;gap:8px;margin-top:10px;flex-wrap:wrap;">'+badge(t.status)+
            (t.gender ? '<span style="font-size:11px;background:var(--ypale);color:var(--ydark);padding:2px 10px;border-radius:20px;font-weight:600;text-transform:capitalize;">'+t.gender+'</span>' : '')+
          '</div>'+
          '<div style="margin-top:8px;font-size:12px;color:var(--g600);">&#128205; '+(t.lga ? t.lga+', ':'')+(t.state||'Location unknown')+'</div>'+
          (t.hourly_rate ? '<div style="margin-top:6px;font-size:12px;font-weight:700;color:var(--ydark);">&#8358;'+parseFloat(t.hourly_rate).toLocaleString()+'<span style="font-weight:400;color:var(--g400);"> / month</span></div>' : '')+
        '</div>'+
      '</div>';
    document.getElementById('tdm-profile-grid').innerHTML =
      bigPhoto +
      tdmInfoBox('Full Name', t.full_name) +
      tdmInfoBox('Gender', t.gender) +
      tdmInfoBox('Phone', t.phone) +
      tdmInfoBox('Email', t.email) +
      tdmInfoBox('State', t.state) +
      tdmInfoBox('LGA', t.lga) +
      tdmInfoBox('Address', t.address) +
      tdmInfoBox('Degree', t.degree) +
      tdmInfoBox('Institution', t.institution) +
      tdmInfoBox('Qualifications', t.qualifications) +
      tdmInfoBox('Subjects', subj) +
      tdmInfoBox('Class Levels', levels) +
      tdmInfoBox('Hourly Rate', t.hourly_rate ? '&#8358;'+parseFloat(t.hourly_rate).toLocaleString() : null) +
      tdmInfoBox('LinkedIn', linkedin) +
      tdmInfoBox('Applied', dt(t.created_at)) +
      '<div style="background:var(--g50);border-radius:8px;padding:10px 14px;grid-column:1/-1;">'+
        '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Application Notes</div>'+
        '<div style="font-size:13px;line-height:1.7;">'+(t.application_notes||'&mdash;')+'</div>'+
      '</div>'+
      (t.id_document_url
        ? '<div style="background:var(--white);border:1.5px solid rgba(212,168,0,.4);border-radius:10px;padding:14px 16px;grid-column:1/-1;display:flex;align-items:center;gap:14px;flex-wrap:wrap;">'+
            '<div style="font-size:28px;">&#129450;</div>'+
            '<div style="flex:1;min-width:120px;">'+
              '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Identity Document</div>'+
              '<div style="font-size:14px;font-weight:700;">'+(t.id_document_type||'Document submitted')+'</div>'+
              (t.id_document_number ? '<div style="font-size:12px;color:var(--g600);margin-top:3px;">Doc Ref: <strong>'+t.id_document_number+'</strong></div>' : '')+
              '<div style="font-size:12px;color:var(--g400);margin-top:2px;">Submitted by tutor at application</div>'+
            '</div>'+
            '<a href="#" onclick="hpsOpenPrivate(\''+t.id_document_url+'\');return false;" style="display:inline-flex;align-items:center;gap:6px;background:var(--yellow);color:var(--black);font-weight:700;font-size:13px;padding:9px 18px;border-radius:9px;text-decoration:none;white-space:nowrap;">&#128065; View Document</a>'+
          '</div>'
        : (t.id_document_number
          ? '<div style="background:var(--g50);border:1px solid var(--g200);border-radius:8px;padding:12px 16px;grid-column:1/-1;font-size:13px;color:var(--g600);">'+
              '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Identity Document</div>'+
              '<div style="font-size:14px;font-weight:700;color:var(--black);">'+(t.id_document_type||'Document')+'</div>'+
              '<div style="font-size:12px;margin-top:3px;">Doc Ref: <strong>'+t.id_document_number+'</strong></div>'+
              '<div style="font-size:12px;color:var(--g400);margin-top:2px;">The image was removed from storage after review. Type and number are kept on record.</div>'+
            '</div>'
          : '<div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;padding:12px 16px;grid-column:1/-1;font-size:13px;color:#991B1B;display:flex;align-items:center;gap:8px;">'+
              '<span style="font-size:18px;">&#9888;</span>'+
              '<span><strong>No identity document submitted.</strong> This tutor did not upload an ID during application.</span>'+
            '</div>')
      )+
      '<div style="background:var(--g50);border-radius:8px;padding:10px 14px;grid-column:1/-1;">'+
        '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Admin Notes</div>'+
        '<textarea id="tdm-admin-notes" rows="3" style="width:100%;margin-top:6px;font-size:13px;">'+( t.admin_notes||'')+'</textarea>'+
        '<button class="btn btn-p btn-sm" style="margin-top:8px;" onclick="saveTdmAdminNotes(\''+t.id+'\')">Save Notes</button>'+
      '</div>';

    // --- Account tab ---
    if (t.user_id) {
      var users = await db('hps_users','GET',null,'id=eq.'+t.user_id+'&select=id,email,role,is_active,created_at,last_login');
      var u = (users && users.length > 0) ? users[0] : null;
      document.getElementById('tdm-account-grid').innerHTML = u
        ? '<div style="grid-column:1/-1;background:var(--g50);border-radius:10px;padding:16px;">'+
            '<div style="font-size:11px;font-weight:700;color:var(--g600);text-transform:uppercase;letter-spacing:.5px;margin-bottom:14px;">Login Credentials</div>'+
            '<div class="fr"><label>Login Email</label><input type="email" id="tdm-edit-email" value="'+escHtml(u.email||'')+'" placeholder="Email address"/></div>'+
            '<div class="fr"><label>New Password <span style="font-weight:400;color:var(--g400);">(leave blank to keep current)</span></label><input type="password" id="tdm-edit-pass" placeholder="Min 8 characters"/></div>'+
            '<div class="fr"><label>Confirm New Password</label><input type="password" id="tdm-edit-pass2" placeholder="Repeat new password"/></div>'+
            '<div id="tdm-creds-alert"></div>'+
            '<button class="btn btn-p btn-sm" onclick="saveTdmCredentials(\''+u.id+'\')">Save Login Changes</button>'+
          '</div>'+
          tdmInfoBox('Account Status', u.is_active ? '&#10003; Active' : '&#10007; Deactivated') +
          tdmInfoBox('Account Created', dt(u.created_at)) +
          tdmInfoBox('Last Login', u.last_login ? dt(u.last_login) : 'Never') +
          '<div style="background:#FFF3CD;border:1px solid #FFC107;border-radius:8px;padding:10px 14px;grid-column:1/-1;">'+
            '<div style="font-size:11px;font-weight:700;color:#856404;margin-bottom:4px;">Default Password for New Tutors</div>'+
            '<div style="font-size:12px;color:#333;font-family:monospace;">HPS@Tutor2026</div>'+
          '</div>'
        : '<div style="grid-column:1/-1;color:var(--g400);padding:16px;">No login account linked yet.</div>';
    } else {
      document.getElementById('tdm-account-grid').innerHTML = '<div style="grid-column:1/-1;color:var(--g400);padding:16px;">No login account &mdash; tutor not yet approved.</div>';
    }

  } catch(err) {
    document.getElementById('tdm-profile-grid').innerHTML = '<div style="color:red;padding:16px;">'+err.message+'</div>';
  }
}

async function loadTdmClients(tutorId) {
  var el = document.getElementById('tdm-clients-content');
  el.innerHTML = '<div style="text-align:center;padding:32px;color:var(--g400);">Loading&hellip;</div>';
  try {
    var tutors = await db('hps_tutors','GET',null,'id=eq.'+tutorId+'&select=id');
    if (!tutors || tutors.length === 0) { el.innerHTML = '<div style="color:var(--g400);padding:16px;">Tutor not found.</div>'; return; }

    var engs = await db('hps_engagements','GET',null,
      'tutor_id=eq.'+tutorId+'&select=id,status,monthly_fee,start_date,zoom_link,parent_confirmed,hps_parents(hps_users(full_name,email,phone)),hps_tutor_requests(id,subjects,total_learners,learner_details,special_notes)');
    if (!engs || engs.length === 0) { el.innerHTML = '<div class="al al-i">No clients assigned yet.</div>'; return; }

    el.innerHTML = engs.map(function(e) {
      var p  = (e.hps_parents && e.hps_parents.hps_users) || {};
      var ti = deriveEngagementTier(e.hps_tutor_requests || {});
      return '<div class="card" style="margin-bottom:16px;">' +
        '<div class="fxb" style="margin-bottom:10px;">' +
          '<div style="font-weight:700;font-size:14px;">'+(p.full_name||'Unknown Parent')+' &nbsp;'+tierBadgeHTML(ti.tier,'sm')+'</div>' +
          badge(e.status) +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;">' +
          tdmInfoBox('Plan', '<strong>'+ti.label+'</strong> <span style="color:var(--g400);font-size:11px;">('+ti.sla+'h SLA)</span>') +
          tdmInfoBox('Parent Email', p.email) +
          tdmInfoBox('Parent Phone', p.phone) +
          tdmInfoBox('Monthly Fee', e.monthly_fee ? '&#8358;'+parseFloat(e.monthly_fee).toLocaleString() : null) +
          tdmInfoBox('Start Date', dt(e.start_date)) +
          tdmInfoBox('Parent Confirmed', e.parent_confirmed ? 'Yes' : 'No') +
          tdmInfoBox('Zoom Link', e.zoom_link ? '<a href="'+e.zoom_link+'" target="_blank" style="color:var(--ydark);">Open Link</a>' : null) +
        '</div>' +
      '</div>';
    }).join('');
  } catch(err) { el.innerHTML = '<div class="al al-e">'+err.message+'</div>'; }
}

async function loadTdmSessions(tutorId) {
  var el = document.getElementById('tdm-sessions-content');
  el.innerHTML = '<div style="text-align:center;padding:32px;color:var(--g400);">Loading&hellip;</div>';
  try {
    var engs = await db('hps_engagements','GET',null,'tutor_id=eq.'+tutorId+'&select=id');
    if (!engs || engs.length === 0) { el.innerHTML = '<div class="al al-i">No engagements &mdash; no sessions yet.</div>'; return; }
    var ids = engs.map(function(e){ return e.id; }).join(',');
    var sessions = await db('hps_sessions','GET',null,
      'engagement_id=in.('+ids+')&order=session_date.desc&limit=50&select=id,session_date,session_time,status,subject,duration_minutes,tutor_notes,notes,hps_engagements(hps_parents(hps_users(full_name)))');
    if (!sessions || sessions.length === 0) { el.innerHTML = '<div class="al al-i">No sessions logged yet.</div>'; return; }

    var html = '<div class="twrap"><table><thead><tr><th>Date</th><th>Time</th><th>Subject</th><th>Duration</th><th>Parent</th><th>Status</th><th>Notes</th></tr></thead><tbody>';
    html += sessions.map(function(s) {
      var parent = (s.hps_engagements && s.hps_engagements.hps_parents && s.hps_engagements.hps_parents.hps_users) || {};
      var notes = (s.tutor_notes || s.notes) ? '<span title="'+(s.tutor_notes||s.notes||'').replace(/"/g,"'")+'" style="cursor:help;color:var(--ydark);">&#128221;</span>' : '&mdash;';
      return '<tr><td>'+dt(s.session_date)+'</td><td>'+(s.session_time||'&mdash;')+'</td><td>'+(s.subject||'&mdash;')+'</td><td>'+(s.duration_minutes ? s.duration_minutes+'m' : '&mdash;')+'</td><td>'+(parent.full_name||'&mdash;')+'</td><td>'+badge(s.status)+'</td><td>'+notes+'</td></tr>';
    }).join('');
    html += '</tbody></table></div>';
    el.innerHTML = html;
  } catch(err) { el.innerHTML = '<div class="al al-e">'+err.message+'</div>'; }
}

async function loadTdmEarnings(tutorId) {
  var el = document.getElementById('tdm-earnings-content');
  el.innerHTML = '<div style="text-align:center;padding:32px;color:var(--g400);">Loading&hellip;</div>';
  try {
    // Get tutor row for running totals
    var tutorRow = await db('hps_tutors','GET',null,'id=eq.'+tutorId+'&select=id,full_name,total_earned,pending_payout');
    var tutorData = tutorRow && tutorRow[0] ? tutorRow[0] : {};

    // Get all payouts for this tutor joined with parent payment for remittance detail
    var payouts = await db('hps_tutor_payouts','GET',null,
      'tutor_id=eq.'+tutorId+'&order=created_at.desc&limit=50&select=id,amount,month_covered,status,created_at,hps_payments(amount,admin_remittance_amount,admin_commission_pct,hps_parents(hps_users(full_name)))');

    var totalEarned  = parseFloat(tutorData.total_earned)||0;
    var pendingPayout = parseFloat(tutorData.pending_payout)||0;
    var processedThisYear = 0;
    var thisYear = new Date().getFullYear().toString();
    (payouts||[]).forEach(function(p){
      if (p.status==='processed' && (p.month_covered||'').includes(thisYear)) processedThisYear += parseFloat(p.amount)||0;
    });

    var html = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:20px;">' +
      '<div style="background:#d4edda;border-radius:10px;padding:16px;text-align:center;">' +
        '<div style="font-size:10px;color:#155724;font-weight:700;text-transform:uppercase;letter-spacing:.5px;">Total Earned</div>' +
        '<div style="font-size:24px;font-weight:900;margin-top:4px;color:#155724;">&#8358;'+totalEarned.toLocaleString()+'</div>' +
      '</div>' +
      '<div style="background:#fff3cd;border-radius:10px;padding:16px;text-align:center;">' +
        '<div style="font-size:10px;color:#856404;font-weight:700;text-transform:uppercase;letter-spacing:.5px;">Awaiting Payout</div>' +
        '<div style="font-size:24px;font-weight:900;margin-top:4px;color:#856404;">&#8358;'+pendingPayout.toLocaleString()+'</div>' +
      '</div>' +
      '<div style="background:#dbeafe;border-radius:10px;padding:16px;text-align:center;">' +
        '<div style="font-size:10px;color:#1e40af;font-weight:700;text-transform:uppercase;letter-spacing:.5px;">Processed '+thisYear+'</div>' +
        '<div style="font-size:24px;font-weight:900;margin-top:4px;color:#1e40af;">&#8358;'+processedThisYear.toLocaleString()+'</div>' +
      '</div>' +
    '</div>';

    if (!payouts || payouts.length === 0) {
      html += '<div class="al al-i">No payout records yet.</div>';
    } else {
      html += '<div class="twrap"><table><thead><tr>' +
        '<th>Month</th><th>Parent Paid</th><th>HPS Kept</th><th>Commission %</th><th>Tutor Net</th><th>Status</th>' +
        '</tr></thead><tbody>';
      html += payouts.map(function(p) {
        var parentAmt  = p.hps_payments ? '&#8358;'+(parseFloat(p.hps_payments.amount)||0).toLocaleString() : '&mdash;';
        var remAmt     = p.hps_payments && p.hps_payments.admin_remittance_amount != null
          ? '&#8358;'+(parseFloat(p.hps_payments.admin_remittance_amount)||0).toLocaleString() : '&mdash;';
        var commPct    = p.hps_payments && p.hps_payments.admin_commission_pct != null
          ? (parseFloat(p.hps_payments.admin_commission_pct)||0)+'%' : '&mdash;';
        var parentName = p.hps_payments && p.hps_payments.hps_parents && p.hps_payments.hps_parents.hps_users
          ? p.hps_payments.hps_parents.hps_users.full_name : '&mdash;';
        var netColor = p.status === 'processed' ? '#155724' : '#856404';
        return '<tr>'+
          '<td>'+(p.month_covered||'&mdash;')+'<div style="font-size:11px;color:var(--g400);">'+parentName+'</div></td>'+
          '<td>'+parentAmt+'</td>'+
          '<td style="color:var(--red);">'+remAmt+'</td>'+
          '<td>'+commPct+'</td>'+
          '<td><strong style="color:'+netColor+';">&#8358;'+(parseFloat(p.amount)||0).toLocaleString()+'</strong></td>'+
          '<td>'+badge(p.status)+'</td>'+
        '</tr>';
      }).join('');
      html += '</tbody></table></div>';
    }
    el.innerHTML = html;
  } catch(err) { el.innerHTML = '<div class="al al-e">'+err.message+'</div>'; }
}

document.addEventListener('keydown', function(e) {
  var w = document.getElementById('adm-wrap');
  if (e.key === 'Enter' && w && !w.classList.contains('gone')) admLogin();
  if (e.key === 'Escape') closeTutorDetail();
});
