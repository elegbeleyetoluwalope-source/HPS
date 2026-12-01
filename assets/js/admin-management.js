async function loadAdminParents() {
  var tbody = document.getElementById('admin-parents-tbody'); if (!tbody) return;
  try {
    var rows = await db('hps_parents','GET',null,'order=created_at.desc&limit=200&select=id,state,lga,created_at,user_id,profile_photo_url,hps_users(id,full_name,email,is_active,profile_photo_url)');
    var summary = document.getElementById('admin-parents-summary');
    if (summary) {
      var total = rows ? rows.length : 0;
      var active = rows ? rows.filter(function(p){return p.hps_users && p.hps_users.is_active;}).length : 0;
      var inactive = total - active;
      summary.innerHTML =
        '<div style="background:var(--ypale);border:1px solid rgba(212,168,0,.3);border-radius:10px;padding:12px 20px;display:flex;align-items:center;gap:8px;">' +
          '<span style="font-size:22px;font-weight:900;font-family:var(--fd);color:var(--ydark);">' + total + '</span>' +
          '<span style="font-size:12px;color:var(--g600);font-weight:600;">Total Parents</span>' +
        '</div>' +
        '<div style="background:#D1FAE5;border:1px solid #A7F3D0;border-radius:10px;padding:12px 20px;display:flex;align-items:center;gap:8px;">' +
          '<span style="font-size:22px;font-weight:900;font-family:var(--fd);color:#065F46;">' + active + '</span>' +
          '<span style="font-size:12px;color:#065F46;font-weight:600;">Active</span>' +
        '</div>' +
        '<div style="background:#FEE2E2;border:1px solid #FECACA;border-radius:10px;padding:12px 20px;display:flex;align-items:center;gap:8px;">' +
          '<span style="font-size:22px;font-weight:900;font-family:var(--fd);color:#991B1B;">' + inactive + '</span>' +
          '<span style="font-size:12px;color:#991B1B;font-weight:600;">Inactive</span>' +
        '</div>';
    }
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(7,'No parents registered yet.'); return; }
    tbody.innerHTML = rows.map(function(p) {
      var u = p.hps_users || {};
      var uid = u.id || p.user_id || '';
      var q = "'";
      // Photo: parent-level first, user-level fallback, then initials
      var photoUrl = p.profile_photo_url || u.profile_photo_url || null;
      var avatar = parentPhotoImg(photoUrl, 36, 'border:1.5px solid var(--g200);flex-shrink:0;', u.full_name||'?');
      var loc = [p.lga, p.state].filter(Boolean).join(', ') || '—';
      return '<tr>' +
        '<td style="padding:8px 12px;">' + avatar + '</td>' +
        '<td style="font-weight:600;">' + (u.full_name||'—') + '</td>' +
        '<td>' + (u.email||'—') + '</td>' +
        '<td>' + loc + '</td>' +
        '<td>' + dt(p.created_at) + '</td>' +
        '<td>' + badge(u.is_active?'active':'inactive') + '</td>' +
        '<td><div style="display:flex;gap:6px;">' +
          '<button class="btn btn-o btn-sm" onclick="editParent(' + q+uid+q + ',' + q+p.id+q + ',this)">Edit</button>' +
          '<button class="btn btn-red btn-sm" onclick="deleteParent(' + q+uid+q + ',' + q+p.id+q + ',this)">Delete</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(7, err.message); }
}

async function deleteParent(userId, parentId, btn) {
  if (!confirm('Are you sure you want to delete this parent account? This cannot be undone.')) return;
  btn.textContent = '…'; btn.disabled = true;
  try {
    if (parentId) await db('hps_parents?id=eq.'+parentId,'DELETE',null);
    if (userId)   await db('hps_users?id=eq.'+userId,'DELETE',null);
    btn.closest('tr').remove();
    loadAdminDashboard().catch(function(){});
  } catch(err) { btn.textContent='Delete'; btn.disabled=false; alert('Delete failed: '+err.message); }
}

async function editParent(userId, parentId, btn) {
  var row = btn.closest('tr');
  var cells = row.cells;
  // cells[0]=avatar, cells[1]=name, cells[2]=email, cells[3]=location, cells[4]=joined, cells[5]=status
  var curName  = cells[1].textContent.trim();
  var curEmail = cells[2].textContent.trim();
  var curState = cells[3].textContent.trim();

  var newName  = prompt('Full name:', curName);
  if (newName === null) return;
  var newEmail = prompt('Email address:', curEmail);
  if (newEmail === null) return;
  var newState = prompt('State:', curState);
  if (newState === null) return;

  btn.textContent = '…'; btn.disabled = true;
  try {
    if (userId) await db('rpc/hps_admin_update_user','POST',{ p_admin_user_id: currentUser.id, p_target_user_id: userId, p_full_name: newName.trim(), p_email: newEmail.trim() });
    if (parentId) await db('hps_parents?id=eq.'+parentId,'PATCH',{ state: newState.trim() });
    cells[1].textContent = newName.trim();
    cells[2].textContent = newEmail.trim();
    cells[3].textContent = newState.trim();
    btn.textContent = 'Edit'; btn.disabled = false;
  } catch(err) { btn.textContent='Edit'; btn.disabled=false; alert('Edit failed: '+err.message); }
}

// ================================================================
// NEW: Admin management — loadAdminAdmins, add, edit, delete
// ================================================================
async function loadAdminAdmins() {
  var tbody = document.getElementById('admin-admins-tbody'); if (!tbody) return;
  try {
    var rows = await db('hps_users','GET',null,'role=eq.admin&order=created_at.desc&select=id,full_name,email,created_at,is_active');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(5,'No admin accounts found.'); return; }
    tbody.innerHTML = rows.map(function(u) {
      var isSelf = currentUser && u.id === currentUser.id;
      var actions = isSelf
        ? '<span style="font-size:11px;color:var(--g400);">Current session</span>'
        : '<div style="display:flex;gap:6px;">' +
            '<button class="btn btn-o btn-sm" onclick="editAdminUser(\''+u.id+'\',this)">Edit</button>' +
            '<button class="btn btn-red btn-sm" onclick="deleteAdminUser(\''+u.id+'\',this)">Delete</button>' +
          '</div>';
      return '<tr>' +
        '<td>'+(u.full_name||'—')+'</td>' +
        '<td>'+(u.email||'—')+'</td>' +
        '<td>'+dt(u.created_at)+'</td>' +
        '<td>'+badge(u.is_active?'active':'inactive')+'</td>' +
        '<td>'+actions+'</td>' +
      '</tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(5, err.message); }
}

async function deleteAdminUser(userId, btn) {
  if (!confirm('Delete this admin account? They will lose access immediately.')) return;
  btn.textContent = '…'; btn.disabled = true;
  try {
    await db('rpc/hps_delete_admin_user','POST',{ p_admin_user_id: currentUser.id, p_target_user_id: userId });
    btn.closest('tr').remove();
  } catch(err) { btn.textContent='Delete'; btn.disabled=false; alert('Delete failed: '+err.message); }
}

async function editAdminUser(userId, btn) {
  var row = btn.closest('tr');
  var curName  = row.cells[0].textContent.trim();
  var curEmail = row.cells[1].textContent.trim();

  var newName  = prompt('Full name:', curName);
  if (newName === null) return;
  var newEmail = prompt('Email address:', curEmail);
  if (newEmail === null) return;
  var newPassRaw = prompt('New password (leave blank to keep current):','');
  if (newPassRaw === null) return;

  btn.textContent = '…'; btn.disabled = true;
  try {
    var newPassHash = null;
    if (newPassRaw && newPassRaw.trim().length >= 8) {
      newPassHash = await sha256(newPassRaw.trim());
    } else if (newPassRaw && newPassRaw.trim().length > 0) {
      throw new Error('Password must be at least 8 characters.');
    }
    await db('rpc/hps_admin_update_user','POST',{ p_admin_user_id: currentUser.id, p_target_user_id: userId, p_full_name: newName.trim(), p_email: newEmail.trim(), p_new_password_hash: newPassHash });
    row.cells[0].textContent = newName.trim();
    row.cells[1].textContent = newEmail.trim();
    btn.textContent = 'Edit'; btn.disabled = false;
  } catch(err) { btn.textContent='Edit'; btn.disabled=false; alert('Edit failed: '+err.message); }
}

function openAddAdminModal() {
  var name  = prompt('New admin full name:','');
  if (!name || !name.trim()) return;
  var email = prompt('New admin email:','');
  if (!email || !email.trim()) return;
  var pass  = prompt('Set a password (min 8 characters):','');
  if (!pass || pass.trim().length < 8) { alert('Password must be at least 8 characters.'); return; }
  createAdminAccount(name.trim(), email.trim(), pass.trim());
}

async function createAdminAccount(name, email, pass) {
  try {
    var hash = await sha256(pass);
    await db('rpc/hps_create_admin','POST',{ p_admin_user_id: currentUser.id, p_full_name: name, p_email: email, p_password_hash: hash });
    alert('Admin account created successfully for '+name+'.');
    loadAdminAdmins();
  } catch(err) { alert('Failed to create admin: '+err.message); }
}

// ================================================================
// NEW: Zoom link management
// ================================================================
async function loadAdminZoom() {
  var container = document.getElementById('admin-zoom-container'); if (!container) return;
  try {
    var engs = await db('hps_engagements','GET',null,
      'status=eq.active&order=created_at.desc&limit=30&select=id,zoom_link,hps_parents(hps_users(full_name)),hps_tutors(full_name)');
    if (!engs || engs.length === 0) { container.innerHTML = '<div class="al al-i">No active engagements found.</div>'; return; }
    container.innerHTML = '<div class="twrap"><table>' +
      '<thead><tr><th>Parent</th><th>Tutor</th><th>Current Zoom Link</th><th>Update</th></tr></thead>' +
      '<tbody>' +
      engs.map(function(e) {
        var pname = e.hps_parents && e.hps_parents.hps_users ? e.hps_parents.hps_users.full_name : '—';
        var tname = e.hps_tutors ? e.hps_tutors.full_name : '—';
        var link  = e.zoom_link || '';
        var linkDisplay = link
          ? '<a href="'+link+'" target="_blank" style="color:var(--ydark);font-size:12px;word-break:break-all;">'+link+'</a>'
          : '<span style="color:var(--g400);font-size:12px;">Not set</span>';
        return '<tr>' +
          '<td>'+pname+'</td>' +
          '<td>'+tname+'</td>' +
          '<td style="max-width:260px;">'+linkDisplay+'</td>' +
          '<td>' +
            '<div style="display:flex;gap:8px;align-items:center;min-width:280px;">' +
              '<input type="url" id="zoom-inp-'+e.id+'" placeholder="https://zoom.us/j/..." value="'+link+'" style="flex:1;padding:8px 12px;font-size:12px;"/>' +
              '<button class="btn btn-p btn-sm" onclick="saveAdminZoom(\''+e.id+'\',this)">Save</button>' +
            '</div>' +
          '</td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></div>';
  } catch(err) { container.innerHTML = '<div class="al al-e">'+err.message+'</div>'; }
}

async function saveAdminZoom(engId, btn) {
  var input = document.getElementById('zoom-inp-'+engId);
  if (!input) return;
  var link = input.value.trim();
  btn.textContent = '…'; btn.disabled = true;
  try {
    await db('hps_engagements?id=eq.'+engId,'PATCH',{ zoom_link: link || null });
    btn.textContent = 'Saved ✓'; btn.style.background = 'var(--green)'; btn.style.color = '#fff';
    setTimeout(function(){ btn.textContent='Save'; btn.style.background=''; btn.style.color=''; btn.disabled=false; }, 2000);
    // Notify parent + tutor
    var eng = await db('hps_engagements','GET',null,'id=eq.'+engId+'&select=parent_id,tutor_id,hps_parents(user_id),hps_tutors(user_id)');
    if (eng && eng[0]) {
      var msg = link
        ? 'Your Zoom meeting link has been updated: ' + link
        : 'Your Zoom meeting link has been removed by admin.';
      if (eng[0].hps_parents && eng[0].hps_parents.user_id) {
        db('hps_notifications','POST',{ user_id:eng[0].hps_parents.user_id, title:'Zoom Link Updated', message:msg }).catch(function(){});
      }
      if (eng[0].hps_tutors && eng[0].hps_tutors.user_id) {
        db('hps_notifications','POST',{ user_id:eng[0].hps_tutors.user_id, title:'Zoom Link Updated', message:msg }).catch(function(){});
      }
    }
  } catch(err) { btn.textContent='Save'; btn.disabled=false; alert('Error: '+err.message); }
}

async function saveParentZoom(btn) {
  var input = document.getElementById('par-zoom-input');
  if (!input) return;
  var link = input.value.trim();
  if (link && !link.startsWith('http')) { showAl('zoom-alert-par','Please enter a valid URL starting with https://','e'); return; }
  btn.textContent = '…'; btn.disabled = true;
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng) throw new Error('No active engagement found. You need an assigned tutor first.');
    await db('hps_engagements?id=eq.'+eng.id,'PATCH',{ zoom_link: link || null });
    showAl('zoom-alert-par', link ? 'Zoom link saved! Your tutor has been notified.' : 'Zoom link removed.', 's');
    var parZoomDisplay = document.getElementById('par-zoom-display');
    var parZoomHref    = document.getElementById('par-zoom-link-href');
    var parZoomText    = document.getElementById('par-zoom-link-text');
    if (link) {
      if (parZoomText) parZoomText.textContent = link;
      if (parZoomHref) parZoomHref.href = link;
      if (parZoomDisplay) parZoomDisplay.style.display = '';
    } else {
      if (parZoomDisplay) parZoomDisplay.style.display = 'none';
    }
    // Notify tutor
    var tutorRow = await db('hps_tutors','GET',null,'id=eq.'+eng.tutor_id+'&select=user_id');
    if (tutorRow && tutorRow[0] && tutorRow[0].user_id) {
      var msg = link ? 'Your client has updated the Zoom meeting link: '+link : 'The Zoom meeting link was removed by the parent.';
      db('hps_notifications','POST',{ user_id:tutorRow[0].user_id, title:'Zoom Link Updated', message:msg }).catch(function(){});
    }
  } catch(err) { showAl('zoom-alert-par', err.message, 'e'); }
  finally { btn.textContent = 'Save Zoom Link'; btn.disabled = false; }
}

async function loadParentZoom(engId) {
  try {
    var rows = await db('hps_engagements','GET',null,'id=eq.'+engId+'&select=zoom_link');
    if (rows && rows[0] && rows[0].zoom_link) {
      var link = rows[0].zoom_link;
      var input = document.getElementById('par-zoom-input');
      var display = document.getElementById('par-zoom-display');
      var href = document.getElementById('par-zoom-link-href');
      var txt  = document.getElementById('par-zoom-link-text');
      if (input) input.value = link;
      if (txt) txt.textContent = link;
      if (href) href.href = link;
      if (display) display.style.display = '';
    }
  } catch(e) {}
}

// ================================================================
// PAGE_TITLES — add new pages
// ================================================================
PAGE_TITLES['admins']     = 'Admin Accounts';
PAGE_TITLES['zoom']       = 'Zoom Links';
PAGE_TITLES['pricing']    = 'Subject Pricing';
PAGE_TITLES['financials'] = 'Parent Financial Statements';

// ================================================================
// Hook showPP admin to load new pages
// ================================================================
var _origShowPP = showPP;
showPP = function(portal, page, el) {
  _origShowPP(portal, page, el);
  if (portal === 'admin') {
    if (page === 'admins')  loadAdminAdmins();
    if (page === 'zoom')    loadAdminZoom();
    if (page === 'pricing') loadAdminPricing();
  }
  if (portal === 'parent' && page === 'schedule') {
    getParentId().then(function(pid) {
      return getActiveEngagement(pid);
    }).then(function(eng) {
      if (eng) loadParentZoom(eng.id);
    }).catch(function(){});
  }
  if (portal === 'parent' && page === 'payments') {
    loadPayDuePanel();
    // Pre-fill amounts if redirected from a Basic request submission
    if (window._hpsRequestTotal && window._hpsRequestTier === 'basic') {
      setTimeout(function(){
        var ps  = document.getElementById('pay-amount-ps');
        var bk  = document.getElementById('pay-amount');
        var note= document.getElementById('pay-eng-fee-note');
        if (ps && !ps.value)  ps.value  = window._hpsRequestTotal;
        if (bk && !bk.value)  bk.value  = window._hpsRequestTotal;
        if (note && !note.textContent) note.textContent = '\u20a6' + window._hpsRequestTotal.toLocaleString() + ' pre-filled from your latest request';
        window._hpsRequestTotal = 0; // clear after use
        window._hpsRequestTier  = null;
      }, 400);
    }
  }
};

// ── Auto-deduction: load and populate the "Amount Due" panel ──
async function loadPayDuePanel() {
  var panel = document.getElementById('pay-due-panel');
  var amtEl = document.getElementById('pay-due-amount');
  var bdgEl = document.getElementById('pay-due-tier-bdg');
  var monEl = document.getElementById('pay-due-month');
  var stEl  = document.getElementById('pay-due-status');
  var noteEl= document.getElementById('pay-eng-fee-note');
  if (!panel) return;
  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng || !eng.monthly_fee) { panel.style.display = 'none'; return; }

    var fee = parseFloat(eng.monthly_fee);
    var ti  = deriveEngagementTier(eng.hps_tutor_requests);

    // Determine current month label
    var months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    var d = new Date();
    var monthLabel = months[d.getMonth()] + ' ' + d.getFullYear();

    // Has the parent already paid for this month?
    var pays = await db('hps_payments','GET',null,
      'parent_id=eq.'+pid+'&month_covered=eq.'+encodeURIComponent(monthLabel)+'&select=amount,admin_confirmed,payment_method&order=created_at.desc');

    panel.style.display = 'block';
    if (amtEl) amtEl.textContent = fee.toLocaleString();
    if (bdgEl) bdgEl.innerHTML = ' ' + tierBadgeHTML(ti.tier, 'sm');
    if (monEl) monEl.innerHTML = 'For <strong style="color:var(--black);">'+monthLabel+'</strong> · '+ti.label+' plan';

    if (stEl) {
      if (pays && pays.length > 0) {
        var p = pays[0];
        if (p.admin_confirmed) {
          stEl.innerHTML = '<span style="color:#15803D;font-weight:700;">&#10003; Paid &amp; confirmed for '+monthLabel+'</span> &mdash; you are all set. Next payment due next month.';
          panel.style.borderColor = '#22C55E';
          panel.style.background = 'linear-gradient(135deg,#ecfdf5 0%,#d1fae5 100%)';
        } else {
          stEl.innerHTML = '<span style="color:#a16207;font-weight:700;">&#9201; Payment of &#8358;'+parseFloat(p.amount||0).toLocaleString()+' submitted</span> &mdash; awaiting admin confirmation.';
        }
      } else {
        stEl.innerHTML = 'No payment recorded yet for '+monthLabel+'. The amount above is auto-deduced from your '+ti.label+' plan and is the exact amount due.';
      }
    }

    // Pre-fill both forms
    var psInp   = document.getElementById('pay-amount-ps');
    var bankInp = document.getElementById('pay-amount');
    if (psInp   && !psInp.value)   psInp.value = fee;
    if (bankInp && !bankInp.value) bankInp.value = fee;
    if (noteEl) noteEl.innerHTML = '&#128161; Auto-filled from your '+ti.label+' plan: <strong style="color:var(--ydark);">&#8358;'+fee.toLocaleString()+'</strong>';
  } catch(err) {
    console.warn('loadPayDuePanel:', err.message);
    if (panel) panel.style.display = 'none';
  }
}

// Pay-this-exact-amount → fill Paystack form, set month, scroll & trigger
function payAutofillAndPay() {
  var amt = document.getElementById('pay-due-amount');
  var psInp = document.getElementById('pay-amount-ps');
  var psMon = document.getElementById('pay-month-ps');
  if (amt && psInp) {
    var n = parseInt((amt.textContent||'0').replace(/[^\d]/g,''),10);    if (n) psInp.value = n;
  }
  // sync month select to current
  if (psMon && psMon.options && psMon.options.length) psMon.selectedIndex = 0;
  var card = psInp ? psInp.closest('.card') : null;
  if (card) card.scrollIntoView({ behavior:'smooth', block:'center' });
  setTimeout(function(){ try { initiatePaystackPayment(); } catch(e){} }, 350);
}

// Record-bank-transfer → fill bank form & scroll
function payAutofillBank() {
  var amt = document.getElementById('pay-due-amount');
  var bInp = document.getElementById('pay-amount');
  var bMon = document.getElementById('pay-month');
  if (amt && bInp) {
    var n = parseInt((amt.textContent||'0').replace(/[^\d]/g,''),10);
    if (n) bInp.value = n;
  }
  if (bMon && bMon.options && bMon.options.length) bMon.selectedIndex = 0;
  var card = bInp ? bInp.closest('.card') : null;
  if (card) {
    card.scrollIntoView({ behavior:'smooth', block:'center' });
    var ref = document.getElementById('pay-ref');
    if (ref) setTimeout(function(){ ref.focus(); }, 400);
  }
}

// ================================================================
