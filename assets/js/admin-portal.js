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

    // Recent activity — load latest events from multiple tables
    var actEl = document.getElementById('adm-recent-activity');
    if (actEl) {
      try {
        var recentApps  = await db('hps_tutors','GET',null,'order=created_at.desc&limit=3&select=full_name,created_at,status');
        var recentPays  = await db('hps_payments','GET',null,'order=created_at.desc&limit=3&select=amount,month_covered,created_at,hps_parents(hps_users(full_name))');
        var recentReqs  = await db('hps_tutor_requests','GET',null,'order=created_at.desc&limit=3&select=subjects,lga,state,created_at,hps_parents(hps_users(full_name))');
        var items = [];
        if (recentApps) recentApps.forEach(function(a){
          items.push({ time: a.created_at, text: 'Tutor application — ' + a.full_name + ' (' + (a.status||'pending') + ')' });
        });
        if (recentPays) recentPays.forEach(function(p){
          var pname = p.hps_parents && p.hps_parents.hps_users ? p.hps_parents.hps_users.full_name : 'Parent';
          items.push({ time: p.created_at, text: 'Payment ₦' + parseFloat(p.amount||0).toLocaleString() + ' — ' + pname + (p.month_covered ? ' (' + p.month_covered + ')' : '') });
        });
        if (recentReqs) recentReqs.forEach(function(r){
          var pname = r.hps_parents && r.hps_parents.hps_users ? r.hps_parents.hps_users.full_name : 'Parent';
          var subj = (r.subjects||[]).join(', ') || '—';
          items.push({ time: r.created_at, text: 'New request — ' + pname + ' · ' + subj + (r.lga ? ', ' + r.lga : '') });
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
      'order=created_at.desc&limit=30&select=id,status,subjects,lga,state,budget_range,created_at,hps_parents(hps_users(full_name))');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(6,'No requests yet.'); return; }
    tbody.innerHTML = rows.map(function(r) {
      var name = r.hps_parents && r.hps_parents.hps_users ? r.hps_parents.hps_users.full_name : '—';
      var subj = (r.subjects||[]).join(', ') || '—';
      var loc  = (r.lga||'') + (r.state ? ', '+r.state : '');
      var btn  = r.status === 'pending'
        ? '<button class="btn btn-p btn-sm" onclick="runMatchingFor(\'' + r.id + '\')">Find Match</button>'
        : '<button class="btn btn-o btn-sm">View</button>';
      return '<tr><td>'+name+'</td><td>'+subj+'</td><td>'+loc+'</td><td>'+(r.budget_range||'—')+'</td><td>'+badge(r.status)+'</td><td>'+btn+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(6, err.message); }
}

async function loadAdminTutors(filterState) {
  var tbody = document.getElementById('tutors-tbody'); if (!tbody) return;
  try {
    var qs = 'order=created_at.desc&limit=50&select=id,full_name,subjects,state,lga,gender,status';
    if (filterState) qs += '&state=eq.'+encodeURIComponent(filterState);
    var rows = await db('hps_tutors','GET',null,qs);
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(6,'No tutors yet.'); return; }
    tbody.innerHTML = rows.map(function(t) {
      var subj = (t.subjects||[]).join(', ') || '—';
      var loc  = (t.lga||'') + (t.state ? ', '+t.state : '');
      return '<tr><td>'+t.full_name+'</td><td>'+subj+'</td><td>'+loc+'</td><td>'+(t.gender||'—')+'</td><td>'+badge(t.status)+'</td><td><button class="btn btn-o btn-sm">View</button></td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(6, err.message); }
}
function filterTutors(val) {
  var rows = document.querySelectorAll('#tutors-tbody tr');
  rows.forEach(function(r){ r.style.display = r.textContent.toLowerCase().includes(val.toLowerCase())?'':'none'; });
}
function filterByState(val) { loadAdminTutors(val); }


async function loadAdminApplications() {
  var container = document.getElementById('admin-apps-container'); if (!container) return;
  try {
    var rows = await db('hps_tutors','GET',null,'status=eq.pending&order=created_at.desc&select=id,full_name,email,phone,degree,subjects,class_levels,state,lga,gender,application_notes,linkedin_url,profile_photo_url,created_at');
    if (!rows || rows.length === 0) { container.innerHTML = '<div class="al al-i">No pending applications.</div>'; return; }
    container.innerHTML = '<div style="display:flex;flex-direction:column;gap:8px;">' +
      rows.map(function(a, idx) {
        var subj   = (a.subjects||[]).join(', ') || '—';
        var levels = (a.class_levels||[]).join(', ') || '—';
        var linkedin = a.linkedin_url
          ? '<a href="'+a.linkedin_url+'" target="_blank" style="color:var(--ydark);word-break:break-all;">'+a.linkedin_url+'</a>'
          : '<span style="color:var(--g400);">Not provided</span>';
        var photoHtml = photoImg(a.profile_photo_url, 56, 'border:2px solid var(--g200);flex-shrink:0;', a.full_name);
        var created = a.created_at ? a.created_at.substring(0,10) : '—';
        return '<div style="border:1px solid var(--g200);border-radius:12px;overflow:hidden;">' +
          // Header row — always visible, click to expand
          '<div style="display:flex;align-items:center;gap:12px;padding:14px 18px;cursor:pointer;background:var(--white);user-select:none;" onclick="toggleApp(\'app-body-'+a.id+'\')" id="app-hdr-'+a.id+'">' +
            photoHtml +
            '<div style="flex:1;min-width:0;">' +
              '<div style="font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+a.full_name+'</div>' +
              '<div style="font-size:12px;color:var(--g400);margin-top:2px;">'+(a.gender||'')+' &middot; '+(a.state||'')+', '+(a.lga||'')+' &middot; '+created+'</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">' +
              '<span class="bdg bdg-y" style="font-size:11px;">Pending</span>' +
              '<span style="font-size:18px;color:var(--g400);transition:transform .2s;" id="app-chevron-'+a.id+'">›</span>' +
            '</div>' +
          '</div>' +
          // Expandable body
          '<div id="app-body-'+a.id+'" style="display:none;border-top:1px solid var(--g100);padding:18px;background:var(--g50);">' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:14px;">' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;">' +
                '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Email</div>' +
                '<div style="font-size:13px;">'+a.email+'</div>' +
              '</div>' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;">' +
                '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Phone</div>' +
                '<div style="font-size:13px;">'+(a.phone||'—')+'</div>' +
              '</div>' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;">' +
                '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Qualification</div>' +
                '<div style="font-size:13px;">'+(a.degree||'—')+'</div>' +
              '</div>' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;">' +
                '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Subjects</div>' +
                '<div style="font-size:13px;">'+subj+'</div>' +
              '</div>' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;">' +
                '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Class Levels</div>' +
                '<div style="font-size:13px;">'+levels+'</div>' +
              '</div>' +
              '<div style="background:var(--white);border-radius:8px;padding:10px 14px;">' +
                '<div style="font-size:10px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">LinkedIn</div>' +
                '<div style="font-size:13px;">'+linkedin+'</div>' +
              '</div>' +
            '</div>' +
            '<div style="font-size:11px;font-weight:700;color:var(--g400);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px;">Notes</div>' +
            '<div style="font-size:13px;color:var(--g600);line-height:1.7;margin-bottom:16px;">'+(a.application_notes||'No additional notes.')+'</div>' +
            '<div class="flex" id="app-btns-'+a.id+'">' +
              '<button class="btn btn-grn btn-sm" onclick="approveApp(\''+a.id+'\', this)">Approve</button>' +
              '<button class="btn btn-red btn-sm" onclick="rejectApp(\''+a.id+'\', this)">Reject</button>' +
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
  btn.textContent = '…'; btn.disabled = true;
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
      var existing = await db('hps_users','GET',null,'email=eq.'+encodeURIComponent(loginEmail)+'&select=id,role');
      var userId;
      if (existing && existing.length > 0) {
        // BUGFIX: never silently reuse an account that belongs to a different
        // role. Doing so left the account's role as 'parent' (or whatever it
        // already was) while pointing hps_tutors.user_id at it — so the tutor's
        // login would authenticate fine but showPortal() would then send them
        // to their OLD role's portal (e.g. the parent portal), because role is
        // read straight from hps_users. Block it and surface a clear message
        // instead of silently corrupting the account.
        if (existing[0].role !== 'tutor') {
          throw new Error(
            'This email (' + loginEmail + ') is already registered as a "' + existing[0].role + '" account. ' +
            'Approving now would incorrectly attach the tutor role to that existing account and send them to the wrong portal on login. ' +
            'Ask the applicant to use a different email for their tutor account, or resolve the conflict manually first.'
          );
        }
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
      'Hello ' + tutor.full_name.split(' ')[0] + '! 🎉\n\n' +
      'Congratulations! Your application to Home Prep School has been APPROVED.\n\n' +
      '📧 Login Email: ' + loginEmail + '\n' +
      '🔑 Default Password: ' + defaultPassword + '\n' +
      '🌐 Portal Link: https://homeprepschool.com\n\n' +
      'Please log in and change your password immediately from your Profile page.\n\n' +
      'Welcome to the HPS family! 🏫'
    );
    var waPhone = (tutor.phone||'').replace(/[^0-9]/g,'');
    if (waPhone.startsWith('0')) waPhone = '234' + waPhone.slice(1);
    var waUrl = 'https://wa.me/' + (waPhone || '') + '?text=' + waMsg;
    document.getElementById('app-btns-'+tutorId).innerHTML =
      '<div style="font-size:12px;line-height:1.8;">' +
        '<span class="bdg bdg-g" style="padding:6px 12px;display:block;margin-bottom:6px;">✅ Approved</span>' +
        '<span style="color:var(--g600);">Login: <strong>'+loginEmail+'</strong><br>Default password: <strong>'+defaultPassword+'</strong></span>' +
        '<div style="margin-top:10px;">' +
          '<a href="'+waUrl+'" target="_blank" style="display:inline-flex;align-items:center;gap:7px;background:#25D366;color:#fff;font-weight:700;font-size:12px;padding:8px 14px;border-radius:8px;text-decoration:none;">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>' +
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
  btn.textContent = '…'; btn.disabled = true;
  try {
    await db('hps_tutors?id=eq.'+tutorId,'PATCH',{ status:'rejected' });
    document.getElementById('app-btns-'+tutorId).innerHTML = '<span class="bdg bdg-r" style="padding:6px 12px;">Rejected</span>';
    loadAdminDashboard();
  } catch(err) { btn.textContent='Reject'; btn.disabled=false; alert('Error: '+err.message); }
}

async function loadAdminPayments() {
  var tbody = document.getElementById('admin-payments-tbody'); if (!tbody) return;
  try {
    var rows = await db('hps_payments','GET',null,
      'order=created_at.desc&limit=50&select=id,amount,month_covered,parent_claimed,admin_confirmed,receipt_url,admin_remittance_amount,admin_commission_pct,tutor_payout_amount,status,payment_method,hps_parents(hps_users(full_name))');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(9,'No payments yet.'); return; }
    tbody.innerHTML = rows.map(function(p) {
      var name = p.hps_parents && p.hps_parents.hps_users ? p.hps_parents.hps_users.full_name : '—';
      var receiptHtml = p.receipt_url
        ? '<a href="#" onclick="hpsOpenPrivate(\''+p.receipt_url+'\');return false;" style="color:var(--ydark);font-weight:600;font-size:12px;">📎 View</a>'
        : '<span style="color:var(--g400);font-size:12px;">None</span>';
      var methodBadge = p.payment_method === 'paystack'
        ? '<span class="bdg bdg-g" style="font-size:10px;">Paystack</span>'
        : '<span class="bdg bdg-b" style="font-size:10px;">Transfer</span>';

      if (p.admin_confirmed) {
        var remAmt = p.admin_remittance_amount != null ? money(p.admin_remittance_amount) : '—';
        var tutAmt = p.tutor_payout_amount != null ? '<span style="color:var(--green);font-weight:700;">'+money(p.tutor_payout_amount)+'</span>' : '—';
        return '<tr>'+
          '<td>'+name+'</td>'+
          '<td>'+(p.month_covered||'—')+'</td>'+
          '<td>'+money(p.amount)+'</td>'+
          '<td>'+methodBadge+'</td>'+
          '<td>'+receiptHtml+'</td>'+
          '<td>'+remAmt+'</td>'+
          '<td>'+tutAmt+'</td>'+
          '<td>'+badge('confirmed')+'</td>'+
          '<td><span style="font-size:12px;color:var(--g400);">Done</span></td>'+
        '</tr>';
      }

      // Pending — show inline remittance fields
      var amt = parseFloat(p.amount)||0;
      var defaultPct = 20;
      var defaultRem = Math.round(amt * defaultPct / 100);
      var defaultTut = amt - defaultRem;
      return '<tr id="pay-row-'+p.id+'">'+
        '<td>'+name+'</td>'+
        '<td>'+(p.month_covered||'—')+'</td>'+
        '<td><strong>'+money(p.amount)+'</strong></td>'+
        '<td>'+methodBadge+'</td>'+
        '<td>'+receiptHtml+'</td>'+
        '<td style="min-width:180px;">'+
          '<div style="display:flex;align-items:center;gap:6px;">'+
            '<input type="number" id="rem-pct-'+p.id+'" value="'+defaultPct+'" min="0" max="100" style="width:60px;padding:6px 8px;font-size:12px;" placeholder="%" onchange="calcRemittance(\''+p.id+'\','+amt+')" oninput="calcRemittance(\''+p.id+'\','+amt+')"/>'+
            '<span style="font-size:11px;color:var(--g400);">%</span>'+
            '<input type="number" id="rem-amt-'+p.id+'" value="'+defaultRem+'" min="0" style="width:80px;padding:6px 8px;font-size:12px;" placeholder="₦" onchange="calcRemittanceFromAmt(\''+p.id+'\','+amt+')" oninput="calcRemittanceFromAmt(\''+p.id+'\','+amt+')"/>'+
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
  } catch(err) { tbody.innerHTML = emptyRow(9, err.message); }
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
  btn.textContent='…'; btn.disabled=true;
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
      var name = p.hps_tutors ? p.hps_tutors.full_name : '—';
      var action = p.status==='processed'
        ? '<span style="font-size:12px;color:var(--g400);">Done</span>'
        : '<button class="btn btn-p btn-sm" onclick="processPayout(\'' + p.id + '\',this)">Process Payout</button>';
      return '<tr><td>'+name+'</td><td>'+(p.month_covered||'—')+'</td><td>'+money(p.amount)+'</td><td>'+badge(p.status)+'</td><td>'+action+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(5, err.message); }
}
async function processPayout(payoutId, btn) {
  btn.textContent='…'; btn.disabled=true;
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


async function loadParentFinancials() {
  var container = document.getElementById('admin-financials-container');
  if (!container) return;
  container.innerHTML = '<div style="text-align:center;padding:24px;color:var(--g400);">Loading…</div>';
  try {
    // 1. Load all parents with their user details
    var parents = await db('hps_parents','GET',null,
      'order=created_at.desc&limit=60&select=id,state,lga,created_at,hps_users(full_name,email)');
    if (!parents || parents.length === 0) {
      container.innerHTML = '<div class="al al-i">No parent accounts yet.</div>'; return;
    }

    // 2. Load all payments (with parent_id)
    var allPays = await db('hps_payments','GET',null,
      'order=created_at.desc&limit=200&select=id,parent_id,amount,month_covered,status,admin_confirmed,parent_claimed,created_at,receipt_url,tutor_payout_amount,admin_remittance_amount');

    // 3. Load all tutor payouts (linked via payment_id)
    var allPayouts = await db('hps_tutor_payouts','GET',null,
      'order=created_at.desc&limit=200&select=id,payment_id,amount,status,month_covered');

    // Build payment → payout map
    var payoutMap = {};
    (allPayouts||[]).forEach(function(po){ payoutMap[po.payment_id] = po; });

    // Group payments by parent_id
    var payMap = {};
    (allPays||[]).forEach(function(p){
      if (!payMap[p.parent_id]) payMap[p.parent_id] = [];
      payMap[p.parent_id].push(p);
    });

    // Summary cards at top
    var totalConfirmed = (allPays||[]).filter(function(p){ return p.admin_confirmed; })
      .reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
    var totalPending = (allPays||[]).filter(function(p){ return p.parent_claimed && !p.admin_confirmed; })
      .reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
    var totalPayoutsProcessed = (allPayouts||[]).filter(function(p){ return p.status==='processed'; })
      .reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
    var totalPayoutsPending = (allPayouts||[]).filter(function(p){ return p.status==='pending'; })
      .reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);

    var html = '<div class="srow" style="margin-bottom:24px;">' +
      '<div class="scard"><div class="slbl">Total Confirmed Received</div><div class="sval" style="color:var(--green);font-size:1.1rem;">₦'+totalConfirmed.toLocaleString()+'</div></div>' +
      '<div class="scard"><div class="slbl">Payments Pending Confirmation</div><div class="sval" style="color:var(--ydark);font-size:1.1rem;">₦'+totalPending.toLocaleString()+'</div></div>' +
      '<div class="scard"><div class="slbl">Tutor Payouts Processed</div><div class="sval" style="font-size:1.1rem;">₦'+totalPayoutsProcessed.toLocaleString()+'</div></div>' +
      '<div class="scard"><div class="slbl">Tutor Payouts Pending</div><div class="sval" style="color:var(--ydark);font-size:1.1rem;">₦'+totalPayoutsPending.toLocaleString()+'</div></div>' +
      '</div>';

    // Search bar
    html += '<div style="display:flex;gap:12px;align-items:center;margin-bottom:16px;flex-wrap:wrap;">' +
      '<input type="text" id="fin-search" placeholder="Search parent name or email…" style="max-width:320px;" oninput="filterFinancials(this.value)"/>' +
      '<select id="fin-filter-status" style="width:auto;" onchange="filterFinancials(document.getElementById(\'fin-search\').value)">' +
        '<option value="">All Parents</option>' +
        '<option value="has-payments">Has Payments</option>' +
        '<option value="has-pending">Has Pending</option>' +
        '<option value="no-payments">No Payments</option>' +
      '</select>' +
    '</div>';

    // Per-parent accordion table
    html += '<div id="fin-parent-list" style="display:flex;flex-direction:column;gap:8px;">';

    parents.forEach(function(par) {
      var u = par.hps_users || {};
      var name = u.full_name || '—';
      var email = u.email || '—';
      var pays = payMap[par.id] || [];
      var confirmed = pays.filter(function(p){ return p.admin_confirmed; });
      var pendingPays = pays.filter(function(p){ return p.parent_claimed && !p.admin_confirmed; });
      var totalPaid = confirmed.reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
      var totalPend = pendingPays.reduce(function(s,p){ return s+(parseFloat(p.amount)||0); }, 0);
      var lastPayDate = pays.length ? pays[0].created_at.substring(0,10) : null;

      // Payout status for confirmed payments
      var payoutsForParent = confirmed.map(function(p){ return payoutMap[p.id]; }).filter(Boolean);
      var payoutsProcessed = payoutsForParent.filter(function(po){ return po.status==='processed'; })
        .reduce(function(s,po){ return s+(parseFloat(po.amount)||0); }, 0);
      var payoutsPending2 = payoutsForParent.filter(function(po){ return po.status==='pending'; })
        .reduce(function(s,po){ return s+(parseFloat(po.amount)||0); }, 0);

      var statusDot = pendingPays.length > 0
        ? '<span style="width:8px;height:8px;border-radius:50%;background:var(--ydark);display:inline-block;margin-right:6px;" title="Has pending payment"></span>'
        : (pays.length > 0
          ? '<span style="width:8px;height:8px;border-radius:50%;background:#4ade80;display:inline-block;margin-right:6px;" title="All confirmed"></span>'
          : '<span style="width:8px;height:8px;border-radius:50%;background:var(--g200);display:inline-block;margin-right:6px;" title="No payments"></span>');

      var dataAttrs = 'data-name="'+name.toLowerCase()+'" data-email="'+email.toLowerCase()+'" data-has-payments="'+(pays.length>0?'1':'0')+'" data-has-pending="'+(pendingPays.length>0?'1':'0')+'"';

      html += '<div class="fin-par-row" '+dataAttrs+' style="border:1px solid var(--g200);border-radius:12px;overflow:hidden;">';

      // Header row (clickable)
      html += '<div style="display:grid;grid-template-columns:1fr auto auto auto auto;align-items:center;gap:12px;padding:12px 18px;cursor:pointer;background:var(--white);user-select:none;" onclick="finToggle(\'fin-body-\'+par.id+\'\')">'; 
      html += '<div style="min-width:0;"><div style="font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+statusDot+name+'</div><div style="font-size:11px;color:var(--g400);margin-top:2px;">'+email+' &middot; Joined '+dt(par.created_at)+'</div></div>';
      html += '<div style="text-align:right;white-space:nowrap;"><div style="font-size:10px;color:var(--g400);text-transform:uppercase;letter-spacing:.4px;">Paid</div><div style="font-size:14px;font-weight:800;color:var(--green);">'+(totalPaid>0?'₦'+totalPaid.toLocaleString():'—')+'</div></div>';
      html += '<div style="text-align:right;white-space:nowrap;"><div style="font-size:10px;color:var(--g400);text-transform:uppercase;letter-spacing:.4px;">Pending</div><div style="font-size:14px;font-weight:800;color:'+(totalPend>0?'var(--ydark)':'var(--g400)')+';"> '+(totalPend>0?'₦'+totalPend.toLocaleString():'—')+'</div></div>';
      html += '<div style="text-align:right;white-space:nowrap;"><div style="font-size:10px;color:var(--g400);text-transform:uppercase;letter-spacing:.4px;">Last Pay</div><div style="font-size:12px;font-weight:600;">'+(lastPayDate||'—')+'</div></div>';
      html += '<span style="font-size:18px;color:var(--g400);transition:transform .2s;" id="fin-chevron-'+par.id+'">›</span>';
      html += '</div>';

      // Detail body (hidden by default)
      html += '<div id="fin-body-'+par.id+'" style="display:none;border-top:1px solid var(--g100);padding:16px 18px;background:var(--g50);">';

      if (pays.length === 0) {
        html += '<div style="text-align:center;padding:16px;color:var(--g400);font-size:13px;">No payment records for this parent.</div>';
      } else {
        // Mini summary row
        html += '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px;">';
        html += '<div style="background:var(--white);border:1px solid var(--g200);border-radius:8px;padding:10px 14px;flex:1;min-width:120px;text-align:center;"><div style="font-size:10px;color:var(--g400);text-transform:uppercase;letter-spacing:.4px;margin-bottom:3px;">Payments Made</div><div style="font-size:18px;font-weight:900;color:var(--green);">₦'+totalPaid.toLocaleString()+'</div></div>';
        html += '<div style="background:var(--white);border:1px solid var(--g200);border-radius:8px;padding:10px 14px;flex:1;min-width:120px;text-align:center;"><div style="font-size:10px;color:var(--g400);text-transform:uppercase;letter-spacing:.4px;margin-bottom:3px;">Pending Confirmation</div><div style="font-size:18px;font-weight:900;color:var(--ydark);">'+(totalPend>0?'₦'+totalPend.toLocaleString():'₦0')+'</div></div>';
        html += '<div style="background:var(--white);border:1px solid var(--g200);border-radius:8px;padding:10px 14px;flex:1;min-width:120px;text-align:center;"><div style="font-size:10px;color:var(--g400);text-transform:uppercase;letter-spacing:.4px;margin-bottom:3px;">Tutor Payout Processed</div><div style="font-size:18px;font-weight:900;">'+(payoutsProcessed>0?'₦'+payoutsProcessed.toLocaleString():'₦0')+'</div></div>';
        html += '<div style="background:var(--white);border:1px solid var(--g200);border-radius:8px;padding:10px 14px;flex:1;min-width:120px;text-align:center;"><div style="font-size:10px;color:var(--g400);text-transform:uppercase;letter-spacing:.4px;margin-bottom:3px;">Tutor Payout Pending</div><div style="font-size:18px;font-weight:900;color:'+(payoutsPending2>0?'var(--ydark)':'var(--g400)')+';"> '+(payoutsPending2>0?'₦'+payoutsPending2.toLocaleString():'₦0')+'</div></div>';
        html += '</div>';

        // Payment records table
        html += '<div class="twrap" style="margin:0;">';
        html += '<table><thead><tr><th>Month</th><th>Amount</th><th>Date Submitted</th><th>Receipt</th><th>Payment Status</th><th>Tutor Payout</th></tr></thead><tbody>';
        pays.forEach(function(p) {
          var payout = payoutMap[p.id];
          var receiptHtml = p.receipt_url
            ? '<a href="#" onclick="hpsOpenPrivate(\''+p.receipt_url+'\');return false;" style="color:var(--ydark);font-weight:600;font-size:12px;">📎 View</a>'
            : '<span style="color:var(--g400);font-size:12px;">None</span>';
          var payStatusBadge = p.admin_confirmed
            ? '<span class="bdg bdg-g" style="font-size:11px;">Confirmed</span>'
            : (p.parent_claimed
              ? '<span class="bdg bdg-y" style="font-size:11px;">Pending Review</span>'
              : '<span class="bdg" style="font-size:11px;background:var(--g100);color:var(--g600);">Not Submitted</span>');
          var payoutHtml = payout
            ? ('<span class="bdg '+(payout.status==='processed'?'bdg-g':'bdg-y')+'" style="font-size:11px;">'+
               (payout.status==='processed'?'Paid ':'Pending ')+
               '₦'+(parseFloat(payout.amount)||0).toLocaleString()+'</span>')
            : (p.admin_confirmed
              ? '<span style="font-size:11px;color:var(--g400);">No payout record</span>'
              : '<span style="font-size:11px;color:var(--g400);">—</span>');
          html += '<tr>'+
            '<td>'+(p.month_covered||'—')+'</td>'+
            '<td style="font-weight:700;">₦'+(parseFloat(p.amount)||0).toLocaleString()+'</td>'+
            '<td>'+p.created_at.substring(0,10)+'</td>'+
            '<td>'+receiptHtml+'</td>'+
            '<td>'+payStatusBadge+'</td>'+
            '<td>'+payoutHtml+'</td>'+
          '</tr>';
        });
        html += '</tbody></table></div>';
      }
      html += '</div>'; // fin-body
      html += '</div>'; // fin-par-row
    });

    html += '</div>'; // fin-parent-list
    container.innerHTML = html;

  } catch(err) {
    container.innerHTML = '<div class="al al-e">Error loading financial statements: '+err.message+'</div>';
  }
}

function finToggle(bodyId) {
  var body = document.getElementById(bodyId);
  if (!body) return;
  var parId = bodyId.replace('fin-body-','');
  var chevron = document.getElementById('fin-chevron-'+parId);
  var open = body.style.display === 'none';
  body.style.display = open ? 'block' : 'none';
  if (chevron) chevron.style.transform = open ? 'rotate(90deg)' : '';
}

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
      var reporter = r['hps_users!reported_by'] ? r['hps_users!reported_by'].full_name : '—';
      var tutor    = r.hps_tutors ? r.hps_tutors.full_name : '—';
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

// ================================================================
