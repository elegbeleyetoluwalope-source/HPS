// ================================================================
// ADMIN PORTAL
// ================================================================
async function loadAdminDashboard() {
  try {
    var engs    = await db('hps_engagements','GET',null,'status=eq.active&select=id');
    var reqs    = await db('hps_tutor_requests','GET',null,'status=eq.pending&select=id');
    var tuts    = await db('hps_tutors','GET',null,'status=eq.approved&select=id');
    var pays    = await db('hps_payments','GET',null,'admin_confirmed=eq.false&parent_claimed=eq.true&select=amount');
    var apps    = await db('hps_tutors','GET',null,'status=eq.pending&select=id');
    var reps    = await db('hps_reports','GET',null,'status=eq.open&select=id');
    var set = function(cls,val){ var e=document.querySelector(cls); if(e) e.textContent=val; };
    set('.adm-engs', engs?engs.length:0);
    set('.adm-reqs', reqs?reqs.length:0);
    set('.adm-tuts', tuts?tuts.length:0);
    var rev = pays ? pays.reduce(function(a,p){return a+parseFloat(p.amount||0);},0) : 0;
    set('.adm-rev', money(rev));
    set('.adm-pending-apps', apps?apps.length:0);
    set('.adm-pending-reps', reps?reps.length:0);
    set('.adm-pending-pays', pays?pays.length:0);
    set('.adm-unmatched', reqs?reqs.length:0);

    // Recent activity &mdash; load latest events from multiple tables
    var actEl = document.getElementById('adm-recent-activity');
    if (actEl) {
      try {
        var recentApps  = await db('hps_tutors','GET',null,'order=created_at.desc&limit=3&select=full_name,created_at,status');
        var recentPays  = await db('hps_payments','GET',null,'order=created_at.desc&limit=3&select=amount,month_covered,created_at,hps_parents(hps_users(full_name))');
        var recentReqs  = await db('hps_tutor_requests','GET',null,'order=created_at.desc&limit=3&select=subjects,lga,state,total_learners,country_code,created_at,hps_parents(hps_users(full_name))');
        var items = [];
        if (recentApps) recentApps.forEach(function(a){
          items.push({ time: a.created_at, text: 'Tutor application &mdash; ' + a.full_name + ' (' + (a.status||'pending') + ')' });
        });
        if (recentPays) recentPays.forEach(function(p){
          var pname = p.hps_parents && p.hps_parents.hps_users ? p.hps_parents.hps_users.full_name : 'Parent';
          items.push({ time: p.created_at, text: 'Payment &#8358;' + parseFloat(p.amount||0).toLocaleString() + ' &mdash; ' + pname + (p.month_covered ? ' (' + p.month_covered + ')' : '') });
        });
        if (recentReqs) recentReqs.forEach(function(r){
          var pname = r.hps_parents && r.hps_parents.hps_users ? r.hps_parents.hps_users.full_name : 'Parent';
          var subj = (r.subjects||[]).join(', ') || '&mdash;';
          items.push({ time: r.created_at, text: 'New request &mdash; ' + pname + ' &middot; ' + subj + (r.lga ? ', ' + r.lga : '') });
        });
        items.sort(function(a,b){ return (b.time||'') > (a.time||'') ? 1 : -1; });
        var top = items.slice(0,6);
        if (top.length === 0) {
          actEl.innerHTML = '<div style="padding:16px 0;text-align:center;color:var(--g400);">No activity yet.</div>';
        } else {
          actEl.innerHTML = top.map(function(item, i) {
            var border = i < top.length-1 ? 'border-bottom:1px solid var(--g100);' : '';
            return '<div style="padding:9px 0;' + border + '">' + item.text + '</div>';
          }).join('');
        }
      } catch(e) { actEl.innerHTML = '<div style="padding:9px 0;color:var(--g400);">Could not load activity.</div>'; }
    }
  } catch(err) { console.warn('Admin dashboard:', err.message); }
}

async function loadAdminRequests() {
  var tbody = document.getElementById('admin-req-tbody'); if (!tbody) return;
  try {
    var rows = await db('hps_tutor_requests','GET',null,
      'order=created_at.desc&limit=30&select=id,status,subjects,lga,state,country,budget_range,total_learners,learner_details,special_notes,created_at,payment_confirmed,hps_parents(hps_users(full_name))');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(9,'No requests yet.'); return; }
    tbody.innerHTML = rows.map(function(r) {
      var name = r.hps_parents && r.hps_parents.hps_users ? r.hps_parents.hps_users.full_name : '&mdash;';
      var subj = (r.subjects||[]).join(', ') || '&mdash;';
      var loc  = (r.country ? '['+r.country+'] ' : '') + (r.lga||'') + (r.state ? ', '+r.state : '');
      var btn;
      var ti = deriveEngagementTier(r);
      var lds = parseLearnerDetails(r.learner_details);
      var isBasic = (ti.tier === 'basic');
      if (r.status === 'pending') {
        if (isBasic && !r.payment_confirmed) {
          btn = '<div style="display:flex;flex-direction:column;gap:4px;">' +
            '<button class="btn btn-grn btn-sm" onclick="adminConfirmRequestPayment(\'' + r.id + '\')" style="white-space:nowrap;font-size:11px;padding:5px 10px;">&#10003; Confirm Payment</button>' +
            '<button onclick="adminDeclineRequest(\'' + r.id + '\')" style="background:none;border:1.5px solid #dc2626;color:#dc2626;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;font-family:var(--fb);">&#10007; Decline</button>' +
            '</div>';
        } else {
          btn = '<button class="btn btn-p btn-sm" onclick="runMatchingFor(\'' + r.id + '\')">' + (isBasic ? 'Find Match &#10003;' : 'Find Match') + '</button>';
        }
      } else {
        btn = '<button class="btn btn-o btn-sm" onclick="runMatchingFor(\'' + r.id + '\')">' + (r.status === 'matched' ? 'View Match' : 'View') + '</button>';
      }
      var learnerCount = r.total_learners ? r.total_learners : 1;
      var learnerBadge = learnerCount > 1 ? '<span style="display:inline-block;background:#DBEAFE;color:#1E40AF;border-radius:10px;padding:2px 8px;font-size:10px;font-weight:700;margin-left:4px;">'+learnerCount+' learners</span>' : '';

      // -- Derive tier + estimated total --
      var totalMonthly = 0;
      if (lds.length) {
        lds.forEach(function(l){
          if (l && typeof l.monthly_fee === 'number') totalMonthly += l.monthly_fee;
          else { var f = adminEstFee(l && l.subjects, l && l.tier); if (f) totalMonthly += f; }
        });
      } else {
        var f2 = adminEstFee(r.subjects, ti.tier === 'mixed' ? 'premium' : ti.tier);
        if (f2) totalMonthly = f2;
      }
      var feeTxt = totalMonthly > 0 ? '&#8358;'+totalMonthly.toLocaleString() : (r.budget_range || '&mdash;');
      var slaTxt = '<span style="font-size:10px;color:var(--g400);display:block;margin-top:2px;">Match SLA: '+ti.sla+'hr</span>';
      var payCell = (ti.tier === 'basic')
        ? (r.payment_confirmed ? '<span class="bdg bdg-g" style="font-size:10px;">Confirmed &#10003;</span>' : '<span class="bdg bdg-y" style="font-size:10px;">Pending</span>')
        : '<span class="bdg bdg-b" style="font-size:10px;">Post-match</span>';


      return '<tr data-tier="'+ti.tier+'">'+
        '<td>'+name+'</td>'+
        '<td>'+tierBadgeHTML(ti.tier,'sm')+slaTxt+'</td>'+
        '<td>'+subj+'</td>'+
        '<td>'+String(learnerCount)+learnerBadge+'</td>'+
        '<td>'+loc+'</td>'+
        '<td style="font-weight:700;color:var(--ydark);">'+feeTxt+'</td>'+
        '<td>'+badge(r.status)+'</td>'+
        '<td>'+payCell+'</td>'+
        '<td>'+btn+'</td>'+
      '</tr>';
    }).join('');
    // re-apply current tier filter, if any
    if (typeof _adminReqTierFilter === 'string' && _adminReqTierFilter !== '') filterAdminReqByTier(_adminReqTierFilter);
  } catch(err) { tbody.innerHTML = emptyRow(9, err.message); }
}

// Tier filter for the admin Requests table
var _adminReqTierFilter = '';
function filterAdminReqByTier(tier) {
  _adminReqTierFilter = tier || '';
  var rows = document.querySelectorAll('#admin-req-tbody tr');
  rows.forEach(function(r){
    if (!r.dataset || r.dataset.tier === undefined) return;
    r.style.display = (!_adminReqTierFilter || r.dataset.tier === _adminReqTierFilter) ? '' : 'none';
  });
  // Update button styles
  document.querySelectorAll('button[data-tier-filter]').forEach(function(b){
    var sel = (b.getAttribute('data-tier-filter') || '') === _adminReqTierFilter;
    if (sel) { b.style.background='var(--black)'; b.style.color='var(--white)'; b.style.borderColor='var(--black)'; }
    else     { b.style.background='transparent'; b.style.color='var(--black)'; b.style.borderColor='rgba(0,0,0,.18)'; }
  });
}


// ================================================================
// PAYMENT CONFIRMATION FOR REQUESTS (Basic plan gate)
// ================================================================
async function adminConfirmRequestPayment(reqId) {
  if (!confirm('Confirm payment received for this Basic request?\n\nThis will allow tutor matching to proceed.')) return;
  try {
    await db('hps_tutor_requests?id=eq.'+reqId,'PATCH',{ payment_confirmed: true });
    // Notify parent
    try {
      var req = await db('hps_tutor_requests','GET',null,'id=eq.'+reqId+'&select=parent_id&limit=1');
      if (req && req[0]) {
        var par = await db('hps_parents','GET',null,'id=eq.'+req[0].parent_id+'&select=user_id&limit=1');
        if (par && par[0]) {
          await db('hps_notifications','POST',{
            user_id: par[0].user_id,
            title: 'Payment Confirmed &mdash; Matching in Progress',
            message: 'Your payment has been confirmed by admin. We are now matching the best tutor for your request and will notify you within 48 hours.'
          });
        }
      }
    } catch(e2) { console.warn('Notify parent err:', e2.message); }
    loadAdminRequests();
    loadAdminDashboard().catch(function(){});
  } catch(err) { alert('Error confirming payment: '+err.message); }
}

async function adminDeclineRequest(reqId) {
  var reason = prompt('Optional: reason for declining (shown to parent):','');
  if (reason === null) return; // cancelled
  try {
    await db('hps_tutor_requests?id=eq.'+reqId,'PATCH',{ status: 'cancelled' });
    // Notify parent
    try {
      var req = await db('hps_tutor_requests','GET',null,'id=eq.'+reqId+'&select=parent_id&limit=1');
      if (req && req[0]) {
        var par = await db('hps_parents','GET',null,'id=eq.'+req[0].parent_id+'&select=user_id&limit=1');
        if (par && par[0]) {
          await db('hps_notifications','POST',{
            user_id: par[0].user_id,
            title: 'Tutor Request Declined',
            message: 'Your tutor request has been declined.' + (reason ? ' Reason: ' + reason : '') + ' Please contact us or submit a new request.'
          });
        }
      }
    } catch(e2) { console.warn('Notify parent err:', e2.message); }
    loadAdminRequests();
  } catch(err) { alert('Error declining request: '+err.message); }
}
