
// ================================================================
// HPS — HOME PREP SCHOOL
// Supabase Project: kzojxmhveaxpvpwvwxcq (home prep school)

// ── Magic link auto-login handler ──
(function() {
  var params = new URLSearchParams(window.location.search);
  var magic = params.get('magic');
  if (!magic) return;
  // Remove token from URL immediately
  window.history.replaceState({}, '', window.location.pathname + window.location.hash);
  var _hpsAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt6b2p4bWh2ZWF4cHZwd3Z3eGNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUyNDAxNjIsImV4cCI6MjA5MDgxNjE2Mn0.5F7IyIccF4MFQcFfldi3C5MwiwE6fIEXqH_H4_G5qBM';
  fetch('https://kzojxmhveaxpvpwvwxcq.supabase.co/functions/v1/magic-link-verify?token=' + encodeURIComponent(magic), {
    headers: { 'apikey': _hpsAnonKey, 'Authorization': 'Bearer ' + _hpsAnonKey }
  })
    .then(function(r) { return r.json(); })
    .then(function(data) {
      if (data && data.userId) {
        var user = { id: data.userId, email: data.email, role: data.role, full_name: data.fullName };
        var session = { token: SUPA_KEY, userId: data.userId, role: data.role };
        localStorage.setItem('hps_session', JSON.stringify(session));
        localStorage.setItem('hps_user', JSON.stringify(user));
        currentUser = user;
        currentSession = session;
        // Wait for DOM then show portal
        function tryShow() {
          if (typeof showPortal === 'function') { showPortal(data.role); }
          else { setTimeout(tryShow, 100); }
        }
        tryShow();
      } else {
        alert(data.error || 'This link is invalid or has expired. Please log in normally.');
      }
    })
    .catch(function(e) { console.warn('Magic link verify failed:', e.message); });
})();
// URL: https://kzojxmhveaxpvpwvwxcq.supabase.co
// ================================================================
var SUPA_URL = 'https://kzojxmhveaxpvpwvwxcq.supabase.co';
var SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt6b2p4bWh2ZWF4cHZwd3Z3eGNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUyNDAxNjIsImV4cCI6MjA5MDgxNjE2Mn0.5F7IyIccF4MFQcFfldi3C5MwiwE6fIEXqH_H4_G5qBM';

// ---- Photo URL helpers ----
// Robust helper: handles full public URLs, relative paths, filename-only values, and uppercase extensions.
// Falls back to a coloured initial-avatar on error.
function _buildPhotoImg(url, bucket, size, styles, name) {
  var s = size || 40;
  var extra = styles || '';
  var fallbackLetter = (name||'?')[0].toUpperCase();
  var colours = ['#FEF3C7,#92400E','#D1FAE5,#065F46','#DBEAFE,#1E40AF','#FCE7F3,#9D174D','#EDE9FE,#5B21B6','#FFF5C0,#B89500'];
  var ci = (name||'').charCodeAt(0) % colours.length;
  var cParts = colours[ci].split(',');
  var fallbackDiv = '<div style="width:'+s+'px;height:'+s+'px;border-radius:50%;background:'+cParts[0]+';display:none;align-items:center;justify-content:center;font-size:'+(s/2.5)+'px;font-weight:800;color:'+cParts[1]+';flex-shrink:0;'+extra+'">'+fallbackLetter+'</div>';
  if (!url) return fallbackDiv.replace('display:none','display:flex');
  var b = bucket || 'tutor-photos';
  if (!bucket) {
    if (url.indexOf('/parent-photos/') > -1) b = 'parent-photos';
    else if (url.indexOf('/tutor-photos/') > -1) b = 'tutor-photos';
  }
  // Normalise URL: strip query string, preserve exact filename (case-sensitive in Supabase)
  // NOTE: no cache-busting query string here on purpose. Every uploaded filename already
  // includes a unique timestamp + random string, so a changed photo always gets a brand-new
  // URL automatically. Appending "?t=" + Date.now() here used to force browsers to re-download
  // every photo on every single render, which is what was driving up egress bandwidth.
  var cleanUrl = url.split('?')[0];
  var publicUrl;
  if (cleanUrl.indexOf('/storage/v1/object/public/') > -1) {
    publicUrl = cleanUrl;
  } else if (cleanUrl.indexOf('supabase.co') > -1) {
    var parts = cleanUrl.split('/');
    var fn = parts[parts.length - 1];
    publicUrl = SUPA_URL + '/storage/v1/object/public/' + b + '/' + fn;
  } else {
    var cleanPath = cleanUrl.replace(/^\//, '');
    if (cleanPath.indexOf(b + '/') > -1) cleanPath = cleanPath.split(b + '/').pop();
    publicUrl = SUPA_URL + '/storage/v1/object/public/' + b + '/' + cleanPath;
  }
  var onerr = "this.style.display='none';this.onerror=null;if(this.nextSibling)this.nextSibling.style.display='flex';";
  return '<img src="'+publicUrl+'" style="width:'+s+'px;height:'+s+'px;border-radius:50%;object-fit:cover;flex-shrink:0;'+extra+'" onerror="'+onerr+'" loading="lazy"/>'+fallbackDiv;
}
function photoImg(url, size, styles, name) { return _buildPhotoImg(url, 'tutor-photos', size, styles, name); }
function parentPhotoImg(url, size, styles, name) { return _buildPhotoImg(url, 'parent-photos', size, styles, name); }
function initAvatar(name, size, styles) {
  var s = size || 40; var letter = (name||'?')[0].toUpperCase();
  var colours = ['#FEF3C7,#92400E','#D1FAE5,#065F46','#DBEAFE,#1E40AF','#FCE7F3,#9D174D','#EDE9FE,#5B21B6','#FFF5C0,#B89500'];
  var ci = (name||'').charCodeAt(0) % colours.length; var cParts = colours[ci].split(',');
  return '<div style="width:'+s+'px;height:'+s+'px;border-radius:50%;background:'+cParts[0]+';display:flex;align-items:center;justify-content:center;font-size:'+(s/2.5)+'px;font-weight:800;color:'+cParts[1]+';flex-shrink:0;'+(styles||'')+'">'+letter+'</div>';
}

// ---- SHA-256 helper ----
async function sha256(msg) {
  var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
}

// ---- Core REST helper ----
async function db(path, method, body, qs) {
  var url = SUPA_URL + '/rest/v1/' + path + (qs ? '?' + qs : '');
  var token = (currentSession && currentSession.token) ? currentSession.token : SUPA_KEY;
  var headers = {
    'apikey': SUPA_KEY,
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  };
  if (method === 'POST' || method === 'PATCH') {
    headers['Prefer'] = 'return=representation';
  }
  var opts = { method: method || 'GET', headers: headers };
  if (body) opts.body = JSON.stringify(body);

  // BUGFIX: fetch() throws a bare "TypeError: Failed to fetch" for any
  // network-level failure (offline, DNS hiccup, CORS block, dropped
  // connection, ad/privacy blocker, flaky mobile data, etc). That raw
  // message was leaking straight to users via showAl(...err.message...),
  // which is the "Failed to fetch" a lot of tutors were reporting.
  // We retry once (brief network blips are common on mobile), then — if it
  // still fails — throw a message that actually tells the person what to do.
  var res;
  try {
    res = await fetch(url, opts);
  } catch (networkErr) {
    try {
      await new Promise(function(r){ setTimeout(r, 800); });
      res = await fetch(url, opts);
    } catch (retryErr) {
      throw new Error('Could not reach the server. Please check your internet connection and try again. If this keeps happening, try switching networks or disabling any VPN/ad-blocker.');
    }
  }

  var txt = await res.text();
  if (!res.ok) {
    // BUGFIX: PostgREST/Postgres error responses are a JSON object like
    // {"code":"P0001","details":null,"hint":null,"message":"..."}. We used to
    // throw that raw JSON text as the error message, so users saw the whole
    // blob (code/details/message and all) dumped into the alert box instead
    // of a clean sentence. Parse it and surface just the human-readable part.
    var cleanMsg = txt || ('HTTP ' + res.status);
    if (txt) {
      try {
        var errBody = JSON.parse(txt);
        cleanMsg = errBody.message || errBody.error_description || errBody.error || errBody.msg || cleanMsg;
      } catch (parseErr) {
        // Not JSON (e.g. plain-text/HTML error page) — fall back to raw text.
      }
    }
    throw new Error(cleanMsg);
  }
  return txt ? JSON.parse(txt) : null;
}

// ---- Session state ----
var currentUser = null;
var currentSession = null;

// Always start on landing page — validate stored session async after DOM ready
function hpsHideLoader() {
  var l = document.getElementById('hps-loader');
  if (!l) return;
  l.classList.add('hps-loader-out');
  setTimeout(function(){ if(l.parentNode) l.parentNode.removeChild(l); }, 700);
}
document.addEventListener('DOMContentLoaded', function() {
  var landing = document.getElementById('landing');
  var rawS = localStorage.getItem('hps_session');
  var rawU = localStorage.getItem('hps_user');
  if (!rawS || !rawU) {
    // No stored session — show landing
    if (landing) landing.classList.add('active');
    hpsHideLoader();
    return;
  }
  var storedSession, storedUser;
  try { storedSession = JSON.parse(rawS); storedUser = JSON.parse(rawU); } catch(e) {
    localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
    if (landing) landing.classList.add('active');
    hpsHideLoader();
    return;
  }
  if (!storedUser || !storedUser.id || !storedSession) {
    if (landing) landing.classList.add('active');
    hpsHideLoader();
    return;
  }

  // Has session — hide landing immediately via both class and inline style
  document.body.classList.add('in-portal');
  if (landing) { landing.style.display = 'none'; }

  // Validate against Supabase before entering portal
  var url = SUPA_URL + '/rest/v1/hps_users?id=eq.' + storedUser.id + '&is_active=eq.true&select=id,email,role,full_name,phone';
  fetch(url, { headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY } })
    .then(function(r) { return r.ok ? r.json() : Promise.reject(); })
    .then(function(rows) {
      if (rows && rows.length > 0 && rows[0].role !== 'admin') {
        currentUser = rows[0];
        currentSession = storedSession;
        localStorage.setItem('hps_user', JSON.stringify(currentUser));
        if (currentUser.role === 'parent') {
          fetch(SUPA_URL + '/rest/v1/hps_parents?user_id=eq.' + currentUser.id + '&select=country_code&limit=1', { headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY } })
            .then(function(r2){ return r2.ok ? r2.json() : []; })
            .then(function(prows){
              var homeCode = (prows && prows.length && prows[0].country_code) ? prows[0].country_code.toLowerCase() : '';
              if (homeCode === 'ke' || homeCode === 'ug') {
                localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
                generateMagicLink(currentUser.id, currentUser.email, 'parent', currentUser.full_name, homeCode).then(function(redirLink){
                  window.location.href = redirLink;
                });
                return;
              }
              showPortal(currentUser.role);
              hpsHideLoader();
            })
            .catch(function(){ showPortal(currentUser.role); hpsHideLoader(); });
        } else {
          showPortal(currentUser.role);
          hpsHideLoader();
        }
      } else {
        // Session invalid — restore landing
        localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
        document.body.classList.remove('in-portal');
        if (landing) { landing.style.display = ''; landing.classList.add('active'); }
        hpsHideLoader();
      }
    })
    .catch(function() {
      localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
      document.body.classList.remove('in-portal');
      document.body.style.overflow = '';
      if (landing) { landing.style.display = ''; landing.classList.add('active'); }
      hpsHideLoader();
    });
});

// ---- Auth ----
async function loginUser(email, pass) {
  var hash = await sha256(pass);
  var rows = await db('rpc/hps_login', 'POST', { p_email: email, p_password_hash: hash });
  if (!rows || rows.length === 0) throw new Error('Incorrect email or password.');
  var user = rows[0];
  await db('hps_users?id=eq.' + user.id, 'PATCH', { last_login: new Date().toISOString() });
  currentUser = user;
  currentSession = { token: SUPA_KEY, userId: user.id, role: user.role };
  localStorage.setItem('hps_session', JSON.stringify(currentSession));
  localStorage.setItem('hps_user', JSON.stringify(currentUser));
  return user;
}

async function registerParent(d) {
  var existing = await db('hps_users', 'GET', null, 'email=eq.' + encodeURIComponent(d.email) + '&select=id');
  if (existing && existing.length > 0) throw new Error('An account with this email already exists.');
  var hash = await sha256(d.password);
  var users = await db('hps_users', 'POST', {
    email: d.email, role: 'parent',
    full_name: d.fname + ' ' + d.lname,
    phone: d.phone, password_hash: hash, is_active: true
  });
  var user = users[0];
  await db('hps_parents', 'POST', { user_id: user.id, state: d.state, country_code: d.country || 'NG', zip: d.zip || null });
  currentUser = user;
  currentSession = { token: SUPA_KEY, userId: user.id, role: 'parent' };
  localStorage.setItem('hps_session', JSON.stringify(currentSession));
  localStorage.setItem('hps_user', JSON.stringify(currentUser));
  // Welcome email with one-time magic link
  generateMagicLink(user.id, user.email, 'parent', user.full_name).then(function(magicLink) {
    return sendEmail(user.email, 'Welcome to Home Prep School!',
      emailTpl(
        'Welcome, ' + d.fname + '!',
        'Your Home Prep School parent account has been created successfully.<br><br>' +
        'Click the button below to go straight to your portal — <strong>this link works once only</strong>:<br><br>' +
        '&bull; Submit a tutor request<br>' +
        '&bull; Add your children&#39;s details<br>' +
        '&bull; Track sessions and payments<br><br>' +
        'Login email: <strong>' + user.email + '</strong>',
        'Go to My Portal', magicLink
      )
    );
  }).catch(function(){});
  return user;
}

function previewTutorPhoto(input) {
  var file = input.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { alert('Photo must be under 5MB.'); input.value = ''; return; }
  var reader = new FileReader();
  reader.onload = function(e) {
    var img = document.getElementById('t-photo-img');
    var preview = document.getElementById('t-photo-preview');
    var label = document.getElementById('t-photo-label');
    img.src = e.target.result;
    preview.style.display = 'block';
    label.textContent = '✓ ' + file.name;
    document.getElementById('t-photo-drop').style.borderColor = 'var(--ymid)';
  };
  reader.readAsDataURL(file);
}

// Resizes + re-compresses an image file in the browser before it's uploaded,
// so large camera photos never hit Supabase storage at full size in the
// first place. Falls back to the original file untouched if anything about
// the resize fails (e.g. unsupported format) or if the file isn't an image,
// so uploads never break because of this step.
//   maxDim  - longest side, in pixels, the image will be shrunk to (if larger)
//   quality - JPEG quality 0-1
function compressImageFile(file, maxDim, quality) {
  // Shrinks images so they never fill storage. Re-encodes when the picture is
  // large in pixels OR large in bytes (a small-dimension PNG can still be MBs).
  // Non-images (PDFs etc.) and any failure fall back to the original file.
  return new Promise(function (resolve) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      resolve(file);
      return;
    }
    var img = new Image();
    var objectUrl = URL.createObjectURL(file);
    img.onload = function () {
      try {
        var w = img.width, h = img.height;
        var smallDims = (w <= maxDim && h <= maxDim);
        if (smallDims && file.size <= 400 * 1024) {
          URL.revokeObjectURL(objectUrl);
          resolve(file); // already small in pixels and bytes, leave it alone
          return;
        }
        var scale = Math.min(1, maxDim / w, maxDim / h);
        var newW = Math.max(1, Math.round(w * scale));
        var newH = Math.max(1, Math.round(h * scale));
        var canvas = document.createElement('canvas');
        canvas.width = newW;
        canvas.height = newH;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; // PNG transparency would turn black in a JPEG
        ctx.fillRect(0, 0, newW, newH);
        ctx.drawImage(img, 0, 0, newW, newH);
        canvas.toBlob(function (blob) {
          URL.revokeObjectURL(objectUrl);
          if (!blob || (smallDims && blob.size >= file.size)) { resolve(file); return; }
          var newName = file.name.replace(/\.(png|jpg|jpeg|webp|gif)$/i, '') + '.jpg';
          resolve(new File([blob], newName, { type: 'image/jpeg' }));
        }, 'image/jpeg', quality);
      } catch (e) {
        URL.revokeObjectURL(objectUrl);
        resolve(file); // any failure -> fall back to original file, never block the upload
      }
    };
    img.onerror = function () {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

async function uploadTutorPhoto(file) {
  // Shrink to a sane display size before uploading (see compressImageFile above)
  file = await compressImageFile(file, 500, 0.75);
  // Upload to Supabase Storage bucket 'tutor-photos'
  var ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  var filename = 'tutor-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + ext;
  var url = SUPA_URL + '/storage/v1/object/tutor-photos/' + filename;
  var res = await fetch(url, {
    method: 'POST',
    headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY, 'Content-Type': file.type || 'image/jpeg', 'x-upsert': 'true', 'Cache-Control': 'public, max-age=31536000, immutable' },
    body: file
  });
  if (!res.ok) throw new Error('Photo upload failed: ' + res.status);
  return SUPA_URL + '/storage/v1/object/public/tutor-photos/' + filename;
}

async function submitTutorApplication(d) {
  var existing = await db('hps_tutors', 'GET', null, 'email=eq.' + encodeURIComponent(d.email) + '&select=id');
  if (existing && existing.length > 0) throw new Error('An application with this email already exists.');
  await db('hps_tutors', 'POST', {
    full_name: d.fname + ' ' + d.lname, email: d.email, phone: d.phone,
    gender: d.gender ? d.gender.toLowerCase() : null,
    country_code: d.country || 'NG', state: d.state, lga: d.lga, zip: d.zip || null, degree: d.degree,
    subjects: d.subjects ? d.subjects.split(',').map(s=>s.trim()).filter(Boolean) : [],
    class_levels: d.levels ? d.levels.split(',').map(s=>s.trim()).filter(Boolean) : [],
    application_notes: d.notes || null, linkedin_url: d.linkedin || null,
    institution: d.institution || null,
    profile_photo_url: d.profile_photo_url || null,
    id_document_url: d.id_document_url || null,
    id_document_type: d.id_document_type || null,
    id_document_number: d.id_document_number || null,
    status: 'pending'
  });
  // Confirmation email to tutor applicant
  sendEmail(d.email, 'Application Received \u2014 Home Prep School',
    emailTpl('Thank you, ' + d.fname + '!',
      'We have received your tutor application for <strong>Home Prep School</strong>.<br><br>' +
      'Our team will review your application and get back to you within <strong>48 hours</strong>.<br><br>' +
      '<strong>What happens next:</strong><br>' +
      '&bull; Our team reviews your qualifications and experience<br>' +
      '&bull; You\'ll receive an approval or follow-up email<br>' +
      '&bull; Once approved, you\'ll get login details to your tutor portal<br><br>' +
      'Questions? Email us at info@homeprepschool.com.',
      'Visit Our Website', 'https://homeprepschool.com'
    )
  ).catch(function(){});
}

// ================================================================
// PREMIUM UI — scroll, cursor, counters
// ================================================================
var _lastScrollY = 0;
window.addEventListener('scroll', function() {
  var s = document.documentElement;
  var p = (s.scrollTop / (s.scrollHeight - s.clientHeight)) * 100;
  var bar = document.getElementById('spbar');
  if (bar) bar.style.width = p + '%';
  var nav = document.getElementById('mainnav');
  if (nav) {
    nav.classList.toggle('scrolled', s.scrollTop > 40);
    // Nav scrolls with page (not fixed)
    if (s.scrollTop > 80) {
      if (false) {
        nav.style.transform = '';
      } else {
        nav.style.transform = '';
      }
    } else {
      nav.style.transform = 'translateY(0)';
    }
    _lastScrollY = s.scrollTop;
  }
});
document.addEventListener('mousemove', function(e) {
  var g = document.getElementById('cglow');
  if (g) { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; }
});
var counted = false;
function runCounters() {
  document.querySelectorAll('[data-count]').forEach(function(el) {
    var target = parseInt(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    var steps = 60, step = 0;
    var t = setInterval(function() {
      step++;
      var val = Math.round((step / steps) * target);
      if (step >= steps) { val = target; clearInterval(t); }
      el.textContent = (val >= 1000 ? (val / 1000).toFixed(0) + 'K' : val) + suffix;
    }, 1600 / 60);
  });
}
var cObs = new IntersectionObserver(function(entries) {
  entries.forEach(function(e) { if (e.isIntersecting && !counted) { counted = true; runCounters(); } });
}, { threshold: 0.4 });
var fc = document.querySelector('[data-count]');
if (fc) cObs.observe(fc.closest('.stbar') || fc);

// ---- FAQ accordion (one open at a time + search) ----
function toggleFaq(btn) {
  var ans = btn.nextElementSibling;
  var tog = btn.querySelector('.faqtog');
  var isOpen = ans.classList.contains('open');
  document.querySelectorAll('.faqlist .faqa').forEach(function(a){a.classList.remove('open');});
  document.querySelectorAll('.faqlist .faqtog').forEach(function(t){t.classList.remove('open');});
  if (!isOpen) { ans.classList.add('open'); tog.classList.add('open'); }
}
function faqSearch(val) {
  var q = val.toLowerCase().trim();
  var matched = 0;
  document.querySelectorAll('.faqitem').forEach(function(item) {
    var qTxt = (item.querySelector('.faqq span')||{textContent:''}).textContent;
    var aTxt = (item.querySelector('.faqa')||{textContent:''}).textContent;
    var show = !q || qTxt.toLowerCase().includes(q) || aTxt.toLowerCase().includes(q);
    item.style.display = show ? '' : 'none';
    if (show) matched++;
  });
  var nf = document.getElementById('faq-no-results');
  if (nf) nf.style.display = (matched===0 && q) ? '' : 'none';
}
function faqBotAsk(val) {
  var q = val ? val.toLowerCase().trim() : '';
  if (!q) return;
  var best = null; var bestScore = 0;
  document.querySelectorAll('.faqitem').forEach(function(item) {
    var qTxt = (item.querySelector('.faqq span')||{textContent:''}).textContent.toLowerCase();
    var aTxt = (item.querySelector('.faqa')||{textContent:''}).textContent.toLowerCase();
    var words = q.split(/\s+/);
    var score = words.reduce(function(s,w){return s+(qTxt.includes(w)?2:0)+(aTxt.includes(w)?1:0);},0);
    if (score > bestScore) { bestScore = score; best = item; }
  });
  var out = document.getElementById('faq-bot-answer');
  if (best && bestScore > 0) {
    var qText = best.querySelector('.faqq span').textContent;
    var aEl = best.querySelector('.faqa');
    out.innerHTML = '<div style="font-size:11px;font-weight:700;color:var(--ydark);margin-bottom:6px;">Q: '+qText+'</div><div style="font-size:13px;color:var(--g800);line-height:1.75;">'+aEl.innerHTML+'</div>';
    // Scroll and open that item
    document.querySelectorAll('.faqlist .faqa').forEach(function(a){a.classList.remove('open');});
    document.querySelectorAll('.faqlist .faqtog').forEach(function(t){t.classList.remove('open');});
    aEl.classList.add('open'); best.querySelector('.faqtog').classList.add('open');
    best.scrollIntoView({behavior:'smooth',block:'center'});
  } else {
    out.innerHTML = '<div style="font-size:13px;color:var(--g600);">No matching answer found. Try different keywords or <a href=\"mailto:info@homeprepschool.com\" style=\"color:var(--ydark);\">email us</a>.</div>';
  }
}
document.addEventListener('DOMContentLoaded', function() {
  var firstBtn = document.querySelector('.faqlist .faqq');
  if (firstBtn) { firstBtn.nextElementSibling.classList.add('open'); firstBtn.querySelector('.faqtog').classList.add('open'); }
});

// ---- Multi-step tutor request ----
function reqGoStep(n) {
  [1,2,3].forEach(function(i) {
    var pane = document.getElementById('req-pane-'+i);
    var pill = document.getElementById('req-pill-'+i);
    var line = document.getElementById('req-line-'+i);
    if (!pane) return;
    pane.classList.toggle('active', i===n);
    if (pill) { pill.classList.toggle('active', i===n); pill.classList.toggle('done', i<n); }
    if (line && i<3) { line.style.background = i<n ? 'var(--ydark)' : 'var(--g200)'; }
  });
  // Refresh summary when arriving at step 3
  if (n===3) {
    setTimeout(function(){
      cartUpdateSummary();
      var box = document.getElementById('cart-summary-box');
      if (box && window.hpsCart && hpsCart.length > 0) box.style.display = 'block';
    }, 50);
  }
  // Scroll to top of form
  var page = document.getElementById('parent-page-request');
  if (page) page.scrollIntoView({behavior:'smooth',block:'start'});
}
function updateIdPlaceholder() {
  var sel = document.getElementById('t-id-type');
  var hint = document.getElementById('t-id-number-hint');
  var inp = document.getElementById('t-id-number');
  if (!sel || !hint || !inp) return;
  var hints = {
    'National ID Card': 'Enter your National ID number (e.g. NIN: 12345678901, Ghana Card: GHA-XXXXXXXXX-X)',
    'International Passport': 'Enter your passport number exactly as shown (e.g. A12345678)',
    "Driver's Licence": "Enter your driver's licence number as shown on the card",
    'Residence Permit': 'Enter your permit/visa reference number',
    'BRP': 'Enter your BRP number (e.g. ZU1234567)',
    'PR Card': 'Enter your PR card number',
    'Green Card': 'Enter your Alien Registration Number (A-Number)',
    "Voter's Card": "Enter your voter's card / electoral ID number",
    'State ID': 'Enter your state/provincial ID number',
    'Other Government ID': 'Enter the reference number on your document'
  };
  var placeholders = {
    'National ID Card': 'e.g. 12345678901 or GHA-XXXXXXXXX-X',
    'International Passport': 'e.g. A12345678',    "Driver's Licence": 'e.g. DL-123456789',
    'Residence Permit': 'e.g. AB123456C',
    'BRP': 'e.g. ZU1234567',
    'PR Card': 'e.g. XXXXXXXXXX',
    'Green Card': 'e.g. A123456789',
    "Voter's Card": 'e.g. VOT-123456',
    'State ID': 'e.g. ID-123456789',
    'Other Government ID': 'Enter document number'
  };
  hint.textContent = hints[sel.value] || 'Enter the reference number exactly as it appears on your document.';
  inp.placeholder = placeholders[sel.value] || 'Enter document number';
}

// ================================================================
// AUTH MODALS
// ================================================================
function openMobNav(){document.getElementById('mob-nav').classList.add('open');document.body.style.overflow='hidden';}
function closeMobNav(){document.getElementById('mob-nav').classList.remove('open');document.body.style.overflow='';}
function openSidebar(prefix){
  var sb=document.getElementById(prefix+'-sidebar');
  var ov=document.getElementById(prefix+'-sidebar-overlay');
  var btn=sb&&sb.querySelector('.sidebar-close-btn');
  if(sb)sb.classList.add('open');
  if(ov)ov.classList.add('open');
  if(btn)btn.style.display='flex';
  document.body.style.overflow='hidden';
}
function closeSidebar(prefix){
  var sb=document.getElementById(prefix+'-sidebar');
  var ov=document.getElementById(prefix+'-sidebar-overlay');
  var btn=sb&&sb.querySelector('.sidebar-close-btn');
  var wasOpen = sb && sb.classList.contains('open');
  if(sb)sb.classList.remove('open');
  if(ov)ov.classList.remove('open');
  if(btn)btn.style.display='none';
  if(wasOpen) document.body.style.overflow='';
}
function openAuth(tab) {
  var modal = document.getElementById('auth-modal');
  if (!modal) { console.error('auth-modal element not found'); return; }
  modal.classList.remove('hidden');
  switchTab(tab || 'login');
}
function closeAuth() {
  var modal = document.getElementById('auth-modal');
  if (!modal) return;
  modal.classList.add('hidden');
}
function closeAuthOv(e) { if (e.target === e.currentTarget) closeAuth(); }
function initCaptcha() {
  var a = Math.floor(Math.random()*10)+1;
  var b = Math.floor(Math.random()*10)+1;
  window._hpsCaptchaAnswer = a + b;
  var q = document.getElementById('reg-cap-q');
  if(q) q.textContent = a + ' + ' + b;
  var inp = document.getElementById('reg-captcha'); if(inp) inp.value='';
}
function switchTab(tab) {
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
  if (tab === 'register') { var s = document.getElementById('reg-success'); if(s) s.classList.add('hidden'); initCaptcha(); }
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-reg').classList.toggle('active', tab === 'register');
  document.getElementById('auth-alert').innerHTML = '';
}
function showAl(id, msg, type) {
  var el = document.getElementById(id);
  if (el) el.innerHTML = '<div class="al al-' + type + '">' + msg + '</div>';
}
async function handleLogin(btn) {
  var email = document.getElementById('login-email').value.trim();
  var pass = document.getElementById('login-password').value.trim();
  if (!email || !pass) { showAl('auth-alert', 'Please enter your email and password.', 'e'); return; }
  if (!btn) btn = document.querySelector('#form-login .btn-p');
  btn.textContent = 'Signing in…'; btn.disabled = true;
  try {
    var user = await loginUser(email, pass);
    if (user.role === 'admin') throw new Error('Incorrect email or password.');
    if (user.role === 'parent') {
      var parents = await db('hps_parents', 'GET', null, 'user_id=eq.' + user.id + '&select=id,country_code&limit=1');
      var homeCode = (parents && parents.length && parents[0].country_code) ? parents[0].country_code.toLowerCase() : '';
      if (homeCode === 'ke' || homeCode === 'ug') {
        localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
        showAl('auth-alert', 'This account belongs to the Home Prep School ' + (homeCode === 'ke' ? 'Kenya' : 'Uganda') + ' portal. Redirecting you there now…', 's');
        var redirLink = await generateMagicLink(user.id, user.email, 'parent', user.full_name, homeCode);
        setTimeout(function(){ window.location.href = redirLink; }, 900);
        return;
      }
    }
    showPortal(user.role);
    closeAuth();
  } catch(err) { showAl('auth-alert', err.message, 'e'); }
  finally { btn.textContent = 'Sign In'; btn.disabled = false; }
}

async function changePassword() {
  var oldPass = document.getElementById('chg-old').value.trim();
  var newPass = document.getElementById('chg-new').value.trim();
  var confPass = document.getElementById('chg-conf').value.trim();
  if (!oldPass || !newPass || !confPass) { showAl('chg-alert','Please fill all fields.','e'); return; }
  if (newPass.length < 8) { showAl('chg-alert','New password must be at least 8 characters.','e'); return; }
  if (newPass !== confPass) { showAl('chg-alert','New passwords do not match.','e'); return; }
  var btn = document.getElementById('chg-btn'); btn.textContent = 'Saving…'; btn.disabled = true;
  try {
    var oldHash = await sha256(oldPass);
    var newHash = await sha256(newPass);
    await db('rpc/hps_change_password','POST',{ p_user_id: currentUser.id, p_old_password_hash: oldHash, p_new_password_hash: newHash });
    showAl('chg-alert','Password changed successfully!','s');
    document.getElementById('chg-old').value=''; document.getElementById('chg-new').value=''; document.getElementById('chg-conf').value='';
  } catch(err) { showAl('chg-alert', err.message,'e'); }
  finally { btn.textContent = 'Change Password'; btn.disabled = false; }
}
async function handleRegister(btn) {
  var fname = document.getElementById('reg-fname').value.trim();
  var lname = document.getElementById('reg-lname').value.trim();
  var email = document.getElementById('reg-email').value.trim();
  var phone = document.getElementById('reg-phone').value.trim();
  var country = document.getElementById('reg-country').value;
  var state = document.getElementById('reg-state').value;
  var zip   = (document.getElementById('reg-zip') ? document.getElementById('reg-zip').value.trim() : '') || null;
  var pass  = document.getElementById('reg-password').value.trim();
  var conf  = document.getElementById('reg-confirm').value.trim();
  var captchaAns = document.getElementById('reg-captcha').value.trim();
  if (!fname||!lname||!email||!phone||!pass||!conf) { showAl('auth-alert','Please complete all fields.','e'); return; }
  if (!country) { showAl('auth-alert','Please select your country.','e'); return; }
  if (!state) { showAl('auth-alert','Please select your state / region.','e'); return; }
  if (pass.length < 8) { showAl('auth-alert','Password must be at least 8 characters.','e'); return; }
  if (pass !== conf) { showAl('auth-alert','Passwords do not match. Please re-enter.','e'); return; }
  if (parseInt(captchaAns) !== window._hpsCaptchaAnswer) { showAl('auth-alert','Incorrect answer to the security check.','e'); return; }
  if (!btn) btn = document.querySelector('#form-register .btn-p');
  btn.textContent = 'Creating…'; btn.disabled = true;
  try {
    var user = await registerParent({ fname,lname,email,phone,state,country,zip,password:pass });
    // Clear all register fields
    ['reg-fname','reg-lname','reg-email','reg-phone','reg-password','reg-confirm','reg-captcha'].forEach(function(id){
      var el = document.getElementById(id); if(el) el.value = '';
    });
    var sel = document.getElementById('reg-state'); if(sel) sel.value = '';
    initCaptcha();
    // Show congratulatory success view — do NOT auto-login into portal
    currentUser = null; currentSession = null;
    localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
    document.getElementById('form-register').classList.add('hidden');
    var regSuccessEl = document.getElementById('reg-success');
    regSuccessEl.classList.remove('hidden');
    regSuccessEl.style.display = 'block';
  } catch(err) { showAl('auth-alert', err.message, 'e'); }
  finally { btn.textContent = 'Create Account'; btn.disabled = false; }
}
function toggleAdult() { /* replaced by cart system */ }
function openTutorApply() {
  document.getElementById('tutor-modal').classList.remove('hidden');
  document.getElementById('tutor-form').classList.remove('hidden');
  document.getElementById('tutor-success').classList.add('hidden');
  document.getElementById('tutor-alert').innerHTML = '';
}
function closeTutorApply() { document.getElementById('tutor-modal').classList.add('hidden'); }
function closeTutorOv(e) { if (e.target === e.currentTarget) closeTutorApply(); }
async function handleTutorApply(btn) {
  // Validate country first so state can be populated
  var countryEl = document.getElementById('t-country');
  if (!countryEl || !countryEl.value) { showAl('tutor-alert','Please select your country.','e'); return; }
  var ids = ['t-fname','t-lname','t-email','t-phone','t-gender','t-state','t-lga','t-degree','t-subjects','t-levels'];
  for (var i = 0; i < ids.length; i++) {
    if (!document.getElementById(ids[i]).value.trim()) { showAl('tutor-alert','Please fill all required fields.','e'); return; }
  }
  var photoInput = document.getElementById('t-photo-input');
  if (!photoInput || !photoInput.files || !photoInput.files[0]) {
    showAl('tutor-alert','Please upload a clear profile photo.','e'); return;
  }
  var idInput  = document.getElementById('t-id-input');
  var idType   = document.getElementById('t-id-type');
  var idNumber = document.getElementById('t-id-number');
  if (!idType || !idType.value) {
    showAl('tutor-alert','Please select your ID document type.','e'); return;
  }
  if (!idNumber || !idNumber.value.trim()) {
    showAl('tutor-alert','Please enter the number shown on your identity document.','e'); return;
  }
  if (!idInput || !idInput.files || !idInput.files[0]) {
    showAl('tutor-alert','Please upload a clear photo or scan of your identity document.','e'); return;
  }
  if (!btn) btn = document.querySelector('#tutor-form .btn-p');
  btn.textContent = 'Uploading photo…'; btn.disabled = true;
  try {
    var photoUrl = await uploadTutorPhoto(photoInput.files[0]);
    btn.textContent = 'Uploading ID document…';
    var idDocUrl = await uploadFileToStorage(idInput.files[0], 'tutor-id-docs');
    btn.textContent = 'Submitting…';
    await submitTutorApplication({
      fname: document.getElementById('t-fname').value.trim(),
      lname: document.getElementById('t-lname').value.trim(),
      email: document.getElementById('t-email').value.trim(),
      phone: document.getElementById('t-phone').value.trim(),
      gender: document.getElementById('t-gender').value,
      country: document.getElementById('t-country').value,
      state: document.getElementById('t-state').value,
      lga: document.getElementById('t-lga').value.trim(),
      zip: (document.getElementById('t-zip') ? document.getElementById('t-zip').value.trim() : '') || null,
      degree: document.getElementById('t-degree').value.trim(),
      institution: document.getElementById('t-institution').value.trim(),
      subjects: document.getElementById('t-subjects').value.trim(),
      levels: document.getElementById('t-levels').value.trim(),
      notes: document.getElementById('t-notes').value.trim(),
      linkedin: document.getElementById('t-linkedin').value.trim(),
      profile_photo_url: photoUrl,
      id_document_url: idDocUrl,
      id_document_type: idType.value,
      id_document_number: idNumber.value.trim()
    });
    document.getElementById('tutor-form').classList.add('hidden');
    document.getElementById('tutor-success').classList.remove('hidden');
    var mbox = document.querySelector('#tutor-modal .mbox');
    if (mbox) { mbox.scrollTop = 0; }
  } catch(err) { showAl('tutor-alert', err.message, 'e'); }
  finally { btn.textContent = 'Submit Application'; btn.disabled = false; }
}

// ---- Admin hidden login — yoursite.com#hps-admin ----
function openAdminLogin() {
  currentUser = null; currentSession = null;
  localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
  document.querySelectorAll('.portal').forEach(function(p){ p.classList.remove('active'); });

  var landing = document.getElementById('landing');
  if (landing) landing.classList.add('active');
  document.getElementById('admin-email').value = '';
  document.getElementById('admin-password').value = '';
  document.getElementById('admin-alert').innerHTML = '';
  document.getElementById('admin-ov').classList.remove('hidden');
  history.replaceState(null, '', location.pathname);
}
// Check hash on DOMContentLoaded (early) AND load (after async settle)
function checkAdminHash() {
  if (window.location.hash === '#hps-admin') openAdminLogin();
}
document.addEventListener('DOMContentLoaded', checkAdminHash);
window.addEventListener('load', checkAdminHash);
function closeAdminLogin() { document.getElementById('admin-ov').classList.add('hidden'); }
function closeAdminOv(e) { if (e.target === e.currentTarget) closeAdminLogin(); }
async function handleAdminLogin(btn) {
  var email = document.getElementById('admin-email').value.trim();
  var pass  = document.getElementById('admin-password').value.trim();
  if (!email || !pass) { showAl('admin-alert','Please enter credentials.','e'); return; }
  if (!btn) btn = document.querySelector('#admin-ov .btn-d');
  btn.textContent = 'Verifying…'; btn.disabled = true;
  try {
    var user = await loginUser(email, pass);
    if (user.role !== 'admin') throw new Error('This account does not have admin access.');
    closeAdminLogin(); showPortal('admin');
  } catch(err) { showAl('admin-alert', err.message, 'e'); }
  finally { btn.textContent = 'Access Admin Portal'; btn.disabled = false; }
}

// ================================================================
// PORTAL SHELL
// ================================================================
var PAGE_TITLES = {
  dashboard:'Dashboard', request:'Request a Tutor', tutor:'My Tutor', schedule:'Schedule', 'session-log':'Log a Session',
  payments:'Payments', ratings:'Ratings', report:'Report Tutor',
  profile:'My Profile', clients:'My Clients', availability:'Availability', earnings:'Earnings',
  requests:'Tutor Requests', matching:'Smart Matching', tutors:'Tutors', parents:'Parents',
  applications:'Applications', payouts:'Tutor Payouts', reports:'Tutor Reports'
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
    if (page === 'ratings')   { loadRatingEngagements(); loadRatings(); }
    if (page === 'profile')   loadParentProfile();
    if (page === 'report')    loadReportTutorSelect();
  }
  if (portal === 'tutor') {
    if (page === 'dashboard')    loadTutorDashboard().catch(function(){});
    if (page === 'profile')      loadTutorDashboard().catch(function(){});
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
  }
}

function logout() {
  currentUser = null; currentSession = null;
  localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
  document.querySelectorAll('.portal').forEach(function(p) { p.classList.remove('active'); });
  document.body.classList.remove('in-portal');
  document.body.style.overflow = '';
  var landing = document.getElementById('landing');
  if (landing) { landing.style.display = ''; landing.classList.add('active'); window.scrollTo(0,0); }
}

// ================================================================
// HELPERS
// ================================================================
function stars(n) { return '★'.repeat(n||0) + '☆'.repeat(5-(n||0)); }
function money(v) { return '₦' + (parseFloat(v)||0).toLocaleString(); }
function dt(s) { return s ? s.substring(0,10) : '—'; }
function badge(status) {
  var map = { active:'bdg-g', approved:'bdg-g', confirmed:'bdg-g', processed:'bdg-g', resolved:'bdg-g', completed:'bdg-g',
               pending:'bdg-y', open:'bdg-r', rejected:'bdg-r', cancelled:'bdg-r', disputed:'bdg-r',
               matched:'bdg-b', scheduled:'bdg-b' };
  return '<span class="bdg ' + (map[status]||'bdg-y') + '">' + (status||'—') + '</span>';
}
function emptyRow(cols, msg) {
  return '<tr><td colspan="' + cols + '" style="text-align:center;padding:24px;color:var(--g400);">' + msg + '</td></tr>';
}

// ================================================================
