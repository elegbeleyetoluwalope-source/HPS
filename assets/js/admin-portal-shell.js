// (dead overlay code removed &mdash; login handled by admLogin() below)

// ================================================================
// PORTAL SHELL
// ================================================================
var PAGE_TITLES = {
  dashboard:'Dashboard', request:'Request a Tutor', tutor:'My Tutor', schedule:'Schedule', 'session-log':'Log a Session',
  payments:'Payments', ratings:'Ratings', report:'Report Tutor',
  profile:'My Profile', clients:'My Clients', availability:'Availability', earnings:'Earnings',
  requests:'Tutor Requests', matching:'Smart Matching', tutors:'Tutors', parents:'Parents',
  applications:'Applications', payouts:'Tutor Payouts', reports:'Tutor Reports',
  analytics:'Analytics & Business Intelligence',
  cleanup:'Data Cleanup'
};

// showPortal is defined below (single authoritative version)

function showPP(portal, page, el) {
  // Switch active page
  document.querySelectorAll('#' + portal + '-portal .ppage').forEach(function(p) { p.classList.remove('active'); });
  var pg = document.getElementById(portal + '-page-' + page);
  if (pg) pg.classList.add('active');
  // Switch active nav item
  document.querySelectorAll('#' + portal + '-portal .sitem').forEach(function(i) { i.classList.remove('active'); });
  if (el) el.classList.add('active');
  // Update header title
  var titleEl = document.getElementById(portal === 'admin' ? 'adm-ptit' : portal === 'tutor' ? 'tut-ptit' : 'par-ptit');
  if (titleEl) titleEl.textContent = PAGE_TITLES[page] || page;
  // Load data for the opened page
  if (portal === 'parent') {
    if (page === 'dashboard') loadParentDashboard().catch(function(){});
    if (page === 'tutor')     loadMyTutor();
    if (page === 'schedule')  loadSchedule();
    if (page === 'payments')  loadPaymentHistory();
    if (page === 'ratings')   loadRatings();
  }
  if (portal === 'tutor') {
    if (page === 'dashboard')    loadTutorDashboard().catch(function(){});
    if (page === 'clients')      loadTutorClients();
    if (page === 'availability') loadAvailability();
    if (page === 'earnings')     { loadEarnings(); loadTutorDashboard().catch(function(){}); }
    if (page === 'session-log')  loadSessionEngDropdown();
  }
  if (portal === 'admin') {
    if (page === 'dashboard')    loadAdminDashboard().catch(function(){});
    if (page === 'requests')     loadAdminRequests();
    if (page === 'matching')     runMatching();
    if (page === 'tutors')       loadAdminTutors('');
    if (page === 'parents')      loadAdminParents();
    if (page === 'applications') loadAdminApplications();
    if (page === 'payments')     loadAdminPayments();
    if (page === 'payouts')      loadAdminPayouts();
    if (page === 'financials')   loadParentFinancials();
    if (page === 'reports')      loadAdminReports();
    if (page === 'analytics')    loadAnalytics();
    if (page === 'cleanup')      loadCleanup();
  }
}

function logout() {
  currentUser = null; currentSession = null;
  localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
  window.location.href = '/';
}

// ================================================================
// HELPERS
// ================================================================
function stars(n) { return '&#9733;'.repeat(n||0) + '&#9734;'.repeat(5-(n||0)); }
function money(v) { return '₦' + (parseFloat(v)||0).toLocaleString(); }
function dt(s) { return s ? s.substring(0,10) : '&mdash;'; }
function badge(status) {
  var map = { active:'bdg-g', approved:'bdg-g', confirmed:'bdg-g', processed:'bdg-g', resolved:'bdg-g', completed:'bdg-g',
               pending:'bdg-y', open:'bdg-r', rejected:'bdg-r', cancelled:'bdg-r', disputed:'bdg-r',
               matched:'bdg-b', scheduled:'bdg-b' };
  return '<span class="bdg ' + (map[status]||'bdg-y') + '">' + (status||'&mdash;') + '</span>';
}
function emptyRow(cols, msg) {
  return '<tr><td colspan="' + cols + '" style="text-align:center;padding:24px;color:var(--g400);">' + msg + '</td></tr>';
}

// ================================================================
// SERVICE-TIER HELPERS (Basic vs Premium)
// Premium = full HPS_PRICING value; Basic = Premium &times; 0.7 &rarr; rounded to nearest &#8358;500
// ================================================================
var BASIC_DISCOUNT_PCT = 0.30;
var HPS_TIER_PRICE = {
  'mathematics':35000,'further mathematics':45000,'english language':30000,'physics':40000,'chemistry':40000,
  'biology':35000,'economics':35000,'accounting':40000,'basic science':25000,'verbal reasoning':25000,
  'quantitative reasoning':25000,'phonics & early reading':25000,'waec / neco prep':45000,'jamb / utme':45000,
  'common entrance':35000,'kcse prep':45000,'ielts':50000,'toefl':50000,'sat / act':55000,
  'a-level / igcse':55000,'ib (international baccalaureate)':60000,'python coding':45000,'javascript':45000,
  'web development':50000,'french':40000,'spanish':40000,'german':40000,'arabic':40000,
  'chinese (mandarin)':45000,'yoruba':25000,'igbo':25000,'hausa':25000,'dyslexia reading programme':45000,
  'adhd coaching':45000,'robotics':50000,'graphic design':45000,'digital marketing':45000
};
function _adminRoundFee(n) { return Math.round(n / 500) * 500; }
function adminGetSubjectPrice(name, tier) {
  if (!name) return null;
  var base = HPS_TIER_PRICE[String(name).trim().toLowerCase()];
  if (base == null) return null;
  return tier === 'basic' ? _adminRoundFee(base * (1 - BASIC_DISCOUNT_PCT)) : base;
}
function adminEstFee(subjects, tier) {
  if (!subjects || !subjects.length) return null;
  var prices = subjects.map(function(s){ return adminGetSubjectPrice(s, tier||'basic'); }).filter(function(x){ return x != null; });
  if (!prices.length) return null;
  var total = prices.reduce(function(a,b){ return a+b; }, 0);
  if (prices.length >= 2) total = Math.round(total * 0.90);  // multi-subject -10%
  return _adminRoundFee(total);
}

// Derive plan tier from a request row's special_notes / learner_details
function deriveEngagementTier(req) {
  if (!req) return { tier:'basic', label:'Basic', sla:48 };
  var notes = (req.special_notes || '').toUpperCase();
  var tier = 'basic';
  if      (notes.indexOf('[PLAN: PREMIUM') !== -1) tier = 'premium';
  else if (notes.indexOf('[PLAN: MIXED')   !== -1) tier = 'mixed';
  else if (notes.indexOf('[PLAN: BASIC')   !== -1) tier = 'basic';
  else {
    try {
      var ld = typeof req.learner_details === 'string' ? JSON.parse(req.learner_details) : req.learner_details;
      if (Array.isArray(ld) && ld.length) {
        var hasP = ld.some(function(x){ return x && x.tier === 'premium'; });
        var hasB = ld.some(function(x){ return x && x.tier === 'basic'; });
        tier = (hasP && hasB) ? 'mixed' : (hasP ? 'premium' : 'basic');
      }
    } catch(e) {}
  }
  return { tier:tier, label: tier==='premium'?'Premium &#11088;':(tier==='mixed'?'Mixed':'Basic'), sla: tier==='basic'?48:24 };
}

function tierBadgeHTML(tier, size) {
  size = size || 'md';
  var fs = size === 'sm' ? '9px' : '10px';
  var py = size === 'sm' ? '2px' : '3px';
  var px = size === 'sm' ? '7px' : '9px';
  if (tier === 'premium') {
    return '<span style="display:inline-block;background:#100e08;color:#FFD700;font-size:'+fs+';font-weight:800;padding:'+py+' '+px+';border-radius:10px;letter-spacing:.4px;vertical-align:middle;">PREMIUM &#11088;</span>';
  }
  if (tier === 'mixed') {
    return '<span style="display:inline-block;background:linear-gradient(90deg,var(--g100) 0%,#100e08 100%);color:var(--white);font-size:'+fs+';font-weight:800;padding:'+py+' '+px+';border-radius:10px;letter-spacing:.4px;vertical-align:middle;">MIXED</span>';
  }
  return '<span style="display:inline-block;background:var(--g100);color:var(--g800);font-size:'+fs+';font-weight:800;padding:'+py+' '+px+';border-radius:10px;letter-spacing:.4px;vertical-align:middle;">BASIC</span>';
}

// Safely parse learner_details JSON (string or object)
function parseLearnerDetails(ld) {
  try {
    if (!ld) return [];
    if (typeof ld === 'string') return JSON.parse(ld) || [];
    if (Array.isArray(ld))      return ld;
    return [];
  } catch(e) { return []; }
}
