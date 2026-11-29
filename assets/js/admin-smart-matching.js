// ================================================================
// SMART MATCHING
// ================================================================
var activeMatchReqId = null;

function runMatchingFor(requestId) {
  activeMatchReqId = requestId;
  var matchItem = Array.from(document.querySelectorAll('#admin-portal .sitem')).find(function(el){ return el.textContent.trim() === 'Smart Matching'; }) || null;
  showPP('admin','matching', matchItem);
  runMatching();
}

async function runMatching() {
  var loadEl = document.getElementById('match-loading');
  var resEl  = document.getElementById('match-results');
  loadEl.classList.remove('hidden'); resEl.classList.add('hidden');
  loadEl.innerHTML = '<div class="al al-i">Scanning tutor database&hellip;</div>';
  try {
    var reqs = activeMatchReqId
      ? await db('hps_tutor_requests','GET',null,'id=eq.'+activeMatchReqId+'&select=id,subjects,preferred_gender,state,lga,country,budget_range,total_learners,learner_details,special_notes,hps_parents(hps_users(full_name))')
      : await db('hps_tutor_requests','GET',null,'status=eq.pending&order=created_at.desc&limit=1&select=id,subjects,preferred_gender,state,lga,country,budget_range,total_learners,learner_details,special_notes,hps_parents(hps_users(full_name))');
    if (!reqs || reqs.length === 0) { loadEl.innerHTML = '<div class="al al-i">No pending requests found.</div>'; return; }
    var req = reqs[0]; activeMatchReqId = req.id;
    // Show who we are matching for
    var parentName = req.hps_parents && req.hps_parents.hps_users ? req.hps_parents.hps_users.full_name : 'Unknown Parent';
    var subjList = (req.subjects||[]).join(', ') || '&mdash;';
    var loc = (req.lga||'') + (req.state ? ', '+req.state : '') || '&mdash;';
    var summaryEl = document.getElementById('match-req-summary');
    // -- Derive plan tier for this request --
    var reqTier = deriveEngagementTier(req);
    var lds     = parseLearnerDetails(req.learner_details);
    // Load cart items (individual learners) for this request
    var cartItems = [];
    try {
      cartItems = await db('hps_cart_items','GET',null,'request_id=eq.'+req.id+'&order=learner_number.asc');
    } catch(e) { cartItems = []; }

    if (summaryEl) {
      summaryEl.innerHTML = '<div class="fxb"><div style="font-size:13px;line-height:2;">'+
          '<strong>Matching for:</strong> ' + parentName + ' &nbsp;' + tierBadgeHTML(reqTier.tier) +
          ' <span style="font-size:11px;color:var(--g400);">(SLA: '+reqTier.sla+'h)</span><br>' +
          '<strong>Subjects:</strong> ' + subjList + '<br>' +
          '<strong>Location:</strong> ' + loc +
          (req.preferred_gender ? '<br><strong>Preferred gender:</strong> ' + req.preferred_gender : '') +
          (req.total_learners && req.total_learners > 1 ? '<br><strong>Learners:</strong> ' + req.total_learners + ' (group request)' : '') +
        '</div>' +
        '<button class="btn btn-p btn-sm" onclick="runMatching()">Re-run Matching</button></div>';
    }

    // -- Per-learner breakdown (cart_items first, fall back to learner_details JSON) --
    var breakdownItems = (cartItems && cartItems.length) ? cartItems.map(function(ci,i){
      var ldMatch = lds[i] || {};
      return {
        name: ci.learner_name || ldMatch.name || ('Learner '+(i+1)),
        type: ci.learner_type === 'adult' ? 'Adult' : (ci.class_level || ldMatch.class_level || 'Child'),
        age:  ci.age || ldMatch.age || '',
        subjects: ci.subjects || ldMatch.subjects || [],
        budget:   ci.budget,
        tier:     (ldMatch.tier === 'premium' || ldMatch.tier === 'basic') ? ldMatch.tier : (reqTier.tier === 'premium' ? 'premium' : 'basic'),
        monthly_fee: ldMatch.monthly_fee
      };
    }) : (lds.length ? lds.map(function(l,i){
      return {
        name: l.name || ('Learner '+(i+1)),
        type: l.type === 'adult' ? 'Adult' : (l.class_level || 'Child'),
        age:  l.age || '',
        subjects: l.subjects || [],
        budget:   '',
        tier:     l.tier === 'premium' ? 'premium' : 'basic',
        monthly_fee: l.monthly_fee
      };
    }) : []);

    if (summaryEl && breakdownItems.length >= 1) {
      var groupDisc = breakdownItems.length >= 3 ? ' &mdash; qualifies for -20% group discount' : breakdownItems.length === 2 ? ' &mdash; qualifies for -15% group discount' : '';
      var cartHtml = '<div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--g200);">';
      cartHtml += '<div style="font-size:11px;font-weight:700;color:var(--g600);text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px;">Learner Breakdown ('+breakdownItems.length+')'+groupDisc+'</div>';
      var grand = 0;
      breakdownItems.forEach(function(ci) {
        var fee = (typeof ci.monthly_fee === 'number') ? ci.monthly_fee : adminEstFee(ci.subjects, ci.tier);
        if (fee) grand += fee;
        cartHtml += '<div style="background:var(--g50);border-radius:8px;padding:10px 12px;margin-bottom:6px;font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">';
        cartHtml += '<div style="flex:1;min-width:200px;">';
        cartHtml += '<strong>'+ci.name+'</strong> '+tierBadgeHTML(ci.tier,'sm');
        cartHtml += ' <span style="color:var(--g400);">('+ci.type+(ci.age?', age '+ci.age:'')+')</span>';
        cartHtml += '<br><span style="color:var(--g600);">Subjects: '+(ci.subjects||[]).join(', ')+'</span>';
        if (ci.budget) cartHtml += '<br><span style="color:var(--g400);font-size:11px;">Parent budget: '+ci.budget+'</span>';
        cartHtml += '</div>';
        cartHtml += '<div style="text-align:right;font-family:var(--fd);font-weight:700;color:var(--ydark);font-size:14px;">';
        cartHtml += fee ? '&#8358;'+fee.toLocaleString()+'<br><span style="font-size:9px;color:var(--g400);font-weight:600;">/month auto-est ('+(ci.tier==='premium'?'PREMIUM':'BASIC')+')</span>' : '<span style="color:var(--g400);font-size:11px;">no auto-fee</span>';
        cartHtml += '</div></div>';
      });
      if (grand > 0) {
        cartHtml += '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--g200);display:flex;justify-content:space-between;align-items:center;">';
        cartHtml += '<span style="font-size:12px;font-weight:700;color:var(--g600);text-transform:uppercase;letter-spacing:.4px;">Estimated Total / month</span>';
        cartHtml += '<span style="font-family:var(--fd);font-size:18px;font-weight:800;color:var(--ydark);">&#8358;'+grand.toLocaleString()+'</span>';
        cartHtml += '</div>';
      }
      cartHtml += '</div>';
      summaryEl.innerHTML += cartHtml;
    }
    var qs = 'status=eq.approved&select=id,full_name,degree,subjects,state,lga,gender,hourly_rate';
    if (req.state) qs += '&state=eq.' + encodeURIComponent(req.state);
    if (req.preferred_gender) qs += '&gender=eq.' + req.preferred_gender.toLowerCase();
    qs += '&limit=20';
    var tutors = await db('hps_tutors','GET',null,qs);
    if (!tutors || tutors.length === 0) {
      // Broaden &mdash; remove location filter
      tutors = await db('hps_tutors','GET',null,'status=eq.approved&select=id,full_name,degree,subjects,state,lga,gender,hourly_rate&limit=20');
    }
    if (!tutors || tutors.length === 0) { loadEl.innerHTML = '<div class="al al-i">No approved tutors in the database yet.</div>'; return; }
    var reqSubjects = (req.subjects||[]).map(function(s){return s.toLowerCase();});
    var scored = tutors.map(function(t) {
      var score = 50;
      var ts = (t.subjects||[]).map(function(s){return s.toLowerCase();});
      score += reqSubjects.filter(function(s){return ts.includes(s);}).length * 15;
      if (t.lga && req.lga && t.lga.toLowerCase() === req.lga.toLowerCase()) score += 10;
      if (t.state && req.state && t.state.toLowerCase() === req.state.toLowerCase()) score += 5;
      return Object.assign({},t,{score:Math.min(score,99)});
    });
    scored.sort(function(a,b){return b.score-a.score;});
    var top3 = scored.slice(0,3);
    // Save to hps_tutor_matches (non-blocking)
    try {
      for (var i=0;i<top3.length;i++) {
        await db('hps_tutor_matches','POST',{ request_id:activeMatchReqId, tutor_id:top3[i].id, match_score:top3[i].score });
      }
    } catch(e) { console.warn('Match save error (non-critical):', e.message); }
    var cards = document.getElementById('match-cards');
    // Tier-aware auto-estimate of the engagement's monthly fee (sums across all learners)
    // - Mixed plans: each learner priced at its own tier
    // - Otherwise: all subjects priced at the request tier
    var _autoFeeForReq = (function(){
      if (breakdownItems.length) {
        var sum = 0;
        breakdownItems.forEach(function(ci){
          var f = (typeof ci.monthly_fee === 'number') ? ci.monthly_fee : adminEstFee(ci.subjects, ci.tier);
          if (f) sum += f;
        });
        return sum || '';
      }
      var f = adminEstFee(req.subjects||[], reqTier.tier === 'mixed' ? 'premium' : reqTier.tier);
      return f || '';
    })();
    cards.innerHTML = top3.map(function(t,i) {
      var subj  = (t.subjects||[]).join(', ') || '&mdash;';
      var loc   = (t.lga||'') + (t.state?', '+t.state:'');
      var bst   = i===0 ? '<div class="bdg bdg-y" style="margin-bottom:12px;font-size:10px;">Best Match</div>' : '';
      var bdr   = i===0 ? 'border:2px solid var(--ymid);' : '';
      var estFee = _autoFeeForReq;
      var tierTag = tierBadgeHTML(reqTier.tier,'sm');
      return '<div class="card" style="'+bdr+'">'+bst+
        '<div style="font-size:15px;font-weight:700;margin-bottom:4px;">'+t.full_name+' &nbsp;'+tierTag+'</div>'+
        '<div class="tmut" style="margin-bottom:12px;">'+subj+'</div>'+
        '<div style="font-size:12px;color:var(--g600);line-height:2.1;">'+
          '<div>'+loc+'</div><div>'+(t.degree||'&mdash;')+'</div><div>'+(t.gender||'&mdash;')+'</div></div>'+
        '<div style="margin-top:14px;"><span style="font-family:var(--fd);font-size:1.5rem;font-weight:800;color:var(--ydark);">'+t.score+'%</span> <span class="tmut">match</span></div>'+
        '<div style="margin-top:14px;border-top:1px solid var(--g100);padding-top:14px;">'+
          '<label style="display:block;font-size:10px;font-weight:700;color:var(--g600);text-transform:uppercase;letter-spacing:.4px;margin-bottom:6px;">Monthly Fee (&#8358;) <span style="font-weight:400;color:var(--g400);text-transform:none;letter-spacing:0;">required before assigning</span></label>'+
          '<input type="number" id="fee-'+t.id+'" value="'+estFee+'" min="0" step="500" placeholder="e.g. 35000" style="width:100%;padding:9px 12px;border:1.5px solid var(--g200);border-radius:8px;font-size:13px;font-family:var(--fb);outline:none;transition:border-color .2s;" onfocus="this.style.borderColor=\'var(--ymid)\'" onblur="this.style.borderColor=\'var(--g200)\'"/>'+
          (estFee ? '<div style="font-size:11px;color:var(--g600);margin-top:4px;">&#128161; Auto-estimated using <strong>'+(reqTier.tier==='premium'?'Premium':(reqTier.tier==='mixed'?'Mixed':'Basic'))+'</strong> pricing &mdash; edit if needed</div>' : '')+
        '</div>'+
        '<button class="btn btn-p btn-sm" style="width:100%;margin-top:12px;" onclick="assignTutor(\'' + t.id + '\',\'' + t.full_name.replace(/'/g,'') + '\',\'fee-'+t.id+'\')">Assign This Tutor</button>'+
      '</div>';
    }).join('');
    loadEl.classList.add('hidden'); resEl.classList.remove('hidden');
  } catch(err) { loadEl.innerHTML = '<div class="al al-e">Matching error: '+err.message+'</div>'; }
}

async function assignTutor(tutorId, tutorName, feeInputId) {
  if (!activeMatchReqId) { alert('No active request selected.'); return; }

  // -- Validate monthly fee --
  var feeEl = feeInputId ? document.getElementById(feeInputId) : null;
  var monthlyFee = feeEl ? parseFloat(feeEl.value) : NaN;
  if (!feeEl || !feeEl.value.trim() || isNaN(monthlyFee) || monthlyFee <= 0) {
    if (feeEl) {
      feeEl.style.borderColor = 'var(--red)';
      feeEl.focus();
      feeEl.scrollIntoView({ behavior:'smooth', block:'center' });
      feeEl.placeholder = 'Required &mdash; enter monthly fee before assigning';
    }
    return;
  }
  if (feeEl) feeEl.style.borderColor = 'var(--g200)';

  try {
    // Mark match assigned
    await db('hps_tutor_matches?request_id=eq.'+activeMatchReqId+'&tutor_id=eq.'+tutorId,'PATCH',
      { is_assigned:true, assigned_at:new Date().toISOString() });
    // Get request's parent
    var reqs = await db('hps_tutor_requests','GET',null,'id=eq.'+activeMatchReqId+'&select=parent_id');
    if (!reqs || reqs.length === 0) throw new Error('Request not found.');
    // Create engagement with monthly_fee
    var engPayload = {
      parent_id:        String(reqs[0].parent_id),
      tutor_id:         String(tutorId),
      status:           'active',
      parent_confirmed: false,
      monthly_fee:      monthlyFee
    };
    if (activeMatchReqId) engPayload.request_id = String(activeMatchReqId);
    await db('hps_engagements','POST', engPayload);
    // Update request status
    await db('hps_tutor_requests?id=eq.'+activeMatchReqId,'PATCH',{ status:'assigned' });
    // Notify parent (in-app + email)
    var parents = await db('hps_parents','GET',null,'id=eq.'+reqs[0].parent_id+'&select=user_id');
    var parUser = null;
    if (parents && parents.length>0) {
      var feeStr = '&#8358;' + monthlyFee.toLocaleString();
      await db('hps_notifications','POST',{ user_id:parents[0].user_id, title:'Tutor Assigned', message:tutorName+' has been assigned to your request at '+feeStr+'/month. Please log in to confirm.' });
      parUser = await db('hps_users','GET',null,'id=eq.'+parents[0].user_id+'&select=email,full_name,phone');
      if (parUser && parUser[0]) {
        emailTutorAssigned(parUser[0].email, parUser[0].full_name, tutorName).catch(function(){});
      }
    }
    // Notify tutor + get phone for WhatsApp
    var tutorFull = await db('hps_tutors','GET',null,'id=eq.'+tutorId+'&select=user_id,full_name,phone');
    var tutorPhone = '';
    if (tutorFull && tutorFull.length>0) {
      if (tutorFull[0].user_id) {
        await db('hps_notifications','POST',{ user_id:tutorFull[0].user_id, title:'New Client Assigned', message:'You have been assigned to a new client at &#8358;'+monthlyFee.toLocaleString()+'/month. Log in to view details.' });
        var tutorUser = await db('hps_users','GET',null,'id=eq.'+tutorFull[0].user_id+'&select=email');
        if (tutorUser && tutorUser[0] && tutorUser[0].email) {
          var tutorFeeStr = '&#8358;' + monthlyFee.toLocaleString();
          emailNewClientAssigned(tutorUser[0].email, tutorName, tutorFeeStr).catch(function(){});
        }
      }
      tutorPhone = (tutorFull[0].phone||'').replace(/[^0-9]/g,'');
      if (tutorPhone.startsWith('0')) tutorPhone = '234' + tutorPhone.slice(1);
    }

    // Build WhatsApp links
    function _waLink(phone, msg, label) {
      var url = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(msg);
      return '<a href="'+url+'" target="_blank" style="display:inline-flex;align-items:center;gap:7px;background:#25D366;color:#fff;font-weight:700;font-size:12px;padding:9px 16px;border-radius:8px;text-decoration:none;margin:4px 4px 4px 0;">' +
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>' +
        label + '</a>';
    }

    var feeStr = '₦' + monthlyFee.toLocaleString();
    // Parent WhatsApp message — no fee mentioned, they'll see it in their portal
    var parentFirstName = (parUser && parUser[0]) ? parUser[0].full_name.split(' ')[0] : 'Parent';
    var parentPhone = '';
    if (parUser && parUser[0] && parUser[0].phone) {
      parentPhone = parUser[0].phone.replace(/[^0-9]/g,'');
      if (parentPhone.startsWith('0')) parentPhone = '234' + parentPhone.slice(1);
    }
    var parentMsg =
      'Hello ' + parentFirstName + ',\n\n' +
      'We are pleased to let you know that a tutor has been assigned to your request on Home Prep School.\n\n' +
      'Tutor: ' + tutorName + '\n\n' +
      'Please log in to your parent portal to view the full details and confirm your tutor.\n\n' +
      'Portal: https://homeprepschool.com\n\n' +
      'If you have any questions, feel free to reach out.';

    // Tutor WhatsApp message
    var tutorFirstName = tutorName.split(' ')[0];
    var tutorMsg =
      'Hello ' + tutorFirstName + ',\n\n' +
      'You have been assigned to a new client on Home Prep School.\n\n' +
      'Monthly fee: ' + feeStr + '/month\n\n' +
      'Please log in to your tutor portal to view the client details and prepare for your first session.\n\n' +
      'Portal: https://homeprepschool.com\n\n' +
      'Welcome to your new engagement!';

    // Show modal with WhatsApp buttons
    var modal = document.createElement('div');
    modal.style = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
    modal.innerHTML =
      '<div style="background:#fff;border-radius:16px;padding:28px;max-width:420px;width:100%;box-shadow:0 8px 40px rgba(0,0,0,.2);">' +
        '<div style="font-size:18px;font-weight:900;margin-bottom:6px;">&#9989; Tutor Assigned!</div>' +
        '<div style="background:var(--ypale);border:1px solid rgba(212,168,0,.3);border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:13px;">'+
          '<strong>'+tutorName+'</strong> assigned at <strong style="color:var(--ydark);">'+feeStr+'/month</strong>'+
        '</div>'+
        '<div style="font-size:12px;color:#666;margin-bottom:16px;">Tap below to notify them via WhatsApp:</div>'+
        '<div style="margin-bottom:8px;font-size:12px;font-weight:700;color:#444;">NOTIFY PARENT</div>' +
        (parentPhone ? _waLink(parentPhone, parentMsg, '&#128241; WhatsApp Parent') : '<div style="font-size:12px;color:#999;margin-bottom:12px;">Parent phone not on file</div>') +
        '<div style="margin:16px 0 8px;font-size:12px;font-weight:700;color:#444;">NOTIFY TUTOR</div>' +
        (tutorPhone ? _waLink(tutorPhone, tutorMsg, '&#128241; WhatsApp Tutor') : '<div style="font-size:12px;color:#999;margin-bottom:12px;">Tutor phone not on file</div>') +
        '<button onclick="this.closest(\'div[style*=fixed]\').remove();loadAdminDashboard();loadAdminRequests();" style="margin-top:20px;width:100%;padding:11px;background:#f5f5f5;border:none;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;">Done</button>' +
      '</div>';
    document.body.appendChild(modal);
    activeMatchReqId = null;
  } catch(err) { alert('Assignment failed: '+err.message); }
}
