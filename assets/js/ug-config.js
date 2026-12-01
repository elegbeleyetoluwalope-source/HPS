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
        localStorage.setItem('hps_ug_session', JSON.stringify(session));
        localStorage.setItem('hps_ug_user', JSON.stringify(user));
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

var UG = {
  code:      'ug',
  name:      'Uganda',
  currency:  'UGX',
  symbol:    'USh',
  rateToNGN: 3.8,
  curriculum:'UNEB',
  examBoards:['PLE','UCE','UACE'],
  prefix:    '+256',
  whatsapp:  '2348060446001',
  flag:      '🇺🇬'
};

var SECONDARY_PRICES = [
  {name:'Mathematics',      price:120000}, {name:'English Language',  price:110000},
  {name:'Physics',          price:130000}, {name:'Chemistry',         price:130000},
  {name:'Biology',          price:120000}, {name:'Economics',         price:110000},
  {name:'History',          price:100000}, {name:'Geography',         price:100000},
  {name:'CRE / IRE',        price:95000},  {name:'Computer Studies',  price:115000},
  {name:'Agriculture',      price:100000}, {name:'Commerce',          price:105000}
];
var PRIMARY_PRICES = [
  {name:'Mathematics',      price:90000},  {name:'English Language',  price:85000},
  {name:'Science',          price:90000},  {name:'Social Studies',    price:80000},
  {name:'CRE',              price:75000},  {name:'Literacy',          price:80000}
];

var UG_REVIEWS = [
  {text:'"My daughter was preparing for UCE and her Chemistry marks were very low. HPS matched us with an excellent tutor in Kampala within 24 hours. She sat her papers with full confidence."',name:'Mrs. Amina Nakato',role:'Parent · Kampala, Uganda 🇺🇬'},
  {text:'"We needed a tutor for our son in S6 doing PCM combination. HPS found us someone who understood the UACE marking scheme perfectly. His predicted grades improved dramatically."',name:'Mr. Robert Kiggundu',role:'Parent · Entebbe, Uganda 🇺🇬'},
  {text:'"Our P7 child was behind in Mathematics and Science before PLE. HPS matched us with a tutor in Jinja who knew exactly what the examiners look for. She passed with distinction."',name:'Mrs. Joyce Namukasa',role:'Parent · Jinja, Uganda 🇺🇬'},
  {text:'"Finding a reliable tutor in Mbarara was always a struggle. HPS resolved that completely. The tutor is punctual, knowledgeable, and provides proper weekly reports."',name:'Mr. Fred Tumwebaze',role:'Parent · Mbarara, Uganda 🇺🇬'},
  {text:'"I am in Gulu and getting a qualified A-Level tutor locally was nearly impossible. HPS arranged an online Zoom tutor for my daughter. The results have been outstanding."',name:'Mrs. Grace Achen',role:'Parent · Gulu, Uganda 🇺🇬'},
  {text:'"HPS replaced our first tutor immediately without any argument when we were not satisfied. The second tutor was a perfect match. Highly recommend to every Ugandan parent."',name:'Mr. Patrick Ssali',role:'Parent · Mukono, Uganda 🇺🇬'}
];
