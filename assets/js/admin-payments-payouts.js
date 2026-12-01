async function loadAdminPayments() {
  var tbody = document.getElementById('admin-payments-tbody'); if (!tbody) return;
  try {
    var rows = await db('hps_payments','GET',null,
      'order=created_at.desc&limit=50&select=id,amount,month_covered,parent_claimed,admin_confirmed,receipt_url,admin_remittance_amount,admin_commission_pct,tutor_payout_amount,status,hps_parents(hps_users(full_name))');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(8,'No payments yet.'); return; }
    tbody.innerHTML = rows.map(function(p) {
      var name = p.hps_parents && p.hps_parents.hps_users ? p.hps_parents.hps_users.full_name : '&mdash;';
      var receiptHtml = p.receipt_url
        ? '<a href="#" onclick="hpsOpenPrivate(\''+p.receipt_url+'\');return false;" style="color:var(--ydark);font-weight:600;font-size:12px;">&#128206; View</a>'
        : '<span style="color:var(--g400);font-size:12px;">None</span>';

      if (p.admin_confirmed) {
        var remAmt = p.admin_remittance_amount != null ? money(p.admin_remittance_amount) : '&mdash;';
        var tutAmt = p.tutor_payout_amount != null ? '<span style="color:var(--green);font-weight:700;">'+money(p.tutor_payout_amount)+'</span>' : '&mdash;';
        return '<tr>'+
          '<td>'+name+'</td>'+
          '<td>'+(p.month_covered||'&mdash;')+'</td>'+
          '<td>'+money(p.amount)+'</td>'+
          '<td>'+receiptHtml+'</td>'+
          '<td>'+remAmt+'</td>'+
          '<td>'+tutAmt+'</td>'+
          '<td>'+badge('confirmed')+'</td>'+
          '<td><span style="font-size:12px;color:var(--g400);">Done</span></td>'+
        '</tr>';
      }

      // Pending &mdash; show inline remittance fields
      var amt = parseFloat(p.amount)||0;
      var defaultPct = 20;
      var defaultRem = Math.round(amt * defaultPct / 100);
      var defaultTut = amt - defaultRem;
      return '<tr id="pay-row-'+p.id+'">'+
        '<td>'+name+'</td>'+
        '<td>'+(p.month_covered||'&mdash;')+'</td>'+
        '<td><strong>'+money(p.amount)+'</strong></td>'+
        '<td>'+receiptHtml+'</td>'+
        '<td style="min-width:180px;">'+
          '<div style="display:flex;align-items:center;gap:6px;">'+
            '<input type="number" id="rem-pct-'+p.id+'" value="'+defaultPct+'" min="0" max="100" style="width:60px;padding:6px 8px;font-size:12px;" placeholder="%" onchange="calcRemittance(\''+p.id+'\','+amt+')" oninput="calcRemittance(\''+p.id+'\','+amt+')"/>'+
            '<span style="font-size:11px;color:var(--g400);">%</span>'+
            '<input type="number" id="rem-amt-'+p.id+'" value="'+defaultRem+'" min="0" style="width:80px;padding:6px 8px;font-size:12px;" placeholder="&#8358;" onchange="calcRemittanceFromAmt(\''+p.id+'\','+amt+')" oninput="calcRemittanceFromAmt(\''+p.id+'\','+amt+')"/>'+
          '</div>'+
          '<div style="font-size:10px;color:var(--g400);margin-top:3px;">Admin keeps this amount</div>'+
        '</td>'+
        '<td style="min-width:120px;">'+
          '<span id="tut-payout-display-'+p.id+'" style="font-size:14px;font-weight:800;color:var(--green);">'+money(defaultTut)+'</span>'+
          '<div style="font-size:10px;color:var(--g400);margin-top:2px;">Tutor receives</div>'+
        '</td>'+
        '<td>'+badge(p.status||'pending')+'</td>'+
        '<td>'+
          '<button class="btn btn-grn btn-sm" onclick="confirmPayment(\''+p.id+'\','+amt+',this)" style="white-space:nowrap;">Confirm & Set Payout</button>'+
        '</td>'+
      '</tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(8, err.message); }
}

function calcRemittance(payId, totalAmt) {
  var pctEl = document.getElementById('rem-pct-'+payId);
  var amtEl = document.getElementById('rem-amt-'+payId);
  var dispEl = document.getElementById('tut-payout-display-'+payId);
  if (!pctEl || !amtEl || !dispEl) return;
  var pct = parseFloat(pctEl.value)||0;
  var rem = Math.round(totalAmt * pct / 100);
  amtEl.value = rem;
  var tutPayout = totalAmt - rem;
  dispEl.textContent = money(tutPayout);
  dispEl.style.color = tutPayout > 0 ? 'var(--green)' : 'var(--red)';
}

function calcRemittanceFromAmt(payId, totalAmt) {
  var pctEl = document.getElementById('rem-pct-'+payId);
  var amtEl = document.getElementById('rem-amt-'+payId);
  var dispEl = document.getElementById('tut-payout-display-'+payId);
  if (!pctEl || !amtEl || !dispEl) return;
  var rem = parseFloat(amtEl.value)||0;
  var pct = totalAmt > 0 ? Math.round((rem/totalAmt)*100*10)/10 : 0;
  pctEl.value = pct;
  var tutPayout = totalAmt - rem;
  dispEl.textContent = money(tutPayout);
  dispEl.style.color = tutPayout > 0 ? 'var(--green)' : 'var(--red)';
}
async function confirmPayment(payId, totalAmt, btn) {
  var pctEl = document.getElementById('rem-pct-'+payId);
  var amtEl = document.getElementById('rem-amt-'+payId);
  var remAmt = parseFloat(amtEl ? amtEl.value : 0)||0;
  var remPct = parseFloat(pctEl ? pctEl.value : 0)||0;
  var tutorPayoutAmt = totalAmt - remAmt;
  if (tutorPayoutAmt < 0) { alert('Remittance cannot exceed the total payment amount.'); return; }
  btn.textContent='...'; btn.disabled=true;
  try {
    // All writes (payment confirm, payout record, tutor pending_payout) happen
    // server-side inside this SECURITY DEFINER function, which itself checks
    // that currentUser.id belongs to an active admin before touching anything.
    var result = await db('rpc/hps_confirm_payment','POST',{
      p_admin_user_id: currentUser.id,
      p_payment_id: payId,
      p_remittance_amount: remAmt,
      p_remittance_pct: remPct
    });

    // Notify tutor + parent using the details the RPC handed back
    if (result && result.tutor_id) {
      var tutorUserRow = await db('hps_tutors','GET',null,'id=eq.'+result.tutor_id+'&select=user_id');
      if (tutorUserRow && tutorUserRow[0] && tutorUserRow[0].user_id) {
        db('hps_notifications','POST',{
          user_id: tutorUserRow[0].user_id,
          title: 'Earnings Update',
          message: 'A payment of '+money(result.tutor_payout_amount)+' has been allocated to you for '+(result.month_covered||'this month')+'. Awaiting processing.'
        }).catch(function(){});
      }
    }
    if (result && result.parent_id) {
      var par = await db('hps_parents','GET',null,'id=eq.'+result.parent_id+'&select=user_id');
      if (par && par[0]) {
        db('hps_notifications','POST',{
          user_id: par[0].user_id, title: 'Payment Confirmed',
          message: 'Your payment of '+money(result.amount)+' for '+result.month_covered+' has been confirmed by admin.'
        }).catch(function(){});
        var parUser = await db('hps_users','GET',null,'id=eq.'+par[0].user_id+'&select=email,full_name');
        if (parUser && parUser[0]) {
          emailPaymentConfirmed(parUser[0].email, parUser[0].full_name, result.amount, result.month_covered).catch(function(){});
        }
      }
    }

    loadAdminPayments();
    loadAdminDashboard();
  } catch(err) { btn.textContent='Confirm & Set Payout'; btn.disabled=false; alert('Error: '+err.message); }
}

async function loadAdminPayouts() {
  var tbody = document.getElementById('admin-payouts-tbody'); if (!tbody) return;
  try {
    var rows = await db('hps_tutor_payouts','GET',null,
      'order=created_at.desc&limit=30&select=id,amount,month_covered,status,hps_tutors(full_name)');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(5,'No payout records yet.'); return; }
    tbody.innerHTML = rows.map(function(p) {
      var name = p.hps_tutors ? p.hps_tutors.full_name : '&mdash;';
      var action = p.status==='processed'
        ? '<span style="font-size:12px;color:var(--g400);">Done</span>'
        : '<button class="btn btn-p btn-sm" onclick="processPayout(\'' + p.id + '\',this)">Process Payout</button>';
      return '<tr><td>'+name+'</td><td>'+(p.month_covered||'&mdash;')+'</td><td>'+money(p.amount)+'</td><td>'+badge(p.status)+'</td><td>'+action+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(5, err.message); }
}
async function processPayout(payoutId, btn) {
  btn.textContent='...'; btn.disabled=true;
  try {
    // Status flip + tutor total_earned/pending_payout update happen server-side
    // inside this SECURITY DEFINER function, which checks currentUser.id is an
    // active admin before touching anything.
    var result = await db('rpc/hps_process_payout','POST',{
      p_admin_user_id: currentUser.id,
      p_payout_id: payoutId
    });

    if (result && result.tutor_id) {
      var tutRow = await db('hps_tutors','GET',null,'id=eq.'+result.tutor_id+'&select=user_id');
      if (tutRow && tutRow[0] && tutRow[0].user_id) {
        db('hps_notifications','POST',{
          user_id: tutRow[0].user_id,
          title: 'Payout Processed',
          message: money(result.amount)+' has been processed to you for '+(result.month_covered||'this month')+'. Check your earnings.'
        }).catch(function(){});
      }
    }
    var row = btn.closest('tr');
    row.cells[3].innerHTML = badge('processed');
    row.cells[4].innerHTML = '<span style="font-size:12px;color:var(--g400);">Done</span>';
    loadAdminDashboard();
  } catch(err) { btn.textContent='Process Payout'; btn.disabled=false; alert('Error: '+err.message); }
}
