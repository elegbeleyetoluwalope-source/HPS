// ================================================================
// PAGE_TITLES &mdash; add new pages
// ================================================================
PAGE_TITLES['admins']     = 'Admin Accounts';
PAGE_TITLES['zoom']       = 'Zoom Links';
PAGE_TITLES['pricing']    = 'Subject Pricing';
PAGE_TITLES['financials'] = 'Parent Financial Statements';

// ================================================================
// Hook showPP admin to load new pages
// ================================================================
var _origShowPP = showPP;
showPP = function(portal, page, el) {
  _origShowPP(portal, page, el);
  if (portal === 'admin') {
    if (page === 'admins')     loadAdminAdmins();
    if (page === 'zoom')       loadAdminZoom();
    if (page === 'pricing')    loadAdminPricing();
    if (page === 'financials') loadParentFinancials();
  if (page === 'analytics')  loadAnalytics();
  }
  if (portal === 'parent' && page === 'schedule') {
    getParentId().then(function(pid) {
      return getActiveEngagement(pid);
    }).then(function(eng) {
      if (eng) loadParentZoom(eng.id);
    }).catch(function(){});
  }
};
