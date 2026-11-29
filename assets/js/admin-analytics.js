// ================================================================
// ANALYTICS ENGINE
// ================================================================
(function(){var s=document.createElement('style');s.textContent='@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}@media(max-width:768px){.anl-grid-2{grid-template-columns:1fr!important;}}';document.head.appendChild(s);})();

function anlBarChart(el,data,opts){
  opts=opts||{};
  var max=Math.max.apply(null,data.map(function(d){return d.value||0;}))||1;
  el.innerHTML='<div style="display:flex;flex-direction:column;gap:8px;">'+data.map(function(d){
    var pct=Math.round((d.value||0)/max*100);
    var lbl=opts.money?('\u20a6'+parseFloat(d.value||0).toLocaleString()):(d.value||0).toLocaleString();
    return '<div style="display:flex;align-items:center;gap:10px;font-size:12px;">'+
      '<div style="width:'+(opts.lw||110)+'px;flex-shrink:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--g800);" title="'+d.label+'">'+d.label+'</div>'+
      '<div style="flex:1;background:var(--g100);border-radius:4px;height:14px;overflow:hidden;"><div style="width:'+pct+'%;background:'+(d.color||'var(--yellow)')+';height:100%;border-radius:4px;transition:width .6s;"></div></div>'+
      '<div style="width:85px;text-align:right;font-weight:700;font-size:11px;">'+lbl+'</div></div>';
  }).join('')+'</div>';
}

function anlDonut(el,segs,cLbl,cSub){
  var total=segs.reduce(function(s,d){return s+(d.value||0);},0)||1;
  var C=2*Math.PI*52,off=0;
  var arcs=segs.map(function(s){var d=(s.value||0)/total*C;var a='<circle r="52" cx="60" cy="60" fill="none" stroke="'+s.color+'" stroke-width="16" stroke-dasharray="'+d+' '+(C-d)+'" stroke-dashoffset="-'+off+'" />';off+=d;return a;}).join('');
  var legend=segs.map(function(s){var p=Math.round((s.value||0)/total*100);return '<div style="display:flex;align-items:center;gap:7px;font-size:12px;margin-bottom:5px;"><div style="width:10px;height:10px;border-radius:50%;background:'+s.color+';flex-shrink:0;"></div><span style="flex:1;color:var(--g600);">'+s.label+'</span><strong>'+s.value+' ('+p+'%)</strong></div>';}).join('');
  el.innerHTML='<div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;"><div style="position:relative;flex-shrink:0;"><svg width="120" height="120" viewBox="0 0 120 120" style="transform:rotate(-90deg);"><circle r="52" cx="60" cy="60" fill="none" stroke="var(--g100)" stroke-width="16"/>'+arcs+'</svg><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;"><div style="font-family:var(--fd);font-size:1.3rem;font-weight:900;">'+cLbl+'</div><div style="font-size:10px;color:var(--g400);margin-top:2px;">'+cSub+'</div></div></div><div style="flex:1;min-width:120px;">'+legend+'</div></div>';
}

function _mc(label,value,color){
  return '<div style="background:var(--g50);border-radius:8px;padding:10px 12px;border:1px solid var(--g200);"><div style="font-family:var(--fd);font-size:1.15rem;font-weight:900;color:'+(color||'var(--black)')+';">'+value+'</div><div style="font-size:10px;color:var(--g400);margin-top:2px;">'+label+'</div></div>';
}

var _anlLoaded=false;

async function loadAnalytics(){
  var updEl=document.getElementById('anl-last-updated');
  if(updEl)updEl.textContent='Loading live data...';
  var ids=['anl-revenue-chart','anl-funnel','anl-growth-chart','anl-subjects-chart','anl-gender-chart','anl-parent-state','anl-tutor-state','anl-payment-status','anl-confirmation','anl-sessions','anl-health'];
  ids.forEach(function(id){var e=document.getElementById(id);if(e)e.innerHTML='<div style="height:120px;background:linear-gradient(90deg,var(--g100) 25%,var(--g50) 50%,var(--g100) 75%);background-size:200%;border-radius:8px;animation:shimmer 1.4s infinite;"></div>';});
  var kpiEl=document.getElementById('anl-kpi-strip');
  if(kpiEl)kpiEl.innerHTML=Array(7).fill('<div style="height:80px;background:var(--g100);border-radius:12px;animation:shimmer 1.4s infinite;"></div>').join('');

  var safe=function(p){return p.catch(function(){return[];});};
  var now=new Date();
  var thisMo=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-01';

  try{
    var results=await Promise.all([
      safe(botDB('hps_parents','select=id,state,created_at')),
      safe(botDB('hps_tutors','select=id,full_name,state,gender,status,created_at')),
      safe(botDB('hps_engagements','select=id,status,monthly_fee,parent_confirmed,created_at')),
      safe(botDB('hps_tutor_requests','select=id,status,subjects,state,created_at,total_learners')),
      safe(botDB('hps_payments','select=id,amount,status,admin_confirmed,parent_claimed,created_at,admin_remittance_amount,tutor_payout_amount')),
      safe(botDB('hps_sessions','select=id,status,session_date,created_at')),
      safe(botDB('hps_tutor_payouts','select=id,amount,status,created_at')),
      safe(botDB('hps_ratings','select=id,rating,subject,created_at')),
      safe(botDB('hps_reports','select=id,status,created_at'))
    ]);
    var parents=results[0],tutors=results[1],engagements=results[2],requests=results[3],
        payments=results[4],sessions=results[5],payouts=results[6],ratings=results[7],reports=results[8];

    var approvedTutors=tutors.filter(function(t){return t.status==='approved';}).length;
    var activeEngs=engagements.filter(function(e){return e.status==='active';}).length;
    var totalRev=payments.filter(function(p){return p.status==='confirmed';}).reduce(function(s,p){return s+parseFloat(p.amount||0);},0);
    var monthRev=payments.filter(function(p){return p.status==='confirmed'&&p.created_at&&p.created_at>=thisMo;}).reduce(function(s,p){return s+parseFloat(p.amount||0);},0);
    var pendingReqs=requests.filter(function(r){return r.status==='pending';}).length;
    var convRate=requests.length?Math.round(engagements.length/requests.length*100):0;
    var openReps=reports.filter(function(r){return r.status==='open';}).length;

    // KPI strip
    if(kpiEl){
      var kpis=[
        {v:'&#8358;'+totalRev.toLocaleString(),l:'Total Revenue',c:'var(--ydark)'},
        {v:'&#8358;'+monthRev.toLocaleString(),l:'Revenue This Month',c:'var(--ydark)'},
        {v:parents.length,l:'Total Parents',c:'var(--black)'},
        {v:approvedTutors,l:'Active Tutors',c:'var(--black)'},
        {v:activeEngs,l:'Active Engagements',c:'var(--black)'},
        {v:pendingReqs,l:'Pending Requests',c:pendingReqs>5?'var(--red)':'var(--black)'},
        {v:convRate+'%',l:'Request Conversion',c:convRate>50?'var(--green)':'var(--black)'},
      ];
      kpiEl.innerHTML=kpis.map(function(k){return '<div class="card" style="padding:16px 18px;border-radius:14px;"><div style="font-family:var(--fd);font-size:1.75rem;font-weight:900;color:'+(k.c||'var(--black)')+';">'+k.v+'</div><div style="font-size:11px;color:var(--g600);margin-top:3px;">'+k.l+'</div></div>';}).join('');
    }

    // Revenue
    var revEl=document.getElementById('anl-revenue-chart');
    if(revEl){
      var rMap={};
      payments.filter(function(p){return p.status==='confirmed';}).forEach(function(p){var k=p.created_at?p.created_at.substring(0,7):'?';rMap[k]=(rMap[k]||0)+parseFloat(p.amount||0);});
      var rData=Object.keys(rMap).sort().map(function(k){var d=new Date(k+'-01');return{label:d.toLocaleString('default',{month:'short',year:'2-digit'}),value:rMap[k]};});
      if(rData.length){anlBarChart(revEl,rData,{money:true,lw:60});}
      else{
        var adminAmt=payments.reduce(function(s,p){return s+parseFloat(p.admin_remittance_amount||0);},0);
        var tutorAmt=payments.reduce(function(s,p){return s+parseFloat(p.tutor_payout_amount||0);},0);
        revEl.innerHTML='<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">'+
          _mc('All-time Revenue','&#8358;'+totalRev.toLocaleString(),'var(--ydark)')+
          _mc('This Month','&#8358;'+monthRev.toLocaleString(),'var(--ydark)')+
          _mc('Total Payments',payments.length)+
          _mc('Confirmed',payments.filter(function(p){return p.status==="confirmed";}).length,'var(--green)')+
          _mc('Admin Commission','&#8358;'+adminAmt.toLocaleString(),'#5B21B6')+
          _mc('Tutor Payouts','&#8358;'+tutorAmt.toLocaleString(),'#1E40AF')+
        '</div>';
      }
    }

    // Funnel
    var funEl=document.getElementById('anl-funnel');
    if(funEl){
      var fStages=[
        {l:'Total Requests',v:requests.length,c:'#DBEAFE',t:'#1E40AF'},
        {l:'Pending Match',v:pendingReqs,c:'#FEF3C7',t:'#92400E'},
        {l:'Assigned',v:requests.filter(function(r){return r.status==='assigned';}).length,c:'#D1FAE5',t:'#065F46'},
        {l:'Engagements',v:engagements.length,c:'#EDE9FE',t:'#5B21B6'},
        {l:'Parent Confirmed',v:engagements.filter(function(e){return e.parent_confirmed;}).length,c:'#F5C800',t:'#080808'},
      ];
      funEl.innerHTML='<div style="display:flex;flex-direction:column;gap:7px;">'+fStages.map(function(s){
        var w=requests.length?Math.max(15,Math.round(s.v/requests.length*100)):0;
        return '<div style="display:flex;align-items:center;gap:10px;font-size:12px;"><div style="width:120px;flex-shrink:0;color:var(--g700);">'+s.l+'</div><div style="flex:1;background:var(--g100);border-radius:4px;height:22px;overflow:hidden;"><div style="width:'+w+'%;background:'+s.c+';height:100%;display:flex;align-items:center;padding-left:8px;font-size:11px;font-weight:800;color:'+s.t+';transition:width .7s;">'+s.v+'</div></div></div>';
      }).join('')+'</div>';
    }

    // Growth
    var growthEl=document.getElementById('anl-growth-chart');
    if(growthEl){
      var months={};
      var addM=function(arr,type){arr.forEach(function(item){if(!item.created_at)return;var k=item.created_at.substring(0,7);if(!months[k])months[k]={parent:0,tutor:0,request:0};months[k][type]++;});};
      addM(parents,'parent');addM(tutors,'tutor');addM(requests,'request');
      var mk=Object.keys(months).sort();
      if(mk.length<2){
        growthEl.innerHTML='<div style="padding:16px;background:var(--g50);border-radius:10px;font-size:12px;color:var(--g600);">'+
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:12px;">'+
            _mc('Total Parents',parents.length)+_mc('Active Tutors',approvedTutors)+_mc('Total Requests',requests.length)+
          '</div>'+
          '<strong>Early growth signal:</strong> '+parents.length+' parents, '+approvedTutors+' tutors, '+requests.length+' requests in the first 2 months. Timeline chart will expand as more months accumulate.</div>';
      } else {
        var maxV=0;
        mk.forEach(function(k){maxV=Math.max(maxV,months[k].parent,months[k].tutor,months[k].request);});
        var h=180,w=500,padL=40,padB=32,padT=12,padR=16;
        var iW=w-padL-padR,iH=h-padT-padB;
        var n=mk.length,xS=n>1?iW/(n-1):iW;
        var grid=[0,.25,.5,.75,1].map(function(f){var y=padT+iH*(1-f);return '<line x1="'+padL+'" y1="'+y+'" x2="'+(padL+iW)+'" y2="'+y+'" stroke="var(--g100)" stroke-width="1"/><text x="'+(padL-4)+'" y="'+(y+4)+'" font-size="9" fill="#aaa" text-anchor="end">'+Math.round(maxV*f)+'</text>';}).join('');
        var xlbls=mk.map(function(k,i){var x=padL+(n>1?i*xS:iW/2);var d=new Date(k+'-01');return '<text x="'+x+'" y="'+(h-4)+'" font-size="9" fill="#aaa" text-anchor="middle">'+d.toLocaleString('default',{month:'short'})+'</text>';}).join('');
        var seriesDef=[{key:'parent',c:'#F5C800',l:'Parents'},{key:'tutor',c:'#3B82F6',l:'Tutors'},{key:'request',c:'#10B981',l:'Requests'}];
        var paths=seriesDef.map(function(s){
          var d=mk.map(function(k,i){var x=padL+(n>1?i*xS:iW/2);var y=padT+iH*(1-months[k][s.key]/maxV);return(i===0?'M':'L')+x.toFixed(1)+','+y.toFixed(1);}).join(' ');
          var dots=mk.map(function(k,i){var x=padL+(n>1?i*xS:iW/2);var y=padT+iH*(1-months[k][s.key]/maxV);return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="3" fill="'+s.c+'"/>';}).join('');
          return '<path d="'+d+'" fill="none" stroke="'+s.c+'" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'+dots;
        }).join('');
        var legend=seriesDef.map(function(s){return '<span style="display:inline-flex;align-items:center;gap:5px;margin-right:14px;font-size:11px;color:var(--g600);"><span style="width:12px;height:3px;background:'+s.c+';border-radius:2px;display:inline-block;"></span>'+s.l+'</span>';}).join('');
        growthEl.innerHTML='<div style="margin-bottom:8px;">'+legend+'</div><svg viewBox="0 0 '+w+' '+h+'" style="width:100%;height:'+h+'px;overflow:visible;">'+grid+xlbls+paths+'</svg>';
      }
    }

    // Subjects
    var subjEl=document.getElementById('anl-subjects-chart');
    if(subjEl){
      var sMap={};
      requests.forEach(function(r){(r.subjects||[]).forEach(function(s){var k=(s||'').replace(/\w/g,function(c){return c.toUpperCase();});sMap[k]=(sMap[k]||0)+1;});});
      var sData=Object.entries(sMap).sort(function(a,b){return b[1]-a[1];}).slice(0,12).map(function(e){return{label:e[0],value:e[1]};});
      if(sData.length)anlBarChart(subjEl,sData,{lw:140});
      else subjEl.innerHTML='<div class="al al-i" style="margin:0;">No subject data yet.</div>';
    }

    // Gender donut
    var genEl=document.getElementById('anl-gender-chart');
    if(genEl){
      var male=tutors.filter(function(t){return t.gender==='male';}).length;
      var female=tutors.filter(function(t){return t.gender==='female';}).length;
      var unk=tutors.filter(function(t){return !t.gender;}).length;
      var segs=[{label:'Male',value:male,color:'#3B82F6'},{label:'Female',value:female,color:'#F472B6'}];
      if(unk)segs.push({label:'Unknown',value:unk,color:'var(--g200)'});
      anlDonut(genEl,segs,tutors.length,'tutors');
    }

    // Parent state
    var pSEl=document.getElementById('anl-parent-state');
    if(pSEl){var pM={};parents.forEach(function(p){if(p.state)pM[p.state]=(pM[p.state]||0)+1;});var pd=Object.entries(pM).sort(function(a,b){return b[1]-a[1];}).slice(0,8).map(function(e){return{label:e[0],value:e[1]};});if(pd.length)anlBarChart(pSEl,pd);else pSEl.innerHTML='<div class="al al-i" style="margin:0;">No state data.</div>';}

    // Tutor state
    var tSEl=document.getElementById('anl-tutor-state');
    if(tSEl){var tM={};tutors.filter(function(t){return t.status==='approved';}).forEach(function(t){if(t.state)tM[t.state]=(tM[t.state]||0)+1;});var td=Object.entries(tM).sort(function(a,b){return b[1]-a[1];}).slice(0,8).map(function(e){return{label:e[0],value:e[1]};});if(td.length)anlBarChart(tSEl,td);else tSEl.innerHTML='<div class="al al-i" style="margin:0;">No tutor state data.</div>';}

    // Payment status
    var payEl=document.getElementById('anl-payment-status');
    if(payEl){
      var pConf=payments.filter(function(p){return p.status==='confirmed';}).length;
      var pPend=payments.filter(function(p){return p.status==='pending';}).length;
      var totalAmt=payments.reduce(function(s,p){return s+parseFloat(p.amount||0);},0);
      var confAmt=payments.filter(function(p){return p.status==='confirmed';}).reduce(function(s,p){return s+parseFloat(p.amount||0);},0);
      var admAmt=payments.reduce(function(s,p){return s+parseFloat(p.admin_remittance_amount||0);},0);
      var tutAmt=payments.reduce(function(s,p){return s+parseFloat(p.tutor_payout_amount||0);},0);
      payEl.innerHTML='<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">'+
        _mc('Total Received','&#8358;'+totalAmt.toLocaleString(),'var(--ydark)')+
        _mc('Confirmed','&#8358;'+confAmt.toLocaleString(),'var(--green)')+
        _mc('Admin Commission','&#8358;'+admAmt.toLocaleString(),'#5B21B6')+
        _mc('Tutor Payouts','&#8358;'+tutAmt.toLocaleString(),'#1E40AF')+
      '</div><div style="display:flex;gap:8px;flex-wrap:wrap;">'+
        '<span style="background:#D1FAE5;color:#065F46;padding:4px 12px;border-radius:20px;font-size:11px;font-weight:700;">'+pConf+' confirmed</span>'+
        '<span style="background:#FEF3C7;color:#92400E;padding:4px 12px;border-radius:20px;font-size:11px;font-weight:700;">'+pPend+' pending</span>'+
      '</div>';
    }

    // Confirmation donut
    var confEl=document.getElementById('anl-confirmation');
    if(confEl){
      var conf=engagements.filter(function(e){return e.parent_confirmed;}).length;
      var unconf=engagements.filter(function(e){return !e.parent_confirmed;}).length;
      if(!engagements.length){confEl.innerHTML='<div class="al al-i" style="margin:0;width:100%;">No engagements yet.</div>';}
      else{anlDonut(confEl,[{label:'Confirmed',value:conf,color:'var(--green)'},{label:'Awaiting',value:unconf,color:'var(--g200)'}],Math.round(conf/engagements.length*100)+'%','confirmed');}
    }

    // Sessions
    var sessEl=document.getElementById('anl-sessions');
    if(sessEl){
      var sC=sessions.filter(function(s){return s.status==='completed';}).length;
      var sSc=sessions.filter(function(s){return s.status==='scheduled';}).length;
      var sCn=sessions.filter(function(s){return s.status==='cancelled';}).length;
      var cRate=sessions.length?Math.round(sC/sessions.length*100):0;
      sessEl.innerHTML='<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:12px;">'+
        _mc('Total Sessions',sessions.length)+_mc('Completed',sC,'var(--green)')+
        _mc('Scheduled',sSc,'var(--ydark)')+_mc('Cancelled',sCn,sCn>0?'var(--red)':'var(--g400)')+
      '</div><div style="background:var(--g50);border-radius:8px;padding:11px 14px;font-size:12px;color:var(--g600);">Completion rate: <strong>'+cRate+'%</strong>'+(sessions.length===0?' &mdash; Tutors log sessions from their portal.':'')+'</div>';
    }

    // Health score
    var healthEl=document.getElementById('anl-health');
    if(healthEl){
      var scoreItems=[
        {l:'Tutor Supply',s:Math.min(100,approvedTutors*10),d:approvedTutors+' tutors',ok:approvedTutors>=5},
        {l:'Request Pipeline',s:Math.min(100,requests.length*6),d:requests.length+' requests',ok:requests.length>=5},
        {l:'Conversion Rate',s:convRate,d:convRate+'%',ok:convRate>=30},
        {l:'Pending Backlog',s:Math.max(0,100-pendingReqs*8),d:pendingReqs+' unmatched',ok:pendingReqs<5},
        {l:'Open Complaints',s:Math.max(0,100-openReps*20),d:openReps+' open',ok:openReps===0},
        {l:'Revenue Health',s:Math.min(100,totalRev/1000),d:'&#8358;'+totalRev.toLocaleString(),ok:totalRev>10000},
      ];
      var total=Math.round(scoreItems.reduce(function(s,i){return s+i.s;},0)/scoreItems.length);
      var sc=total>=70?'var(--green)':total>=40?'var(--ydark)':'var(--red)';
      var sl=total>=70?'Healthy':total>=40?'Growing':'Needs Attention';
      healthEl.innerHTML='<div style="display:flex;gap:16px;align-items:flex-start;">'+
        '<div style="text-align:center;flex-shrink:0;"><div style="font-family:var(--fd);font-size:2.6rem;font-weight:900;color:'+sc+';">'+total+'</div><div style="font-size:10px;color:var(--g400);">/ 100</div><div style="font-size:11px;font-weight:700;color:'+sc+';margin-top:2px;">'+sl+'</div></div>'+
        '<div style="flex:1;min-width:0;">'+scoreItems.map(function(s){return '<div style="margin-bottom:6px;"><div style="display:flex;justify-content:space-between;font-size:10px;margin-bottom:2px;"><span style="color:var(--g600);">'+s.l+'</span><span style="font-weight:700;color:'+(s.ok?'var(--green)':'var(--red)')+';">'+(s.ok?'\u2713':'!')+' '+s.d+'</span></div><div style="background:var(--g100);border-radius:3px;height:6px;overflow:hidden;"><div style="width:'+s.s+'%;background:'+(s.ok?'var(--green)':'var(--ydark)')+';height:100%;border-radius:3px;transition:width .8s;"></div></div></div>';}).join('')+
        '</div></div>';
    }

    // AI Insights
    var insEl=document.getElementById('anl-ai-insights');
    if(insEl){
      insEl.innerHTML='<span style="color:rgba(255,255,255,.4);">Generating AI analysis&hellip;</span>';
      try{
        var snap={parents:parents.length,approvedTutors:approvedTutors,activeEngagements:activeEngs,totalRequests:requests.length,pendingRequests:pendingReqs,conversionRate:convRate+'%',totalRevenue:totalRev,monthRevenue:monthRev,payments:payments.length,confirmedPayments:payments.filter(function(p){return p.status==='confirmed';}).length,sessions:sessions.length,completedSessions:sessions.filter(function(s){return s.status==='completed';}).length,openReports:openReps,topSubjects:(function(){var m={};requests.forEach(function(r){(r.subjects||[]).forEach(function(s){m[s]=(m[s]||0)+1;});});return Object.entries(m).sort(function(a,b){return b[1]-a[1];}).slice(0,5);})(),genderSplit:{male:tutors.filter(function(t){return t.gender==='male';}).length,female:tutors.filter(function(t){return t.gender==='female';}).length},parentsByState:(function(){var m={};parents.forEach(function(p){if(p.state)m[p.state]=(m[p.state]||0)+1;});return m;})()};
        var anlSys = 'You are a sharp business analyst for HPS, a Nigerian home tutoring platform. Give 4-5 specific actionable insights from the live data. Mention real numbers. Cover: biggest opportunity, biggest risk, operational priority, growth signal. Use <strong> for key points. Use <br><br> between insights. No bullets, no headers. Under 250 words.';
        var txt = await geminiGenerate(anlSys + '\n\nAnalyze this live HPS platform data: ' + JSON.stringify(snap), 600);
        insEl.innerHTML=txt.replace(/\n\n/g,'<br><br>').replace(/\n/g,'<br>');
      }catch(aiErr){insEl.innerHTML='<span style="color:rgba(255,255,255,.5);">AI insights unavailable: '+(aiErr.message||'error')+'</span>';}
    }

    if(updEl)updEl.textContent='Last updated: '+new Date().toLocaleTimeString('en-NG');
    _anlLoaded=true;
  }catch(err){
    console.error('Analytics:',err);
    if(updEl)updEl.innerHTML='<span style="color:var(--red);">Error: '+err.message+'</span>';
  }
}
