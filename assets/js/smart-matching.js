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
  loadEl.innerHTML = '<div class="al al-i">Scanning tutor database…</div>';
  try {
    var reqs = activeMatchReqId
      ? await db('hps_tutor_requests','GET',null,'id=eq.'+activeMatchReqId+'&select=id,subjects,preferred_gender,state,lga,country_code,budget_range,hps_parents(hps_users(full_name))')
      : await db('hps_tutor_requests','GET',null,'status=eq.pending&order=created_at.desc&limit=1&select=id,subjects,preferred_gender,state,lga,country_code,budget_range,hps_parents(hps_users(full_name))');
    if (!reqs || reqs.length === 0) { loadEl.innerHTML = '<div class="al al-i">No pending requests found.</div>'; return; }
    var req = reqs[0]; activeMatchReqId = req.id;
    // Show who we are matching for
    var parentName = req.hps_parents && req.hps_parents.hps_users ? req.hps_parents.hps_users.full_name : 'Unknown Parent';
    var subjList = (req.subjects||[]).join(', ') || '—';
    var loc = (req.lga||'') + (req.state ? ', '+req.state : '') || '—';
    var summaryEl = document.getElementById('match-req-summary');
    if (summaryEl) {
      summaryEl.innerHTML = '<div class="fxb"><div style="font-size:13px;line-height:2;"><strong>Matching for:</strong> ' + parentName + '<br>' +
        '<strong>Subjects:</strong> ' + subjList + '<br>' +
        '<strong>Location:</strong> ' + loc + (req.preferred_gender ? '<br><strong>Preferred gender:</strong> ' + req.preferred_gender : '') + '</div>' +
        '<button class="btn btn-p btn-sm" onclick="runMatching()">Re-run Matching</button></div>';
    }
    var qs = 'status=eq.approved&select=id,full_name,degree,subjects,state,lga,country_code,gender,hourly_rate';
    if (req.state) qs += '&state=eq.' + encodeURIComponent(req.state);
    if (req.preferred_gender) qs += '&gender=eq.' + req.preferred_gender.toLowerCase();
    qs += '&limit=20';
    var tutors = await db('hps_tutors','GET',null,qs);
    if (!tutors || tutors.length === 0) {
      // Broaden — remove location filter
      tutors = await db('hps_tutors','GET',null,'status=eq.approved&select=id,full_name,degree,subjects,state,lga,country_code,gender,hourly_rate&limit=20');
    }
    if (!tutors || tutors.length === 0) { loadEl.innerHTML = '<div class="al al-i">No approved tutors in the database yet.</div>'; return; }
    var reqSubjects = (req.subjects||[]).map(function(s){return s.toLowerCase();});
    var scored = tutors.map(function(t) {
      var score = 0;
      var ts = (t.subjects||[]).map(function(s){return s.toLowerCase();});
      // Subject match: up to 45 pts (3 subjects × 15)
      var subjectMatches = reqSubjects.filter(function(s){return ts.includes(s);}).length;
      score += Math.min(subjectMatches, 3) * 15;
      // Location scoring: most important for in-person matching
      var sameCountry = req.country_code && t.country_code && req.country_code === t.country_code;
      var sameState   = req.state && t.state && req.state.toLowerCase() === t.state.toLowerCase();
      var sameLga     = req.lga && t.lga && req.lga.toLowerCase() === t.lga.toLowerCase();
      if (sameLga)     score += 30; // exact area match — best possible
      else if (sameState) score += 20; // same state — very good
      else if (sameCountry) score += 5; // same country — still relevant
      // Degree adds small bonus
      if (t.degree) score += 5;
      return Object.assign({},t,{score:Math.min(score,99)});
    });
    scored.sort(function(a,b){return b.score-a.score;});
    var top3 = scored.slice(0,3);
    // Save to hps_tutor_matches (ignore duplicates)
    for (var i=0;i<top3.length;i++) {
      try { await db('hps_tutor_matches','POST',{ request_id:activeMatchReqId, tutor_id:top3[i].id, match_score:top3[i].score }); } catch(e){}
    }
    var cards = document.getElementById('match-cards');
    cards.innerHTML = top3.map(function(t,i) {
      var subj  = (t.subjects||[]).join(', ') || '—';
      var loc   = (t.lga||'') + (t.state?', '+t.state:'');
      var bst   = i===0 ? '<div class="bdg bdg-y" style="margin-bottom:12px;font-size:10px;">Best Match</div>' : '';
      var bdr   = i===0 ? 'border:2px solid var(--ymid);' : '';
      // Location badge
      var sameL = req.lga && t.lga && req.lga.toLowerCase()===t.lga.toLowerCase();
      var sameS = req.state && t.state && req.state.toLowerCase()===t.state.toLowerCase();
      var locBadge = sameL ? '<span class="bdg bdg-g" style="font-size:10px;margin-left:6px;">Same area</span>'
                   : sameS ? '<span class="bdg bdg-y" style="font-size:10px;margin-left:6px;">Same state</span>'
                   : '<span class="bdg" style="font-size:10px;margin-left:6px;background:var(--g100);color:var(--g600);">Diff. state</span>';
      // Subject overlap count
      var ts = (t.subjects||[]).map(function(s){return s.toLowerCase();});
      var subjHits = reqSubjects.filter(function(s){return ts.includes(s);}).length;
      var subjBadge = '<span style="font-size:11px;color:var(--g600);">'+subjHits+' of '+(reqSubjects.length||0)+' subject'+(reqSubjects.length!==1?'s':'')+' matched</span>';
      // Estimate fee from request subjects using pricing table
      var reqSubjList = (req.subjects||[]);
      var estFee = typeof computeEstimatedFee === 'function' ? (computeEstimatedFee(reqSubjList) || '') : '';
      return '<div class="card" style="'+bdr+'">'+bst+
        '<div style="font-size:15px;font-weight:700;margin-bottom:4px;">'+t.full_name+locBadge+'</div>'+
        '<div class="tmut" style="margin-bottom:6px;">'+subj+'</div>'+
        '<div style="margin-bottom:10px;">'+subjBadge+'</div>'+
        '<div style="font-size:12px;color:var(--g600);line-height:2.1;">'+
          '<div>'+loc+'</div><div>'+(t.degree||'—')+'</div><div>'+(t.gender||'—')+'</div></div>'+
        '<div style="margin-top:14px;"><span style="font-family:var(--fd);font-size:1.5rem;font-weight:800;color:var(--ydark);">'+t.score+'%</span> <span class="tmut">match</span></div>'+
        '<div style="margin-top:14px;border-top:1px solid var(--g100);padding-top:14px;">'+
          '<label style="display:block;font-size:10px;font-weight:700;color:var(--g600);text-transform:uppercase;letter-spacing:.4px;margin-bottom:6px;">Monthly Fee (₦) <span style="font-weight:400;color:var(--g400);text-transform:none;letter-spacing:0;">set before assigning</span></label>'+
          '<input type="number" id="fee-'+t.id+'" value="'+estFee+'" min="0" step="500" placeholder="e.g. 35000" style="width:100%;padding:9px 12px;border:1.5px solid var(--g200);border-radius:8px;font-size:13px;font-family:var(--fb);outline:none;transition:border-color .2s;" onfocus="this.style.borderColor=\'var(--ymid)\'" onblur="this.style.borderColor=\'var(--g200)\'"/>'+
          (estFee ? '<div style="font-size:11px;color:var(--g600);margin-top:4px;">💡 Auto-estimated from subject pricing — edit if needed</div>' : '')+
        '</div>'+
        '<button class="btn btn-p btn-sm" style="width:100%;margin-top:12px;" onclick="assignTutor(\'' + t.id + '\',\'' + t.full_name.replace(/'/g,'') + '\',\'fee-'+t.id+'\')">Assign This Tutor</button>'+
      '</div>';
    }).join('');
    loadEl.classList.add('hidden'); resEl.classList.remove('hidden');
  } catch(err) { loadEl.innerHTML = '<div class="al al-e">Matching error: '+err.message+'</div>'; }
}

async function assignTutor(tutorId, tutorName, feeInputId) {
  if (!activeMatchReqId) { alert('No active request selected.'); return; }

  // ── Validate monthly fee ──
  var feeEl = feeInputId ? document.getElementById(feeInputId) : null;
  var monthlyFee = feeEl ? parseFloat(feeEl.value) : NaN;
  if (!feeEl || !feeEl.value.trim() || isNaN(monthlyFee) || monthlyFee <= 0) {
    // Highlight the fee field red and scroll to it
    if (feeEl) {
      feeEl.style.borderColor = 'var(--red)';
      feeEl.focus();
      feeEl.scrollIntoView({ behavior:'smooth', block:'center' });
      feeEl.placeholder = 'Required — enter monthly fee before assigning';
    }
    return;
  }
  // Reset border colour
  if (feeEl) feeEl.style.borderColor = 'var(--g200)';

  try {
    // Get request details
    var reqs = await db('hps_tutor_requests','GET',null,'id=eq.'+activeMatchReqId+'&select=parent_id,status,subjects');
    if (!reqs || reqs.length === 0) throw new Error('Request not found.');
    var req = reqs[0];

    // Guard — check no active engagement already exists for this request
    var existing = await db('hps_engagements','GET',null,'request_id=eq.'+activeMatchReqId+'&select=id&limit=1');
    if (existing && existing.length > 0) {
      alert('This request already has an engagement assigned. Refresh the Requests page to see the current state.');
      activeMatchReqId = null;
      loadAdminRequests();
      return;
    }

    // Mark match assigned
    await db('hps_tutor_matches?request_id=eq.'+activeMatchReqId+'&tutor_id=eq.'+tutorId,'PATCH',
      { is_assigned:true, assigned_at:new Date().toISOString() });

    // Create engagement with monthly_fee set
    var engPayload = {
      parent_id:       String(req.parent_id),
      tutor_id:        String(tutorId),
      status:          'active',
      parent_confirmed: false,
      monthly_fee:     monthlyFee
    };
    if (activeMatchReqId) engPayload.request_id = String(activeMatchReqId);
    await db('hps_engagements','POST', engPayload);

    // Update request status
    await db('hps_tutor_requests?id=eq.'+activeMatchReqId,'PATCH',{ status:'assigned' });

    // Notify parent in-app + email
    var parents = await db('hps_parents','GET',null,'id=eq.'+req.parent_id+'&select=user_id');
    if (parents && parents.length > 0) {
      var feeStr = '₦' + monthlyFee.toLocaleString();
      await db('hps_notifications','POST',{ user_id:parents[0].user_id, title:'Tutor Assigned', message:tutorName+' has been assigned to your request at '+feeStr+'/month. Please log in to confirm.' });
      var parUser = await db('hps_users','GET',null,'id=eq.'+parents[0].user_id+'&select=email,full_name');
      if (parUser && parUser[0]) {
        emailTutorAssigned(parUser[0].email, parUser[0].full_name, tutorName).catch(function(){});
      }
    }

    // Notify tutor in-app
    var tutorRow = await db('hps_tutors','GET',null,'id=eq.'+tutorId+'&select=user_id');
    if (tutorRow && tutorRow.length > 0 && tutorRow[0].user_id) {
      await db('hps_notifications','POST',{ user_id:tutorRow[0].user_id, title:'New Client Assigned', message:'You have been assigned a new client at ₦'+monthlyFee.toLocaleString()+'/month. Log in to view their details.' });
    }

    alert(tutorName+' has been assigned successfully at ₦'+monthlyFee.toLocaleString()+'/month.\n\nBoth the parent and tutor have been notified.');
    loadAdminDashboard();
    loadAdminRequests();
    activeMatchReqId = null;
  } catch(err) { alert('Assignment failed: '+err.message); }
}

// ================================================================
