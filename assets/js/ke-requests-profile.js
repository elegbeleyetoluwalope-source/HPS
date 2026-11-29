async function recordKEPayment() {
  var amtKES = parseFloat(document.getElementById('pay-amount').value);
  var month  = (document.getElementById('pay-month').value||'').trim();
  var ref    = (document.getElementById('pay-ref').value||'').trim();
  if (!amtKES || !month) { showDashAlert('Please enter amount and month covered.','e'); return; }
  try {
    var parents = await db('hps_parents','GET',null,'user_id=eq.'+currentUser.id+'&select=id');
    if (!parents || !parents.length) throw new Error('Parent record not found.');
    // Convert KES to NGN for storage (all amounts stored in NGN in the DB)
    var amtNGN = amtKES / KE.rateToNGN;
    var engs = await db('hps_engagements','GET',null,'parent_id=eq.'+parents[0].id+'&status=eq.active&select=id&limit=1');
    var engId = engs && engs.length ? engs[0].id : null;
    await db('hps_payments','POST',{
      parent_id:      parents[0].id,
      engagement_id:  engId,
      amount:         amtNGN,
      month_covered:  month,
      parent_claimed: true,
      admin_confirmed:false,
      country_code:   'ke',
      notes:          'M-Pesa/Bank Ref: ' + (ref||'not provided')
    });
    // Notify admin
    var admin = await db('hps_users','GET',null,'role=eq.admin&select=id&limit=1');
    if (admin && admin[0]) {
      await db('hps_notifications','POST',{
        user_id: admin[0].id,
        title: 'Payment Claimed (Kenya)',
        message: (currentUser.full_name||'A Kenya parent') + ' has recorded a payment of KSh '+amtKES.toLocaleString()+' for '+month+'. Ref: '+(ref||' ')+'. Please confirm.'
      });
    }
    showDashAlert('Payment recorded. Our team will confirm within 24 hours.','s');
    document.getElementById('pay-amount').value = '';
    document.getElementById('pay-month').value = '';
    document.getElementById('pay-ref').value = '';
    loadPayments();
  } catch(e) { showDashAlert('Error: '+e.message,'e'); }
}

async function submitKERequest() {
  if (!currentUser) { openAuth('login'); return; }
  var childName = (document.getElementById('req-child-name').value||'').trim();
  var grade     = document.getElementById('req-grade').value;
  var subjects  = (document.getElementById('req-subjects').value||'').trim();
  var plan      = document.getElementById('req-plan').value;
  var county    = document.getElementById('req-county').value;
  var days      = (document.getElementById('req-days').value||'').trim();
  var time      = (document.getElementById('req-time').value||'').trim();
  var gender    = document.getElementById('req-gender').value;
  var notes     = (document.getElementById('req-notes').value||'').trim();
  if (!childName||!grade||!subjects||!county) { showDashAlert('Please fill in the required fields: child name, grade, subjects, and county.','e'); return; }
  try {
    var parents = await db('hps_parents','GET',null,'user_id=eq.'+currentUser.id+'&select=id');
    if (!parents || !parents.length) throw new Error('Parent record not found.');
    var subjectArr = subjects.split(',').map(function(s){return s.trim();}).filter(Boolean);
    await db('hps_tutor_requests','POST',{
      parent_id:        parents[0].id,
      subjects:         subjectArr,
      preferred_gender: gender||null,
      state:            county,
      country_code:     'ke',
      preferred_days:   days ? days.split(',').map(function(s){return s.trim();}).filter(Boolean) : [],
      preferred_time:   time||null,
      child_name:       childName,
      class_level:      grade,
      total_learners:   1,
      special_notes:    '[PLAN: '+(plan||'basic').toUpperCase()+' · Kenya CBC · Match SLA: 48hr]\n\nGrade: '+grade+'\n\n'+(notes||''),
      status:           'pending'
    });
    // Notify admin
    var admin = await db('hps_users','GET',null,'role=eq.admin&select=id&limit=1');
    if (admin && admin[0]) {
      await db('hps_notifications','POST',{
        user_id: admin[0].id,
        title: '🇰🇪 New Request: Kenya',
        message: (currentUser.full_name||'A parent') + ' in '+county+' needs a tutor for '+childName+' ('+grade+'). Subjects: '+subjectArr.slice(0,3).join(', ')+'. Plan: '+plan+'. Match within 48hr.'
      });
    }
    showDashAlert('Request submitted! Our Kenya team will match you within 48 hours and contact you on WhatsApp. 🇰🇪','s');
    document.getElementById('req-child-name').value='';
    document.getElementById('req-subjects').value='';
    document.getElementById('req-notes').value='';
  } catch(e) { showDashAlert('Error: '+e.message,'e'); }
}

async function loadProfile() {
  var el = document.getElementById('profile-content');
  if (!el) return;
  el.innerHTML = '<div style="font-family:var(--fd);font-size:1.1rem;font-weight:700;margin-bottom:16px;">'+currentUser.full_name+'</div>' +
    '<div style="font-size:13px;color:var(--g600);margin-bottom:8px;">Email: '+currentUser.email+'</div>' +
    '<div style="font-size:13px;color:var(--g600);margin-bottom:20px;"><span class="dash-country-badge">🇰🇪 Kenya Portal Account</span></div>';
  document.getElementById('prof-name').value = currentUser.full_name || '';
  document.getElementById('prof-phone').value = currentUser.phone || '';
}

async function saveProfile() {
  var name  = (document.getElementById('prof-name').value||'').trim();
  var phone = (document.getElementById('prof-phone').value||'').trim();
  var county = document.getElementById('prof-county').value;
  if (!name) { showDashAlert('Please enter your name.','e'); return; }
  try {
    await db('hps_users?id=eq.'+currentUser.id,'PATCH',{ full_name: name, phone: phone||null });
    if (county) await db('hps_parents?user_id=eq.'+currentUser.id,'PATCH',{ state: county });
    currentUser.full_name = name; currentUser.phone = phone;
    localStorage.setItem('hps_ke_user', JSON.stringify(currentUser));
    showDashAlert('Profile saved successfully.','s');
    document.getElementById('dash-greeting').textContent = 'Welcome back, ' + name.split(' ')[0] + ' 🇰🇪';
    document.getElementById('sidebar-user-name').textContent = name;
  } catch(e) { showDashAlert('Error: '+e.message,'e'); }
}
