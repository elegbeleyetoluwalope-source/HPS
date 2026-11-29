// ================================================================
// DATA CLEANUP ENGINE
// ================================================================
var _cleanupCurrentTab = 'parents';

function cleanupTab(tab) {
  _cleanupCurrentTab = tab;
  document.querySelectorAll('.ctab').forEach(function(b){ b.classList.remove('ctab-active'); });
  var el = document.getElementById('ctab-'+tab);
  if (el) el.classList.add('ctab-active');
  loadCleanup();
}

async function loadCleanup() {
  var box = document.getElementById('cleanup-content');
  if (!box) return;
  box.innerHTML = '<div style="text-align:center;color:var(--g400);padding:32px;">Loading...</div>';

  var tab = _cleanupCurrentTab;
  try {
    var data = [];

    if (tab === 'parents') {
      data = await botDB('hps_parents', 'select=id,user_id,state,created_at,hps_users(full_name,email)&order=created_at.asc');
    } else if (tab === 'tutors') {
      data = await botDB('hps_tutors', 'select=id,user_id,status,state,created_at,hps_users(full_name,email)&order=created_at.asc');
    } else if (tab === 'students') {
      data = await botDB('hps_children', 'select=id,parent_id,full_name,age,class_level,created_at,hps_parents(hps_users(full_name))&order=created_at.asc');
    }

    if (!data.length) {
      box.innerHTML = '<div class="al al-i" style="margin:0;">No records found.</div>';
      return;
    }

    var html = '<div class="card" style="padding:0;overflow:hidden;">';

    if (tab === 'parents') {
      data.forEach(function(p) {
        var name = p.hps_users ? p.hps_users.full_name : 'Unknown';
        var email = p.hps_users ? p.hps_users.email : '';
        var initials = name.split(' ').map(function(w){return w[0]||'';}).slice(0,2).join('').toUpperCase();
        var date = p.created_at ? p.created_at.split('T')[0] : '';
        var pElId = p.user_id || p.id;
        html += '<div class="cu-row" id="curow-'+pElId+'">' +
          '<div class="cu-av">'+initials+'</div>' +
          '<div class="cu-info">' +
            '<div class="cu-name">'+name+(!p.user_id?' <span class="bdg bdg-r" style="margin-left:6px;">no login</span>':'')+'</div>' +
            '<div class="cu-email">'+email+'</div>' +
            '<div class="cu-meta">'+( p.state || 'No state') + ' &nbsp;&middot;&nbsp; Joined ' + date+'</div>' +
          '</div>' +
          '<button class="cu-del" data-type="parent" data-uid="'+(p.user_id||'')+'" data-rowid="'+p.id+'" data-name="'+encodeURIComponent(name)+'" onclick="cuDelClick(this)">Delete</button>' +
        '</div>';
      });

    } else if (tab === 'tutors') {
      data.forEach(function(t) {
        var name = t.hps_users ? t.hps_users.full_name : 'Unknown';
        var email = t.hps_users ? t.hps_users.email : '';
        var initials = name.split(' ').map(function(w){return w[0]||'';}).slice(0,2).join('').toUpperCase();
        var date = t.created_at ? t.created_at.split('T')[0] : '';
        var statusColor = t.status==='approved'?'var(--green)':t.status==='pending'?'var(--ydark)':'var(--g400)';
        var tElId = t.user_id || t.id;
        html += '<div class="cu-row" id="curow-'+tElId+'">' +
          '<div class="cu-av" style="background:rgba(59,130,246,.1);color:#3B82F6;">'+initials+'</div>' +
          '<div class="cu-info">' +
            '<div class="cu-name">'+name+(!t.user_id?' <span class="bdg bdg-r" style="margin-left:6px;">no login</span>':'')+'</div>' +
            '<div class="cu-email">'+email+'</div>' +
            '<div class="cu-meta"><span style="color:'+statusColor+';font-weight:600;">'+( t.status||'unknown')+'</span> &nbsp;&middot;&nbsp; '+(t.state||'No state')+' &nbsp;&middot;&nbsp; Joined '+date+'</div>' +
          '</div>' +
          '<button class="cu-del" data-type="tutor" data-uid="'+(t.user_id||'')+'" data-rowid="'+t.id+'" data-name="'+encodeURIComponent(name)+'" onclick="cuDelClick(this)">Delete</button>' +
        '</div>';
      });

    } else if (tab === 'students') {
      data.forEach(function(c) {
        var parentName = c.hps_parents && c.hps_parents.hps_users ? c.hps_parents.hps_users.full_name : 'Unknown Parent';
        var initials = (c.full_name||'?').split(' ').map(function(w){return w[0]||'';}).slice(0,2).join('').toUpperCase();
        var date = c.created_at ? c.created_at.split('T')[0] : '';
        html += '<div class="cu-row" id="curow-'+c.id+'">' +
          '<div class="cu-av" style="background:rgba(16,185,129,.1);color:#10B981;">'+initials+'</div>' +
          '<div class="cu-info">' +
            '<div class="cu-name">'+(c.full_name||'Unnamed child')+'</div>' +
            '<div class="cu-email">Parent: '+parentName+'</div>' +
            '<div class="cu-meta">Age: '+(c.age||'N/A')+' &nbsp;&middot;&nbsp; Grade: '+(c.class_level||'N/A')+' &nbsp;&middot;&nbsp; Added '+date+'</div>' +
          '</div>' +
          '<button class="cu-del" data-type="child" data-uid="'+c.id+'" data-name="'+encodeURIComponent(c.full_name||'child')+'" onclick="cuDelClick(this)">Delete</button>' +
        '</div>';
      });
    }

    html += '</div>';

    // Summary bar
    html = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:10px;">' +
      '<div style="font-size:13px;color:var(--g600);">Showing <strong>'+data.length+'</strong> record'+(data.length!==1?'s':'')+'</div>' +
      '<button onclick="confirmDeleteAll()" style="background:#FEF2F2;color:#DC2626;border:1px solid #FECACA;padding:7px 16px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;font-family:var(--fb);">&#128465; Delete All '+(tab.charAt(0).toUpperCase()+tab.slice(1))+'</button>' +
    '</div>' + html;

    box.innerHTML = html;

  } catch(err) {
    box.innerHTML = '<div class="al al-e" style="margin:0;">Error loading data: '+err.message+'</div>';
  }
}

function cuDelClick(btn) {
  var type = btn.getAttribute('data-type');
  var uid  = btn.getAttribute('data-uid');
  var rowid = btn.getAttribute('data-rowid');
  var name = decodeURIComponent(btn.getAttribute('data-name') || 'this account');
  if (!confirm('Delete "'+name+'" and all their related data permanently?\n\nThis cannot be undone.')) return;
  if (type === 'child') { deleteChild(uid, name); }
  else { deleteUser(type, uid, rowid, name); }
}

function confirmDelete(type, userId, rowId, name) {
  if (!confirm('Delete "'+name+'" and all their related data permanently?\n\nThis cannot be undone.')) return;
  deleteUser(type, userId, rowId, name);
}

async function deleteUser(type, userId, rowId, name) {
  var elId = userId || rowId;
  var btn = document.getElementById('cudel-'+elId);
  var row = document.getElementById('curow-'+elId);
  if (btn) { btn.disabled = true; btn.textContent = 'Deleting...'; }

  try {
    if (userId) {
      // Normal path: linked login exists, RPC cascades through hps_users too
      var fn = type === 'parent' ? 'hps_delete_parent' : 'hps_delete_tutor';
      var resp = await fetch(SUPA_URL + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: {
          'apikey': SUPA_KEY,
          'Authorization': 'Bearer ' + SUPA_KEY,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ p_admin_user_id: currentUser.id, p_user_id: userId })
      });
      var result = await resp.json();
      if (!resp.ok) throw new Error(result.message || result.hint || ('Error ' + resp.status));
    } else {
      // Orphaned row (manually created, no linked hps_users login) — delete the row itself
      if (!rowId) throw new Error('No id available for this record.');
      var table = type === 'parent' ? 'hps_parents' : 'hps_tutors';
      var resp2 = await fetch(SUPA_URL + '/rest/v1/rpc/hps_delete_orphan_record', {
        method: 'POST',
        headers: {
          'apikey': SUPA_KEY,
          'Authorization': 'Bearer ' + SUPA_KEY,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ p_admin_user_id: currentUser.id, p_table: table, p_row_id: rowId })
      });
      if (!resp2.ok) {
        var errText = await resp2.text();
        throw new Error('Delete failed: ' + resp2.status + ' ' + errText);
      }
    }

    // Animate row out
    if (row) {
      row.style.transition = 'all .4s';
      row.style.opacity = '0';
      row.style.maxHeight = '0';
      row.style.padding = '0';
      setTimeout(function(){ row.remove(); }, 400);
    }
    showToast(name + ' deleted successfully.', 'success');

  } catch(err) {
    if (btn) { btn.disabled = false; btn.textContent = 'Delete'; }
    showToast('Failed to delete '+name+': '+err.message, 'error');
  }
}

function confirmDeleteChild(childId, name) {
  if (!confirm('Delete "'+name+'" and all their related data permanently?\n\nThis cannot be undone.')) return;
  deleteChild(childId, name);
}

async function deleteChild(childId, name) {
  var btn = document.getElementById('cudel-'+childId);
  var row = document.getElementById('curow-'+childId);
  if (btn) { btn.disabled = true; btn.textContent = 'Deleting...'; }

  try {
    // Delete child ratings first, then child
    await fetch(SUPA_URL + '/rest/v1/hps_ratings?child_id=eq.'+childId, {
      method: 'DELETE',
      headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY }
    });
    var resp = await fetch(SUPA_URL + '/rest/v1/hps_children?id=eq.'+childId, {
      method: 'DELETE',
      headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY }
    });
    if (!resp.ok) throw new Error('Delete failed: ' + resp.status);

    if (row) {
      row.style.transition = 'all .4s';
      row.style.opacity = '0';
      row.style.maxHeight = '0';
      row.style.padding = '0';
      setTimeout(function(){ row.remove(); }, 400);
    }
    showToast(name + ' deleted successfully.', 'success');

  } catch(err) {
    if (btn) { btn.disabled = false; btn.textContent = 'Delete'; }
    showToast('Failed: ' + err.message, 'error');
  }
}

async function confirmDeleteAll() {
  var tab = _cleanupCurrentTab;
  var label = tab.charAt(0).toUpperCase() + tab.slice(1);
  if (!confirm('Delete ALL '+label+'? This will remove every '+tab.slice(0,-1)+' and all their related data permanently.\n\nType OK to continue.')) return;
  var rows = document.querySelectorAll('.cu-del:not(:disabled)');
  var total = rows.length;
  if (!total) return;
  var done = 0;
  for (var i = 0; i < rows.length; i++) {
    var btn = rows[i];
    btn.click();
    done++;
    await new Promise(function(r){ setTimeout(r, 300); });
  }
}

function showToast(msg, type) {
  var existing = document.getElementById('hps-toast');
  if (existing) existing.remove();
  var t = document.createElement('div');
  t.id = 'hps-toast';
  t.style.cssText = 'position:fixed;bottom:24px;right:24px;background:'+(type==='success'?'#16a34a':'#DC2626')+';color:white;padding:12px 20px;border-radius:10px;font-size:13px;font-weight:600;z-index:99999;box-shadow:0 4px 20px rgba(0,0,0,.3);transition:opacity .4s;max-width:320px;';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(function(){ t.style.opacity='0'; setTimeout(function(){ t.remove(); }, 400); }, 3500);
}
