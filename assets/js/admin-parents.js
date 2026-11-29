// ================================================================
// NEW: goToLoginAfterReg &mdash; after registration, go to login tab
// ================================================================
function goToLoginAfterReg() {
  var regEmail = document.getElementById('reg-email') ? document.getElementById('reg-email').value : '';
  document.getElementById('reg-success').classList.add('hidden');
  document.getElementById('form-register').classList.add('hidden');
  document.getElementById('form-login').classList.remove('hidden');
  document.getElementById('tab-login').classList.add('active');
  document.getElementById('tab-reg').classList.remove('active');
  document.getElementById('auth-alert').innerHTML = '';
  if (regEmail) {
    var loginEmailEl = document.getElementById('login-email');
    if (loginEmailEl) loginEmailEl.value = regEmail;
  }
  // Clear session so they must actually log in
  currentUser = null; currentSession = null;
  localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
}

// ================================================================
// NEW: loadAdminParents (updated &mdash; with Edit/Delete + mobile cards)
// ================================================================
async function loadAdminParents() {
  var tbody = document.getElementById('admin-parents-tbody');
  if (!tbody) return;

  function _waPhone(phone) {
    var p = (phone||'').replace(/[^0-9]/g,'');
    if (p.startsWith('0')) p = '234'+p.slice(1);
    return p;
  }
  function _waBtnHtml(phone, name) {
    var p = _waPhone(phone);
    if (p) return '<a href="https://wa.me/'+p+'" target="_blank" title="WhatsApp '+name+'" class="wa-btn-green"><svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"white\"><path d=\"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z\"/></svg></a>';
    return '<span class="wa-btn-grey" title="No phone on file"><svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"var(--g400)\"><path d=\"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z\"/></svg></span>';
  }

  try {
    var rows = await db('hps_parents','GET',null,
      'order=created_at.desc&limit=200&select=id,state,created_at,user_id,hps_users(id,full_name,email,is_active,phone),hps_engagements(id,status,monthly_fee,hps_tutor_requests(id,subjects,total_learners,learner_details,special_notes))');
    var summary = document.getElementById('admin-parents-summary');
    if (summary) {
      var total   = rows ? rows.length : 0;
      var active  = rows ? rows.filter(function(p){return p.hps_users && p.hps_users.is_active;}).length : 0;
      var inactive = total - active;
      summary.innerHTML =
        '<div style="background:var(--ypale);border:1px solid rgba(212,168,0,.3);border-radius:10px;padding:12px 20px;display:flex;align-items:center;gap:8px;">'+
          '<span style="font-size:22px;font-weight:900;font-family:var(--fd);color:var(--ydark);">'+total+'</span>'+
          '<span style="font-size:12px;color:var(--g600);font-weight:600;">Total Parents</span>'+
        '</div>'+
        '<div style="background:#D1FAE5;border:1px solid #A7F3D0;border-radius:10px;padding:12px 20px;display:flex;align-items:center;gap:8px;">'+
          '<span style="font-size:22px;font-weight:900;font-family:var(--fd);color:#065F46;">'+active+'</span>'+
          '<span style="font-size:12px;color:#065F46;font-weight:600;">Active</span>'+
        '</div>'+
        '<div style="background:#FEE2E2;border:1px solid #FECACA;border-radius:10px;padding:12px 20px;display:flex;align-items:center;gap:8px;">'+
          '<span style="font-size:22px;font-weight:900;font-family:var(--fd);color:#991B1B;">'+inactive+'</span>'+
          '<span style="font-size:12px;color:#991B1B;font-weight:600;">Inactive</span>'+
        '</div>';
    }
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(8,'No parents registered yet.'); return; }

    var cardsEl = document.getElementById('parents-cards');

    tbody.innerHTML = rows.map(function(p, i) {
      var u = p.hps_users || {};
      var uid = u.id || p.user_id || '';

      var planCell = '<span style="color:var(--g400);font-size:11px;">No plan</span>';
      var engs = Array.isArray(p.hps_engagements) ? p.hps_engagements : [];
      var activeEng = null;
      for (var k=0;k<engs.length;k++){ if (engs[k] && engs[k].status === 'active') { activeEng = engs[k]; break; } }
      if (!activeEng && engs.length) activeEng = engs[0];
      if (activeEng) {
        var req = activeEng.hps_tutor_requests || null;
        var ti  = deriveEngagementTier(req || {});
        var feeStr = (typeof activeEng.monthly_fee === 'number' && activeEng.monthly_fee > 0)
          ? '<div style="font-family:var(--fd);font-weight:700;color:var(--ydark);font-size:11px;">\u20a6'+activeEng.monthly_fee.toLocaleString()+'</div>' : '';
        planCell = tierBadgeHTML(ti.tier,'sm') + feeStr;
      }

      var waBtn = _waBtnHtml(u.phone, u.full_name||'parent');

      return '<tr>' +
        '<td style="color:var(--g400);font-weight:700;font-size:12px;">'+(i+1)+'</td>' +
        '<td style="font-weight:600;max-width:100px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+(u.full_name||'&mdash;')+'</td>' +
        '<td style="max-width:130px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+(u.email||'&mdash;')+'</td>' +
        '<td>'+(p.state||'&mdash;')+'</td>' +
        '<td>'+dt(p.created_at)+'</td>' +
        '<td>'+badge(u.is_active?'active':'inactive')+'</td>' +
        '<td>'+planCell+'</td>' +
        '<td><div style="display:flex;gap:5px;align-items:center;flex-wrap:nowrap;">' +
          waBtn+
          '<button class="btn btn-o btn-sm" style="white-space:nowrap;padding:7px 10px;font-size:11px;" onclick="editParent(\''+uid+'\',\''+p.id+'\',this)">Edit</button>' +
          '<button class="btn btn-red btn-sm" style="white-space:nowrap;padding:7px 8px;font-size:11px;" onclick="deleteParent(\''+uid+'\',\''+p.id+'\',this)">Del</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    // Mobile cards
    if (cardsEl) {
      cardsEl.innerHTML = rows.map(function(p, i) {
        var u = p.hps_users || {};
        var uid = u.id || p.user_id || '';
        var planCell = '&mdash;';
        var engs = Array.isArray(p.hps_engagements) ? p.hps_engagements : [];
        var activeEng = null;
        for (var k=0;k<engs.length;k++){ if (engs[k] && engs[k].status === 'active') { activeEng = engs[k]; break; } }
        if (!activeEng && engs.length) activeEng = engs[0];
        if (activeEng) {
          var req = activeEng.hps_tutor_requests || null;
          var ti  = deriveEngagementTier(req || {});
          planCell = tierBadgeHTML(ti.tier,'sm');
          if (typeof activeEng.monthly_fee === 'number' && activeEng.monthly_fee > 0)
            planCell += ' <strong style="font-size:11px;color:var(--ydark);">\u20a6'+activeEng.monthly_fee.toLocaleString()+'</strong>';
        }
        var waBtn = _waBtnHtml(u.phone, u.full_name||'parent');
        return '<div class="person-card">'+
          '<div class="person-card-top">'+
            '<div style="width:36px;height:36px;border-radius:50%;background:var(--ypale);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;color:var(--ydark);flex-shrink:0;">'+(u.full_name||'?')[0].toUpperCase()+'</div>'+
            '<div style="flex:1;min-width:0;">'+
              '<div class="person-card-name">'+(u.full_name||'&mdash;')+'</div>'+
              '<div class="person-card-meta">'+(u.email||'&mdash;')+'</div>'+
              '<div class="person-card-meta">'+(p.state||'&mdash;')+' &middot; Joined '+dt(p.created_at)+'</div>'+
            '</div>'+
            badge(u.is_active?'active':'inactive')+
          '</div>'+
          '<div class="person-card-row" style="margin-bottom:0;">'+
            '<span style="font-size:11px;color:var(--g600);">Plan: </span>'+planCell+
          '</div>'+
          '<div class="person-card-actions">'+
            waBtn+
            '<button class="btn btn-o btn-sm" style="flex:1;" onclick="editParent(\''+uid+'\',\''+p.id+'\',this)">Edit</button>'+
            '<button class="btn btn-red btn-sm" style="flex:1;" onclick="deleteParent(\''+uid+'\',\''+p.id+'\',this)">Delete</button>'+
          '</div>'+
        '</div>';
      }).join('');
    }

  } catch(err) { tbody.innerHTML = emptyRow(8, err.message); }
}

async function deleteParent(userId, parentId, btn) {
  if (!confirm('Are you sure you want to delete this parent account? This cannot be undone.')) return;
  btn.textContent = '...'; btn.disabled = true;
  try {
    if (parentId) await db('hps_parents?id=eq.'+parentId,'DELETE',null);
    if (userId)   await db('hps_users?id=eq.'+userId,'DELETE',null);
    btn.closest('tr').remove();
    loadAdminDashboard().catch(function(){});
  } catch(err) { btn.textContent='Delete'; btn.disabled=false; alert('Delete failed: '+err.message); }
}

async function editParent(userId, parentId, btn) {
  // Read current values from data attributes set at render time, falling back to DOM
  var row = btn.closest('tr');
  var isCard = !row;
  var card = isCard ? btn.closest('.person-card') : null;

  // Get current values
  var curName, curEmail, curState;
  if (isCard) {
    curName  = card.querySelector('.person-card-name')  ? card.querySelector('.person-card-name').textContent.trim()  : '';
    curEmail = card.querySelector('.person-card-meta')  ? card.querySelector('.person-card-meta').textContent.trim()  : '';
    curState = '';
  } else {
    // Table: col0=#, col1=name, col2=email, col3=state
    var cells = row.cells;
    curName  = cells[1] ? cells[1].textContent.trim() : '';
    curEmail = cells[2] ? cells[2].textContent.trim() : '';
    curState = cells[3] ? cells[3].textContent.trim() : '';
    // Strip &mdash; fallback
    if (curName  === '\u2014' || curName  === '&mdash;') curName  = '';
    if (curEmail === '\u2014' || curEmail === '&mdash;') curEmail = '';
    if (curState === '\u2014' || curState === '&mdash;') curState = '';
  }

  var newName  = prompt('Full name:', curName);
  if (newName === null) return;
  var newEmail = prompt('Email address:', curEmail);
  if (newEmail === null) return;
  var newState = prompt('State:', curState);
  if (newState === null) return;

  btn.textContent = '...'; btn.disabled = true;
  try {
    if (userId)   await db('rpc/hps_admin_update_user','POST',{ p_admin_user_id: currentUser.id, p_target_user_id: userId, p_full_name: newName.trim(), p_email: newEmail.trim() });
    if (parentId) await db('hps_parents?id=eq.'+parentId,'PATCH',{ state: newState.trim() });

    // Update DOM
    if (isCard) {
      if (card.querySelector('.person-card-name')) card.querySelector('.person-card-name').textContent = newName.trim();
      var metas = card.querySelectorAll('.person-card-meta');
      if (metas[0]) metas[0].textContent = newEmail.trim();
      if (metas[1]) metas[1].textContent = newState.trim() + ' \u00b7 ' + (metas[1].textContent.split('\u00b7')[1]||'').trim();
    } else {
      var cells = row.cells;
      if (cells[1]) cells[1].textContent = newName.trim();
      if (cells[2]) cells[2].textContent = newEmail.trim();
      if (cells[3]) cells[3].textContent = newState.trim();
    }
    btn.textContent = 'Edit'; btn.disabled = false;
    showToast(newName.trim() + ' updated successfully.', 'success');
  } catch(err) { btn.textContent='Edit'; btn.disabled=false; alert('Edit failed: '+err.message); }
}
