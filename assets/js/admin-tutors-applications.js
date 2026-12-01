async function loadAdminTutors(filterState, filterStatus) {
  var tbody = document.getElementById('tutors-tbody');
  var cardsEl = document.getElementById('tutors-cards');
  if (!tbody) return;
  try {
    var qs = 'order=created_at.desc&limit=50&select=id,full_name,subjects,state,lga,gender,status,profile_photo_url,user_id,phone';
    if (filterState) qs += '&state=eq.'+encodeURIComponent(filterState);
    if (filterStatus) qs += '&status=eq.'+encodeURIComponent(filterStatus);
    var rows = await db('hps_tutors','GET',null,qs);
    if (!rows || rows.length === 0) {
      tbody.innerHTML = emptyRow(7,'No tutors yet.');
      if (cardsEl) cardsEl.innerHTML = '<div style="text-align:center;color:var(--g400);padding:24px;">No tutors yet.</div>';
      return;
    }

    function _waPhone(phone) {
      var p = (phone||'').replace(/[^0-9]/g,'');
      if (p.startsWith('0')) p = '234'+p.slice(1);
      return p;
    }
    function _waBtnHtml(phone, name, cls) {
      var p = _waPhone(phone);
      if (p) return '<a href="https://wa.me/'+p+'" target="_blank" title="WhatsApp '+name+'" class="'+(cls||'wa-btn-green')+'"><svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"white\"><path d=\"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z\"/></svg></a>';
      return '<span class="wa-btn-grey" title="No phone on file"><svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"white\"><path d=\"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z\"/></svg></span>';
    }

    // -- Desktop table rows --
    tbody.innerHTML = rows.map(function(t) {
      var subj = (t.subjects||[]).join(', ') || '&mdash;';
      var loc  = [t.lga, t.state].filter(Boolean).join(', ') || '&mdash;';
      var photo = photoImg(t.profile_photo_url, 36, 'border:1.5px solid var(--g200);flex-shrink:0;', t.full_name);
      var isActive = (t.status === 'approved');
      var waBtn = _waBtnHtml(t.phone, t.full_name);
      return '<tr>'+
        '<td style="padding:8px 12px;">'+photo+'</td>'+
        '<td style="font-weight:600;max-width:110px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+t.full_name+'</td>'+
        '<td style="max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+subj+'</td>'+
        '<td>'+loc+'</td>'+
        '<td>'+(t.gender||'&mdash;')+'</td>'+
        '<td>'+badge(t.status)+'</td>'+
        '<td><div style="display:flex;gap:5px;flex-wrap:nowrap;align-items:center;">'+
          waBtn+
          '<button class="btn btn-o btn-sm" style="white-space:nowrap;padding:7px 10px;font-size:11px;" onclick="openTutorDetail(\''+t.id+'\')">View</button>'+
          (t.user_id
            ? (isActive
                ? '<button class="btn btn-sm" style="background:#FEF3C7;color:#92400E;border:none;white-space:nowrap;padding:7px 8px;font-size:11px;" onclick="toggleTutorActive(\''+t.id+'\',\''+t.user_id+'\',false,this)">Deact.</button>'
                : '<button class="btn btn-sm" style="background:#D1FAE5;color:#065F46;border:none;white-space:nowrap;padding:7px 8px;font-size:11px;" onclick="toggleTutorActive(\''+t.id+'\',\''+t.user_id+'\',true,this)">Act.</button>')
            : '')+
          '<button class="btn btn-red btn-sm" style="white-space:nowrap;padding:7px 8px;font-size:11px;" onclick="deleteTutor(\''+t.id+'\',\''+t.user_id+'\',this)">Del</button>'+
        '</div></td>'+
      '</tr>';
    }).join('');

    // -- Mobile cards --
    if (cardsEl) {
      cardsEl.innerHTML = rows.map(function(t) {
        var subj = (t.subjects||[]).join(', ') || '&mdash;';
        var loc  = [t.lga, t.state].filter(Boolean).join(', ') || '&mdash;';
        var photo = photoImg(t.profile_photo_url, 40, 'border:1.5px solid var(--g200);flex-shrink:0;', t.full_name);
        var isActive = (t.status === 'approved');
        var waBtn = _waBtnHtml(t.phone, t.full_name);
        return '<div class="person-card">'+
          '<div class="person-card-top">'+
            photo+
            '<div style="flex:1;min-width:0;">'+
              '<div class="person-card-name">'+t.full_name+'</div>'+
              '<div class="person-card-meta">'+loc+' &middot; '+(t.gender||'&mdash;')+'</div>'+
            '</div>'+
            badge(t.status)+
          '</div>'+
          '<div class="person-card-row">'+
            '<span style="font-size:11px;color:var(--g600);background:var(--g50);border:1px solid var(--g200);border-radius:20px;padding:3px 10px;">&#128218; '+subj+'</span>'+
          '</div>'+
          '<div class="person-card-actions">'+
            waBtn+
            '<button class="btn btn-o btn-sm" style="flex:1;" onclick="openTutorDetail(\''+t.id+'\')">View / Edit</button>'+
            (t.user_id
              ? (isActive
                  ? '<button class="btn btn-sm" style="background:#FEF3C7;color:#92400E;border:none;flex:1;" onclick="toggleTutorActive(\''+t.id+'\',\''+t.user_id+'\',false,this)">Deactivate</button>'
                  : '<button class="btn btn-sm" style="background:#D1FAE5;color:#065F46;border:none;flex:1;" onclick="toggleTutorActive(\''+t.id+'\',\''+t.user_id+'\',true,this)">Activate</button>')
              : '')+
            '<button class="btn btn-red btn-sm" style="flex:1;" onclick="deleteTutor(\''+t.id+'\',\''+t.user_id+'\',this)">Delete</button>'+
          '</div>'+
        '</div>';
      }).join('');
    }

  } catch(err) {
    tbody.innerHTML = emptyRow(7, err.message);
    if (cardsEl) cardsEl.innerHTML = '<div class="al al-e">'+err.message+'</div>';
  }
}
function filterTutors(val) {
  var rows = document.querySelectorAll('#tutors-tbody tr');
  rows.forEach(function(r){ r.style.display = r.textContent.toLowerCase().includes(val.toLowerCase())?'':'none'; });
}
function filterByState(val) { loadAdminTutors(val); }
function filterByTutorStatus(val) { loadAdminTutors('', val); }

async function toggleTutorActive(tutorId, userId, makeActive, btn) {
  btn.textContent = '...'; btn.disabled = true;
  try {
    // hps_tutors has no is_active column &mdash; control access via hps_users.is_active only
    // Also update hps_tutors.status so the badge reflects the state correctly
    var newStatus = makeActive ? 'approved' : 'pending';
    await db('hps_tutors?id=eq.'+tutorId,'PATCH',{ status: newStatus });
    if (userId) await db('rpc/hps_set_user_active','POST',{ p_admin_user_id: currentUser.id, p_target_user_id: userId, p_active: makeActive });
    await loadAdminTutors();
    if (_tdmTutorId === tutorId) openTutorDetail(tutorId);
  } catch(err) {
    btn.textContent = makeActive ? 'Activate' : 'Deactivate';
    btn.disabled = false;
    alert('Error: ' + err.message);
  }
}

async function deleteTutor(tutorId, userId, btn) {
  if (!confirm('Permanently delete this tutor? All their sessions, engagements and earnings records will also be removed. This cannot be undone.')) return;
  btn.textContent = '...'; btn.disabled = true;
  try {
    // Delete dependent records first to avoid FK violations
    await db('hps_tutor_availability?tutor_id=eq.'+tutorId,'DELETE',null);
    await db('hps_sessions?engagement_id=in.(select id from hps_engagements where tutor_id=eq.'+tutorId+')','DELETE',null).catch(function(){});
    await db('hps_tutor_payouts?tutor_id=eq.'+tutorId,'DELETE',null);
    await db('hps_tutor_matches?tutor_id=eq.'+tutorId,'DELETE',null);
    await db('hps_engagements?tutor_id=eq.'+tutorId,'DELETE',null);
    await db('hps_tutors?id=eq.'+tutorId,'DELETE',null);
    if (userId) await db('hps_users?id=eq.'+userId,'DELETE',null).catch(function(){});
    btn.closest('tr').remove();
    loadAdminDashboard().catch(function(){});
  } catch(err) { btn.textContent='Delete'; btn.disabled=false; alert('Delete failed: '+err.message); }
}
function filterByTutorStatus(val) { loadAdminTutors('', val); }

async function loadAdminApplications() {
  var container = document.getElementById('admin-apps-container'); if (!container) return;
  try {
    var rows = await db('hps_tutors','GET',null,'status=eq.pending&order=created_at.desc&select=id,full_name,email,phone,degree,subjects,class_levels,state,lga,gender,application_notes,linkedin_url,profile_photo_url,id_document_url,id_document_type,id_document_number,created_at');
    if (!rows || rows.length === 0) { container.innerHTML = '<div class="al al-i">No pending applications.</div>'; return; }
    container.innerHTML = '<div style="display:flex;flex-direction:column;gap:8px;">' +
      rows.map(function(a) {
        var subj   = (a.subjects||[]).join(', ') || '&mdash;';
        var levels = (a.class_levels||[]).join(', ') || '&mdash;';
        var linkedin = a.linkedin_url
          ? '<a href="'+a.linkedin_url+'" target="_blank" style="color:var(--ydark);word-break:break-all;">'+a.linkedin_url+'</a>'
          : '<span style="color:var(--g400);">Not provided</span>';
        var photoHtml = photoImg(a.profile_photo_url, 56, 'border:2px solid var(--g200);flex-shrink:0;', a.full_name);
        var created = a.created_at ? a.created_at.substring(0,10) : '&mdash;';
        return '<div style="border:1px solid var(--g200);border-radius:12px;overflow:hidden;">' +
          '<div style="display:flex;align-items:center;gap:12px;padding:14px 18px;cursor:pointer;background:var(--white);user-select:none;" onclick="toggleApp(\'app-body-'+a.id+'\')" id="app-hdr-'+a.id+'">' +
            photoHtml +
            '<div style="flex:1;min-width:0;">' +
              '<div style="font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+a.full_name+'</div>' +
              '<div style="font-size:12px;color:var(--g400);margin-top:2px;">'+(a.gender||'')+' &middot; '+(a.state||'')+', '+(a.lga||'')+' &middot; '+created+'</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">' +
              '<span class="bdg bdg-y" style="font-size:11px;">Pending</span>' +
              '<span style="font-size:18px;color:var(--g400);transition:transform .2s;" id="app-chevron-'+a.id+'">&rsaquo;</span>' +
            '</div>' +
          '</div>' +
          '<div id="app-body-'+a.id+'" style="display:none;border-top:1px solid var(--g100);padding:18px;background:var(--g50);">' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:14px;">' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;"><div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Email</div><div style="font-size:13px;">'+a.email+'</div></div>' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;"><div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Phone</div><div style="font-size:13px;">'+(a.phone||'&mdash;')+'</div></div>' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;"><div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Qualification</div><div style="font-size:13px;">'+(a.degree||'&mdash;')+'</div></div>' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;"><div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Subjects</div><div style="font-size:13px;">'+subj+'</div></div>' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;"><div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Class Levels</div><div style="font-size:13px;">'+levels+'</div></div>' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;"><div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">LinkedIn</div><div style="font-size:13px;">'+linkedin+'</div></div>' +
            '</div>' +
            (a.id_document_url
              ? '<div style="background:var(--white);border:1px solid rgba(212,168,0,.3);border-radius:8px;padding:12px 14px;margin-bottom:14px;display:flex;align-items:center;gap:12px;">' +
                  '<div style="font-size:22px;">&#129450;</div>' +
                  '<div style="flex:1;min-width:0;">' +
                    '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px;">Identity Document</div>' +
                    '<div style="font-size:13px;font-weight:600;">'+(a.id_document_type||'Document uploaded')+'</div>' +
                    (a.id_document_number ? '<div style="font-size:11px;color:var(--g600);margin-top:2px;letter-spacing:.3px;">Ref: <strong>'+a.id_document_number+'</strong></div>' : '') +
                  '</div>' +
                  '<a href="#" onclick="hpsOpenPrivate(\''+a.id_document_url+'\');return false;" style="display:inline-flex;align-items:center;gap:5px;background:var(--ypale);color:var(--ydark);font-weight:700;font-size:12px;padding:7px 14px;border-radius:8px;text-decoration:none;border:1px solid rgba(212,168,0,.3);white-space:nowrap;">&#128065; View ID</a>' +
                '</div>'
              : '<div style="background:#FEE2E2;border-radius:8px;padding:10px 14px;margin-bottom:14px;font-size:12px;color:#991B1B;">&#9888; No identity document submitted</div>') +
            '<div style="font-size:11px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px;">Notes</div>' +
            '<div style="font-size:13px;color:var(--g600);line-height:1.7;margin-bottom:16px;">'+(a.application_notes||'No additional notes.')+'</div>' +
            '<div class="flex" id="app-btns-'+a.id+'">' +
              '<button class="btn btn-grn btn-sm" onclick="approveApp(\'' + a.id + '\', this)">Approve</button>' +
              '<button class="btn btn-red btn-sm" onclick="rejectApp(\'' + a.id + '\', this)">Reject</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>';
  } catch(err) { container.innerHTML = '<div class="al al-e">'+err.message+'</div>'; }
}

function toggleApp(bodyId) {
  var body = document.getElementById(bodyId);
  if (!body) return;
  var appId = bodyId.replace('app-body-','');
  var chevron = document.getElementById('app-chevron-'+appId);
  var open = body.style.display === 'none';
  body.style.display = open ? 'block' : 'none';
  if (chevron) chevron.style.transform = open ? 'rotate(90deg)' : '';
}


async function approveApp(tutorId, btn) {
  btn.textContent = '...'; btn.disabled = true;
  // capture tutor email before approving
  var _preApprove = null;
  try { _preApprove = await db('hps_tutors','GET',null,'id=eq.'+tutorId+'&select=email,full_name'); } catch(e){}
  try {
    // 1. Fetch tutor details
    var tutors = await db('hps_tutors','GET',null,'id=eq.'+tutorId+'&select=id,full_name,email,phone,user_id');
    if (!tutors || tutors.length === 0) throw new Error('Tutor not found.');
    var tutor = tutors[0];

    var defaultPassword = 'HPS@Tutor2026';
    var loginEmail = tutor.email;

    // 2. Create hps_users login if not already linked
    if (!tutor.user_id) {
      // Check if email already exists in hps_users
      var existing = await db('hps_users','GET',null,'email=eq.'+encodeURIComponent(loginEmail)+'&select=id');
      var userId;
      if (existing && existing.length > 0) {
        userId = existing[0].id;
      } else {
        var hash = await sha256(defaultPassword);
        var newUsers = await db('hps_users','POST',{
          email: loginEmail,
          role: 'tutor',
          full_name: tutor.full_name,
          phone: tutor.phone || null,
          password_hash: hash,
          is_active: true
        });
        userId = newUsers[0].id;
      }
      // 3. Link user_id back to hps_tutors
      await db('hps_tutors?id=eq.'+tutorId,'PATCH',{
        status: 'approved',
        approved_at: new Date().toISOString(),
        user_id: userId
      });
    } else {
      await db('hps_tutors?id=eq.'+tutorId,'PATCH',{ status:'approved', approved_at: new Date().toISOString() });
    }

    // 4. Notify tutor (if user_id was created/exists)
    var linkedTutor = await db('hps_tutors','GET',null,'id=eq.'+tutorId+'&select=user_id');
    if (linkedTutor && linkedTutor[0] && linkedTutor[0].user_id) {
      await db('hps_notifications','POST',{
        user_id: linkedTutor[0].user_id,
        title: 'Application Approved!',
        message: 'Congratulations! Your application has been approved. You can now log in with your email and the default password: ' + defaultPassword + '. Please change it after first login.'
      });
    }

    var waMsg = encodeURIComponent(
      'Hello ' + tutor.full_name.split(' ')[0] + '! \uD83C\uDF89\n\n' +
      'Congratulations! Your application to Home Prep School has been APPROVED.\n\n' +
      '\uD83D\uDCE7 Login Email: ' + loginEmail + '\n' +
      '\uD83D\uDD11 Default Password: ' + defaultPassword + '\n' +
      '\uD83C\uDF10 Portal Link: https://homeprepschool.com\n\n' +
      'Please log in and change your password immediately from your Profile page.\n\n' +
      'Welcome to the HPS family! \uD83C\uDFEB'
    );
    var waPhone = (tutor.phone||'').replace(/[^0-9]/g,'');
    if (waPhone.startsWith('0')) waPhone = '234' + waPhone.slice(1);
    var waUrl = 'https://wa.me/' + (waPhone||'') + '?text=' + waMsg;
    document.getElementById('app-btns-'+tutorId).innerHTML =
      '<div style="font-size:12px;line-height:1.8;">' +
        '<span class="bdg bdg-g" style="padding:6px 12px;display:block;margin-bottom:6px;">\u2705 Approved</span>' +
        '<span style="color:var(--g600);">Login: <strong>'+loginEmail+'</strong><br>Default password: <strong>'+defaultPassword+'</strong></span>' +
        '<div style="margin-top:10px;">' +
          '<a href="'+waUrl+'" target="_blank" style="display:inline-flex;align-items:center;gap:7px;background:#25D366;color:#fff;font-weight:700;font-size:12px;padding:8px 14px;border-radius:8px;text-decoration:none;">' +
            '<svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"white\"><path d=\"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z\"/></svg>' +
            'Send WhatsApp' +
          '</a>' +
        '</div>' +
      '</div>';
    loadAdminDashboard();
    // Send approval email with one-time magic link
    if (_preApprove && _preApprove[0] && linkedTutor && linkedTutor[0] && linkedTutor[0].user_id) {
      generateMagicLink(linkedTutor[0].user_id, _preApprove[0].email, 'tutor', _preApprove[0].full_name).then(function(magicLink) {
        return emailTutorApproved(_preApprove[0].email, _preApprove[0].full_name, magicLink);
      }).catch(function(){});
    } else if (_preApprove && _preApprove[0]) {
      emailTutorApproved(_preApprove[0].email, _preApprove[0].full_name).catch(function(){});
    }
  } catch(err) { btn.textContent='Approve'; btn.disabled=false; alert('Error: '+err.message); }
}
async function rejectApp(tutorId, btn) {
  btn.textContent = '...'; btn.disabled = true;
  try {
    await db('hps_tutors?id=eq.'+tutorId,'PATCH',{ status:'rejected' });
    document.getElementById('app-btns-'+tutorId).innerHTML = '<span class="bdg bdg-r" style="padding:6px 12px;">Rejected</span>';
    loadAdminDashboard();
  } catch(err) { btn.textContent='Reject'; btn.disabled=false; alert('Error: '+err.message); }
}
