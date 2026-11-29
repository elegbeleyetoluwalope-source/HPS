// PAYSTACK PAYMENT INTEGRATION
// ================================================================
var PAYSTACK_LINK = 'https://paystack.shop/pay/lz7v5scgt2';

async function initiatePaystackPayment() {
  var amount = document.getElementById('pay-amount-ps') ? parseFloat(document.getElementById('pay-amount-ps').value) : NaN;
  var month  = document.getElementById('pay-month-ps')  ? document.getElementById('pay-month-ps').value : '';
  if (!month)                          { showAl('paystack-alert','Please select the month covered.','e'); return; }
  if (isNaN(amount) || amount <= 0)    { showAl('paystack-alert','Please enter the amount before proceeding.','e'); return; }

  try {
    var pid = await getParentId();
    var eng = await getActiveEngagement(pid);
    if (!eng) { showAl('paystack-alert','No active engagement found. Please contact support.','e'); return; }

    // Store pending payment context in sessionStorage so we can record it on return
    var pendingCtx = {
      parentId:     pid,
      engagementId: eng.id,
      amount:       amount,
      month:        month,
      userId:       currentUser.id,
      parentName:   currentUser.full_name || currentUser.email
    };
    sessionStorage.setItem('hps_pending_payment', JSON.stringify(pendingCtx));

    // Build Paystack URL with metadata query params for tracking
    var returnUrl = window.location.href.split('#')[0] + '#payment-return';
    var paystackUrl = PAYSTACK_LINK;

    // Open Paystack in same tab — it will redirect back to returnUrl on completion
    window.location.href = paystackUrl;

  } catch(err) { showAl('paystack-alert', err.message, 'e'); }
}

// On page load — check if returning from Paystack
(function checkPaystackReturn() {
  if (window.location.hash !== '#payment-return') return;
  // Clear hash cleanly
  history.replaceState(null, '', window.location.pathname);
  var raw = sessionStorage.getItem('hps_pending_payment');
  if (!raw) return;
  var ctx;
  try { ctx = JSON.parse(raw); } catch(e) { sessionStorage.removeItem('hps_pending_payment'); return; }
  sessionStorage.removeItem('hps_pending_payment');

  // Wait for auth to settle, then record the payment
  var _attemptRecord = async function() {
    if (!currentUser) {
      // Restore session from localStorage and try again
      var rawU = localStorage.getItem('hps_user');
      var rawS = localStorage.getItem('hps_session');
      if (rawU && rawS) {
        try { currentUser = JSON.parse(rawU); currentSession = JSON.parse(rawS); } catch(e) {}
      }
    }
    if (!currentUser) {
      setTimeout(_attemptRecord, 600);
      return;
    }
    try {
      var ref = 'PAYSTACK-' + Date.now();
      await db('hps_payments','POST',{
        engagement_id:  ctx.engagementId,
        parent_id:      ctx.parentId,
        amount:         parseFloat(ctx.amount),
        month_covered:  ctx.month,
        payment_date:   new Date().toISOString().split('T')[0],
        proof_url:      ref,
        parent_claimed: true,
        status:         'pending',
        payment_method: 'paystack'
      });

      // NOTE: we do NOT mark this confirmed here. There is no server-side
      // verification against Paystack's API for this transaction (no secret
      // key / webhook configured), so a client-side "it happened" claim is
      // not trustworthy. This record sits as pending, exactly like a bank
      // transfer, until admin checks their Paystack dashboard and confirms
      // it via the guarded hps_confirm_payment RPC.

      // Notify admin
      var adminUser = await db('hps_users','GET',null,'role=eq.admin&select=id,email&limit=1');
      if (adminUser && adminUser[0]) {
        await db('hps_notifications','POST',{
          user_id: adminUser[0].id,
          title:   'Paystack Payment Received',
          message: (ctx.parentName||'A parent')+' says they completed a Paystack payment of \u20a6'+parseFloat(ctx.amount).toLocaleString()+' for '+ctx.month+'. Verify on the Paystack dashboard, then confirm.'
        });
      }

      // Show the parent their portal on the payments page with a pending message
      showPortal(currentUser.role);
      setTimeout(function(){
        showPP('parent','payments', document.querySelector('#parent-portal .sitem:nth-child(5)'));
        showAl('paystack-alert',
          '\u2705 Payment of \u20a6'+parseFloat(ctx.amount).toLocaleString()+' for '+ctx.month+' recorded. It will show as confirmed once admin verifies it against Paystack, usually within one business day.',
          's');
        loadPaymentHistory();
      }, 400);

    } catch(err) {
      console.warn('Paystack return record error:', err.message);
      // Still navigate to payments page to show history
      showPortal(currentUser ? currentUser.role : 'parent');
      setTimeout(function(){
        showPP('parent','payments', null);
        showAl('pay-alert', 'Payment received but could not auto-record. Please record it manually or contact support. Ref: PAYSTACK-'+Date.now(), 'i');
      }, 400);
    }
  };
  // Give DOMContentLoaded + session restore time to complete
  setTimeout(_attemptRecord, 800);
})();

// ================================================================
// ADMIN — SUBJECT PRICING CRUD
// ================================================================
function loadAdminPricing() {
  var tbody = document.getElementById('pricing-tbody');
  var countEl = document.getElementById('pricing-count');
  if (!tbody) return;

  var entries = Object.keys(HPS_PRICING).sort().map(function(k) {
    return { key: k, price: HPS_PRICING[k] };
  });

  if (countEl) countEl.textContent = entries.length + ' subjects';

  tbody.innerHTML = entries.map(function(e) {
    var displayName = e.key.replace(/\b\w/g, function(c){ return c.toUpperCase(); });
    return '<tr id="pr-row-'+escPrKey(e.key)+'">' +
      '<td style="font-weight:600;">' + displayName + '</td>' +
      '<td><div style="display:flex;align-items:center;gap:8px;">' +
        '<input type="number" id="pr-inp-'+escPrKey(e.key)+'" value="'+e.price+'" min="0" step="500" style="width:110px;padding:7px 10px;font-size:13px;border:1.5px solid var(--g200);border-radius:8px;font-family:var(--fb);" onfocus="this.style.borderColor=\'var(--ymid)\'" onblur="this.style.borderColor=\'var(--g200)\'"/>' +
        '<button class="btn btn-p btn-sm" onclick="adminSaveSubjectPrice(\''+escPrKey(e.key)+'\',this)">Save</button>' +
      '</div></td>' +
      '<td><button class="btn btn-red btn-sm" onclick="adminDeleteSubjectPrice(\''+escPrKey(e.key)+'\',this)">Delete</button></td>' +
    '</tr>';
  }).join('');
}

function escPrKey(k) {
  // Safe ID suffix — alphanumeric + hyphens only
  return k.replace(/[^a-z0-9]/gi, '-');
}

function adminSaveSubjectPrice(safeKey, btn) {
  var inp = document.getElementById('pr-inp-'+safeKey);
  if (!inp) return;
  var newPrice = parseFloat(inp.value);
  if (isNaN(newPrice) || newPrice < 0) { inp.style.borderColor='var(--red)'; return; }
  inp.style.borderColor='var(--g200)';
  // Find original key by matching safe key
  var originalKey = Object.keys(HPS_PRICING).find(function(k){ return escPrKey(k) === safeKey; });
  if (!originalKey) return;
  HPS_PRICING[originalKey] = newPrice;
  // Visual confirmation
  if (btn) { btn.textContent='Saved \u2713'; btn.style.background='var(--green)'; btn.style.color='#fff'; setTimeout(function(){ btn.textContent='Save'; btn.style.background=''; btn.style.color=''; }, 1800); }
}

function adminDeleteSubjectPrice(safeKey, btn) {
  var originalKey = Object.keys(HPS_PRICING).find(function(k){ return escPrKey(k) === safeKey; });
  if (!originalKey) return;
  if (!confirm('Delete pricing for "'+originalKey+'"?\n\nThis removes it from the auto-estimate table. Existing engagements are unaffected.')) return;
  delete HPS_PRICING[originalKey];
  var row = document.getElementById('pr-row-'+safeKey);
  if (row) row.remove();
  var countEl = document.getElementById('pricing-count');
  if (countEl) countEl.textContent = Object.keys(HPS_PRICING).length + ' subjects';
}

function adminAddSubjectPrice() {
  var nameEl  = document.getElementById('new-subj-name');
  var priceEl = document.getElementById('new-subj-price');
  var alertEl = document.getElementById('pricing-add-alert');
  var name  = nameEl  ? nameEl.value.trim()  : '';
  var price = priceEl ? parseFloat(priceEl.value) : NaN;
  if (!name)               { showAl('pricing-add-alert','Please enter a subject name.','e'); return; }
  if (isNaN(price)||price<=0) { showAl('pricing-add-alert','Please enter a valid monthly fee greater than zero.','e'); return; }
  var lc = name.toLowerCase();
  if (HPS_PRICING[lc] != null) { showAl('pricing-add-alert','"'+name+'" already exists. Edit its price in the table below.','i'); return; }
  HPS_PRICING[lc] = price;
  if (nameEl)  nameEl.value  = '';
  if (priceEl) priceEl.value = '';
  showAl('pricing-add-alert','&#10003; "'+name+'" added at \u20a6'+price.toLocaleString()+'/month.','s');
  loadAdminPricing();
}

function filterPricingTable(val) {
  var rows = document.querySelectorAll('#pricing-tbody tr');
  var v = val.toLowerCase();
  var shown = 0;
  rows.forEach(function(r){
    var show = r.textContent.toLowerCase().includes(v);
    r.style.display = show ? '' : 'none';
    if (show) shown++;
  });
  var c = document.getElementById('pricing-count');
  if (c) c.textContent = (val ? shown + ' matching of ' : '') + Object.keys(HPS_PRICING).length + ' subjects';
}

// Legacy stubs
function openMobSidebar(){}
function closeMobSidebar(){}


  // ═══════════════════════════════════════════════════════
  