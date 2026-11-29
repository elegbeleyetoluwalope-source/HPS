// CART SYSTEM
  // ═══════════════════════════════════════════════════════
  var hpsCart = [];   // array of learner objects
  var cartNextId = 1;

  var CLASS_LEVELS = ['Nursery 1','Nursery 2','Nursery 3','Primary 1','Primary 2','Primary 3','Primary 4','Primary 5','Primary 6','JSS1','JSS2','JSS3','SS1','SS2','SS3','Grade 1','Grade 2','Grade 3','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8','Grade 9','Form 1','Form 2','Form 3','Form 4','Year 7','Year 8','Year 9','Year 10','Year 11','Year 12','Adult Learner','Professional'];

  // ── HPS PRICING TABLE ────────────────────────────────────────────
  // Monthly fees in ₦ — these values are PREMIUM prices.
  // Basic prices are auto-derived: Basic = Premium × (1 − BASIC_DISCOUNT_PCT),
  // rounded to the nearest ₦500 for clean display.
  var BASIC_DISCOUNT_PCT = 0.30; // 30% off Premium → Basic = 70% of Premium
  var HPS_PRICING = {
    'mathematics':35000,'further mathematics':45000,'english language':30000,
    'physics':40000,'chemistry':40000,'biology':35000,'economics':35000,
    'government':30000,'literature in english':30000,'geography':30000,
    'history':30000,'civic education':25000,'accounting':40000,
    'business studies':30000,'basic science':25000,'social studies':25000,
    'verbal reasoning':25000,'quantitative reasoning':25000,
    'creative writing':25000,'reading comprehension':25000,
    'phonics & early reading':25000,'handwriting':20000,
    'montessori support':30000,'speech development':30000,
    'agricultural science':30000,'computer studies / ict':35000,
    'home economics':25000,'technical drawing':35000,'cre / irs':25000,
    'environmental science':30000,'engineering basics':40000,
    'robotics':50000,'3d printing & maker lab':50000,'stem projects':45000,
    'waec / neco prep':45000,'jamb / utme':45000,'common entrance':35000,
    'kcse prep':45000,'kcpe prep':35000,'cbc assessment':35000,
    'bece / wassce prep':45000,'matric / nsc prep':45000,'ieb prep':50000,
    'uce / uace prep':45000,'a-level / igcse':55000,
    'ib (international baccalaureate)':60000,'sat / act':55000,
    'gre / gmat':55000,'ielts':50000,'toefl':50000,
    'duolingo english test':45000,'ican / acca / cpa':60000,
    'math olympiad training':45000,
    'python coding':45000,'javascript':45000,'scratch coding':35000,
    'web development':50000,'app development (flutter)':55000,
    'app development (react native)':55000,
    'data analysis (excel / power bi)':50000,'ui/ux design (figma)':50000,
    'cybersecurity basics':50000,'ai tools & prompt engineering':50000,
    'cloud computing (aws/gcp)':55000,'graphic design':45000,
    'video editing':45000,'animation (2d / motion)':50000,
    'photography':40000,'content creation':40000,
    'digital marketing':45000,'e-commerce':45000,
    'piano / keyboard':40000,'guitar':40000,'vocal / music':40000,
    'drama & performing arts':35000,'fine art / drawing':35000,
    'public speaking':35000,
    'french':40000,'spanish':40000,'german':40000,
    'chinese (mandarin)':45000,'arabic':40000,
    'yoruba':25000,'igbo':25000,'hausa':25000,'kiswahili':30000,
    'accent & pronunciation training':40000,
    'entrepreneurship':45000,'sales & marketing':40000,
    'personal finance & investing':45000,'freelancing':40000,
    'project management':45000,
    'resume writing & interview coaching':40000,
    'workplace skills':35000,'adult literacy':30000,'adult numeracy':30000,
    'career switching':45000,'digital skills for adults':40000,
    'it certification prep':50000,
    'dyslexia reading programme':45000,'adhd coaching':45000,
    'autism / asd support':50000,'occupational therapy support':50000,
    'leadership training':40000,'confidence building':35000,
    'critical thinking':35000,'time management':30000,
    'emotional intelligence':35000,'study techniques':30000,
    'career guidance':35000,'financial literacy for teens':35000,
    'behavioural coaching':40000
  };

  // Round to the nearest ₦500 for clean parent-facing prices
  function _roundFee(n) { return Math.round(n / 500) * 500; }

  // Tier-aware single subject lookup. tier = 'basic' | 'premium' (default premium)
  function getSubjectPrice(subjectName, tier) {
    if (!subjectName) return null;
    var key = subjectName.trim().toLowerCase();
    var premium = null;
    if (HPS_PRICING[key] != null) premium = HPS_PRICING[key];
    else {
      var keys = Object.keys(HPS_PRICING);
      for (var i = 0; i < keys.length; i++) {
        if (keys[i].indexOf(key) > -1 || key.indexOf(keys[i]) > -1) { premium = HPS_PRICING[keys[i]]; break; }
      }
    }
    if (premium == null) return null;
    if (tier === 'basic') return _roundFee(premium * (1 - BASIC_DISCOUNT_PCT));
    return premium;
  }

  // Sum prices for a list of subjects, applying multi-subject discount, tier-aware
  function computeEstimatedFee(subjects, tier) {
    if (!subjects || subjects.length === 0) return null;
    // Get prices — fall back to ₦30,000 (premium) for any unrecognised subject
    var DEFAULT_PREMIUM = 30000;
    var prices = subjects.map(function(s){
      var p = getSubjectPrice(s, tier);
      if (p != null) return p;
      // fallback price for subject not yet in pricing table
      return tier === 'basic' ? _roundFee(DEFAULT_PREMIUM * (1 - BASIC_DISCOUNT_PCT)) : DEFAULT_PREMIUM;
    });
    var total = prices.reduce(function(a,b){ return a+b; }, 0);
    if (prices.length >= 2) total = Math.round(total * 0.90); // 10% multi-subject discount
    return _roundFee(total);
  }
  // ─────────────────────────────────────────────────────────────────

  var ALL_SUBJECTS = [
    'Mathematics','English Language','Physics','Chemistry','Biology','Further Mathematics','Economics','Government','Literature in English','Geography','History','Civic Education','Agricultural Science','Basic Science','Social Studies','Accounting','Business Studies','Computer Studies / ICT','Home Economics','Technical Drawing','CRE / IRS','Verbal Reasoning','Quantitative Reasoning','Creative Writing','Reading Comprehension','Phonics & Early Reading','Handwriting','Montessori Support','Speech Development','Kiswahili','Environmental Science','Engineering Basics','Robotics','3D Printing & Maker Lab','STEM Projects',
    'WAEC / NECO Prep','JAMB / UTME','Common Entrance','KCSE Prep','KCPE Prep','CBC Assessment','BECE / WASSCE Prep','Matric / NSC Prep','IEB Prep','UCE / UACE Prep','A-Level / IGCSE','IB (International Baccalaureate)','SAT / ACT','GRE / GMAT','IELTS','TOEFL','Duolingo English Test','ICAN / ACCA / CPA','Math Olympiad Training',
    'Python Coding','JavaScript','Scratch Coding','Web Development','App Development (Flutter)','App Development (React Native)','Data Analysis (Excel / Power BI)','UI/UX Design (Figma)','Cybersecurity Basics','AI Tools & Prompt Engineering','Cloud Computing (AWS/GCP)','Graphic Design','Video Editing','Animation (2D / Motion)','Photography','Content Creation','Digital Marketing','E-commerce',
    'Piano / Keyboard','Guitar','Vocal / Music','Drama & Performing Arts','Fine Art / Drawing','Public Speaking',
    'French','Spanish','German','Chinese (Mandarin)','Arabic','Yoruba','Igbo','Hausa','Accent & Pronunciation Training',
    'Entrepreneurship','Sales & Marketing','Personal Finance & Investing','Freelancing','Project Management','Resume Writing & Interview Coaching','Workplace Skills',
    'Leadership Training','Confidence Building','Critical Thinking','Time Management','Emotional Intelligence','Study Techniques','Career Guidance','Financial Literacy for Teens','Behavioural Coaching','Dyslexia Reading Programme','ADHD Coaching','Autism / ASD Support','Occupational Therapy Support',
    'Adult Literacy','Adult Numeracy','Career Switching','Digital Skills for Adults','IT Certification Prep'
  ];

  function cartRender() {
    var list = document.getElementById('cart-learner-list');
    if (!list) return;
    if (hpsCart.length === 0) {
      list.innerHTML = '<div style="text-align:center;padding:20px;background:var(--g50);border-radius:10px;border:1.5px dashed var(--g200);"><div style="font-size:22px;margin-bottom:6px;">👨‍👩‍👧</div><div style="font-size:13px;color:var(--g400);">No learners added yet. Click <strong>+ Add Learner</strong> to begin.</div></div>';
      document.getElementById('cart-summary-box').style.display = 'none';
      return;
    }
    var html = '';
    hpsCart.forEach(function(l, idx) {
      var subjectOptions = ALL_SUBJECTS.map(function(s) {
        return '<option value="'+s+'"'+(l.subjects.indexOf(s) > -1 ? ' selected' : '')+'>'+s+'</option>';
      }).join('');
      var classOptions = CLASS_LEVELS.map(function(c) {
        return '<option value="'+c+'"'+(l.classLevel === c ? ' selected' : '')+'>'+c+'</option>';
      }).join('');
      html += '<div class="cart-learner-card" id="clc-'+l.id+'">';
      html += '<div class="cart-card-header">';
      html += '<div style="display:flex;align-items:center;"><span class="cart-learner-num">'+(idx+1)+'</span><span style="font-size:13px;font-weight:700;color:var(--black);">'+(l.isAdult ? 'Adult Learner' : 'Child')+'</span></div>';
      html += '<button class="cart-remove-btn" onclick="cartRemove('+l.id+')" title="Remove">&#x2715;</button>';
      html += '</div>';
      // Learner type toggle
      html += '<div class="fg" style="margin-bottom:10px;">';
      html += '<div class="fr"><label>Learner Type</label><select onchange="cartUpdate('+l.id+',\'isAdult\',this.value===\'adult\')">';
      html += '<option value="child"'+(l.isAdult?'':' selected')+'>Child / School Pupil</option>';
      html += '<option value="adult"'+(l.isAdult?' selected':'')+'>Adult Learner</option>';
      html += '</select></div>';
      if (!l.isAdult) {
        html += '<div class="fr"><label>Child\'s Name</label><input type="text" value="'+escH(l.name)+'" onchange="cartUpdate('+l.id+',\'name\',this.value)" placeholder="Full name"/></div>';
      } else {
        html += '<div class="fr"><label>Learner\'s Name</label><input type="text" value="'+escH(l.name)+'" onchange="cartUpdate('+l.id+',\'name\',this.value)" placeholder="Full name"/></div>';
      }
      html += '</div>';
      // Class level + age (child only)
      if (!l.isAdult) {
        html += '<div class="fg" style="margin-bottom:10px;">';
        html += '<div class="fr"><label>Class Level</label><select onchange="cartUpdate('+l.id+',\'classLevel\',this.value)">'+classOptions+'</select></div>';
        html += '<div class="fr"><label>Age</label><input type="number" value="'+(l.age||'')+'" min="3" max="18" onchange="cartUpdate('+l.id+',\'age\',this.value)" placeholder="e.g. 10"/></div>';
        html += '</div>';
      }
      // Subjects — tag-based multi-select
      var selSubjs = l.subjects || [];
      html += '<div class="fr" style="margin-bottom:10px;"><label style="font-size:13px;font-weight:800;color:var(--black);">Subjects Needed <span style="font-weight:600;text-transform:none;letter-spacing:0;color:var(--g600);font-size:12px;">(tap to select one or more)</span></label>';
      // Render selected tags
      html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;" id="subj-tags-'+l.id+'">';
      selSubjs.forEach(function(s){
        html += '<span style="display:inline-flex;align-items:center;gap:4px;background:var(--ypale);border:1px solid rgba(212,168,0,.4);color:var(--ydark);font-size:14px;font-weight:800;padding:6px 13px;border-radius:20px;box-shadow:0 1px 4px rgba(212,168,0,.15);">' +
          escH(s) + '<button onclick="cartSubjRemove('+l.id+',\''+escH(s)+'\')" style="background:none;border:none;cursor:pointer;color:var(--ydark);font-size:17px;line-height:1;padding:0 0 0 4px;font-weight:900;min-width:20px;min-height:20px;" title="Remove">&times;</button></span>';
      });
      if (selSubjs.length === 0) {
        html += '<span style="font-size:12px;color:var(--g400);padding:4px 2px;">No subjects selected yet.</span>';
      }
      html += '</div>';
      // Native <select> dropdown — works reliably on all mobile browsers
      html += '<select id="subj-input-'+l.id+'" onchange="if(this.value){cartSubjAdd('+l.id+',this.value);this.selectedIndex=0;}" style="width:100%;font-weight:700;font-size:14px;padding:12px 16px;border:1.5px solid var(--ymid);border-radius:10px;background:var(--white);color:var(--black);cursor:pointer;-webkit-appearance:auto;appearance:auto;">';
      html += '<option value="">— Select a subject to add —</option>';
      html += ALL_SUBJECTS.map(function(s){return '<option value="'+s+'">'+s+'</option>';}).join('');
      html += '</select>';
      html += '</div>';

      // ── TIER PICKER (Basic vs Premium) ──
      var tier      = l.tier || 'basic';
      var basicFee  = computeEstimatedFee(l.subjects, 'basic');
      var premFee   = computeEstimatedFee(l.subjects, 'premium');
      var basicTxt  = basicFee != null ? '₦'+basicFee.toLocaleString()+'/mo' : '— add subjects';
      var premTxt   = premFee  != null ? '₦'+premFee.toLocaleString() +'/mo' : '— add subjects';
      var basicSubjText = l.subjects.length ? l.subjects.map(function(x){ return escH(x); }).join('<br>') : 'Add subjects to see exact subject prices.';
      var premSubjText = basicSubjText;
      var basicSel  = tier === 'basic';
      var premSel   = tier === 'premium';
      html += '<div class="fr" style="margin-bottom:10px;">';
      html += '<label>Service Plan</label>';
      html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">';
      // Basic card
      html += '<div onclick="cartUpdate('+l.id+',\'tier\',\'basic\')" style="cursor:pointer;border:2px solid '+(basicSel?'var(--ymid)':'var(--g200)')+';background:'+(basicSel?'var(--ypale)':'var(--white)')+';border-radius:10px;padding:11px 12px;transition:all .15s;">';
      html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">';
      html += '<span style="font-size:12px;font-weight:800;color:var(--black);">Basic</span>';
      html += (basicSel?'<span style="width:16px;height:16px;border-radius:50%;background:var(--ydark);color:#fff;font-size:10px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;">✓</span>':'<span style="width:16px;height:16px;border-radius:50%;border:1.5px solid var(--g200);display:inline-block;"></span>');
      html += '</div>';
      html += '<div style="font-size:13px;font-weight:900;color:var(--ydark);line-height:1.2;">'+basicTxt+'</div>';
      html += '<div style="font-size:10px;color:var(--g600);margin-top:4px;line-height:1.45;">'+basicSubjText+'</div>';
      html += '</div>';
      // Premium card
      html += '<div onclick="cartUpdate('+l.id+',\'tier\',\'premium\')" style="cursor:pointer;position:relative;border:2px solid '+(premSel?'var(--ymid)':'var(--g200)')+';background:'+(premSel?'var(--ypale)':'var(--white)')+';border-radius:10px;padding:11px 12px;transition:all .15s;">';
      html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">';
      html += '<span style="font-size:12px;font-weight:800;color:var(--black);">Premium ⭐</span>';
      html += (premSel?'<span style="width:16px;height:16px;border-radius:50%;background:var(--ydark);color:#fff;font-size:10px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;">✓</span>':'<span style="width:16px;height:16px;border-radius:50%;border:1.5px solid var(--g200);display:inline-block;"></span>');
      html += '</div>';
      html += '<div style="font-size:13px;font-weight:900;color:var(--ydark);line-height:1.2;">'+premTxt+'</div>';
      html += '<div style="font-size:10px;color:var(--g600);margin-top:4px;line-height:1.45;">'+premSubjText+'</div>';
      html += '</div>';
      html += '</div>'; // grid
      html += '</div>'; // fr

      // Estimated fee display (read-only, derived from tier × subjects)
      var priceHint = computeEstimatedFee(l.subjects, tier);
      var planLabel = tier === 'premium' ? 'Premium' : 'Basic';
      html += '<div class="fr" style="margin-bottom:8px;"><label>Monthly Fee <span style="font-weight:400;text-transform:none;letter-spacing:0;color:var(--g400);">(auto-calculated from plan + subjects)</span></label>';
      if (priceHint != null) {
        html += '<div style="background:var(--ypale);border:1.5px solid rgba(212,168,0,.4);border-radius:10px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">';
        html += '<div><div style="font-size:18px;font-weight:900;color:var(--ydark);">₦'+priceHint.toLocaleString()+'<span style="font-size:11px;font-weight:600;color:var(--g600);"> / month</span></div>';
        html += '<div style="font-size:10px;color:var(--g600);margin-top:2px;">'+planLabel+' plan · '+l.subjects.length+' subject'+(l.subjects.length===1?'':'s')+(l.subjects.length>=2?' · 10% multi-subject discount applied':'')+'</div></div>';
        html += '</div>';
      } else {
        html += '<div style="background:var(--g50);border:1.5px dashed var(--g200);border-radius:10px;padding:10px 14px;font-size:12px;color:var(--g400);text-align:center;">Add subjects above to see your monthly fee</div>';
      }
      html += '</div>';
      html += '</div>';
    });
    list.innerHTML = html;
    cartUpdateSummary();
  }

  function escH(s) { return (s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  function cartAddLearner() {
    hpsCart.push({ id: cartNextId++, isAdult: false, name: '', classLevel: 'Primary 1', age: '', subjects: [], subjectsRaw: '', budget: '', tier: 'basic' });
    cartRender();
    // scroll to new card
    var list = document.getElementById('cart-learner-list');
    if (list) list.lastElementChild && list.lastElementChild.scrollIntoView({ behavior:'smooth', block:'center' });
  }

  function cartRemove(id) {
    hpsCart = hpsCart.filter(function(l){ return l.id !== id; });
    cartRender();
  }

  function cartUpdate(id, field, value) {
    var learner = hpsCart.find(function(l){ return l.id === id; });
    if (!learner) return;
    var needsRerender = false;
    if (field === 'subjectsRaw') {
      learner.subjectsRaw = value;
      learner.subjects = value.split(',').map(function(s){ return s.trim(); }).filter(Boolean);
      needsRerender = true;
    } else if (field === 'isAdult') {
      learner.isAdult = value;
      if (value) learner.classLevel = 'Adult Learner';
    } else if (field === 'tier') {
      learner.tier = (value === 'premium') ? 'premium' : 'basic';
      needsRerender = true;
    } else {
      learner[field] = value;
    }

    // ── Smart auto-deduction: recompute monthly fee from tier × subjects ──
    var estFee = computeEstimatedFee(learner.subjects, learner.tier || 'basic');
    if (estFee != null) {
      var planLabel = (learner.tier === 'premium') ? 'Premium' : 'Basic';
      learner.budget = '\u20a6' + estFee.toLocaleString() + '/mo (' + planLabel + ')';
    }

    if (needsRerender) cartRender(); else cartUpdateSummary();
  }

  // ── Subject tag helpers ──────────────────────────────────────
  function cartSubjAdd(id, val) {
    var s = (val || '').trim();
    if (!s) return;
    var learner = hpsCart.find(function(l){ return l.id === id; });
    if (!learner) return;
    // Normalise: match against ALL_SUBJECTS case-insensitively
    var match = ALL_SUBJECTS.find(function(a){ return a.toLowerCase() === s.toLowerCase(); }) || s;
    if (learner.subjects.indexOf(match) === -1) {
      learner.subjects.push(match);
      learner.subjectsRaw = learner.subjects.join(', ');
      var estFee = computeEstimatedFee(learner.subjects, learner.tier || 'basic');
      if (estFee != null) {
        var planLabel = (learner.tier === 'premium') ? 'Premium' : 'Basic';
        learner.budget = '\u20a6' + estFee.toLocaleString() + '/mo (' + planLabel + ')';
      }
    }
    var input = document.getElementById('subj-input-' + id);
    if (input) input.value = '';
    cartRender();
    cartUpdateSummary(); // ensure live total bar refreshes immediately
  }

  function cartSubjRemove(id, subj) {
    var learner = hpsCart.find(function(l){ return l.id === id; });
    if (!learner) return;
    learner.subjects = learner.subjects.filter(function(s){ return s !== subj; });
    learner.subjectsRaw = learner.subjects.join(', ');
    var estFee = computeEstimatedFee(learner.subjects, learner.tier || 'basic');
    if (estFee != null) {
      var planLabel = (learner.tier === 'premium') ? 'Premium' : 'Basic';
      learner.budget = '\u20a6' + estFee.toLocaleString() + '/mo (' + planLabel + ')';
    } else {
      learner.budget = '';
    }
    cartRender();
    cartUpdateSummary(); // ensure live total bar refreshes immediately
  }

  function cartSubjSearch(id, val) {
    // Auto-add when a datalist option is selected (exact match against ALL_SUBJECTS)
    // setTimeout avoids the DOM re-render race when datalist fires oninput
    var s = (val || '').trim();
    if (!s) return;
    var match = ALL_SUBJECTS.find(function(a){ return a.toLowerCase() === s.toLowerCase(); });
    if (match) setTimeout(function(){ cartSubjAdd(id, match); }, 30);
  }
  // ─────────────────────────────────────────────────────────────

  function cartUpdateSummary() {
    var grandTotal = 0;
    var anyMissing = false;
    var n = hpsCart.length;
    var summaryHtml = '';
    hpsCart.forEach(function(l, i) {
      var subj = l.subjects.length > 0 ? l.subjects.join(', ') : '(subjects not set)';
      var level = l.isAdult ? 'Adult' : (l.classLevel || '—');
      var name = l.name || 'Learner '+(i+1);
      var tier = l.tier || 'basic';
      var fee  = computeEstimatedFee(l.subjects, tier);
      if (fee != null) grandTotal += fee; else anyMissing = true;
      var tierBdg = tier === 'premium'
        ? '<span style="display:inline-block;background:#1a1508;color:var(--yellow);font-size:9px;font-weight:800;padding:2px 7px;border-radius:10px;margin-left:6px;letter-spacing:.3px;">PREMIUM ⭐</span>'
        : '<span style="display:inline-block;background:var(--g100);color:var(--g800);font-size:9px;font-weight:800;padding:2px 7px;border-radius:10px;margin-left:6px;letter-spacing:.3px;">BASIC</span>';
      var feeTxt = fee != null ? '₦'+fee.toLocaleString()+'/mo' : '—';
      summaryHtml += '<div style="display:flex;justify-content:space-between;align-items:flex-start;padding:7px 0;border-bottom:1px solid rgba(212,168,0,.2);">';
      summaryHtml += '<div><div style="font-size:13px;font-weight:700;color:var(--black);">'+escH(name)+tierBdg+'</div>';
      summaryHtml += '<div style="font-size:11px;color:var(--g600);margin-top:2px;">'+escH(level)+' &bull; '+escH(subj)+'</div></div>';
      summaryHtml += '<div style="font-size:12px;font-weight:800;color:var(--ydark);white-space:nowrap;margin-left:12px;">'+feeTxt+'</div>';
      summaryHtml += '</div>';
    });
    if (grandTotal > 0) {
      summaryHtml += '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0 4px;margin-top:4px;border-top:2px solid rgba(212,168,0,.4);">';
      summaryHtml += '<div style="font-size:13px;font-weight:800;color:var(--black);">Total Monthly Outlay'+(anyMissing?' <span style="font-size:10px;font-weight:600;color:var(--g600);">(some learners pending)</span>':'')+'</div>';
      summaryHtml += '<div style="font-size:16px;font-weight:900;color:var(--ydark);">₦'+grandTotal.toLocaleString()+'</div>';
      summaryHtml += '</div>';
    }
    var liveBar = document.getElementById('cart-live-total');
    var liveVal = document.getElementById('cart-live-total-val');
    if (liveBar && liveVal) {
      if (grandTotal > 0) {
        liveBar.style.display = 'flex';
        liveVal.textContent = '₦' + grandTotal.toLocaleString() + '/mo';
      } else {
        liveBar.style.display = 'none';
      }
    }
    var box = document.getElementById('cart-summary-box');
    if (!box) return;
    if (n === 0) { box.style.display = 'none'; return; }
    box.style.display = 'block';
    var rows = document.getElementById('cart-summary-rows');
    var total = document.getElementById('cart-total-learners');
    var disc = document.getElementById('cart-discount-note');
    if (rows) rows.innerHTML = summaryHtml;
    if (total) total.textContent = n + (n === 1 ? ' learner' : ' learners');
    if (disc) {
      if (n === 2) {
        disc.textContent = '💡 Group discount: 2 learners same subject qualify for −15% on each.';
      } else if (n >= 3) {
        disc.textContent = '💡 Group discount: 3+ learners same subject qualify for −20% on each. Admin will apply at confirmation.';
      } else {
        disc.textContent = '';
      }
    }
  }

  // Subject category tabs
  function showSubCat(cat) {
    document.querySelectorAll('.subcat-panel').forEach(function(p){ p.style.display='none'; });
    var panel = document.getElementById('subcat-'+cat);
    if (panel) panel.style.display='block';
    document.querySelectorAll('.scatbtn').forEach(function(b){
      b.style.background='var(--white)'; b.style.color='var(--black)';
      b.style.border='1.5px solid var(--g200)';
    });
    event.target.style.background='var(--black)'; event.target.style.color='var(--white)'; event.target.style.border='none';
  }

  // Pricing tabs
  function showPricing(code) {
    document.querySelectorAll('.pricepanel').forEach(function(p){ p.style.display='none'; });
    var panel = document.getElementById('pp-'+code);
    if (panel) panel.style.display='block';
    document.querySelectorAll('[id^="ptab-"]').forEach(function(b){
      b.style.background='var(--white)'; b.style.color='var(--black)'; b.style.border='1.5px solid var(--g200)';
    });
    var tab = document.getElementById('ptab-'+code);
    if (tab) { tab.style.background='var(--black)'; tab.style.color='var(--white)'; tab.style.border='none'; }
  }

  // ═══════════════════════════════════════════════════════
  // REGIONS DATA + populateRegions()
  // ═══════════════════════════════════════════════════════
  var HPS_REGIONS = {
    NG: ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','Abuja (FCT)','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara'],
    KE: ['Nairobi','Mombasa','Kisumu','Nakuru','Eldoret','Thika','Malindi','Kitale','Garissa','Nyeri','Meru','Kakamega','Machakos','Embu','Lamu'],
    GH: ['Accra','Kumasi','Takoradi','Tamale','Cape Coast','Sunyani','Wa','Ho','Koforidua','Techiman','Bolgatanga','Tema'],
    ZA: ['Gauteng','Western Cape','KwaZulu-Natal','Eastern Cape','Limpopo','Mpumalanga','Free State','North West','Northern Cape'],
    UG: ['Kampala','Wakiso','Mukono','Jinja','Mbarara','Gulu','Lira','Masaka','Entebbe','Fort Portal','Soroti','Mbale'],
    CA: ['Ontario','British Columbia','Quebec','Alberta','Manitoba','Saskatchewan','Nova Scotia','New Brunswick','Newfoundland and Labrador','Prince Edward Island','Northwest Territories','Yukon','Nunavut'],
    US: ['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming','Washington DC'],
    GB: ['England','Scotland','Wales','Northern Ireland'],
    AU: ['New South Wales','Victoria','Queensland','Western Australia','South Australia','Tasmania','Australian Capital Territory','Northern Territory']
  };
  // Countries where zip/postal code is common
  var HPS_ZIP_COUNTRIES = ['CA','US','GB','AU','ZA'];

  function populateRegions(countrySelectId, stateSelectId, zipWrapId) {
    var countryEl = document.getElementById(countrySelectId);
    var stateEl   = document.getElementById(stateSelectId);
    var zipWrap   = zipWrapId ? document.getElementById(zipWrapId) : null;
    if (!countryEl || !stateEl) return;
    var code = countryEl.value;
    var regions = HPS_REGIONS[code] || [];
    stateEl.innerHTML = '<option value="">' + (regions.length ? 'Select state / region' : 'Select country first') + '</option>';
    regions.forEach(function(r) {
      var o = document.createElement('option');
      o.value = r; o.textContent = r;
      stateEl.appendChild(o);
    });
    if (zipWrap) {
      if (HPS_ZIP_COUNTRIES.indexOf(code) !== -1) {
        zipWrap.classList.remove('hidden');
      } else {
        zipWrap.classList.add('hidden');
      }
    }
  }

  function updateRegState() { populateRegions('reg-country','reg-state','reg-zip-wrap'); }
  function updateReqLocation() { populateRegions('req-country','req-state','req-zip-wrap'); }

  // Initialize cart with one empty learner
  function initCart() {
    if (hpsCart.length === 0) cartAddLearner();
  }

  // ═══════════════════════════════════════════════════════
  // UPDATED submitRequest — cart-aware, multi-learner
  // ═══════════════════════════════════════════════════════
  