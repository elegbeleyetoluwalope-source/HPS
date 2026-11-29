// ================================================================
// showPortal &mdash; single authoritative version
// ================================================================
function showPortal(role) {
  // 1. Hide the login screen
  var wrap = document.getElementById('adm-wrap');
  if (wrap) wrap.classList.add('gone');

  // 2. Hide all portals
  document.querySelectorAll('.portal').forEach(function(p) { p.classList.remove('active'); });

  // 3. Show the correct portal
  var portalEl = document.getElementById(role + '-portal');
  if (!portalEl) {
    console.error('showPortal: no portal element for role "' + role + '"');
    return;
  }
  portalEl.classList.add('active');

  // 4. Populate user info (all with null-checks so nothing crashes)
  if (!currentUser) return;
  var name = currentUser.full_name || currentUser.email || 'User';
  var init = name.split(' ').map(function(w){ return w[0] || ''; }).join('').substring(0,2).toUpperCase();
  var h = new Date().getHours();
  var greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';

  function setText(id, val) { var el = document.getElementById(id); if (el) el.textContent = val; }

  if (role === 'parent') {
    setText('par-nm', name);
    setText('par-hn', name);
    setText('par-av', init);
    setText('par-greet', greet + ', ' + name.split(' ')[0]);
    loadParentDashboard().catch(function(e){ console.warn('Parent dashboard load error:', e.message); });
  } else if (role === 'tutor') {
    setText('tut-nm', name);
    setText('tut-hn', name);
    setText('tut-av', init);
    setText('tut-greet', greet + ', ' + name.split(' ')[0]);
    loadTutorDashboard().catch(function(e){ console.warn('Tutor dashboard load error:', e.message); });
  } else if (role === 'admin') {
    var _adminLoadDelay = window.innerWidth <= 900 ? 80 : 0;
    setTimeout(function() {
      loadAdminDashboard().catch(function(e){ console.warn('Admin dashboard load error:', e.message); });
    }, _adminLoadDelay);
  }

  // 5. Load notifications
  setTimeout(function(){ try { loadNotifications(role); } catch(e){} }, 400);
}
