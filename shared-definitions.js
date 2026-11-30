/* ═══════════════════════════════════════════════════════════════════════════
   shared-definitions.js — Interest Rate & Fee Definitions

   ONE implementation, reached from every module's menu.

   These two tables are owned by Shared Services, not by Loans and not by
   Accounts & Deposits:

     fee_definitions            what a fee IS
     interest_rate_definitions  the reference rates everything prices off

   Each module's menu entry opens the same screen with its scope pre-filtered,
   exactly as accprod and depprod already share accProdRenderList():

     feedef   -> scope = loan_product      (Loans)
     accfees  -> scope = account           (Accounts)
     depfees  -> scope = deposit           (Deposits)
     interestdef / accinterest / depinterest   -> one global rate registry

   Reference rates carry no scope at all: EURIBOR 3M is the same row whoever
   reads it. Per-product rate LADDERS are a different thing and already live
   on the product, in product_currency_interest_tiers.

   Depends on storage.js (CBStore) and on renderTable() plus the fee-* CSS in
   index.html. Degrades to in-memory when storage.js is absent.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

const SD_FEE_KEY  = 'shared.feeDefinitions';
const SD_RATE_KEY = 'shared.interestRates';

const SD_ENUM = {
  fee_scope:              [['loan_product','Loan product'],['account','Account'],['deposit','Deposit']],
  fee_trigger_type:       [['up_front','Up front'],['per_instalment','Per instalment'],
                           ['periodic','Periodic'],['event_based','Event based']],
  fee_calculation_method: [['fixed','Fixed amount'],['percentage','Percentage']],
  fee_base:               [['loan_amount','Loan amount'],['per_instalment','Per instalment'],
                           ['outstanding_balance','Outstanding balance'],['overdue_amount','Overdue amount'],
                           ['account_balance','Account balance'],['average_balance','Average balance'],
                           ['transaction_amount','Transaction amount'],['deposit_amount','Deposit amount']],
  lifecycle_status:       [['pending','Pending'],['active','Active'],['inactive','Inactive']],
  rate_category:          [['reference','Market reference'],['board','Board rate']],
  day_count_convention:   [['act_360','Actual/360'],['act_365','Actual/365'],
                           ['thirty_360','30/360'],['act_act','Actual/Actual']]
};

/* Which bases exist for which scope. This is the whole argument for one
   screen rather than three: the scope narrows the form instead of forking it. */
const SD_BASE_BY_SCOPE = {
  loan_product: ['loan_amount','per_instalment','outstanding_balance','overdue_amount'],
  account:      ['account_balance','average_balance','transaction_amount'],
  deposit:      ['deposit_amount','average_balance','transaction_amount']
};

const SD_CCY = ['EUR','USD','GBP','CHF'];

/* ── helpers ──────────────────────────────────────────────────────────────── */

const sdEsc  = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sdLbl  = (en, v) => { const f = (SD_ENUM[en] || []).find(x => x[0] === v); return f ? f[1] : (v || '—'); };
const sdOpts = (en, cur, blank, only) => (blank ? `<option value="">${blank}</option>` : '') +
  (SD_ENUM[en] || []).filter(([v]) => !only || only.indexOf(v) >= 0)
    .map(([v,l]) => `<option value="${v}" ${String(cur) === v ? 'selected' : ''}>${l}</option>`).join('');
const sdDate = v => { if (!v) return '—'; const p = String(v).split('-'); return p.length === 3 ? p[2]+'.'+p[1]+'.'+p[0] : v; };
const sdAmt  = v => (v === '' || v == null) ? '—' : Number(v).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
const sdPct  = v => (v === '' || v == null) ? '—' : Number(v).toFixed(3).replace(/0+$/,'').replace(/\.$/,'') + '%';
const sdToday = () => new Date().toISOString().slice(0,10);
const sdNextId = list => list.reduce((mx, x) => Math.max(mx, Number(x.id) || 0), 0) + 1;

/* ── data ─────────────────────────────────────────────────────────────────── */

function sdFees()  { return window.CBStore ? window.CBStore.get(SD_FEE_KEY,  sdSeedFees)
                                           : (window._sdFees  = window._sdFees  || sdSeedFees()); }
function sdRates() { return window.CBStore ? window.CBStore.get(SD_RATE_KEY, sdSeedRates)
                                           : (window._sdRates = window._sdRates || sdSeedRates()); }
function sdPersistFees()  { return window.CBStore ? window.CBStore.set(SD_FEE_KEY,  sdFees())  : false; }
function sdPersistRates() { return window.CBStore ? window.CBStore.set(SD_RATE_KEY, sdRates()) : false; }

function sdSeedFees() {
  const f = (id, code, name, ccy, scope, trigger, method, value, base, status) =>
    ({ id, code, name, ccy, scope, trigger, method, value, base: base || '',
       minAmount:'', maxAmount:'', validFrom:'2026-01-01', validTo:'', status: status || 'active' });
  return [
    f(1, 'ACC-MAINT-EUR', 'Monthly account maintenance',  'EUR', 'account',      'periodic',    'fixed',      '3.00',  'account_balance'),
    f(2, 'ACC-MAINT-USD', 'Monthly account maintenance',  'USD', 'account',      'periodic',    'fixed',      '4.00',  'account_balance'),
    f(3, 'ACC-MAINT-GBP', 'Monthly account maintenance',  'GBP', 'account',      'periodic',    'fixed',      '3.00',  'account_balance'),
    f(4, 'ACC-STMT-EUR',  'Paper statement',              'EUR', 'account',      'event_based', 'fixed',      '2.00',  'transaction_amount'),
    f(5, 'ACC-ODARR-EUR', 'Overdraft arrangement',        'EUR', 'account',      'up_front',    'percentage', '0.50',  'account_balance'),
    f(6, 'ACC-CLOSE-EUR', 'Account closure',              'EUR', 'account',      'event_based', 'fixed',      '5.00',  'account_balance'),
    f(7, 'SAV-XWDR-EUR',  'Excess withdrawal',            'EUR', 'account',      'event_based', 'fixed',      '1.50',  'transaction_amount'),
    f(8, 'DEP-CERT-EUR',  'Deposit certificate',          'EUR', 'deposit',      'event_based', 'fixed',      '10.00', 'deposit_amount'),
    f(9, 'DEP-BREAK-EUR', 'Early termination handling',   'EUR', 'deposit',      'event_based', 'fixed',      '15.00', 'deposit_amount'),
    f(10,'DEP-BREAK-USD', 'Early termination handling',   'USD', 'deposit',      'event_based', 'fixed',      '15.00', 'deposit_amount'),
    f(11,'LN-UPFRONT-BNPL','Upfront fee BNPL',            'EUR', 'loan_product', 'up_front',    'percentage', '2.00',  'loan_amount'),
    f(12,'LN-UPFRONT-MTG', 'Upfront fee mortgage loan',   'EUR', 'loan_product', 'up_front',    'percentage', '3.00',  'loan_amount', 'pending'),
    f(13,'LN-INST-HDL',    'Instalment handling fee',     'EUR', 'loan_product', 'per_instalment','fixed',    '100.00','per_instalment'),
    f(14,'LN-LATE-EUR',   'Late payment handling',        'EUR', 'loan_product', 'event_based', 'fixed',      '12.00', 'overdue_amount')
  ];
}

function sdSeedRates() {
  const r = (id, code, name, ccy, category, values) =>
    ({ id, code, name, ccy, category, dayCount:'act_360', status:'active', values });
  return [
    r(1,'EURIBOR-3M','EURIBOR 3M','EUR','reference',
      [{validFrom:'2026-01-01',rate:'2.450'},{validFrom:'2026-07-01',rate:'2.310'},{validFrom:'2026-11-01',rate:'2.180'}]),
    r(2,'EURIBOR-6M','EURIBOR 6M','EUR','reference',
      [{validFrom:'2026-01-01',rate:'2.520'},{validFrom:'2026-07-01',rate:'2.400'}]),
    r(3,'EURIBOR-12M','EURIBOR 12M','EUR','reference',
      [{validFrom:'2026-01-01',rate:'2.640'},{validFrom:'2026-07-01',rate:'2.510'}]),
    r(4,'ECB-DFR','ECB deposit facility rate','EUR','reference',
      [{validFrom:'2026-01-01',rate:'2.000'},{validFrom:'2026-09-01',rate:'1.750'}]),
    r(5,'SOFR','SOFR','USD','reference',[{validFrom:'2026-01-01',rate:'4.330'}]),
    r(6,'SONIA','SONIA','GBP','reference',[{validFrom:'2026-01-01',rate:'4.700'}]),
    r(7,'BOARD-SAV','Board rate — savings','EUR','board',
      [{validFrom:'2026-01-01',rate:'0.500'},{validFrom:'2026-06-01',rate:'0.750'}]),

    /* Deposit pricing. A board rate is the bank's own published rate, revised
       by a rate committee, so each one carries its history. */
    r(8, 'BOARD-SAV-PREM','Board rate — premium savings','EUR','board',
      [{validFrom:'2026-01-01',rate:'0.900'},{validFrom:'2026-06-01',rate:'1.150'},
       {validFrom:'2026-10-01',rate:'1.300'}]),
    r(9, 'BOARD-SAV-YOUTH','Board rate — youth savings','EUR','board',
      [{validFrom:'2026-01-01',rate:'2.000'},{validFrom:'2026-09-01',rate:'2.500'}]),
    r(10,'BOARD-CALL','Board rate — call deposit','EUR','board',
      [{validFrom:'2026-01-01',rate:'0.250'},{validFrom:'2026-07-01',rate:'0.350'}]),
    r(11,'BOARD-TD-1M','Board rate — term deposit 1M','EUR','board',
      [{validFrom:'2026-01-01',rate:'1.400'},{validFrom:'2026-07-01',rate:'1.550'}]),
    r(12,'BOARD-TD-3M','Board rate — term deposit 3M','EUR','board',
      [{validFrom:'2026-01-01',rate:'1.900'},{validFrom:'2026-07-01',rate:'2.050'},
       {validFrom:'2026-11-01',rate:'1.980'}]),
    r(13,'BOARD-TD-6M','Board rate — term deposit 6M','EUR','board',
      [{validFrom:'2026-01-01',rate:'2.200'},{validFrom:'2026-07-01',rate:'2.350'}]),
    r(14,'BOARD-TD-12M','Board rate — term deposit 12M','EUR','board',
      [{validFrom:'2026-01-01',rate:'2.550'},{validFrom:'2026-07-01',rate:'2.700'},
       {validFrom:'2026-11-01',rate:'2.640'}]),
    r(15,'BOARD-TD-24M','Board rate — term deposit 24M','EUR','board',
      [{validFrom:'2026-01-01',rate:'3.100'},{validFrom:'2026-07-01',rate:'3.050'}]),
    r(16,'BOARD-TD-12M-USD','Board rate — term deposit 12M','USD','board',
      [{validFrom:'2026-01-01',rate:'4.100'},{validFrom:'2026-08-01',rate:'3.900'}]),
    r(17,'BOARD-TD-PROMO','Board rate — promotional 13M','EUR','board',
      [{validFrom:'2026-09-01',rate:'3.400'}])
  ];
}

/* The value in force on a date — what the accrual engine resolves. */
function sdRateOn(rate, onDate) {
  const d = onDate || sdToday();
  const applicable = (rate.values || [])
    .filter(v => v.validFrom && v.validFrom <= d)
    .sort((a,b) => String(b.validFrom).localeCompare(String(a.validFrom)));
  return applicable.length ? applicable[0] : null;
}

/* ── css ──────────────────────────────────────────────────────────────────── */

function sdInjectCss() {
  if (document.getElementById('sd-css')) return;
  const st = document.createElement('style'); st.id = 'sd-css';
  st.textContent = `
  .sd-bar { display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin:0 0 14px; }
  .sd-filter { display:flex; gap:6px; flex-wrap:wrap; }
  .sd-filter button { border:1px solid var(--border); background:#fff; color:var(--text-main); border-radius:20px;
                      padding:6px 14px; font-size:12.5px; font-weight:500; cursor:pointer; font-family:inherit; }
  .sd-filter button.on { background:#6c3fc5; border-color:#6c3fc5; color:#fff; }
  .sd-filter .sd-n { opacity:.7; margin-left:4px; font-variant-numeric:tabular-nums; }
  .sd-note { background:#f5f3ff; border:1px solid #ddd6fe; color:#4c1d95; border-radius:8px;
             padding:11px 14px; font-size:12.5px; line-height:1.55; margin:0 0 14px; }
  .sd-note b { font-weight:600; }
  .sd-mono { font-family:ui-monospace,'SF Mono',Menlo,monospace; font-size:11.5px; }
  .sd-muted { color:var(--text-muted,#6b7280); }
  .sd-scope { display:inline-block; font-size:11px; font-weight:600; padding:2px 9px; border-radius:20px; white-space:nowrap; }
  .sd-scope.loan_product { background:#eeedfe; color:#3f3a7a; }
  .sd-scope.account      { background:#e6f1fb; color:#0c447c; }
  .sd-scope.deposit      { background:#e1f5ee; color:#085041; }
  .sd-panel { border:1px solid var(--border); border-radius:10px; margin-top:14px; background:#fff; overflow:hidden; }
  .sd-panel-h { padding:13px 18px; border-bottom:1px solid var(--border); background:#fafafa;
                display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  .sd-panel-h h4 { margin:0; font-size:13.5px; font-weight:600; }
  .sd-panel-h .sp { margin-left:auto; display:flex; gap:8px; }
  .sd-body { padding:18px; }
  .sd-g3 { display:grid; grid-template-columns:repeat(3,1fr); gap:14px 16px; }
  .sd-g3 .full { grid-column:1/-1; }
  @media (max-width:900px) { .sd-g3 { grid-template-columns:1fr; } }
  .sd-err:not(:empty) { color:#c0392b; font-size:12.5px; font-weight:500; padding:0 18px 12px; }
  .sd-btn { border:1px solid var(--border); background:#fff; color:var(--text-main); border-radius:6px;
            padding:6px 13px; font-size:12.5px; font-weight:500; cursor:pointer; font-family:inherit; }
  .sd-btn.pri { background:#6c3fc5; border-color:#6c3fc5; color:#fff; }
  .sd-btn.del { color:#c0392b; border-color:#f5b7b1; background:#fde8e8; }
  .sd-vals { width:100%; border-collapse:collapse; margin-top:6px; }
  .sd-vals th { text-align:left; font-size:10.5px; text-transform:uppercase; letter-spacing:.05em;
                color:var(--text-muted,#6b7280); padding:6px 8px; border-bottom:1px solid var(--border); }
  .sd-vals td { padding:5px 8px; border-bottom:1px solid #f1f1f4; }
  .sd-vals input { width:100%; border:1px solid var(--border); border-radius:5px; padding:5px 7px;
                   font-family:ui-monospace,Menlo,monospace; font-size:11.5px; }
  .sd-cur { font-weight:600; color:#15803d; }`;
  document.head.appendChild(st);
}

/* ── entry point ──────────────────────────────────────────────────────────── */

const SD_FEE_SECTIONS  = { feedef:'loan_product', accfees:'account', depfees:'deposit' };
const SD_RATE_SECTIONS = ['interestdef','accinterest','depinterest'];

function renderSharedDefsContent(containerId, mod, section, title, subtitle) {
  sdInjectCss();
  if (Object.prototype.hasOwnProperty.call(SD_FEE_SECTIONS, section)) {
    if (window._sdScopeSec !== section) {          // the deep link presets the filter
      window._sdScope = SD_FEE_SECTIONS[section];
      window._sdScopeSec = section;
    }
    window._sdEdit = null;
    sdRenderFees(containerId, mod, section);
  } else if (SD_RATE_SECTIONS.indexOf(section) >= 0) {
    window._sdEdit = null;
    sdRenderRates(containerId, mod, section);
  }
}

/* ── FEES ─────────────────────────────────────────────────────────────────── */

function sdRenderFees(containerId, mod, section) {
  const el = document.getElementById(containerId);
  if (!el) return;
  sdInjectCss();

  const all   = sdFees();
  const scope = window._sdScope || 'all';
  const rows  = all.filter(f => scope === 'all' || f.scope === scope);
  const count = sc => all.filter(f => sc === 'all' || f.scope === sc).length;
  const tabs  = [['all','All scopes']].concat(SD_ENUM.fee_scope);

  const rowsHtml = rows.map(f => `
    <tr>
      <td>${f.id}</td>
      <td class="sd-mono">${sdEsc(f.code)}</td>
      <td style="font-weight:500">${sdEsc(f.name)}</td>
      <td><span class="sd-scope ${sdEsc(f.scope)}">${sdLbl('fee_scope', f.scope)}</span></td>
      <td>${sdLbl('fee_trigger_type', f.trigger)}</td>
      <td>${sdLbl('fee_base', f.base)}</td>
      <td>${sdLbl('fee_calculation_method', f.method)}</td>
      <td class="sd-mono">${f.method === 'percentage' ? sdPct(f.value) : sdAmt(f.value) + ' ' + sdEsc(f.ccy)}</td>
      <td>${f.status === 'active' ? '<span class="fee-status-active">Active</span>'
                                  : `<span class="fee-status-inactive">${sdLbl('lifecycle_status', f.status)}</span>`}</td>
      <td>
        <div class="fee-actions">
          <button class="fee-btn-edit" data-sd-fee="${f.id}">Edit</button>
          <button class="fee-btn-delete" data-sd-fee-del="${f.id}"
                  style="background:#fde8e8;color:#c0392b;border-color:#f5b7b1;">Delete</button>
        </div>
      </td>
    </tr>`).join('');

  el.innerHTML = `
    <div class="fee-page-header">
      <div>
        <div class="fee-page-title">Fee Definitions</div>
        <div class="fee-page-sub">What a fee is. One catalog for loans, accounts and deposits — the scope says where it may be used</div>
      </div>
      <button class="btn-create-fee" id="sd-fee-new">+ Add Fee</button>
    </div>
    <div class="sd-note">
      <b>Owned by Shared Services.</b> This is the same catalog whichever module you reach it from — the menu you
      came in by only presets the scope filter. Products never define a fee; they map to one from here, through
      <span class="sd-mono">product_currency_fees</span>. Edit a definition and it changes everywhere it is mapped.
    </div>
    <div class="sd-bar">
      <div class="sd-filter">
        ${tabs.map(([k,l]) => `<button data-sd-scope="${k}" class="${scope===k?'on':''}">${l}<span class="sd-n">${count(k)}</span></button>`).join('')}
      </div>
    </div>
    ${renderTable(['ID','Code','Name','Scope','Trigger','Base','Method','Value','Status','Actions'],
                  rowsHtml, rows.length, {wrapStyle:'margin-top:0;'})}
    <div id="sd-editor"></div>`;

  el.querySelectorAll('[data-sd-scope]').forEach(b => b.addEventListener('click', () => {
    window._sdScope = b.dataset.sdScope; window._sdEdit = null;
    sdRenderFees(containerId, mod, section);
  }));
  el.querySelector('#sd-fee-new').addEventListener('click', () => {
    const sc = (window._sdScope && window._sdScope !== 'all') ? window._sdScope : 'account';
    window._sdEdit = { id:null, code:'', name:'', ccy:'EUR', scope:sc, trigger:'periodic',
                       method:'fixed', value:'', base:SD_BASE_BY_SCOPE[sc][0],
                       minAmount:'', maxAmount:'', validFrom:sdToday(), validTo:'', status:'pending' };
    sdFeeEditor(containerId, mod, section);
  });
  el.querySelectorAll('[data-sd-fee]').forEach(b => b.addEventListener('click', () => {
    const f = sdFees().find(x => String(x.id) === b.dataset.sdFee);
    if (f) { window._sdEdit = JSON.parse(JSON.stringify(f)); sdFeeEditor(containerId, mod, section); }
  }));
  el.querySelectorAll('[data-sd-fee-del]').forEach(b => b.addEventListener('click', () => {
    if (!b.classList.contains('arm')) { b.classList.add('arm'); b.textContent = 'Confirm'; return; }
    const id = Number(b.dataset.sdFeeDel);
    const list = sdFees(); const i = list.findIndex(x => Number(x.id) === id);
    if (i >= 0) { list.splice(i, 1); sdPersistFees(); }
    window._sdEdit = null;
    sdRenderFees(containerId, mod, section);
  }));

  if (window._sdEdit) sdFeeEditor(containerId, mod, section);
}

function sdFeeEditor(containerId, mod, section) {
  const host = document.querySelector('#sd-editor');
  if (!host) return;
  const F = window._sdEdit;
  if (!F) { host.innerHTML = ''; return; }
  const isNew = F.id == null;
  const bases = SD_BASE_BY_SCOPE[F.scope] || [];

  host.innerHTML = `
    <div class="sd-panel">
      <div class="sd-panel-h">
        <h4>${isNew ? 'New fee definition' : 'Edit — ' + sdEsc(F.code)}</h4>
        <span class="sd-mono sd-muted">fee_definitions</span>
        <div class="sp">
          <button class="sd-btn pri" id="sd-fee-save">${isNew ? 'Create' : 'Save'}</button>
          <button class="sd-btn" id="sd-fee-cancel">Cancel</button>
        </div>
      </div>
      <div class="sd-body">
        <div class="sd-g3">
          <div class="fee-form-field"><label class="fee-form-label">Fee code</label>
            <input class="fee-form-input sd-mono" data-f="code" value="${sdEsc(F.code)}" placeholder="ACC-MAINT-EUR"/></div>
          <div class="fee-form-field" style="grid-column:span 2"><label class="fee-form-label">Name</label>
            <input class="fee-form-input" data-f="name" value="${sdEsc(F.name)}" placeholder="Monthly account maintenance"/></div>

          <div class="fee-form-field"><label class="fee-form-label">Scope</label>
            <div class="fee-select-wrap"><select class="fee-form-select" data-f="scope" data-re="1">${sdOpts('fee_scope', F.scope)}</select></div></div>
          <div class="fee-form-field"><label class="fee-form-label">Trigger</label>
            <div class="fee-select-wrap"><select class="fee-form-select" data-f="trigger">${sdOpts('fee_trigger_type', F.trigger)}</select></div></div>
          <div class="fee-form-field"><label class="fee-form-label">Base</label>
            <div class="fee-select-wrap"><select class="fee-form-select" data-f="base">${sdOpts('fee_base', F.base, '— none —', bases)}</select></div>
            <div class="sd-muted" style="font-size:11px;margin-top:4px">Only the bases that exist for a ${sdLbl('fee_scope', F.scope).toLowerCase()} are offered.</div></div>

          <div class="fee-form-field"><label class="fee-form-label">Calculation method</label>
            <div class="fee-select-wrap"><select class="fee-form-select" data-f="method" data-re="1">${sdOpts('fee_calculation_method', F.method)}</select></div></div>
          <div class="fee-form-field"><label class="fee-form-label">${F.method === 'percentage' ? 'Percentage (%)' : 'Amount'}</label>
            <input class="fee-form-input" type="number" step="0.001" data-f="value" value="${sdEsc(F.value)}"/></div>
          <div class="fee-form-field"><label class="fee-form-label">Currency</label>
            <div class="fee-select-wrap"><select class="fee-form-select" data-f="ccy">
              ${SD_CCY.map(c => `<option value="${c}" ${F.ccy===c?'selected':''}>${c}</option>`).join('')}</select></div></div>

          ${F.method === 'percentage' ? `
          <div class="fee-form-field"><label class="fee-form-label">Minimum amount</label>
            <input class="fee-form-input" type="number" step="0.01" data-f="minAmount" value="${sdEsc(F.minAmount)}"/></div>
          <div class="fee-form-field"><label class="fee-form-label">Maximum amount</label>
            <input class="fee-form-input" type="number" step="0.01" data-f="maxAmount" value="${sdEsc(F.maxAmount)}"/></div>
          <div class="fee-form-field"><div class="sd-muted" style="font-size:11.5px;padding-top:24px">
            Caps on a percentage fee. Leave empty for uncapped.</div></div>` : ''}

          <div class="fee-form-field"><label class="fee-form-label">Valid from</label>
            <input class="fee-form-input" type="date" data-f="validFrom" value="${sdEsc(F.validFrom)}"/></div>
          <div class="fee-form-field"><label class="fee-form-label">Valid to</label>
            <input class="fee-form-input" type="date" data-f="validTo" value="${sdEsc(F.validTo)}"/></div>
          <div class="fee-form-field"><label class="fee-form-label">Status</label>
            <div class="fee-select-wrap"><select class="fee-form-select" data-f="status">${sdOpts('lifecycle_status', F.status)}</select></div></div>
        </div>
      </div>
      <div class="sd-err" id="sd-fee-err"></div>
    </div>`;

  host.querySelectorAll('[data-f]').forEach(inp => inp.addEventListener('change', () => {
    const k = inp.getAttribute('data-f');
    F[k] = inp.value;
    if (k === 'scope') F.base = (SD_BASE_BY_SCOPE[F.scope] || [''])[0];
    if (inp.getAttribute('data-re')) sdFeeEditor(containerId, mod, section);
  }));
  host.querySelector('#sd-fee-cancel').addEventListener('click', () => {
    window._sdEdit = null; sdRenderFees(containerId, mod, section);
  });
  host.querySelector('#sd-fee-save').addEventListener('click', () => {
    const err = sdValidateFee(F);
    if (err) { host.querySelector('#sd-fee-err').textContent = err; return; }
    const list = sdFees();
    if (F.id == null) { F.id = sdNextId(list); list.push(F); }
    else { const i = list.findIndex(x => Number(x.id) === Number(F.id)); if (i >= 0) list[i] = F; }
    sdPersistFees();
    window._sdEdit = null;
    sdRenderFees(containerId, mod, section);
  });
}

function sdValidateFee(F) {
  if (!String(F.code).trim()) return 'Fee code is required.';
  if (!String(F.name).trim()) return 'Name is required.';
  if (sdFees().some(x => x.code === String(F.code).trim() && Number(x.id) !== Number(F.id)))
    return 'That fee code is already used.';
  if (F.value === '' || F.value == null) return 'Enter the fee value.';
  if (Number(F.value) < 0) return 'The fee value cannot be negative.';
  if (F.method === 'percentage' && Number(F.value) > 100) return 'A percentage fee cannot exceed 100%.';
  if (F.method === 'fixed' && !F.ccy) return 'A fixed-amount fee must name its currency.';
  if (F.minAmount !== '' && F.maxAmount !== '' && Number(F.minAmount) > Number(F.maxAmount))
    return 'The minimum amount cannot exceed the maximum.';
  if (F.validTo && F.validFrom && F.validTo <= F.validFrom) return 'Valid to must be after valid from.';
  if (F.base && (SD_BASE_BY_SCOPE[F.scope] || []).indexOf(F.base) < 0)
    return 'That base does not apply to this scope.';
  return null;
}

/* ── INTEREST RATES ───────────────────────────────────────────────────────── */

function sdRenderRates(containerId, mod, section) {
  const el = document.getElementById(containerId);
  if (!el) return;
  sdInjectCss();

  const rows = sdRates();
  const rowsHtml = rows.map(r => {
    const cur = sdRateOn(r);
    return `
    <tr>
      <td>${r.id}</td>
      <td class="sd-mono">${sdEsc(r.code)}</td>
      <td style="font-weight:500">${sdEsc(r.name)}</td>
      <td class="sd-mono">${sdEsc(r.ccy)}</td>
      <td>${sdLbl('rate_category', r.category)}</td>
      <td>${sdLbl('day_count_convention', r.dayCount)}</td>
      <td class="sd-mono sd-cur">${cur ? sdPct(cur.rate) : '—'}</td>
      <td class="sd-mono sd-muted">${cur ? sdDate(cur.validFrom) : '—'}</td>
      <td class="sd-mono">${(r.values || []).length}</td>
      <td>${r.status === 'active' ? '<span class="fee-status-active">Active</span>'
                                  : `<span class="fee-status-inactive">${sdLbl('lifecycle_status', r.status)}</span>`}</td>
      <td><div class="fee-actions">
        <button class="fee-btn-edit" data-sd-rate="${r.id}">Edit</button>
        <button class="fee-btn-delete" data-sd-rate-del="${r.id}"
                style="background:#fde8e8;color:#c0392b;border-color:#f5b7b1;">Delete</button>
      </div></td>
    </tr>`;
  }).join('');

  el.innerHTML = `
    <div class="fee-page-header">
      <div>
        <div class="fee-page-title">Interest Rate Definitions</div>
        <div class="fee-page-sub">The reference rates every module prices off, each with its dated history</div>
      </div>
      <button class="btn-create-fee" id="sd-rate-new">+ Add Rate</button>
    </div>
    <div class="sd-note">
      <b>No scope, by design.</b> EURIBOR 3M is the same row whether a loan or a savings account references it,
      so there is one registry and no per-module copy. A rate carries a <b>dated history</b>: the accrual engine
      resolves the value in force on the accrual date, which is what lets a variable rate reprice without anyone
      editing a product.<br>
      Per-product rate <b>ladders</b> are a different thing and are not here — amount &times; tenor bands live on
      the product, in <span class="sd-mono">product_currency_interest_tiers</span>.
    </div>
    ${renderTable(['ID','Code','Name','Ccy','Category','Day count','Current rate','In force since','Versions','Status','Actions'],
                  rowsHtml, rows.length, {wrapStyle:'margin-top:0;'})}
    <div id="sd-editor"></div>`;

  el.querySelector('#sd-rate-new').addEventListener('click', () => {
    window._sdEdit = { id:null, code:'', name:'', ccy:'EUR', category:'reference',
                       dayCount:'act_360', status:'pending', values:[{validFrom:sdToday(), rate:''}] };
    sdRateEditor(containerId, mod, section);
  });
  el.querySelectorAll('[data-sd-rate]').forEach(b => b.addEventListener('click', () => {
    const r = sdRates().find(x => String(x.id) === b.dataset.sdRate);
    if (r) { window._sdEdit = JSON.parse(JSON.stringify(r)); sdRateEditor(containerId, mod, section); }
  }));
  el.querySelectorAll('[data-sd-rate-del]').forEach(b => b.addEventListener('click', () => {
    if (!b.classList.contains('arm')) { b.classList.add('arm'); b.textContent = 'Confirm'; return; }
    const id = Number(b.dataset.sdRateDel);
    const list = sdRates(); const i = list.findIndex(x => Number(x.id) === id);
    if (i >= 0) { list.splice(i, 1); sdPersistRates(); }
    window._sdEdit = null;
    sdRenderRates(containerId, mod, section);
  }));

  if (window._sdEdit) sdRateEditor(containerId, mod, section);
}

function sdRateEditor(containerId, mod, section) {
  const host = document.querySelector('#sd-editor');
  if (!host) return;
  const R = window._sdEdit;
  if (!R) { host.innerHTML = ''; return; }
  const isNew = R.id == null;
  const vals = (R.values || []).slice().sort((a,b) => String(a.validFrom).localeCompare(String(b.validFrom)));
  const cur  = sdRateOn(R);

  host.innerHTML = `
    <div class="sd-panel">
      <div class="sd-panel-h">
        <h4>${isNew ? 'New interest rate' : 'Edit — ' + sdEsc(R.code)}</h4>
        <span class="sd-mono sd-muted">interest_rate_definitions</span>
        <div class="sp">
          <button class="sd-btn pri" id="sd-rate-save">${isNew ? 'Create' : 'Save'}</button>
          <button class="sd-btn" id="sd-rate-cancel">Cancel</button>
        </div>
      </div>
      <div class="sd-body">
        <div class="sd-g3">
          <div class="fee-form-field"><label class="fee-form-label">Rate code</label>
            <input class="fee-form-input sd-mono" data-r="code" value="${sdEsc(R.code)}" placeholder="EURIBOR-3M"/></div>
          <div class="fee-form-field" style="grid-column:span 2"><label class="fee-form-label">Name</label>
            <input class="fee-form-input" data-r="name" value="${sdEsc(R.name)}" placeholder="EURIBOR 3M"/></div>
          <div class="fee-form-field"><label class="fee-form-label">Currency</label>
            <div class="fee-select-wrap"><select class="fee-form-select" data-r="ccy">
              ${SD_CCY.map(c => `<option value="${c}" ${R.ccy===c?'selected':''}>${c}</option>`).join('')}</select></div></div>
          <div class="fee-form-field"><label class="fee-form-label">Category</label>
            <div class="fee-select-wrap"><select class="fee-form-select" data-r="category">${sdOpts('rate_category', R.category)}</select></div>
            <div class="sd-muted" style="font-size:11px;margin-top:4px">A market reference moves on its own; a board rate moves when you say so.</div></div>
          <div class="fee-form-field"><label class="fee-form-label">Day count</label>
            <div class="fee-select-wrap"><select class="fee-form-select" data-r="dayCount">${sdOpts('day_count_convention', R.dayCount)}</select></div></div>
          <div class="fee-form-field"><label class="fee-form-label">Status</label>
            <div class="fee-select-wrap"><select class="fee-form-select" data-r="status">${sdOpts('lifecycle_status', R.status)}</select></div></div>
        </div>

        <h5 style="margin:20px 0 4px;font-size:12.5px">Rate history</h5>
        <div class="sd-muted" style="font-size:11.5px;margin-bottom:6px">
          The engine resolves the row whose <span class="sd-mono">valid from</span> is the latest on or before the
          accrual date. Today that is <b>${cur ? sdPct(cur.rate) + ' (from ' + sdDate(cur.validFrom) + ')' : 'nothing — no version is in force yet'}</b>.
        </div>
        <table class="sd-vals">
          <thead><tr><th style="width:190px">Valid from</th><th style="width:150px">Rate (%)</th><th></th></tr></thead>
          <tbody>
            ${vals.map((v,i) => `
            <tr>
              <td><input type="date" data-rv="${i}" data-rvf="validFrom" value="${sdEsc(v.validFrom)}"/></td>
              <td><input type="number" step="0.001" data-rv="${i}" data-rvf="rate" value="${sdEsc(v.rate)}"/></td>
              <td style="text-align:right">
                ${cur && cur.validFrom === v.validFrom ? '<span class="sd-cur" style="font-size:11px;margin-right:8px">in force</span>' : ''}
                <button class="sd-btn del" data-rv-del="${i}" style="padding:3px 9px;font-size:11.5px">Remove</button></td>
            </tr>`).join('') || '<tr><td colspan="3" class="sd-muted" style="padding:8px">No versions yet.</td></tr>'}
          </tbody>
        </table>
        <button class="sd-btn" id="sd-rate-addval" style="margin-top:8px">+ Add version</button>
      </div>
      <div class="sd-err" id="sd-rate-err"></div>
    </div>`;

  host.querySelectorAll('[data-r]').forEach(inp => inp.addEventListener('change', () => {
    R[inp.getAttribute('data-r')] = inp.value;
  }));
  host.querySelectorAll('[data-rv]').forEach(inp => inp.addEventListener('change', () => {
    const i = Number(inp.getAttribute('data-rv'));
    const sorted = (R.values || []).slice().sort((a,b) => String(a.validFrom).localeCompare(String(b.validFrom)));
    sorted[i][inp.getAttribute('data-rvf')] = inp.value;
    R.values = sorted;
    sdRateEditor(containerId, mod, section);
  }));
  host.querySelectorAll('[data-rv-del]').forEach(b => b.addEventListener('click', () => {
    const i = Number(b.getAttribute('data-rv-del'));
    const sorted = (R.values || []).slice().sort((a,b) => String(a.validFrom).localeCompare(String(b.validFrom)));
    sorted.splice(i, 1); R.values = sorted;
    sdRateEditor(containerId, mod, section);
  }));
  host.querySelector('#sd-rate-addval').addEventListener('click', () => {
    R.values = (R.values || []).concat([{ validFrom: sdToday(), rate: '' }]);
    sdRateEditor(containerId, mod, section);
  });
  host.querySelector('#sd-rate-cancel').addEventListener('click', () => {
    window._sdEdit = null; sdRenderRates(containerId, mod, section);
  });
  host.querySelector('#sd-rate-save').addEventListener('click', () => {
    const err = sdValidateRate(R);
    if (err) { host.querySelector('#sd-rate-err').textContent = err; return; }
    const list = sdRates();
    if (R.id == null) { R.id = sdNextId(list); list.push(R); }
    else { const i = list.findIndex(x => Number(x.id) === Number(R.id)); if (i >= 0) list[i] = R; }
    sdPersistRates();
    window._sdEdit = null;
    sdRenderRates(containerId, mod, section);
  });
}

function sdValidateRate(R) {
  if (!String(R.code).trim()) return 'Rate code is required.';
  if (!String(R.name).trim()) return 'Name is required.';
  if (sdRates().some(x => x.code === String(R.code).trim() && Number(x.id) !== Number(R.id)))
    return 'That rate code is already used.';
  const vals = R.values || [];
  if (!vals.length) return 'A rate needs at least one dated version.';
  const seen = {};
  for (let i = 0; i < vals.length; i++) {
    const v = vals[i];
    if (!v.validFrom) return 'Every version needs a valid-from date.';
    if (v.rate === '' || v.rate == null) return 'Every version needs a rate.';
    if (seen[v.validFrom]) return 'Two versions share the same valid-from date (' + sdDate(v.validFrom) + ').';
    seen[v.validFrom] = 1;
  }
  return null;
}

/* ── read by other modules ────────────────────────────────────────────────── */
/* accounts.js calls these so the product form offers exactly what is defined
   here rather than keeping its own private copy. */

window.sdFeesForScope = function (scope, ccy) {
  return sdFees().filter(f => f.status !== 'inactive'
    && (!scope || f.scope === scope)
    && (!ccy || f.method === 'percentage' || f.ccy === ccy));
};
window.sdRateList = function () {
  return sdRates().filter(r => r.status !== 'inactive').map(r => ({ id: r.id, name: r.name }));
};

window.renderSharedDefsContent = renderSharedDefsContent;
window.sdRenderFees  = sdRenderFees;
window.sdRenderRates = sdRenderRates;
window.sdFees  = sdFees;
window.sdRates = sdRates;
window.sdRateOn = sdRateOn;
