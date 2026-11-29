// === HPS ADMIN BOT ===========================================================
var BOT_QB = {
  revenue: {
    label:'Revenue & Finance', emoji:'&#128176;',
    color:'#92400E', bg:'#FEF3C7',
    questions:[
      {q:'Total revenue this month',tags:['revenue','total','month','generated'],fn:botQueryRevenue},
      {q:'Revenue by programme category',tags:['programme','category','academic','exam','stem','language'],fn:botQueryRevCat},
      {q:'Month-on-month revenue growth',tags:['growth','trend','month','6 months'],fn:botQueryRevGrowth},
      {q:'Unpaid or outstanding invoices',tags:['unpaid','outstanding','invoice','cash'],fn:botQueryUnpaid},
      {q:'Revenue lost to cancellations or refunds',tags:['lost','cancel','refund'],fn:botQueryRefunds},
      {q:'Compare revenue target vs actual',tags:['target','actual','track'],fn:botQueryRevTarget},
    ]
  },
  students: {
    label:'Student Enrolment', emoji:'&#127891;',
    color:'#1E40AF', bg:'#DBEAFE',
    questions:[
      {q:'Active students enrolled',tags:['active','enrolled','student','enrolment'],fn:botQueryActiveStudents},
      {q:'New students enrolled this week',tags:['new','week','enrolled'],fn:botQueryNewStudents},
      {q:'Student churn rate this quarter',tags:['churn','drop','renew','quarter'],fn:botQueryChurn},
      {q:'Students on waitlist or pending tutor',tags:['waitlist','pending','unmatched'],fn:botQueryWaitlist},
      {q:'Students enrolled in multiple programmes',tags:['multiple','cross','several','programme'],fn:botQueryMultiEnrol},
      {q:'Student satisfaction score',tags:['satisfaction','score','rating','feedback'],fn:botQuerySatisfaction},
    ]
  },
  tutors: {
    label:'Tutor Management', emoji:'&#128218;',
    color:'#065F46', bg:'#D1FAE5',
    questions:[
      {q:'Active tutors across all countries',tags:['tutor','active','headcount','working'],fn:botQueryActiveTutors},
      {q:'Tutors at full capacity vs available',tags:['capacity','available','full','slot'],fn:botQueryCapacity},
      {q:'Tutors onboarded in last 30 days',tags:['onboard','new tutor','30 days'],fn:botQueryNewTutors},
      {q:'Average students per tutor',tags:['average','load','per tutor','assigned'],fn:botQueryTutorLoad},
      {q:'Tutors with most cancellations',tags:['cancel','no-show','reliability','miss'],fn:botQueryCancels},
      {q:'Top rated tutors this month',tags:['top','rating','rated','highest','star'],fn:botQueryTopTutors},
      {q:'Average tutor payout this month',tags:['payout','pay','earnings','salary'],fn:botQueryPayouts},
    ]
  },
  operations: {
    label:'Operations & Quality', emoji:'&#9881;',
    color:'#5b21b6', bg:'#EDE9FE',
    questions:[
      {q:'Sessions scheduled this week',tags:['session','schedule','week','upcoming'],fn:botQueryScheduled},
      {q:'Session completion rate',tags:['completion','complete','took place','delivered'],fn:botQueryCompletion},
      {q:'Unmatched students (enrolled, no tutor)',tags:['unmatched','no tutor','gap','assigned'],fn:botQueryUnmatched},
      {q:'Open complaints or escalations',tags:['complaint','escalation','open','issue','report'],fn:botQueryOpenReports},
      {q:'Students at risk (no session in 7 days)',tags:['risk','7 days','inactive','drop'],fn:botQueryAtRisk},
      {q:'Payments pending confirmation',tags:['confirm','payment','pending','bank'],fn:botQueryPendingPays},
    ]
  },
  marketing: {
    label:'Leads & Marketing', emoji:'&#128227;',
    color:'#9D174D', bg:'#FCE7F3',
    questions:[
      {q:'New tutor requests this week',tags:['request','new','week','leads'],fn:botQueryNewRequests},
      {q:'Lead-to-enrolment conversion rate',tags:['conversion','convert','lead','enrol'],fn:botQueryConversion},
      {q:'Total requests by country',tags:['country','region','nigeria','kenya'],fn:botQueryByCountry},
    ]
  },
  geographic: {
    label:'Geographic Performance', emoji:'&#127757;',
    color:'#0369A1', bg:'#E0F2FE',
    questions:[
      {q:'Active enrolments by country',tags:['country','city','nigeria','kenya','ghana','market'],fn:botQueryByCountry},
      {q:'Tutor coverage by region',tags:['coverage','zone','region','area','neighbourhood'],fn:botQueryCoverage},
    ]
  },
  exams: {
    label:'Exam Preparation', emoji:'&#128221;',
    color:'#6B21A8', bg:'#F3E8FF',
    questions:[
      {q:'Students in exam prep programmes',tags:['exam','waec','jamb','kcse','igcse','prep'],fn:botQueryExamStudents},
      {q:'Upcoming exam dates & student count',tags:['upcoming','sitting','date','next exam'],fn:botQueryExamDates},
    ]
  }
};

// -- Supabase helpers (reuse existing SUPA_URL / SUPA_KEY) --------------------
async function botDB(path, qs) {
  var url = SUPA_URL + '/rest/v1/' + path + (qs ? '?' + qs : '');
  var r = await fetch(url, { headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY, 'Accept': 'application/json' } });
  if (!r.ok) throw new Error('DB error ' + r.status);
  return r.json();
}

// -- Formatter helpers ---------------------------------------------------------
function fmt(n) { return (n||0).toLocaleString(); }
function fmtMoney(n) { return '&#8358;' + (n||0).toLocaleString(); }
function botMsg(role, html) {
  var box = document.getElementById('bot-messages');
  var wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;gap:8px;align-items:flex-start;' + (role==='user' ? 'flex-direction:row-reverse;' : '');
  var av = document.createElement('div');
  av.style.cssText = 'width:28px;height:28px;border-radius:8px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:13px;';
  av.style.background = role==='user' ? '#F5C800' : 'linear-gradient(135deg,#0d0b06,#24190a)';
  if (role === 'user') {
    av.textContent = 'A';
  } else {
    av.style.borderRadius = '50%';
    av.style.boxShadow = '0 0 0 2px rgba(245,200,0,.3)';
    av.innerHTML = '<svg width="18" height="18" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="18" y="28" width="64" height="52" rx="10" fill="#F5C800"/><line x1="50" y1="10" x2="50" y2="28" stroke="#F5C800" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="9" r="5" fill="#F5C800"/><rect x="27" y="40" width="16" height="12" rx="4" fill="#0d0b06"/><rect x="57" y="40" width="16" height="12" rx="4" fill="#0d0b06"/><circle cx="35" cy="46" r="3" fill="#F5C800"/><circle cx="65" cy="46" r="3" fill="#F5C800"/><rect x="30" y="62" width="40" height="8" rx="4" fill="#0d0b06" opacity="0.6"/><rect x="38" y="62" width="2" height="8" rx="1" fill="#F5C800" opacity="0.5"/><rect x="46" y="62" width="2" height="8" rx="1" fill="#F5C800" opacity="0.5"/><rect x="54" y="62" width="2" height="8" rx="1" fill="#F5C800" opacity="0.5"/><rect x="8" y="44" width="10" height="18" rx="5" fill="#F5C800"/><rect x="82" y="44" width="10" height="18" rx="5" fill="#F5C800"/></svg>';
  }
  var bub = document.createElement('div');
  bub.style.cssText = 'max-width:85%;padding:12px 15px;border-radius:14px;font-size:13px;line-height:1.7;' +
    (role==='user'
      ? 'background:var(--yellow);color:var(--black);border-radius:14px 14px 4px 14px;font-weight:600;'
      : 'background:var(--g50);border:1px solid var(--g200);color:var(--g800);border-radius:14px 14px 14px 4px;');
  bub.innerHTML = html;
  wrap.appendChild(av); wrap.appendChild(bub);
  box.appendChild(wrap);
  box.scrollTop = box.scrollHeight;
  return bub;
}
function botThinking() {
  return botMsg('bot', '<span style="display:inline-flex;gap:4px;align-items:center;"><span style="width:6px;height:6px;border-radius:50%;background:var(--g400);animation:dotpulse 1.2s infinite .0s;"></span><span style="width:6px;height:6px;border-radius:50%;background:var(--g400);animation:dotpulse 1.2s infinite .2s;"></span><span style="width:6px;height:6px;border-radius:50%;background:var(--g400);animation:dotpulse 1.2s infinite .4s;"></span></span>');
}
// dotpulse animation
(function(){
  if (document.getElementById('bot-keyframes')) return;
  var s = document.createElement('style');
  s.id = 'bot-keyframes';
  s.textContent = '@keyframes dotpulse{0%,80%,100%{transform:scale(.6);opacity:.4;}40%{transform:scale(1);opacity:1;}}';
  document.head.appendChild(s);
})();

// -- Query functions -----------------------------------------------------------
async function botQueryRevenue() {
  var now = new Date(), y = now.getFullYear(), m = String(now.getMonth()+1).padStart(2,'0');
  var rows = await botDB('hps_payments','status=eq.confirmed&created_at=gte.'+y+'-'+m+'-01&select=amount');
  var total = rows.reduce(function(s,r){return s+(parseFloat(r.amount)||0);},0);
  var cnt = rows.length;
  return '<strong>Revenue this month (confirmed payments):</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--ydark);">'+fmtMoney(total)+'</span><br><span style="color:var(--g600);font-size:12px;">From '+fmt(cnt)+' confirmed payment'+(cnt!==1?'s':'')+' in '+now.toLocaleString('default',{month:'long'})+' '+y+'</span>';
}
async function botQueryRevCat() {
  var rows = await botDB('hps_payments','status=eq.confirmed&select=amount,notes');
  var cats = {'Academic Tutoring':0,'Exam Prep':0,'STEM':0,'Language':0,'Other':0};
  rows.forEach(function(r){
    var n=(r.notes||'').toLowerCase();
    if(n.includes('exam')||n.includes('waec')||n.includes('jamb')||n.includes('kcse'))cats['Exam Prep']+=parseFloat(r.amount)||0;
    else if(n.includes('stem')||n.includes('science')||n.includes('coding'))cats['STEM']+=parseFloat(r.amount)||0;
    else if(n.includes('ielts')||n.includes('english')||n.includes('language')||n.includes('french'))cats['Language']+=parseFloat(r.amount)||0;
    else if(parseFloat(r.amount)>0)cats['Academic Tutoring']+=parseFloat(r.amount)||0;
  });
  var out='<strong>Revenue by programme category (all-time):</strong><br>';
  var total=Object.values(cats).reduce(function(a,b){return a+b;},0)||1;
  var sorted=Object.entries(cats).sort(function(a,b){return b[1]-a[1];});
  sorted.forEach(function(e){
    var pct=Math.round(e[1]/total*100);
    out+='<div style="margin:6px 0;"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;"><span>'+e[0]+'</span><span style="font-weight:700;">'+fmtMoney(e[1])+' ('+pct+'%)</span></div><div style="background:var(--g200);border-radius:4px;height:6px;"><div style="background:var(--ydark);height:6px;border-radius:4px;width:'+pct+'%;"></div></div></div>';
  });
  return out;
}
async function botQueryRevGrowth() {
  var rows = await botDB('hps_payments','status=eq.confirmed&select=amount,created_at&order=created_at.asc');
  var months={};
  rows.forEach(function(r){
    var d=new Date(r.created_at),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
    months[k]=(months[k]||0)+(parseFloat(r.amount)||0);
  });
  var keys=Object.keys(months).sort().slice(-6);
  if(keys.length<2) return 'Not enough data for trend analysis yet. Revenue data will appear here as payments are confirmed.';
  var out='<strong>Revenue trend (last '+keys.length+' months):</strong><br>';
  keys.forEach(function(k,i){
    var v=months[k],prev=i>0?months[keys[i-1]]:null;
    var chg=prev?(((v-prev)/prev)*100).toFixed(1):null;
    var label=new Date(k+'-01').toLocaleString('default',{month:'short',year:'numeric'});
    out+='<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid var(--g100);font-size:12px;"><span>'+label+'</span><span style="display:flex;align-items:center;gap:8px;"><strong>'+fmtMoney(v)+'</strong>'+(chg!==null?'<span style="color:'+(parseFloat(chg)>=0?'var(--green)':'var(--red)')+';">'+(parseFloat(chg)>=0?'&#9650;':'&#9660;')+Math.abs(chg)+'%</span>':'')+'</span></div>';
  });
  return out;
}
async function botQueryUnpaid() {
  var rows = await botDB('hps_payments','status=eq.pending&select=amount,parent_id,month_covered');
  var total=rows.reduce(function(s,r){return s+(parseFloat(r.amount)||0);},0);
  return '<strong>Pending / unconfirmed payments:</strong><br><span style="font-size:1.4rem;font-weight:800;color:var(--red);">'+fmt(rows.length)+' records</span><br><span style="color:var(--g600);font-size:12px;">Total value: <strong>'+fmtMoney(total)+'</strong>. Review in Finance &rarr; Payments to confirm.</span>';
}
async function botQueryRefunds() {
  var rows = await botDB('hps_payments','status=eq.refunded&select=amount');
  var total=rows.reduce(function(s,r){return s+(parseFloat(r.amount)||0);},0);
  return '<strong>Revenue lost to refunds / cancellations:</strong><br><span style="font-size:1.4rem;font-weight:800;color:var(--red);">'+fmtMoney(total)+'</span> across '+fmt(rows.length)+' refunded records.';
}
async function botQueryRevTarget() {
  var rows=await botDB('hps_payments','status=eq.confirmed&select=amount,created_at');
  var now=new Date(),y=now.getFullYear(),m=now.getMonth();
  var monthRev=rows.filter(function(r){var d=new Date(r.created_at);return d.getFullYear()===y&&d.getMonth()===m;}).reduce(function(s,r){return s+(parseFloat(r.amount)||0);},0);
  var lastRev=rows.filter(function(r){var d=new Date(r.created_at);return d.getFullYear()===y&&d.getMonth()===m-1;}).reduce(function(s,r){return s+(parseFloat(r.amount)||0);},0);
  return '<strong>This month vs last month:</strong><br>Current month: <strong>'+fmtMoney(monthRev)+'</strong><br>Last month: <strong>'+fmtMoney(lastRev)+'</strong><br>'+(monthRev>=lastRev?'<span style="color:var(--green);">&#9650; Up '+fmtMoney(monthRev-lastRev)+' vs last month</span>':'<span style="color:var(--red);">&#9660; Down '+fmtMoney(lastRev-monthRev)+' vs last month</span>');
}
async function botQueryActiveStudents() {
  var rows=await botDB('hps_engagements','status=eq.active&select=id,parent_id');
  var parents=[...new Set(rows.map(function(r){return r.parent_id;}))];
  return '<strong>Active student engagements:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--ydark);">'+fmt(rows.length)+'</span> active engagements<br><span style="color:var(--g600);font-size:12px;">Across '+fmt(parents.length)+' unique parent accounts.</span>';
}
async function botQueryNewStudents() {
  var d=new Date();d.setDate(d.getDate()-7);
  var rows=await botDB('hps_users','role=eq.parent&is_active=eq.true&created_at=gte.'+d.toISOString().split('T')[0]+'&select=id,full_name,created_at');
  if(!rows.length) return 'No new parent accounts registered in the last 7 days.';
  var out='<strong>New parents registered in last 7 days:</strong> '+fmt(rows.length)+'<br><ul style="margin:8px 0 0 14px;font-size:12px;color:var(--g600);">';
  rows.slice(0,5).forEach(function(r){out+='<li>'+r.full_name+' &mdash; '+new Date(r.created_at).toLocaleDateString()+'</li>';});
  if(rows.length>5) out+='<li>&hellip;and '+(rows.length-5)+' more</li>';
  out+='</ul>';
  return out;
}
async function botQueryChurn() {
  var rows=await botDB('hps_engagements','status=eq.ended&select=id');
  return '<strong>Ended engagements (all time):</strong> '+fmt(rows.length)+'<br><span style="font-size:12px;color:var(--g600);">For detailed quarter-by-quarter churn, filter by <code>ended_at</code> date range in the Engagements table.</span>';
}
async function botQueryWaitlist() {
  var rows=await botDB('hps_tutor_requests','status=eq.pending&select=id,created_at');
  return '<strong>Pending tutor requests (unmatched):</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--ydark);">'+fmt(rows.length)+'</span> requests awaiting tutor assignment.<br><span style="font-size:12px;color:var(--g600);">Go to Requests &rarr; Tutor Requests to process them.</span>';
}
async function botQueryMultiEnrol() {
  var rows=await botDB('hps_engagements','status=eq.active&select=parent_id');
  var freq={};rows.forEach(function(r){freq[r.parent_id]=(freq[r.parent_id]||0)+1;});
  var multi=Object.values(freq).filter(function(v){return v>1;}).length;
  return '<strong>Parents with multiple active engagements:</strong> '+fmt(multi)+' out of '+fmt(Object.keys(freq).length)+' active parents.';
}
async function botQuerySatisfaction() {
  var rows=await botDB('hps_ratings','select=score');
  if(!rows.length) return 'No ratings recorded yet.';
  var avg=(rows.reduce(function(s,r){return s+(parseFloat(r.score)||0);},0)/rows.length).toFixed(2);
  return '<strong>Average student satisfaction score:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--ydark);">'+avg+' / 5.0 &#9733;</span><br><span style="font-size:12px;color:var(--g600);">Based on '+fmt(rows.length)+' rating'+(rows.length!==1?'s':'')+' submitted.</span>';
}
async function botQueryActiveTutors() {
  var rows=await botDB('hps_users','role=eq.tutor&is_active=eq.true&select=id');
  return '<strong>Active tutors on the platform:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--ydark);">'+fmt(rows.length)+'</span> verified, active tutors.';
}
async function botQueryCapacity() {
  var all=await botDB('hps_users','role=eq.tutor&is_active=eq.true&select=id');
  var busy=await botDB('hps_engagements','status=eq.active&select=tutor_id');
  var busyIds=new Set(busy.map(function(r){return r.tutor_id;}));
  var full=busyIds.size, avail=all.length-full;
  return '<strong>Tutor capacity breakdown:</strong><br>Total active tutors: <strong>'+fmt(all.length)+'</strong><br>With at least 1 active engagement: <strong>'+fmt(full)+'</strong><br>Potentially available: <strong style="color:var(--green);">'+fmt(Math.max(0,avail))+'</strong>';
}
async function botQueryNewTutors() {
  var d=new Date();d.setDate(d.getDate()-30);
  var rows=await botDB('hps_users','role=eq.tutor&created_at=gte.'+d.toISOString().split('T')[0]+'&select=id,full_name,created_at');
  return '<strong>Tutors joined in last 30 days:</strong> '+fmt(rows.length)+(rows.length?'<br><span style="font-size:12px;color:var(--g600);">'+rows.slice(0,3).map(function(r){return r.full_name;}).join(', ')+(rows.length>3?'&hellip;':'')+'</span>':'');
}
async function botQueryTutorLoad() {
  var engs=await botDB('hps_engagements','status=eq.active&select=tutor_id');
  var tutors=await botDB('hps_users','role=eq.tutor&is_active=eq.true&select=id');
  var avg=tutors.length?((engs.length/tutors.length).toFixed(1)):0;
  return '<strong>Average students per tutor:</strong> <span style="font-size:1.4rem;font-weight:800;color:var(--ydark);">'+avg+'</span><br><span style="font-size:12px;color:var(--g600);">'+fmt(engs.length)+' active engagements &divide; '+fmt(tutors.length)+' active tutors.</span>';
}
async function botQueryCancels() {
  var rows=await botDB('hps_sessions','status=eq.cancelled&select=tutor_id,created_at&order=created_at.desc');
  var freq={};rows.forEach(function(r){if(r.tutor_id)freq[r.tutor_id]=(freq[r.tutor_id]||0)+1;});
  var sorted=Object.entries(freq).sort(function(a,b){return b[1]-a[1];}).slice(0,5);
  if(!sorted.length) return 'No cancelled sessions recorded &mdash; great reliability!';
  var out='<strong>Tutors with most session cancellations:</strong><br>';
  sorted.forEach(function(e){out+='<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:12px;border-bottom:1px solid var(--g100);"><span>Tutor ID: '+e[0].slice(0,8)+'&hellip;</span><span style="font-weight:700;color:var(--red);">'+e[1]+' cancelled</span></div>';});
  return out;
}
async function botQueryTopTutors() {
  var rows=await botDB('hps_ratings','select=tutor_id,score&order=score.desc');
  var freq={};rows.forEach(function(r){if(!freq[r.tutor_id])freq[r.tutor_id]={total:0,cnt:0};freq[r.tutor_id].total+=(parseFloat(r.score)||0);freq[r.tutor_id].cnt++;});
  var sorted=Object.entries(freq).map(function(e){return{id:e[0],avg:e[1].total/e[1].cnt,cnt:e[1].cnt};}).sort(function(a,b){return b.avg-a.avg;}).slice(0,5);
  if(!sorted.length) return 'No rating data yet. Ratings appear here once parents submit feedback.';
  var out='<strong>Top-rated tutors:</strong><br>';
  sorted.forEach(function(t,i){out+='<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:12px;border-bottom:1px solid var(--g100);"><span>#'+(i+1)+' &mdash; ID: '+t.id.slice(0,8)+'&hellip;</span><span style="font-weight:700;color:var(--ydark);">'+t.avg.toFixed(1)+' &#9733; ('+t.cnt+' reviews)</span></div>';});
  return out;
}
async function botQueryPayouts() {
  var now=new Date(),y=now.getFullYear(),m=String(now.getMonth()+1).padStart(2,'0');
  var rows=await botDB('hps_tutor_payouts','created_at=gte.'+y+'-'+m+'-01&select=amount,status');
  var total=rows.reduce(function(s,r){return s+(parseFloat(r.amount)||0);},0);
  var paid=rows.filter(function(r){return r.status==='paid';}).reduce(function(s,r){return s+(parseFloat(r.amount)||0);},0);
  return '<strong>Tutor payouts this month:</strong><br>Total payout records: <strong>'+fmt(rows.length)+'</strong><br>Amount paid: <strong style="color:var(--green);">'+fmtMoney(paid)+'</strong><br>Total payout value: <strong>'+fmtMoney(total)+'</strong>';
}
async function botQueryScheduled() {
  var now=new Date(),d7=new Date();d7.setDate(now.getDate()+7);
  var rows=await botDB('hps_sessions','session_date=gte.'+now.toISOString().split('T')[0]+'&session_date=lte.'+d7.toISOString().split('T')[0]+'&select=id,status');
  return '<strong>Sessions scheduled in next 7 days:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--ydark);">'+fmt(rows.length)+'</span> sessions on the calendar.';
}
async function botQueryCompletion() {
  var rows=await botDB('hps_sessions','select=status');
  var comp=rows.filter(function(r){return r.status==='completed';}).length;
  var rate=rows.length?Math.round(comp/rows.length*100):0;
  return '<strong>Session completion rate (all time):</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--green);">'+rate+'%</span><br><span style="font-size:12px;color:var(--g600);">'+fmt(comp)+' completed out of '+fmt(rows.length)+' total sessions logged.</span>';
}
async function botQueryUnmatched() {
  var rows=await botDB('hps_tutor_requests','status=eq.pending&select=id,created_at&order=created_at.asc');
  return '<strong>Unmatched tutor requests:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--ydark);">'+fmt(rows.length)+'</span> pending requests need a tutor assigned.<br><span style="font-size:12px;color:var(--g600);">Oldest request: '+(rows.length?new Date(rows[0].created_at).toLocaleDateString():'&mdash;')+'</span>';
}
async function botQueryOpenReports() {
  var rows=await botDB('hps_reports','status=eq.open&select=id,created_at');
  return '<strong>Open parent reports / complaints:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--red);">'+fmt(rows.length)+'</span> unresolved reports.<br><span style="font-size:12px;color:var(--g600);">Go to Reports section to review and resolve them.</span>';
}
async function botQueryAtRisk() {
  var d=new Date();d.setDate(d.getDate()-7);
  var recent=await botDB('hps_sessions','session_date=gte.'+d.toISOString().split('T')[0]+'&status=eq.completed&select=engagement_id');
  var active=await botDB('hps_engagements','status=eq.active&select=id');
  var recentIds=new Set(recent.map(function(r){return r.engagement_id;}));
  var atRisk=active.filter(function(r){return !recentIds.has(r.id);});
  return '<strong>Active engagements with no session in last 7 days:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--red);">'+fmt(atRisk.length)+'</span> potentially at-risk engagements out of '+fmt(active.length)+' active.';
}
async function botQueryPendingPays() {
  var rows=await botDB('hps_payments','status=eq.pending&select=id,amount,created_at');
  var total=rows.reduce(function(s,r){return s+(parseFloat(r.amount)||0);},0);
  return '<strong>Payments pending your confirmation:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--ydark);">'+fmt(rows.length)+'</span> payment records ('+fmtMoney(total)+' total) need your review.<br><span style="font-size:12px;color:var(--g600);">Go to Finance &rarr; Payments to confirm them.</span>';
}
async function botQueryNewRequests() {
  var d=new Date();d.setDate(d.getDate()-7);
  var rows=await botDB('hps_tutor_requests','created_at=gte.'+d.toISOString().split('T')[0]+'&select=id,country,created_at');
  return '<strong>New tutor requests this week:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--ydark);">'+fmt(rows.length)+'</span> new requests submitted in the last 7 days.';
}
async function botQueryConversion() {
  var reqs=await botDB('hps_tutor_requests','select=id,status');
  var matched=reqs.filter(function(r){return r.status!=='pending';}).length;
  var rate=reqs.length?Math.round(matched/reqs.length*100):0;
  return '<strong>Request-to-match conversion rate:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--green);">'+rate+'%</span><br><span style="font-size:12px;color:var(--g600);">'+fmt(matched)+' of '+fmt(reqs.length)+' requests have been matched.</span>';
}
async function botQueryByCountry() {
  var rows=await botDB('hps_tutor_requests','select=country');
  var freq={};rows.forEach(function(r){var c=r.country||'Unknown';freq[c]=(freq[c]||0)+1;});
  var sorted=Object.entries(freq).sort(function(a,b){return b[1]-a[1];});
  var out='<strong>Tutor requests by country:</strong><br>';
  sorted.forEach(function(e){out+='<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:12px;border-bottom:1px solid var(--g100);"><span>'+e[0]+'</span><span style="font-weight:700;">'+e[1]+' requests</span></div>';});
  return out;
}
async function botQueryCoverage() {
  var tutors=await botDB('hps_tutors','select=state,country_code');
  var reqs=await botDB('hps_tutor_requests','status=eq.pending&select=country');
  var covered=new Set(tutors.map(function(t){return (t.country_code||'')+(t.state||'');}));
  return '<strong>Tutor coverage:</strong><br>Tutors registered across <strong>'+fmt(new Set(tutors.map(function(t){return t.country_code;})).size)+' countries</strong>, <strong>'+fmt(new Set(tutors.map(function(t){return t.state;})).size)+' regions</strong>.<br>Unmatched pending requests: <strong style="color:var(--red);">'+fmt(reqs.length)+'</strong>';
}
async function botQueryExamStudents() {
  var rows=await botDB('hps_engagements','status=eq.active&select=id,hps_tutor_requests(learner_details)');
  var examKw=['waec','jamb','kcse','igcse','ielts','toefl','sat','gce'];
  var cnt=rows.filter(function(r){
    var ld=JSON.stringify((r.hps_tutor_requests||{}).learner_details||'').toLowerCase();
    return examKw.some(function(k){return ld.includes(k);});
  }).length;
  return '<strong>Students in exam preparation:</strong><br><span style="font-size:1.5rem;font-weight:800;color:var(--ydark);">~'+fmt(cnt)+'</span> active engagements with exam-related keywords in learner details.';
}
async function botQueryExamDates() {
  return '<strong>Major upcoming exam dates (2025):</strong><br><div style="font-size:12px;color:var(--g600);line-height:2;"><div>&#128197; <strong>WAEC (May/June)</strong> &mdash; typically runs May&ndash;July</div><div>&#128197; <strong>JAMB UTME</strong> &mdash; typically February&ndash;March</div><div>&#128197; <strong>KCSE (Kenya)</strong> &mdash; typically October&ndash;November</div><div>&#128197; <strong>IGCSE</strong> &mdash; May/June & Oct/Nov sessions</div></div><div style="margin-top:8px;font-size:12px;color:var(--g400);">Check official exam body websites for exact 2025 dates.</div>';
}
