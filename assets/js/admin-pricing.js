// ================================================================
// SUBJECT PRICING CRUD (Admin)
// ================================================================
// SUBJECT PRICING &mdash; fully backed by hps_subject_pricing in Supabase
// HPS_PRICING is kept as a local cache (key = lowercase name, val = fee)
// so the rest of the app (estimate calculations etc.) still works.
// ================================================================
var HPS_PRICING = {};   // populated on first call to loadAdminPricing()

// Fetch all rows from DB and rebuild HPS_PRICING cache
async function _fetchPricingFromDB() {
  var rows = await db('hps_subject_pricing','GET',null,'order=subject_name.asc&is_active=eq.true&select=id,subject_name,monthly_fee');
  HPS_PRICING = {};
  (rows||[]).forEach(function(r){ HPS_PRICING[r.subject_name.toLowerCase()] = r.monthly_fee; });
  return rows || [];
}

function _prSafeId(k) {
  return k.replace(/[^a-z0-9]/gi, '-');
}

async function loadAdminPricing() {
  var tbody   = document.getElementById('pricing-tbody');
  var countEl = document.getElementById('pricing-count');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--g400);padding:24px;">Loading&hellip;</td></tr>';

  try {
    var entries = await _fetchPricingFromDB();
    if (countEl) countEl.textContent = entries.length + ' subjects';

    if (!entries.length) {
      tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--g400);padding:24px;">No subjects yet. Add one above.</td></tr>';
      return;
    }

    tbody.innerHTML = entries.map(function(e) {
      var sid = _prSafeId(e.subject_name);
      var display = e.subject_name.replace(/\b\w/g, function(c){ return c.toUpperCase(); });
      return '<tr id="pr-row-' + sid + '" data-db-id="' + e.id + '">' +
        '<td style="font-weight:600;">' + display + '</td>' +
        '<td><div style="display:flex;align-items:center;gap:8px;">' +
          '<span style="font-size:13px;color:var(--g600);">&#8358;</span>' +
          '<input type="number" id="pr-inp-' + sid + '" value="' + e.monthly_fee + '" min="0" step="500" ' +
            'style="width:110px;padding:8px 10px;font-size:13px;border:1.5px solid var(--g200);border-radius:8px;font-family:var(--fb);" ' +
            'onfocus="this.style.borderColor=\'var(--ymid)\'" onblur="this.style.borderColor=\'var(--g200)\'"/>' +
          '<button class="btn btn-p btn-sm" onclick="adminSaveSubjectPrice(\'' + sid + '\',\'' + e.id + '\',\'' + e.subject_name.replace(/'/g, "\\'") + '\')">Save</button>' +
        '</div></td>' +
        '<td><button class="btn btn-red btn-sm" onclick="adminDeleteSubjectPrice(\'' + sid + '\',\'' + e.id + '\',\'' + e.subject_name.replace(/'/g, "\\'") + '\')">Delete</button></td>' +
      '</tr>';
    }).join('');
  } catch(err) {
    tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--red);padding:24px;">Error loading subjects: ' + err.message + '</td></tr>';
  }
}

async function adminSaveSubjectPrice(safeId, dbId, originalKey) {
  var inp = document.getElementById('pr-inp-' + safeId);
  if (!inp) return;
  var newPrice = parseFloat(inp.value);
  if (isNaN(newPrice) || newPrice < 0) {
    inp.style.borderColor = 'var(--red)';
    inp.focus();
    return;
  }
  inp.style.borderColor = 'var(--g200)';
  var btn = inp.nextElementSibling;
  if (btn) { btn.textContent = '...'; btn.disabled = true; }
  try {
    await db('hps_subject_pricing?id=eq.'+dbId,'PATCH',{ monthly_fee: newPrice, updated_at: new Date().toISOString() });
    HPS_PRICING[originalKey.toLowerCase()] = newPrice;
    if (btn) {
      btn.textContent = 'Saved &#10003;'; btn.style.background = 'var(--green)'; btn.style.color = '#fff'; btn.disabled = false;
      setTimeout(function(){ btn.textContent = 'Save'; btn.style.background = ''; btn.style.color = ''; }, 1800);
    }
  } catch(err) {
    if (btn) { btn.textContent = 'Save'; btn.disabled = false; }
    alert('Save failed: ' + err.message);
  }
}

async function adminDeleteSubjectPrice(safeId, dbId, originalKey) {
  if (!confirm('Delete pricing for "' + originalKey + '"?\n\nThis removes it from the auto-estimate table. Existing engagements are unaffected.')) return;
  try {
    await db('hps_subject_pricing?id=eq.'+dbId,'DELETE',null);
    delete HPS_PRICING[originalKey.toLowerCase()];
    var row = document.getElementById('pr-row-' + safeId);
    if (row) row.remove();
    var countEl = document.getElementById('pricing-count');
    if (countEl) countEl.textContent = Object.keys(HPS_PRICING).length + ' subjects';
  } catch(err) {
    alert('Delete failed: ' + err.message);
  }
}

async function adminAddSubjectPrice() {
  var nameEl  = document.getElementById('new-subj-name');
  var priceEl = document.getElementById('new-subj-price');
  var name  = nameEl  ? nameEl.value.trim()  : '';
  var price = priceEl ? parseFloat(priceEl.value) : NaN;

  if (!name)                      { showAl('pricing-add-alert', 'Please enter a subject name.', 'e'); return; }
  if (isNaN(price) || price <= 0) { showAl('pricing-add-alert', 'Please enter a valid monthly fee greater than zero.', 'e'); return; }

  var lc = name.toLowerCase();
  if (HPS_PRICING[lc] != null) {
    showAl('pricing-add-alert', '"' + name + '" already exists &mdash; edit its price in the table below.', 'i');
    return;
  }

  var addBtn = document.querySelector('[onclick="adminAddSubjectPrice()"]');
  if (addBtn) { addBtn.textContent = 'Adding\u2026'; addBtn.disabled = true; }
  try {
    await db('hps_subject_pricing','POST',{ subject_name: lc, monthly_fee: price, is_active: true });
    HPS_PRICING[lc] = price;
    if (nameEl)  nameEl.value  = '';
    if (priceEl) priceEl.value = '';
    showAl('pricing-add-alert', '\u2713 "' + name + '" added at \u20a6' + price.toLocaleString() + '/month. Saved to database.', 's');
    var search = document.getElementById('pricing-search');
    if (search) search.value = '';
    await loadAdminPricing();
    filterPricingTable('');
  } catch(err) {
    var msg = (err.message||'').toLowerCase();
    if (msg.includes('unique') || msg.includes('duplicate')) {
      showAl('pricing-add-alert', '"' + name + '" already exists in the database &mdash; edit its price in the table below.', 'i');
    } else {
      showAl('pricing-add-alert', 'Failed to add: ' + err.message, 'e');
    }
  } finally {
    if (addBtn) { addBtn.textContent = '+ Add Subject'; addBtn.disabled = false; }
  }
}

function filterPricingTable(val) {
  var rows = document.querySelectorAll('#pricing-tbody tr');
  var v = val.toLowerCase();
  var shown = 0;
  rows.forEach(function(r) {
    var show = r.textContent.toLowerCase().indexOf(v) > -1;
    r.style.display = show ? '' : 'none';
    if (show) shown++;
  });
  var c = document.getElementById('pricing-count');
  if (c) c.textContent = (val ? shown + ' matching of ' : '') + Object.keys(HPS_PRICING).length + ' subjects';
}
