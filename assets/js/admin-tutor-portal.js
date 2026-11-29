// ================================================================
// TUTOR PORTAL
// ================================================================
async function getTutorRow() {
  var rows = await db('hps_tutors','GET',null,'user_id=eq.'+currentUser.id+'&select=id,full_name,subjects,status,degree,state,lga,phone,address,class_levels');
  return (rows && rows.length > 0) ? rows[0] : null;
}

async function loadTutorDashboard() {
  try {
    var t = await getTutorRow(); if (!t) return;
    // Pre-fill profile fields from live data
    var setVal = function(id,val){ var e=document.getElementById(id); if(e && val!=null) e.value=val; };
    setVal('tp-name', t.full_name);
    setVal('tp-phone', t.phone);
    setVal('tp-address', t.address);
    setVal('tp-lga', t.lga);
    setVal('tp-degree', t.degree);
    setVal('tp-subjects', (t.subjects||[]).join(', '));
    setVal('tp-levels', (t.class_levels||[]).join(', '));
    if (t.state) { var sel=document.getElementById('tp-state'); if(sel){ for(var i=0;i<sel.options.length;i++){if(sel.options[i].value===t.state||sel.options[i].text===t.state){sel.selectedIndex=i;break;}} } }

    if (t.status !== 'approved') {
      var gs = document.querySelector('#tutor-page-dashboard .pgs');
      if (gs) gs.textContent = 'Your application is ' + t.status + '. You will be notified when approved.';
      return;
    }

    var engs = await db('hps_engagements','GET',null,'tutor_id=eq.'+t.id+'&status=eq.active&select=id');
    var tc = document.querySelector('.tut-clients'); if (tc) tc.textContent = engs ? engs.length : '0';

    var totalSess = 0;
    if (engs && engs.length > 0) {
      var ids = engs.map(function(e){return e.id;}).join(',');
      var sessions = await db('hps_sessions','GET',null,'engagement_id=in.('+ids+')&status=eq.completed&select=id');
      totalSess = sessions ? sessions.length : 0;
      var ts = document.querySelector('.tut-sessions'); if (ts) ts.textContent = totalSess;
    } else {
      var ts2 = document.querySelector('.tut-sessions'); if (ts2) ts2.textContent = '0';
    }

    var processed = await db('hps_tutor_payouts','GET',null,'tutor_id=eq.'+t.id+'&status=eq.processed&select=amount');
    var total = processed ? processed.reduce(function(a,p){return a+parseFloat(p.amount||0);},0) : 0;
    var pending = await db('hps_tutor_payouts','GET',null,'tutor_id=eq.'+t.id+'&status=eq.pending&select=amount');
    var pend = pending ? pending.reduce(function(a,p){return a+parseFloat(p.amount||0);},0) : 0;
    var te = document.querySelector('.tut-earned'); if (te) te.textContent = money(total);
    var tp = document.querySelector('.tut-pending'); if (tp) tp.textContent = money(pend);

    // Populate earnings page summary cards too
    var et = document.querySelector('.tut-earn-total'); if (et) et.textContent = money(total);
    var ey = document.querySelector('.tut-earn-year'); if (ey) ey.textContent = money(total);
    var ep = document.querySelector('.tut-earn-pend'); if (ep) ep.textContent = money(pend);

    // Show next session if any
    var wrap = document.getElementById('tut-next-session-wrap');
    if (wrap) {
      if (engs && engs.length > 0) {
        var ids2 = engs.map(function(e){return e.id;}).join(',');
        var upcoming = await db('hps_sessions','GET',null,
          'engagement_id=in.('+ids2+')&status=eq.scheduled&order=session_date.asc&limit=1&select=session_date,session_time,hps_engagements(hps_parents(hps_users(full_name)))');
        if (upcoming && upcoming.length > 0) {
          var s = upcoming[0];
          var pname = s.hps_engagements && s.hps_engagements.hps_parents && s.hps_engagements.hps_parents.hps_users ? s.hps_engagements.hps_parents.hps_users.full_name : 'Client';
          wrap.textContent = 'Next scheduled session: ' + dt(s.session_date) + (s.session_time ? ' at ' + s.session_time : '') + ' &mdash; ' + pname;
          wrap.classList.remove('hidden');
        } else {
          wrap.classList.add('hidden');
        }
      } else {
        wrap.classList.add('hidden');
      }
    }
  } catch(err) { console.warn('Tutor dashboard:', err.message); }
}

async function loadTutorClients() {
  var tbody = document.getElementById('tutor-clients-tbody'); if (!tbody) return;
  try {
    var t = await getTutorRow(); if (!t) return;
    var engs = await db('hps_engagements','GET',null,
      'tutor_id=eq.'+t.id+'&select=id,status,monthly_fee,hps_parents(hps_users(full_name)),hps_tutor_requests(subjects,lga,state,is_adult_learning)');
    if (!engs || engs.length === 0) { tbody.innerHTML = emptyRow(6,'No clients assigned yet.'); return; }
    tbody.innerHTML = engs.map(function(e) {
      var pname = e.hps_parents && e.hps_parents.hps_users ? e.hps_parents.hps_users.full_name : '&mdash;';
      var req = e.hps_tutor_requests || {};
      var subj = (req.subjects||[]).join(', ') || '&mdash;';
      var loc  = (req.country ? '['+req.country+'] ' : '') + (req.lga||'') + (req.state ? ', '+req.state : '') || '&mdash;';
      var type = req.is_adult_learning ? 'Adult' : 'Child';
      return '<tr><td>'+pname+'</td><td>'+type+'</td><td>'+subj+'</td><td>&mdash;</td><td>'+loc+'</td><td>'+badge(e.status)+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(6, err.message); }
}

async function loadAvailability() {
  var tbody = document.getElementById('avail-tbody'); if (!tbody) return;
  try {
    var t = await getTutorRow(); if (!t) return;
    var rows = await db('hps_tutor_availability','GET',null,'tutor_id=eq.'+t.id+'&order=available_date.desc&limit=20');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(3,'No availability set yet.'); return; }
    tbody.innerHTML = rows.map(function(a) {
      return '<tr><td>'+dt(a.available_date)+'</td><td>'+(a.time_slot||'&mdash;')+'</td><td>'+badge(a.is_booked?'booked':'available')+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(3, err.message); }
}

async function addAvailability() {
  var date = document.getElementById('avail-date').value;
  var time = document.getElementById('avail-time').value.trim();
  if (!date || !time) { showAl('avail-alert','Please select a date and enter a time slot.','e'); return; }
  var btn = document.querySelector('#tutor-page-availability .btn-p');
  btn.textContent = 'Saving...'; btn.disabled = true;
  try {
    var t = await getTutorRow(); if (!t) throw new Error('Tutor profile not found.');
    await db('hps_tutor_availability','POST',{ tutor_id: t.id, available_date: date, time_slot: time, is_booked: false });
    showAl('avail-alert','&#9989; Availability slot added successfully!','s');
    document.getElementById('avail-date').value = '';
    document.getElementById('avail-time').value = '';
    loadAvailability();
    var ra=document.getElementById('avail-alert'); if(ra) ra.scrollIntoView({behavior:'smooth',block:'center'});
  } catch(err) { showAl('avail-alert', err.message, 'e'); }
  finally { btn.textContent = 'Add Availability'; btn.disabled = false; }
}

async function loadEarnings() {
  var tbody = document.getElementById('earnings-tbody'); if (!tbody) return;
  try {
    var t = await getTutorRow(); if (!t) return;
    var rows = await db('hps_tutor_payouts','GET',null,'tutor_id=eq.'+t.id+'&order=created_at.desc&limit=24');
    if (!rows || rows.length === 0) { tbody.innerHTML = emptyRow(4,'No payout records yet.'); return; }
    tbody.innerHTML = rows.map(function(p) {
      return '<tr><td>'+(p.month_covered||'&mdash;')+'</td><td>'+money(p.amount)+'</td><td>HPS Admin</td><td>'+badge(p.status)+'</td></tr>';
    }).join('');
  } catch(err) { tbody.innerHTML = emptyRow(4, err.message); }
}

async function saveProfile() {
  var btn = document.querySelector('#tutor-page-profile .btn-p');
  btn.textContent = 'Saving...'; btn.disabled = true;
  try {
    var t = await getTutorRow(); if (!t) throw new Error('Tutor profile not found.');
    await db('hps_tutors?id=eq.'+t.id,'PATCH',{
      phone: document.getElementById('tp-phone').value.trim(),
      address: document.getElementById('tp-address').value.trim(),
      state: document.getElementById('tp-state').value,
      lga: document.getElementById('tp-lga').value.trim(),
      degree: document.getElementById('tp-degree').value.trim(),
      subjects: document.getElementById('tp-subjects').value.split(',').map(function(s){return s.trim();}).filter(Boolean),
      class_levels: document.getElementById('tp-levels').value.split(',').map(function(s){return s.trim();}).filter(Boolean)
    });
    showAl('profile-alert','&#9989; Profile updated successfully!','s');
    var ra=document.getElementById('profile-alert'); if(ra) ra.scrollIntoView({behavior:'smooth',block:'center'});
  } catch(err) { showAl('profile-alert', err.message, 'e'); }
  finally { btn.textContent = 'Save Changes'; btn.disabled = false; }
}
