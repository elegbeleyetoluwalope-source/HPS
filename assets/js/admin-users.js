// ================================================================
// NEW: Admin management &mdash; loadAdminAdmins, add, edit, delete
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
        '<td>'+(u.full_name||'&mdash;')+'</td>' +
        '<td>'+(u.email||'&mdash;')+'</td>' +
        '<td>'+dt(u.created_at)+'</td>' +
        '<td>'+badge(u.is_active?'active':'inactive')+'</td>' +
        '<td>'+actions+'</td>' +
      '</tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(5, err.message); }
}

async function deleteAdminUser(userId, btn) {
  if (!confirm('Delete this admin account? They will lose access immediately.')) return;
  btn.textContent = '...'; btn.disabled = true;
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

  btn.textContent = '...'; btn.disabled = true;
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
