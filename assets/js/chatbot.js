
(function(){

  var WA_NUM = '2348060446001';
  var AV_SRC = (function(){ try{ var btn=document.getElementById('hps-btn'); var img=btn&&btn.querySelector('img'); return img?img.src:''; }catch(e){return '';} })();
  var AV_SRC = './assets/img/chat-avatar.png';

  var btn=document.getElementById('hps-btn'),panel=document.getElementById('hps-panel'),
      log=document.getElementById('hps-log'),txt=document.getElementById('hps-txt'),
      cls=document.getElementById('hps-cls'),go=document.getElementById('hps-go');
  if(!btn) return;
  var open=false, said_hi=false, KB=[];

  /* ═══════════════ STATIC FAQ PAIRS ═══════════════ */
  var FAQ=[
    {k:['what is hps','what is home prep school','about hps','about home prep','who are you','what do you do','tell me about'],
     a:'<strong>Home Prep School (HPS)</strong> is an international private tutoring platform connecting students and adult learners with vetted, professional tutors. We offer in-home tutoring across Africa and online sessions worldwide across 9 countries.'},
    {k:['subjects','what do you teach','lessons','maths','mathematics','physics','chemistry','biology','english','french','yoruba','science'],
     a:'We cover Mathematics, Further Maths, Physics, Chemistry, Biology, English, French, Yoruba, and many more subjects. We also prepare learners for WAEC, JAMB, IGCSE, IB, IELTS, SAT/ACT, and other major exams.'},
    {k:['price','cost','how much','fees','pricing','rate','charge','affordable'],
     a:'Fees vary by subject, level, and location. Submit a tutor request through the parent portal to receive a tailored estimate, or contact our admin team directly for pricing details.'},
    {k:['how does it work','how do i start','getting started','get started','steps','process','enrol','enroll','sign up'],
     a:'Three easy steps:<br><b>1.</b> <strong>Submit your request</strong> — subjects, level, schedule.<br><b>2.</b> <strong>Smart matching</strong> — we find your best-fit tutor.<br><b>3.</b> <strong>Confirm and begin</strong> — sessions start on your agreed schedule.'},
    {k:['country','countries','location','available','africa','nigeria','kenya','ghana','south africa','uganda','london','uk','canada','australia','usa'],
     a:'In-home tutoring is available across Africa (Nigeria, Kenya, Ghana, South Africa, Uganda, and more). Online tutoring is available globally across 9 countries including the UK, Canada, Australia, and the USA.'},
    {k:['waec','jamb','ielts','sat','act','igcse','ib','gcse','exam prep','exam preparation','bece','kcse','hsc','vce','uace'],
     a:'Yes! We specialise in <strong>WAEC, JAMB, IELTS, SAT/ACT, IGCSE, IB, BECE, KCSE, UACE, HSC, VCE</strong> and more. Our tutors know each exam\'s format, marking scheme, and past-question patterns inside out.'},
    {k:['adult','adult learner','professional','language learning','language','qualification','working'],
     a:'HPS serves adult learners too — professional qualifications, language learning (French, English, Yoruba), business writing, or career skills development. We match you with the right tutor regardless of age.'},
    {k:['online','virtual','zoom','remote','internet','anywhere','worldwide'],
     a:'Online tutoring is available worldwide. Sessions run via Zoom, with links provided through your parent portal. Same quality teaching, complete flexibility from any device.'},
    {k:['home','in-home','in home','house','visit','come to','physical','face to face'],
     a:'In-home tutoring is available across Africa — a vetted tutor visits your home at your agreed schedule. Online sessions are available globally for all other locations.'},
    {k:['tutor','tutors','qualified','experienced','vetted','background','teacher'],
     a:'All HPS tutors are professionally vetted, background-checked, and matched based on subject expertise, location, gender preference, budget, and availability. Never randomly assigned.'},
    {k:['matching','smart match','how do you match','find a tutor'],
     a:'Our smart matching system scores tutors against your exact criteria — subject, level, gender preference, location, budget, and schedule — and presents the best fit. You confirm and begin.'},
    {k:['portal','parent portal','account','sign in','login','register','dashboard'],
     a:'Your parent portal lets you submit requests, view your matched tutor\'s profile, track sessions, pay securely, and rate monthly progress — all in one place.'},
    {k:['payment','pay','paystack','bank transfer','billing','invoice'],
     a:'Payments are made securely via <strong>Paystack</strong> (card or bank transfer) directly through your parent portal.'},
    {k:['reviews','testimonials','rating','trust','trusted','families','customers','4.8','1200'],
     a:'HPS is trusted by <strong>1,200+ families</strong> across 9 countries, with a <strong>4.8/5</strong> rating from over 1,250 verified reviews. We were recognised in the Global Customer Happiness Awards.'},
    {k:['special needs','special support','inclusive','learning difficulty','adhd','tailored'],
     a:'We have tutors experienced in inclusive, adaptive one-on-one teaching for learners with special educational needs — patient, personalised, and progress-focused.'},
    {k:['apply','become a tutor','join as tutor','tutor application','work with hps'],
     a:'To join as a tutor, apply through our website. Complete the form and our team reviews all applications within 48 hours, then contacts you with next steps.'},
    {k:['contact','whatsapp','phone','email','talk to','speak to','call','admin'],
     a:'You can reach our admin team directly on WhatsApp for any unanswered questions, or use the parent portal to submit a tutor request.'
       +'<br><br><a class="wa-btn" href="https://wa.me/2348060446001?text=Hi%2C%20I%20have%20a%20question%20about%20Home%20Prep%20School" target="_blank" rel="noopener">'
       +'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>'
       +'Chat with Admin on WhatsApp</a>'},
    {k:['hello','hi','hey','good morning','good afternoon','good evening'],
     a:'Hello! I can help with questions about subjects, tutors, pricing, countries, exams, how sessions work, or how to get started. What would you like to know?'}
  ];

  /* ═══════════════ STOP WORDS ═══════════════ */
  var SW={};
  'a an the is it in on at to for of and or but with that this are was were be been have has had do does did will would can could should may might i you we they he she me my your our their its what how when where who which please help tell know need want like just about from up more also into than by so if am get us new one two see let say come take make put ask try give yes no not per via any all'.split(' ').forEach(function(w){SW[w]=1;});

  function tok(s){
    return s.toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(function(w){return w.length>1&&!SW[w];});
  }

  /* ═══════════════ BUILD FULL-PAGE KB ═══════════════ */
  function buildKB(){
    var entries=[], seen={};
    function add(heading, text, boost){
      var clean=text.replace(/\s+/g,' ').trim();
      if(clean.length<18) return;
      var key=clean.slice(0,70);
      if(seen[key]) return; seen[key]=1;
      var tw=tok(heading+' '+clean);
      var freq={};
      tw.forEach(function(w){freq[w]=(freq[w]||0)+1;});
      entries.push({h:heading.trim(), t:clean, freq:freq, len:tw.length, boost:boost||1});
    }

    /* 1. heading + following siblings */
    document.querySelectorAll('h1,h2,h3,h4,h5').forEach(function(h){
      if(h.closest('#hps-panel')||h.closest('#hps-wrap')) return;
      var body=[], el=h.nextElementSibling, n=0;
      while(el&&n<6){
        if(/^H[1-3]$/.test(el.tagName)) break;
        var t=el.textContent.trim();
        if(t.length>12){body.push(t);n++;}
        el=el.nextElementSibling;
      }
      add(h.textContent, body.join(' ') || h.textContent, 1.4);
    });

    /* 2. every paragraph */
    document.querySelectorAll('p').forEach(function(el){
      if(el.closest('#hps-panel')||el.closest('#hps-wrap')) return;
      var t=el.textContent.trim();
      if(t.length>30&&t.length<600) add('',t,1);
    });

    /* 3. list items */
    document.querySelectorAll('li').forEach(function(el){
      if(el.closest('#hps-panel')||el.closest('#hps-wrap')) return;
      var t=el.textContent.trim();
      if(t.length>20&&t.length<400) add('',t,0.8);
    });

    /* 4. elements with semantic data-* or aria-label */
    document.querySelectorAll('[data-label],[aria-label]').forEach(function(el){
      var lbl=el.getAttribute('data-label')||el.getAttribute('aria-label')||'';
      var t=el.textContent.trim();
      if(t.length>15) add(lbl,t,1.2);
    });

    /* 5. stat numbers / badges (e.g. "1,200+ families") */
    document.querySelectorAll('.stat,.badge,.award,.highlight,.number,[class*="stat"],[class*="badge"],[class*="award"]').forEach(function(el){
      if(el.closest('#hps-panel')) return;
      var t=el.textContent.trim();
      if(t.length>4&&t.length<300) add('',t,1.5);
    });

    return entries;
  }

  /* ═══════════════ TF-IDF-STYLE SCORING ═══════════════ */
  function kbScore(entry, qtoks){
    if(!qtoks.length||!entry.len) return 0;
    var score=0, matched=0;
    qtoks.forEach(function(qw){
      /* exact hit */
      if(entry.freq[qw]){
        score += (entry.freq[qw]/entry.len)*10;
        matched++;
        return;
      }
      /* prefix match (e.g. "tutor" matches "tutoring") */
      Object.keys(entry.freq).forEach(function(ew){
        if(ew.length>3&&ew.indexOf(qw)===0){score+=0.5;matched+=0.5;}
        else if(qw.length>3&&qw.indexOf(ew)===0){score+=0.4;matched+=0.4;}
      });
    });
    if(!matched) return 0;
    var coverage = matched/qtoks.length;
    return score * coverage * entry.boost;
  }

  function kbAnswer(q){
    var qt=tok(q); if(!qt.length) return null;
    var scored=KB.map(function(e){return{e:e,s:kbScore(e,qt)};})
               .filter(function(x){return x.s>0.15;})
               .sort(function(a,b){return b.s-a.s;});
    if(!scored.length) return null;

    /* build a concise answer from the top hit(s) */
    var top=scored[0].e;
    var ans='';
    if(top.h) ans='<strong>'+top.h+'</strong><br>';
    var body=top.t;
    if(body.length>380) body=body.slice(0,380)+'…';
    ans+=body;

    /* if a 2nd hit scores close and adds new info, append it */
    if(scored.length>1 && scored[1].s > scored[0].s*0.75){
      var b2=scored[1].e.t;
      if(b2!==top.t){
        if(b2.length>200) b2=b2.slice(0,200)+'…';
        ans+='<br><br>'+b2;
      }
    }
    return ans;
  }

  /* ═══════════════ FAQ MATCHING ═══════════════ */
  function faqMatch(q){
    var ql=q.toLowerCase().trim();
    var best=null, bs=0;
    FAQ.forEach(function(f){
      var score=0;
      f.k.forEach(function(phrase){
        if(ql.indexOf(phrase)!==-1) score=Math.max(score, phrase.length+5);
      });
      var qt=tok(q);
      f.k.forEach(function(phrase){
        var pw=tok(phrase), hits=0;
        qt.forEach(function(w){ pw.forEach(function(p){
          if(p===w) hits+=1.2;
          else if(p.length>3&&p.indexOf(w)===0) hits+=0.5;
          else if(w.length>3&&w.indexOf(p)===0) hits+=0.5;
        });});
        if(pw.length) score=Math.max(score,(hits/pw.length)*12);
      });
      if(score>bs){bs=score;best=f;}
    });
    return bs>2.5?best:null;
  }

  /* ═══════════════ MAIN ANSWER FUNCTION ═══════════════ */
  function getAnswer(q){
    var f=faqMatch(q);
    if(f) return f.a;
    return kbAnswer(q);
  }

  /* ═══════════════ UI HELPERS ═══════════════ */
  function avHtml(sz){return '<img src="'+AV_SRC+'" style="width:'+sz+'px;height:'+sz+'px;border-radius:50%;object-fit:cover;">';}
  function addMsg(html,who){
    var row=document.createElement('div');row.className='hm '+(who==='bot'?'b':'u');
    row.innerHTML=who==='bot'
      ?'<div class="hm-av">'+avHtml(26)+'</div><div class="hm-bub">'+html+'</div>'
      :'<div class="hm-bub">'+html+'</div>';
    log.appendChild(row);log.scrollTop=log.scrollHeight;
  }
  function thinking(cb){
    var row=document.createElement('div');row.className='hm b';
    row.innerHTML='<div class="hm-av">'+avHtml(26)+'</div><div class="hm-bub"><div class="hm-dots"><span class="hm-d"></span><span class="hm-d"></span><span class="hm-d"></span></div></div>';
    log.appendChild(row);log.scrollTop=log.scrollHeight;
    setTimeout(function(){if(row.parentNode)row.parentNode.removeChild(row);cb();},700+Math.floor(Math.random()*350));
  }
  function waFallback(){
    return 'I don\'t have a specific answer for that — but our admin team is happy to help!'
      +'<br><br><a class="wa-btn" href="https://wa.me/'+WA_NUM+'?text=Hi%2C%20I%20have%20a%20question%20about%20Home%20Prep%20School" target="_blank" rel="noopener">'
      +'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>'
      +'Chat with Admin on WhatsApp</a>';
  }

  /* ═══════════════ SEND / TOGGLE ═══════════════ */
  function send(){
    var q=txt.value.trim();if(!q) return;
    txt.value='';addMsg(q,'user');
    thinking(function(){addMsg(getAnswer(q)||waFallback(),'bot');});
  }
  function toggle(){
    open=!open;panel.classList.toggle('on',open);
    if(open&&!said_hi){
      said_hi=true; KB=buildKB();
      setTimeout(function(){
        thinking(function(){
          addMsg('&#128075; Hi! I\'m the <strong>Home Prep School</strong> assistant.<br>Ask me about subjects, tutors, pricing, locations, exams, or how to get started!','bot');
        });
      },300);
    }
    if(open) setTimeout(function(){txt.focus();},380);
  }

  window.hpsChatToggle = toggle;
  btn.addEventListener('click',toggle);
  cls.addEventListener('click',toggle);
  go.addEventListener('click',send);
  txt.addEventListener('keydown',function(e){if(e.key==='Enter') send();});
})();

// ════════════════════════════════════════════════════════
// 3D TILT — AUTH MODAL (.mbox)
// ════════════════════════════════════════════════════════
(function() {
  document.addEventListener('mousemove', function(e) {
    var modal = document.getElementById('auth-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    var box = modal.querySelector('.mbox');
    if (!box) return;
    var rect = box.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var rx = (e.clientY - cy) / rect.height * 3.5;
    var ry = (e.clientX - cx) / rect.width * -3.5;
    box.style.transform = 'perspective(1100px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
  });
  // Reset on mouse leave
  document.addEventListener('mouseleave', function() {
    var modal = document.getElementById('auth-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    var box = modal.querySelector('.mbox');
    if (box) box.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg)';
  });
  // Also tilt admin modal & pwd reset on mousemove
  ['admin-ov','pwd-reset-modal','tutor-modal'].forEach(function(id) {
    document.addEventListener('mousemove', function(e) {
      var modal = document.getElementById(id);
      if (!modal || modal.classList.contains('hidden')) return;
      var box = modal.querySelector('.mbox');
      if (!box) return;
      var rect = box.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var rx = (e.clientY - cy) / rect.height * 2.5;
      var ry = (e.clientX - cx) / rect.width * -2.5;
      box.style.transform = 'perspective(1100px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
    });
  });
})();

// ════════════════════════════════════════════════════════
// REGION SELECT MODAL
// ════════════════════════════════════════════════════════
function openGetStarted() {
  var m = document.getElementById('region-select-modal');
  if (!m) { openAuth('register'); return; }
  m.classList.add('open');
  document.body.style.overflow = 'hidden';
  rsmSpawnParticles();
}
function closeRegionSelect() {
  var m = document.getElementById('region-select-modal');
  if (m) m.classList.remove('open');
  document.body.style.overflow = '';
}
function closeRegionSelectOv(e) {
  if (e.target === e.currentTarget || e.target.classList.contains('rsm-backdrop')) {
    closeRegionSelect();
  }
}
function rsmSpawnParticles() {
  var container = document.getElementById('rsm-particles');
  if (!container) return;
  container.innerHTML = '';
  for (var i = 0; i < 22; i++) {
    var p = document.createElement('div');
    p.className = 'rsm-particle';
    p.style.left = Math.random() * 100 + '%';
    p.style.bottom = (Math.random() * 30) + '%';
    p.style.animationDuration = (4 + Math.random() * 8) + 's';
    p.style.animationDelay = (Math.random() * 6) + 's';
    p.style.width = p.style.height = (1 + Math.random() * 2.5) + 'px';
    p.style.opacity = 0;
    container.appendChild(p);
  }
}
// 3D tilt on region select cards
(function() {
  document.addEventListener('mousemove', function(e) {
    var box = document.getElementById('rsm-box');
    if (!box || !document.getElementById('region-select-modal').classList.contains('open')) return;
    var rect = box.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var rx = (e.clientY - cy) / rect.height * 4;
    var ry = (e.clientX - cx) / rect.width * -4;
    box.style.transform = 'perspective(1000px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
  });
})();

// ════════════════════════════════════════════════════════
// FLOATING LABEL HELPERS — complete implementation
// ════════════════════════════════════════════════════════

// Selects: label is permanently floated via fl-label-up class.
// This function is a no-op but kept so onchange="" doesn't throw.
function flMarkSelectFilled(el) { /* label pinned by fl-label-up class */ }

// Real-time email validation with visual feedback
function flValidateEmail(el) {
  if (!el) return;
  var val = el.value;
  if (!val) { el.classList.remove('fl-invalid','fl-valid'); return; }
  var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
  el.classList.toggle('fl-valid', ok);
  el.classList.toggle('fl-invalid', !ok);
}

// Toggle password visibility with icon swap
function flTogglePwd(inputId, btn) {
  var inp = document.getElementById(inputId);
  if (!inp) return;
  var nowText = inp.type !== 'text';
  inp.type = nowText ? 'text' : 'password';
  if (btn) {
    btn.setAttribute('aria-label', nowText ? 'Hide password' : 'Show password');
    var svg = btn.querySelector('svg');
    if (svg) {
      svg.innerHTML = nowText
        ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
        : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
    }
  }
}

// Password strength meter — shows/hides bar, colours each segment
function flCheckPwdStrength(val) {
  var wrap = document.getElementById('reg-pwd-strength');
  var lbl  = document.getElementById('pwd-str-label');
  if (!wrap) return;
  if (!val || val.length === 0) {
    wrap.classList.remove('show');
    ['pb1','pb2','pb3','pb4'].forEach(function(id){
      var b = document.getElementById(id); if(b) b.style.background = '';
    });
    if (lbl) { lbl.textContent = ''; lbl.style.color = ''; }
    return;
  }
  wrap.classList.add('show');
  var score = 0;
  if (val.length >= 8)          score++;
  if (/[A-Z]/.test(val))        score++;
  if (/[0-9]/.test(val))        score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;
  var colors = {1:'#ef4444', 2:'#f97316', 3:'#eab308', 4:'#22c55e'};
  var names  = {1:'Weak', 2:'Fair', 3:'Good', 4:'Strong'};
  var c = colors[score] || '#ef4444';
  ['pb1','pb2','pb3','pb4'].forEach(function(id, i) {
    var b = document.getElementById(id);
    if (b) b.style.background = i < score ? c : 'rgba(255,255,255,.1)';
  });
  if (lbl) { lbl.textContent = names[score] || ''; lbl.style.color = c; }
}

// Confirm password — live match check
function flCheckConfirm(el) {
  if (!el) return;
  var pw = document.getElementById('reg-password');
  if (!pw || !el.value) { if(el) el.classList.remove('fl-invalid','fl-valid'); return; }
  var match = el.value === pw.value;
  el.classList.toggle('fl-valid', match);
  el.classList.toggle('fl-invalid', !match);
}

// ════════════════════════════════════════════════════════
// GLOBE DROPDOWN
// ════════════════════════════════════════════════════════
function toggleGlobeDrop(e) {
  if (e) e.stopPropagation();
  var drop = document.getElementById('globe-drop');
  if (!drop) return;
  drop.classList.toggle('open');
}
document.addEventListener('click', function(e) {
  var drop = document.getElementById('globe-drop');
  var btn = document.getElementById('nav-globe-btn');
  if (drop && btn && !btn.contains(e.target) && !drop.contains(e.target)) {
    drop.classList.remove('open');
  }
});

