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
        var pname = e.hps_parents && e.hps_parents.hps_users ? e.hps_parents.hps_users.full_name : '&mdash;';
        var tname = e.hps_tutors ? e.hps_tutors.full_name : '&mdash;';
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
  btn.textContent = '...'; btn.disabled = true;
  try {
    await db('hps_engagements?id=eq.'+engId,'PATCH',{ zoom_link: link || null });
    btn.textContent = 'Saved &#10003;'; btn.style.background = 'var(--green)'; btn.style.color = '#fff';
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
  btn.textContent = '...'; btn.disabled = true;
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
