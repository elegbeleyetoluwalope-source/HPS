async function submitRequest() {
    if (!currentUser) { showAl('req-alert','Please log in to submit a request.','e'); return; }
    var country = document.getElementById('req-country') ? document.getElementById('req-country').value : 'NG';
    var state   = document.getElementById('req-state')   ? document.getElementById('req-state').value   : '';
    var lga     = document.getElementById('req-lga')     ? document.getElementById('req-lga').value.trim() : '';
    var zip     = document.getElementById('req-zip')     ? document.getElementById('req-zip').value.trim() || null : null;
    var gender  = document.getElementById('req-gender')  ? document.getElementById('req-gender').value  : '';
    var days    = document.getElementById('req-days')    ? document.getElementById('req-days').value.trim() : '';
    var time    = document.getElementById('req-time')    ? document.getElementById('req-time').value.trim() : '';
    var notes   = document.getElementById('req-notes')   ? document.getElementById('req-notes').value.trim() : '';

    if (hpsCart.length === 0) { showAl('req-alert','Please add at least one learner to your request.','e'); return; }
    var valid = true;
    hpsCart.forEach(function(l, i) {
      if (!l.subjects.length) { showAl('req-alert','Learner '+(i+1)+': please enter at least one subject.','e'); valid=false; }
    });
    if (!valid) return;

    try {
      var parentRows = await db('hps_parents','GET',null,'user_id=eq.'+currentUser.id+'&select=id');
      var parentId = parentRows && parentRows[0] ? parentRows[0].id : null;
      if (!parentId) {
        var created = await db('hps_parents','POST',{ user_id: currentUser.id, state: state||'' });
        parentId = created && created[0] ? created[0].id : null;
      }
      if (!parentId) { showAl('req-alert','Unable to locate your parent profile. Please refresh and try again.','e'); return; }

      var totalLearners = hpsCart.length;
      var groupNote = totalLearners >= 3 ? '3+ learners — group discount (−20%) may apply per matching subject.'
                    : totalLearners === 2 ? '2 learners — group discount (−15%) may apply per matching subject.' : '';

      // Build a combined subjects string and learner summary for the main request
      var allSubjects = [];
      var learnerSummary = hpsCart.map(function(l, i) {
        var subj = l.subjects;
        subj.forEach(function(s){ if (allSubjects.indexOf(s)<0) allSubjects.push(s); });
        var lt   = (l.tier === 'premium') ? 'premium' : 'basic';
        var lFee = computeEstimatedFee(subj, lt);
        return {
          learner_number: i+1,
          name: l.name || ('Learner '+(i+1)),
          type: l.isAdult ? 'adult' : 'child',
          class_level: l.classLevel,
          age: l.age ? parseInt(l.age) : null,
          subjects: subj,
          tier: lt,
          monthly_fee: lFee,
          match_sla_hours: lt === 'premium' ? 24 : 48,
          budget: l.budget || (lFee != null ? '\u20a6'+lFee.toLocaleString()+'/mo ('+(lt==='premium'?'Premium':'Basic')+')' : null)
        };
      });

      // Determine overall request tier — 'premium' if any learner is premium, 'basic' if all basic, 'mixed' if both
      var hasPrem = learnerSummary.some(function(x){ return x.tier === 'premium'; });
      var hasBasic= learnerSummary.some(function(x){ return x.tier === 'basic'; });
      var reqTier = (hasPrem && hasBasic) ? 'mixed' : (hasPrem ? 'premium' : 'basic');
      var reqMatchHours = hasPrem ? 24 : 48;
      var totalMonthly = learnerSummary.reduce(function(a,b){ return a + (b.monthly_fee || 0); }, 0);

      var planNote = '\nPLAN SELECTION:\n' + learnerSummary.map(function(l){
        return '  • '+l.name+': '+(l.tier==='premium'?'PREMIUM ⭐':'BASIC')+' — '+(l.monthly_fee!=null?'\u20a6'+l.monthly_fee.toLocaleString()+'/month':'fee TBC')+' — match within '+l.match_sla_hours+'hr';
      }).join('\n') + '\n\nESTIMATED TOTAL: \u20a6'+totalMonthly.toLocaleString()+'/month\n';

      var reqPayload = {
        parent_id: parentId,
        subjects: allSubjects,
        preferred_gender: gender || null,
        budget_range: hpsCart.map(function(l){ return l.budget; }).filter(Boolean).join(' | ') || null,
        state: state || null,
        country_code: country || 'NG',
        lga: lga || null,
        zip: zip || null,
        preferred_days: days ? days.split(',').map(function(s){return s.trim();}).filter(Boolean) : [],
        preferred_time: time || null,
        is_adult_learning: hpsCart.every(function(l){ return l.isAdult; }),
        child_name: hpsCart.filter(function(l){return !l.isAdult;}).map(function(l){return l.name;}).filter(Boolean).join(', ') || null,
        child_class: hpsCart.filter(function(l){return !l.isAdult && l.classLevel;}).map(function(l){return l.classLevel;}).join(', ') || null,
        child_age: hpsCart.find(function(l){return !l.isAdult && l.age;}) ? parseInt(hpsCart.find(function(l){return !l.isAdult && l.age;}).age) : null,
        total_learners: totalLearners,
        learner_details: JSON.stringify(learnerSummary),
        special_notes: '[PLAN: '+reqTier.toUpperCase()+(reqTier!=='mixed'?'':' (per learner)')+' · Match SLA: '+reqMatchHours+'hr]\n\n'
          + (notes ? notes + '\n\n' : '')
          + (groupNote ? groupNote + '\n\n' : '')
          + 'LEARNER BREAKDOWN:\n' + learnerSummary.map(function(l,i){
              return (i+1)+'. '+l.name+' ('+l.type+(l.class_level?', '+l.class_level:'')+(l.age?', age '+l.age:'')+') — Subjects: '+l.subjects.join(', ')+(l.budget?' — Budget: '+l.budget:'');
            }).join('\n')
          + planNote,
        status: 'pending'
      };

      var newReq = await db('hps_tutor_requests','POST', reqPayload);
      var reqId = newReq && newReq[0] ? newReq[0].id : null;

      // Write one hps_cart_items row per learner (best-effort — RLS policy may restrict this)
      if (reqId && learnerSummary.length > 0) {
        for (var ci = 0; ci < learnerSummary.length; ci++) {
          var ls = learnerSummary[ci];
          try {
            await db('hps_cart_items','POST',{
              request_id:     reqId,
              parent_id:      parentId,
              learner_number: ls.learner_number,
              learner_name:   ls.name,
              learner_type:   ls.type,
              class_level:    ls.class_level || null,
              age:            ls.age || null,
              subjects:       ls.subjects,
              budget:         ls.budget || null,
              status:         'pending'
            });
          } catch(cartErr) {
            // Cart item write blocked by RLS — learner data is already stored
            // safely inside learner_details JSON on the tutor request row.
            console.warn('hps_cart_items insert skipped (RLS):', cartErr.message);
          }
        }
      }

      // Send admin notification
      var adminUsers = await db('hps_users','GET',null,'role=eq.admin&select=id&limit=1');
      if (adminUsers && adminUsers[0]) {
        var plural = totalLearners > 1 ? totalLearners+' learners' : '1 learner';
        var planTag = reqTier === 'mixed' ? 'Mixed plans' : (reqTier === 'premium' ? 'Premium ⭐' : 'Basic');
        await db('hps_notifications','POST',{
          user_id: adminUsers[0].id,
          title: 'New Tutor Request — '+plural+' ('+planTag+')',
          message: 'A parent has submitted a '+planTag+' request for '+plural+'. Subjects: '+allSubjects.slice(0,3).join(', ')+(allSubjects.length>3?' and more':'')+'. Estimated total: ₦'+totalMonthly.toLocaleString()+'/month. Match SLA: '+reqMatchHours+'hr.'
        });
      }

      // Store total for payment pre-fill
      window._hpsRequestTotal = totalMonthly;
      window._hpsRequestTier  = reqTier;

      // Reset cart and form — go back to step 1
      hpsCart = []; cartNextId = 1;
      var _lga = document.getElementById('req-lga'); if(_lga) _lga.value='';
      var _days = document.getElementById('req-days'); if(_days) _days.value='';
      var _time = document.getElementById('req-time'); if(_time) _time.value='';
      var _notes = document.getElementById('req-notes'); if(_notes) _notes.value='';
      var _country = document.getElementById('req-country'); if(_country) _country.value='';
      cartRender();
      if (typeof reqGoStep === 'function') reqGoStep(1);

      if (reqTier === 'basic') {
        // ALL Basic — redirect to payments and pre-fill the total amount
        var _navPay = document.querySelector('#parent-portal .sitem:nth-child(5)');
        showPP('parent','payments', _navPay);
        setTimeout(function(){
          var _ps   = document.getElementById('pay-amount-ps');
          var _bk   = document.getElementById('pay-amount');
          var _note = document.getElementById('pay-eng-fee-note');
          if (_ps && !parseFloat(_ps.value))  _ps.value  = totalMonthly;
          if (_bk && !parseFloat(_bk.value))  _bk.value  = totalMonthly;
          if (_note) _note.textContent = '₦' + totalMonthly.toLocaleString() + ' pre-filled from your request (' + totalLearners + ' learner' + (totalLearners>1?'s':'') + ' — Basic plan)';
          var psCard = _ps ? _ps.closest('.card') : null;
          if (psCard) psCard.scrollIntoView({ behavior:'smooth', block:'start' });
          window._hpsRequestTotal = 0;
          window._hpsRequestTier  = null;
        }, 350);

      } else {
        // Any Premium / Mixed — go to dashboard, show rich success card
        var _navDash = document.querySelector('#parent-portal .sitem:nth-child(1)');
        showPP('parent','dashboard', _navDash);
        setTimeout(function(){
          var banner = document.getElementById('par-request-success-banner');
          if (!banner) return;
          var slaHours   = reqTier === 'mixed' ? '24–48 hours' : '24 hours';
          var tierLabel  = reqTier === 'mixed' ? 'Premium & Basic' : 'Premium';
          var subjectList= allSubjects.slice(0,4).join(', ') + (allSubjects.length>4?' +' +(allSubjects.length-4)+' more':'');
          banner.innerHTML =
            '<div style="background:linear-gradient(135deg,#fffbe8 0%,#fff5c0 100%);border:2px solid var(--ydark);border-radius:14px;padding:18px 20px;position:relative;margin-bottom:4px;">' +
            '<button onclick="document.getElementById(\'par-request-success-banner\').style.display=\'none\'" style="position:absolute;top:10px;right:12px;background:none;border:none;font-size:20px;color:var(--g400);cursor:pointer;line-height:1;">&times;</button>' +
            '<div style="display:flex;align-items:flex-start;gap:14px;">' +
            '<div style="width:42px;height:42px;border-radius:50%;background:var(--ydark);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:20px;">✅</div>' +
            '<div style="flex:1;min-width:0;">' +
            '<div style="font-family:var(--fd);font-size:16px;font-weight:800;color:var(--black);margin-bottom:6px;">Request Submitted!</div>' +
            '<div style="font-size:13px;color:var(--g600);line-height:1.75;margin-bottom:12px;">' +
            'Your <strong>' + tierLabel + '</strong> request for <strong>' + totalLearners + ' learner' + (totalLearners>1?'s':'') + '</strong>' +
            ' (' + subjectList + ') has been received. Estimated: <strong>₦' + totalMonthly.toLocaleString() + '/month</strong>.' +
            '</div>' +
            '<div style="background:rgba(255,255,255,.75);border:1px solid rgba(212,168,0,.4);border-radius:10px;padding:12px 16px;">' +
            '<div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.4px;color:var(--ydark);margin-bottom:8px;">⏳ What happens next</div>' +
            '<div style="font-size:12px;color:var(--g600);line-height:2;">' +
            '1. A representative will reach out to you shortly to confirm your details.<br>' +
            '2. Your tutor is matched and assigned within <strong>' + slaHours + '</strong>.<br>' +
            '3. Once your tutor is assigned, you will be directed to complete payment.' +
            '</div>' +
            '</div>' +
            '</div>' +
            '</div>' +
            '</div>';
          banner.style.display = 'block';
          banner.scrollIntoView({ behavior:'smooth', block:'start' });
          window._hpsRequestTotal = 0;
          window._hpsRequestTier  = null;
        }, 250);
      }

    } catch(err) { showAl('req-alert', err.message||'An error occurred. Please try again.', 'e'); }
  }

  // ── Pricing accordion ──────────────────────────
  function togglePriceAcc(btn) {
    var body = btn.nextElementSibling;
    var isOpen = body.classList.contains('open');
    // close all others
    document.querySelectorAll('.price-acc-btn').forEach(function(b){
      b.classList.remove('open');
      b.nextElementSibling.classList.remove('open');
    });
    if (!isOpen) {
      btn.classList.add('open');
      body.classList.add('open');
    }
  }

  // ── Subjects accordion ──────────────────────────
  function toggleSubjAcc(btn) {
    var body = btn.parentElement.nextElementSibling;
    var isOpen = body.classList.contains('open');
    btn.classList.toggle('open', !isOpen);
    body.classList.toggle('open', !isOpen);
  }

