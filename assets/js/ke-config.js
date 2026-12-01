// ──────────────────────────────────────────
// CONFIG
// ──────────────────────────────────────────
var SUPA_URL = 'https://jbajsqbzrlvsptmriusg.supabase.co';
// ── Magic link auto-login handler ──
(function() {
  var params = new URLSearchParams(window.location.search);
  var magic = params.get('magic');
  if (!magic) return;
  window.history.replaceState({}, '', window.location.pathname + window.location.hash);
  var _hpsAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpiYWpzcWJ6cmx2c3B0bXJpdXNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwMzc2MzksImV4cCI6MjExMTYxMzYzOX0.iTNnzFd3foyI-SggyOQa6vj6nb5WCKFUfXQmqtCATaE';
  fetch('https://jbajsqbzrlvsptmriusg.supabase.co/functions/v1/magic-link-verify?token=' + encodeURIComponent(magic), {
    headers: { 'apikey': _hpsAnonKey, 'Authorization': 'Bearer ' + _hpsAnonKey }
  })
    .then(function(r) { return r.json(); })
    .then(function(data) {
      if (data && data.userId) {
        var user = { id: data.userId, email: data.email, role: data.role, full_name: data.fullName };
        var session = { token: data.session_token, userId: data.userId, role: data.role };
        localStorage.setItem('hps_ke_session', JSON.stringify(session));
        localStorage.setItem('hps_ke_user', JSON.stringify(user));
        currentUser = user;
        currentSession = session;
        function tryShow() {
          if (typeof showDashboard === 'function') { showDashboard(data.role); }
          else { setTimeout(tryShow, 100); }
        }
        tryShow();
      } else {
        alert(data.error || 'This link is invalid or has expired. Please log in normally.');
      }
    })
    .catch(function(e) { console.warn('Magic link verify failed:', e.message); });
})();

var SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpiYWpzcWJ6cmx2c3B0bXJpdXNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwMzc2MzksImV4cCI6MjExMTYxMzYzOX0.iTNnzFd3foyI-SggyOQa6vj6nb5WCKFUfXQmqtCATaE';

var KE = {
  code:      'ke',
  name:      'Kenya',
  currency:  'KES',
  symbol:    'KSh',
  rateToNGN: 10.5,
  curriculum:'CBC',
  examBoards:['KCPE','KCSE'],
  prefix:    '+254',
  whatsapp:  '2348060446001',
  flag:      '🇰🇪'
};

var SECONDARY_PRICES = [
  {name:'Mathematics', price:5000}, {name:'English', price:4500},
  {name:'Kiswahili', price:4000},   {name:'Physics', price:5500},
  {name:'Chemistry', price:5500},   {name:'Biology', price:5000},
  {name:'History & Govt', price:4000}, {name:'Geography', price:4000},
  {name:'Business Studies', price:4500}, {name:'Computer Studies', price:4500}
];
var PRIMARY_PRICES = [
  {name:'Mathematics', price:4000}, {name:'English', price:3500},
  {name:'Kiswahili', price:3000},   {name:'Science', price:4000},
  {name:'Social Studies', price:3000}, {name:'Creative Arts', price:3000}
];

var KE_REVIEWS = [
  {text:'"Our son was preparing for the KCSE and was really struggling with Chemistry. HPS matched us with a brilliant tutor in Nairobi within a day. He sat the exam with confidence."',name:'Mrs. Wanjiku Mwangi',role:'Parent · Nairobi, Kenya 🇰🇪'},
  {text:'"My daughter was struggling with the CBC curriculum in Mombasa. HPS matched us with a tutor who understood the new assessment model well. Her grades recovered within a term."',name:'Mrs. Joyce Kamau',role:'Parent · Mombasa, Kenya 🇰🇪'},
  {text:'"The tutor knew the new CBC strands properly   not just the old syllabus. My son finally understands integrated learning. Absolutely worth every shilling."',name:'Mr. David Ochieng',role:'Parent · Kisumu, Kenya 🇰🇪'},
  {text:'"I needed CBC Grade 7 support for my son who joined JSS. HPS found a qualified tutor in Nakuru within 24 hours. The progress has been remarkable."',name:'Mrs. Faith Njoroge',role:'Parent · Nakuru, Kenya 🇰🇪'},
  {text:'"My twins needed KCPE preparation in Science and Maths. HPS delivered a tutor who handled both subjects and knew the exam format inside out."',name:'Mr. Peter Mutua',role:'Parent · Machakos, Kenya 🇰🇪'},
  {text:'"We are in Eldoret and finding a good CBC tutor locally was near impossible. HPS found us an excellent online tutor via Zoom. Best decision we made."',name:'Mrs. Grace Chebet',role:'Parent · Eldoret, Kenya 🇰🇪'}
];
