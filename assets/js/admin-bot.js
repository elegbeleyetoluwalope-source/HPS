// -- BOT MATCHING ENGINE -------------------------------------------------------
var BOT_GREETINGS = {
  patterns: [/^(hi|hello|hey|howdy|hiya|good\s*(morning|afternoon|evening|day))[!.,]?$/i,
             /^how are you/i, /^what'?s up/i, /^sup\b/i],
  responses: [
    "Hello! I'm your HPS Business Assistant. Ask me anything about revenue, students, tutors, payments, or operations &mdash; or click a category chip above to browse questions.",
    "Hi there! Ready to pull live data for you. Try asking about revenue, active students, tutor capacity, pending requests, or anything else about the platform.",
    "Hey! I'm here to help with HPS business insights. What would you like to know?"
  ]
};
var BOT_THANKS = {
  patterns: [/^(thanks|thank you|thx|cheers|great|perfect|awesome|nice one)[!.,]?$/i],
  responses: ["You're welcome! Anything else you'd like to check?", "Happy to help! Ask me another question any time.", "Sure thing! What else can I pull up for you?"]
};

// Date extraction helper &mdash; returns {from, to} ISO date strings or null
function botExtractDateRange(q) {
  var now = new Date();
  // "today"
  if (/\btoday\b/.test(q)) {
    var d = now.toISOString().split('T')[0];
    return { from: d, to: d };
  }
  // "yesterday"
  if (/\byesterday\b/.test(q)) {
    var y = new Date(now); y.setDate(y.getDate()-1);
    var d = y.toISOString().split('T')[0];
    return { from: d, to: d };
  }
  // "this week"
  if (/this\s+week/.test(q)) {
    var mon = new Date(now); mon.setDate(now.getDate()-now.getDay()+1);
    return { from: mon.toISOString().split('T')[0], to: now.toISOString().split('T')[0] };
  }
  // "last week"
  if (/last\s+week/.test(q)) {
    var sun = new Date(now); sun.setDate(now.getDate()-now.getDay());
    var mon = new Date(sun); mon.setDate(sun.getDate()-6);
    return { from: mon.toISOString().split('T')[0], to: sun.toISOString().split('T')[0] };
  }
  // "this month"
  if (/this\s+month/.test(q)) {
    var y = now.getFullYear(), m = String(now.getMonth()+1).padStart(2,'0');
    return { from: y+'-'+m+'-01', to: now.toISOString().split('T')[0] };
  }
  // "last month"
  if (/last\s+month/.test(q)) {
    var d = new Date(now.getFullYear(), now.getMonth(), 0);
    var start = new Date(d.getFullYear(), d.getMonth(), 1);
    return { from: start.toISOString().split('T')[0], to: d.toISOString().split('T')[0] };
  }
  // "last N days"
  var m = q.match(/last\s+(\d+)\s+days?/);
  if (m) {
    var d = new Date(now); d.setDate(d.getDate()-parseInt(m[1]));
    return { from: d.toISOString().split('T')[0], to: now.toISOString().split('T')[0] };
  }
  // Explicit date: YYYY-MM-DD
  var dateM = q.match(/(\d{4}[-\/]\d{1,2}[-\/]\d{1,2})/);
  if (dateM) {
    var d = dateM[1].replace(/\//g,'-');
    return { from: d, to: d };
  }
  // Month name: "in january", "in march 2025"
  var months = ['january','february','march','april','may','june','july','august','september','october','november','december'];
  for (var i=0; i<months.length; i++) {
    var re = new RegExp('\\b'+months[i]+'\\s*(\\d{4})?\\b');
    var mm = q.match(re);
    if (mm) {
      var yr = mm[1] ? parseInt(mm[1]) : now.getFullYear();
      var mo = String(i+1).padStart(2,'0');
      var lastDay = new Date(yr, i+1, 0).getDate();
      return { from: yr+'-'+mo+'-01', to: yr+'-'+mo+'-'+lastDay };
    }
  }
  return null;
}

async function botQueryEnquiriesByDate(dateRange) {
  var qs = 'select=id,status,country,subjects,created_at,hps_parents(hps_users(full_name))&order=created_at.desc';
  if (dateRange) {
    qs += '&created_at=gte.'+dateRange.from+'T00:00:00&created_at=lte.'+dateRange.to+'T23:59:59';
  }
  var rows = await botDB('hps_tutor_requests', qs);
  if (!rows.length) return '<strong>No enquiries found</strong> for the selected date range.';
  var statFreq = {};
  rows.forEach(function(r){ statFreq[r.status] = (statFreq[r.status]||0)+1; });
  var pending = statFreq['pending']||0, matched = statFreq['matched']||0, active = statFreq['active']||0;
  var out = '<strong>Enquiries / tutor requests'+(dateRange?' ('+dateRange.from+' &rarr; '+dateRange.to+')':'')+':</strong><br>';
  out += '<span style="font-size:1.4rem;font-weight:800;color:var(--ydark);">'+fmt(rows.length)+'</span> total enquiries<br>';
  out += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">';
  out += '<span style="background:#FEF3C7;color:#92400E;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;">'+pending+' pending</span>';
  out += '<span style="background:#DBEAFE;color:#1E40AF;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;">'+matched+' matched</span>';
  out += '<span style="background:#D1FAE5;color:#065F46;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;">'+active+' active</span>';
  out += '</div>';
  if (rows.length <= 10) {
    out += '<div style="margin-top:10px;font-size:12px;">';
    rows.forEach(function(r){
      var name = r.hps_parents && r.hps_parents.hps_users ? r.hps_parents.hps_users.full_name : 'Unknown';
      var subj = (r.subjects||[]).slice(0,2).join(', ') || '&mdash;';
      out += '<div style="padding:5px 0;border-bottom:1px solid var(--g100);display:flex;justify-content:space-between;gap:8px;"><span><strong>'+name+'</strong> &mdash; '+subj+'</span><span style="color:var(--g400);">'+new Date(r.created_at).toLocaleDateString()+'</span></div>';
    });
    out += '</div>';
  }
  return out;
}

function botMatch(input) {
  var q = input.toLowerCase().trim();
  // Greeting check
  for (var i=0; i<BOT_GREETINGS.patterns.length; i++) {
    if (BOT_GREETINGS.patterns[i].test(q)) return { _type:'greeting' };
  }
  // Thanks check
  for (var i=0; i<BOT_THANKS.patterns.length; i++) {
    if (BOT_THANKS.patterns[i].test(q)) return { _type:'thanks' };
  }
  // Date-based enquiry check
  var dateRange = botExtractDateRange(q);
  if (dateRange && /\b(enquir|request|lead|application|sign.?up|enrol|register)\w*/.test(q)) {
    return { _type:'enquiries_by_date', dateRange: dateRange };
  }
  // Keyword scoring
  var best = null, bestScore = 0;
  Object.values(BOT_QB).forEach(function(cat) {
    cat.questions.forEach(function(item) {
      var score = item.tags.reduce(function(s, tag) {
        // exact match bonus + partial word match
        if (q.includes(tag)) return s + tag.split(' ').length * 2;
        // word-level partial: each word in tag that appears in query
        var tagWords = tag.split(' ');
        var wordHits = tagWords.filter(function(w){ return w.length > 3 && q.includes(w); }).length;
        return s + wordHits;
      }, 0);
      if (q.includes(cat.label.toLowerCase())) score += 3;
      if (score > bestScore) { bestScore = score; best = item; }
    });
  });
  return bestScore > 0 ? best : null;
}

// -- BOT UI --------------------------------------------------------------------
function openAdminBot() {
  document.getElementById('hps-bot-overlay').style.display = 'block';
  setTimeout(function(){document.getElementById('hps-bot-overlay').style.opacity='1';},10);
  document.getElementById('hps-bot-drawer').style.transform = 'translateX(0)';
  if (!document.getElementById('bot-messages').children.length) {
    botWelcome();
  }
  setTimeout(function(){document.getElementById('bot-input').focus();},400);
}
function closeAdminBot() {
  document.getElementById('hps-bot-overlay').style.opacity='0';
  setTimeout(function(){document.getElementById('hps-bot-overlay').style.display='none';},300);
  document.getElementById('hps-bot-drawer').style.transform='translateX(100%)';
}
function botWelcome() {
  _botGreeted = false;
  _botHistory = [];
  botMsg('bot',"<strong>Welcome to HPS Assistant.</strong><br>Feel free to ask me anything.");
  // Build chips &mdash; single scrollable row, tap arrow to expand
  var chips = document.getElementById('bot-category-chips');
  chips.innerHTML = '';
  chips.style.cssText = 'display:flex;gap:5px;overflow-x:auto;flex:1;scrollbar-width:none;-ms-overflow-style:none;flex-wrap:nowrap;';
  Object.entries(BOT_QB).forEach(function(e) {
    var cat = e[1];
    var chip = document.createElement('button');
    chip.style.cssText = 'background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2);color:rgba(255,255,255,.85);border-radius:20px;padding:4px 11px;font-size:11px;font-weight:600;cursor:pointer;font-family:var(--fb);white-space:nowrap;transition:all .15s;flex-shrink:0;';
    chip.textContent = cat.emoji + ' ' + cat.label;
    chip.onmouseover = function(){ this.style.background='rgba(245,200,0,.25)'; this.style.borderColor='rgba(245,200,0,.5)'; this.style.color='#F5C800'; };
    chip.onmouseout  = function(){ this.style.background='rgba(255,255,255,.1)'; this.style.borderColor='rgba(255,255,255,.2)'; this.style.color='rgba(255,255,255,.85)'; };
    chip.onclick = function() { botCategoryMenu(e[0]); };
    chips.appendChild(chip);
  });
}

function toggleBotChips() {
  var chips = document.getElementById('bot-category-chips');
  var arrow = document.getElementById('bot-chips-arrow');
  if (!chips) return;
  var expanded = chips.style.flexWrap === 'wrap';
  chips.style.flexWrap   = expanded ? 'nowrap'  : 'wrap';
  chips.style.overflowX  = expanded ? 'auto'    : 'visible';
  if (arrow) arrow.style.transform = expanded ? '' : 'rotate(180deg)';
}
function botCategoryMenu(catKey) {
  var cat = BOT_QB[catKey];
  botMsg('user', cat.emoji + ' ' + cat.label);
  var out = '<strong>'+cat.emoji+' '+cat.label+'</strong> &mdash; pick a question:<br><div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">';
  cat.questions.forEach(function(item) {
    out += '<button onclick="botRunQuestion(\''+item.q.replace(/'/g,"\\'")+'\')\" style="background:none;border:1px solid var(--g200);border-radius:8px;padding:7px 12px;text-align:left;font-size:12px;cursor:pointer;color:var(--g800);font-family:var(--fb);transition:all .15s;" onmouseover="this.style.borderColor=\'var(--ydark)\';this.style.background=\'var(--ypale)\'" onmouseout="this.style.borderColor=\'var(--g200)\';this.style.background=\'none\'">'+item.q+'</button>';
  });
  out += '</div>';
  botMsg('bot', out);
}
async function botRunQuestion(label) {
  // Route preset questions through the AI engine for intelligent answers
  var input = document.getElementById('bot-input');
  input.value = label;
  botSend();
}
// GEMINI FALLBACK CHAIN - Gemma3 27B -> Gemini 1.5 Flash -> Gemini 1.5 Flash 8B
var _GEMINI_MODELS = ["gemma-3-27b-it","gemini-2.5-flash","gemini-2.5-flash-lite"];
var _GEMINI_KEY = "AIzaSyDBiuLWxoMmJqgxRHth1L_G_f3Fk4cx7xY";

async function geminiGenerate(prompt, maxTokens) {
  maxTokens = maxTokens || 1000;
  var lastErr = "All models failed";
  for (var i = 0; i < _GEMINI_MODELS.length; i++) {
    var model = _GEMINI_MODELS[i];
    try {
      var url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + _GEMINI_KEY;
      var resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: maxTokens, temperature: 0.7 }
        })
      });
      var data = await resp.json();
      if (!resp.ok) {
        var em = (data.error && data.error.message) ? data.error.message : ("HTTP " + resp.status);
        if (resp.status === 429 || resp.status === 404 || resp.status === 503) { lastErr = model + ": " + em; continue; }
        throw new Error(em);
      }
      var txt = data.candidates && data.candidates[0] && data.candidates[0].content &&
                data.candidates[0].content.parts && data.candidates[0].content.parts[0]
                ? data.candidates[0].content.parts[0].text : null;
      if (!txt) { lastErr = "Empty response from " + model; continue; }
      if (i > 0) console.info("HPS Bot: fallback used " + model);
      return txt;
    } catch(e) { lastErr = model + ": " + e.message; }
  }
  throw new Error(lastErr);
}


// -- AI-POWERED BOT SEND -------------------------------------------------------
// Conversation history for multi-turn context
var _botHistory = [];
var _botGreeted = false;

async function botFetchPlatformSnapshot() {
  // Pull a rich live snapshot of all key metrics from Supabase in parallel
  var now = new Date();
  var y = now.getFullYear(), m = String(now.getMonth()+1).padStart(2,'0');
  var thisMonthStart = y+'-'+m+'-01';
  var last30 = new Date(now); last30.setDate(last30.getDate()-30);
  var last30Str = last30.toISOString().split('T')[0];

  var safe = function(p) { return p.catch(function(){ return null; }); };

  var [
    activeEngs, pendingReqs, approvedTutors, pendingTutors,
    allPayments, monthPayments, pendingPays,
    openReports, recentReqs, recentTutorApps,
    sessions, payouts, ratings, parents, notifications
  ] = await Promise.all([
    safe(botDB('hps_engagements', 'status=eq.active&select=id,monthly_fee,parent_id,tutor_id,parent_confirmed,created_at')),
    safe(botDB('hps_tutor_requests', 'status=eq.pending&select=id,subjects,lga,state,country,created_at,payment_confirmed,total_learners')),
    safe(botDB('hps_tutors', 'status=eq.approved&select=id,full_name,subjects,state,lga,gender,created_at')),
    safe(botDB('hps_tutors', 'status=eq.pending&select=id,full_name,created_at')),
    safe(botDB('hps_payments', 'select=id,amount,status,admin_confirmed,parent_claimed,month_covered,created_at,currency')),
    safe(botDB('hps_payments', 'status=eq.confirmed&created_at=gte.'+thisMonthStart+'T00:00:00&select=id,amount')),
    safe(botDB('hps_payments', 'admin_confirmed=eq.false&parent_claimed=eq.true&select=id,amount')),
    safe(botDB('hps_reports', 'status=eq.open&select=id,created_at')),
    safe(botDB('hps_tutor_requests', 'order=created_at.desc&limit=10&select=id,status,subjects,lga,state,country,created_at,total_learners,hps_parents(hps_users(full_name))')),
    safe(botDB('hps_tutors', 'order=created_at.desc&limit=5&select=id,full_name,status,created_at')),
    safe(botDB('hps_sessions', 'select=id,status,session_date,created_at')),
    safe(botDB('hps_tutor_payouts', 'select=id,amount,status,created_at')),
    safe(botDB('hps_ratings', 'select=id,rating,subject,created_at')),
    safe(botDB('hps_parents', 'select=id,created_at,state')),
    safe(botDB('hps_notifications', 'order=created_at.desc&limit=5&select=id,title,message,created_at,is_read'))
  ]);

  var totalRevConfirmed = (allPayments||[]).filter(function(p){return p.status==='confirmed';}).reduce(function(s,p){return s+parseFloat(p.amount||0);},0);
  var monthRev = (monthPayments||[]).reduce(function(s,p){return s+parseFloat(p.amount||0);},0);
  var pendingRevAmt = (pendingPays||[]).reduce(function(s,p){return s+parseFloat(p.amount||0);},0);
  var avgRating = (ratings||[]).length ? ((ratings.reduce(function(s,r){return s+(r.rating||0);},0))/(ratings.length)).toFixed(2) : 'N/A';
  var totalPayoutPending = (payouts||[]).filter(function(p){return p.status==='pending';}).reduce(function(s,p){return s+parseFloat(p.amount||0);},0);
  var sessCompleted = (sessions||[]).filter(function(s){return s.status==='completed';}).length;
  var sessScheduled = (sessions||[]).filter(function(s){return s.status==='scheduled';}).length;

  // New parents in last 30 days
  var newParents = (parents||[]).filter(function(p){ return p.created_at && p.created_at >= last30Str; }).length;
  var newTutors30 = (approvedTutors||[]).filter(function(t){ return t.created_at && t.created_at >= last30Str; }).length;

  return {
    today: now.toISOString().split('T')[0],
    activeEngagements: (activeEngs||[]).length,
    confirmedParents: (activeEngs||[]).filter(function(e){return e.parent_confirmed;}).length,
    pendingRequests: (pendingReqs||[]).length,
    approvedTutors: (approvedTutors||[]).length,
    pendingTutorApps: (pendingTutors||[]).length,
    totalParents: (parents||[]).length,
    newParentsLast30Days: newParents,
    newApprovedTutorsLast30Days: newTutors30,
    revenue: {
      totalAllTime: totalRevConfirmed,
      thisMonth: monthRev,
      pendingConfirmation: pendingRevAmt,
      pendingPaymentCount: (pendingPays||[]).length
    },
    sessions: {
      completed: sessCompleted,
      scheduled: sessScheduled,
      cancelled: (sessions||[]).filter(function(s){return s.status==='cancelled';}).length
    },
    openComplaints: (openReports||[]).length,
    payouts: {
      pendingAmount: totalPayoutPending,
      processedCount: (payouts||[]).filter(function(p){return p.status==='processed';}).length
    },
    averageRating: avgRating,
    totalRatings: (ratings||[]).length,
    recentRequests: (recentReqs||[]).map(function(r){
      var name = r.hps_parents && r.hps_parents.hps_users ? r.hps_parents.hps_users.full_name : 'Unknown';
      return { parent: name, subjects: (r.subjects||[]).join(', '), location: (r.lga||'')+(r.state?', '+r.state:''), status: r.status, date: r.created_at ? r.created_at.split('T')[0] : '' };
    }),
    recentTutorApplications: (recentTutorApps||[]).map(function(t){ return { name: t.full_name, status: t.status, date: t.created_at ? t.created_at.split('T')[0] : '' }; }),
    recentNotifications: (notifications||[]).map(function(n){ return { title: n.title, message: n.message, date: n.created_at ? n.created_at.split('T')[0] : '', read: n.is_read }; }),
    tutorsByState: (function(){
      var map = {};
      (approvedTutors||[]).forEach(function(t){ if(t.state) map[t.state]=(map[t.state]||0)+1; });
      return map;
    })(),
    requestsByState: (function(){
      var map = {};
      (pendingReqs||[]).forEach(function(r){ var k = r.state||r.country||'Unknown'; map[k]=(map[k]||0)+1; });
      return map;
    })()
  };
}

async function botSend() {
  var input = document.getElementById('bot-input');
  var val = input.value.trim();
  if (!val) return;
  input.value = '';
  botMsg('user', val);
  var thinking = botThinking();

  try {
    // 1. Fetch live platform snapshot
    var snapshot = await botFetchPlatformSnapshot();

    // 2. Build conversation history for Claude (keep last 10 turns for context)
    _botHistory.push({ role: 'user', content: val });
    if (_botHistory.length > 20) _botHistory = _botHistory.slice(-20);

    // 3. Build messages array with system context
    var systemPrompt = 'You are the HPS Personal Assistant, the intelligent AI for HPS, an African home tutoring platform. ' +
      'GREETING RULE: If this is the FIRST message and it is a greeting (hi, hello, hey, good morning, good afternoon, good evening, or any casual opener), respond ONLY with a warm professional greeting. If the user has already been greeted earlier in the conversation, do NOT greet again &mdash; go straight to answering their question. ' +
      'Use this exact tone and structure: greet them back matching their time-of-day if given, introduce yourself as the HPS Personal Assistant, say you are ready to assist them today, then ask one open-ended question like "What would you like to know about the platform today?" or "How may I assist you today?" Keep it to 2-3 sentences, no bullet points, no data. ' +
      'For all other questions: answer using the live platform data below. Be intelligent, concise, and insightful. ' +
      'Speak directly and professionally. Use &#8358; for Nigerian Naira. Format numbers with commas. ' +
      'Go beyond raw numbers &mdash; offer interpretations and actionable observations. ' +
      'Use simple HTML: <strong> for emphasis, <br> for line breaks. No markdown (no **, no ##). ' +
      'LIVE PLATFORM DATA (as of ' + snapshot.today + '):\n' + JSON.stringify(snapshot, null, 2) +
      (_botGreeted ? '\n\nNOTE: The user has already been greeted. Do NOT greet again under any circumstance.' : '');

    var messages = _botHistory.slice();

    // 4. Call Claude API
    var fullPrompt = systemPrompt + '\n\nUser message: ' + messages[messages.length-1].content;
    var answer = await geminiGenerate(fullPrompt, 1000);

    // Store assistant reply in history
    _botHistory.push({ role: 'assistant', content: answer });
    // Mark greeted so bot never greets again this session
    var _greetWords = ['hi','hello','hey','good morning','good afternoon','good evening','howdy','sup','greetings'];
    if (!_botGreeted && _greetWords.some(function(w){ return val.toLowerCase().trim().startsWith(w); })) {
      _botGreeted = true;
    }

    // Render &mdash; convert newlines to <br> if not already HTML
    var html = answer.replace(/\n\n/g, '<br><br>').replace(/\n/g, '<br>');
    thinking.innerHTML = html;

  } catch(e) {
    thinking.innerHTML = '<span style="color:var(--red);">Error: ' + (e.message || 'Could not reach AI assistant') + '</span>';
  }
}
