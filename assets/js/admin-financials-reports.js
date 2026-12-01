/* -- Global cache for financial detail drill-down -- */
var _hpsFinCache = { parents: [], payMap: {}, payoutMap: {} };

async function loadParentFinancials() {
  var container = document.getElementById('admin-financials-container');
  if (!container) return;
  container.innerHTML = '<div style="text-align:center;padding:24px;color:var(--g400);">Loading...</div>';
  try {
    var parents = await db('hps_parents','GET',null,
      'order=created_at.desc&limit=60&select=id,state,lga,created_at,hps_users(full_name,email)');
    if (!parents || parents.length === 0) {
      container.innerHTML = '<div class="al al-i">No parent accounts yet.</div>'; return;
    }
    var allPays = await db('hps_payments','GET',null,
      'order=created_at.desc&limit=200&select=id,parent_id,amount,month_covered,status,admin_confirmed,parent_claimed,created_at,receipt_url,tutor_payout_amount,admin_remittance_amount');
    var allPayouts = await db('hps_tutor_payouts','GET',null,
      'order=created_at.desc&limit=200&select=id,payment_id,amount,status,month_covered');

    var payoutMap = {};
    (allPayouts||[]).forEach(function(po){ payoutMap[po.payment_id] = po; });
    var payMap = {};
    (allPays||[]).forEach(function(p){
      if (!payMap[p.parent_id]) payMap[p.parent_id] = [];
      payMap[p.parent_id].push(p);
    });

    _hpsFinCache.parents   = parents;
    _hpsFinCache.payMap    = payMap;
    _hpsFinCache.payoutMap = payoutMap;

    var totalConfirmed = (allPays||[]).filter(function(p){ return p.admin_confirmed; })
      .reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
    var totalPending = (allPays||[]).filter(function(p){ return p.parent_claimed && !p.admin_confirmed; })
      .reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
    var totalPayoutsProcessed = (allPayouts||[]).filter(function(p){ return p.status==='processed'; })
      .reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
    var totalPayoutsPending = (allPayouts||[]).filter(function(p){ return p.status==='pending'; })
      .reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);

    var html = '<div class="srow" style="margin-bottom:24px;">'
      + '<div class="scard"><div class="slbl">Total Confirmed Received</div><div class="sval" style="color:var(--green);font-size:1.1rem;">&#8358;'+totalConfirmed.toLocaleString()+'</div></div>'
      + '<div class="scard"><div class="slbl">Payments Pending Confirmation</div><div class="sval" style="color:var(--ydark);font-size:1.1rem;">&#8358;'+totalPending.toLocaleString()+'</div></div>'
      + '<div class="scard"><div class="slbl">Tutor Payouts Processed</div><div class="sval" style="font-size:1.1rem;">&#8358;'+totalPayoutsProcessed.toLocaleString()+'</div></div>'
      + '<div class="scard"><div class="slbl">Tutor Payouts Pending</div><div class="sval" style="color:var(--ydark);font-size:1.1rem;">&#8358;'+totalPayoutsPending.toLocaleString()+'</div></div>'
      + '</div>';

    html += '<div style="display:flex;gap:12px;align-items:center;margin-bottom:16px;flex-wrap:wrap;">'
      + '<input type="text" id="fin-search" placeholder="Search parent name or email..." style="max-width:320px;" oninput="filterFinancials(this.value)"/>'
      + '<select id="fin-filter-status" style="width:auto;" onchange="filterFinancials(document.getElementById(\'fin-search\').value)">'
      + '<option value="">All Parents</option>'
      + '<option value="has-payments">Has Payments</option>'
      + '<option value="has-pending">Has Pending</option>'
      + '<option value="no-payments">No Payments</option>'
      + '</select></div>';

    html += '<div id="fin-parent-list" style="display:flex;flex-direction:column;gap:8px;">';

    parents.forEach(function(par) {
      var u = par.hps_users || {};
      var name  = u.full_name || '&mdash;';
      var email = u.email || '&mdash;';
      var pays  = payMap[par.id] || [];
      var confirmed   = pays.filter(function(p){ return p.admin_confirmed; });
      var pendingPays = pays.filter(function(p){ return p.parent_claimed && !p.admin_confirmed; });
      var totalPaid = confirmed.reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
      var totalPend = pendingPays.reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
      var lastPayDate = pays.length ? pays[0].created_at.substring(0,10) : null;

      var statusDot = pendingPays.length > 0
        ? '<span style="width:8px;height:8px;border-radius:50%;background:var(--ydark);display:inline-block;margin-right:6px;" title="Has pending payment"></span>'
        : (pays.length > 0
          ? '<span style="width:8px;height:8px;border-radius:50%;background:#4ade80;display:inline-block;margin-right:6px;" title="All confirmed"></span>'
          : '<span style="width:8px;height:8px;border-radius:50%;background:var(--g200);display:inline-block;margin-right:6px;" title="No payments"></span>');

      var dataAttrs = 'data-name="'+name.replace(/&mdash;/g,'-').toLowerCase()+'" data-email="'+email.replace(/&mdash;/g,'-').toLowerCase()+'" data-has-payments="'+(pays.length>0?'1':'0')+'" data-has-pending="'+(pendingPays.length>0?'1':'0')+'"';

      html += '<div class="fin-par-row" '+dataAttrs+' style="border:1px solid var(--g200);border-radius:12px;overflow:hidden;transition:box-shadow .15s;" onmouseenter="this.style.boxShadow=\'0 2px 14px rgba(0,0,0,.10)\'" onmouseleave="this.style.boxShadow=\'\'">'
        + '<div style="display:grid;grid-template-columns:1fr auto auto auto auto;align-items:center;gap:12px;padding:14px 18px;cursor:pointer;background:var(--white);user-select:none;" onclick="openParentFinDetail(\''+par.id+'\')">'
        + '<div style="min-width:0;"><div style="font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+statusDot+name+'</div>'
        + '<div style="font-size:11px;color:var(--g400);margin-top:2px;">'+email+' &middot; Joined '+dt(par.created_at)+'</div></div>'
        + '<div style="text-align:right;white-space:nowrap;"><div style="font-size:10px;color:var(--g400);text-transform:uppercase;letter-spacing:.4px;">Paid</div>'
        + '<div style="font-size:14px;font-weight:800;color:var(--green);">'+(totalPaid>0?'&#8358;'+totalPaid.toLocaleString():'&mdash;')+'</div></div>'
        + '<div style="text-align:right;white-space:nowrap;"><div style="font-size:10px;color:var(--g400);text-transform:uppercase;letter-spacing:.4px;">Pending</div>'
        + '<div style="font-size:14px;font-weight:800;color:'+(totalPend>0?'var(--ydark)':'var(--g400)')+';"> '+(totalPend>0?'&#8358;'+totalPend.toLocaleString():'&mdash;')+'</div></div>'
        + '<div style="text-align:right;white-space:nowrap;"><div style="font-size:10px;color:var(--g400);text-transform:uppercase;letter-spacing:.4px;">Last Pay</div>'
        + '<div style="font-size:12px;font-weight:600;">'+(lastPayDate||'&mdash;')+'</div></div>'
        + '<span style="font-size:20px;color:var(--g400);padding-left:4px;">&rsaquo;</span>'
        + '</div></div>';
    });

    html += '</div>';
    container.innerHTML = html;

  } catch(err) {
    container.innerHTML = '<div class="al al-e">Error loading financial statements: '+err.message+'</div>';
  }
}

/* ================================================
   PARENT FINANCIAL DETAIL - Full-Page Overlay
   ================================================ */
function openParentFinDetail(parId) {
  var par = (_hpsFinCache.parents||[]).find(function(p){ return p.id === parId; });
  if (!par) return;
  var payMap    = _hpsFinCache.payMap    || {};
  var payoutMap = _hpsFinCache.payoutMap || {};
  var u = par.hps_users || {};
  var name  = u.full_name || '&mdash;';
  var email = u.email || '&mdash;';
  var pays  = payMap[parId] || [];
  var confirmed   = pays.filter(function(p){ return p.admin_confirmed; });
  var pendingPays = pays.filter(function(p){ return p.parent_claimed && !p.admin_confirmed; });
  var notSub      = pays.filter(function(p){ return !p.parent_claimed && !p.admin_confirmed; });
  var totalPaid = confirmed.reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
  var totalPend = pendingPays.reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
  var payoutsForParent = confirmed.map(function(p){ return payoutMap[p.id]; }).filter(Boolean);
  var payoutsProcessed = payoutsForParent.filter(function(po){ return po.status==='processed'; })
    .reduce(function(s,po){ return s+(parseFloat(po.amount)||0); }, 0);
  var payoutsPending = payoutsForParent.filter(function(po){ return po.status==='pending'; })
    .reduce(function(s,po){ return s+(parseFloat(po.amount)||0); }, 0);

  function scard(lbl, val, col) {
    return '<div style="background:var(--white);border:1px solid var(--g200);border-radius:12px;padding:14px 16px;flex:1 1 calc(33% - 8px);min-width:100px;box-sizing:border-box;">'
      + '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px;">'+lbl+'</div>'
      + '<div style="font-size:20px;font-weight:900;color:'+(col||'var(--black)')+';">'+val+'</div>'
      + '</div>';
  }

  var pillTxt, pillBg;
  if (pendingPays.length > 0)    { pillTxt='Pending Review'; pillBg='#d97706'; }
  else if (confirmed.length > 0) { pillTxt='All Confirmed';  pillBg='#16a34a'; }
  else                            { pillTxt='No Payments';    pillBg='#9ca3af'; }

  var h = '';
  /* Header */
  h += '<div style="display:flex;align-items:flex-start;gap:14px;margin-bottom:28px;flex-wrap:wrap;">';
  h += '<button onclick="closeParentFinDetail()" style="background:var(--g100);border:none;border-radius:50%;width:40px;height:40px;font-size:22px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--black);flex-shrink:0;margin-top:2px;" title="Back">&#8592;</button>';
  h += '<div style="flex:1;min-width:0;">';
  h += '<div style="font-size:10px;font-weight:800;color:var(--g400);letter-spacing:.8px;text-transform:uppercase;margin-bottom:4px;">Parent Financial Overview</div>';
  h += '<div style="font-size:24px;font-weight:900;color:var(--black);font-family:Georgia,serif;line-height:1.15;">'+name+'</div>';
  h += '<div style="font-size:12px;color:var(--g500);margin-top:4px;">'+email;
  if (par.state) h += '&nbsp;&nbsp;&middot;&nbsp;&nbsp;'+par.state+(par.lga?', '+par.lga:'');
  h += '&nbsp;&nbsp;&middot;&nbsp;&nbsp;Joined '+dt(par.created_at)+'</div>';
  h += '</div>';
  h += '<span style="background:'+pillBg+';color:#fff;font-size:11px;font-weight:800;padding:5px 14px;border-radius:20px;white-space:nowrap;margin-top:4px;">'+pillTxt+'</span>';
  h += '</div>';

  /* Summary cards */
  h += '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:28px;">';
  h += scard('Total Paid',           totalPaid>0      ? '&#8358;'+totalPaid.toLocaleString()      : '&#8358;0', '#16a34a');
  h += scard('Pending Confirmation', totalPend>0      ? '&#8358;'+totalPend.toLocaleString()      : '&#8358;0', totalPend>0?'#d97706':'var(--g400)');
  h += scard('Payout Processed',     payoutsProcessed>0?'&#8358;'+payoutsProcessed.toLocaleString():'&#8358;0', 'var(--black)');
  h += scard('Payout Pending',       payoutsPending>0 ? '&#8358;'+payoutsPending.toLocaleString() : '&#8358;0', payoutsPending>0?'#d97706':'var(--g400)');
  h += scard('Payments on Record',   pays.length+' record'+(pays.length!==1?'s':''), 'var(--black)');
  h += '</div>';

  /* Payment table */
  h += '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;">';
  h += '<div style="font-size:15px;font-weight:800;color:var(--black);">Payment History</div>';
  h += '<button onclick="openConfirmLatestPayment(\''+parId+'\')" style="background:var(--green);color:#fff;border:none;border-radius:10px;padding:10px 14px;font-size:12px;font-weight:800;cursor:pointer;">Confirm Latest Payment</button>';
  h += '</div>';
  if (pays.length === 0) {
    h += '<div style="background:var(--g50);border:1px solid var(--g200);border-radius:12px;padding:48px;text-align:center;color:var(--g400);font-size:14px;">No payment records on file for this parent.</div>';
  } else {
    h += '<div class="twrap" style="margin:0;border-radius:12px;overflow:hidden;border:1px solid var(--g200);">';
    h += '<table style="margin:0;"><thead><tr style="background:var(--g50);"><th>Month</th><th>Amount</th><th>Submitted</th><th>Receipt</th><th>Status</th><th>Tutor Payout</th></tr></thead><tbody>';
    pays.forEach(function(p) {
      var payout = payoutMap[p.id];
      var rcpt = p.receipt_url
        ? '<a href="#" onclick="hpsOpenPrivate(\''+p.receipt_url+'\');return false;" style="color:var(--ydark);font-weight:700;font-size:12px;">View receipt</a>'
        : '<span style="color:var(--g300);font-size:12px;">&mdash;</span>';
      var stBdg = p.admin_confirmed
        ? '<span class="bdg bdg-g">Confirmed</span>'
        : (p.parent_claimed
          ? '<span class="bdg bdg-y">Pending Review</span>'
          : '<span class="bdg" style="background:var(--g100);color:var(--g600);">Not Submitted</span>');
      var poHtml = payout
        ? '<span class="bdg '+(payout.status==='processed'?'bdg-g':'bdg-y')+'">'+(payout.status==='processed'?'Paid ':'Pending ')+'&#8358;'+(parseFloat(payout.amount)||0).toLocaleString()+'</span>'
        : (p.admin_confirmed ? '<span style="font-size:11px;color:var(--g400);">No record</span>' : '<span style="font-size:11px;color:var(--g300);">&mdash;</span>');
      var rowBg = (p.parent_claimed && !p.admin_confirmed) ? 'background:#fffbeb;' : '';
      h += '<tr style="'+rowBg+'">'
        + '<td style="font-weight:700;">'+(p.month_covered||'&mdash;')+'</td>'
        + '<td style="font-weight:900;">&#8358;'+(parseFloat(p.amount)||0).toLocaleString()+'</td>'
        + '<td style="color:var(--g500);">'+p.created_at.substring(0,10)+'</td>'
        + '<td>'+rcpt+'</td><td>'+stBdg+'</td><td>'+poHtml+'</td></tr>';
    });
    h += '</tbody></table></div>';
    /* Footer totals */
    h += '<div style="margin-top:20px;background:var(--g50);border:1px solid var(--g200);border-radius:12px;padding:18px 24px;display:flex;gap:28px;flex-wrap:wrap;align-items:center;">';
    h += '<div><div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px;">Confirmed</div><div style="font-size:17px;font-weight:900;color:#16a34a;">'+confirmed.length+' of '+pays.length+'</div></div>';
    h += '<div><div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px;">Pending Review</div><div style="font-size:17px;font-weight:900;color:#d97706;">'+pendingPays.length+'</div></div>';
    h += '<div><div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px;">Not Submitted</div><div style="font-size:17px;font-weight:900;color:var(--g500);">'+notSub.length+'</div></div>';
    h += '<div style="margin-left:auto;text-align:right;"><div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px;">Net Remittance (Paid - Payout)</div><div style="font-size:20px;font-weight:900;color:var(--black);">&#8358;'+(totalPaid-payoutsProcessed).toLocaleString()+'</div></div>';
    h += '</div>';
  }

  var overlay = document.getElementById('fin-detail-overlay');
  var content = document.getElementById('fin-detail-content');
  if (!overlay || !content) return;
  content.innerHTML = h;
  overlay.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  setTimeout(function(){ overlay.style.opacity='1'; content.style.transform='translateY(0)'; }, 10);
}

function closeParentFinDetail() {
  var overlay = document.getElementById('fin-detail-overlay');
  var content = document.getElementById('fin-detail-content');
  if (!overlay) return;
  overlay.style.opacity = '0';
  if (content) content.style.transform = 'translateY(24px)';
  setTimeout(function(){ overlay.style.display='none'; document.body.style.overflow=''; }, 220);
}

async function openConfirmLatestPayment(parId) {
  try {
    var payMap = _hpsFinCache.payMap || {};
    var pays = payMap[parId] || [];
    if (!pays.length) return alert('No payments to confirm for this parent.');
    var latest = pays[0];
    if (latest.admin_confirmed) return alert('Latest payment is already confirmed.');
    if (!confirm('Confirm the latest payment for this parent? The full amount will be allocated to the tutor as payout (0% admin remittance) — adjust the split from the Payments tab if needed.')) return;
    // Goes through the guarded RPC so it's admin-checked server-side, and so
    // it actually creates the tutor payout record (the old direct PATCH here
    // skipped that step entirely).
    await db('rpc/hps_confirm_payment','POST',{
      p_admin_user_id: currentUser.id,
      p_payment_id: latest.id,
      p_remittance_amount: 0,
      p_remittance_pct: 0
    });
    await loadParentFinancials();
    openParentFinDetail(parId);
  } catch(err) { alert('Error: '+err.message); }
}

function finToggle() { /* legacy no-op: rows now open full detail */ }

function filterFinancials(searchVal) {
  var search = (searchVal||'').toLowerCase().trim();
  var statusFilter = document.getElementById('fin-filter-status');
  var sf = statusFilter ? statusFilter.value : '';
  document.querySelectorAll('.fin-par-row').forEach(function(row) {
    var name = row.getAttribute('data-name') || '';
    var email = row.getAttribute('data-email') || '';
    var hasPay = row.getAttribute('data-has-payments') === '1';
    var hasPend = row.getAttribute('data-has-pending') === '1';
    var matchSearch = !search || name.includes(search) || email.includes(search);
    var matchStatus = !sf
      || (sf === 'has-payments' && hasPay)
      || (sf === 'has-pending' && hasPend)
      || (sf === 'no-payments' && !hasPay);
    row.style.display = (matchSearch && matchStatus) ? '' : 'none';
  });
}

async function loadAdminReports() {
  var container = document.getElementById('admin-reports-container'); if (!container) return;
  try {
    var rows = await db('hps_reports','GET',null,
      'order=created_at.desc&limit=20&select=id,report_text,status,created_at,reported_by,hps_tutors(full_name),hps_users!reported_by(full_name)');
    if (!rows || rows.length === 0) { container.innerHTML = '<div class="al al-i">No reports filed yet.</div>'; return; }
    container.innerHTML = rows.map(function(r) {
      var reporter = r['hps_users!reported_by'] ? r['hps_users!reported_by'].full_name : '&mdash;';
      var tutor    = r.hps_tutors ? r.hps_tutors.full_name : '&mdash;';
      return '<div class="card" style="margin-bottom:20px;">' +
        '<div class="fxb" style="margin-bottom:14px;">' +
          '<div><div style="font-size:13px;font-weight:700;">Report from '+reporter+'</div>' +
          '<div class="tmut" style="margin-top:3px;">About: '+tutor+' &middot; '+dt(r.created_at)+'</div></div>' +
          badge(r.status)+'</div>' +
        '<div style="font-size:13px;color:var(--g600);margin-bottom:16px;">"'+r.report_text+'"</div>' +
        '<div class="fr"><label>Admin Response / Resolution</label>' +
        '<textarea rows="3" id="rep-resp-'+r.id+'" placeholder="Write your resolution notes..."></textarea></div>' +
        '<div class="flex" style="margin-top:12px;">' +
          '<button class="btn btn-p btn-sm" onclick="resolveReport(\'' + r.id + '\')">Mark Resolved</button>' +
        '</div></div>';
    }).join('');
  } catch(err) { container.innerHTML = '<div class="al al-e">'+err.message+'</div>'; }
}
async function resolveReport(repId) {
  try {
    var resp = document.getElementById('rep-resp-'+repId);
    await db('hps_reports?id=eq.'+repId,'PATCH',{ status:'resolved', admin_response: resp ? resp.value.trim() : null });
    loadAdminReports(); loadAdminDashboard();
  } catch(err) { alert('Error: '+err.message); }
}
