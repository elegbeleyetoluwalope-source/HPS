// ================================================================
// HPS &mdash; HOME PREP SCHOOL
// Supabase Project: jbajsqbzrlvsptmriusg (home prep school)
// URL: https://jbajsqbzrlvsptmriusg.supabase.co
// ================================================================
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
        localStorage.setItem('hps_session', JSON.stringify(session));
        localStorage.setItem('hps_user', JSON.stringify(user));
        currentUser = user;
        currentSession = session;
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

var SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpiYWpzcWJ6cmx2c3B0bXJpdXNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwMzc2MzksImV4cCI6MjExMTYxMzYzOX0.iTNnzFd3foyI-SggyOQa6vj6nb5WCKFUfXQmqtCATaE';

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
  // NOTE: do NOT append Date.now() — it busts the browser cache on every render
  // Use a stable per-session cache key instead so repeated views are instant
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
  // Add a stable session-scoped cache key so newly uploaded photos refresh,
  // but re-renders within the same session hit the browser cache
  if (!window._imgCacheKey) window._imgCacheKey = Math.floor(Date.now() / 300000); // changes every 5 min
  publicUrl = publicUrl + '?v=' + window._imgCacheKey;
  var onerr = "this.style.display='none';this.onerror=null;if(this.nextSibling)this.nextSibling.style.display='flex';";
  return '<img src="'+publicUrl+'" style="width:'+s+'px;height:'+s+'px;border-radius:50%;object-fit:cover;flex-shrink:0;'+extra+'" onerror="'+onerr+'" loading="lazy" decoding="async"/>'+fallbackDiv;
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
// Pure-JS fallback so login works in all contexts (file://, HTTP, HTTPS)
function _sha256Pure(str) {
  function rr(v,a){return(v>>>a)|(v<<(32-a));}
  var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  var K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
         0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
         0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
         0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
         0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
         0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
         0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
         0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  var bytes=[];
  for(var i=0;i<str.length;i++){var c=str.charCodeAt(i);if(c<128){bytes.push(c);}else if(c<2048){bytes.push((c>>6)|0xC0,(c&63)|0x80);}else{bytes.push((c>>12)|0xE0,((c>>6)&63)|0x80,(c&63)|0x80);}}
  var blen=bytes.length;bytes.push(0x80);while(bytes.length%64!==56)bytes.push(0);
  var bits=blen*8;for(var j=7;j>=0;j--){bytes.push(bits&0xff);bits=Math.floor(bits/256);}
  var w=new Array(64);
  for(var bi=0;bi<bytes.length;bi+=64){
    for(var t=0;t<16;t++)w[t]=(bytes[bi+t*4]<<24)|(bytes[bi+t*4+1]<<16)|(bytes[bi+t*4+2]<<8)|bytes[bi+t*4+3];
    for(var t=16;t<64;t++){var s0=rr(w[t-15],7)^rr(w[t-15],18)^(w[t-15]>>>3);var s1=rr(w[t-2],17)^rr(w[t-2],19)^(w[t-2]>>>10);w[t]=(w[t-16]+s0+w[t-7]+s1)|0;}
    var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for(var t=0;t<64;t++){var S1=rr(e,6)^rr(e,11)^rr(e,25);var ch=(e&f)^(~e&g);var tmp1=(h+S1+ch+K[t]+w[t])|0;var S0=rr(a,2)^rr(a,13)^rr(a,22);var maj=(a&b)^(a&c)^(b&c);var tmp2=(S0+maj)|0;h=g;g=f;f=e;e=(d+tmp1)|0;d=c;c=b;b=a;a=(tmp1+tmp2)|0;}
    H[0]=(H[0]+a)|0;H[1]=(H[1]+b)|0;H[2]=(H[2]+c)|0;H[3]=(H[3]+d)|0;H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0;
  }
  return H.map(function(v){return('00000000'+(v>>>0).toString(16)).slice(-8);}).join('');
}
async function sha256(msg) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg));
      return Array.from(new Uint8Array(buf)).map(function(b){return b.toString(16).padStart(2,'0');}).join('');
    } catch(e) {}
  }
  return _sha256Pure(msg);
}

// ---- Core REST helper ----
async function db(path, method, body, qs) {
  // Every call goes through the "api" gateway, which checks the signed session.
  method = (method || 'GET').toUpperCase();
  var qi = path.indexOf('?');
  if (qi > -1) { qs = path.slice(qi + 1) + (qs ? '&' + qs : ''); path = path.slice(0, qi); }
  var headers = { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' };
  var hadToken = !!(currentSession && currentSession.token);
  if (hadToken) headers['x-hps-session'] = currentSession.token;
  var opts = { method: 'POST', headers: headers, body: JSON.stringify({ path: path, method: method, qs: qs || '', body: body || null }) };
  var res;
  try {
    res = await fetch(SUPA_URL + '/functions/v1/api', opts);
  } catch (networkErr) {
    try {
      await new Promise(function(r){ setTimeout(r, 800); });
      res = await fetch(SUPA_URL + '/functions/v1/api', opts);
    } catch (retryErr) {
      throw new Error('Could not reach the server. Please check your internet connection and try again. If this keeps happening, try switching networks or disabling any VPN/ad-blocker.');
    }
  }
  var txt = await res.text();
  if (!res.ok) {
    var cleanMsg = txt || ('HTTP ' + res.status);
    try { var eb = JSON.parse(txt); cleanMsg = eb.message || eb.error || cleanMsg; } catch (pe) {}
    if (res.status === 401 && hadToken) _hpsSessionExpired();
    throw new Error(cleanMsg);
  }
  return txt ? JSON.parse(txt) : null;
}

// Signed-in session ran out (or was issued by the old system): sign out cleanly.
function _hpsSessionExpired() {
  try {
    Object.keys(localStorage).forEach(function(k){
      if (/^hps_(ke_|ug_)?(session|user)$/.test(k)) localStorage.removeItem(k);
    });
  } catch (e) {}
  currentSession = null;
  setTimeout(function(){ window.location.reload(); }, 1200);
}

// ---- File upload (goes through the "files" function, which checks the file and who is uploading) ----
async function hpsUpload(file, bucket, owner) {
  var headers = {
    'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY,
    'Content-Type': file.type || 'application/octet-stream', 'x-hps-bucket': bucket
  };
  if (currentSession && currentSession.token) headers['x-hps-session'] = currentSession.token;
  if (owner) headers['x-hps-owner'] = owner;
  var res = await fetch(SUPA_URL + '/functions/v1/files', { method: 'POST', headers: headers, body: file });
  var data = await res.json().catch(function(){ return {}; });
  if (!res.ok || !data.url) throw new Error(data.message || ('Upload failed (' + res.status + ')'));
  return data.url;
}

// ---- Open a private file (ID documents, payment receipts) with a short-lived link ----
async function hpsOpenPrivate(url) {
  var w = window.open('', '_blank');
  try {
    var res = await fetch(SUPA_URL + '/functions/v1/files?action=sign', {
      method: 'POST',
      headers: {
        'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json',
        'x-hps-session': (currentSession && currentSession.token) || ''
      },
      body: JSON.stringify({ url: url })
    });
    var d = await res.json().catch(function(){ return {}; });
    if (!res.ok || !d.url) throw new Error(d.message || 'Could not open this file.');
    if (w) { w.location = d.url; } else { window.location = d.url; }
  } catch (e) {
    if (w) w.close();
    alert(e.message || 'Could not open this file.');
  }
}

// ---- Session state ----
var currentUser = null;
var currentSession = null;

// Always start on login screen &mdash; validate stored session async after DOM ready
document.addEventListener('DOMContentLoaded', function() {
  var rawS = localStorage.getItem('hps_session');
  var rawU = localStorage.getItem('hps_user');
  if (!rawS || !rawU) return; // No stored session &mdash; stay on login
  var storedSession, storedUser;
  try { storedSession = JSON.parse(rawS); storedUser = JSON.parse(rawU); } catch(e) {
    localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user'); return;
  }
  if (!storedUser || !storedUser.id || !storedSession) return;
  // Only auto-restore admin sessions on this page
  if (storedUser.role !== 'admin') {
    localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user'); return;
  }
  // -- Hide login box immediately to prevent flash --
  var wrap = document.getElementById('adm-wrap');
  if (wrap) wrap.classList.add('gone');
  // Validate against Supabase before entering portal
  currentSession = storedSession;
  db('hps_users', 'GET', null, 'id=eq.' + storedUser.id + '&is_active=eq.true&role=eq.admin&select=id,email,role,full_name,phone')
    .then(function(rows) {
      if (rows && rows.length > 0 && rows[0].role === 'admin') {
        currentUser = rows[0];
        currentSession = storedSession;
        localStorage.setItem('hps_user', JSON.stringify(currentUser));
        showPortal('admin');
      } else {
        // Not admin &mdash; clear session and show login
        localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
        if (wrap) wrap.classList.remove('gone');
      }
    })
    .catch(function() {
      localStorage.removeItem('hps_session'); localStorage.removeItem('hps_user');
      if (wrap) wrap.classList.remove('gone');
    });
});

// ---- Auth ----
async function loginUser(email, pass) {
  var hash = await sha256(pass);
  var rows = await db('rpc/hps_login', 'POST', { p_email: email, p_password_hash: hash });
  if (!rows || rows.length === 0) throw new Error('Incorrect email or password.');
  var user = rows[0];
  if (!user.session_token) throw new Error('This account is not active. Please contact support.');
  currentSession = { token: user.session_token, userId: user.id, role: user.role };
  delete user.session_token;
  await db('hps_users?id=eq.' + user.id, 'PATCH', { last_login: new Date().toISOString() });
  currentUser = user;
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
  await db('hps_parents', 'POST', { user_id: user.id, state: d.state });
  currentUser = user;
  currentSession = { token: user.session_token, userId: user.id, role: 'parent' };
  delete user.session_token;
  localStorage.setItem('hps_session', JSON.stringify(currentSession));
  localStorage.setItem('hps_user', JSON.stringify(currentUser));
  // Welcome email with one-time magic link
  generateMagicLink(user.id, user.email, 'parent', user.full_name).then(function(magicLink) {
    return sendEmail(user.email, 'Welcome to Home Prep School!',
      emailTpl('Welcome, ' + d.fname + '!',
        'Your Home Prep School parent account has been created successfully.<br><br>' +
        'Click below to go straight to your portal — <strong>this link works once only</strong>:<br><br>' +
        '&bull; Submit a tutor request<br>&bull; Add your children&#39;s details<br>&bull; Track sessions and payments<br><br>' +
        'Login email: <strong>' + user.email + '</strong>',
        'Go to My Portal', magicLink));
  }).catch(function(){});
  return user;
}

async function submitTutorApplication(d) {
  var existing = await db('hps_tutors', 'GET', null, 'email=eq.' + encodeURIComponent(d.email) + '&select=id');
  if (existing && existing.length > 0) throw new Error('An application with this email already exists.');
  await db('hps_tutors', 'POST', {
    full_name: d.fname + ' ' + d.lname, email: d.email, phone: d.phone,
    gender: d.gender ? d.gender.toLowerCase() : null,
    state: d.state, lga: d.lga, degree: d.degree,
    subjects: d.subjects ? d.subjects.split(',').map(s=>s.trim()).filter(Boolean) : [],
    class_levels: d.levels ? d.levels.split(',').map(s=>s.trim()).filter(Boolean) : [],
    institution: d.institution || null,
    application_notes: d.notes || null, linkedin_url: d.linkedin || null, status: 'pending'
  });
}

// Resizes + re-compresses an image file in the browser before it's uploaded,
// so large camera photos never hit Supabase storage at full size in the
// first place. Falls back to the original file untouched if anything about
// the resize fails (e.g. unsupported format) or if the file isn't an image,
// so uploads never break because of this step.
//   maxDim  - longest side, in pixels, the image will be shrunk to (if larger)
//   quality - JPEG quality 0-1
function compressImageFile(file, maxDim, quality) {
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
        if (w <= maxDim && h <= maxDim) {
          URL.revokeObjectURL(objectUrl);
          resolve(file); // already small enough, don't re-encode / lose quality for nothing
          return;
        }
        var scale = Math.min(maxDim / w, maxDim / h);
        var newW = Math.round(w * scale);
        var newH = Math.round(h * scale);
        var canvas = document.createElement('canvas');
        canvas.width = newW;
        canvas.height = newH;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, newW, newH);
        canvas.toBlob(function (blob) {
          URL.revokeObjectURL(objectUrl);
          if (!blob) { resolve(file); return; }
          var newName = file.name.replace(/\.(png|jpg|jpeg|webp|gif)$/i, '') + '.jpg';
          var compressedFile = new File([blob], newName, { type: 'image/jpeg' });
          resolve(compressedFile);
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
