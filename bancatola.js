/* ═══════════════════════════════════════════════════════════════════════════
   bancatola.js — Bancatola, a standalone app shell

   Opened from the Bancatola card on the suite home page. It takes over the
   viewport with its own chrome rather than rendering inside the CoreBanking
   Suite shell, because it is a separate product identity.

   THEMES
     Ember  (dark)   #0E1A2B chrome · #11161F body · #1A2A42 cards
     Peach  (light)  #FFFFFF chrome · #FFF6EE body · #FFFFFF cards
   One accent, #FF7A00, in both. On the light theme orange type drops to
   #B84A00, because #FF7A00 on a peach ground is 2.5:1 and fails. Every
   colour is a CSS variable scoped to #bt-app, so nothing here can leak into
   the rest of the suite.

   SCREENS BUILT
     bt-products   Account Product Definition
     bt-accounts   Open Accounts — the register, and the form that opens one
   Every other menu entry renders an honest placeholder.

   DATA
     Products come from CBStore under 'accounts.products', the same key the
     Accounts & Deposits module uses, so the two front ends show one catalog.
     Accounts live under 'bancatola.accounts'. Both persist; see storage.js.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {

const BT_ACC_KEY  = 'bancatola.accounts';
const BT_PROD_KEY = 'accounts.products';          // shared with accounts.js
const BT_THEME_LS = 'bancatola.theme';

/* ── menu ────────────────────────────────────────────────────────────────── */

const BT_MENU = [
  { group: null, items: [
    { id:'bt-dashboard', label:'Dashboard' } ] },
  { group: 'Banking', items: [
    { id:'bt-customers', label:'Customers' },
    { id:'bt-accounts',  label:'Accounts',  built:true },
    { id:'bt-deposits',  label:'Deposits' },
    { id:'bt-payments',  label:'Payments' },
    { id:'bt-cards',     label:'Cards' } ] },
  { group: 'Lending', items: [
    { id:'bt-loans',     label:'Loans' },
    { id:'bt-decision',  label:'Decisioning' } ] },
  { group: 'Back office', items: [
    { id:'bt-products',  label:'Product definition', built:true },
    { id:'bt-fees',      label:'Fees & rates' },
    { id:'bt-accounting',label:'Accounting' } ] },
  { group: 'Operations', items: [
    { id:'bt-jobs',      label:'Batch jobs' },
    { id:'bt-recon',     label:'Reconciliation' },
    { id:'bt-audit',     label:'Audit log' } ] },
  { group: 'Settings', items: [
    { id:'bt-org',       label:'Organisation' },
    { id:'bt-users',     label:'Users & roles' },
    { id:'bt-api',       label:'API keys' } ] }
];

const BT_TITLES = {
  'bt-products': ['Account Product Definition', 'One catalog for current, savings and term deposit products'],
  'bt-accounts': ['Open Accounts', 'The account register, and opening a new one']
};

/* ── state ───────────────────────────────────────────────────────────────── */

const BT = { section:'bt-products', theme:'dark', opening:false, draft:null, filter:'all' };

/* ── helpers ─────────────────────────────────────────────────────────────── */

const btEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const btAmt = (v, c) => (v === '' || v == null) ? '—'
  : Number(v).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2}) + (c ? ' ' + c : '');
const btPct = v => (v === '' || v == null) ? '—'
  : Number(v).toFixed(2).replace(/0$/,'').replace(/\.$/,'') + '%';
const btDate = v => { if (!v) return '—'; const p = String(v).split('-');
  return p.length === 3 ? p[2]+'.'+p[1]+'.'+p[0] : v; };
const btToday = () => new Date().toISOString().slice(0,10);
const btHuman = v => v == null ? '' : String(v).replace(/_/g,' ').replace(/^./, c => c.toUpperCase());

function btStore(key, seed) {
  return window.CBStore ? window.CBStore.get(key, seed)
                        : (window['_bt_' + key] = window['_bt_' + key] || seed());
}
function btSave(key, val) { return window.CBStore ? window.CBStore.set(key, val) : false; }

const btProducts = () => btStore(BT_PROD_KEY, btSeedProducts);
const btAccounts = () => btStore(BT_ACC_KEY,  btSeedAccounts);

/* ── seeds ───────────────────────────────────────────────────────────────── */
/* Shape-compatible with accounts.js, so whichever front end seeds first the
   other reads the same rows. */

function btSeedProducts() {
  const ccy = o => Object.assign({
    currency:'EUR', creditType:'fixed', creditRate:'', creditRefId:'', creditMargin:'',
    hasChart:false, tierTreatment:'whole_balance', tiers:[],
    debitType:'fixed', debitRate:'', debitRefId:'',
    excessType:'fixed', excessRate:'', excessRefId:'',
    minOpening:'0.00', minBalance:'0.00', maxBalance:'', defDeposit:'', maxOverdraft:'',
    minTerm:'', maxTerm:'', defTerm:'', validFrom:'2026-01-01', validTo:'', status:'active', fees:[]
  }, o);
  const base = o => Object.assign({
    categoryId:1, initialState:'pending', jointAllowed:true, validFrom:'2026-01-01', validTo:'',
    status:'active', description:'', customerTypes:['individual'],
    interestBearing:true, calcMethod:'act_365', calcFreq:'daily', accrualPostFreq:'daily',
    capFreq:'monthly', interestTiming:'end_of_period', accountingMethod:'accrual',
    rounding:'round_to_nearest', nwdAdj:'no_adjustment', whtApplicable:false, taxDefId:'', dgsEligible:true,
    acc:{ interestBalanceBasis:'daily_closing_balance', overdraftAllowed:false, debitInterest:false,
          ibanRequired:true, statementFreq:'monthly', dormancyDays:'730', closureNoticeDays:'30' },
    dep:{ minTerm:'', maxTerm:'', defTerm:'', renewalAllowed:false, renewalType:'none',
          partialWithdrawal:false, earlyWithdrawal:false, penaltyId:'' },
    audit:{ createdAt:'15.01.2026 09:12', createdBy:'m.horvat', updatedAt:'02.11.2026 14:40', updatedBy:'s.stanic' }
  }, o);
  return [
    base({ id:1, code:'CA-STD-001', name:'Standard Current Account', accountType:'current',
      interestBearing:false, capFreq:'',
      acc:{ interestBalanceBasis:'daily_closing_balance', overdraftAllowed:true, debitInterest:true,
            ibanRequired:true, statementFreq:'monthly', dormancyDays:'730', closureNoticeDays:'30' },
      currencies:[ ccy({ currency:'EUR', debitRate:'9.50', excessRate:'14.00', maxOverdraft:'5000.00' }) ] }),
    base({ id:2, code:'CA-PREM-001', name:'Premium Current Account', accountType:'current',
      acc:{ interestBalanceBasis:'daily_closing_balance', overdraftAllowed:true, debitInterest:true,
            ibanRequired:true, statementFreq:'on_demand', dormancyDays:'730', closureNoticeDays:'30' },
      currencies:[ ccy({ currency:'EUR', creditRate:'0.10', debitRate:'7.90', excessRate:'12.50',
                         minOpening:'500.00', maxOverdraft:'15000.00' }) ] }),
    base({ id:3, code:'SA-STD-001', name:'Standard Savings Account', accountType:'savings', capFreq:'quarterly',
      whtApplicable:true, taxDefId:'1',
      acc:{ interestBalanceBasis:'minimum_period_balance', overdraftAllowed:false, debitInterest:false,
            ibanRequired:false, statementFreq:'quarterly', dormancyDays:'730', closureNoticeDays:'' },
      currencies:[ ccy({ currency:'EUR', hasChart:true, tierTreatment:'banded', minOpening:'50.00',
        tiers:[ {order:1, from:'0', to:'10000', rate:'0.75'},
                {order:2, from:'10000', to:'100000', rate:'1.40'},
                {order:3, from:'100000', to:'', rate:'2.10'} ] }) ] }),
    base({ id:4, code:'TD-STD-001', name:'Standard Term Deposit', accountType:'term_deposit',
      capFreq:'at_maturity', whtApplicable:true, taxDefId:'1',
      acc:{ interestBalanceBasis:'', overdraftAllowed:false, debitInterest:false, ibanRequired:false,
            statementFreq:'none', dormancyDays:'', closureNoticeDays:'' },
      dep:{ minTerm:'90', maxTerm:'1095', defTerm:'365', renewalAllowed:true, renewalType:'principal_only',
            partialWithdrawal:false, earlyWithdrawal:true, penaltyId:'1' },
      currencies:[ ccy({ currency:'EUR', hasChart:true, tierTreatment:'whole_balance',
        minOpening:'1000.00', defDeposit:'5000.00', minTerm:'90', maxTerm:'1095', defTerm:'365',
        tiers:[ {order:1, from:'0', to:'50000', fromTerm:'90',  toTerm:'364',  rate:'1.90'},
                {order:2, from:'50000', to:'',  fromTerm:'90',  toTerm:'364',  rate:'2.40'},
                {order:3, from:'0', to:'50000', fromTerm:'365', toTerm:'1095', rate:'2.55'},
                {order:4, from:'50000', to:'',  fromTerm:'365', toTerm:'1095', rate:'3.10'} ] }) ] })
  ];
}

function btSeedAccounts() {
  const a = (id, no, iban, productId, ccy, name, type, status, opened, booked, od) =>
    ({ id, accountNumber:no, iban, productId, currency:ccy, customerName:name, customerType:type,
       status, openedDate:opened, bookedBalance:booked, overdraftLimit:od || 0,
       lastActivity:opened });
  return [
    a(1,'1000000011','HR1723600001000000011',1,'EUR','Ivana Marković','individual','active','2026-02-14',1842.55,1500),
    a(2,'1000000029','HR1723600001000000029',2,'EUR','Luka Novak','individual','active','2026-03-02',14320.00,5000),
    a(3,'1000000037','HR1723600001000000037',1,'EUR','Petra Horvat','individual','active','2026-04-21',-430.18,1000),
    a(4,'1000000045','HR1723600001000000045',3,'EUR','Marko Babić','individual','active','2026-05-09',26750.40,0),
    a(5,'1000000053','HR1723600001000000053',2,'EUR','Sideros d.o.o.','sme','active','2026-06-17',88210.95,15000),
    a(6,'1000000061','HR1723600001000000061',1,'EUR','Ana Kovačević','individual','active','2025-11-30',-1210.00,1000),
    a(7,'1000000079','HR1723600001000000079',3,'EUR','Josip Jurić','individual','active','2026-08-05',4100.00,0),
    a(8,'1000000087','HR1723600001000000087',4,'EUR','Maja Vuković','individual','pending','2026-11-20',0.00,0)
  ];
}

/* ── derived ─────────────────────────────────────────────────────────────── */

const btProduct = id => btProducts().find(p => String(p.id) === String(id)) || null;

function btAvailable(acc) {
  const p = btProduct(acc.productId);
  const odAllowed = p && p.acc && p.acc.overdraftAllowed;
  return Number(acc.bookedBalance) + (odAllowed ? Number(acc.overdraftLimit || 0) : 0);
}

/* Which balance segment the account currently sits in — the model's
   balance_segment, computed rather than stored. */
function btSegment(acc) {
  const bal = Number(acc.bookedBalance);
  if (bal >= 0) return 'credit';
  return Math.abs(bal) <= Number(acc.overdraftLimit || 0) ? 'overdraft_within_limit' : 'overdraft_excess';
}

function btNextAccountNo() {
  const max = btAccounts().reduce((m, a) => Math.max(m, Number(a.accountNumber) || 0), 1000000000);
  return String(max + 8);
}
function btIban(no) { return 'HR17236000' + String(no).padStart(11, '0'); }

/* ── styles ──────────────────────────────────────────────────────────────── */

function btInjectCss() {
  if (document.getElementById('bt-css')) return;
  const st = document.createElement('style');
  st.id = 'bt-css';
  st.textContent = `
/* Bancatola — every token scoped to #bt-app so nothing leaks into the suite */
#bt-app{
  --bt-chrome:#0E1A2B; --bt-chrome-2:#16263D; --bt-body:#11161F; --bt-card:#1A2A42;
  --bt-top:#152235;
  --bt-ink:#E8ECF2; --bt-ink-2:rgba(232,236,242,.78); --bt-subtle:rgba(232,236,242,.58);
  --bt-rule:rgba(255,255,255,.10); --bt-rule-2:rgba(255,255,255,.06);
  --bt-side-ink:rgba(255,255,255,.78); --bt-side-group:rgba(255,255,255,.44);
  --bt-accent:#FF7A00; --bt-accent-ink:#FF7A00; --bt-on-accent:#1A0A00;
  --bt-accent-soft:rgba(255,122,0,.15);
  --bt-ok:#4ADE80; --bt-warn:#FBBF24; --bt-bad:#F87171;
  --bt-shadow:0 1px 2px rgba(0,0,0,.3),0 8px 24px rgba(0,0,0,.28);
  --bt-mono:ui-monospace,'SF Mono',Menlo,Consolas,monospace;
  --bt-sans:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;
  color-scheme:dark;
}
#bt-app[data-bt-theme="light"]{
  --bt-chrome:#FFFFFF; --bt-chrome-2:#F7F2EC; --bt-body:#FFF6EE; --bt-card:#FFFFFF;
  --bt-top:#FFFFFF;
  --bt-ink:#241A14; --bt-ink-2:rgba(36,26,20,.80); --bt-subtle:rgba(36,26,20,.56);
  --bt-rule:rgba(36,26,20,.10); --bt-rule-2:rgba(36,26,20,.06);
  --bt-side-ink:#3A2A22; --bt-side-group:rgba(58,42,34,.48);
  --bt-accent:#FF7A00; --bt-accent-ink:#B84A00; --bt-on-accent:#2B1000;
  --bt-accent-soft:rgba(255,122,0,.13);
  --bt-ok:#15803D; --bt-warn:#B45309; --bt-bad:#B91C1C;
  --bt-shadow:0 1px 2px rgba(36,26,20,.05),0 8px 24px rgba(36,26,20,.07);
  color-scheme:light;
}

#bt-app{position:fixed;inset:0;z-index:4000;display:flex;background:var(--bt-body);
  color:var(--bt-ink);font-family:var(--bt-sans);font-size:14px;line-height:1.5;
  -webkit-font-smoothing:antialiased;overflow:hidden}
#bt-app *{box-sizing:border-box}

/* sidebar */
.bt-side{width:232px;flex:none;background:var(--bt-chrome);display:flex;flex-direction:column;
  border-right:1px solid var(--bt-rule);overflow:hidden}
.bt-brand{display:flex;align-items:center;gap:11px;padding:18px 16px 16px}
.bt-logo{width:38px;height:38px;border-radius:9px;flex:none;display:grid;place-items:center;
  background:var(--bt-accent);color:var(--bt-on-accent);font-weight:800;font-size:17px;
  letter-spacing:-.04em;position:relative}
.bt-logo::after{content:'';position:absolute;inset:-3px;border:1px dashed var(--bt-rule);border-radius:12px}
.bt-brand-t{min-width:0}
.bt-brand-t b{display:block;font-size:17px;font-weight:700;letter-spacing:-.02em;
  color:var(--bt-side-ink);filter:brightness(1.25)}
.bt-brand-t span{display:block;font-size:10px;color:var(--bt-side-group);letter-spacing:.04em;margin-top:1px}
.bt-nav{flex:1;overflow-y:auto;padding-bottom:10px}
.bt-nav::-webkit-scrollbar{width:7px}
.bt-nav::-webkit-scrollbar-thumb{background:var(--bt-rule);border-radius:4px}
.bt-grp{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.11em;
  color:var(--bt-side-group);padding:14px 16px 5px}
.bt-mi{display:flex;align-items:center;gap:9px;padding:7px 16px;font-size:13px;cursor:pointer;
  color:var(--bt-side-ink);border-left:2px solid transparent;user-select:none}
.bt-mi:hover{background:var(--bt-rule-2)}
.bt-mi .bt-dot{width:4px;height:4px;border-radius:50%;background:currentColor;opacity:.4;flex:none}
.bt-mi.on{background:var(--bt-accent-soft);border-left-color:var(--bt-accent);font-weight:600;
  color:var(--bt-accent-ink)}
.bt-mi.on .bt-dot{background:var(--bt-accent);opacity:1}
.bt-mi .bt-soon{margin-left:auto;font-size:8.5px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;opacity:.4}
.bt-back{border-top:1px solid var(--bt-rule);padding:12px 16px;font-size:12px;cursor:pointer;
  color:var(--bt-side-group);display:flex;align-items:center;gap:7px}
.bt-back:hover{color:var(--bt-side-ink)}

/* main */
.bt-main{flex:1;display:flex;flex-direction:column;min-width:0}
.bt-top{height:56px;flex:none;display:flex;align-items:center;gap:11px;padding:0 20px;
  background:var(--bt-top);border-bottom:1px solid var(--bt-rule)}
.bt-crumb{font-size:12.5px;color:var(--bt-subtle)}
.bt-crumb b{color:var(--bt-ink);font-weight:600}
.bt-sp{margin-left:auto;display:flex;align-items:center;gap:9px}
.bt-pill{font-size:9.5px;font-weight:700;letter-spacing:.06em;padding:3px 9px;border-radius:20px;
  background:var(--bt-accent-soft);color:var(--bt-accent-ink)}
.bt-btn{font-family:inherit;font-size:12.5px;font-weight:600;padding:7px 14px;border-radius:7px;
  cursor:pointer;border:1px solid var(--bt-rule);background:transparent;color:var(--bt-ink-2);white-space:nowrap}
.bt-btn:hover{border-color:var(--bt-accent);color:var(--bt-accent-ink)}
.bt-btn.pri{background:var(--bt-accent);border-color:var(--bt-accent);color:var(--bt-on-accent);font-weight:700}
.bt-btn.pri:hover{filter:brightness(1.07);color:var(--bt-on-accent)}
.bt-btn.danger{color:var(--bt-bad);border-color:var(--bt-bad)}
.bt-btn.sm{font-size:11.5px;padding:4px 10px;border-radius:6px}
.bt-btn:disabled{opacity:.45;cursor:not-allowed}
.bt-theme{display:flex;border:1px solid var(--bt-rule);border-radius:7px;overflow:hidden}
.bt-theme button{font-family:inherit;font-size:11.5px;font-weight:600;padding:6px 11px;border:0;
  cursor:pointer;background:transparent;color:var(--bt-subtle)}
.bt-theme button.on{background:var(--bt-accent);color:var(--bt-on-accent)}

.bt-scroll{flex:1;overflow-y:auto;padding:22px 20px 60px}
.bt-wrap{max-width:1240px;margin:0 auto}
.bt-h{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:18px}
.bt-h h1{margin:0;font-size:21px;font-weight:700;letter-spacing:-.022em}
.bt-h p{margin:4px 0 0;font-size:12.5px;color:var(--bt-subtle);max-width:64ch}
.bt-h .bt-sp{margin-left:auto}

/* kpi strip — always the dark tile treatment, in both themes */
.bt-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:18px}
.bt-kpi{background:#1A2A42;border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:13px 15px}
.bt-kpi .l{font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:rgba(232,236,242,.60)}
.bt-kpi .v{font-size:22px;font-weight:700;letter-spacing:-.025em;margin-top:3px;color:#E8ECF2;
  font-variant-numeric:tabular-nums}
.bt-kpi .v.acc{color:#FF7A00}
.bt-kpi .s{font-size:10.5px;color:rgba(232,236,242,.50);margin-top:2px}

/* cards + tables */
.bt-card{background:var(--bt-card);border:1px solid var(--bt-rule);border-radius:11px;
  box-shadow:var(--bt-shadow);overflow:hidden}
.bt-card+.bt-card{margin-top:14px}
.bt-ch{padding:13px 16px;border-bottom:1px solid var(--bt-rule-2);display:flex;align-items:center;
  gap:10px;flex-wrap:wrap;background:var(--bt-chrome-2)}
.bt-ch h2{margin:0;font-size:13.5px;font-weight:600;letter-spacing:-.01em}
.bt-ch .bt-sp{margin-left:auto}
.bt-cb{padding:16px}
.bt-tscroll{overflow-x:auto}
table.bt-t{width:100%;border-collapse:collapse;font-size:12.5px}
table.bt-t th{text-align:left;font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;
  color:var(--bt-subtle);padding:10px 13px;border-bottom:1px solid var(--bt-rule);white-space:nowrap}
table.bt-t td{padding:10px 13px;border-bottom:1px solid var(--bt-rule-2);vertical-align:middle}
table.bt-t tr:last-child td{border-bottom:0}
table.bt-t tbody tr:hover{background:var(--bt-rule-2)}
td.bt-n{font-family:var(--bt-mono);font-size:12px;text-align:right;white-space:nowrap;
  font-variant-numeric:tabular-nums}
td.bt-m{font-family:var(--bt-mono);font-size:11.5px}
td.bt-a{text-align:right;white-space:nowrap}
.bt-neg{color:var(--bt-bad)}

.bt-tag{display:inline-block;font-size:10.5px;font-weight:600;padding:2px 9px;border-radius:20px;
  white-space:nowrap}
.bt-tag.active{background:rgba(74,222,128,.14);color:var(--bt-ok)}
.bt-tag.pending{background:var(--bt-accent-soft);color:var(--bt-accent-ink)}
.bt-tag.dormant,.bt-tag.inactive{background:var(--bt-rule);color:var(--bt-subtle)}
.bt-tag.closed{background:rgba(248,113,113,.14);color:var(--bt-bad)}
.bt-tag.current{background:rgba(96,165,250,.14);color:#60A5FA}
.bt-tag.savings{background:rgba(52,211,153,.14);color:#34D399}
.bt-tag.term_deposit{background:var(--bt-accent-soft);color:var(--bt-accent-ink)}
#bt-app[data-bt-theme="light"] .bt-tag.current{background:#E6F1FB;color:#0C447C}
#bt-app[data-bt-theme="light"] .bt-tag.savings{background:#E1F5EE;color:#085041}

.bt-seg{display:inline-block;font-size:10px;font-weight:700;padding:2px 8px;border-radius:5px;
  font-family:var(--bt-mono);letter-spacing:-.01em}
.bt-seg.credit{background:rgba(74,222,128,.13);color:var(--bt-ok)}
.bt-seg.overdraft_within_limit{background:var(--bt-accent-soft);color:var(--bt-accent-ink)}
.bt-seg.overdraft_excess{background:rgba(248,113,113,.15);color:var(--bt-bad)}

/* forms */
.bt-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:13px 15px}
.bt-f{display:flex;flex-direction:column;gap:5px;min-width:0}
.bt-f.wide{grid-column:1/-1}
.bt-f label{font-size:11.5px;font-weight:600;color:var(--bt-ink-2)}
.bt-f .hint{font-size:10.5px;color:var(--bt-subtle);line-height:1.4}
#bt-app input,#bt-app select{font-family:inherit;font-size:12.5px;color:var(--bt-ink);
  background:var(--bt-body);border:1px solid var(--bt-rule);border-radius:7px;padding:8px 10px;width:100%}
#bt-app input:focus,#bt-app select:focus{outline:none;border-color:var(--bt-accent);
  box-shadow:0 0 0 3px var(--bt-accent-soft)}
#bt-app input[type=number]{font-family:var(--bt-mono)}
.bt-err:not(:empty){color:var(--bt-bad);font-size:12px;font-weight:500;padding:0 16px 13px}

/* groups on the product screen */
.bt-fs{border:0;margin:0;padding:0}
.bt-fs+.bt-fs{margin-top:18px}
.bt-fs legend{display:flex;align-items:center;gap:9px;flex-wrap:wrap;width:100%;padding:0 0 9px;
  border-bottom:1px solid var(--bt-rule-2);margin-bottom:13px}
.bt-fs legend b{font-size:12.5px;font-weight:700}
.bt-fs legend em{font-style:normal;font-size:11px;color:var(--bt-subtle);margin-left:auto}
.bt-gb{font-size:8.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;
  padding:2px 7px;border-radius:5px;border:1px solid}
.bt-gb.com{background:var(--bt-rule-2);color:var(--bt-subtle);border-color:var(--bt-rule)}
.bt-gb.acc{background:rgba(96,165,250,.13);color:#60A5FA;border-color:rgba(96,165,250,.3)}
.bt-gb.dep{background:var(--bt-accent-soft);color:var(--bt-accent-ink);border-color:rgba(255,122,0,.3)}
#bt-app[data-bt-theme="light"] .bt-gb.acc{background:#E6F1FB;color:#0C447C;border-color:#BBD7F0}
.bt-dim{opacity:.4}

.bt-empty{padding:46px 20px;text-align:center;color:var(--bt-subtle)}
.bt-empty b{display:block;font-size:15px;color:var(--bt-ink);margin-bottom:6px;font-weight:600}
.bt-empty p{margin:0 auto 14px;max-width:46ch;font-size:12.5px}

.bt-soonpage{padding:60px 20px;text-align:center}
.bt-soonpage .ic{font-size:34px;opacity:.3;margin-bottom:10px}
.bt-soonpage b{display:block;font-size:17px;font-weight:600;margin-bottom:6px}
.bt-soonpage p{margin:0 auto;max-width:48ch;font-size:13px;color:var(--bt-subtle);line-height:1.6}

.bt-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:26px;z-index:4100;
  background:var(--bt-accent);color:var(--bt-on-accent);font-size:13px;font-weight:600;
  padding:10px 18px;border-radius:9px;box-shadow:0 8px 28px rgba(0,0,0,.3);max-width:calc(100vw - 40px)}
.bt-toast.bad{background:var(--bt-bad);color:#fff}

@media (max-width:820px){
  .bt-side{position:absolute;left:0;top:0;bottom:0;z-index:10;transform:translateX(-100%);
    transition:transform .2s}
  #bt-app.bt-open .bt-side{transform:none;box-shadow:0 0 40px rgba(0,0,0,.4)}
  .bt-burger{display:inline-flex!important}
}
.bt-burger{display:none;font-size:17px;background:none;border:0;color:var(--bt-ink);cursor:pointer;padding:0 4px}
`;
  document.head.appendChild(st);
}

/* ── shell ───────────────────────────────────────────────────────────────── */

function btOpen() {
  btInjectCss();
  try { BT.theme = localStorage.getItem(BT_THEME_LS) || 'dark'; } catch (e) { BT.theme = 'dark'; }

  let app = document.getElementById('bt-app');
  if (!app) {
    app = document.createElement('div');
    app.id = 'bt-app';
    document.body.appendChild(app);
  }
  app.setAttribute('data-bt-theme', BT.theme);
  app.innerHTML =
    '<nav class="bt-side"><div id="bt-sidebar"></div></nav>' +
    '<div class="bt-main">' +
      '<div class="bt-top" id="bt-top"></div>' +
      '<div class="bt-scroll"><div class="bt-wrap" id="bt-view"></div></div>' +
    '</div>';
  document.documentElement.style.overflow = 'hidden';
  btRender();

  app.addEventListener('click', btClick);
  app.addEventListener('change', btChange);
}

function btClose() {
  const app = document.getElementById('bt-app');
  if (app) app.remove();
  document.documentElement.style.overflow = '';
}

function btSetTheme(t) {
  BT.theme = t;
  const app = document.getElementById('bt-app');
  if (app) app.setAttribute('data-bt-theme', t);
  try { localStorage.setItem(BT_THEME_LS, t); } catch (e) { /* blocked */ }
  btRender();
}

function btToast(msg, bad) {
  const old = document.querySelector('.bt-toast'); if (old) old.remove();
  const t = document.createElement('div');
  t.className = 'bt-toast' + (bad ? ' bad' : '');
  t.textContent = msg; t.setAttribute('role','status');
  document.body.appendChild(t);
  setTimeout(() => { if (t.parentNode) t.remove(); }, bad ? 5000 : 2800);
}

/* ── render ──────────────────────────────────────────────────────────────── */

function btRender() {
  const side = document.getElementById('bt-sidebar');
  const top  = document.getElementById('bt-top');
  const view = document.getElementById('bt-view');
  if (!side || !top || !view) return;

  /* sidebar */
  let nav = '';
  BT_MENU.forEach(sec => {
    if (sec.group) nav += '<div class="bt-grp">' + btEsc(sec.group) + '</div>';
    sec.items.forEach(it => {
      nav += '<div class="bt-mi' + (BT.section === it.id ? ' on' : '') + '" data-bt-go="' + it.id + '">' +
             '<span class="bt-dot"></span>' + btEsc(it.label) +
             (it.built ? '' : '<span class="bt-soon">soon</span>') + '</div>';
    });
  });
  side.innerHTML =
    '<div class="bt-brand">' +
      '<div class="bt-logo" title="Logo placeholder">B</div>' +
      '<div class="bt-brand-t"><b>Bancatola</b><span>core banking</span></div>' +
    '</div>' +
    '<div class="bt-nav">' + nav + '</div>' +
    '<div class="bt-back" data-bt-close="1">&larr; Back to CoreBanking Suite</div>';

  /* top bar */
  const t = BT_TITLES[BT.section] || [btLabel(BT.section), ''];
  top.innerHTML =
    '<button class="bt-burger" data-bt-burger="1">&#9776;</button>' +
    '<span class="bt-crumb">Bancatola / <b>' + btEsc(t[0]) + '</b></span>' +
    '<span class="bt-pill">MOCKUP</span>' +
    '<div class="bt-sp">' +
      '<div class="bt-theme">' +
        '<button data-bt-theme-set="dark"' + (BT.theme === 'dark' ? ' class="on"' : '') + '>Ember</button>' +
        '<button data-bt-theme-set="light"' + (BT.theme === 'light' ? ' class="on"' : '') + '>Peach</button>' +
      '</div>' +
      (BT.section === 'bt-accounts'
        ? '<button class="bt-btn pri" data-bt-act="new-account">Open account</button>' : '') +
    '</div>';

  /* body */
  if (BT.section === 'bt-products')      view.innerHTML = btViewProducts();
  else if (BT.section === 'bt-accounts') view.innerHTML = btViewAccounts();
  else                                   view.innerHTML = btViewSoon();
}

function btLabel(id) {
  let out = id;
  BT_MENU.forEach(s => s.items.forEach(i => { if (i.id === id) out = i.label; }));
  return out;
}

function btViewSoon() {
  return '<div class="bt-card"><div class="bt-soonpage">' +
    '<div class="ic">&#9634;</div>' +
    '<b>' + btEsc(btLabel(BT.section)) + '</b>' +
    '<p>Not built yet. Two screens are live in this mockup — <b>Product definition</b> and ' +
    '<b>Accounts</b> — so the shell, the navigation and the two themes can be judged before the ' +
    'rest is designed.</p>' +
    '</div></div>';
}

/* ── screen 1: Account Product Definition ────────────────────────────────── */

function btViewProducts() {
  const all  = btProducts();
  const f    = BT.filter;
  const rows = all.filter(p => f === 'all' || p.accountType === f);
  const n    = tp => all.filter(p => tp === 'all' || p.accountType === tp).length;
  const tabs = [['all','All'],['current','Current'],['savings','Savings'],['term_deposit','Term deposits']];

  let h = '<div class="bt-h"><div><h1>Account Product Definition</h1>' +
    '<p>One catalog for current, savings and term deposit products. ' +
    '<b>Account type</b> is the discriminator — it decides which field group applies.</p></div></div>';

  h += '<div class="bt-kpis">' +
    btKpi('Products', all.length, n('current') + ' current · ' + n('savings') + ' savings · ' + n('term_deposit') + ' term') +
    btKpi('Active', all.filter(p => p.status === 'active').length, 'available to open on') +
    btKpi('Interest bearing', all.filter(p => p.interestBearing).length, 'accrue daily', true) +
    btKpi('With rate chart', all.filter(p => (p.currencies || []).some(c => c.hasChart)).length, 'amount or tenor banded') +
    '</div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Catalog</h2>' +
    '<div class="bt-sp">' + tabs.map(([k,l]) =>
      '<button class="bt-btn sm' + (f === k ? ' pri' : '') + '" data-bt-filter="' + k + '">' +
      l + ' ' + n(k) + '</button>').join('') + '</div></div>';

  if (!rows.length) {
    h += '<div class="bt-empty"><b>No products of this type</b><p>Change the filter above.</p></div></div>';
    return h;
  }

  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Code</th><th>Name</th><th>Type</th><th>Currencies</th><th>Credit interest</th>' +
    '<th>Overdraft</th><th>Accounts</th><th>Status</th></tr></thead><tbody>';

  rows.forEach(p => {
    const c = (p.currencies || [])[0];
    const nAcc = btAccounts().filter(a => String(a.productId) === String(p.id)).length;
    let interest = '<span style="color:var(--bt-subtle)">not interest bearing</span>';
    if (p.interestBearing && c) {
      interest = c.hasChart
        ? 'Rate chart <span style="color:var(--bt-subtle)">· ' + btEsc(btHuman(c.tierTreatment)) +
          ' · ' + (c.tiers || []).length + ' bands</span>'
        : (c.creditRate ? 'Fixed ' + btPct(c.creditRate) : '—');
    }
    const od = (p.acc && p.acc.overdraftAllowed && c)
      ? btAmt(c.maxOverdraft) + ' <span style="color:var(--bt-subtle)">@ ' + btPct(c.debitRate) +
        (c.excessRate ? ' / ' + btPct(c.excessRate) : '') + '</span>'
      : '<span style="color:var(--bt-subtle)">—</span>';

    h += '<tr>' +
      '<td class="bt-m">' + btEsc(p.code) + '</td>' +
      '<td style="font-weight:500">' + btEsc(p.name) + '</td>' +
      '<td><span class="bt-tag ' + btEsc(p.accountType) + '">' + btEsc(btHuman(p.accountType)) + '</span></td>' +
      '<td class="bt-m">' + btEsc((p.currencies || []).map(x => x.currency).join(' ') || '—') + '</td>' +
      '<td>' + interest + '</td>' +
      '<td>' + od + '</td>' +
      '<td class="bt-n">' + nAcc + '</td>' +
      '<td><span class="bt-tag ' + btEsc(p.status) + '">' + btEsc(btHuman(p.status)) + '</span></td>' +
      '</tr>';
  });
  h += '</tbody></table></div></div>';

  /* the field groups, read-only, for whichever product is first in the filter */
  const p = rows[0];
  const isTD = p.accountType === 'term_deposit';
  h += '<div class="bt-card"><div class="bt-ch"><h2>' + btEsc(p.name) + ' — parameters</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">products</span></div>' +
    '<div class="bt-cb">';

  h += btGroup('com', 'Interest, accounting & tax', 'every account type', false, [
    ['Interest bearing', p.interestBearing ? 'Yes' : 'No'],
    ['Day count', btHuman(p.calcMethod)],
    ['Calculation frequency', btHuman(p.calcFreq)],
    ['Capitalisation', p.capFreq ? btHuman(p.capFreq) : '—'],
    ['Rounding mode', btHuman(p.rounding)],
    ['Withholding tax', p.whtApplicable ? 'Applies' : 'No']
  ]);

  h += btGroup('acc', 'Account behaviour', isTD ? 'NULL for term deposit' : 'current · savings · overdraft', isTD, [
    ['Balance used for interest', p.acc.interestBalanceBasis ? btHuman(p.acc.interestBalanceBasis) : '—'],
    ['Overdraft allowed', p.acc.overdraftAllowed ? 'Yes' : 'No'],
    ['Debit interest', p.acc.debitInterest ? 'Yes' : 'No'],
    ['IBAN required', p.acc.ibanRequired ? 'Yes' : 'No'],
    ['Statement frequency', p.acc.statementFreq ? btHuman(p.acc.statementFreq) : '—'],
    ['Dormancy after', p.acc.dormancyDays ? p.acc.dormancyDays + ' days' : '—']
  ]);

  h += btGroup('dep', 'Term & tenor rules', isTD ? 'term deposit' : 'NULL unless term deposit', !isTD, [
    ['Term range', p.dep.minTerm ? p.dep.minTerm + '–' + p.dep.maxTerm + ' days' : '—'],
    ['Default term', p.dep.defTerm ? p.dep.defTerm + ' days' : '—'],
    ['Renewal', p.dep.renewalAllowed ? btHuman(p.dep.renewalType) : 'Not allowed'],
    ['Partial withdrawal', p.dep.partialWithdrawal ? 'Allowed' : 'No'],
    ['Early withdrawal', p.dep.earlyWithdrawal ? 'Allowed' : 'No'],
    ['Break cost', p.dep.penaltyId ? 'Definition ' + p.dep.penaltyId : '—']
  ]);

  h += '</div></div>';
  return h;
}

function btGroup(kind, title, note, dim, pairs) {
  return '<fieldset class="bt-fs' + (dim ? ' bt-dim' : '') + '"><legend>' +
    '<span class="bt-gb ' + kind + '">' + kind + '</span><b>' + btEsc(title) + '</b>' +
    '<em>' + btEsc(note) + '</em></legend><div class="bt-g">' +
    pairs.map(([k, v]) => '<div class="bt-f"><label>' + btEsc(k) + '</label>' +
      '<div style="font-size:13px;font-weight:500">' + btEsc(v) + '</div></div>').join('') +
    '</div></fieldset>';
}

function btKpi(label, value, sub, accent) {
  return '<div class="bt-kpi"><div class="l">' + btEsc(label) + '</div>' +
    '<div class="v' + (accent ? ' acc' : '') + '">' + btEsc(value) + '</div>' +
    '<div class="s">' + btEsc(sub) + '</div></div>';
}

/* ── screen 2: Open Accounts ─────────────────────────────────────────────── */

function btViewAccounts() {
  const accs = btAccounts();
  const open = accs.filter(a => a.status === 'active');
  const totalBal = accs.reduce((s, a) => s + Number(a.bookedBalance || 0), 0);
  const overdrawn = accs.filter(a => Number(a.bookedBalance) < 0);
  const excess = accs.filter(a => btSegment(a) === 'overdraft_excess');

  let h = '<div class="bt-h"><div><h1>Open Accounts</h1>' +
    '<p>The account register. Opening one writes an account against a product and its currency, ' +
    'and the balance segment below is computed from the balance against that account&rsquo;s own ' +
    'overdraft limit.</p></div></div>';

  h += '<div class="bt-kpis">' +
    btKpi('Accounts', accs.length, open.length + ' active') +
    btKpi('Total balance', btAmt(totalBal) + ' EUR', 'booked, not available') +
    btKpi('Overdrawn', overdrawn.length, excess.length + ' beyond the limit', overdrawn.length > 0) +
    btKpi('Opened this year', accs.filter(a => String(a.openedDate).slice(0,4) === '2026').length, 'since 01.01.2026') +
    '</div>';

  if (BT.opening) h += btOpenForm();

  h += '<div class="bt-card"><div class="bt-ch"><h2>Register</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">accounts</span>' +
    '<div class="bt-sp"><button class="bt-btn sm pri" data-bt-act="new-account">Open account</button></div></div>';

  if (!accs.length) {
    h += '<div class="bt-empty"><b>No accounts yet</b>' +
      '<p>Open the first one against a product from the catalog.</p>' +
      '<button class="bt-btn pri" data-bt-act="new-account">Open account</button></div></div>';
    return h;
  }

  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Account</th><th>IBAN</th><th>Customer</th><th>Product</th><th>Ccy</th>' +
    '<th style="text-align:right">Booked</th><th style="text-align:right">Available</th>' +
    '<th>Segment</th><th>Opened</th><th>Status</th><th></th></tr></thead><tbody>';

  accs.forEach(a => {
    const p = btProduct(a.productId);
    const bal = Number(a.bookedBalance);
    const avail = btAvailable(a);
    const seg = btSegment(a);
    h += '<tr>' +
      '<td class="bt-m">' + btEsc(a.accountNumber) + '</td>' +
      '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(a.iban) + '</td>' +
      '<td style="font-weight:500">' + btEsc(a.customerName) + '</td>' +
      '<td>' + btEsc(p ? p.name : '—') + '</td>' +
      '<td class="bt-m">' + btEsc(a.currency) + '</td>' +
      '<td class="bt-n' + (bal < 0 ? ' bt-neg' : '') + '">' + btEsc(btAmt(bal)) + '</td>' +
      '<td class="bt-n">' + btEsc(btAmt(avail)) + '</td>' +
      '<td><span class="bt-seg ' + seg + '">' + btEsc(seg) + '</span></td>' +
      '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(btDate(a.openedDate)) + '</td>' +
      '<td><span class="bt-tag ' + btEsc(a.status) + '">' + btEsc(btHuman(a.status)) + '</span></td>' +
      '<td class="bt-a"><button class="bt-btn sm danger" data-bt-close-acc="' + a.id + '">Close</button></td>' +
      '</tr>';
  });
  h += '</tbody></table></div>';

  h += '<div class="bt-cb" style="border-top:1px solid var(--bt-rule);font-size:11.5px;color:var(--bt-subtle);line-height:1.6">' +
    '<b style="color:var(--bt-ink)">Available</b> is booked balance plus the overdraft limit, and only where the ' +
    'product allows an overdraft — it is not derivable from transactions alone, which is why the model stores it. ' +
    '<b style="color:var(--bt-ink)">Segment</b> is computed against this account&rsquo;s own limit: a balance below ' +
    'zero but within the limit accrues at the within-limit rate, and anything beyond it at the excess rate.</div>';

  return h + '</div>';
}

function btOpenForm() {
  const d = BT.draft;
  const prods = btProducts().filter(p => p.status === 'active');
  const prod = btProduct(d.productId);
  const cur = prod ? (prod.currencies || []).find(c => c.currency === d.currency) : null;
  const odAllowed = prod && prod.acc && prod.acc.overdraftAllowed;

  return '<div class="bt-card"><div class="bt-ch"><h2>Open an account</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">accounts &middot; account_limits</span>' +
    '<div class="bt-sp">' +
      '<button class="bt-btn pri" data-bt-act="save-account">Open account</button>' +
      '<button class="bt-btn" data-bt-act="cancel-account">Cancel</button>' +
    '</div></div><div class="bt-cb"><div class="bt-g">' +

    '<div class="bt-f"><label>Product</label><select data-bt-d="productId">' +
      prods.map(p => '<option value="' + p.id + '"' + (String(d.productId) === String(p.id) ? ' selected' : '') +
        '>' + btEsc(p.code + ' — ' + p.name) + '</option>').join('') +
    '</select></div>' +

    '<div class="bt-f"><label>Currency</label><select data-bt-d="currency">' +
      (prod ? (prod.currencies || []).map(c => '<option value="' + c.currency + '"' +
        (d.currency === c.currency ? ' selected' : '') + '>' + c.currency + '</option>').join('') : '') +
    '</select></div>' +

    '<div class="bt-f"><label>Customer name</label>' +
      '<input type="text" data-bt-d="customerName" value="' + btEsc(d.customerName) + '" placeholder="Ivana Marković"></div>' +

    '<div class="bt-f"><label>Customer type</label><select data-bt-d="customerType">' +
      ['individual','sme','corporate'].map(t => '<option value="' + t + '"' +
        (d.customerType === t ? ' selected' : '') + '>' + btHuman(t) + '</option>').join('') +
    '</select></div>' +

    '<div class="bt-f"><label>Initial deposit</label>' +
      '<input type="number" step="0.01" min="0" data-bt-d="initial" value="' + btEsc(d.initial) + '">' +
      '<span class="hint">' + (cur && cur.minOpening
        ? 'Minimum opening amount on this product is ' + btAmt(cur.minOpening, d.currency) + '.'
        : 'No minimum on this product.') + '</span></div>' +

    '<div class="bt-f"><label>Overdraft limit</label>' +
      '<input type="number" step="0.01" min="0" data-bt-d="overdraftLimit" value="' + btEsc(d.overdraftLimit) + '"' +
      (odAllowed ? '' : ' disabled') + '>' +
      '<span class="hint">' + (odAllowed
        ? 'Product ceiling is ' + btAmt(cur && cur.maxOverdraft, d.currency) +
          '. Granting one consults the customer&rsquo;s exposure envelope — once, here, not on every transaction.'
        : 'This product does not allow an overdraft.') + '</span></div>' +

    '<div class="bt-f wide"><span class="hint">Account number and IBAN are assigned on opening. ' +
      'The account opens in <b>' + btEsc(btHuman(prod ? prod.initialState : 'pending')) + '</b>, as the product specifies.</span></div>' +

    '</div></div><div class="bt-err" id="bt-acc-err"></div></div>';
}

function btValidateAccount(d) {
  const prod = btProduct(d.productId);
  if (!prod) return 'Select a product.';
  if (!d.currency) return 'Select a currency.';
  if (!String(d.customerName).trim()) return 'Enter the customer name.';
  const cur = (prod.currencies || []).find(c => c.currency === d.currency);
  const init = Number(d.initial || 0);
  if (init < 0) return 'The initial deposit cannot be negative.';
  if (cur && cur.minOpening !== '' && init < Number(cur.minOpening))
    return 'This product needs a minimum opening amount of ' + btAmt(cur.minOpening, d.currency) + '.';
  const od = Number(d.overdraftLimit || 0);
  if (od > 0 && !(prod.acc && prod.acc.overdraftAllowed))
    return 'This product does not allow an overdraft.';
  if (cur && cur.maxOverdraft !== '' && od > Number(cur.maxOverdraft))
    return 'The overdraft limit exceeds the product ceiling of ' + btAmt(cur.maxOverdraft, d.currency) + '.';
  return null;
}

/* ── events ──────────────────────────────────────────────────────────────── */

function btClick(e) {
  const el = e.target.closest('[data-bt-go],[data-bt-close],[data-bt-theme-set],[data-bt-act],[data-bt-filter],[data-bt-close-acc],[data-bt-burger]');
  if (!el) return;

  if (el.hasAttribute('data-bt-burger')) {
    document.getElementById('bt-app').classList.toggle('bt-open'); return;
  }
  if (el.hasAttribute('data-bt-close')) { btClose(); return; }

  const theme = el.getAttribute('data-bt-theme-set');
  if (theme) { btSetTheme(theme); return; }

  const go = el.getAttribute('data-bt-go');
  if (go) {
    BT.section = go; BT.opening = false; BT.draft = null;
    const app = document.getElementById('bt-app');
    if (app) app.classList.remove('bt-open');
    btRender();
    const sc = document.querySelector('#bt-app .bt-scroll');
    if (sc) sc.scrollTop = 0;
    return;
  }

  const f = el.getAttribute('data-bt-filter');
  if (f) { BT.filter = f; btRender(); return; }

  const closeAcc = el.getAttribute('data-bt-close-acc');
  if (closeAcc) {
    if (!el.classList.contains('arm')) { el.classList.add('arm'); el.textContent = 'Confirm'; return; }
    const list = btAccounts();
    const i = list.findIndex(a => String(a.id) === String(closeAcc));
    if (i >= 0) {
      if (Number(list[i].bookedBalance) !== 0) {
        btToast('An account with a balance cannot be closed — settle it first', true);
        el.classList.remove('arm'); el.textContent = 'Close';
        return;
      }
      list[i].status = 'closed';
      btSave(BT_ACC_KEY, list);
      btToast('Account closed');
      btRender();
    }
    return;
  }

  const act = el.getAttribute('data-bt-act');
  if (act === 'new-account') {
    const first = btProducts().filter(p => p.status === 'active')[0];
    BT.section = 'bt-accounts';
    BT.opening = true;
    BT.draft = { productId: first ? first.id : null,
                 currency: first && first.currencies && first.currencies[0] ? first.currencies[0].currency : 'EUR',
                 customerName:'', customerType:'individual', initial:'', overdraftLimit:'' };
    btRender();
    return;
  }
  if (act === 'cancel-account') { BT.opening = false; BT.draft = null; btRender(); return; }

  if (act === 'save-account') {
    const d = BT.draft;
    const err = btValidateAccount(d);
    const box = document.getElementById('bt-acc-err');
    if (err) { if (box) box.textContent = err; return; }
    const prod = btProduct(d.productId);
    const list = btAccounts();
    const no = btNextAccountNo();
    list.unshift({
      id: list.reduce((m, a) => Math.max(m, Number(a.id) || 0), 0) + 1,
      accountNumber: no,
      iban: (prod.acc && prod.acc.ibanRequired) ? btIban(no) : '',
      productId: d.productId,
      currency: d.currency,
      customerName: String(d.customerName).trim(),
      customerType: d.customerType,
      status: prod.initialState === 'active' ? 'active' : 'pending',
      openedDate: btToday(),
      bookedBalance: Number(d.initial || 0),
      overdraftLimit: Number(d.overdraftLimit || 0),
      lastActivity: btToday()
    });
    btSave(BT_ACC_KEY, list);
    BT.opening = false; BT.draft = null;
    btToast('Account ' + no + ' opened');
    btRender();
    return;
  }
}

function btChange(e) {
  const k = e.target.getAttribute('data-bt-d');
  if (!k || !BT.draft) return;
  BT.draft[k] = e.target.value;
  if (k === 'productId') {
    const p = btProduct(BT.draft.productId);
    BT.draft.currency = p && p.currencies && p.currencies[0] ? p.currencies[0].currency : 'EUR';
    BT.draft.overdraftLimit = '';
  }
  btRender();
}

/* ── exports ─────────────────────────────────────────────────────────────── */

window.openBancatola  = btOpen;
window.closeBancatola = btClose;

})();
