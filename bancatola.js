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
const BT_PALETTE_LS = 'bancatola.palette';

/* The seven palettes of the design handoff, in its order and wording. A
   palette carries a menu colour and a content colour, chosen independently;
   the solid ones simply use the same value for both. */
const BT_PALETTES = [
  { id:'violet-orange',         label:'Violet menu with orange context',         menu:'violet', content:'orange' },
  { id:'violet',                label:'Violet',                                  menu:'violet', content:'violet' },
  { id:'orange',                label:'Orange',                                  menu:'orange', content:'orange' },
  { id:'blue',                  label:'Blue',                                    menu:'blue',   content:'blue' },
  { id:'green',                 label:'Green',                                   menu:'green',  content:'green' },
  { id:'orange-blue',           label:'Orange menu with blue context',           menu:'orange', content:'blue' },
  { id:'blue-orange',           label:'Blue menu with orange context',           menu:'blue',   content:'orange' },
  { id:'orange-blue-to-orange', label:'Orange menu with blue-to-orange context', menu:'orange', content:'blue-to-orange' },
  { id:'blue-orange-to-blue',   label:'Blue menu with orange-to-blue context',   menu:'blue',   content:'orange-to-blue' }
];
const btPalette = id => BT_PALETTES.find(p => p.id === id) || BT_PALETTES[0];
const btPaletteName = id => btPalette(id).label;

/* A plain columned-building mark, drawn rather than imported. */
const BT_MARK = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/>' +
  '<path d="M3 21h18"/></svg>';
const BT_COLLAPSE_LS = 'bancatola.menu.collapsed';
const BT_RAIL_LS = 'bancatola.menu.rail';

/* ── menu ────────────────────────────────────────────────────────────────── */

const BT_MENU = [
  { group: null, items: [
    { id:'bt-dashboard',    label:'Dashboard', built:true } ] },
  { group: 'Customers', items: [
    { id:'bt-cust-list',    label:'Customer Data', built:true },
    { id:'bt-cust-exp',     label:'Exposure & limits' } ] },
  { group: 'Accounts & Deposits', items: [
    { id:'bt-accounts',     label:'Open accounts', built:true },
    { id:'bt-products',     label:'Accounts Product definition', built:true },
    { id:'bt-products-g',   label:'Product definition - guided tour', built:true },
    { id:'bt-accdetail',    label:'Account / deposit details', built:true } ] },
  { group: 'Payments', items: [
    { id:'bt-pay-send',     label:'Send Money' },
    { id:'bt-pay-request',  label:'Request Money' },
    { id:'bt-pay-inst',     label:'SEPA Instant' },
    { id:'bt-pay-sct',      label:'SEPA Credit Transfer' },
    { id:'bt-pay-standing', label:'Standing orders' } ] },
  { group: 'Cards', items: [
    { id:'bt-cards',        label:'Cards' },
    { id:'bt-card-req',     label:'Card requests' } ] },
  { group: 'Loans', items: [
    { id:'bt-loan-info',    label:'Loan Information', built:true },
    { id:'bt-loan-sim',     label:'Loan Simulation', built:true } ] },
  { group: 'Loan product definition', items: [
    { id:'bt-loanprod',     label:'Loan Products', built:true },
    { id:'bt-loancat',      label:'Loan Categories', built:true },
    { id:'bt-loanpurp',     label:'Loan Purposes', built:true },
    { id:'bt-loancoll',     label:'Collection Definitions', built:true },
    { id:'bt-loanpen',      label:'Penalty Definitions', built:true } ] },
  { group: 'Loan reports', items: [
    { id:'bt-rep-open',     label:'Open Loans in Period', built:true },
    { id:'bt-rep-closed',   label:'Closed Loans in Period', built:true },
    { id:'bt-rep-eom',      label:'End of Month Report', built:true },
    { id:'bt-rep-cust',     label:'Customer Reports', built:true },
    { id:'bt-rep-accrual',  label:'Daily Accrual Report', built:true },
    { id:'bt-rep-txn',      label:'Transactions', built:true } ] },
  { group: 'Decision engine', items: [
    { id:'bt-de-groups',   label:'Rule Groups',        built:true },
    { id:'bt-de-import',   label:'Import from JSON',   built:true },
    { id:'bt-de-rules',    label:'Rules',              built:true },
    { id:'bt-de-thresh',   label:'Rule Thresholds',    built:true },
    { id:'bt-de-props',    label:'Property Mappings',  built:true },
    { id:'bt-de-outcomes', label:'Outcome Codes',      built:true },
    { id:'bt-de-logs',     label:'Execution Logs',     built:true },
    { id:'bt-de-analytics',label:'Analytics',          built:true },
    { id:'bt-de-users',    label:'Users',              built:true },
    { id:'bt-de-apikeys',  label:'API Keys',           built:true } ] },
  /* Fee and interest-rate definitions are owned by Shared Services: index.html
     routes every module's entry for them to the one shared-definitions.js
     screen. So they belong to neither Setup nor Local settings. Setup held two
     unbuilt stubs of exactly these two screens, which is why it is gone. */
  { group: 'Shared definitions', items: [
    { id:'bt-ls-params',    label:'Financial parameters',      built:true },
    { id:'bt-loanrate',     label:'Interest Rate Definitions', built:true },
    { id:'bt-loanfee',      label:'Fee Definitions',           built:true } ] },
  { group: 'Accounting', items: [
    { id:'bt-gl-products',  label:'GL accounts product definition' },
    { id:'bt-gl-open',      label:'GL accounts opening' } ] },
  { group: 'Operations', items: [
    { id:'bt-jobs-cat',     label:'Jobs Catalogue', built:true },
    { id:'bt-jobs-sched',   label:'Jobs scheduler', built:true },
    { id:'bt-jobs-run',     label:'Batch jobs manual run', built:true },
    { id:'bt-jobs-recent',  label:'Recent Jobs', built:true } ] },
  /* Access control, split out of what used to be Local settings: eight entries
     that had nothing to do with the financial parameters they sat beside. The
     decision engine keeps its own Users and API Keys — a different identity
     store, and folding them in here would imply one user table where there are
     two. Ordered subject first, then what grants it, then the machine clients. */
  { group: 'Users & access', items: [
    { id:'bt-ls-users',     label:'Users',              built:true },
    { id:'bt-ls-roles',     label:'Roles',              built:true },
    { id:'bt-ls-userroles', label:'User Roles',         built:true },
    { id:'bt-ls-perms',     label:'Permissions',        built:true },
    { id:'bt-ls-scopes',    label:'Role Scopes',        built:true },
    { id:'bt-ls-sessions',  label:'Sessions',           built:true },
    { id:'bt-ls-apiclients',label:'API Clients',        built:true },
    { id:'bt-ls-apiroles',  label:'API Client Roles',   built:true } ] },
  { group: 'Global settings', items: [
    { id:'bt-gs-org',       label:'Organizations',       built:true },
    { id:'bt-gs-ccy',       label:'Currency Definition', built:true } ] }
];

/* ── sidebar icons ───────────────────────────────────────────────────────
   Drawn here rather than imported: one 24-unit grid, stroked in currentColor,
   so an item inherits the menu's colour and the active item's white without
   a second asset. Lucide's shapes and proportions, redrawn. */
const BT_ICON_PATHS = {
  grid:   '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/>'
        + '<rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  users:  '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>'
        + '<path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
  gauge:  '<path d="M12 14 15.5 9"/><path d="M3.5 18a9 9 0 1 1 17 0"/>',
  wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/>'
        + '<path d="M17 13h.01"/>',
  box:    '<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
  send:   '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  inbox:  '<path d="M12 3v11"/><path d="m8 10 4 4 4-4"/><path d="M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  zap:    '<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
  swap:   '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/>'
        + '<path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  card:   '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M6 15h4"/>',
  file:   '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
  calc:   '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8"/>'
        + '<path d="M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  list:   '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
  alert:  '<circle cx="12" cy="12" r="9"/><path d="M12 8v4.5"/><path d="M12 16h.01"/>',
  chart:  '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m7 15 4-5 3 3 5-6"/>',
  branch: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="8" r="2.5"/>'
        + '<path d="M6 8.5v7"/><path d="M18 10.5a6 6 0 0 1-6 6H8.5"/>',
  upload: '<path d="M12 16V4"/><path d="m8 8 4-4 4 4"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  sliders:'<path d="M4 6h8M18 6h2"/><path d="M4 12h2M12 12h8"/><path d="M4 18h10M20 18h0"/>'
        + '<circle cx="15" cy="6" r="2.4"/><circle cx="9" cy="12" r="2.4"/><circle cx="17" cy="18" r="2.4"/>',
  percent:'<path d="m19 5-14 14"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  tag:    '<path d="M3 11V5a2 2 0 0 1 2-2h6l10 10-8 8L3 11Z"/><circle cx="7.5" cy="7.5" r="1.4"/>',
  book:   '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>'
        + '<path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
  clock:  '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  play:   '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4Z"/>',
  history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 8v4l3 2"/>',
  bank:   '<path d="M3 10 12 4l9 6"/><path d="M5 10v9M19 10v9M9.5 10v9M14.5 10v9"/><path d="M3 21h18"/>',
  globe:  '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/>',
  shield: '<path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6Z"/>',
  user:   '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  key:    '<circle cx="7.5" cy="15.5" r="4"/><path d="m10.5 12.5 9-9"/><path d="m17 6 2.5 2.5"/><path d="m14.5 8.5 2.5 2.5"/>',
  cog:    '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'
        + '<path d="m4.9 4.9 2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>'
};

/* One icon per menu entry. Anything unmapped falls back to a list glyph, so a
   new screen gets a sensible mark before anyone chooses one for it. */
const BT_ICON_BY_ID = {
  'bt-dashboard':'grid',
  'bt-cust-list':'users',    'bt-cust-exp':'gauge',
  'bt-accounts':'wallet',    'bt-products':'box',      'bt-products-g':'list',
  'bt-accdetail':'file',
  'bt-pay-send':'send',      'bt-pay-request':'inbox',  'bt-pay-inst':'zap',
  'bt-pay-sct':'swap',       'bt-pay-standing':'repeat',
  'bt-cards':'card',         'bt-card-req':'file',
  'bt-loan-info':'file',     'bt-loan-sim':'calc',
  'bt-loanprod':'box',       'bt-loancat':'layers',     'bt-loanpurp':'target',
  'bt-loancoll':'list',      'bt-loanpen':'alert',
  'bt-rep-open':'chart',     'bt-rep-closed':'chart',   'bt-rep-eom':'chart',
  'bt-rep-cust':'users',     'bt-rep-accrual':'percent','bt-rep-txn':'list',
  'bt-de-groups':'branch',   'bt-de-import':'upload',   'bt-de-rules':'list',
  'bt-de-thresh':'sliders',  'bt-de-props':'swap',      'bt-de-outcomes':'target',
  'bt-de-logs':'history',    'bt-de-analytics':'chart', 'bt-de-users':'user',
  'bt-de-apikeys':'key',
  'bt-gl-products':'book',   'bt-gl-open':'book',
  'bt-jobs-cat':'list',      'bt-jobs-sched':'clock',   'bt-jobs-run':'play',
  'bt-jobs-recent':'history',
  'bt-gs-org':'bank',        'bt-gs-ccy':'globe',
  'bt-ls-roles':'shield',    'bt-ls-scopes':'shield',   'bt-ls-perms':'key',
  'bt-ls-users':'user',      'bt-ls-sessions':'clock',  'bt-ls-userroles':'user',
  'bt-ls-apiclients':'key',  'bt-ls-apiroles':'shield', 'bt-ls-params':'cog',
  'bt-loanrate':'percent',   'bt-loanfee':'tag'
};

function btNavIcon(id) {
  const d = BT_ICON_PATHS[BT_ICON_BY_ID[id]] || BT_ICON_PATHS.list;
  return '<span class="bt-mi-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '
       + 'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
       + d + '</svg></span>';
}

const BT_TITLES = {
  'bt-products': ['Accounts Product Definition', 'One catalog for current, savings and term deposit products'],
  'bt-products-g': ['Product definition \u2014 guided tour',
                    'The same catalog, opened one step at a time instead of as one long form'],
  'bt-accounts':    ['Open Accounts', 'The account register, and opening a new one'],
  'bt-cust-list':   ['Customer Data', 'Search and manage customers'],
  'bt-cust-detail': ['Customer Details', 'One customer, their classification and their accounts'],
  'bt-jobs-cat':    ['Jobs Catalogue', 'The code-owned jobs and where they run'],
  'bt-jobs-sched':  ['Jobs Scheduler', 'Schedule rows by scope and product'],
  'bt-jobs-run':    ['Batch jobs manual run', 'Run one job for one batch date'],
  'bt-jobs-recent': ['Recent Jobs', 'Scheduled, manual and retry executions'],
  'bt-run-detail':  ['Run detail', 'One execution, item by item'],
  'bt-gs-org':      ['Organizations', 'Manage organizations and their branches'],
  'bt-gs-org-form': ['Organization', 'Configure organization settings'],
  'bt-gs-ccy':      ['Currency definition', 'View and manage currencies'],
  'bt-gs-ccy-form': ['Currency definition', 'Configure currency details'],
  'bt-ls-params':   ['Financial parameters', 'Held once for the instance; an organisation may override its own'],
  'bt-open2':       ['Account opening', 'Open an account against a product'],
  'bt-accdetail':  ['Account details', 'One account, its schedule, its movements and what a break would pay'],
  'bt-prod-form':   ['Product definition', 'Create or change an account product']
};

/* Menu entries served by the Loan Management module. Bancatola does not
   reimplement these: it loads loans.js and hands it the same section names the
   suite uses, so the content and the logic are the one implementation. */
const BT_LOAN_SECTIONS = {
  'bt-loan-info':   ['loans', 'loaninfo',            'Loan Information',           'View and manage existing loan account details'],
  'bt-loan-sim':    ['loans', 'loansim',             'Loan Simulation',            'Model a repayment schedule before booking'],
  'bt-loanprod':    ['loans', 'loanprod',            'Loan Products',              'The loan product catalog'],
  'bt-loanrate':    ['loans', 'interestdef',         'Interest Rate Definitions',  'Reference rates and their validity periods'],
  'bt-loancoll':    ['loans', 'collection',          'Collection Definitions',     'Collection and dunning rules'],
  'bt-loanpen':     ['loans', 'penalty',             'Penalty Definitions',        'Penalty charges on overdue amounts'],
  'bt-loanfee':     ['loans', 'feedef',              'Fee Definitions',            'Fee catalog across accounts, deposits and loans'],
  'bt-rep-open':    ['loans', 'loan-report-open',    'Open Loans in Period',       'Loans opened within a date range'],
  'bt-rep-closed':  ['loans', 'loan-report-closed',  'Closed Loans in Period',     'Loans closed within a date range'],
  'bt-rep-eom':     ['loans', 'loan-report-eom',     'End of Month Report',        'Month-end portfolio position'],
  'bt-rep-cust':    ['loans', 'customer-report',     'Customer Reports',           'Exposure and history by customer'],
  'bt-rep-accrual': ['loans', 'daily-accrual',       'Daily Accrual Report',       'Interest and fee accrued per day'],
  'bt-rep-txn':     ['loans', 'transactions-report', 'Transactions',               'Posted transactions across loan accounts'],

  'bt-ls-roles':      ['loans', 'ls-roles',             'Roles',                'Manage roles within this instance'],
  'bt-ls-scopes':     ['loans', 'ls-role-scopes',       'Role Scopes',          'Define the scopes attached to each role'],
  'bt-ls-perms':      ['loans', 'ls-permissions',       'Permissions',          'Configure fine-grained permissions'],
  'bt-ls-users':      ['loans', 'ls-users',             'Users',                'Manage users with access to this service'],
  'bt-ls-sessions':   ['loans', 'ls-sessions',          'Sessions',             'View and manage active user sessions'],
  'bt-ls-userroles':  ['loans', 'ls-user-roles',        'User Roles',           'Assign roles to users'],
  'bt-ls-apiclients': ['loans', 'ls-api-clients',       'API Clients',          'Manage API client credentials'],
  'bt-ls-apiroles':   ['loans', 'ls-api-client-roles',  'API Client Roles',     'Assign roles to API clients'],

  'bt-de-groups':    ['decision','rule-groups',       'Rule Groups',       'Organise rules into logical groups'],
  'bt-de-import':    ['decision','import-json',       'Import from JSON',  'Bulk-import rule definitions from a JSON file'],
  'bt-de-rules':     ['decision','dec-rules',         'Rules',             'Define individual scoring and decision rules'],
  'bt-de-thresh':    ['decision','rule-thresholds',   'Rule Thresholds',   'Set pass/fail thresholds for rule scoring'],
  'bt-de-props':     ['decision','property-mappings', 'Property Mappings', 'Map input data fields to decision engine properties'],
  'bt-de-outcomes':  ['decision','outcome-codes',     'Outcome Codes',     'Define decision outcome codes and their meanings'],
  'bt-de-logs':      ['decision','execution-logs',    'Execution Logs',    'Full log of all rule execution events'],
  'bt-de-analytics': ['decision','analytics',         'Analytics',         'Decision outcomes, approval rates and trend analysis'],
  'bt-de-users':     ['decision','dec-users',         'Users',             'Manage Decision Engine users and permissions'],
  'bt-de-apikeys':   ['decision','api-keys',          'API Keys',          'Manage API keys and access permissions'],

  'bt-dashboard':    ['accounts','acc-dashboard',    'Dashboard',         'Accounts and deposits at a glance']
};

/* Detail pages are not menu entries; they light up their parent. */
const BT_PARENT = { 'bt-cust-detail':'bt-cust-list', 'bt-run-detail':'bt-jobs-recent',
                    'bt-gs-org-form':'bt-gs-org', 'bt-gs-ccy-form':'bt-gs-ccy',
                    'bt-open2':'bt-accounts',
                    'bt-loancat-form':'bt-loancat', 'bt-loanpurp-form':'bt-loanpurp',
                    'bt-prod-form':'bt-products' };

/* The guided catalog is the same list; which entry stays lit while a product
   is open depends on the mode the product was opened in. */
function btProdParent() { return BT.prodMode === 'guided' ? 'bt-products-g' : 'bt-products'; }

/* ── state ───────────────────────────────────────────────────────────────── */

const BT = { section:'bt-products', palette:'orange', palMenu:false,
             filter:'all', prodDraft:null, ccyIdx:null,
             collapsed:new Set(), rail:false,
             authed:false, user:null, login:null, help:null };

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
    minTermM:'', minTermD:'', maxTermM:'', maxTermD:'', defTermM:'', defTermD:'', validFrom:'2026-01-01', validTo:'', status:'active', fees:[]
  }, o);
  const base = o => Object.assign({
    categoryId:1, initialState:'pending', jointAllowed:true, validFrom:'2026-01-01', validTo:'',
    status:'active', customerTypes:['individual'],
    interestBearing:true, calcMethod:'act_365', calcFreq:'daily', accrualPostFreq:'daily',
    capFreq:'monthly', interestTiming:'end_of_period', accountingMethod:'accrual',
    rounding:'round_to_nearest', whtApplicable:false, taxDefId:'', dgsEligible:true,
    interestPayoutTarget:'capitalise', multiPayin:true, multiPayout:true, minAge:'', maxAge:'',
    safeguarded:false,
    acc:{ interestBalanceBasis:'daily_closing_balance', overdraftAllowed:false, debitInterest:false,
          ibanRequired:true, statementFreq:'monthly', dormancyDays:'730', closureNoticeDays:'30' },
    sav:{ noticeDays:'', freeWithdrawals:'', wdPeriod:'month', excessFeeId:'' },
    dep:{ minTermM:'', minTermD:'', maxTermM:'', maxTermD:'', defTermM:'', defTermD:'',
          shortMonth:'fixed_day_of_month', irregularAllowed:true, irregAdj:'initial_maturity_date',
          renewalAllowed:false, renewalType:'none', maxRenewals:'',
          earlyWithdrawal:false, penaltyId:'' },
    introRates:[],
    audit:{ createdAt:'15.01.2026 09:12', createdBy:'m.horvat', updatedAt:'02.11.2026 14:40', updatedBy:'s.stanic' }
  }, o);
  return [
    base({ id:1, code:'CA-STD-001', name:'Standard Current Account', accountType:'current',
      interestBearing:false, capFreq:'',
      acc:{ interestBalanceBasis:'daily_closing_balance', overdraftAllowed:true, debitInterest:true,
            ibanRequired:true, statementFreq:'monthly', dormancyDays:'730', closureNoticeDays:'30' },
      currencies:[ ccy({ currency:'EUR', debitRefId:'18', excessRefId:'19', maxOverdraft:'5000.00' }) ] }),
    base({ id:2, code:'CA-PREM-001', name:'Premium Current Account', accountType:'current',
      acc:{ interestBalanceBasis:'daily_closing_balance', overdraftAllowed:true, debitInterest:true,
            ibanRequired:true, statementFreq:'on_demand', dormancyDays:'730', closureNoticeDays:'30' },
      currencies:[ ccy({ currency:'EUR', creditRate:'0.10', debitRefId:'18', excessRefId:'19',
                         minOpening:'500.00', maxOverdraft:'15000.00' }) ] }),
    base({ id:3, code:'SA-STD-001', name:'Standard Savings Account', accountType:'savings', capFreq:'quarterly',
      whtApplicable:true, taxDefId:'1',
      acc:{ interestBalanceBasis:'minimum_period_balance', overdraftAllowed:false, debitInterest:false,
            ibanRequired:false, statementFreq:'quarterly', dormancyDays:'730', closureNoticeDays:'' },
      sav:{ noticeDays:'0', freeWithdrawals:'3', wdPeriod:'month', excessFeeId:'7' },
      introRates:[ { currency:'', rate:'2.75', validFrom:'2026-10-01', validTo:'2026-12-31',
                     durationType:'months_from_opening', durationMonths:'12' } ],
      currencies:[ ccy({ currency:'EUR', hasChart:true, tierTreatment:'banded', minOpening:'50.00',
        minWithdrawal:'20.00', maxAmount:'250000.00',
        tiers:[ {order:1, from:'0', to:'10000', rate:'0.75'},
                {order:2, from:'10000', to:'100000', rate:'1.40'},
                {order:3, from:'100000', to:'', rate:'2.10'} ] }) ] }),
    base({ id:4, code:'TD-STD-001', name:'Standard Term Deposit', accountType:'term_deposit',
      capFreq:'at_maturity', whtApplicable:true, taxDefId:'1',
      acc:{ interestBalanceBasis:'', overdraftAllowed:false, debitInterest:false, ibanRequired:false,
            statementFreq:'none', dormancyDays:'', closureNoticeDays:'' },
      multiPayin:false, multiPayout:false,
      dep:{ minTermM:'3', minTermD:'0', maxTermM:'36', maxTermD:'0', defTermM:'12', defTermD:'0',
            shortMonth:'end_of_month', irregularAllowed:true, irregAdj:'initial_maturity_date',
            renewalAllowed:true, renewalType:'principal_only',
            earlyWithdrawal:true, penaltyId:'1' },
      currencies:[ ccy({ currency:'EUR', hasChart:true, tierTreatment:'whole_balance',
        minOpening:'1000.00', defDeposit:'5000.00',
        minTermM:'3', minTermD:'0', maxTermM:'36', maxTermD:'0', defTermM:'12', defTermD:'0',
        tiers:[ {order:1, from:'0', to:'50000',
                 fromTermM:'3',  fromTermD:'0', toTermM:'12', toTermD:'0', rate:'1.90'},
                {order:2, from:'50000', to:'',
                 fromTermM:'3',  fromTermD:'0', toTermM:'12', toTermD:'0', rate:'2.40'},
                {order:3, from:'0', to:'50000',
                 fromTermM:'12', fromTermD:'0', toTermM:'', toTermD:'', rate:'2.55'},
                {order:4, from:'50000', to:'',
                 fromTermM:'12', fromTermD:'0', toTermM:'', toTermD:'', rate:'3.10'} ] }) ] })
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
/* ── design tokens ───────────────────────────────────────────────────────
   Values taken verbatim from the Accounts & Deposits design handoff: oklch
   throughout, seven palettes, a menu colour and a content colour chosen
   independently, and a 110-degree wash across the content area. The --bt-*
   names the rest of this file (and the bridge to loans.js) already uses are
   mapped onto those tokens rather than replaced. */
#bt-app{
  --radius:0.5rem; --radius-md:calc(var(--radius) - 2px);

  --bt-orange:oklch(0.53 0.18 42); --bt-blue:oklch(0.49 0.23 260);
  --opening-orange:oklch(0.53 0.18 42);
  --opening-blue:oklch(0.49 0.23 260);
  --opening-green:oklch(0.52 0.17 150);
  /* Violet, added beside the three solid palettes. Two stops rather than one,
     because its signature is a gradient: #AD46FF into #9810FA. */
  --opening-violet:oklch(0.53 0.26 303);
  --opening-violet-2:oklch(0.62 0.25 304);
  --opening-violet-wash:oklch(0.995 0.003 305);
  --opening-orange-wash:oklch(0.955 0.04 60);
  --opening-blue-wash:oklch(0.95 0.035 250);
  --opening-green-wash:oklch(0.95 0.04 150);
  --opening-surface:oklch(1 0 0);
  --opening-ink:oklch(0.24 0.025 255);
  --opening-muted-ink:oklch(0.46 0.025 255);

  /* menu palette — default Orange */
  --sidebar:oklch(0.52 0.16 45);
  --sidebar-accent:oklch(0.6 0.17 45);
  --sidebar-border:oklch(0.71 0.13 45);
  --sidebar-foreground:oklch(0.99 0 0);

  /* content palette — default Orange */
  --opening-start:var(--opening-orange-wash);
  --opening-end:var(--opening-orange-wash);
  --opening-primary:var(--opening-orange);

  --primary:var(--opening-primary);
  --primary-foreground:var(--opening-surface);
  --border:color-mix(in oklab, var(--primary) 22%, var(--opening-surface));

  /* the names used throughout this file */
  --bt-chrome:var(--sidebar); --bt-side-ink:var(--sidebar-foreground);
  --bt-side-group:color-mix(in oklab, var(--sidebar-foreground) 62%, transparent);
  --bt-side-active:var(--sidebar-accent); --bt-side-rule:var(--sidebar-border);
  --bt-canvas:linear-gradient(110deg, var(--opening-start), var(--opening-end));
  --bt-body:var(--opening-end); --bt-card:var(--opening-surface);
  --bt-top:var(--opening-surface); --bt-chrome-2:var(--opening-start);
  --bt-ink:var(--opening-ink); --bt-ink-2:var(--opening-ink);
  --bt-subtle:var(--opening-muted-ink);
  --bt-rule:var(--border); --bt-rule-2:color-mix(in oklab, var(--primary) 11%, var(--opening-surface));
  --bt-accent:var(--primary); --bt-accent-ink:var(--primary);
  --bt-on-accent:var(--primary-foreground);
  --bt-accent-soft:color-mix(in oklab, var(--primary) 13%, var(--opening-surface));
  --bt-primary:var(--primary); --bt-primary-ink:var(--primary-foreground);
  --bt-ok:oklch(0.52 0.15 150); --bt-warn:oklch(0.56 0.14 70); --bt-bad:oklch(0.52 0.19 25);
  --bt-grad:linear-gradient(90deg, var(--opening-violet-2), var(--opening-violet));
  --radius-card:14px;
  /* The KPI strip is the one place that assumed a dark chrome. It now reads
     its own tokens, so a light menu palette can give it a white card. */
  --bt-kpi-bg:var(--sidebar); --bt-kpi-border:var(--sidebar-border);
  --bt-kpi-label:rgba(255,255,255,.66); --bt-kpi-value:#FFFFFF;
  --bt-kpi-sub:rgba(255,255,255,.55); --bt-kpi-acc:#FFD9B8;
  --bt-shadow:0 1px 3px rgba(16,24,40,.09), 0 1px 2px -1px rgba(16,24,40,.09);
  --bt-mono:ui-monospace,'SF Mono',Menlo,Consolas,monospace;
  --bt-sans:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;
  color-scheme:light;
}

/* menu palettes */
#bt-app[data-opening-menu="blue"]{
  --sidebar:oklch(0.35 0.14 260); --sidebar-accent:oklch(0.44 0.15 260);
  --sidebar-border:oklch(0.56 0.12 260);
}
#bt-app[data-opening-menu="green"]{
  --sidebar:oklch(0.43 0.13 150); --sidebar-accent:oklch(0.51 0.15 150);
  --sidebar-border:oklch(0.61 0.12 150);
}

/* Violet is the light-menu treatment: a white sidebar whose only saturation is
   the gradient on the item you are standing on. Every other palette keeps the
   solid coloured chrome, so this is an addition, not a replacement. */
#bt-app[data-opening-menu="violet"]{
  --sidebar:oklch(1 0 0);
  --sidebar-accent:color-mix(in oklab, var(--opening-violet) 9%, white);
  --sidebar-border:oklch(0.93 0.035 310);
  --sidebar-foreground:oklch(0.36 0.02 265);
  --bt-side-group:oklch(0.70 0.014 265);
  --bt-kpi-bg:var(--opening-surface); --bt-kpi-border:var(--border);
  --bt-kpi-label:var(--opening-muted-ink); --bt-kpi-value:var(--opening-ink);
  --bt-kpi-sub:var(--opening-muted-ink); --bt-kpi-acc:var(--opening-primary);
}
#bt-app[data-opening-menu="violet"] .bt-side{width:272px;border-right-color:var(--sidebar-border)}
#bt-app[data-opening-menu="violet"] .bt-logo{
  background:var(--bt-grad);border-color:transparent;color:#fff;
  box-shadow:0 4px 6px -1px color-mix(in oklab,var(--opening-violet) 24%,transparent)}
#bt-app[data-opening-menu="violet"] .bt-brand-t b{color:var(--opening-ink)}
#bt-app[data-opening-menu="violet"] .bt-nav{margin-left:0;border-left:0;padding:0 0 10px}
#bt-app[data-opening-menu="violet"] .bt-grp{padding:16px 12px 6px}
#bt-app[data-opening-menu="violet"] .bt-mi{
  color:oklch(0.44 0.02 265);padding:9px 13px;border-radius:10px}
#bt-app[data-opening-menu="violet"] .bt-mi:hover{
  background:color-mix(in oklab,var(--opening-violet) 7%,white)}
#bt-app[data-opening-menu="violet"] .bt-mi.on{
  background:var(--bt-grad);color:#fff;font-weight:600;
  box-shadow:0 4px 6px -1px color-mix(in oklab,var(--opening-violet) 26%,transparent),
             0 2px 4px -2px color-mix(in oklab,var(--opening-violet) 26%,transparent)}
#bt-app[data-opening-menu="violet"] .bt-back{color:var(--opening-muted-ink)}
#bt-app[data-opening-menu="violet"] .bt-back:hover{color:var(--opening-ink)}
/* A white sidebar needs a neutral field beside it, not a wash: the reference
   puts light grey behind white cards and lets the accent appear only on the
   things you act on. The content palette still sets the primary colour, so
   orange stays plainly orange in the button, the eyebrow and the code column. */
#bt-app[data-opening-menu="violet"]{
  --bt-grey:oklch(0.973 0.002 275);
  --bt-body:var(--bt-grey);
  --bt-chrome-2:oklch(0.986 0.001 275);
}
#bt-app[data-opening-menu="violet"] .bt-scroll{
  background-image:none;background-color:var(--bt-grey)}

/* content palettes — a solid palette simply starts and ends on one wash */
#bt-app[data-opening-content="violet"]{
  --opening-start:var(--opening-violet-wash); --opening-end:var(--opening-violet-wash);
  --opening-primary:var(--opening-violet);
}
#bt-app[data-opening-content="blue"]{
  --opening-start:var(--opening-blue-wash); --opening-end:var(--opening-blue-wash);
  --opening-primary:var(--opening-blue);
}
#bt-app[data-opening-content="green"]{
  --opening-start:var(--opening-green-wash); --opening-end:var(--opening-green-wash);
  --opening-primary:var(--opening-green);
}
#bt-app[data-opening-content="blue-to-orange"]{
  --opening-start:var(--opening-blue-wash); --opening-end:var(--opening-orange-wash);
  --opening-primary:var(--opening-orange);
}
#bt-app[data-opening-content="orange-to-blue"]{
  --opening-start:var(--opening-orange-wash); --opening-end:var(--opening-blue-wash);
  --opening-primary:var(--opening-blue);
}

#bt-app{position:fixed;inset:0;z-index:4000;display:flex;background:var(--bt-body);
  color:var(--bt-ink);font-family:var(--bt-sans);font-size:14px;line-height:1.5;
  -webkit-font-smoothing:antialiased;overflow:hidden}
#bt-app *{box-sizing:border-box}

/* sidebar */
.bt-side{width:256px;flex:none;background:var(--bt-chrome);display:flex;flex-direction:column;
  border-right:1px solid var(--bt-rule);overflow:hidden;transition:width .16s ease}

/* collapsed: a rail that keeps the mark and the way back, nothing else */
@media (min-width:821px){
  #bt-app.bt-rail .bt-side{width:56px}
  #bt-app.bt-rail .bt-brand{padding:18px 8px 16px;justify-content:center}
  #bt-app.bt-rail .bt-brand-t{display:none}
  #bt-app.bt-rail .bt-nav{display:none}
  #bt-app.bt-rail .bt-back{justify-content:center;padding:12px 0;font-size:15px}
  #bt-app.bt-rail .bt-back .bt-backlabel{display:none}
}
.bt-rail-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;
  flex:none;border:1px solid var(--bt-rule);border-radius:7px;background:transparent;
  color:var(--bt-subtle);cursor:pointer;padding:0}
.bt-rail-btn:hover{border-color:var(--bt-accent);color:var(--bt-accent-ink)}
#bt-sidebar{flex:1;min-height:0;display:flex;flex-direction:column}
.bt-brand{display:flex;align-items:center;gap:11px;padding:18px 16px 16px}
.bt-logo{width:40px;height:40px;border-radius:var(--radius);flex:none;display:grid;place-items:center;
  background:var(--sidebar-accent);border:1px solid var(--sidebar-border);
  color:var(--sidebar-foreground);position:relative}

.bt-brand-t{min-width:0}
.bt-brand-t b{display:block;font-size:16px;font-weight:700;letter-spacing:-.018em;color:#fff;line-height:1.15}
.bt-brand-t span{display:block;font-size:10px;color:var(--bt-side-group);letter-spacing:.04em;margin-top:1px}
.bt-nav{flex:1;min-height:0;overflow-y:scroll;padding:0 0 10px;margin-left:16px;
  border-left:1px solid var(--sidebar-border);
  scrollbar-width:thin;scrollbar-color:var(--bt-rule) transparent}
.bt-nav::-webkit-scrollbar{width:11px}
.bt-nav::-webkit-scrollbar-track{background:var(--bt-rule-2);border-radius:6px;margin:6px 3px}
.bt-nav::-webkit-scrollbar-thumb{background:var(--bt-rule);border-radius:6px;
  border:3px solid transparent;background-clip:content-box;min-height:40px}
.bt-nav::-webkit-scrollbar-thumb:hover{background:var(--bt-accent);background-clip:content-box}
.bt-grp{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;
  color:var(--bt-side-group);padding:13px 12px 5px;margin:0 10px}
.bt-mi{display:flex;align-items:center;gap:10px;padding:8px 12px;margin:0 10px;font-size:14px;
  cursor:pointer;color:var(--sidebar-foreground);border-radius:var(--radius-md);
  user-select:none;min-height:38px}
.bt-mi:hover{background:var(--sidebar-accent)}
.bt-mi .bt-dot{width:4px;height:4px;border-radius:50%;background:currentColor;opacity:.4;flex:none}
.bt-mi .bt-mi-ic{width:20px;height:20px;flex:none;display:grid;place-items:center;opacity:.8}
.bt-mi .bt-mi-ic svg{width:18px;height:18px;display:block}
.bt-mi.on .bt-mi-ic{opacity:1}
.bt-mi.on{background:var(--sidebar-accent);font-weight:600;color:var(--sidebar-foreground)}
.bt-mi.on .bt-dot{background:#fff;opacity:1}
.bt-mi .bt-soon{margin-left:auto;font-size:8.5px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;opacity:.4}
.bt-back{border-top:1px solid var(--bt-rule);padding:12px 16px;font-size:12px;cursor:pointer;
  color:var(--bt-side-group);display:flex;align-items:center;gap:7px}
.bt-back:hover{color:var(--bt-side-ink)}

/* main */
.bt-main{flex:1;display:flex;flex-direction:column;min-width:0}

/* Help drawer: the manual beside the screen rather than on top of it or in
   another tab, so a field and its explanation can be read together. It lives
   outside the re-rendered shell, so typing in a form never reloads it. */
#bt-help{position:absolute;top:0;right:0;bottom:0;z-index:40;
  width:clamp(380px,46vw,760px);display:flex;flex-direction:column;
  background:var(--bt-card);border-left:1px solid var(--bt-rule);
  box-shadow:-18px 0 44px rgba(0,0,0,.16);
  transform:translateX(100%);transition:transform .22s ease}
#bt-help.open{transform:none}
#bt-help .bt-help-top{display:flex;align-items:center;gap:10px;flex:none;
  height:52px;padding:0 10px 0 18px;border-bottom:1px solid var(--bt-rule);
  background:var(--bt-chrome-2)}
#bt-help .bt-help-top b{font-size:13.5px;font-weight:600;color:var(--bt-ink);flex:1}
#bt-help iframe{flex:1;width:100%;border:0;display:block;background:#f0f4f8}
#bt-help .bt-help-x{width:30px;height:30px;border:none;border-radius:7px;cursor:pointer;
  background:transparent;color:var(--bt-subtle);font-size:19px;line-height:1;padding:0}
#bt-help .bt-help-x:hover{background:var(--bt-rule-2);color:var(--bt-ink)}
/* the tab on the drawer's edge, as the manual has on its sidebar */
#bt-help .bt-help-tab{position:absolute;left:-18px;top:50%;margin-top:-26px;
  width:18px;height:52px;border:none;border-radius:7px 0 0 7px;cursor:pointer;
  background:var(--bt-chrome-2);border-left:1px solid var(--bt-rule);
  border-top:1px solid var(--bt-rule);border-bottom:1px solid var(--bt-rule);
  color:var(--bt-subtle);font-size:13px;line-height:1;padding:0}
#bt-help .bt-help-tab:hover{color:var(--bt-ink)}
#bt-app.bt-helping .bt-main{margin-right:clamp(380px,46vw,760px)}
@media (max-width:900px){
  #bt-help{width:100%}
  #bt-app.bt-helping .bt-main{margin-right:0}
}
.bt-top{height:60px;flex:none;display:flex;align-items:center;gap:11px;padding:0 20px;
  background:var(--opening-surface);border-bottom:1px solid var(--border)}
.bt-crumb{font-size:12.5px;color:var(--bt-subtle)}
.bt-crumb b{color:var(--bt-ink);font-weight:600}
.bt-sp{margin-left:auto;display:flex;align-items:center;gap:9px}
.bt-pill{font-size:9.5px;font-weight:700;letter-spacing:.06em;padding:3px 9px;border-radius:20px;
  background:var(--bt-accent-soft);color:var(--bt-accent-ink)}
.bt-btn{font-family:inherit;font-size:13px;font-weight:500;padding:0 16px;height:36px;
  border-radius:9px;cursor:pointer;border:1px solid var(--border);
  background:var(--opening-surface);color:var(--bt-ink);white-space:nowrap;
  display:inline-flex;align-items:center;gap:7px}
.bt-btn:hover{border-color:var(--bt-accent);color:var(--bt-accent-ink)}
.bt-btn.pri{background:var(--bt-primary);border-color:var(--bt-primary);color:var(--bt-primary-ink);font-weight:600}
.bt-btn.pri:hover{filter:brightness(1.07);color:var(--bt-on-accent)}
.bt-btn.danger{color:var(--bt-bad);border-color:var(--bt-bad)}
.bt-btn.sm{font-size:12px;padding:0 10px;height:28px;border-radius:5px}
.bt-btn:disabled{opacity:.45;cursor:not-allowed}




.bt-scroll{flex:1;overflow-y:auto;background-image:var(--bt-canvas);
  padding:32px max(24px,env(safe-area-inset-right,0px)) 72px max(24px,env(safe-area-inset-left,0px))}
.bt-wrap{max-width:1152px;margin:0 auto}
.bt-h{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:18px}
/* A form long enough to scroll keeps its Cancel / Save pair in view, rather
   than stranding them at the top of the page. The negative offset cancels the
   scroller's own 32px top padding so the bar lands flush with the edge. */
.bt-h.stick{position:sticky;top:-32px;z-index:6;margin:-12px 0 12px;padding:14px 0 12px;
  background-image:var(--bt-canvas);background-attachment:local;
  border-bottom:1px solid var(--bt-line)}
.bt-h h1{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.2}
.bt-h p{margin:4px 0 0;font-size:12.5px;color:var(--bt-subtle);max-width:64ch}
.bt-h .bt-sp{margin-left:auto}

/* kpi strip — always the dark tile treatment, in both themes */
.bt-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:18px}
.bt-kpi{background:var(--bt-kpi-bg);border:1px solid var(--bt-kpi-border);
  border-radius:var(--radius-card);padding:18px 20px;box-shadow:var(--bt-shadow)}
.bt-kpi .l{font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:var(--bt-kpi-label)}
.bt-kpi .v{font-size:27px;font-weight:600;letter-spacing:-.025em;margin-top:4px;color:var(--bt-kpi-value);
  font-variant-numeric:tabular-nums}
.bt-kpi .v.acc{color:var(--bt-kpi-acc)}
.bt-kpi .s{font-size:10.5px;color:var(--bt-kpi-sub);margin-top:2px}

/* cards + tables */
.bt-card{background:var(--bt-card);border:1px solid var(--border);border-radius:var(--radius-card);
  box-shadow:var(--bt-shadow);overflow:hidden}
.bt-card+.bt-card{margin-top:16px}
.bt-ch{padding:15px 20px;border-bottom:1px solid var(--bt-rule-2);display:flex;align-items:center;
  gap:10px;flex-wrap:wrap;background:var(--bt-chrome-2)}
.bt-ch h2{margin:0;font-size:14px;font-weight:600;letter-spacing:-.01em}
.bt-ch .bt-sp{margin-left:auto}
.bt-cb{padding:20px}
.bt-tscroll{overflow-x:auto}
table.bt-t{width:100%;border-collapse:collapse;font-size:12.5px}
/* Sentence case at a readable size, the way the reference sets a table head:
   a column name is a word, not a label. */
table.bt-t th{text-align:left;font-size:11.5px;font-weight:700;text-transform:none;letter-spacing:normal;
  color:var(--bt-subtle);padding:13px 16px;border-bottom:1px solid var(--bt-rule);white-space:nowrap}
table.bt-t td{padding:13px 16px;border-bottom:1px solid var(--bt-rule-2);vertical-align:middle}
table.bt-t tr:last-child td{border-bottom:0}
table.bt-t tbody tr:hover{background:var(--bt-rule-2)}
td.bt-n{font-family:var(--bt-mono);font-size:12px;text-align:right;white-space:nowrap;
  font-variant-numeric:tabular-nums}
td.bt-m{font-family:var(--bt-mono);font-size:11.5px}
td.bt-a{text-align:right;white-space:nowrap}
.bt-neg{color:var(--bt-bad)}

/* A full pill with a tinted outline, as the reference draws a status. */
.bt-tag{display:inline-block;font-size:11px;font-weight:600;padding:3px 11px;border-radius:999px;
  white-space:nowrap;border:1px solid transparent}
.bt-tag.active{background:#F0FDF4;color:#047857;border-color:#A7F3D0}
.bt-tag.pending{background:#FEFCE8;color:#A65F00;border-color:#FDE68A}
.bt-tag.dormant,.bt-tag.inactive{background:var(--bt-rule-2);color:var(--bt-subtle);border-color:var(--bt-rule)}
.bt-tag.closed{background:#FEF2F2;color:#B42318;border-color:#FECACA}
.bt-tag.current{background:rgba(96,165,250,.14);color:#60A5FA}
.bt-tag.savings{background:rgba(52,211,153,.14);color:#34D399}
.bt-tag.term_deposit{background:var(--bt-accent-soft);color:var(--bt-accent-ink)}
#bt-app .bt-tag.current{background:#E6F1FB;color:#0C447C}
#bt-app .bt-tag.savings{background:#E1F5EE;color:#085041}

.bt-seg{display:inline-block;font-size:10px;font-weight:700;padding:2px 8px;border-radius:5px;
  font-family:var(--bt-mono);letter-spacing:-.01em}
.bt-seg.credit{background:rgba(74,222,128,.13);color:var(--bt-ok)}
.bt-seg.overdraft_within_limit{background:var(--bt-accent-soft);color:var(--bt-accent-ink)}
.bt-seg.overdraft_excess{background:rgba(248,113,113,.15);color:var(--bt-bad)}

/* forms */
.bt-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:20px}
/* auto-fill keeps the empty columns, so a row holding two fields shows them
   at field width rather than stretching each across half the card. */
.bt-g.fill{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
.bt-f{display:flex;flex-direction:column;gap:6px;min-width:0}
.bt-f.wide{grid-column:1/-1}
.bt-f label{font-size:12px;font-weight:600;color:var(--bt-ink)}
#bt-app .bt-help-q{
  display:inline-flex;align-items:center;justify-content:center;
  width:15px;height:15px;min-width:15px;padding:0;margin-left:6px;
  border:none;border-radius:50%;cursor:pointer;
  background:var(--bt-accent);color:#fff;
  font-size:10px;font-weight:700;line-height:1;vertical-align:1px;
  opacity:.55;transition:opacity .12s}
#bt-app .bt-help-q:hover{opacity:1}
#bt-app .bt-manual{display:inline-flex;align-items:center;gap:6px}
#bt-app .bt-manual svg{width:14px;height:14px}
.bt-f .hint{font-size:10.5px;color:var(--bt-subtle);line-height:1.4}
/* A visible resting border. This read "1px solid var(--border)", and
   --border is not defined in this scope: an invalid shorthand drops the whole
   declaration, so fields had NO border at all until focus set border-color.
   Mixed from the ink colour instead, so it holds in both themes. */
#bt-app input,#bt-app select{font-family:inherit;font-size:14px;color:var(--bt-ink);height:36px;
  background:var(--opening-surface);border-radius:var(--radius-md);
  border:1px solid color-mix(in oklab, var(--bt-ink) 26%, var(--opening-surface));
  padding:0 10px;width:100%;transition:border-color .12s, box-shadow .12s}
#bt-app input:hover:not(:disabled),#bt-app select:hover:not(:disabled){
  border-color:color-mix(in oklab, var(--bt-ink) 45%, var(--opening-surface))}
#bt-app input:disabled,#bt-app select:disabled{
  border-color:color-mix(in oklab, var(--bt-ink) 14%, var(--opening-surface));
  background:var(--bt-chrome-2);color:var(--bt-subtle)}
#bt-app textarea{background:var(--opening-surface)}
#bt-app input:focus,#bt-app select:focus{outline:none;border-color:var(--primary);
  box-shadow:0 0 0 3px color-mix(in oklab, var(--primary) 26%, transparent)}
#bt-app input[type=number]{font-family:var(--bt-mono)}
.bt-err:not(:empty){color:var(--bt-bad);font-size:12px;font-weight:500;padding:0 16px 13px}

/* groups on the product screen */
.bt-fs{border:0;margin:0;padding:0}
.bt-fs+.bt-fs{margin-top:18px}
.bt-fs legend{display:flex;align-items:center;gap:9px;flex-wrap:wrap;width:100%;padding:0 0 9px;
  border-bottom:1px solid var(--bt-rule-2);margin-bottom:13px}
.bt-fs legend b{font-size:12.5px;font-weight:700}
.bt-fs legend em{font-style:normal;font-size:11px;color:var(--bt-subtle);margin-left:auto}
.bt-gb{font-family:var(--bt-mono,ui-monospace,'SF Mono',Menlo,monospace);
  font-size:9.5px;font-weight:600;letter-spacing:.01em;text-transform:none;
  padding:2px 7px;border-radius:5px;border:1px solid;white-space:nowrap}
.bt-gb.com{background:var(--bt-rule-2);color:var(--bt-subtle);border-color:var(--bt-rule)}
.bt-gb.acc,.bt-gb.int{background:rgba(96,165,250,.13);color:#60A5FA;border-color:rgba(96,165,250,.3)}
.bt-gb.dep{background:var(--bt-accent-soft);color:var(--bt-accent-ink);border-color:rgba(255,122,0,.3)}
.bt-gb.ovr{background:rgba(248,113,113,.13);color:#F87171;border-color:rgba(248,113,113,.3)}
.bt-gb.sav{background:rgba(52,211,153,.13);color:#34D399;border-color:rgba(52,211,153,.3)}
#bt-app .bt-gb.acc,#bt-app .bt-gb.int{background:#E6F1FB;color:#0C447C;border-color:#BBD7F0}
#bt-app .bt-gb.ovr{background:#FDECEB;color:#A3231F;border-color:#F0BDBA}
#bt-app .bt-gb.sav{background:#E6F3EE;color:#0F6B4F;border-color:#A9D6C6}
.bt-dim{opacity:.4}
.bt-note-sg{background:var(--bt-accent-soft);border:1px solid var(--bt-rule);
  border-left:3px solid var(--bt-accent);border-radius:8px;padding:10px 13px;
  font-size:11.5px;line-height:1.6;color:var(--bt-ink)}
.bt-note-sg b{font-weight:600}

.bt-empty{padding:46px 20px;text-align:center;color:var(--bt-subtle)}
.bt-empty b{display:block;font-size:15px;color:var(--bt-ink);margin-bottom:6px;font-weight:600}
.bt-empty p{margin:0 auto 14px;max-width:46ch;font-size:12.5px}

.bt-soonpage{padding:60px 20px;text-align:center}
.bt-soonpage .ic{font-size:34px;opacity:.3;margin-bottom:10px}
.bt-soonpage b{display:block;font-size:17px;font-weight:600;margin-bottom:6px}
.bt-soonpage p{margin:0 auto;max-width:48ch;font-size:13px;color:var(--bt-subtle);line-height:1.6}

.bt-dtop{display:flex;align-items:center;justify-content:space-between;gap:16px}
.bt-summary{background:var(--bt-card);border:1px solid var(--bt-rule);border-radius:12px;
  padding:14px 16px;margin-bottom:14px}
.bt-summary-t{font-size:12px;font-weight:650;text-transform:uppercase;letter-spacing:.06em;
  color:var(--bt-subtle);margin-bottom:12px}
.bt-summary-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px 20px}
.bt-sum-l{font-size:11px;color:var(--bt-subtle);margin-bottom:3px}
.bt-sum-v{font-size:13.5px;font-weight:550;line-height:1.35}
.bt-dtabs{display:flex;gap:4px;border-bottom:1px solid var(--bt-rule);margin-bottom:14px;
  overflow-x:auto}
.bt-dtab{appearance:none;background:none;border:0;border-bottom:2px solid transparent;
  padding:9px 14px;font:inherit;font-size:13px;color:var(--bt-subtle);cursor:pointer;
  white-space:nowrap}
.bt-dtab:hover{color:var(--bt-ink)}
.bt-dtab.active{color:var(--bt-ink);font-weight:600;border-bottom-color:var(--bt-accent)}
.bt-dbody{min-height:200px}
.bt-txnf{display:flex;flex-wrap:wrap;gap:12px;margin-top:12px}
.bt-txnf .bt-f{min-width:150px;flex:0 1 auto}
.bt-sched-ovl{position:fixed;inset:0;z-index:4200;background:rgba(15,15,20,.55);
  display:flex;align-items:center;justify-content:center;padding:24px}
.bt-sched{background:var(--bt-card);border:1px solid var(--bt-rule);border-radius:14px;
  width:min(1180px,100%);max-height:88vh;display:flex;flex-direction:column;overflow:hidden;
  box-shadow:0 24px 60px rgba(0,0,0,.3)}
.bt-sched-h{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;
  padding:16px 20px;border-bottom:1px solid var(--bt-rule)}
.bt-sched-t{font-size:15px;font-weight:650}
.bt-sched-s{font-size:12px;color:var(--bt-subtle);margin-top:3px}
.bt-sched-b{overflow:auto;padding:0 20px;background:var(--bt-card)}
.bt-sched-f{display:flex;align-items:center;justify-content:space-between;gap:16px;
  padding:14px 20px;border-top:1px solid var(--bt-rule);background:var(--bt-chrome-2)}
.bt-sched-n{font-size:11.5px;color:var(--bt-subtle);line-height:1.5;max-width:620px}
.bt-sched .bt-raw{font-family:var(--bt-mono);font-size:11px;color:var(--bt-subtle)}
.bt-adj{display:inline-block;margin-left:5px;padding:0 4px;border-radius:4px;font-size:10px;
  font-weight:600;background:var(--bt-accent-soft);color:var(--bt-accent-ink)}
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

/* collapsible groups */
.bt-grp{display:flex;align-items:center;gap:7px;cursor:pointer;user-select:none}
.bt-grp:hover{color:var(--bt-side-ink)}
.bt-grp .bt-n{font-size:8.5px;opacity:.55;font-variant-numeric:tabular-nums;font-weight:600}
.bt-grp .bt-chev{margin-left:auto;font-size:8px;opacity:.5;transition:transform .14s;display:inline-block}
.bt-grp.on .bt-chev{transform:rotate(90deg);opacity:.8}
.bt-items[hidden]{display:none}

/* ── bridge to the Loan Management screens ───────────────────────────────
   loans.js writes every colour as var(--fg), var(--border1) and so on, each
   with a light-mode fallback. Redefining those names on #bt-app hands its
   screens Bancatola's palette without touching loans.js: the fallbacks never
   fire, and both themes follow for free. --sidebar-width and --header-height
   are here because .main-content and the full-bleed sections size themselves
   against them. */
#bt-app{
  --fg:var(--bt-ink); --text-main:var(--bt-ink); --text:var(--bt-ink);
  --fg2:var(--bt-subtle); --text-muted:var(--bt-subtle);
  --border1:var(--bt-rule); --border:var(--bt-rule); --border-light:var(--bt-rule-2);
  --card-bg:var(--bt-card); --surface:var(--bt-card); --bg:var(--bt-body);
  --accent:var(--bt-accent-ink); --table-head-bg:var(--bt-chrome-2);
  --hover-bg:var(--bt-rule-2); --input-bg:var(--bt-body); --input-readonly-bg:var(--bt-chrome-2);
  --header-height:56px; --sidebar-width:0px;
}
#bt-app.bt-loanmode .bt-scroll{padding:0}
#bt-app.bt-loanmode .bt-wrap{max-width:none}
#bt-app .bt-adopted{margin-left:0;background:transparent;min-height:0}
/* A borrowed screen draws its own Home / Module / Page trail, which duplicates
   Bancatola's breadcrumb and points at a Home this app has not got. */
#bt-app .bt-adopted > .breadcrumb{display:none}
#bt-app .bt-adopted textarea{background:var(--bt-body);color:var(--bt-ink);border-color:var(--bt-rule)}
#bt-loan-host{min-height:240px}
#bt-loan-wait{padding:40px;text-align:center;color:var(--bt-subtle);font-size:13px}

/* eyebrow above a page title, as in the source design */
.bt-eyebrow{font-size:12px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;
  color:var(--primary);margin-bottom:8px}

/* the two-part swatch from the handoff */
.bt-sw{--sw-menu:var(--opening-orange);--sw-start:var(--opening-orange);--sw-end:var(--sw-start);
  display:grid;grid-template-columns:10px 22px;width:32px;height:24px;flex-shrink:0;
  overflow:hidden;border:1px solid var(--border);border-radius:4px}
.bt-sw[data-menu="blue"]{--sw-menu:var(--opening-blue)}
.bt-sw[data-menu="green"]{--sw-menu:var(--opening-green)}
.bt-sw[data-menu="violet"]{--sw-menu:var(--opening-violet-2)}
.bt-sw[data-content="violet"]{--sw-start:var(--opening-violet-2);--sw-end:var(--opening-violet)}
.bt-sw[data-content="blue"],
.bt-sw[data-content="blue-to-orange"]{--sw-start:var(--opening-blue)}
.bt-sw[data-content="green"]{--sw-start:var(--opening-green);--sw-end:var(--opening-green)}
.bt-sw[data-content="blue-to-orange"]{--sw-end:var(--opening-orange)}
.bt-sw[data-content="orange-to-blue"]{--sw-end:var(--opening-blue)}
.bt-sw>:first-child{background:var(--sw-menu)}
.bt-sw>:last-child{background:linear-gradient(110deg,var(--sw-start),var(--sw-end))}

/* the three account-type cards at the head of the product form */
.bt-types{display:grid;gap:12px;grid-template-columns:1fr;margin-bottom:22px}
@media (min-width:760px){ .bt-types{grid-template-columns:repeat(3,1fr)} }
.bt-type{display:flex;align-items:flex-start;gap:11px;padding:14px 15px;cursor:pointer;
  border:1px solid var(--border);border-radius:var(--radius);background:var(--opening-surface)}
.bt-type:hover{border-color:var(--primary)}
.bt-type.on{border-color:var(--primary);box-shadow:0 0 0 2px color-mix(in oklab,var(--primary) 22%,transparent)}
/* #bt-app input is an id selector and outranks a class, so the radio needs the
   id here too or it keeps width:100% and height:36px and swallows the card. */
#bt-app .bt-type input{width:16px;height:16px;min-width:16px;flex:none;
  margin:2px 0 0;padding:0;accent-color:var(--primary)}
.bt-type-t{min-width:0}
.bt-type-t b{display:block;font-size:13.5px;font-weight:600;color:var(--bt-ink);line-height:1.3}
.bt-type-t em{display:block;font-style:normal;font-size:11.5px;color:var(--bt-subtle);
  line-height:1.45;margin-top:4px}
.bt-type.locked{opacity:.55;cursor:not-allowed}
.bt-type.locked:hover{border-color:var(--border)}
.bt-sub{font-size:12.5px;font-weight:700;margin:20px 0 12px;padding-bottom:9px;
  border-bottom:1px solid var(--bt-rule-2);color:var(--bt-ink)}
.bt-sub em{font-style:normal;font-weight:400;color:var(--bt-subtle);margin-left:8px}

/* account opening */
.bt-open-grid{display:grid;gap:40px;margin-top:32px}
@media (min-width:1024px){ .bt-open-grid{grid-template-columns:minmax(0,1fr) 240px} }
.bt-open-form{min-width:0;display:flex;flex-direction:column;gap:32px}
.bt-sect h2{margin:0 0 14px;font-size:15px;font-weight:600;display:flex;align-items:center;gap:9px;
  color:var(--bt-ink);padding-bottom:12px;border-bottom:1px solid var(--border)}
.bt-sect h2 svg{color:var(--primary)}
.bt-open-grid2{display:grid;gap:20px}
@media (min-width:640px){ .bt-open-grid2{grid-template-columns:repeat(2,minmax(0,1fr))} }
.bt-aside{min-width:0;border-top:1px solid var(--border);padding-top:24px}
@media (min-width:1024px){
  .bt-aside{border-top:0;border-left:1px solid var(--border);padding:0 0 0 24px}
}
.bt-aside h3{margin:0 0 12px;font-size:13px;font-weight:600}
.bt-aside dl{margin:0;display:flex;flex-direction:column;gap:11px}
.bt-aside dt{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;
  color:var(--bt-subtle)}
.bt-aside dd{margin:2px 0 0;font-size:13px}
.bt-open-acts{display:flex;align-items:center;gap:12px;margin-top:8px}
.bt-open-acts .right{margin-left:auto}
.bt-badge{display:inline-block;border:1px solid var(--border);background:var(--opening-surface);
  border-radius:var(--radius-md);padding:5px 11px;font-size:12px;color:var(--bt-subtle)}

/* ── the guided view: one question at a time, down a numbered rail ────── */
.bt-wiz{display:flex;flex-direction:column}
.bt-wz{display:grid;grid-template-columns:34px 1fr;gap:16px;align-items:stretch}
.bt-wz-rail{display:flex;flex-direction:column;align-items:center;padding-top:16px}
.bt-wz-num{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-size:12.5px;font-weight:650;flex:none;border:1.5px solid var(--bt-rule);
  color:var(--bt-subtle);background:var(--bt-card)}
.bt-wz.on   .bt-wz-num{border-color:var(--bt-accent);color:var(--bt-accent);
  box-shadow:0 0 0 4px var(--bt-accent-soft)}
.bt-wz.done .bt-wz-num{background:var(--bt-accent);border-color:var(--bt-accent);color:var(--bt-on-accent)}
.bt-wz-line{flex:1;width:2px;background:var(--bt-rule);margin:8px 0 0}
.bt-wz.done .bt-wz-line{background:var(--bt-accent)}
.bt-wz:last-child .bt-wz-line{display:none}
.bt-wz-body{min-width:0;padding-bottom:14px}
.bt-wz-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:15px 20px}
.bt-wz-head h3{margin:0;font-size:14px;font-weight:650;color:var(--bt-ink)}
.bt-wz-head p{margin:3px 0 0;font-size:11.5px;color:var(--bt-subtle);width:100%}
.bt-wz-sp{margin-left:auto;display:flex;gap:8px;align-items:center}
.bt-wz-st{font-size:10.5px;font-weight:650;letter-spacing:.055em;text-transform:uppercase;
  border-radius:var(--radius-md);padding:3px 9px;border:1px solid var(--bt-rule);color:var(--bt-subtle)}
.bt-wz-st.ready{border-color:var(--bt-accent);color:var(--bt-accent);background:var(--bt-accent-soft)}
.bt-wz-st.done{border-color:var(--bt-ok);color:var(--bt-ok)}
.bt-wz.wait .bt-wz-body{opacity:.55}
.bt-wz-sum{padding:0 20px 15px;font-size:12px;color:var(--bt-subtle);display:flex;gap:18px;flex-wrap:wrap}
.bt-wz-sum b{color:var(--bt-ink);font-weight:600}
.bt-wz-foot{padding:0 20px 18px;display:flex;gap:9px;align-items:center}
.bt-wz-err{color:var(--bt-bad);font-size:12px}
.bt-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px;margin-bottom:16px}
.bt-bar{height:7px;border-radius:99px;background:var(--bt-rule);overflow:hidden;margin-top:9px}
.bt-bar i{display:block;height:100%;background:var(--bt-accent);border-radius:99px;
  transition:width .25s ease}

/* palette picker */
.bt-pal-btn{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;
  flex:none;border:1px solid var(--bt-rule);border-radius:8px;background:#fff;color:var(--bt-ink-2);
  cursor:pointer;padding:0}
.bt-pal-btn:hover{border-color:var(--bt-accent)}
.bt-pal-wrap{position:relative}
.bt-pal-menu{position:absolute;top:38px;right:0;z-index:40;width:290px;background:#fff;
  border:1px solid var(--bt-rule);border-radius:12px;box-shadow:0 10px 36px rgba(15,23,42,.16);
  padding:7px;overflow:hidden}
.bt-pal-h{padding:9px 11px 8px;font-size:13.5px;font-weight:700;color:var(--bt-ink)}
.bt-pal-row{width:100%;display:flex;align-items:center;gap:11px;padding:9px 11px;border:0;
  border-radius:8px;background:transparent;cursor:pointer;text-align:left;font-family:inherit;
  font-size:13px;color:var(--bt-ink)}
.bt-pal-row:hover{background:var(--bt-chrome-2)}
.bt-pal-dot{width:7px;height:7px;border-radius:50%;flex:none;background:transparent}
.bt-pal-row.on .bt-pal-dot{background:var(--bt-ink)}
.bt-pal-sw{width:26px;height:26px;border-radius:5px;flex:none;border:1px solid rgba(15,23,42,.12)}

/* sign-in, built from the source design */
.bt-login{flex:1;display:flex;flex-direction:column;position:relative;overflow-y:auto;
  background:
    radial-gradient(760px 420px at 2% 104%, rgba(253,186,116,.70), transparent 62%),
    radial-gradient(820px 460px at 99% 101%, rgba(147,197,253,.72), transparent 62%),
    linear-gradient(180deg,#FFFFFF 0%,#FDFDFE 58%,#F7FAFF 100%)}
.bt-login-top{display:flex;align-items:center;gap:11px;
  padding:20px max(16px,env(safe-area-inset-right,0px)) 0 max(16px,env(safe-area-inset-left,0px))}
.bt-login-tile{width:42px;height:42px;border-radius:11px;flex:none;display:grid;place-items:center;
  background:#FFEDD5;color:var(--bt-orange)}
.bt-login-word{font-size:19px;font-weight:700;letter-spacing:-.02em;color:var(--bt-ink)}
.bt-login-word b{color:var(--bt-blue);font-weight:700}
.bt-login-mid{flex:1;display:flex;align-items:center;justify-content:center;
  padding:28px max(16px,env(safe-area-inset-right,0px)) 48px max(16px,env(safe-area-inset-left,0px))}
.bt-login-col{width:100%;max-width:452px}
.bt-login-col h1{margin:0;font-size:41px;font-weight:700;letter-spacing:-.033em;text-align:center;
  line-height:1.08;color:var(--bt-ink)}
.bt-login-sub{margin:11px 0 30px;font-size:15px;color:var(--bt-subtle);text-align:center}
.bt-oauth{width:100%;display:flex;align-items:center;justify-content:center;gap:11px;
  font-family:inherit;font-size:14.5px;font-weight:600;padding:13px;border-radius:10px;cursor:pointer;
  border:1px solid var(--bt-rule);background:#fff;color:var(--bt-ink);margin-bottom:11px}
.bt-oauth:hover{border-color:rgba(15,23,42,.24);box-shadow:0 1px 3px rgba(15,23,42,.06)}
.bt-oauth-mark{width:19px;height:19px;border-radius:50%;display:grid;place-items:center;flex:none;
  font-weight:700;font-size:12px}
.bt-or{display:flex;align-items:center;gap:14px;margin:19px 0;color:var(--bt-subtle);font-size:13px}
.bt-or::before,.bt-or::after{content:'';flex:1;height:1px;background:var(--bt-rule)}
.bt-login .bt-f label{font-size:14px;font-weight:600;color:var(--bt-ink)}
.bt-login .bt-f input{padding:13px 14px;font-size:14.5px;border-radius:9px}
.bt-login-lrow{display:flex;align-items:baseline;justify-content:space-between}
.bt-login-link{background:none;border:0;font-family:inherit;font-size:13.5px;font-weight:500;
  color:var(--bt-blue);cursor:pointer;padding:0}
.bt-login-link:hover{text-decoration:underline}
.bt-login-go{width:100%;margin-top:22px;padding:14px;font-size:15px;font-weight:600;
  border-radius:9px;border:0;background:var(--bt-blue);color:#fff;cursor:pointer;
  display:flex;align-items:center;justify-content:center;gap:9px;font-family:inherit}
.bt-login-go:hover{background:#1748C4}
.bt-login-new{margin-top:22px;text-align:center;font-size:14px;color:var(--bt-subtle)}
.bt-login-new button{background:none;border:0;font-family:inherit;font-size:14px;font-weight:700;
  color:var(--bt-orange);cursor:pointer;padding:0}
.bt-login-err{background:#FEF2F2;color:var(--bt-bad);font-size:13px;font-weight:500;
  padding:11px 13px;border-radius:9px;margin-bottom:16px}
.bt-login-foot{padding:0 0 22px;text-align:center;font-size:13px;color:var(--bt-subtle)}
.bt-login-foot button{background:none;border:0;font-family:inherit;font-size:13px;
  color:var(--bt-subtle);cursor:pointer}
.bt-login-foot button:hover{color:var(--bt-ink)}
.bt-chooser{margin-top:4px;border:1px solid var(--bt-rule);border-radius:10px;overflow:hidden;
  background:#fff}
.bt-chooser-h{padding:10px 15px;font-size:11px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;color:var(--bt-subtle);background:var(--bt-chrome-2);
  border-bottom:1px solid var(--bt-rule-2)}
.bt-chooser-row{width:100%;display:flex;align-items:center;gap:12px;padding:11px 15px;cursor:pointer;
  border:0;border-bottom:1px solid var(--bt-rule-2);background:transparent;text-align:left;
  font-family:inherit}
.bt-chooser-row:last-child{border-bottom:0}
.bt-chooser-row:hover{background:var(--bt-chrome-2)}
.bt-chooser-row b{display:block;font-size:13.5px;font-weight:600;color:var(--bt-ink)}
.bt-chooser-row em{display:block;font-style:normal;font-size:12px;color:var(--bt-subtle)}
.bt-chooser-row.muted b{color:var(--bt-subtle);font-weight:500}
.bt-avatar{width:32px;height:32px;border-radius:50%;flex:none;display:grid;place-items:center;
  background:var(--bt-blue);color:#fff;font-size:12px;font-weight:700}
.bt-avatar.ghost{background:transparent;border:1px dashed var(--bt-rule);color:var(--bt-subtle)}
.bt-avatar.sm{width:26px;height:26px;font-size:10.5px;background:var(--bt-chrome);color:#fff}
@media (max-width:520px){ .bt-login-col h1{font-size:32px} }

/* sign-in */







.bt-or::before,.bt-or::after{content:'';flex:1;height:1px;background:var(--bt-rule)}
.bt-chooser-h{padding:9px 14px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;
  color:var(--bt-subtle);background:var(--bt-chrome-2);border-bottom:1px solid var(--bt-rule-2)}
.bt-chooser-row{width:100%;display:flex;align-items:center;gap:11px;padding:10px 14px;cursor:pointer;
  border:0;border-bottom:1px solid var(--bt-rule-2);background:transparent;text-align:left;font-family:inherit}
.bt-chooser-row:last-child{border-bottom:0}
.bt-chooser-row:hover{background:var(--bt-rule-2)}
.bt-chooser-row b{display:block;font-size:12.5px;font-weight:600;color:var(--bt-ink)}
.bt-chooser-row em{display:block;font-style:normal;font-size:11px;color:var(--bt-subtle)}
.bt-chooser-row.muted b{color:var(--bt-subtle);font-weight:500}
.bt-avatar{width:30px;height:30px;border-radius:50%;flex:none;display:grid;place-items:center;
  background:var(--bt-accent);color:var(--bt-on-accent);font-size:11.5px;font-weight:700}
.bt-avatar.ghost{background:transparent;border:1px dashed var(--bt-rule);color:var(--bt-subtle)}
.bt-avatar.sm{width:26px;height:26px;font-size:10.5px}



/* who is signed in */
.bt-whoami{display:flex;align-items:center;gap:9px;padding-left:11px;margin-left:2px;
  border-left:1px solid var(--bt-rule)}
.bt-whoami-t b{display:block;font-size:11.5px;font-weight:600;line-height:1.25}
.bt-whoami-t em{display:block;font-style:normal;font-size:10px;color:var(--bt-subtle);line-height:1.25}
@media (max-width:980px){ .bt-whoami-t{display:none} }
@media (max-width:820px){ .bt-whoami{display:none} }

/* a parameter card: the field, then its Save */
.bt-param-row{display:flex;align-items:flex-start;gap:18px}
.bt-param-row .bt-f{flex:1;max-width:420px}
.bt-param-row .bt-btn{margin-left:auto;margin-top:21px}
#bt-app .bt-adopted .btn-create-fee,
#bt-app .bt-adopted .btn-primary,
#bt-app .bt-adopted .btn-run,
#bt-app .bt-adopted .btn-search{
  background:var(--bt-accent)!important;border-color:var(--bt-accent)!important;
  color:var(--bt-on-accent)!important}
#bt-app .bt-adopted .fee-pag-num,
#bt-app .bt-adopted .li-pag-btn.active,
#bt-app .bt-adopted .fee-pag-next{
  background:var(--bt-accent)!important;border-color:var(--bt-accent)!important;
  color:var(--bt-on-accent)!important}
#bt-app .bt-adopted .btn-create-fee:hover,
#bt-app .bt-adopted .btn-primary:hover,
#bt-app .bt-adopted .btn-run:hover,
#bt-app .bt-adopted .btn-search:hover{filter:brightness(1.07)}
#bt-app .bt-adopted [style*="background:#7c3aed"]{
  background:var(--bt-accent)!important;border-color:var(--bt-accent)!important;color:var(--bt-on-accent)!important}
#bt-app .bt-adopted [style*="color:#7c3aed"]{color:var(--bt-accent-ink)!important}
#bt-app .bt-adopted input[type=checkbox],
#bt-app .bt-adopted input[type=radio]{accent-color:var(--bt-accent)}
#bt-app .bt-adopted .fee-table-wrap{background:var(--bt-card)!important;border-color:var(--bt-rule)!important}
/* These reset buttons carry classes that are not styled anywhere, in the suite
   either, so they fall back to the browser's own chrome. Give them Bancatola's
   secondary button rather than leave them bare. */
#bt-app .bt-adopted .sim-reset-btn,
#bt-app .bt-adopted .li-btn-reset,
#bt-app .bt-adopted .btn-fee-reset{
  font-family:inherit;font-size:12.5px;font-weight:600;padding:7px 16px;border-radius:7px;
  cursor:pointer;border:1px solid var(--bt-rule);background:transparent;color:var(--bt-ink-2)}
#bt-app .bt-adopted .sim-reset-btn:hover,
#bt-app .bt-adopted .li-btn-reset:hover,
#bt-app .bt-adopted .btn-fee-reset:hover{border-color:var(--bt-accent);color:var(--bt-accent-ink)}
`;
  document.head.appendChild(st);
}

/* ── shell ───────────────────────────────────────────────────────────────── */

function btOpen() {
  btInjectCss();
  try { BT.palette = localStorage.getItem(BT_PALETTE_LS) || 'violet-orange'; }
  catch (e) { BT.palette = 'violet-orange'; }

  let app = document.getElementById('bt-app');
  if (!app) {
    app = document.createElement('div');
    app.id = 'bt-app';
    document.body.appendChild(app);
  }
  try {
    const raw = localStorage.getItem(BT_COLLAPSE_LS);
    // First run: everything folded away except the group you land in, which is
    // what makes a 12-group menu usable at all.
    BT.collapsed = new Set(raw ? JSON.parse(raw)
      : BT_MENU.filter(g => g.group).map(g => g.group));
  } catch (e) { BT.collapsed = new Set(); }
  try { BT.rail = localStorage.getItem(BT_RAIL_LS) === '1'; } catch (e) { BT.rail = false; }
  btApplyPalette();
  app.addEventListener('click', btClick);
  app.addEventListener('change', btChange);
  /* The deferred half of the date fix above: once the caret has left the date
     field, anything that depends on its value is re-rendered. */
  app.addEventListener('focusout', function (e) {
    if (!BT.dateDirty) return;
    if (!(e.target.tagName === 'INPUT' && e.target.type === 'date')) return;
    setTimeout(function () {
      const a = document.activeElement;
      if (a && a.tagName === 'INPUT' && a.type === 'date') return;  /* moved to another date box */
      BT.dateDirty = false; btRender();
    }, 0);
  });
  app.addEventListener('input', btInputLive);

  // Every visit starts at the sign-in window; nothing is remembered between
  // openings, which is what makes it demonstrable.
  BT.authed = false; BT.user = null; BT.login = null;
  app.classList.remove('bt-rail');
  app.innerHTML = btViewLogin();
  document.documentElement.style.overflow = 'hidden';
  return;
}

function btBuildShell() {
  const app = document.getElementById('bt-app');
  if (!app) return;
  app.classList.toggle('bt-rail', BT.rail);
  app.innerHTML =
    '<nav class="bt-side"><div id="bt-sidebar"></div></nav>' +
    '<div class="bt-main">' +
      '<div class="bt-top" id="bt-top"></div>' +
      '<div class="bt-scroll"><div class="bt-wrap" id="bt-view"></div></div>' +
    '</div>';
}

function btInputLive(e) {
  if (e.target.tagName !== 'INPUT' || e.target.type === 'date') return;
  const hit = btFilterHit(e.target);
  if (!hit) return;
  let caret = null;
  try { caret = e.target.selectionStart; } catch (e2) { caret = null; }
  /* Typed text, filtered to what a decimal amount can contain. Done here
     rather than with a pattern so the field never silently refuses a key. */
  if (e.target.getAttribute('data-bt-num')) {
    const cleaned = e.target.value.replace(/,/g, '.')
      .replace(/[^0-9.\-]/g, '')
      .replace(/(?!^)-/g, '')
      .replace(/^(-?\d*\.\d*)\./, '$1');
    if (cleaned !== e.target.value) {
      const at = e.target.selectionStart;
      e.target.value = cleaned;
      try { e.target.setSelectionRange(at - 1, at - 1); } catch (e2) { /* ignore */ }
    }
  }
  const dk = e.target.getAttribute('data-k');
  BT.refocus = { sel:'[' + hit.attr + '="' + hit.key + '"]' +
                      (dk ? '[data-k="' + dk + '"]' : ''), pos:caret };
  hit.apply(hit.key, e.target.value, e.target);
  if (hit.attr === 'data-bt-lf') { btRenderLogin(); return; }
  btRender();
}

/* selectionStart is null on email, number and date inputs. Restoring that puts
   the caret at the start and reverses typing, so fall back to the end. */
function btPutCaret(el, pos) {
  if (typeof pos === 'number' && el.setSelectionRange && el.type !== 'date') {
    try { el.setSelectionRange(pos, pos); return; } catch (e) { /* does not apply */ }
  }
  try { const v = el.value; el.value = ''; el.value = v; } catch (e) { /* read-only */ }
}

/* The login window has no sidebar or top bar, so it re-renders on its own. */
function btRenderLogin() {
  const app = document.getElementById('bt-app');
  if (!app) return;
  const act = document.activeElement;
  const key = act && act.getAttribute ? act.getAttribute('data-bt-lf') : null;
  let pos = null;
  try { pos = key ? act.selectionStart : null; } catch (e) { pos = null; }
  app.innerHTML = btViewLogin();
  if (key) {
    const el = app.querySelector('[data-bt-lf="' + key + '"]');
    if (el) { el.focus(); btPutCaret(el, pos); }
  }
}

function btClose() {
  btHelpClose();
  btReleaseLoans();
  const app = document.getElementById('bt-app');
  if (app) app.remove();
  document.documentElement.style.overflow = '';
}

function btSetPalette(id) {
  BT.palette = id;
  BT.palMenu = false;
  btApplyPalette();
  try { localStorage.setItem(BT_PALETTE_LS, id); } catch (e) { /* blocked */ }
  if (BT.authed) btRender(); else btRenderLogin();
}

/* Both attributes go on the app root, which is also what the review dialog
   and the palette menu inherit from — they live inside it, so unlike the
   React original there is no portal to re-tag. */
function btApplyPalette() {
  const app = document.getElementById('bt-app');
  if (!app) return;
  const p = btPalette(BT.palette);
  app.setAttribute('data-opening-menu', p.menu);
  app.setAttribute('data-opening-content', p.content);
  app.setAttribute('data-bt-palette', p.id);
}

function btPaletteMenu() {
  if (!BT.palMenu) return '';
  return '<div class="bt-pal-menu"><div class="bt-pal-h">Account opening palette</div>' +
    BT_PALETTES.map(p =>
      '<button class="bt-pal-row' + (BT.palette === p.id ? ' on' : '') +
        '" data-bt-pal="' + p.id + '">' +
        '<span class="bt-pal-dot"></span>' +
        '<span class="bt-sw" data-menu="' + p.menu + '" data-content="' + p.content +
          '" aria-hidden="true"><span></span><span></span></span>' +
        '<span>' + btEsc(p.label) + '</span>' +
      '</button>').join('') + '</div>';
}

function btToast(msg, bad) {
  const old = document.querySelector('.bt-toast'); if (old) old.remove();
  const t = document.createElement('div');
  t.className = 'bt-toast' + (bad ? ' bad' : '');
  t.textContent = msg; t.setAttribute('role','status');
  document.body.appendChild(t);
  setTimeout(() => { if (t.parentNode) t.remove(); }, bad ? 5000 : 2800);
}

/* ── borrowed screens ────────────────────────────────────────────────────── */

/* The suite's own #content-loans element is moved into Bancatola rather than
   copied, so every bit of in-screen navigation that targets it — a loan's
   detail page, a form, the back button — lands where the viewer can see it.
   It goes home again the moment Bancatola renders something else. */
const BT_MODULES = {
  loans:    { container:'content-loans',    fn:'renderLoansContent',    load:'loadLoansModule' },
  decision: { container:'content-decision', fn:'renderDecisionContent', load:'loadDecisionModule' },
  accounts: { container:'content-accounts', fn:'renderAccountsContent', load:'loadAccountsModule' }
};

/* Adding a screen built under the Accounts & Deposits card takes one line in
   BT_LOAN_SECTIONS below:
       'bt-<menu-id>': ['accounts', '<section>', '<Title>', '<Subtitle>'],
   plus the matching entry in BT_MENU. The section name is whatever
   _ACCOUNTS_SECTIONS in index.html calls it; nothing else is needed, and the
   screen arrives with Bancatola's chrome and current palette. */

function btReleaseLoans() {
  const id = window._btAdoptedId;
  if (!id || !window._btAdoptedHome) return;
  const el = document.getElementById(id);
  if (!el || el.parentNode === window._btAdoptedHome) { window._btAdoptedId = null; return; }
  el.removeAttribute('style');
  el.classList.remove('bt-adopted');
  el.innerHTML = '';
  window._btAdoptedHome.appendChild(el);
  window._btAdoptedId = null; window._btAdoptedHome = null;
}

function btMountLoans(def) {
  const mod = BT_MODULES[def[0]];
  const app  = document.getElementById('bt-app');
  const view = document.getElementById('bt-view');
  if (!app || !view || !mod) return;
  app.classList.add('bt-loanmode');
  view.innerHTML = '<div id="bt-loan-host"><div id="bt-loan-wait">Loading\u2026</div></div>';

  const start = function () {
    const host = document.getElementById('bt-loan-host');
    const el = document.getElementById(mod.container);
    if (!host || !el) {
      if (host) host.innerHTML = '<div id="bt-loan-wait">That module is not available in this build.</div>';
      return;
    }
    window._btAdoptedHome = window._btAdoptedHome && window._btAdoptedId === mod.container
      ? window._btAdoptedHome : el.parentNode;
    window._btAdoptedId = mod.container;
    el.classList.add('bt-adopted');
    host.innerHTML = '';
    host.appendChild(el);
    window._custFromMod = def[0];
    try {
      window.renderContent(mod.container, def[0], def[1], def[2], def[3]);
    } catch (err) {
      console.error(err);
      el.innerHTML = '<div id="bt-loan-wait">This screen could not be rendered: ' + err.message + '</div>';
    }
  };

  if (typeof window[mod.fn] === 'function') { start(); return; }
  if (typeof window[mod.load] === 'function') {
    window[mod.load]().then(start).catch(function (e) {
      console.error(e);
      const host = document.getElementById('bt-loan-host');
      if (host) host.innerHTML = '<div id="bt-loan-wait">Could not load that module.</div>';
    });
  } else { start(); }
}

/* ── render ──────────────────────────────────────────────────────────────── */

function btRender() {
  if (!BT.authed) { btRenderLogin(); return; }
  if (!document.getElementById('bt-sidebar')) btBuildShell();
  /* Only a render caused by live typing holds its place. A render caused by
     navigation should start at the top, as it always has. */
  const scroller = BT.refocus ? document.querySelector('#bt-app .bt-scroll') : null;
  const keepScroll = scroller ? scroller.scrollTop : null;
  btReleaseLoans();
  const side = document.getElementById('bt-sidebar');
  const top  = document.getElementById('bt-top');
  const view = document.getElementById('bt-view');
  if (!side || !top || !view) return;

  const appEl = document.getElementById('bt-app');
  if (appEl) appEl.classList.toggle('bt-rail', BT.rail);

  /* sidebar */
  const at = (BT.section === 'bt-prod-form' ? btProdParent()
                                           : BT_PARENT[BT.section]) || BT.section;
  let nav = '';
  BT_MENU.forEach(sec => {
    let items = '';
    let holdsCurrent = false;
    sec.items.forEach(it => {
      const here = at === it.id;
      if (here) holdsCurrent = true;
      items += '<div class="bt-mi' + (here ? ' on' : '') + '" data-bt-go="' + it.id + '">' +
               btNavIcon(it.id) + btEsc(it.label) +
               (it.built ? '' : '<span class="bt-soon">soon</span>') + '</div>';
    });
    if (!sec.group) { nav += items; return; }
    // The group you are in is always open, whatever was collapsed before.
    const open = holdsCurrent || !BT.collapsed.has(sec.group);
    const built = sec.items.filter(i => i.built).length;
    nav += '<div class="bt-grp' + (open ? ' on' : '') + '" data-bt-grp="' + btEsc(sec.group) + '">' +
             btEsc(sec.group) +
             (built ? '<span class="bt-n">' + built + '</span>' : '') +
             '<span class="bt-chev">\u25B8</span>' +
           '</div>' +
           '<div class="bt-items"' + (open ? '' : ' hidden') + '>' + items + '</div>';
  });
  side.innerHTML =
    '<div class="bt-brand">' +
      '<div class="bt-logo" title="Logo placeholder">' + BT_MARK + '</div>' +
      '<div class="bt-brand-t"><b>Bancatola</b><span>core banking</span></div>' +
    '</div>' +
    '<div class="bt-nav">' + nav + '</div>' +
    '<div class="bt-back" data-bt-close="1" title="Back to CoreBanking Suite">&larr;<span class="bt-backlabel"> Back to CoreBanking Suite</span></div>';

  /* top bar */
  const t = BT_TITLES[BT.section] || [btLabel(BT.section), ''];
  const railIcon = BT.rail
    ? '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">' +
      '<rect x="1.5" y="2.5" width="13" height="11" rx="2"/><line x1="6" y1="2.5" x2="6" y2="13.5"/>' +
      '<path d="M9 6.5 L11 8 L9 9.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">' +
      '<rect x="1.5" y="2.5" width="13" height="11" rx="2"/><line x1="6" y1="2.5" x2="6" y2="13.5"/>' +
      '<path d="M11 6.5 L9 8 L11 9.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  top.innerHTML =
    '<button class="bt-burger" data-bt-burger="1">&#9776;</button>' +
    '<button class="bt-rail-btn" data-bt-rail="1" title="' +
      (BT.rail ? 'Expand the menu' : 'Collapse the menu') + '" aria-label="' +
      (BT.rail ? 'Expand the menu' : 'Collapse the menu') + '">' + railIcon + '</button>' +
    '<span class="bt-crumb">Bancatola / <b>' + btEsc(t[0]) + '</b></span>' +
    '<span class="bt-pill">MOCKUP</span>' +
    '<div class="bt-sp">' +
      '<div class="bt-pal-wrap"><button class="bt-pal-btn" data-bt-palmenu="1" title="' +
        btEsc(btPaletteName(BT.palette)) + '" aria-label="Choose a palette">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M12 21a9 9 0 1 1 9-9c0 1.7-1.3 3-3 3h-1.5a2 2 0 0 0-1.4 3.4A2 2 0 0 1 12 21Z"/>' +
        '<circle cx="7.5" cy="12" r="1.1" fill="currentColor"/>' +
        '<circle cx="10" cy="7.8" r="1.1" fill="currentColor"/>' +
        '<circle cx="15" cy="8.2" r="1.1" fill="currentColor"/></svg></button>' +
        btPaletteMenu() + '</div>' +
      '<button class="bt-btn sm bt-manual" data-bt-help="ad-overview" ' +
        'title="Open the Accounts &amp; Deposits manual">' +
        '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" ' +
        'stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M2 3.2h4.2A1.8 1.8 0 0 1 8 5v8a1.4 1.4 0 0 0-1.4-1.4H2z"/>' +
        '<path d="M14 3.2H9.8A1.8 1.8 0 0 0 8 5v8a1.4 1.4 0 0 1 1.4-1.4H14z"/></svg>Help</button>' +
      (BT.section === 'bt-accounts'
        ? '<button class="bt-btn pri" data-bt-act="new-account">Open account</button>' : '') +
      (BT.user
        ? '<div class="bt-whoami"><span class="bt-avatar sm">' + btEsc(BT.user.initials) + '</span>' +
          '<span class="bt-whoami-t"><b>' + btEsc(BT.user.name) + '</b>' +
          '<em>' + btEsc(BT.user.email) + '</em></span>' +
          '<button class="bt-btn sm" data-bt-act="auth-signout">Sign out</button></div>'
        : '') +
    '</div>';

  /* body */
  BT.group = '';
  BT_MENU.forEach(sec => sec.items.forEach(it => {
    if (it.id === at && sec.group) BT.group = sec.group;
  }));

  const loan = BT_LOAN_SECTIONS[BT.section];
  if (loan) { btMountLoans(loan); return; }
  const app2 = document.getElementById('bt-app');
  if (app2) app2.classList.remove('bt-loanmode');
  const render = BT_VIEWS[BT.section];
  view.innerHTML = render ? render() : btViewSoon();

  // A filter re-renders the whole view, which would otherwise drop the caret
  // out of the box being typed in.
  // The source design puts a coloured eyebrow over every page title; adding it
  // here rather than in each view keeps the screens themselves untouched.
  const head = view.querySelector('.bt-h > div:first-child');
  if (head && !head.querySelector('.bt-eyebrow') && head.querySelector('h1')) {
    const eb = document.createElement('div');
    eb.className = 'bt-eyebrow';
    eb.textContent = (BT.group ? BT.group.toUpperCase() : 'BANCATOLA') +
      (BT.section === 'bt-open2' ? ' \u00B7 OPERATIONS' : '');
    head.insertBefore(eb, head.firstChild);
  }

  if (BT.schedOpen) view.insertAdjacentHTML('beforeend', btScheduleModal());

  if (BT.refocus) {
    const el = view.querySelector(BT.refocus.sel);
    if (el) { el.focus(); btPutCaret(el, BT.refocus.pos); }
    BT.refocus = null;
  }

  /* focus() scrolls its element into view, and the fresh markup can be shorter
     than what it replaced, so the scroller is put back where the reader left
     it rather than wherever those two happen to leave it. */
  if (keepScroll != null && scroller && scroller.scrollTop !== keepScroll)
    scroller.scrollTop = keepScroll;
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
  /* Reached through the plain entry, so the plain form is what rows open in.
     btViewProductsGuided sets it the other way before calling this. */
  if (BT.section === 'bt-products') BT.prodMode = 'form';
  const all  = btProducts();
  const f    = BT.filter;
  const rows = all.filter(p => f === 'all' || p.accountType === f);
  const n    = tp => all.filter(p => tp === 'all' || p.accountType === tp).length;
  const tabs = [['all','All'],['current','Current'],['savings','Savings'],['term_deposit','Term deposits']];

  const guided = BT.prodMode === 'guided';
  let h = '<div class="bt-h"><div><h1>' +
    (guided ? 'Product definition \u2014 guided tour' : 'Accounts Product Definition') + '</h1>' +
    (guided ? btHelpBtn('guided-setup')
            : '<p>One catalog for current, savings and term deposit products. Open a row to edit it; '
              + '<b>account type</b> decides which field group applies and which stays null.</p>') +
    '</div>' +
    '<div class="bt-sp"><button class="bt-btn pri" data-bt-act="prod-add">+ New product</button></div></div>';

  h += '<div class="bt-kpis">' +
    btKpi('Products', all.length, n('current') + ' current \u00b7 ' + n('savings') + ' savings \u00b7 ' +
      n('term_deposit') + ' term') +
    btKpi('Active', all.filter(p => p.status === 'active').length, 'available to open on') +
    btKpi('Interest bearing', all.filter(p => p.interestBearing).length, 'accrue daily', true) +
    btKpi('With rate chart', all.filter(p => (p.currencies || []).some(c => c.hasChart)).length,
      'amount or tenor banded') +
    '</div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Catalog</h2>' +
    '<div class="bt-sp">' + tabs.map(([k, l]) =>
      '<button class="bt-btn sm' + (f === k ? ' pri' : '') + '" data-bt-filter="' + k + '">' +
      l + ' ' + n(k) + '</button>').join('') + '</div></div>';

  if (!rows.length) {
    h += '<div class="bt-empty"><b>No products of this type</b>' +
      '<p>Change the filter, or create one.</p>' +
      '<button class="bt-btn pri" data-bt-act="prod-add">+ New product</button></div></div>';
    return h;
  }

  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Code</th><th>Name</th><th>Type</th><th>Currencies</th><th>Credit interest</th>' +
    '<th>Overdraft</th><th>Accounts</th><th>Status</th><th></th></tr></thead><tbody>';

  rows.forEach(p => {
    const c = (p.currencies || [])[0];
    const nAcc = btAccounts().filter(a => String(a.productId) === String(p.id)).length;
    let interest = '<span style="color:var(--bt-subtle)">not interest bearing</span>';
    if (p.interestBearing && c) {
      interest = c.hasChart
        ? 'Rate chart <span style="color:var(--bt-subtle)">\u00b7 ' + btEsc(btHuman(c.tierTreatment)) +
          ' \u00b7 ' + (c.tiers || []).length + ' bands</span>'
        : btCreditRateLabel(c);
    }
    const od = (p.acc && p.acc.overdraftAllowed && c)
      ? btAmt(c.maxOverdraft) + ' <span style="color:var(--bt-subtle)">@ ' +
        btRateLabel(c.debitRefId) +
        (c.excessRefId ? ' / ' + btRateLabel(c.excessRefId) : '') + '</span>'
      : '<span style="color:var(--bt-subtle)">\u2014</span>';

    h += '<tr data-bt-prodrow="' + p.id + '" style="cursor:pointer">' +
      '<td class="bt-m"><a href="#" data-bt-prodedit="' + p.id +
        '" style="color:var(--bt-accent-ink);font-weight:700;text-decoration:none">' +
        btEsc(p.code) + '</a></td>' +
      '<td style="font-weight:500">' + btEsc(p.name) + '</td>' +
      '<td><span class="bt-tag ' + btEsc(p.accountType) + '">' + btEsc(btHuman(p.accountType)) + '</span></td>' +
      '<td class="bt-m">' + btEsc((p.currencies || []).map(x => x.currency).join(' ') || '\u2014') + '</td>' +
      '<td>' + interest + '</td>' +
      '<td>' + od + '</td>' +
      '<td class="bt-n">' + nAcc + '</td>' +
      '<td><span class="bt-tag ' + btEsc(p.status) + '">' + btEsc(btHuman(p.status)) + '</span></td>' +
      '<td class="bt-a"><button class="bt-btn sm" data-bt-prodedit="' + p.id + '">Edit</button> ' +
        '<button class="bt-btn sm danger" data-bt-proddel="' + p.id + '">Delete</button></td>' +
      '</tr>';
  });
  return h + '</tbody></table></div></div>';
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
      '<td class="bt-a"><button class="bt-btn sm" data-bt-accrow="' + a.id + '">Open</button> ' +
      '<button class="bt-btn sm danger" data-bt-close-acc="' + a.id + '">Close</button></td>' +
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

/* ── events ──────────────────────────────────────────────────────────────── */

function btClick(e) {
  if (BT.palMenu && !e.target.closest('.bt-pal-wrap')) { BT.palMenu = false; btRender(); }
  const el = e.target.closest('[data-bt-ptype],[data-bt-prodrow],[data-bt-prodedit],[data-bt-proddel],[data-bt-wizopen],[data-bt-wiznext],[data-bt-wizclose],[data-bt-pccyedit],[data-bt-pccydel],[data-bt-ptierdel],[data-bt-pintrodel],[data-bt-ohdel],[data-bt-help],[data-bt-helpclose],[data-bt-helpfull],[data-bt-pctype],[data-bt-pc],[data-bt-of2joint],[data-bt-pal],[data-bt-palmenu],[data-bt-gacct],[data-bt-rail],[data-bt-orgedit],[data-bt-orgdel],[data-bt-brdel],[data-bt-uadel],[data-bt-ccyedit],[data-bt-ccydel],[data-bt-refedit],[data-bt-refdel],[data-bt-ccysel],[data-bt-ccybase],[data-bt-orgext],[data-bt-grp],[data-bt-cust],[data-bt-run],[data-bt-jobtoggle],[data-bt-mdel],[data-bt-go],[data-bt-close],[data-bt-theme-set],[data-bt-act],[data-bt-filter],[data-bt-close-acc],[data-bt-accrow],[data-bt-acctab],[data-bt-burger]');
  if (!el) return;

  if (el.hasAttribute('data-bt-orgext')) {
    BT.orgFilter.byExt = el.checked; btRender(); return;
  }
  if (el.hasAttribute('data-bt-of2joint')) {
    BT.opening2.joint = el.checked;
    if (el.checked) {
      /* a joint account needs at least one more owner to be joint at all */
      const d = BT.opening2;
      if (!(d.holders || []).length) d.holders = [btBlankHolder()];
      if (d.ownershipType === 'sole') d.ownershipType = 'joint_and_several';
    } else {
      BT.opening2.holders = [];
      BT.opening2.ownershipType = 'sole';
      BT.opening2.mandate = 'any_one';
    }
    btRender(); return;
  }


  const prodRow = el.getAttribute('data-bt-prodrow');
  const prodEdit = el.getAttribute('data-bt-prodedit') ||
                   (prodRow && !e.target.closest('button') ? prodRow : null);
  if (prodEdit) {
    const src = btProduct(prodEdit);
    BT.prodDraft = Object.assign(btBlankProduct(), JSON.parse(JSON.stringify(src)));
    // Overdraft pricing is edited at product level but still stored per
    // currency, which is what Account opening and the register read. Lift the
    // first currency that carries it; btSaveProduct writes it back to all.
    const od = (BT.prodDraft.currencies || []).find(c => c.maxOverdraft || c.debitRate || c.excessRate);
    if (od) {
      BT.prodDraft.acc.maxOverdraft = BT.prodDraft.acc.maxOverdraft || od.maxOverdraft || '';
      BT.prodDraft.acc.debitRate    = BT.prodDraft.acc.debitRate    || od.debitRate    || '';
      BT.prodDraft.acc.excessRate   = BT.prodDraft.acc.excessRate   || od.excessRate   || '';
    }
    BT.ccyIdx = null; BT.section = 'bt-prod-form'; btRender();
    const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0;
    return;
  }
  const prodDel = el.getAttribute('data-bt-proddel');
  if (prodDel) {
    if (!el.classList.contains('arm')) { el.classList.add('arm'); el.textContent = 'Confirm'; return; }
    const used = btAccounts().filter(a => String(a.productId) === String(prodDel)).length;
    if (used) { btToast(used + ' account' + (used === 1 ? ' is' : 's are') +
                  ' open on this product \u2014 close them first', true);
                el.classList.remove('arm'); el.textContent = 'Delete'; return; }
    btSave(BT_PROD_KEY, btProducts().filter(p => String(p.id) !== String(prodDel)));
    btToast('Product deleted'); btRender(); return;
  }

  const wizOpen = el.getAttribute('data-bt-wizopen');
  if (wizOpen !== null) { BT.wizOpen = Number(wizOpen); BT.wizErr = ''; btRender(); return; }
  if (el.getAttribute('data-bt-wizclose') !== null) { BT.wizOpen = -1; BT.wizErr = ''; btRender(); return; }
  const wizNext = el.getAttribute('data-bt-wiznext');
  if (wizNext !== null) {
    const d = BT.prodDraft;
    const i = Number(wizNext);
    const steps = btWizSteps(d, d.accountType === 'term_deposit',
                             d.accountType === 'savings', d.accountType === 'current');
    const st = steps[i];
    const err = st && st.check ? st.check() : '';
    if (err) { BT.wizErr = err; btRender(); return; }
    BT.wizErr = '';
    if (i >= (BT.wizDone || 0)) BT.wizDone = i + 1;
    /* walk on to the next step that actually applies */
    let n = i + 1;
    while (n < steps.length && steps[n].skip) { n++; BT.wizDone = n; }
    BT.wizOpen = n < steps.length ? n : -1;
    btRender();
    btWizScroll();
    return;
  }
  const ccyEditIdx = el.getAttribute('data-bt-pccyedit');
  if (ccyEditIdx) { const i = Number(ccyEditIdx);
                    BT.ccyIdx = (BT.ccyIdx === i) ? null : i; btRender(); return; }
  const ccyDelIdx = el.getAttribute('data-bt-pccydel');
  if (ccyDelIdx) { BT.prodDraft.currencies.splice(Number(ccyDelIdx), 1);
                   BT.ccyIdx = null; btRender(); return; }
  const tierDel = el.getAttribute('data-bt-ptierdel');
  if (tierDel) { BT.prodDraft.currencies[BT.ccyIdx].tiers.splice(Number(tierDel), 1);
                 btRender(); return; }
  if (el.getAttribute('data-bt-helpclose')) { btHelpClose(); return; }
  if (el.getAttribute('data-bt-helpfull')) {
    window.open(BT_HELP_FILE + '#' + (BT.help || 'ad-overview'), 'bt-help-tab');
    return;
  }
  const help = el.getAttribute('data-bt-help');
  if (help) { btHelpOpen(help); return; }
  const introDel = el.getAttribute('data-bt-pintrodel');
  if (introDel) { BT.prodDraft.introRates.splice(Number(introDel), 1); btRender(); return; }
  const holdDel = el.getAttribute('data-bt-ohdel');
  if (holdDel) { BT.opening2.holders.splice(Number(holdDel), 1); btRender(); return; }

  const ptype = el.getAttribute('data-bt-ptype');
  if (ptype) {
    const d = BT.prodDraft;
    d.accountType = ptype;
    /* Keep the stored values in step with what the screen now refuses to
       let anyone change, so a product never saves a value its type forbids. */
    if (ptype === 'current') { d.multiPayin = true; d.multiPayout = true; }
    else {
      d.multiCurrency = false;
      /* A placement is funded once and paid once, so the two flags are off
         and the question is not asked at all. */
      if (ptype === 'term_deposit') { d.multiPayin = false; d.multiPayout = false; }
    }
    // sensible starting points, the way the suite's own form does it
    if (ptype === 'term_deposit') {
      if (!d.capFreq) d.capFreq = 'at_maturity';
      if (!d.dep.minTermM && !d.dep.minTermD) {
        d.dep.minTermM = '1'; d.dep.minTermD = '0'; d.dep.maxTermM = '12'; d.dep.maxTermD = '0'; }
      d.acc.overdraftAllowed = false; d.acc.debitInterest = false;
    }
    if (ptype === 'savings') { d.acc.overdraftAllowed = false; d.acc.debitInterest = false; }
    btRender(); return;
  }

  const pctype = el.getAttribute('data-bt-pctype');
  if (pctype) {
    /* One value. A product for individuals is a different product from the
       SME version, with its own pricing and its own eligibility. */
    BT.prodDraft.customerTypes = [pctype];
    btRender(); return;
  }
  const pcPath = el.getAttribute('data-bt-pc');
  if (pcPath !== null && el.type === 'checkbox') {
    const kk = el.getAttribute('data-k');
    btProdSet(pcPath, kk, el.checked);
    /* A flag that governs other fields clears them when it goes off, so the
       draft never carries a value the model would have to null out on save. */
    const dd = BT.prodDraft;
    if (kk === 'renewalAllowed') {
      dd.dep.renewalType = el.checked
        ? (dd.dep.renewalType && dd.dep.renewalType !== 'none' ? dd.dep.renewalType : 'principal_only')
        : 'none';
      /* A cap on something that no longer happens is a value the model would
         have to null out on save. */
      if (!el.checked) dd.dep.maxRenewals = '';
    }
    if (kk === 'earlyWithdrawal' && !el.checked) dd.dep.penaltyId = '';
    /* An overdraft nobody charges for is not a product, so granting the
       facility turns the pricing on. It can still be turned back off for a
       genuinely interest-free limit — but the two rates are then visibly
       absent by choice rather than by accident. */
    if (kk === 'overdraftAllowed') {
      if (el.checked) dd.acc.debitInterest = true;
      else (dd.currencies || []).forEach(c => { c.maxOverdraft = ''; c.debitRefId = ''; });
    }
    if (kk === 'debitInterest' && !el.checked)
      (dd.currencies || []).forEach(c => { c.debitRefId = ''; c.excessRefId = ''; });
    btRender(); return;
  }

  const ccySel = el.getAttribute('data-bt-ccysel');
  if (ccySel) {
    const id = Number(ccySel), d = BT.orgDraft;
    const i = d.currencies.indexOf(id);
    if (i >= 0) { d.currencies.splice(i, 1); if (String(d.baseCurrency) === ccySel) d.baseCurrency = null; }
    else d.currencies.push(id);
    btRender(); return;
  }
  const ccyBase = el.getAttribute('data-bt-ccybase');
  if (ccyBase) { BT.orgDraft.baseCurrency = Number(ccyBase); btRender(); return; }

  const orgEdit = el.getAttribute('data-bt-orgedit');
  if (orgEdit) {
    e.preventDefault();
    BT.orgDraft = JSON.parse(JSON.stringify(btOrg(orgEdit)));
    BT.branchDraft = null; BT.uaDraft = null;
    BT.section = 'bt-gs-org-form'; btRender();
    const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0;
    return;
  }
  const orgDel = el.getAttribute('data-bt-orgdel');
  if (orgDel) {
    if (!el.classList.contains('arm')) { el.classList.add('arm'); el.textContent = 'Confirm'; return; }
    const list = btOrgs().filter(o => String(o.id) !== String(orgDel));
    btSave(BT_ORG_KEY, list); btToast('Organization deleted'); btRender(); return;
  }
  const brDel = el.getAttribute('data-bt-brdel');
  if (brDel) {
    BT.orgDraft.branches = BT.orgDraft.branches.filter(b => String(b.id) !== String(brDel));
    btRender(); return;
  }
  const uaDel = el.getAttribute('data-bt-uadel');
  if (uaDel) { BT.orgDraft.assignments.splice(Number(uaDel), 1); btRender(); return; }

  const ccyEdit = el.getAttribute('data-bt-ccyedit');
  if (ccyEdit) {
    e.preventDefault();
    BT.ccyDraft = JSON.parse(JSON.stringify(btCcy(ccyEdit)));
    BT.section = 'bt-gs-ccy-form'; btRender();
    const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0;
    return;
  }
  const refEdit = el.getAttribute('data-bt-refedit');
  if (refEdit) {
    e.preventDefault();
    const row = btRefRows(BT.section).find(r => String(r.id) === String(refEdit));
    BT.refDraft = row ? JSON.parse(JSON.stringify(row)) : btBlankRef();
    BT.section = btRefCfg(BT.section).form; btRender(); return;
  }
  const refDel = el.getAttribute('data-bt-refdel');
  if (refDel) {
    if (!el.classList.contains('arm')) { el.classList.add('arm'); el.textContent = 'Confirm'; return; }
    const c = btRefCfg(BT.section);
    btSave(c.key, btRefRows(BT.section).filter(r => String(r.id) !== String(refDel)));
    btToast(c.one + ' deleted'); btRender(); return;
  }

  const ccyDel = el.getAttribute('data-bt-ccydel');
  if (ccyDel) {
    if (!el.classList.contains('arm')) { el.classList.add('arm'); el.textContent = 'Confirm'; return; }
    const inUse = btOrgs().some(o => (o.currencies || []).indexOf(Number(ccyDel)) >= 0);
    if (inUse) { btToast('An organization has selected this currency \u2014 deselect it first', true);
                 el.classList.remove('arm'); el.textContent = 'Delete'; return; }
    btSave(BT_CCY_KEY, btCurrencies().filter(c => String(c.id) !== String(ccyDel)));
    btToast('Currency deleted'); btRender(); return;
  }

  const gacct = el.getAttribute('data-bt-gacct');
  if (gacct) {
    const a = BT_GOOGLE_ACCOUNTS.find(x => x.email === gacct);
    if (a) btSignIn(a);
    return;
  }

  const cust = el.getAttribute('data-bt-cust');
  if (cust) { e.preventDefault(); BT.custId = cust; BT.section = 'bt-cust-detail'; btRender();
              const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0; return; }

  const run = el.getAttribute('data-bt-run');
  if (run) { BT.runId = run; BT.section = 'bt-run-detail'; btRender();
             const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0; return; }

  const tog = el.getAttribute('data-bt-jobtoggle');
  if (tog) { BT.jobOpen = (BT.jobOpen === tog) ? null : tog; btRender(); return; }

  const mdel = el.getAttribute('data-bt-mdel');
  if (mdel) { BT.manual.accounts = BT.manual.accounts.filter(x => String(x) !== String(mdel));
              btRender(); return; }

  if (el.hasAttribute('data-bt-burger')) {
    document.getElementById('bt-app').classList.toggle('bt-open'); return;
  }
  if (el.hasAttribute('data-bt-rail')) {
    BT.rail = !BT.rail;
    try { localStorage.setItem(BT_RAIL_LS, BT.rail ? '1' : '0'); } catch (e) { /* blocked */ }
    const app = document.getElementById('bt-app');
    if (app) app.classList.toggle('bt-rail', BT.rail);
    btRender();
    return;
  }

  const grp = el.getAttribute('data-bt-grp');
  if (grp) {
    if (BT.collapsed.has(grp)) BT.collapsed.delete(grp); else BT.collapsed.add(grp);
    try { localStorage.setItem(BT_COLLAPSE_LS, JSON.stringify([...BT.collapsed])); } catch (e) { /* blocked */ }
    btRender();
    return;
  }

  if (el.hasAttribute('data-bt-close')) { btClose(); return; }

  if (el.hasAttribute('data-bt-palmenu')) {
    BT.palMenu = !BT.palMenu; btRender(); return;
  }
  const pal = el.getAttribute('data-bt-pal');
  if (pal) { btSetPalette(pal); return; }

  const go = el.getAttribute('data-bt-go');
  if (go) {
    BT.section = go;
    const app = document.getElementById('bt-app');
    if (app) app.classList.remove('bt-open');
    btRender();
    const sc = document.querySelector('#bt-app .bt-scroll');
    if (sc) sc.scrollTop = 0;
    return;
  }

  const f = el.getAttribute('data-bt-filter');
  if (f) { BT.filter = f; btRender(); return; }

  const accRow = el.getAttribute('data-bt-accrow');
  if (accRow) {
    BT.accId = accRow; BT.accTab = 'details';
    BT.accTxnFilter = {}; BT.accBreakDate = '';
    BT.section = 'bt-accdetail'; btRender();
    const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0;
    return;
  }
  const accTab = el.getAttribute('data-bt-acctab');
  if (accTab) { BT.accTab = accTab; btRender(); return; }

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
    BT.section = 'bt-open2'; btRender();
    const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0;
    return;
  }

  if (act === 'cust-add')        { btToast('Customer onboarding is not built in this mockup'); return; }
  if (act === 'sched-new')       { btToast('Schedule row editing is not built in this mockup'); return; }
  if (act === 'view-schedules')  { BT.section = 'bt-jobs-sched';
                                   BT.schedQ = el.getAttribute('data-bt-job') || '';
                                   BT.schedScope = ''; BT.schedStatus = ''; btRender(); return; }
  if (act === 'manual-reset')    { BT.manual = null; btRender(); btToast('Parameters reset'); return; }
  if (act === 'manual-add')      { const id = Number(BT.manual.pick);
                                   if (id && BT.manual.accounts.indexOf(id) < 0) BT.manual.accounts.push(id);
                                   BT.manual.pick = ''; btRender(); return; }
  if (act === 'manual-run')      { btManualRun(); return; }

  if (act === 'auth-signin') {
    const st = BT.login || {};
    if (!String(st.email || '').trim()) { st.err = 'Enter an e-mail address.'; btRenderLogin(); return; }
    const name = st.email.split('@')[0].replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
    btSignIn({ name, email:st.email.trim(),
               initials:name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() });
    return;
  }
  if (act === 'auth-google')        { BT.login = BT.login || { email:'', password:'', err:'' };
                                      BT.login.chooser = true; btRenderLogin(); return; }
  if (act === 'auth-sso')    { btToast('Single sign-on is not wired up in this mockup'); return; }
  if (act === 'auth-forgot') { btToast('Password reset is not wired up in this mockup'); return; }
  if (act === 'auth-create') { btToast('Account creation is not wired up in this mockup'); return; }
  if (act === 'auth-google-cancel') { BT.login.chooser = false; btRenderLogin(); return; }
  if (act === 'auth-signout')       { btSignOut(); return; }

  if (act === 'open2-reset')  { BT.opening2 = btBlankOpening(); btRender();
                                btToast('Draft cleared'); return; }
  if (act === 'open2-open') {
    /* A term deposit is a contract for a stated return, so the schedule is
       shown and accepted before anything is created. Every other account
       type opens straight away. */
    const d = BT.opening2, pr = d && d.productId ? btProduct(d.productId) : null;
    if (pr && pr.accountType === 'term_deposit') {
      const err = btValidateOpening(d);
      if (err) { d.err = err; btRender(); return; }
      BT.schedOpen = true; btRender(); return;
    }
    btOpenAccount(); return;
  }
  if (act === 'acc-back') {
    BT.section = 'bt-accounts'; btRender();
    const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0; return;
  }
  if (act === 'txn-clear')     { BT.accTxnFilter = {}; btRender(); return; }
  if (act === 'accpick-clear') { BT.accPick = null; btRender(); return; }
  if (act === 'break-quote') { btRender(); return; }
  if (act === 'sched-cancel') { BT.schedOpen = false; btRender(); return; }
  if (act === 'sched-accept') { BT.schedOpen = false; btOpenAccount(); return; }

  if (act === 'prod-add')    { BT.prodDraft = btBlankProduct(); BT.ccyIdx = null;
                               BT.section = 'bt-prod-form'; btRender(); return; }
  if (act === 'prod-cancel' || act === 'prod-save') { BT.wizDone = undefined; BT.wizOpen = undefined; BT.wizErr = ''; }
  if (act === 'prod-cancel') { const back = btProdParent();
                               BT.prodDraft = null; BT.ccyIdx = null;
                               BT.section = back; btRender(); return; }
  if (act === 'prod-save')   { btSaveProduct(); return; }
  if (act === 'pccy-add')    { const d = BT.prodDraft;
                               d.currencies = d.currencies || [];
                               d.currencies.push(btBlankCurrency());
                               BT.ccyIdx = d.currencies.length - 1; btRender(); return; }
  if (act === 'holder-add') { const d = BT.opening2;
                              d.holders = d.holders || [];
                              d.holders.push(btBlankHolder()); btRender(); return; }
  if (act === 'pintro-add')  { const d = BT.prodDraft;
                               d.introRates = d.introRates || [];
                               d.introRates.push({ currency:'', rate:'', validFrom:btToday(), validTo:'',
                                                   durationType:'offer_window', durationMonths:'' });
                               btRender(); return; }
  if (act === 'ptier-add')   { const c = BT.prodDraft.currencies[BT.ccyIdx];
                               c.tiers = c.tiers || [];
                               c.tiers.push({ order:c.tiers.length + 1, from:'', to:'', rate:'' });
                               btRender(); return; }

  if (act === 'param-save-date')    { btSaveParam('batchDate', 'Batch date'); return; }
  if (act === 'param-save-zero')    { btSaveParam('allowZero', 'Setting'); return; }

  if (act === 'org-add')    { BT.orgDraft = btBlankOrg(); BT.branchDraft = null; BT.uaDraft = null;
                              BT.section = 'bt-gs-org-form'; btRender(); return; }
  if (act === 'org-cancel') { BT.orgDraft = null; BT.section = 'bt-gs-org'; btRender(); return; }
  if (act === 'org-reset')  { const cur = BT.orgDraft.id ? btOrg(BT.orgDraft.id) : null;
                              BT.orgDraft = cur ? JSON.parse(JSON.stringify(cur)) : btBlankOrg();
                              BT.branchDraft = null; BT.uaDraft = null; btRender();
                              btToast('Reset to the saved version'); return; }
  if (act === 'org-save')   { btSaveOrg(); return; }
  if (act === 'br-add')     { BT.branchDraft = BT.branchDraft ? null
                                : { name:'', code:'', city:'', country:'', postalCode:'', status:'Active' };
                              btRender(); return; }
  if (act === 'br-save')    { const b = BT.branchDraft;
                              if (!String(b.name).trim() || !String(b.code).trim()) {
                                btToast('A branch needs a name and a code', true); return; }
                              b.id = BT.orgDraft.branches.reduce((m, x) => Math.max(m, x.id), 0) + 1;
                              BT.orgDraft.branches.push(b); BT.branchDraft = null;
                              btRender(); btToast('Branch added \u2014 not saved until you update the organization');
                              return; }
  if (act === 'ua-add')     { const a = BT.uaDraft;
                              BT.orgDraft.assignments.push({ user:a.user, branch:a.branch || '—', role:a.role });
                              BT.uaDraft = { user:'', branch:'', role:'' }; btRender(); return; }

  if (act === 'ccy-add')    { BT.ccyDraft = btBlankCcy(); BT.section = 'bt-gs-ccy-form'; btRender(); return; }
  if (act === 'ccy-cancel') { BT.ccyDraft = null; BT.section = 'bt-gs-ccy'; btRender(); return; }
  if (act === 'ccy-reset')  { const cur = BT.ccyDraft.id ? btCcy(BT.ccyDraft.id) : null;
                              BT.ccyDraft = cur ? JSON.parse(JSON.stringify(cur)) : btBlankCcy();
                              btRender(); btToast('Reset to the saved version'); return; }
  if (act === 'ccy-save')   { btSaveCcy(); return; }

  if (act === 'ref-add')    { BT.refDraft = btBlankRef();
                              BT.section = btRefCfg(BT.section).form; btRender(); return; }
  if (act === 'ref-cancel') { BT.refDraft = null; BT.section = btRefSec(BT.section); btRender(); return; }
  if (act === 'ref-save')   { btSaveRef(); return; }

}

/* A manual run is recorded like any other: it lands at the top of Recent Jobs. */
function btManualRun() {
  const d = BT.manual;
  if (!d.date) { btToast('Pick a batch date', true); return; }
  const list = btRuns();
  const scoped = d.accounts.length
    ? d.accounts.length
    : btAccounts().filter(a => a.status === 'active' &&
        (!d.productId || String(a.productId) === String(d.productId))).length;
  const now = new Date();
  const hhmmss = [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map(x => String(x).padStart(2, '0')).join(':');
  const stamp = btDate(btToday()) + ' ' + hhmmss;
  list.unshift({
    id: list.reduce((m, r) => Math.max(m, r.id), 6000) + 1,
    job: d.job, runDate: btDate(d.date), trigger:'Manual', status:'SUCCEEDED',
    dur:'0m 12s', started: stamp, completed: stamp,
    done: scoped, total: scoped, failed: 0
  });
  btSave(BT_RUNS_KEY, list);
  BT.section = 'bt-jobs-recent';
  btRender();
  btToast(d.job + ' ran over ' + scoped + (scoped === 1 ? ' account' : ' accounts'));
}

function btStamp() {
  const n = new Date(), pad = x => String(x).padStart(2, '0');
  return pad(n.getDate()) + '.' + pad(n.getMonth() + 1) + '.' + n.getFullYear() + ' ' +
         pad(n.getHours()) + ':' + pad(n.getMinutes()) + ':' + pad(n.getSeconds());
}

function btSaveOrg() {
  const d = BT.orgDraft;
  const err = btValidateOrg(d);
  const box = document.getElementById('bt-org-err');
  if (err) { if (box) box.textContent = err;
             const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0; return; }
  const list = btOrgs();
  if (d.id) {
    d.audit.updatedAt = btStamp(); d.audit.updatedBy = 's.stanic';
    const i = list.findIndex(o => String(o.id) === String(d.id));
    if (i >= 0) list[i] = d;
  } else {
    d.id = list.reduce((m, o) => Math.max(m, o.id), 0) + 1;
    d.audit.createdAt = btStamp(); d.audit.createdBy = 's.stanic';
    list.push(d);
  }
  btSave(BT_ORG_KEY, list);
  BT.orgDraft = null; BT.branchDraft = null; BT.uaDraft = null;
  BT.section = 'bt-gs-org'; btRender();
  btToast('Organization saved');
}

function btSaveCcy() {
  const d = BT.ccyDraft;
  const err = btValidateCcy(d);
  const box = document.getElementById('bt-ccy-err');
  if (err) { if (box) box.textContent = err; return; }
  d.code = String(d.code).trim().toUpperCase();
  d.minorUnit = Number(d.minorUnit);
  const list = btCurrencies();
  if (d.id) {
    const i = list.findIndex(c => String(c.id) === String(d.id));
    if (i >= 0) list[i] = d;
  } else {
    d.id = list.reduce((m, c) => Math.max(m, c.id), 0) + 1;
    d.createdAt = btStamp().slice(0, 10);
    list.push(d);
  }
  btSave(BT_CCY_KEY, list);
  BT.ccyDraft = null; BT.section = 'bt-gs-ccy'; btRender();
  btToast('Currency saved');
}

/* Filter state, one handler per screen's prefix. */
const BT_FILTERS = {
  'data-bt-cf': function (k, v) { BT.custFilter = Object.assign({ q:'', type:'', risk:'', emp:'' }, BT.custFilter); BT.custFilter[k] = v; },
  'data-bt-jf': function (k, v) { if (k === 'q') BT.jobQ = v; else BT.jobDep = v; },
  'data-bt-sf': function (k, v) { if (k === 'q') BT.schedQ = v; else if (k === 'scope') BT.schedScope = v; else BT.schedStatus = v; },
  'data-bt-rf': function (k, v) { BT.runFilter = Object.assign({ q:'', status:'', from:'', to:'' }, BT.runFilter); BT.runFilter[k] = v; },
  'data-bt-lf': function (k, v) { BT.login = BT.login || { email:'', password:'', chooser:false, err:'' }; BT.login[k] = v; },
  'data-bt-pf': function (k, v) { BT.params[k] = v; },
  'data-bt-pf2':function (k, v, el) { btProdSet(k, el.getAttribute('data-k'), v); },
  'data-bt-apf':function (k, v) {
    BT.accPick = Object.assign({ q:'', product:'', type:'', ccy:'', status:'' }, BT.accPick);
    BT.accPick[k] = v;
  },
  'data-bt-txnf':function (k, v) {
    BT.accTxnFilter = BT.accTxnFilter || {}; BT.accTxnFilter[k] = v;
  },
  'data-bt-breakdate':function (k, v) { BT.accBreakDate = v; },
  'data-bt-of2':function (k, v) {
    const d = BT.opening2; d[k] = v; d.err = '';
    if (k === 'productId') { d.currency = ''; d.termMonths = ''; d.termDays = ''; d.overdraft = '';
                             d.linkedAccountId = '';
                             d.calcMode = ''; d.calcDay = ''; d.schedule = null;
                             /* the amount is keyed on some types and not others, so it
                                never carries across a change of product */
                             d.initial = ''; d.preferential = '';
                             d.joint = false; d.holders = []; d.ownershipType = 'sole'; d.mandate = 'any_one'; }
    /* A product with a default tenor offers it; otherwise the term arrives
       with the opening request and the boxes stay empty. */
    if (k === 'currency' && v && !d.termMonths && !d.termDays) {
      const pr = d.productId ? btProduct(d.productId) : null;
      if (pr && pr.accountType === 'term_deposit') {
        d.termMonths = (pr.dep && pr.dep.defTermM) || '';
        d.termDays   = (pr.dep && pr.dep.defTermD) || '';
      }
    }
    /* a term deposit's interest destination is read off the renewal choice,
       here and at save, so the two can never be set against each other */
    if (k === 'calcMode' && v !== 'exact_day') d.calcDay = '';
    /* A product that allows no irregular period allows neither source of one:
       the term is whole months and the calculation day is the opening day. */
    if (k === 'productId') {
      const pp = v ? btProduct(v) : null;
      if (pp && pp.dep && !pp.dep.irregularAllowed) { d.termDays = '0'; d.calcMode = 'opening_day'; }
    }
    if (k === 'calcMode' && v === 'exact_day' && !d.calcDay)
      d.calcDay = String(new Date((d.openingDate || btToday()) + 'T00:00:00Z').getUTCDate());

    if (k === 'renewal') d.payoutTarget =
      v === 'principal_interest' ? 'capitalise' : 'nominated_account';

    if (k === 'customerId') d.linkedAccountId = '';
    if (k === 'customerId' && v) {
      d.custRef = ''; d.custName = '';
      d.payoutAccountId = '';          /* the nominated account must be this customer's */
    }
    if (k === 'productId') {
      /* both halves of the payout question start from the product and may be
         overridden here: the frequency from its capitalisation, the
         destination from its payout target. */
      const pr = v ? btProduct(v) : null;
      d.payout = pr ? (pr.capFreq || 'at_maturity') : '';
      /* Where interest goes is an account question, not a product one, so it
         starts at the default rather than from a product column. */
      d.payoutTarget = pr
        ? (pr.accountType === 'term_deposit'
            ? (d.renewal === 'principal_interest' ? 'capitalise' : 'nominated_account')
            : 'capitalise')
        : '';
      d.payoutAccountId = ''; d.payoutIban = '';
    }
    if (k === 'payoutTarget' && v !== 'nominated_account') { d.payoutAccountId = ''; d.payoutIban = ''; }
    if (k === 'payoutAccountId' && v) d.payoutIban = '';
  },
  'data-bt-oh': function (k, v, el) {
    const r = (BT.opening2.holders || [])[Number(k)];
    if (!r) return;
    r[el.getAttribute('data-k')] = v;
    /* only owners hold a share, so clearing the role clears the share with it */
    if (r.role !== 'joint') r.share = '';
    BT.opening2.err = '';
  },
  'data-bt-gf': function (k, v) { BT.orgFilter = BT.orgFilter || { q:'', byExt:false, status:'' }; BT.orgFilter[k] = v; },
  'data-bt-of': function (k, v) { BT.orgDraft[k] = v; },
  'data-bt-bf': function (k, v) { BT.branchDraft[k] = v; },
  'data-bt-uaf':function (k, v) { BT.uaDraft[k] = v; },
  'data-bt-cyf':function (k, v) { BT.ccyDraft[k] = v; },
  'data-bt-rlf':function (k, v) { (BT.refDraft || (BT.refDraft = btBlankRef()))[k] = v; },
  'data-bt-mf': function (k, v) { BT.manual = BT.manual || { job:BT_JOBS[1].name, productId:'', date:btToday(), accounts:[], pick:'' };
                                  BT.manual[k] = v;
                                  if (k === 'productId') { BT.manual.accounts = []; BT.manual.pick = ''; } }
};

function btFilterHit(target) {
  for (const attr in BT_FILTERS) {
    const k = target.getAttribute(attr);
    if (k !== null) return { attr, key:k, apply: BT_FILTERS[attr] };
  }
  return null;
}

/* path is '' for the product itself, 'acc'/'dep' for a sub-object,
   'ccyN' for a currency row and 'tierN_M' for one band of its chart. */
function btProdSet(path, key, value) {
  const d = BT.prodDraft;
  if (!d || !key) return;
  if (path === '') { d[key] = value; return; }
  if (path === 'acc' || path === 'dep' || path === 'sav') {
    d[path] = d[path] || {}; d[path][key] = value; return;
  }
  let m = /^intro(\d+)$/.exec(path);
  if (m) { const r = (d.introRates || [])[Number(m[1])]; if (r) r[key] = value; return; }
  m = /^ccy(\d+)$/.exec(path);
  if (m) { const c = d.currencies[Number(m[1])]; if (c) c[key] = value; return; }
  m = /^tier(\d+)_(\d+)$/.exec(path);
  if (m) { const c = d.currencies[Number(m[1])];
           const t = c && c.tiers && c.tiers[Number(m[2])]; if (t) t[key] = value; }
}

function btChange(e) {
  const hit = btFilterHit(e.target);
  if (hit) {
    // Text boxes are already handled live by the input listener, which also
    // puts the caret back; a change on blur here would re-render and steal it.
    if (e.target.tagName === 'INPUT' && e.target.type !== 'date') return;
    hit.apply(hit.key, e.target.value, e.target);
    if (hit.attr === 'data-bt-lf') { btRenderLogin(); return; }
    /* A date input fires change the moment its three segments make a valid
       date, which is in the MIDDLE of typing: re-rendering there replaces the
       element under the caret, so the rest of the year goes nowhere and the
       field ends up holding something like 0002-03-15. Keep the value, leave
       the DOM alone, and re-render once focus has actually left the field. */
    if (e.target.tagName === 'INPUT' && e.target.type === 'date') {
      BT.dateDirty = true; return;
    }
    btRender(); return;
  }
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

/* ═══════════════════════════════════════════════════════════════════════════
   Customers and Background jobs

   Customers ports the Customer Data screens from the Loan Management module
   into Bancatola's own design language: the same columns, the same filter
   set, the same list-to-detail move. The detail page lists the customer's
   ACCOUNTS rather than their loans, since that is what this product holds.

   The four job screens follow the Loan Service Platform screens, with the
   catalog adapted to an accounts product — interest, fee, capitalisation,
   end-of-day balance, dormancy — instead of the loan jobs.
   ═══════════════════════════════════════════════════════════════════════════ */

const BT_CUST_KEY = 'bancatola.customers';
const BT_RUNS_KEY = 'bancatola.runs';

/* ── customers ───────────────────────────────────────────────────────────── */

function btSeedCustomers() {
  const c = (id, ext, name, surname, gender, country, docType, docNo, type, risk, emp, dob, phone, email, created) =>
    ({ id, extId:ext, name, surname, gender, org:'Bancatola', branch:'Zagreb Centar', country,
       docType, docNo, custType:type, riskClass:risk, isEmployee:emp, dob, phone, email,
       createdAt:created, updatedAt:created });
  return [
    c(1001,'EXT-88401','Ivana','Marković','Female','Croatia','ID card','112233445','Individual','A','No','14.03.1988','+385 91 123 4567','ivana.markovic@example.com','14.02.2026'),
    c(1002,'EXT-88402','Luka','Novak','Male','Croatia','ID card','223344556','Individual','A','No','22.07.1992','+385 91 234 5678','luka.novak@example.com','02.03.2026'),
    c(1003,'EXT-88403','Petra','Horvat','Female','Croatia','Passport','HR9981234','Individual','W','No','05.11.1979','+385 98 345 6789','petra.horvat@example.com','21.04.2026'),
    c(1004,'EXT-88404','Marko','Babić','Male','Croatia','ID card','334455667','Individual','A','Yes','01.06.1985','+385 98 456 7890','marko.babic@example.com','09.05.2026'),
    c(1005,'EXT-88405','Sideros','d.o.o.','—','Croatia','Company reg.','OIB 12345678901','Corporate','A','No','—','+385 1 567 8901','office@sideros.hr','17.06.2026'),
    c(1006,'EXT-88406','Ana','Kovačević','Female','Croatia','ID card','445566778','Individual','W','No','30.04.1994','+385 95 678 9012','ana.kovacevic@example.com','30.11.2025'),
    c(1007,'EXT-88407','Josip','Jurić','Male','Croatia','ID card','556677889','Individual','A','No','17.09.1990','+385 91 789 0123','josip.juric@example.com','05.08.2026'),
    c(1008,'EXT-88408','Maja','Vuković','Female','Croatia','Passport','HR9985678','Individual','—','No','23.08.1982','+385 92 890 1234','maja.vukovic@example.com','20.11.2026'),
    c(1009,'EXT-88409','Tomislav','Perić','Male','Slovenia','ID card','667788990','Individual','A','No','11.01.1976','+386 41 901 2345','tomislav.peric@example.com','03.09.2026'),
    c(1010,'EXT-88410','Adria Logistika','d.o.o.','—','Croatia','Company reg.','OIB 98765432109','Corporate','W','No','—','+385 1 012 3456','racuni@adrialogistika.hr','28.10.2026')
  ];
}
const btCustomers = () => btStore(BT_CUST_KEY, btSeedCustomers);

/* Accounts are matched to customers by name, which is how the register holds
   them; a real system would carry customer_id on the account. */
const btAccountsOf = cust =>
  btAccounts().filter(a => a.customerName === (cust.name + ' ' + cust.surname) ||
                           a.customerName === cust.name);

function btViewCustomers() {
  const all = btCustomers();
  const f = BT.custFilter || { q:'', type:'', risk:'', emp:'' };
  const rows = all.filter(c =>
    (!f.q || [c.id, c.extId, c.name, c.surname].join(' ').toLowerCase().includes(f.q.toLowerCase())) &&
    (!f.type || c.custType === f.type) &&
    (!f.risk || c.riskClass === f.risk) &&
    (!f.emp  || c.isEmployee === f.emp));

  let h = '<div class="bt-h"><div><h1>Customer Data</h1>' +
    '<p>Search and manage customers. A customer is the party; accounts hang off them, ' +
    'and the exposure envelope that overdraft limits are checked against is held here, not on the account.</p>' +
    '</div><div class="bt-sp"><button class="bt-btn pri" data-bt-act="cust-add">+ Add customer</button></div></div>';

  h += '<div class="bt-kpis">' +
    btKpi('Customers', all.length,
      all.filter(c => c.custType === 'Individual').length + ' individual · ' +
      all.filter(c => c.custType === 'Corporate').length + ' corporate') +
    btKpi('Risk A', all.filter(c => c.riskClass === 'A').length, 'standard classification') +
    btKpi('Risk W', all.filter(c => c.riskClass === 'W').length, 'watch list', true) +
    btKpi('With accounts', all.filter(c => btAccountsOf(c).length).length, 'of ' + all.length + ' on file') +
    '</div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Filters</h2></div><div class="bt-cb"><div class="bt-g">' +
    '<div class="bt-f"><label>Search</label><input type="text" data-bt-cf="q" value="' + btEsc(f.q) +
      '" placeholder="Id, external id, name…"></div>' +
    btSel('Customer type', 'type', f.type, ['Individual','Corporate']) +
    btSel('Risk classification', 'risk', f.risk, ['A','W','—']) +
    btSel('Employee', 'emp', f.emp, ['Yes','No']) +
    '</div></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Customers</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">customers</span>' +
    '<div class="bt-sp"><span style="font-size:11.5px;color:var(--bt-subtle)">' + rows.length +
    ' of ' + all.length + '</span></div></div>';

  if (!rows.length) {
    return h + '<div class="bt-empty"><b>No customers found</b><p>Clear or widen the filters above.</p></div></div>';
  }

  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    ['Customer ID','External ID','Name','Surname','Gender','Organization','Branch','Country',
     'Document type','Document number','Type','Risk','']
      .map(x => '<th>' + btEsc(x) + '</th>').join('') + '</tr></thead><tbody>';

  rows.forEach(c => {
    h += '<tr>' +
      '<td class="bt-m"><a href="#" data-bt-cust="' + c.id + '" style="color:var(--bt-accent-ink);font-weight:700;text-decoration:none">' + c.id + '</a></td>' +
      '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(c.extId) + '</td>' +
      '<td style="font-weight:500">' + btEsc(c.name) + '</td>' +
      '<td>' + btEsc(c.surname) + '</td>' +
      '<td>' + btEsc(c.gender) + '</td>' +
      '<td>' + btEsc(c.org) + '</td>' +
      '<td>' + btEsc(c.branch) + '</td>' +
      '<td>' + btEsc(c.country) + '</td>' +
      '<td>' + btEsc(c.docType) + '</td>' +
      '<td class="bt-m">' + btEsc(c.docNo) + '</td>' +
      '<td><span class="bt-tag ' + (c.custType === 'Corporate' ? 'term_deposit' : 'current') + '">' + btEsc(c.custType) + '</span></td>' +
      '<td>' + btRisk(c.riskClass) + '</td>' +
      '<td class="bt-a"><button class="bt-btn sm" data-bt-cust="' + c.id + '">Details</button></td>' +
      '</tr>';
  });
  return h + '</tbody></table></div></div>';
}

function btSel(label, key, val, opts) {
  return '<div class="bt-f"><label>' + btEsc(label) + '</label><select data-bt-cf="' + key + '">' +
    '<option value="">All</option>' +
    opts.map(o => '<option value="' + btEsc(o) + '"' + (val === o ? ' selected' : '') + '>' + btEsc(o) + '</option>').join('') +
    '</select></div>';
}
function btRisk(r) {
  if (r === 'A') return '<span class="bt-tag active">A</span>';
  if (r === 'W') return '<span class="bt-tag pending">W</span>';
  return '<span style="color:var(--bt-subtle)">—</span>';
}

function btViewCustDetail() {
  const c = btCustomers().find(x => String(x.id) === String(BT.custId));
  if (!c) return '<div class="bt-card"><div class="bt-empty"><b>Customer not found</b></div></div>';
  const accs = btAccountsOf(c);
  const exposure = accs.reduce((s, a) => s + Math.max(0, -Number(a.bookedBalance)), 0);
  const limits = accs.reduce((s, a) => s + Number(a.overdraftLimit || 0), 0);

  let h = '<div class="bt-h"><div>' +
    '<button class="bt-btn sm" data-bt-go="bt-cust-list" style="margin-bottom:9px">&larr; Customer Data</button>' +
    '<h1>' + btEsc(c.name + ' ' + c.surname) + '</h1>' +
    '<p>Customer ' + c.id + ' &middot; ' + btEsc(c.custType) + ' &middot; opened ' + btEsc(c.createdAt) + '</p>' +
    '</div></div>';

  h += '<div class="bt-kpis">' +
    btKpi('Accounts', accs.length, accs.filter(a => a.status === 'active').length + ' active') +
    btKpi('Limits granted', btAmt(limits) + ' EUR', 'sum of overdraft limits') +
    btKpi('Drawn exposure', btAmt(exposure) + ' EUR', 'debit balances only', exposure > 0) +
    btKpi('Risk class', c.riskClass, c.isEmployee === 'Yes' ? 'employee' : 'not an employee') +
    '</div>';

  const fld = (l, v) => '<div class="bt-f"><label>' + btEsc(l) + '</label>' +
    '<div style="font-size:13px;font-weight:500">' + btEsc(v || '—') + '</div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Customer information</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">customers</span></div>' +
    '<div class="bt-cb"><div class="bt-g">' +
      fld('Customer ID', c.id) + fld('External ID', c.extId) +
      fld('Name', c.name) + fld('Surname', c.surname) +
      fld('Gender', c.gender) + fld('Date of birth', c.dob) +
      fld('Country', c.country) + fld('Organization', c.org) + fld('Branch', c.branch) +
      fld('Document type', c.docType) + fld('Document number', c.docNo) +
      fld('Phone', c.phone) + fld('E-mail', c.email) +
      fld('Customer type', c.custType) + fld('Employee', c.isEmployee) +
      fld('Created', c.createdAt) + fld('Last updated', c.updatedAt) +
    '</div></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Risk classification</h2>' +
    '<div class="bt-sp"><button class="bt-btn sm">Reclassify</button></div></div>' +
    '<div class="bt-cb"><div class="bt-g">' +
      '<div class="bt-f"><label>Current classification</label><div style="font-size:13px">' + btRisk(c.riskClass) + '</div></div>' +
      fld('Classified on', c.updatedAt) +
      fld('Basis', c.riskClass === 'W' ? 'Watch list — manual review' : 'Standard scorecard') +
      fld('Next review due', c.riskClass === 'W' ? 'Within 12 months' : 'Within 5 years') +
    '</div>' +
    '<div class="hint" style="margin-top:12px;font-size:11.5px;color:var(--bt-subtle);line-height:1.6">' +
    'Classification drives the review cycle, not the pricing. Customer data for a higher-risk customer ' +
    'is refreshed at most every year and for others every five years.</div>' +
    '</div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Customer accounts</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">accounts</span></div>';
  if (!accs.length) {
    h += '<div class="bt-empty"><b>No accounts</b><p>This customer has none open yet.</p>' +
      '<button class="bt-btn pri" data-bt-act="new-account">Open account</button></div></div>';
    return h;
  }
  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Account</th><th>IBAN</th><th>Product</th><th>Ccy</th>' +
    '<th style="text-align:right">Booked</th><th style="text-align:right">Limit</th>' +
    '<th>Segment</th><th>Opened</th><th>Status</th></tr></thead><tbody>';
  accs.forEach(a => {
    const p = btProduct(a.productId);
    const bal = Number(a.bookedBalance);
    h += '<tr>' +
      '<td class="bt-m">' + btEsc(a.accountNumber) + '</td>' +
      '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(a.iban || '—') + '</td>' +
      '<td>' + btEsc(p ? p.name : '—') + '</td>' +
      '<td class="bt-m">' + btEsc(a.currency) + '</td>' +
      '<td class="bt-n' + (bal < 0 ? ' bt-neg' : '') + '">' + btEsc(btAmt(bal)) + '</td>' +
      '<td class="bt-n">' + btEsc(btAmt(a.overdraftLimit)) + '</td>' +
      '<td><span class="bt-seg ' + btSegment(a) + '">' + btSegment(a) + '</span></td>' +
      '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(btDate(a.openedDate)) + '</td>' +
      '<td><span class="bt-tag ' + btEsc(a.status) + '">' + btEsc(btHuman(a.status)) + '</span></td>' +
      '</tr>';
  });
  return h + '</tbody></table></div></div>';
}

/* ── background jobs: shared data ────────────────────────────────────────── */

const BT_JOBS = [
  { name:'BatchDateAdvance', cat:'Batch control', enabled:true,
    desc:'Advances the effective batch date once Interest Accrual, Fee Accrual, Capitalisation and EoD Balance are all complete for the day.',
    deps:['InterestAccrual','FeeAccrual','CapitalisationPosting','EodBalance'],
    runs:[ { org:'Bancatola', branch:'All branches', product:'All products', last:'15.11.2026 17:28', state:'ok' },
           { org:'Bancatola', branch:'Zagreb Centar', product:'All products', last:'15.11.2026 17:31', state:'ok' } ] },
  { name:'InterestAccrual', cat:'Accrual', enabled:true,
    desc:'Calculates and posts daily interest accruals for active accounts, split by balance segment.',
    deps:[],
    runs:[ { org:'Bancatola', branch:'All branches', product:'All products', last:'15.11.2026 15:21', state:'ok' } ] },
  { name:'FeeAccrual', cat:'Accrual', enabled:true,
    desc:'Calculates and posts daily fee accruals for scheduled account fees.',
    deps:[],
    runs:[ { org:'Bancatola', branch:'All branches', product:'All products', last:'15.11.2026 15:57', state:'ok' } ] },
  { name:'CapitalisationPosting', cat:'Accrual', enabled:true,
    desc:'Capitalises accrued interest to the account on the product’s capitalisation cycle, rounding once at posting.',
    deps:['InterestAccrual'],
    runs:[ { org:'Bancatola', branch:'All branches', product:'Standard Savings Account', last:'30.09.2026 16:04', state:'ok' } ] },
  { name:'EodBalance', cat:'End of day', enabled:true,
    desc:'Creates end-of-day account balance snapshots after the daily accrual jobs complete.',
    deps:['InterestAccrual','FeeAccrual'],
    runs:[ { org:'Bancatola', branch:'All branches', product:'All products', last:'15.11.2026 17:26', state:'warn' } ] },
  { name:'DormancySweep', cat:'Lifecycle', enabled:false,
    desc:'Flags accounts with no customer-initiated activity for the product’s dormancy period.',
    deps:['EodBalance'],
    runs:[ { org:'Bancatola', branch:'All branches', product:'All products', last:'01.11.2026 02:10', state:'ok' } ] }
];

const BT_LAGGING = [
  { id:1513, no:'1000000061', interest:'—', fee:'—', eod:'—', parts:'interest, eod' },
  { id:1520, no:'1000000087', interest:'13.11.2026', fee:'—', eod:'14.11.2026', parts:'fee' }
];

const BT_SCHED = [
  { id:1, job:'InterestAccrual',       scope:'ORGANIZATION', scopeName:'Bancatola', product:'All products',
    cron:'0 14 * * *', run:'Runs per organization', mode:'Inherited', rt:'60m max runtime · inherited retries',
    deps:'Inherited', enabled:true },
  { id:2, job:'FeeAccrual',            scope:'ORGANIZATION', scopeName:'Bancatola', product:'All products',
    cron:'45 14 * * *', run:'Runs per organization', mode:'Inherited', rt:'60m max runtime · inherited retries',
    deps:'Inherited', enabled:true },
  { id:3, job:'CapitalisationPosting', scope:'ORGANIZATION', scopeName:'Bancatola', product:'Standard Savings Account',
    cron:'30 15 1 * *', run:'Runs per organization', mode:'Inherited', rt:'60m max runtime · inherited retries',
    deps:'Own set · 1 rule', enabled:true },
  { id:4, job:'EodBalance',            scope:'ORGANIZATION', scopeName:'Bancatola', product:'All products',
    cron:'0 16 * * *', run:'Runs per organization', mode:'Inherited', rt:'60m max runtime · inherited retries',
    deps:'Own set · 3 rules', enabled:true },
  { id:5, job:'BatchDateAdvance',      scope:'SYSTEM', scopeName:'All organizations', product:'All products',
    cron:'30 1 * * *', run:'Runs per branch', mode:'Sequential', rt:'30m max runtime · 0 retries',
    deps:'Own set · 4 rules', enabled:true },
  { id:6, job:'DormancySweep',         scope:'BRANCH', scopeName:'Zagreb Centar', product:'All products',
    cron:'0 3 1 * *', run:'Runs per branch', mode:'Inherited', rt:'60m max runtime · inherited retries',
    deps:'Inherited', enabled:false }
];

function btSeedRuns() {
  const r = (id, job, runDate, trigger, status, dur, started, completed, done, total, failed) =>
    ({ id, job, runDate, trigger, status, dur, started, completed, done, total, failed });
  return [
    r(6348,'EodBalance',           '15.11.2026','Scheduled','PARTIALLY SUCCEEDED','22m 49s','15.11.2026 17:03:39','15.11.2026 17:26:29',727,750,0),
    r(6347,'EodBalance',           '14.11.2026','Scheduled','FAILED',              '59m 58s','14.11.2026 20:18:22','14.11.2026 21:18:20',0,763,0),
    r(6346,'CapitalisationPosting','30.09.2026','Scheduled','SUCCEEDED',           '26m 48s','30.09.2026 16:18:35','30.09.2026 16:45:24',412,412,0),
    r(6345,'FeeAccrual',           '14.11.2026','Scheduled','SKIPPED',             '8m 49s', '14.11.2026 15:48:59','14.11.2026 15:57:49',740,740,0),
    r(6344,'InterestAccrual',      '14.11.2026','Scheduled','PARTIALLY SUCCEEDED','19m 18s','14.11.2026 15:02:04','14.11.2026 15:21:22',740,740,0),
    r(6343,'BatchDateAdvance',     '14.11.2026','Scheduled','SUCCEEDED',           '37m 52s','14.11.2026 16:15:40','14.11.2026 16:53:32',1,1,0),
    r(6342,'FeeAccrual',           '13.11.2026','Scheduled','SKIPPED',             '8m 54s', '13.11.2026 15:49:57','13.11.2026 15:58:51',740,740,0),
    r(6341,'InterestAccrual',      '13.11.2026','Scheduled','PARTIALLY SUCCEEDED','25m 6s',  '13.11.2026 15:01:52','13.11.2026 15:26:59',740,740,0),
    r(6340,'DormancySweep',        '01.11.2026','Manual',   'FAILED',              '0.02s',   '12.11.2026 19:41:28','12.11.2026 19:41:28',0,0,0),
    r(6339,'DormancySweep',        '01.11.2026','Manual',   'FAILED',              '0.04s',   '12.11.2026 19:40:00','12.11.2026 19:40:00',0,0,0),
    r(6338,'EodBalance',           '12.11.2026','Scheduled','SUCCEEDED',           '21m 3s',  '12.11.2026 17:02:10','12.11.2026 17:23:13',758,758,0),
    r(6337,'InterestAccrual',      '12.11.2026','Scheduled','SUCCEEDED',           '18m 40s','12.11.2026 15:02:00','12.11.2026 15:20:40',738,738,0)
  ];
}
const btRuns = () => btStore(BT_RUNS_KEY, btSeedRuns);

function btRunBadge(s) {
  const cls = { 'SUCCEEDED':'active', 'PARTIALLY SUCCEEDED':'pending', 'FAILED':'closed',
                'SKIPPED':'dormant', 'RUNNING':'current' }[s] || 'dormant';
  return '<span class="bt-tag ' + cls + '">' + btEsc(s) + '</span>';
}

/* ── Jobs Catalogue ──────────────────────────────────────────────────────── */

function btViewJobsCat() {
  const q = (BT.jobQ || '').toLowerCase();
  const dep = BT.jobDep || 'all';
  const jobs = BT_JOBS.filter(j =>
    (!q || j.name.toLowerCase().includes(q) || j.desc.toLowerCase().includes(q)) &&
    (dep === 'all' || (dep === 'with' ? j.deps.length : !j.deps.length)));

  let h = '<div class="bt-h"><div><h1>Jobs Catalogue</h1>' +
    '<p>The code-owned jobs. Expand a job to see where and when it runs — one row per organization, ' +
    'branch and product — with its dependencies and last run.</p></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Filters</h2></div><div class="bt-cb"><div class="bt-g">' +
    '<div class="bt-f"><label>Organization</label><select><option>Bancatola</option></select></div>' +
    '<div class="bt-f"><label>Branch</label><select><option>All branches</option><option>Zagreb Centar</option></select></div>' +
    '<div class="bt-f"><label>Dependencies</label><select data-bt-jf="dep">' +
      ['all','with','without'].map(k => '<option value="' + k + '"' + (dep === k ? ' selected' : '') + '>' +
        ({all:'All jobs', with:'With dependencies', without:'Without dependencies'}[k]) + '</option>').join('') +
    '</select></div>' +
    '<div class="bt-f"><label>Search</label><input type="text" data-bt-jf="q" value="' + btEsc(BT.jobQ || '') +
      '" placeholder="Search by job name…"></div>' +
    '</div></div></div>';

  if (!jobs.length) {
    h += '<div class="bt-card"><div class="bt-empty"><b>No jobs found</b><p>Clear the filters above.</p></div></div>';
  }

  jobs.forEach(j => {
    const open = BT.jobOpen === j.name;
    h += '<div class="bt-card"><div class="bt-ch" data-bt-jobtoggle="' + btEsc(j.name) + '" style="cursor:pointer">' +
      '<span style="font-family:var(--bt-mono);font-size:11px;color:var(--bt-subtle);width:10px;display:inline-block">' +
        (open ? '▾' : '▸') + '</span>' +
      '<h2>' + btEsc(j.name) + '</h2>' +
      '<span class="bt-pill">' + j.runs.length + (j.runs.length === 1 ? ' RUN' : ' RUNS') + '</span>' +
      '<span style="font-size:10.5px;font-weight:600;color:var(--bt-subtle)">' + btEsc(j.cat) + '</span>' +
      '<div class="bt-sp">' +
        '<span style="font-size:11px;font-weight:700;color:' + (j.enabled ? 'var(--bt-ok)' : 'var(--bt-subtle)') + '">' +
          (j.enabled ? '● Enabled' : '○ Disabled') + '</span>' +
        '<button class="bt-btn sm" data-bt-act="view-schedules" data-bt-job="' + btEsc(j.name) + '">View schedules</button>' +
      '</div></div>' +
      '<div class="bt-cb" style="padding-top:12px;padding-bottom:' + (open ? '0' : '14px') + '">' +
        '<div style="font-size:12.5px;color:var(--bt-subtle);line-height:1.55">' + btEsc(j.desc) + '</div></div>';

    if (open) {
      h += '<div class="bt-tscroll" style="border-top:1px solid var(--bt-rule-2);margin-top:12px">' +
        '<table class="bt-t"><thead><tr><th>Organization</th><th>Branch</th><th>Product</th>' +
        '<th>Dependencies</th><th>Last run</th></tr></thead><tbody>';
      j.runs.forEach(r => {
        h += '<tr><td>' + btEsc(r.org) + '</td><td>' + btEsc(r.branch) + '</td><td>' + btEsc(r.product) + '</td>' +
          '<td>' + (j.deps.length
            ? j.deps.map(d => '<span class="bt-seg credit" style="margin-right:4px">' + btEsc(d) + '</span>').join('')
            : '<span style="color:var(--bt-subtle)">none</span>') + '</td>' +
          '<td class="bt-m"' + (r.state === 'warn' ? ' style="color:var(--bt-warn)"' : '') + '>' + btEsc(r.last) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</div>';
  });

  h += '<div class="bt-card"><div class="bt-ch"><h2>Lagging accrual accounts</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle)">accounts whose last accrual is behind the batch date</span></div>' +
    '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Account</th><th>Account number</th><th>Last interest</th><th>Last fee</th><th>Last EoD</th><th>Components</th>' +
    '</tr></thead><tbody>';
  BT_LAGGING.forEach(l => {
    h += '<tr><td class="bt-m">' + l.id + '</td><td class="bt-m">' + btEsc(l.no) + '</td>' +
      '<td class="bt-m">' + btEsc(l.interest) + '</td><td class="bt-m">' + btEsc(l.fee) + '</td>' +
      '<td class="bt-m">' + btEsc(l.eod) + '</td>' +
      '<td><span class="bt-seg overdraft_within_limit">' + btEsc(l.parts) + '</span></td></tr>';
  });
  return h + '</tbody></table></div></div>';
}

/* ── Jobs Scheduler ──────────────────────────────────────────────────────── */

function btViewSched() {
  const sc = BT.schedScope || '';
  const st = BT.schedStatus || '';
  const q  = (BT.schedQ || '').toLowerCase();
  const rows = BT_SCHED.filter(r =>
    (!sc || r.scope === sc) &&
    (!st || (st === 'enabled') === r.enabled) &&
    (!q || r.job.toLowerCase().includes(q)));

  let h = '<div class="bt-h"><div><h1>Jobs Scheduler</h1>' +
    '<p>Schedule rows at system, organization and branch scope, each optionally for one product, ' +
    'with the dependency set that applies at that scope.</p></div>' +
    '<div class="bt-sp"><button class="bt-btn pri" data-bt-act="sched-new">+ New schedule row</button></div></div>';

  h += '<div class="bt-kpis">' +
    btKpi('Schedule rows', BT_SCHED.length, 'across all scopes') +
    btKpi('Enabled', BT_SCHED.filter(r => r.enabled).length, BT_SCHED.filter(r => !r.enabled).length + ' disabled') +
    btKpi('Overrides', BT_SCHED.filter(r => r.deps !== 'Inherited').length, 'rows with their own dependency set', true) +
    btKpi('Per-product rows', BT_SCHED.filter(r => r.product !== 'All products').length, 'the rest apply to all') +
    '</div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Filters</h2></div><div class="bt-cb"><div class="bt-g">' +
    '<div class="bt-f"><label>Organization</label><select><option>Bancatola</option></select></div>' +
    '<div class="bt-f"><label>Branch</label><select><option>All branches</option><option>Zagreb Centar</option></select></div>' +
    '<div class="bt-f"><label>Scope</label><select data-bt-sf="scope">' +
      '<option value="">All scopes</option>' +
      ['SYSTEM','ORGANIZATION','BRANCH'].map(x => '<option value="' + x + '"' + (sc === x ? ' selected' : '') + '>' +
        btHuman(x.toLowerCase()) + '</option>').join('') + '</select></div>' +
    '<div class="bt-f"><label>Status</label><select data-bt-sf="status">' +
      '<option value="">Enabled and disabled</option>' +
      '<option value="enabled"' + (st === 'enabled' ? ' selected' : '') + '>Enabled</option>' +
      '<option value="disabled"' + (st === 'disabled' ? ' selected' : '') + '>Disabled</option></select></div>' +
    '<div class="bt-f"><label>Search</label><input type="text" data-bt-sf="q" value="' + btEsc(BT.schedQ || '') +
      '" placeholder="Search by job name…"></div>' +
    '</div></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Schedule rows</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">job_schedules</span></div>';
  if (!rows.length) return h + '<div class="bt-empty"><b>No schedule rows</b><p>Clear the filters above.</p></div></div>';

  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Job / scope</th><th>Product</th><th>Schedule</th><th>Runtime</th><th>Dependencies</th><th>Status</th><th></th>' +
    '</tr></thead><tbody>';
  rows.forEach(r => {
    const badge = { SYSTEM:'term_deposit', ORGANIZATION:'current', BRANCH:'savings' }[r.scope];
    h += '<tr>' +
      '<td style="min-width:190px"><div style="font-weight:600">' + btEsc(r.job) + '</div>' +
        '<div style="margin:4px 0 2px"><span class="bt-tag ' + badge + '">' + r.scope + '</span></div>' +
        '<div style="font-size:11px;color:var(--bt-subtle)">' + btEsc(r.scopeName) + ' &middot; id ' + r.id + '</div></td>' +
      '<td>' + btEsc(r.product) + '</td>' +
      '<td><div class="bt-m" style="font-weight:600">' + btEsc(r.cron) + '</div>' +
        '<div style="font-size:11px;color:var(--bt-subtle)">UTC</div></td>' +
      '<td style="min-width:200px"><div style="font-weight:600;font-size:12px">' + btEsc(r.run) + '</div>' +
        '<div style="font-size:11px;color:var(--bt-subtle)">' + btEsc(r.mode) + '</div>' +
        '<div style="font-size:11px;color:var(--bt-subtle)">' + btEsc(r.rt) + '</div></td>' +
      '<td>' + (r.deps === 'Inherited'
        ? '<span style="color:var(--bt-subtle)">Inherited</span>'
        : '<span style="font-weight:600">' + btEsc(r.deps) + '</span>') + '</td>' +
      '<td><span class="bt-tag ' + (r.enabled ? 'active' : 'dormant') + '">' + (r.enabled ? 'ENABLED' : 'DISABLED') + '</span></td>' +
      '<td class="bt-a"><button class="bt-btn sm">Edit</button></td>' +
      '</tr>';
  });
  return h + '</tbody></table></div></div>';
}

/* ── Batch jobs manual run ───────────────────────────────────────────────── */

function btViewManual() {
  const d = BT.manual || (BT.manual = { job:BT_JOBS[1].name, productId:'', date:btToday(), accounts:[], pick:'' });
  const prods = btProducts();
  const accs = btAccounts().filter(a => a.status === 'active' &&
    (!d.productId || String(a.productId) === String(d.productId)));
  const free = accs.filter(a => d.accounts.indexOf(a.id) < 0);

  let h = '<div class="bt-h"><div><h1>Batch jobs manual run</h1>' +
    '<p>Run one job for one batch date, optionally narrowed to a product and to named accounts. ' +
    'Leave the account list empty to run the whole population the job would normally cover.</p></div>' +
    '<div class="bt-sp"><button class="bt-btn" data-bt-act="manual-reset">Reset</button>' +
    '<button class="bt-btn pri" data-bt-act="manual-run">Run</button></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Run parameters</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">job_runs</span></div>' +
    '<div class="bt-cb"><div class="bt-g">' +
    '<div class="bt-f"><label>Job type</label><select data-bt-mf="job">' +
      BT_JOBS.map(j => '<option value="' + btEsc(j.name) + '"' + (d.job === j.name ? ' selected' : '') +
        '>' + btEsc(j.name) + '</option>').join('') + '</select></div>' +
    '<div class="bt-f"><label>Product</label><select data-bt-mf="productId">' +
      '<option value="">All products</option>' +
      prods.map(p => '<option value="' + p.id + '"' + (String(d.productId) === String(p.id) ? ' selected' : '') +
        '>' + btEsc(p.code + ' — ' + p.name) + '</option>').join('') + '</select></div>' +
    '<div class="bt-f"><label>Batch date</label><input type="date" data-bt-mf="date" value="' + btEsc(d.date) + '"></div>' +
    '<div class="bt-f"><label>Trigger type</label><input type="text" value="Manual" disabled>' +
      '<span class="hint">A run started here is always recorded as manual, whatever the schedule says.</span></div>' +
    '</div></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Accounts</h2>' +
    '<div class="bt-sp"><select data-bt-mf="pick" style="width:auto;min-width:230px">' +
      '<option value="">Select an account…</option>' +
      free.map(a => '<option value="' + a.id + '"' + (String(d.pick) === String(a.id) ? ' selected' : '') + '>' +
        btEsc(a.accountNumber + ' — ' + a.customerName) + '</option>').join('') + '</select>' +
    '<button class="bt-btn' + (d.pick ? ' pri' : '') + '" data-bt-act="manual-add"' + (d.pick ? '' : ' disabled') + '>Add</button>' +
    '</div></div>';

  if (!d.accounts.length) {
    h += '<div class="bt-empty"><b>Whole population</b>' +
      '<p>No accounts named, so the job runs across every account the product filter leaves in scope — ' +
      accs.length + ' right now.</p></div></div>';
    return h;
  }
  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>ID</th><th>Account number</th><th>Customer</th><th>Product</th><th></th></tr></thead><tbody>';
  d.accounts.forEach(id => {
    const a = btAccounts().find(x => x.id === id); if (!a) return;
    const p = btProduct(a.productId);
    h += '<tr><td class="bt-m">' + a.id + '</td><td class="bt-m">' + btEsc(a.accountNumber) + '</td>' +
      '<td>' + btEsc(a.customerName) + '</td><td>' + btEsc(p ? p.name : '—') + '</td>' +
      '<td class="bt-a"><button class="bt-btn sm danger" data-bt-mdel="' + a.id + '">Remove</button></td></tr>';
  });
  return h + '</tbody></table></div></div>';
}

/* ── Recent Jobs ─────────────────────────────────────────────────────────── */

function btViewRuns() {
  const all = btRuns();
  const f = BT.runFilter || { q:'', status:'', from:'', to:'' };
  const rows = all.filter(r =>
    (!f.q || r.job.toLowerCase().includes(f.q.toLowerCase()) || String(r.id).includes(f.q)) &&
    (!f.status || r.status === f.status));

  let h = '<div class="bt-h"><div><h1>Recent Jobs</h1>' +
    '<p>Scheduled, manual and retry executions. Items counts what the run actually touched, ' +
    'which is not the same as the population it was given.</p></div></div>';

  h += '<div class="bt-kpis">' +
    btKpi('Runs', all.length, 'most recent first') +
    btKpi('Succeeded', all.filter(r => r.status === 'SUCCEEDED').length, 'clean completions') +
    btKpi('Partial', all.filter(r => r.status === 'PARTIALLY SUCCEEDED').length, 'finished with gaps', true) +
    btKpi('Failed', all.filter(r => r.status === 'FAILED').length, 'need a retry') +
    '</div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Filters</h2></div><div class="bt-cb"><div class="bt-g">' +
    '<div class="bt-f"><label>Organization</label><select><option>Bancatola</option></select></div>' +
    '<div class="bt-f"><label>Search</label><input type="text" data-bt-rf="q" value="' + btEsc(f.q) +
      '" placeholder="Job name or run id…"></div>' +
    '<div class="bt-f"><label>From date</label><input type="date" data-bt-rf="from" value="' + btEsc(f.from) + '"></div>' +
    '<div class="bt-f"><label>To date</label><input type="date" data-bt-rf="to" value="' + btEsc(f.to) + '"></div>' +
    '<div class="bt-f"><label>Status</label><select data-bt-rf="status"><option value="">All statuses</option>' +
      ['SUCCEEDED','PARTIALLY SUCCEEDED','FAILED','SKIPPED'].map(s =>
        '<option value="' + s + '"' + (f.status === s ? ' selected' : '') + '>' + s + '</option>').join('') +
    '</select></div>' +
    '</div></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Runs</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">job_runs</span>' +
    '<div class="bt-sp"><span style="font-size:11.5px;color:var(--bt-subtle)">' + rows.length +
    ' of ' + all.length + '</span></div></div>';
  if (!rows.length) return h + '<div class="bt-empty"><b>No runs found</b><p>Clear the filters above.</p></div></div>';

  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Run</th><th>Status</th><th>Timing</th><th>Items</th><th></th></tr></thead><tbody>';
  rows.forEach(r => {
    h += '<tr>' +
      '<td style="min-width:200px"><div style="font-weight:600">' + r.id + ' &middot; ' + btEsc(r.job) + '</div>' +
        '<div style="font-size:11px;color:var(--bt-subtle)">' + btEsc(r.runDate) + ' &middot; ' + btEsc(r.trigger) + '</div></td>' +
      '<td>' + btRunBadge(r.status) + '</td>' +
      '<td style="min-width:220px"><div style="font-weight:600;font-size:12px">' + btEsc(r.dur) + '</div>' +
        '<div class="bt-m" style="font-size:11px;color:var(--bt-subtle)">started: ' + btEsc(r.started) + '</div>' +
        '<div class="bt-m" style="font-size:11px;color:var(--bt-subtle)">completed: ' + btEsc(r.completed) + '</div></td>' +
      '<td><div style="font-weight:600;font-size:12px;font-family:var(--bt-mono)">' + r.done + ' / ' + r.total + '</div>' +
        '<div style="font-size:11px;color:' + (r.failed ? 'var(--bt-bad)' : 'var(--bt-subtle)') + '">' +
        r.failed + ' failed</div></td>' +
      '<td class="bt-a"><button class="bt-btn sm" data-bt-run="' + r.id + '">View</button></td>' +
      '</tr>';
  });
  return h + '</tbody></table></div></div>';
}

/* Processed entities are derived from the run rather than stored, so the
   detail page cannot disagree with the list it was opened from. */
function btRunEntities(r) {
  const accs = btAccounts();
  const n = Math.min(12, Math.max(1, r.total));
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = accs[i % accs.length];
    const failed = r.status === 'FAILED';
    out.push({
      id: 80 + i * 37, type:'Account', ref: a ? a.accountNumber : '—',
      status: failed ? 'NOT PROCESSED' : 'PROCESSED',
      attempt: failed ? 1 : 1,
      recorded: r.started.replace(/:\d\d$/, ':' + String(22 + i).padStart(2, '0')),
      error: failed ? 'Batch date not advanced for branch' : '—'
    });
  }
  return out;
}

function btViewRunDetail() {
  const r = btRuns().find(x => String(x.id) === String(BT.runId));
  if (!r) return '<div class="bt-card"><div class="bt-empty"><b>Run not found</b></div></div>';
  const ents = btRunEntities(r);
  const pct = r.total ? Math.round(r.done / r.total * 100) : 0;

  let h = '<div class="bt-h"><div>' +
    '<button class="bt-btn sm" data-bt-go="bt-jobs-recent" style="margin-bottom:9px">&larr; Recent Jobs</button>' +
    '<h1>Run ' + r.id + '</h1>' +
    '<p>' + btEsc(r.job) + ' &middot; batch date ' + btEsc(r.runDate) + '</p></div></div>';

  h += '<div class="bt-kpis">' +
    btKpi('Status', r.status, r.trigger.toLowerCase() + ' trigger', r.status !== 'SUCCEEDED') +
    btKpi('Duration', r.dur, 'wall clock') +
    btKpi('Items', r.done + ' / ' + r.total, r.failed + ' failed') +
    btKpi('Completion', pct + '%', 'of the population given') +
    '</div>';

  const row = (l, v) => '<div class="bt-f"><label>' + btEsc(l) + '</label>' +
    '<div style="font-size:13px;font-weight:500;font-family:var(--bt-mono)">' + btEsc(v) + '</div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Timing</h2></div><div class="bt-cb"><div class="bt-g">' +
    row('Batch date', r.runDate + ' 00:00:00') + row('Started', r.started) +
    row('Completed', r.completed) + row('Duration', r.dur) +
    '</div>' +
    '<div style="margin-top:16px">' +
      '<div style="height:7px;border-radius:4px;background:var(--bt-rule);overflow:hidden">' +
      '<div style="height:100%;width:' + pct + '%;background:' +
        (r.status === 'FAILED' ? 'var(--bt-bad)' : r.status === 'SUCCEEDED' ? 'var(--bt-ok)' : 'var(--bt-accent)') +
      '"></div></div>' +
      '<div style="display:flex;gap:22px;margin-top:9px;font-size:12px">' +
        '<span><b style="font-family:var(--bt-mono)">' + r.total + '</b> <span style="color:var(--bt-subtle)">total</span></span>' +
        '<span><b style="font-family:var(--bt-mono);color:var(--bt-ok)">' + r.done + '</b> <span style="color:var(--bt-subtle)">succeeded</span></span>' +
        '<span><b style="font-family:var(--bt-mono);color:' + (r.failed ? 'var(--bt-bad)' : 'inherit') + '">' + r.failed + '</b> <span style="color:var(--bt-subtle)">failed</span></span>' +
      '</div>' +
    '</div></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Processed entities</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle)">first ' + ents.length + ' of ' + r.total + '</span></div>' +
    '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Entity</th><th>Account</th><th>Status</th><th>Attempt</th><th>Recorded</th><th>Error</th>' +
    '</tr></thead><tbody>';
  ents.forEach(e => {
    h += '<tr><td><div class="bt-m" style="font-weight:600">' + e.id + '</div>' +
      '<div style="font-size:11px;color:var(--bt-subtle)">' + btEsc(e.type) + '</div></td>' +
      '<td class="bt-m">' + btEsc(e.ref) + '</td>' +
      '<td><span class="bt-tag ' + (e.status === 'PROCESSED' ? 'active' : 'closed') + '">' + e.status + '</span></td>' +
      '<td class="bt-n">' + e.attempt + '</td>' +
      '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(e.recorded) + '</td>' +
      '<td style="color:' + (e.error === '—' ? 'var(--bt-subtle)' : 'var(--bt-bad)') + '">' + btEsc(e.error) + '</td></tr>';
  });
  return h + '</tbody></table></div></div>';
}

/* ═══════════════════════════════════════════════════════════════════════════
   Global settings — Organizations and Currency definition

   The suite renders both LISTS (loans.js gs-organisations / gs-currency) but
   its Add and Edit actions are alert() stubs, so there is nothing to borrow
   for the forms. Both screens are therefore native here, list and form, and
   they persist through CBStore like the rest of Bancatola.
   ═══════════════════════════════════════════════════════════════════════════ */

const BT_ORG_KEY = 'bancatola.orgs';
const BT_CCY_KEY = 'bancatola.currencies';

const BT_ROLES = ['SystemAdmin', 'OrganizationAdmin', 'BranchAdmin', 'Operator', 'Auditor'];
const BT_USERS = ['sasa.stanic@sideros.hr', 'm.horvat@bancatola.hr', 'i.maric@bancatola.hr',
                  'd.pavic@bancatola.hr', 'api.batch@bancatola.hr'];

/* ── seeds ───────────────────────────────────────────────────────────────── */

function btSeedCurrencies() {
  const c = (id, name, code, num, minor, type) =>
    ({ id, name, code, numericCode:num, symbol:'', minorUnit:minor,
       type, status:'Active', createdAt:'18.06.2026' });
  return [
    c(1,'US Dollar','USD','840',2,'Fiat'),
    c(2,'Euro','EUR','978',2,'Fiat'),
    c(3,'British Pound Sterling','GBP','826',2,'Fiat'),
    c(4,'Japanese Yen','JPY','392',0,'Fiat'),
    c(5,'Bahraini Dinar','BHD','048',3,'Fiat')
  ];
}
const btCurrencies = () => btStore(BT_CCY_KEY, btSeedCurrencies);

function btSeedOrgs() {
  return [
    { id:1, name:'Bancatola', externalId:'bancatola', status:'Active', batchDate:'2026-11-15',
      currencies:[2,1,3], baseCurrency:2,
      branches:[
        { id:1, name:'Zagreb Centar', code:'BT-ZG1', city:'Zagreb',  country:'HR', postalCode:'10000', status:'Active' },
        { id:2, name:'Split Riva',    code:'BT-ST1', city:'Split',   country:'HR', postalCode:'21000', status:'Active' }
      ],
      assignments:[
        { user:'sasa.stanic@sideros.hr',   branch:'—',             role:'SystemAdmin' },
        { user:'m.horvat@bancatola.hr',    branch:'Zagreb Centar', role:'OrganizationAdmin' },
        { user:'i.maric@bancatola.hr',     branch:'Split Riva',    role:'BranchAdmin' },
        { user:'api.batch@bancatola.hr',   branch:'—',             role:'Operator' }
      ],
      audit:{ createdAt:'18.06.2026 11:55:32', createdBy:'seed',
              updatedAt:'15.11.2026 09:14:02', updatedBy:'s.stanic', deletedAt:'—', deletedBy:'—' } },
    { id:2, name:'Nova Credit', externalId:'nova-credit', status:'Active', batchDate:'2026-11-15',
      currencies:[2], baseCurrency:2,
      branches:[ { id:1, name:'Nova HQ', code:'NC-HQ', city:'Rijeka', country:'HR', postalCode:'51000', status:'Active' } ],
      assignments:[ { user:'d.pavic@bancatola.hr', branch:'—', role:'OrganizationAdmin' } ],
      audit:{ createdAt:'02.09.2026 14:20:10', createdBy:'seed',
              updatedAt:'—', updatedBy:'—', deletedAt:'—', deletedBy:'—' } }
  ];
}
const btOrgs = () => btStore(BT_ORG_KEY, btSeedOrgs);

const btOrg = id => btOrgs().find(o => String(o.id) === String(id)) || null;
const btCcy = id => btCurrencies().find(c => String(c.id) === String(id)) || null;

/* ── shared form chrome ──────────────────────────────────────────────────── */

function btFormHead(title, sub, backSection, buttons) {
  return '<div class="bt-h"><div>' +
    '<button class="bt-btn sm" data-bt-go="' + backSection + '" style="margin-bottom:9px">&larr; Back</button>' +
    '<h1>' + btEsc(title) + '</h1><p>' + btEsc(sub) + '</p></div>' +
    '<div class="bt-sp">' + buttons + '</div></div>';
}

function btInput(attr, key, label, value, opts) {
  opts = opts || {};
  return '<div class="bt-f' + (opts.wide ? ' wide' : '') + '"><label>' + btEsc(label) + '</label>' +
    '<input ' + btNumAttrs(opts.type) + ' ' + attr + '="' + key + '"' +
      (opts.step ? ' step="' + opts.step + '"' : '') +
      (opts.min !== undefined ? ' min="' + opts.min + '"' : '') +
      ' value="' + btEsc(value == null ? '' : value) + '"' +
      (opts.placeholder ? ' placeholder="' + btEsc(opts.placeholder) + '"' : '') +
      (opts.disabled ? ' disabled' : '') + '>' +
    (opts.hint ? '<span class="hint">' + opts.hint + '</span>' : '') + '</div>';
}

function btSelect(attr, key, label, value, options, opts) {
  opts = opts || {};
  return '<div class="bt-f' + (opts.wide ? ' wide' : '') + '"><label>' + btEsc(label) + '</label>' +
    '<select ' + attr + '="' + key + '"' + (opts.disabled ? ' disabled' : '') + '>' +
    (opts.blank ? '<option value="">' + btEsc(opts.blank) + '</option>' : '') +
    options.map(o => {
      const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return '<option value="' + btEsc(v) + '"' + (String(value) === String(v) ? ' selected' : '') +
             '>' + btEsc(l) + '</option>';
    }).join('') + '</select>' +
    (opts.hint ? '<span class="hint">' + opts.hint + '</span>' : '') + '</div>';
}

function btReadonly(label, value) {
  return '<div class="bt-f"><label>' + btEsc(label) + '</label>' +
    '<input type="text" value="' + btEsc(value || '—') + '" disabled></div>';
}

/* ── Organizations: list ─────────────────────────────────────────────────── */

function btViewOrgs() {
  const all = btOrgs();
  const f = BT.orgFilter || (BT.orgFilter = { q:'', byExt:false, status:'' });
  const rows = all.filter(o =>
    (!f.q || (f.byExt ? o.externalId : o.name).toLowerCase().includes(f.q.toLowerCase())) &&
    (!f.status || o.status === f.status));

  let h = '<div class="bt-h"><div><h1>Organizations</h1>' +
    '<p>Manage organizations and their branches. The organization owns the currencies it may ' +
    'transact in and the base currency its reporting is expressed in.</p></div>' +
    '<div class="bt-sp"><button class="bt-btn pri" data-bt-act="org-add">+ Add Organization</button></div></div>';

  h += '<div class="bt-card"><div class="bt-cb"><div class="bt-g">' +
    '<div class="bt-f"><label>Search</label>' +
      '<input type="text" data-bt-gf="q" value="' + btEsc(f.q) + '" placeholder="' +
      (f.byExt ? 'Search by external ID…' : 'Search by name…') + '"></div>' +
    '<div class="bt-f"><label>Search by external ID</label>' +
      '<label style="display:flex;align-items:center;gap:8px;font-weight:400;font-size:12.5px;padding-top:6px">' +
      '<input type="checkbox" data-bt-orgext="1"' + (f.byExt ? ' checked' : '') +
      ' style="width:auto"> match the external ID instead of the name</label></div>' +
    btSelect('data-bt-gf', 'status', 'Status', f.status, ['Active','Inactive'], { blank:'All statuses' }) +
    '</div></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Organizations</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">organizations</span></div>';
  if (!rows.length) return h + '<div class="bt-empty"><b>No organizations found</b><p>Clear the filters above.</p></div></div>';

  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Name</th><th>External ID</th><th>Status</th><th>Currencies</th><th>Branches</th><th></th>' +
    '</tr></thead><tbody>';
  rows.forEach(o => {
    h += '<tr>' +
      '<td style="font-weight:500"><a href="#" data-bt-orgedit="' + o.id +
        '" style="color:var(--bt-accent-ink);font-weight:600;text-decoration:none">' + btEsc(o.name) + '</a></td>' +
      '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(o.externalId) + '</td>' +
      '<td><span class="bt-tag ' + (o.status === 'Active' ? 'active' : 'dormant') + '">' + o.status.toUpperCase() + '</span></td>' +
      '<td class="bt-m">' + btEsc((o.currencies || []).map(id => { const c = btCcy(id); return c ? c.code : '?'; }).join(' ') || '—') + '</td>' +
      '<td>' + (o.branches || []).length + ' branch' + ((o.branches || []).length === 1 ? '' : 'es') + '</td>' +
      '<td class="bt-a">' +
        '<button class="bt-btn sm" data-bt-orgedit="' + o.id + '">Edit</button> ' +
        '<button class="bt-btn sm danger" data-bt-orgdel="' + o.id + '">Delete</button></td>' +
      '</tr>';
  });
  h += '</tbody></table></div>' +
    '<div class="bt-cb" style="border-top:1px solid var(--bt-rule);display:flex;align-items:center">' +
    '<span style="font-size:12px;color:var(--bt-subtle)">Showing 1-' + rows.length + ' of ' + rows.length + ' results</span>' +
    '<div class="bt-sp"><button class="bt-btn sm" disabled>Previous</button> ' +
    '<button class="bt-btn sm pri">1</button> ' +
    '<button class="bt-btn sm" disabled>Next</button></div></div>';
  return h + '</div>';
}

/* ── Organizations: add / edit ───────────────────────────────────────────── */

function btBlankOrg() {
  return { id:null, name:'', externalId:'', status:'Active', batchDate:'',
           currencies:[], baseCurrency:null, branches:[], assignments:[],
           audit:{ createdAt:'—', createdBy:'—', updatedAt:'—', updatedBy:'—', deletedAt:'—', deletedBy:'—' } };
}

function btViewOrgForm() {
  const d = BT.orgDraft || (BT.orgDraft = btBlankOrg());
  const isNew = !d.id;
  const ccys = btCurrencies();

  let h = btFormHead(isNew ? 'Add Organization' : 'Edit Organization',
    'Configure organization settings', 'bt-gs-org',
    '<button class="bt-btn" data-bt-act="org-cancel">Cancel</button>' +
    '<button class="bt-btn" data-bt-act="org-reset">Reset</button>' +
    '<button class="bt-btn pri" data-bt-act="org-save">' + (isNew ? 'Save' : 'Update') + '</button>');

  /* details */
  h += '<div class="bt-card"><div class="bt-ch"><h2>Organization details</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">organizations</span></div>' +
    '<div class="bt-cb"><div class="bt-g">' +
      btInput('data-bt-of', 'name', 'Name', d.name, { placeholder:'e.g. Bancatola' }) +
      btInput('data-bt-of', 'externalId', 'External ID', d.externalId, { placeholder:'Optional ID from external system' }) +
      btSelect('data-bt-of', 'status', 'Status', d.status, ['Active','Inactive']) +
      btInput('data-bt-of', 'batchDate', 'Batch date', d.batchDate, { type:'date',
        hint:'The organization’s own operational date. Jobs run against this, not the wall clock.' }) +
    '</div></div><div class="bt-err" id="bt-org-err"></div></div>';

  /* currencies */
  h += '<div class="bt-card"><div class="bt-ch"><h2>Currencies</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle)">' + (d.currencies || []).length +
    ' selected &middot; one is the base</span></div>' +
    '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Name</th><th>Code</th><th>Numeric code</th><th>Symbol</th><th>Minor unit exponent</th>' +
    '<th>Currency type</th><th>Created at</th><th>Select</th><th>Base currency</th>' +
    '</tr></thead><tbody>';
  ccys.forEach(c => {
    const on = (d.currencies || []).indexOf(c.id) >= 0;
    h += '<tr>' +
      '<td style="font-weight:500">' + btEsc(c.name) + '</td>' +
      '<td class="bt-m">' + btEsc(c.code) + '</td>' +
      '<td class="bt-m">' + btEsc(c.numericCode) + '</td>' +
      '<td>' + btEsc(c.symbol || '—') + '</td>' +
      '<td class="bt-n">' + c.minorUnit + '</td>' +
      '<td>' + btEsc(c.type) + ' Currency</td>' +
      '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(c.createdAt) + '</td>' +
      '<td><input type="checkbox" data-bt-ccysel="' + c.id + '"' + (on ? ' checked' : '') + ' style="width:auto"></td>' +
      '<td><input type="radio" name="bt-base-ccy" data-bt-ccybase="' + c.id + '"' +
        (String(d.baseCurrency) === String(c.id) ? ' checked' : '') +
        (on ? '' : ' disabled') + ' style="width:auto"></td>' +
      '</tr>';
  });
  h += '</tbody></table></div>' +
    '<div class="bt-cb" style="border-top:1px solid var(--bt-rule);font-size:11.5px;color:var(--bt-subtle);line-height:1.6">' +
    'A currency has to be selected before it can be the base. Clearing the base currency’s ' +
    'selection clears the base with it.</div></div>';

  if (isNew) {
    h += '<div class="bt-card"><div class="bt-empty"><b>Branches, users and audit</b>' +
      '<p>These appear once the organization exists — a branch needs an organization to belong to.</p></div></div>';
    return h;
  }

  /* branches */
  const bd = BT.branchDraft;
  h += '<div class="bt-card"><div class="bt-ch"><h2>Branches</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle)">Manage branches for this organization</span>' +
    '<div class="bt-sp"><button class="bt-btn' + (bd ? '' : ' pri') + '" data-bt-act="br-add">' +
      (bd ? 'Cancel' : '+ Add Branch') + '</button></div></div>';

  if (bd) {
    h += '<div class="bt-cb" style="border-bottom:1px solid var(--bt-rule-2)"><div class="bt-g">' +
      btInput('data-bt-bf', 'name', 'Branch name', bd.name, { placeholder:'e.g. Zagreb Centar' }) +
      btInput('data-bt-bf', 'code', 'Branch code', bd.code, { placeholder:'e.g. BT-ZG1' }) +
      btInput('data-bt-bf', 'city', 'City', bd.city) +
      btInput('data-bt-bf', 'country', 'Country', bd.country, { placeholder:'HR' }) +
      btInput('data-bt-bf', 'postalCode', 'Postal code', bd.postalCode) +
      btSelect('data-bt-bf', 'status', 'Status', bd.status, ['Active','Inactive']) +
      '</div><div style="margin-top:13px"><button class="bt-btn pri" data-bt-act="br-save">Save branch</button></div>' +
      '</div>';
  }

  if (!(d.branches || []).length) {
    h += '<div class="bt-empty"><b>No branches</b><p>Add the first one above.</p></div></div>';
  } else {
    h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
      '<th>Branch name</th><th>Branch code</th><th>City</th><th>Country</th><th>Postal code</th><th>Status</th><th></th>' +
      '</tr></thead><tbody>';
    d.branches.forEach(br => {
      h += '<tr><td style="font-weight:500">' + btEsc(br.name) + '</td>' +
        '<td class="bt-m">' + btEsc(br.code) + '</td>' +
        '<td>' + btEsc(br.city || '—') + '</td>' +
        '<td>' + btEsc(br.country || '—') + '</td>' +
        '<td class="bt-m">' + btEsc(br.postalCode || '—') + '</td>' +
        '<td><span class="bt-tag ' + (br.status === 'Active' ? 'active' : 'dormant') + '">' + br.status.toUpperCase() + '</span></td>' +
        '<td class="bt-a"><button class="bt-btn sm danger" data-bt-brdel="' + br.id + '">Delete</button></td></tr>';
    });
    h += '</tbody></table></div></div>';
  }

  /* user assignments */
  const ua = BT.uaDraft || (BT.uaDraft = { user:'', branch:'', role:'' });
  h += '<div class="bt-card"><div class="bt-ch"><h2>User assignments</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle)">Assign users to this organization, optionally scoped to a branch</span></div>' +
    '<div class="bt-cb" style="border-bottom:1px solid var(--bt-rule-2)"><div class="bt-g">' +
      btSelect('data-bt-uaf', 'user', 'User', ua.user, BT_USERS, { blank:'Select user…' }) +
      btSelect('data-bt-uaf', 'branch', 'Branch', ua.branch,
        (d.branches || []).map(b => b.name), { blank:'Whole organization' }) +
      btSelect('data-bt-uaf', 'role', 'Role', ua.role, BT_ROLES, { blank:'Select role…' }) +
      '<div class="bt-f"><label>&nbsp;</label><button class="bt-btn' + (ua.user && ua.role ? ' pri' : '') +
        '" data-bt-act="ua-add"' + (ua.user && ua.role ? '' : ' disabled') + '>Add assignment</button></div>' +
    '</div></div>';

  if (!(d.assignments || []).length) {
    h += '<div class="bt-empty"><b>Nobody assigned</b><p>Nobody can act for this organization yet.</p></div></div>';
  } else {
    h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
      '<th>User</th><th>Branch</th><th>Role</th><th></th></tr></thead><tbody>';
    d.assignments.forEach((a, i) => {
      h += '<tr><td class="bt-m">' + btEsc(a.user) + '</td>' +
        '<td>' + btEsc(a.branch || '—') + '</td>' +
        '<td><span class="bt-tag ' + (a.role === 'SystemAdmin' ? 'term_deposit' : 'current') + '">' + btEsc(a.role) + '</span></td>' +
        '<td class="bt-a"><button class="bt-btn sm danger" data-bt-uadel="' + i + '">Delete</button></td></tr>';
    });
    h += '</tbody></table></div></div>';
  }

  /* audit */
  h += '<div class="bt-card"><div class="bt-ch"><h2>Audit trail</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle)">read-only</span></div>' +
    '<div class="bt-cb"><div class="bt-g">' +
      btReadonly('Created at', d.audit.createdAt) + btReadonly('Created by', d.audit.createdBy) +
      btReadonly('Updated at', d.audit.updatedAt) + btReadonly('Updated by', d.audit.updatedBy) +
      btReadonly('Deleted at', d.audit.deletedAt) + btReadonly('Deleted by', d.audit.deletedBy) +
    '</div></div></div>';

  return h;
}

/* ── Currency definition: list ───────────────────────────────────────────── */

/* ═══════════════════════════════════════════════════════════════════════════
   Loan categories and loan purposes

   Both are two-column reference lists, and the suite's own screens cannot
   save one: openLoanCategoryForm's Save validates the name and then calls
   goBack(), discarding it, and Delete is wired to nothing. Rebuilt here,
   list and form, persisted through CBStore — the same treatment
   Organizations and Currency definition got, for the same reason.

   One pair of functions serves both lists. They differ only in their storage
   key, their wording and the section they return to, so a third reference
   list costs one entry in BT_REFLIST and nothing else.
   ═══════════════════════════════════════════════════════════════════════════ */

const BT_LCAT_KEY  = 'bancatola.loanCategories';
const BT_LPURP_KEY = 'bancatola.loanPurposes';

const BT_REFLIST = {
  'bt-loancat': {
    key:BT_LCAT_KEY, form:'bt-loancat-form', table:'loan_categories',
    one:'Loan category', many:'Loan Categories',
    blurb:'The categories a loan product may be filed under. A product holds a reference, so '
        + 'renaming a category here never touches a product.',
    seed:[ { id:2, name:'Long-term loans',  createdAt:'18.06.2026' },
           { id:1, name:'Short-term loans', createdAt:'18.06.2026' } ] },
  'bt-loanpurp': {
    key:BT_LPURP_KEY, form:'bt-loanpurp-form', table:'loan_purposes',
    one:'Loan purpose', many:'Loan Purposes',
    blurb:'What the borrower says the money is for. Reported on, and used by the decision engine, '
        + 'so the list is reference data rather than free text on the application.',
    seed:[ { id:3, name:'Home improvement', createdAt:'18.06.2026' },
           { id:2, name:'Vehicle purchase', createdAt:'18.06.2026' },
           { id:1, name:'Debt consolidation', createdAt:'18.06.2026' } ] }
};

/* The list screen a form belongs to, and the other way round. */
const btRefCfg  = sec => BT_REFLIST[sec] || BT_REFLIST[BT_PARENT[sec]] || null;
const btRefSec  = sec => BT_REFLIST[sec] ? sec : BT_PARENT[sec];
const btRefRows = sec => { const c = btRefCfg(sec);
  return c ? btStore(c.key, () => JSON.parse(JSON.stringify(c.seed))) : []; };

function btViewRefList() {
  const sec = BT.section, c = btRefCfg(sec);
  if (!c) return '<div class="bt-empty"><b>Unknown list</b></div>';
  const rows = btRefRows(sec);

  let h = '<div class="bt-h"><div><h1>' + btEsc(c.many) + '</h1><p>' + btEsc(c.blurb) + '</p></div>' +
    '<div class="bt-sp"><button class="bt-btn pri" data-bt-act="ref-add">+ Add ' +
      btEsc(c.one.toLowerCase()) + '</button></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>' + btEsc(c.many) + '</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">' +
      btEsc(c.table) + '</span></div>';

  if (!rows.length) {
    return h + '<div class="bt-empty"><b>Nothing defined yet</b><p>Add the first ' +
      btEsc(c.one.toLowerCase()) + '.</p></div></div>';
  }

  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>ID</th><th>Name</th><th>Created at</th><th></th></tr></thead><tbody>';
  rows.slice().sort((a, b) => Number(b.id) - Number(a.id)).forEach(r => {
    h += '<tr><td class="bt-n">' + r.id + '</td>' +
      '<td style="font-weight:500"><a href="#" data-bt-refedit="' + r.id +
        '" style="color:var(--bt-accent-ink);font-weight:600;text-decoration:none">' +
        btEsc(r.name) + '</a></td>' +
      '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(r.createdAt) + '</td>' +
      '<td class="bt-a"><button class="bt-btn sm" data-bt-refedit="' + r.id + '">Edit</button> ' +
        '<button class="bt-btn sm danger" data-bt-refdel="' + r.id + '">Delete</button></td></tr>';
  });
  return h + '</tbody></table></div></div>';
}

function btBlankRef() { return { id:null, name:'', createdAt:'' }; }

function btViewRefForm() {
  const sec = BT.section, c = btRefCfg(sec);
  if (!c) return '<div class="bt-empty"><b>Unknown list</b></div>';
  const d = BT.refDraft || (BT.refDraft = btBlankRef());
  const isNew = !d.id;

  let h = btFormHead(c.one, isNew ? 'Add a new ' + c.one.toLowerCase() : 'Edit ' + btEsc(d.name),
    btRefSec(sec),
    '<button class="bt-btn" data-bt-act="ref-cancel">Cancel</button>' +
    '<button class="bt-btn pri" data-bt-act="ref-save">' + (isNew ? 'Save' : 'Update') + '</button>');

  h += '<div class="bt-card"><div class="bt-ch"><h2>Core information</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">' +
      btEsc(c.table) + '</span></div><div class="bt-cb"><div class="bt-g">' +
    btInput('data-bt-rlf', 'name', 'Name', d.name, { wide:true,
      placeholder:c.one + ' name',
      hint:'Shown wherever a loan is filed under it, so write it the way a user would read it.' }) +
    (isNew ? '' :
      '<div class="bt-f"><label>ID</label><input type="text" value="' + btEsc(d.id) +
        '" disabled><span class="hint">Assigned on creation; a product references this.</span></div>' +
      '<div class="bt-f"><label>Created at</label><input type="text" value="' + btEsc(d.createdAt) +
        '" disabled></div>') +
    '</div></div><div class="bt-err" id="bt-ref-err"></div></div>';
  return h;
}

function btSaveRef() {
  const sec = BT.section, c = btRefCfg(sec);
  const d = BT.refDraft;
  const box = document.getElementById('bt-ref-err');
  const name = String(d.name || '').trim();
  const fail = m => { if (box) box.textContent = m; };

  if (!name) return fail('Enter a name.');
  const rows = btRefRows(sec);
  if (rows.some(r => String(r.id) !== String(d.id) && r.name.toLowerCase() === name.toLowerCase()))
    return fail('Another ' + c.one.toLowerCase() + ' already uses that name.');

  d.name = name;
  if (d.id) {
    const i = rows.findIndex(r => String(r.id) === String(d.id));
    if (i >= 0) rows[i] = d;
  } else {
    d.id = rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;
    d.createdAt = btStamp().slice(0, 10);
    rows.push(d);
  }
  btSave(c.key, rows);
  BT.refDraft = null; BT.section = btRefSec(sec); btRender();
  btToast(c.one + ' saved');
}

/* ── Currency definition ─────────────────────────────────────────────────── */

function btViewCcys() {
  const all = btCurrencies();
  let h = '<div class="bt-h"><div><h1>Currency definition</h1>' +
    '<p>View and manage currencies. The minor unit exponent is what every amount in that ' +
    'currency is rounded and stored to — 2 for the euro, 0 for the yen, 3 for the dinar.</p></div>' +
    '<div class="bt-sp"><button class="bt-btn pri" data-bt-act="ccy-add">+ Add Currency</button></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Currencies</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">currencies</span></div>';
  if (!all.length) return h + '<div class="bt-empty"><b>No currencies</b><p>Add the first one.</p></div></div>';

  h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>ID</th><th>Name</th><th>Code</th><th>Numeric code</th><th>Symbol</th>' +
    '<th>Minor unit exponent</th><th>Currency type</th><th>Status</th><th>Created at</th><th></th>' +
    '</tr></thead><tbody>';
  all.forEach(c => {
    h += '<tr><td class="bt-n">' + c.id + '</td>' +
      '<td style="font-weight:500"><a href="#" data-bt-ccyedit="' + c.id +
        '" style="color:var(--bt-accent-ink);font-weight:600;text-decoration:none">' + btEsc(c.name) + '</a></td>' +
      '<td class="bt-m">' + btEsc(c.code) + '</td>' +
      '<td class="bt-m">' + btEsc(c.numericCode) + '</td>' +
      '<td>' + btEsc(c.symbol || '—') + '</td>' +
      '<td class="bt-n">' + c.minorUnit + '</td>' +
      '<td>' + btEsc(c.type) + ' Currency</td>' +
      '<td><span class="bt-tag ' + (c.status === 'Active' ? 'active' : 'dormant') + '">' + c.status.toUpperCase() + '</span></td>' +
      '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(c.createdAt) + '</td>' +
      '<td class="bt-a"><button class="bt-btn sm" data-bt-ccyedit="' + c.id + '">Edit</button> ' +
        '<button class="bt-btn sm danger" data-bt-ccydel="' + c.id + '">Delete</button></td></tr>';
  });
  h += '</tbody></table></div>' +
    '<div class="bt-cb" style="border-top:1px solid var(--bt-rule);display:flex;align-items:center">' +
    '<span style="font-size:12px;color:var(--bt-subtle)">Showing 1-' + all.length + ' of ' + all.length + ' results</span>' +
    '<div class="bt-sp"><button class="bt-btn sm" disabled>Previous</button> ' +
    '<button class="bt-btn sm pri">1</button> ' +
    '<button class="bt-btn sm" disabled>Next</button></div></div>';
  return h + '</div>';
}

/* ── Currency definition: add / edit ─────────────────────────────────────── */

function btBlankCcy() {
  return { id:null, name:'', code:'', numericCode:'', symbol:'', minorUnit:2,
           type:'Fiat', status:'Active', createdAt:'' };
}

function btViewCcyForm() {
  const d = BT.ccyDraft || (BT.ccyDraft = btBlankCcy());
  const isNew = !d.id;
  const used = (btOrgs().filter(o => (o.currencies || []).indexOf(d.id) >= 0) || []).map(o => o.name);

  let h = btFormHead('Currency definition', 'Configure currency details', 'bt-gs-ccy',
    '<button class="bt-btn" data-bt-act="ccy-cancel">Cancel</button>' +
    '<button class="bt-btn" data-bt-act="ccy-reset">Reset</button>' +
    '<button class="bt-btn pri" data-bt-act="ccy-save">' + (isNew ? 'Save' : 'Update') + '</button>');

  h += '<div class="bt-card"><div class="bt-ch"><h2>Currency information</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">currencies</span></div>' +
    '<div class="bt-cb"><div class="bt-g">' +
      btInput('data-bt-cyf', 'name', 'Name', d.name, { placeholder:'e.g. Euro' }) +
      btInput('data-bt-cyf', 'code', 'Alpha numeric code (ISO 4217)', d.code, { placeholder:'EUR' }) +
      btInput('data-bt-cyf', 'numericCode', 'Numeric code (ISO 4217)', d.numericCode, { placeholder:'978' }) +
      btInput('data-bt-cyf', 'symbol', 'Symbol', d.symbol, { placeholder:'Symbol' }) +
      btInput('data-bt-cyf', 'minorUnit', 'Minor unit exponent', d.minorUnit, { type:'number', min:0,
        hint:'Decimal places the currency is held to. Changing it on a live currency rebases every stored amount.' }) +
      btSelect('data-bt-cyf', 'type', 'Currency type', d.type, ['Fiat','Crypto']) +
      btSelect('data-bt-cyf', 'status', 'Status', d.status, ['Active','Inactive']) +
    '</div></div><div class="bt-err" id="bt-ccy-err"></div></div>';

  if (!isNew) {
    h += '<div class="bt-card"><div class="bt-ch"><h2>Where it is used</h2></div><div class="bt-cb">' +
      '<div style="font-size:12.5px;color:var(--bt-subtle);line-height:1.6">' +
      (used.length
        ? 'Selected by <b style="color:var(--bt-ink)">' + btEsc(used.join(', ')) + '</b>. ' +
          'Setting it inactive stops new accounts in it; existing balances are unaffected.'
        : 'No organization has selected this currency, so it can be changed freely.') +
      '</div></div></div>';
  }
  return h;
}

/* ── validation ──────────────────────────────────────────────────────────── */

function btValidateOrg(d) {
  if (!String(d.name).trim()) return 'Enter the organization name.';
  const clash = btOrgs().some(o => o.name.toLowerCase() === String(d.name).trim().toLowerCase() &&
                                   String(o.id) !== String(d.id));
  if (clash) return 'Another organization already has that name.';
  if (d.currencies.length && !d.baseCurrency) return 'Pick which of the selected currencies is the base.';
  return null;
}

function btValidateCcy(d) {
  if (!String(d.name).trim()) return 'Enter the currency name.';
  if (!/^[A-Za-z]{3}$/.test(String(d.code).trim())) return 'The alpha code is three letters, such as EUR.';
  if (!/^\d{3}$/.test(String(d.numericCode).trim())) return 'The numeric code is three digits, such as 978.';
  const n = Number(d.minorUnit);
  if (!(n >= 0 && n <= 4)) return 'The minor unit exponent is between 0 and 4.';
  const clash = btCurrencies().some(c => c.code.toUpperCase() === String(d.code).trim().toUpperCase() &&
                                         String(c.id) !== String(d.id));
  if (clash) return 'A currency with that code already exists.';
  return null;
}

/* ═══════════════════════════════════════════════════════════════════════════
   Sign-in, and Local financial parameters
   ═══════════════════════════════════════════════════════════════════════════ */

const BT_PARAM_KEY = 'bancatola.localparams';

/* ── sign-in ─────────────────────────────────────────────────────────────── */

/* Mock directory. A real Google sign-in needs an OAuth client registered
   against a real origin and a server to exchange the code; neither exists in a
   file-served mockup, so the Google route opens an account chooser shaped like
   the real one and signs the chosen identity in locally. Nothing is sent
   anywhere and no password is checked. */
const BT_GOOGLE_ACCOUNTS = [
  { name:'Sasa Stanic',  email:'sasa.stanic@sideros.hr', initials:'SS' },
  { name:'Marko Horvat', email:'m.horvat@bancatola.hr',  initials:'MH' }
];

function btViewLogin() {
  const st = BT.login || (BT.login = { email:'', password:'', chooser:false, err:'' });

  const oauth = (action, mark, label) =>
    '<button class="bt-oauth" data-bt-act="' + action + '">' +
      '<span class="bt-oauth-mark">' + mark + '</span>' + label + '</button>';

  let chooser = '';
  if (st.chooser) {
    chooser = '<div class="bt-chooser"><div class="bt-chooser-h">Choose an account</div>' +
      BT_GOOGLE_ACCOUNTS.map(a =>
        '<button class="bt-chooser-row" data-bt-gacct="' + btEsc(a.email) + '">' +
          '<span class="bt-avatar">' + btEsc(a.initials) + '</span>' +
          '<span><b>' + btEsc(a.name) + '</b><em>' + btEsc(a.email) + '</em></span>' +
        '</button>').join('') +
      '<button class="bt-chooser-row muted" data-bt-act="auth-google-cancel">' +
        '<span class="bt-avatar ghost">+</span><span><b>Use another account</b>' +
        '<em>not wired up in this mockup</em></span></button>' +
      '</div>';
  }

  return '' +
    '<div class="bt-login">' +
      '<div class="bt-login-top">' +
        '<span class="bt-login-tile">' + BT_MARK + '</span>' +
        '<span class="bt-login-word"><b>Banca</b>tola</span>' +
      '</div>' +

      '<div class="bt-login-mid"><div class="bt-login-col">' +
        '<h1>Bancatola</h1>' +
        '<p class="bt-login-sub">Sign in to Bancatola &middot; Bank-in-a-box solution</p>' +

        (st.err ? '<div class="bt-login-err">' + btEsc(st.err) + '</div>' : '') +

        oauth('auth-google', 'G', 'Continue with Google') +
        oauth('auth-sso', '\u25C8', 'Continue with single sign-on') +
        chooser +

        '<div class="bt-or">or continue with email</div>' +

        '<div class="bt-f"><label>Email</label>' +
          '<input type="text" inputmode="email" data-bt-lf="email" value="' + btEsc(st.email) +
          '" placeholder="you@example.com" autocomplete="username"></div>' +

        '<div class="bt-f" style="margin-top:17px">' +
          '<div class="bt-login-lrow"><label>Password</label>' +
            '<button class="bt-login-link" data-bt-act="auth-forgot">Forgot password?</button></div>' +
          '<input type="password" data-bt-lf="password" value="' + btEsc(st.password) +
          '" autocomplete="current-password"></div>' +

        '<button class="bt-login-go" data-bt-act="auth-signin">Sign in ' +
          '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
          'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M5 12h13M13 6l6 6-6 6"/></svg></button>' +

        '<div class="bt-login-new">Don\u2019t have an account? ' +
          '<button data-bt-act="auth-create">Create account</button></div>' +
      '</div></div>' +

      '<div class="bt-login-foot">' +
        '<button data-bt-close="1">Bancatola &nbsp;/&nbsp; Back to CoreBanking Suite</button>' +
      '</div>' +
    '</div>';
}

function btSignIn(user) {
  BT.authed = true;
  BT.user = user;
  BT.login = null;
  btRender();
  btToast('Signed in as ' + user.email);
}

function btSignOut() {
  BT.authed = false;
  BT.user = null;
  BT.login = null;
  btReleaseLoans();
  const app = document.getElementById('bt-app');
  if (app) { app.classList.remove('bt-rail'); app.innerHTML = btViewLogin(); }
}

/* ── Local financial parameters ──────────────────────────────────────────── */

function btSeedParams() {
  return { batchDate:'2026-11-15', allowZero:'Yes' };
}
const btParams = () => btStore(BT_PARAM_KEY, btSeedParams);

function btViewParams() {
  const saved = btParams();
  const d = BT.params || (BT.params = JSON.parse(JSON.stringify(saved)));
  const dirty = k => String(d[k]) !== String(saved[k]);

  let h = '<div class="bt-h"><div><h1>Financial parameters</h1>' +
    '<p>The parameters every module reads, held once for the instance. Where an organisation ' +
    'needs its own value — its batch date, for one — that value lives on the organisation ' +
    'record and overrides what is set here.</p></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Batch Date</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">local_parameters</span></div>' +
    '<div class="bt-cb bt-param-row">' +
      '<div class="bt-f"><label>Batch date</label>' +
        '<input type="date" data-bt-pf="batchDate" value="' + btEsc(d.batchDate) + '">' +
        '<span class="hint">Accruals and end-of-day jobs run against this date, not the wall clock.</span></div>' +
      '<button class="bt-btn' + (dirty('batchDate') ? ' pri' : '') + '" data-bt-act="param-save-date"' +
        (dirty('batchDate') ? '' : ' disabled') + '>Save</button>' +
    '</div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Allow booking 0.00 transactions</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);font-family:var(--bt-mono)">local_parameters</span></div>' +
    '<div class="bt-cb bt-param-row">' +
      '<div class="bt-f"><label>Allow booking 0.00 transactions</label>' +
        '<select data-bt-pf="allowZero">' +
          ['Yes','No'].map(o => '<option value="' + o + '"' +
            (d.allowZero === o ? ' selected' : '') + '>' + o + '</option>').join('') +
        '</select>' +
        '<span class="hint">A zero-amount posting carries no value but does carry a reference, ' +
        'which is how some fee waivers and reversals are recorded.</span></div>' +
      '<button class="bt-btn' + (dirty('allowZero') ? ' pri' : '') + '" data-bt-act="param-save-zero"' +
        (dirty('allowZero') ? '' : ' disabled') + '>Save</button>' +
    '</div></div>';

  return h;
}

function btSaveParam(key, label) {
  const saved = btParams();
  saved[key] = BT.params[key];
  btSave(BT_PARAM_KEY, saved);
  btRender();
  btToast(label + ' saved');
}

/* ═══════════════════════════════════════════════════════════════════════════
   Account opening — the screen the design handoff describes: two sections,
   a product summary aside, Reset and Review application, and a review dialog
   that states plainly that nothing was submitted.
   ═══════════════════════════════════════════════════════════════════════════ */

const BT_ICON_USER = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M15 19a6 6 0 0 0-12 0"/><circle cx="9" cy="8" r="4"/><path d="M17 8h5M19.5 5.5v5"/></svg>';
const BT_ICON_FILE = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>' +
  '<path d="M9 13h6M9 17h4"/></svg>';

function btBlankOpening() {
  return { customerId:'', custRef:'', custName:'', custType:'Individual', branch:'',
           productId:'', currency:'', openingDate:btToday(), accountName:'', initial:'',
           overdraft:'', joint:false,
           holders:[], ownershipType:'sole', mandate:'any_one',
           holderAge:'', preferential:'',
           termMonths:'', termDays:'', calcMode:'', calcDay:'', schedule:null,
           linkedAccountId:'',
           renewal:'none', payout:'',
           payoutTarget:'', payoutAccountId:'', payoutIban:'', err:'' };
}

/* A holder is a customer of the bank with a role on this account, not a name
   typed into a box: that is what makes them KYC-checked, screened, reachable
   for statements, and countable towards their own exposure and guarantee cover. */
/* The holders section of the opening screen. The primary holder is the
   customer keyed above and is shown read-only; the rows below are the others.
   Role, share and mandate are asked separately because they are separate
   rights: who owns it, who may instruct, and who receives on death. */
/* A holder's age is a fact about the customer, so it is computed from their
   date of birth rather than keyed at opening: an age typed here is one more
   thing that can disagree with the record it came from. dd.mm.yyyy, the way
   Customer Data stores it. */
function btAge(dob) {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(dob || '').trim());
  if (!m) return null;
  const born = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  if (isNaN(born.getTime())) return null;
  const now = new Date();
  let a = now.getFullYear() - born.getFullYear();
  if (now.getMonth() < born.getMonth() ||
      (now.getMonth() === born.getMonth() && now.getDate() < born.getDate())) a -= 1;
  return a;
}

function btOpenHolders(d, custs) {
  const rows = d.holders || [];
  const pc = d.customerId ? custs.find(x => String(x.id) === String(d.customerId)) : null;
  const primaryName = pc ? (pc.name + ' ' + pc.surname) : String(d.custName || '').trim();

  const shareSum = rows.reduce((t, r) => t + (r.role === 'joint' ? Number(r.share || 0) : 0), 0);
  const tic = d.ownershipType === 'tenants_in_common';

  let h = '<section class="bt-sect"><h2>' + BT_ICON_USER + 'Holders' +
    btHelpBtn('joint-account') + '</h2>' +
    '<div class="bt-open-grid2">' +
      '<div class="bt-f"><label>Ownership type</label>' +
        '<select data-bt-of2="ownershipType">' +
        AP_ENUM.ownershipType.filter(o => o[0] !== 'sole').map(o =>
          '<option value="' + o[0] + '"' + (d.ownershipType === o[0] ? ' selected' : '') + '>' +
          btEsc(o[1]) + '</option>').join('') + '</select>' +
        '<span class="hint">' + (tic
          ? 'A deceased holder\u2019s share passes to their estate, so shares must be stated.'
          : 'The survivor takes the whole balance and the account continues.') + '</span></div>' +
      '<div class="bt-f"><label>Signing mandate</label>' +
        '<select data-bt-of2="mandate">' +
        AP_ENUM.mandate.map(o => '<option value="' + o[0] + '"' +
          (d.mandate === o[0] ? ' selected' : '') + '>' + btEsc(o[1]) + '</option>').join('') +
        '</select><span class="hint">Read by Payments before a debit is accepted. ' +
        'Owning jointly and signing jointly are different things.</span></div>' +
    '</div>';

  h += '<div class="bt-tscroll" style="margin-top:4px"><table class="bt-t"><thead><tr>' +
    '<th>Holder</th><th>Age</th><th>Role</th>' + (tic ? '<th>Share %</th>' : '') + '<th></th>' +
    '</tr></thead><tbody>' +
    '<tr><td><b>' + btEsc(primaryName || '\u2014 key the customer above first \u2014') + '</b></td>' +
    '<td class="bt-n">' + (function () { const y = pc ? btAge(pc.dob) : null;
      return y == null ? '—' : y; })() + '</td>' +
    '<td><span class="bt-seg credit">Primary holder</span></td>' +
    (tic ? '<td class="bt-n">' + (100 - shareSum).toFixed(2) + '</td>' : '') +
    '<td class="bt-a" style="color:var(--bt-subtle);font-size:11.5px">' +
    'the account is reported under this holder</td></tr>';

  rows.forEach((r, j) => {
    h += '<tr>' +
      '<td><select data-bt-oh="' + j + '" data-k="customerId">' +
        '<option value="">Select a customer\u2026</option>' +
        custs.filter(c => String(c.id) !== String(d.customerId)).map(c =>
          '<option value="' + c.id + '"' + (String(r.customerId) === String(c.id) ? ' selected' : '') +
          '>' + btEsc(c.name + ' ' + c.surname + ' \u00b7 ' + c.extId) + '</option>').join('') +
        '</select></td>' +
      '<td class="bt-n">' + (function () { const hc = custs.find(c => String(c.id) === String(r.customerId));
        const a = hc ? btAge(hc.dob) : null; return a == null ? '—' : a; })() + '</td>' +
      '<td><select data-bt-oh="' + j + '" data-k="role">' +
        AP_ENUM.holderRole.filter(o => o[0] !== 'primary').map(o =>
          '<option value="' + o[0] + '"' + (r.role === o[0] ? ' selected' : '') + '>' +
          btEsc(o[1]) + '</option>').join('') + '</select></td>' +
      (tic ? '<td><input ' + btNumAttrs('number') + ' data-bt-oh="' + j + '" data-k="share" value="' +
             btEsc(r.share) + '" style="height:30px;font-size:12.5px"' +
             (r.role === 'joint' ? '' : ' disabled') + '></td>' : '') +
      '<td class="bt-a"><button class="bt-btn sm danger" data-bt-ohdel="' + j + '">Remove</button></td>' +
      '</tr>';
  });

  h += '</tbody></table></div>' +
    '<div style="margin-top:10px"><button class="bt-btn sm" data-bt-act="holder-add">+ Add holder</button></div>' +
    '<p style="margin:10px 0 0;font-size:11.5px;color:var(--bt-subtle);line-height:1.6">' +
    'A holder is an existing customer, so they are already KYC-checked and screened. ' +
    '<b>Joint holders</b> own the account. An <b>authorised signatory</b> may instruct but owns ' +
    'nothing \u2014 a company\u2019s finance clerk, or a parent on a youth account. A <b>beneficiary</b> ' +
    'owns nothing and may not instruct, but receives on death.' +
    (tic ? ' Shares must total 100; the primary holder takes the remainder.' : '') +
    '</p></section>';
  return h;
}

function btBlankHolder() {
  return { customerId:'', name:'', role:'joint', share:'' };
}

/* ── rate resolution ──────────────────────────────────────────────────────
   Three inputs, resolved in one place so the screen and the saved account can
   never disagree: the product rate from the currency row, the special offer rate
   if a period's offer window covers the opening date, and the entitlement the
   customer brings from their package. */

let _btFeesPending = false;
function btEnsureFees() {
  if (typeof window.sdFees === 'function') return true;
  if (!_btFeesPending && typeof window.loadSharedDefsModule === 'function') {
    _btFeesPending = true;
    window.loadSharedDefsModule().then(() => { _btFeesPending = false; btRender(); })
                                 .catch(() => { _btFeesPending = false; });
  }
  return false;
}

function btFeeLabel(id) {
  if (!id) return 'No fee';
  if (!btEnsureFees()) return 'Loading\u2026';
  const f = window.sdFees().find(x => String(x.id) === String(id));
  return f ? f.name : 'Fee ' + id + ' \u2014 not found';
}

/* The credit rate as a number, whichever way the product arrives at it.
   Fixed is the typed value. Variable is the reference rate in force on the
   date, plus the typed margin — the reference comes from the shared
   interest_rate_definitions, so repricing it reprices every product that
   points at it. Returns null when it cannot be resolved. */
/* Whether a definition is one the account follows or one it locks at
   opening. It is a property of the definition, not a choice on the product,
   and it is read from there rather than asked for again, so the two can
   never disagree. */
function btRateKind(refId) {
  const def = (typeof window.sdRates === 'function' ? window.sdRates() : [])
    .find(r => String(r.id) === String(refId));
  return def && def.rateType === 'variable' ? 'variable' : 'fixed';
}

/* The value of a rate definition on a date, or null. */
function btRateValue(refId, onDate) {
  if (!refId || typeof window.sdRates !== 'function') return null;
  const def = (window.sdRates() || []).find(r => String(r.id) === String(refId));
  const v = def && typeof window.sdRateOn === 'function' ? window.sdRateOn(def, onDate) : null;
  return v ? Number(v.rate) : null;
}

/* …and how it reads, naming the definition rather than showing a bare number
   that nobody can trace back to where it is maintained. */
function btRateLabel(refId, onDate) {
  if (!refId) return '\u2014';
  const def = (typeof window.sdRates === 'function' ? window.sdRates() : [])
    .find(r => String(r.id) === String(refId));
  if (!def) return '\u2014';
  const v = btRateValue(refId, onDate);
  return (v == null ? '\u2014' : btPct(v)) + ' \u00b7 ' + btEsc(def.name);
}

function btCreditRate(cur, onDate) {
  if (!cur || !cur.creditRefId || typeof window.sdRates !== 'function') return null;
  const def = (window.sdRates() || []).find(r => String(r.id) === String(cur.creditRefId));
  const v = def && typeof window.sdRateOn === 'function' ? window.sdRateOn(def, onDate) : null;
  if (!v) return null;
  return Number(v.rate) + Number(cur.creditMargin || 0);
}

/* How that rate reads on screen, so the reference is named rather than
   silently folded into one number. */
function btCreditRateLabel(cur, onDate) {
  if (!cur) return '\u2014';
  if (!cur.creditRefId) return '\u2014 no rate definition chosen';
  const def = (typeof window.sdRates === 'function' ? window.sdRates() : [])
    .find(r => String(r.id) === String(cur.creditRefId));
  if (!def) return '\u2014 rate definition missing';
  const total = btCreditRate(cur, onDate);
  return (total == null ? '\u2014' : btPct(total)) + ' \u00b7 ' + btEsc(def.name) +
    (Number(cur.creditMargin || 0) ? ' + ' + btPct(cur.creditMargin) : '') +
    (btRateKind(cur.creditRefId) === 'variable' ? '' : ' \u00b7 locked at opening');
}

function btBoardRate(cur, amount, months, days, onDate) {
  if (!cur) return null;
  if (!cur.hasChart) return btCreditRate(cur);
  const amt = Number(amount || 0);
  const t   = btTermDays(onDate, months, days);
  const inBand = b => {
    const from = Number(b.from || 0);
    const to   = b.to === '' || b.to == null ? Infinity : Number(b.to);
    if (amt < from || amt >= to) return false;
    const hasTerm = (b.fromTermM !== '' && b.fromTermM != null) ||
                    (b.fromTermD !== '' && b.fromTermD != null);
    if (!hasTerm) return true;
    /* A tenor range reads like the amount range beside it: the lower end is
       included and the upper end is not, so 3-12 months and 12-36 months meet
       exactly once at twelve. */
    const lo = btTermDays(onDate, b.fromTermM, b.fromTermD);
    const noCeil = (b.toTermM === '' || b.toTermM == null) &&
                   (b.toTermD === '' || b.toTermD == null);
    const hi = noCeil ? Infinity : btTermDays(onDate, b.toTermM, b.toTermD);
    return t >= lo && t < hi;
  };
  const band = (cur.tiers || []).find(inBand);
  return band && band.rate !== '' ? Number(band.rate) : null;
}

/* The offer window is matched once, on the opening date. */
function btIntroFor(prod, currency, onDate) {
  if (!prod || !onDate) return null;
  return (prod.introRates || []).find(r => {
    if (r.currency && r.currency !== currency) return false;
    if (r.validFrom && onDate < r.validFrom) return false;
    if (r.validTo   && onDate > r.validTo)   return false;
    return r.rate !== '' && r.rate != null;
  }) || null;
}

/* When the account drops back to the product rate. Empty means never. */
function btIntroEnds(intro, openingDate) {
  if (!intro) return '';
  if (intro.durationType === 'account_lifetime') return '';
  if (intro.durationType === 'months_from_opening') {
    const n = Number(intro.durationMonths || 0);
    if (!n || !openingDate) return '';
    const dt = new Date(openingDate + 'T00:00:00Z');
    dt.setUTCMonth(dt.getUTCMonth() + n);
    return dt.toISOString().slice(0, 10);
  }
  return intro.validTo || '';
}

/* total_interest = product rate + special offer + entitlement. All three are
   added: an offer lifts the product rate for a period, it does not stand in
   place of it, so an account inside an offer still moves when the product
   rate moves. */
function btTotalInterest(board, intro, pref) {
  const base = board == null ? null : Number(board);
  if (base == null || isNaN(base)) return null;
  const offer = intro && intro.rate !== '' && intro.rate != null ? Number(intro.rate) : 0;
  const up    = Number(pref);
  return base + (isNaN(offer) ? 0 : offer) + (isNaN(up) ? 0 : up);
}

/* A term is a number of months and a number of days, applied in that order.
   Months first, so that a twelve-month deposit matures on the same calendar
   date next year whatever the month lengths in between — which is what the
   contract says, and what 365 days only accidentally agrees with. */
function btAddTerm(openingDate, months, days) {
  if (!openingDate) return '';
  const m = Number(months || 0), extra = Number(days || 0);
  if (!m && !extra) return '';
  const d = new Date(openingDate + 'T00:00:00Z');
  if (m) {
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + m);
    /* 31 January plus one month is 28 February, not 3 March */
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, last));
  }
  if (extra) d.setUTCDate(d.getUTCDate() + extra);
  return d.toISOString().slice(0, 10);
}

function btMaturity(openingDate, months, days) {
  return btAddTerm(openingDate, months, days);
}

/* How many days that term actually runs from a given date. Two terms are only
   comparable once they are both counted from the same day, because a month is
   not a fixed length — so band matching and the accrual engine both ask here
   rather than converting with a 30-day rule of thumb. */
function btTermDays(openingDate, months, days) {
  const from = openingDate || btToday();
  const end  = btAddTerm(from, months, days);
  if (!end) return 0;
  return Math.round((new Date(end + 'T00:00:00Z') - new Date(from + 'T00:00:00Z')) / 86400000);
}

/* === Deposit schedule ======================================================
   A placement earns from its start date to its maturity date, but it is
   CALCULATED on dates in between, and the two come from different places: the
   term from the contract, the calculation dates from the product's frequency
   and the day the customer picks. Where that day is not the opening day the
   schedule has a stub at each end, and irregular_period_adjustment says what
   becomes of them. The maturity date never moves - the term is what was
   agreed.
   ========================================================================= */

/* The calculation date in a given month, under the product's short-month
   rule. A deposit calculated on the 31st has no 31st in February:
   fixed_day_of_month takes the last day that month has, end_of_month always
   takes the last day, and anniversary keeps the opening day, which makes it
   behave as fixed_day_of_month does. */
function btCalcDate(year, month, day, shortMonth) {
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const d = shortMonth === 'end_of_month' ? last : Math.min(Number(day), last);
  return new Date(Date.UTC(year, month, d)).toISOString().slice(0, 10);
}

/* The day a calculation falls on, given the mode and the short-month rule.
   Short-month handling answers only what to do in a month too short to hold
   the chosen day: it never overrules a day the customer could have had. */
function btCalcDayFor(start, opts) {
  const open = new Date(start + 'T00:00:00Z');
  const day  = opts.mode === 'exact_day' ? Number(opts.day || open.getUTCDate())
                                         : open.getUTCDate();
  const lastOfOpen = new Date(Date.UTC(open.getUTCFullYear(), open.getUTCMonth() + 1, 0)).getUTCDate();
  const sm = opts.mode === 'end_of_month' ? 'end_of_month'
           : (opts.shortMonth === 'end_of_month' && day >= lastOfOpen) ? 'end_of_month'
           : 'fixed_day_of_month';
  return { day: day, sm: sm };
}

/* The first calculation date after the placement opens. */
function btFirstCalcDate(start, opts) {
  const step = btMonthsPerPeriod(opts.freq);
  if (!start || !step) return '';
  if (!opts.irregular || opts.mode === 'opening_day' || !opts.mode)
    return btAddTerm(start, step, 0);
  const k = btCalcDayFor(start, opts);
  const open = new Date(start + 'T00:00:00Z');
  let y = open.getUTCFullYear(), m = open.getUTCMonth();
  for (let guard = 0; guard < 24; guard++) {
    const c = btCalcDate(y, m, k.day, k.sm);
    if (c > start) return c;
    m += 1; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  }
  return '';
}

/* The date the term is measured from. Two choices, and only two:

     initial_maturity_date    maturity = opening date + term
     adjusted_maturity_date   maturity = first calculation date + term

   The second exists because a stub at the front otherwise eats into the term
   the customer was sold: a twelve-month deposit opened on the 10th and
   calculated on the 15th earns eleven months and three weeks of whole periods
   plus two offcuts. Anchoring the term to the first calculation date gives
   twelve whole periods and one stub, and the placement simply matures five
   days later. Where there is no stub the two are the same date. */
function btTermAnchor(start, opts) {
  if ((opts.adjust || 'initial_maturity_date') !== 'adjusted_maturity_date') return start;
  const step  = btMonthsPerPeriod(opts.freq);
  const first = btFirstCalcDate(start, opts);
  if (!first || !step) return start;
  /* No stub, nothing to shift: the first calculation already sits a whole
     period after the opening. */
  return first === btAddTerm(start, step, 0) ? start : first;
}

function btMaturityFor(start, months, days, opts) {
  return btAddTerm(btTermAnchor(start, opts || {}), months, days);
}

/* How many months a schedule period spans. Zero means the whole placement is
   one period: interest settled only at maturity. Daily accrual is a different
   thing entirely and does not belong here \u2014 a row in this table is a
   settlement, not an accrual. */
function btMonthsPerPeriod(freq) {
  return freq === 'monthly' ? 1 : freq === 'quarterly' ? 3
       : freq === 'semi_annually' ? 6 : freq === 'annually' ? 12 : 0;
}

function btDaysBetween(a, b) {
  return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000);
}

/* The period boundaries, before any interest is worked out: a list of
   {from, to} covering start to maturity with no gap and no overlap. That is
   the property the whole table rests on, because a day inside two periods is
   paid twice and a day inside none is not paid at all. */
function btSchedulePeriods(start, maturity, opts) {
  const step = btMonthsPerPeriod(opts.freq);
  if (!start || !maturity || !step) return [{ from:start, to:maturity }];

  const dates = [];
  if (!opts.irregular) {
    /* Irregular periods are not permitted, so every calculation date is a
       whole period after the opening and the chosen day is not used. */
    for (let i = 1; i < 600; i++) {
      const c = btAddTerm(start, i * step, 0);
      if (!c || c >= maturity) break;
      dates.push(c);
    }
  } else {
    const first = btFirstCalcDate(start, opts);
    if (first) {
      const fd = new Date(first + 'T00:00:00Z');
      const k  = btCalcDayFor(start, opts);
      let y = fd.getUTCFullYear(), m = fd.getUTCMonth();
      for (let guard = 0; guard < 600; guard++) {
        const c = btCalcDate(y, m, k.day, k.sm);
        if (c >= maturity) break;
        if (c > start) dates.push(c);
        m += step; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
      }
    }
  }

  const bounds = [start].concat(dates, [maturity]);
  const out = [];
  for (let i = 0; i < bounds.length - 1; i++)
    if (bounds[i] < bounds[i + 1]) out.push({ from: bounds[i], to: bounds[i + 1] });
  return out;
}

/* One row per calculation period, with the interest each one earns. Interest
   settled into the deposit grows the base it is next worked out on; interest
   paid away does not, which is the whole difference between the two. */
function btDepositSchedule(cfg) {
  const periods = btSchedulePeriods(cfg.start, cfg.maturity, cfg);
  const basis   = (cfg.dayCount === 'act_360' || cfg.dayCount === 'thirty_360') ? 360 : 365;
  const rate    = Number(cfg.rate || 0) / 100;
  const whtPct  = cfg.wht ? Number(cfg.whtRate || 0) / 100 : 0;
  const compound = cfg.payoutTarget === 'capitalise';

  /* Raw, rounded, residual \u2014 the same three the rest of the model uses. A
     period's interest is worked out at full precision, quoted to the
     currency's minor unit, and the fraction of a cent left over is carried
     into the next period rather than dropped. Thirteen roundings of a cent
     each is a tenth of a euro the customer was promised and never gets, and
     it is the sort of difference that shows up in a reconciliation months
     later with nothing to explain it. */
  const r2 = x => Math.round(x * 100) / 100;

  /* The residual is carried at full precision and released only once it is
     worth a whole minor unit. Folding a fraction of a cent into every period
     would restate figures the customer was quoted for the sake of a rounding
     that is not yet owed; holding it until it reaches 0.01 moves one cent,
     once, in the period where it became real. */
  const release = function (carry) {
    if (carry >=  0.01) return  0.01;
    if (carry <= -0.01) return -0.01;
    return 0;
  };

  let balance = Number(cfg.principal || 0);
  let grossCarry = 0, taxCarry = 0;
  const lastIdx = periods.length - 1;

  return periods.map(function (p, i) {
    const days = btDaysBetween(p.from, p.to);
    const last = i === lastIdx;

    const grossRaw = balance * rate * days / basis;
    let gross = r2(grossRaw);
    grossCarry += grossRaw - gross;
    /* The final period settles whatever is still outstanding, so the rows
       sum to the interest actually earned rather than to the roundings. */
    let grossAdj = last ? r2(grossCarry) : release(grossCarry);
    if (grossAdj) { gross = r2(gross + grossAdj); grossCarry -= grossAdj; }

    const taxRaw = gross * whtPct;
    let tax = r2(taxRaw);
    taxCarry += taxRaw - tax;
    let taxAdj = last ? r2(taxCarry) : release(taxCarry);
    if (taxAdj) { tax = r2(tax + taxAdj); taxCarry -= taxAdj; }

    /* Net is the difference of two figures already rounded, so it is exact
       and needs no residual of its own. */
    const net = r2(gross - tax);

    const row = {
      n: i + 1,
      /* The date the period's interest falls due \u2014 the same column the loan
         repayment plan calls due_date. For an interest calculation it is the
         close of the period; for the final row it is the maturity date. */
      due: p.to,
      from: p.from, to: p.to, days: days,
      openingBalance: balance,
      rate: Number(cfg.rate || 0),
      grossRaw: grossRaw, gross: gross,
      grossApplied: grossAdj, grossResidual: grossCarry,
      taxRaw: taxRaw, tax: tax,
      taxApplied: taxAdj, taxResidual: taxCarry,
      net: net,
      capitalised: compound ? net : 0,
      paidOut: compound ? 0 : net,
      closingBalance: compound ? r2(balance + net) : balance,
      event: i === periods.length - 1 ? 'maturity' : 'interest_calculation',
      status: 'scheduled'
    };
    if (compound) balance = row.closingBalance;
    return row;
  });
}

/* "12 months", "18 months 15 days", "45 days" */
function btTermLabel(months, days) {
  const m = Number(months || 0), dd = Number(days || 0);
  const out = [];
  if (m)  out.push(m + (m === 1 ? ' month' : ' months'));
  if (dd) out.push(dd + (dd === 1 ? ' day' : ' days'));
  return out.join(' ');
}

/* What the account will accrue at, given the product, currency and amount. */
function btOpeningRate(prod, cur, amount, months, days, onDate) {
  if (!prod || !cur || !prod.interestBearing) return 'Not interest bearing';
  if (!cur.hasChart) return btCreditRateLabel(cur);
  const amt = Number(amount || 0);
  const t   = btTermDays(onDate, months, days);
  const band = (cur.tiers || []).find(x => {
    if (amt < Number(x.from || 0)) return false;
    if (!(x.to === '' || x.to == null || amt < Number(x.to))) return false;
    const hasTerm = (x.fromTermM !== '' && x.fromTermM != null) ||
                    (x.fromTermD !== '' && x.fromTermD != null);
    if (!hasTerm) return true;
    const noCeil = (x.toTermM === '' || x.toTermM == null) &&
                   (x.toTermD === '' || x.toTermD == null);
    return t >= btTermDays(onDate, x.fromTermM, x.fromTermD) &&
           (noCeil || t < btTermDays(onDate, x.toTermM, x.toTermD));
  });
  if (!band) return 'Rate chart · ' + (cur.tiers || []).length + ' bands';
  return btPct(band.rate) + ' · band ' + band.order;
}

/* The schedule as the screen would show it right now, or null when too little
   has been keyed to work one out. */
function btSchedulePreview(d, prod, cur, rate) {
  const cfg = btScheduleCfg(d, prod, cur, rate);
  if (!cfg || !cfg.maturity) return null;
  try { return btDepositSchedule(cfg); } catch (e) { return null; }
}

/* === Account / deposit details ============================================
   The counterpart of the loan detail screen: one account, its summary band,
   and tabs over the things that happen to it. The loan screen's shape is
   followed deliberately, because a bank officer who has learned one should
   not have to learn the other.
   ========================================================================= */

/* The account's movements. There is no transaction store in this mockup, so
   they are DERIVED from what the account actually holds — its opening credit
   and the interest events on its own accepted schedule — rather than invented.
   A made-up ledger that does not add up to the booked balance teaches the
   reader the wrong thing about the system. */
function btAccTxns(a) {
  const prod = btProduct(a.productId);
  const out = [];
  let n = 1;
  const push = (date, type, desc, amount, status) => out.push({
    id: 'T' + String(a.id).padStart(3, '0') + '-' + String(n++).padStart(3, '0'),
    date: date, type: type, description: desc, amount: amount, status: status
  });

  const principal = (a.depositSchedule && a.depositSchedule.length)
    ? Number(a.depositSchedule[0].openingBalance)
    : Number(a.bookedBalance || 0);
  if (principal)
    push(a.openedDate, 'opening_deposit', 'Opening deposit', principal, 'posted');

  (a.depositSchedule || []).forEach(r => {
    const capitalised = Number(r.capitalised || 0) > 0;
    push(r.due, capitalised ? 'interest_capitalised' : 'interest_paid',
         'Interest ' + (capitalised ? 'capitalised' : 'paid out') +
         '  ·  period ' + r.n + '  ·  ' + r.days + ' days',
         Number(r.net || 0), r.due <= btToday() ? 'posted' : 'scheduled');
    if (Number(r.tax || 0))
      push(r.due, 'withholding_tax', 'Withholding tax on period ' + r.n,
           -Number(r.tax), r.due <= btToday() ? 'posted' : 'scheduled');
  });

  return out.sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : 0);
}

/* What breaking the placement today would pay. The product's penalty rate is
   applied to the interest already earned, which is the usual shape of a break
   cost; where the product names no penalty the interest simply stops. */
function btBreakQuote(a, onDate) {
  const prod = btProduct(a.productId);
  if (!prod || prod.accountType !== 'term_deposit') return null;
  const start = a.openedDate, end = onDate || btToday();
  if (end < start) return null;
  const principal = (a.depositSchedule && a.depositSchedule.length)
    ? Number(a.depositSchedule[0].openingBalance)
    : Number(a.bookedBalance || 0);
  const days  = btDaysBetween(start, end);
  const full  = btDaysBetween(start, a.maturityDate || end);
  const rate  = Number(a.totalInterest || 0);
  const basis = 365;

  /* A broken placement does not keep the rate it was sold: the product's
     penalty definition prices the break, and without one the deposit simply
     earns what it earned. */
  const pen   = prod.dep && prod.dep.penaltyId
    ? btRateValue(prod.dep.penaltyId, end) : null;
  const gross = principal * (rate / 100) * days / basis;
  const charge = pen == null ? 0 : gross * (Number(pen) / 100);
  const taxable = Math.max(gross - charge, 0);
  const tax = prod.whtApplicable ? taxable * (Number(prod.whtRate || 12) / 100) : 0;
  const r2 = x => Math.round(x * 100) / 100;
  return {
    settlement: end, principal: principal, days: days, fullDays: full,
    rate: rate, gross: r2(gross),
    penaltyRate: pen, penalty: r2(charge),
    tax: r2(tax), net: r2(taxable - tax),
    payout: r2(principal + taxable - tax),
    allowed: !!(prod.dep && prod.dep.earlyWithdrawal)
  };
}

/* btHuman would render principal_interest as "Principal interest", which reads
   as one thing rather than two. */
function btRenewalLabel(v) {
  return v === 'principal_interest' ? 'Principal + interest'
       : v === 'principal_only' ? 'Principal'
       : v === 'none' ? 'No' : (v ? btHuman(v) : '');
}

/* The detail screen opened from the menu rather than from a row: no account
   is chosen yet, so it offers the choice instead of an apology. The filter bar
   follows the Customers screen's, because a register is a register. */
function btAccPicker() {
  const f = BT.accPick = Object.assign({ q:'', product:'', type:'', ccy:'', status:'' }, BT.accPick);
  const all = btAccounts();

  const typeOf = x => { const pr = btProduct(x.productId); return pr ? pr.accountType : ''; };
  const q = String(f.q || '').trim().toLowerCase();
  const rows = all.filter(x => {
    if (f.status ? x.status !== f.status : x.status === 'closed') return false;
    if (f.product && String(x.productId) !== String(f.product)) return false;
    if (f.type    && typeOf(x) !== f.type) return false;
    if (f.ccy     && x.currency !== f.ccy) return false;
    if (!q) return true;
    const pr = btProduct(x.productId);
    return [x.accountNumber, x.iban, x.customerName, pr ? pr.name : '', pr ? pr.code : '']
      .some(v => String(v || '').toLowerCase().includes(q));
  });

  const sel = (label, key, val, opts) =>
    '<div class="bt-f"><label>' + btEsc(label) + '</label><select data-bt-apf="' + key + '">' +
    '<option value="">All</option>' +
    opts.map(o => '<option value="' + btEsc(o[0]) + '"' + (String(val) === String(o[0]) ? ' selected' : '') +
      '>' + btEsc(o[1]) + '</option>').join('') + '</select></div>';

  const prods = btProducts().filter(pr => all.some(x => String(x.productId) === String(pr.id)))
    .map(pr => [pr.id, pr.code + ' — ' + pr.name]);
  const ccys  = Array.from(new Set(all.map(x => x.currency))).sort().map(c => [c, c]);

  let h = '<div class="bt-card" style="margin-bottom:14px"><div class="bt-cb">' +
    '<div class="bt-sched-t">Pick an account</div>' +
    '<div class="bt-sched-s">This screen shows one account at a time — its details, its schedule, ' +
      'its movements and what breaking it would pay.</div></div></div>' +

    '<div class="bt-card"><div class="bt-ch"><h2>Filters</h2></div><div class="bt-cb"><div class="bt-g">' +
      '<div class="bt-f"><label>Search</label><input type="text" data-bt-apf="q" value="' + btEsc(f.q) +
        '" placeholder="Account number, IBAN, customer, product…"></div>' +
      sel('Product', 'product', f.product, prods) +
      sel('Account type', 'type', f.type, AP_ENUM.accountType) +
      sel('Currency', 'ccy', f.ccy, ccys) +
      sel('Status', 'status', f.status, [['active','Active'],['pending','Pending'],['closed','Closed']]) +
    '</div></div></div>';

  h += '<div class="bt-card"><div class="bt-ch"><h2>Accounts</h2>' +
    '<div class="bt-sp"><span style="font-size:11.5px;color:var(--bt-subtle)">' + rows.length +
    ' of ' + all.length + '</span></div></div>';

  if (!all.length)
    return h + '<div class="bt-empty"><b>The register is empty</b>' +
      '<p>Open the first account from the register.</p>' +
      '<button class="bt-btn pri" data-bt-act="acc-back">Go to accounts</button></div></div>';

  if (!rows.length)
    return h + '<div class="bt-empty"><b>No account matches</b>' +
      '<p>Clear or widen the filters above. Closed accounts are hidden unless you ask for them.</p>' +
      '<button class="bt-btn" data-bt-act="accpick-clear">Clear filters</button></div></div>';

  return h + '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
      '<th>Account</th><th>IBAN</th><th>Customer</th><th>Product</th><th>Ccy</th>' +
      '<th class="bt-a">Booked</th><th>Opened</th><th>Status</th><th></th>' +
    '</tr></thead><tbody>' +
    rows.map(x => {
      const pr = btProduct(x.productId);
      return '<tr><td class="bt-m">' + btEsc(x.accountNumber) + '</td>' +
        '<td class="bt-m" style="color:var(--bt-subtle)">' + btEsc(x.iban || '—') + '</td>' +
        '<td style="font-weight:500">' + btEsc(x.customerName) + '</td>' +
        '<td>' + btEsc(pr ? pr.name : '—') + '</td>' +
        '<td class="bt-m">' + btEsc(x.currency) + '</td>' +
        '<td class="bt-a">' + btAmt(x.bookedBalance, x.currency) + '</td>' +
        '<td class="bt-m" style="color:var(--bt-subtle)">' + btDate(x.openedDate) + '</td>' +
        '<td><span class="bt-tag ' + btEsc(x.status) + '">' + btEsc(btHuman(x.status)) + '</span></td>' +
        '<td class="bt-a"><button class="bt-btn sm" data-bt-accrow="' + x.id + '">Open</button></td>' +
        '</tr>';
    }).join('') +
    '</tbody></table></div></div>';
}

function btViewAccDetail() {
  const a = btAccounts().find(x => String(x.id) === String(BT.accId));
  if (!a) return btAccPicker();

  const prod   = btProduct(a.productId);
  const isTerm = prod && prod.accountType === 'term_deposit';
  const isSav  = prod && prod.accountType === 'savings';
  const tab    = BT.accTab || 'details';
  const ccy    = a.currency;

  const cell = (lbl, val) => '<div class="bt-sum-c"><div class="bt-sum-l">' + btEsc(lbl) +
    '</div><div class="bt-sum-v">' + (val == null || val === '' ? '—' : val) + '</div></div>';

  const summary =
    '<div class="bt-summary"><div class="bt-summary-t">Account summary</div>' +
    '<div class="bt-summary-g">' +
      cell('Account number', '<span class="bt-m">' + btEsc(a.accountNumber) + '</span>') +
      cell('IBAN', '<span class="bt-m">' + btEsc(a.iban) + '</span>') +
      cell('Customer', btEsc(a.customerName)) +
      cell('Product', btEsc(prod ? prod.name : '')) +
      cell('Currency', btEsc(ccy)) +
      cell('Booked balance', btAmt(a.bookedBalance, ccy)) +
      cell('Available', btAmt(btAvailable(a), ccy)) +
      cell('Opened', btDate(a.openedDate)) +
      (isTerm ? cell('Maturity', btDate(a.maturityDate)) : '') +
      (isTerm ? cell('Term', btTermLabel(a.termMonths, a.termDays) +
                     (a.termLength ? '  ·  ' + a.termLength + 'd' : '')) : '') +
      (prod && prod.interestBearing
        ? cell('Total interest rate', a.totalInterest === '' || a.totalInterest == null
                 ? '' : btPct(a.totalInterest)) : '') +
      (isTerm ? cell('At maturity', btRenewalLabel(a.renewal)) : '') +
      (isSav ? cell('Linked account', (function () {
          const l = btAccounts().find(x => String(x.id) === String(a.linkedAccountId));
          return l ? '<span class="bt-m">' + btEsc(l.accountNumber) + '</span>' : '';
        })()) : '') +
    '</div></div>';

  const mkTab = (k, label) => '<button class="bt-dtab' + (tab === k ? ' active' : '') +
    '" data-bt-acctab="' + k + '">' + btEsc(label) + '</button>';

  const tabs = '<div class="bt-dtabs">' +
    mkTab('details', 'Details') +
    (isTerm && (a.depositSchedule || []).length ? mkTab('schedule', 'Deposit schedule') : '') +
    mkTab('txns', 'Transactions') +
    (isTerm ? mkTab('early', 'Early withdrawal') : '') +
    '</div>';

  return '<div class="bt-card" style="margin-bottom:14px"><div class="bt-cb bt-dtop">' +
      '<div style="display:flex;align-items:center;gap:12px">' +
        '<button class="bt-btn sm" data-bt-act="acc-back">← Accounts</button>' +
        '<div><div style="font-size:15px;font-weight:650">Account details</div>' +
        '<div class="bt-m" style="font-size:12px;color:var(--bt-subtle)">' +
          btEsc(a.accountNumber) + '</div></div></div>' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<span style="font-size:12px;color:var(--bt-subtle)">Status</span>' +
        '<span class="bt-tag ' + btEsc(a.status) + '">' + btEsc(btHuman(a.status)) + '</span>' +
      '</div>' +
    '</div></div>' +
    summary + tabs +
    '<div class="bt-dbody">' +
      (tab === 'schedule' ? btAccTabSchedule(a)
       : tab === 'txns'   ? btAccTabTxns(a)
       : tab === 'early'  ? btAccTabEarly(a)
       : btAccTabDetails(a, prod, isTerm, isSav)) +
    '</div>';
}

function btAccTabDetails(a, prod, isTerm, isSav) {
  const ro2 = (lbl, val, help) => '<div class="bt-f"><label>' + btEsc(lbl) + btHelpBtn(help) +
    '</label><input type="text" readonly value="' + btEsc(val == null || val === '' ? '—' : val) +
    '" style="background:var(--bt-chrome-2);color:var(--bt-subtle)"></div>';
  const sect = (title, body) => '<section class="bt-sect"><h2>' + BT_ICON_FILE + btEsc(title) +
    '</h2><div class="bt-open-grid2">' + body + '</div></section>';
  const ccy = a.currency;

  return '<div class="bt-open-grid"><div class="bt-open-form">' +
    sect('Customer', 
      ro2('Customer', a.customerName) +
      ro2('Customer type', a.customerType) +
      ro2('Holder age at opening', a.holderAge) +
      ro2('Ownership', a.ownershipType ? btHuman(a.ownershipType) : '') +
      ro2('Signing mandate', a.mandate ? btHuman(a.mandate) : '')) +
    sect('Account',
      ro2('Product', prod ? prod.code + ' — ' + prod.name : '') +
      ro2('Currency', ccy) +
      ro2('Opened', btDate(a.openedDate)) +
      ro2('Booked balance', btAmt(a.bookedBalance, ccy)) +
      ro2('Overdraft limit', Number(a.overdraftLimit) ? btAmt(a.overdraftLimit, ccy) : '') +
      (isSav ? ro2('Linked current account', (function () {
          const l = btAccounts().find(x => String(x.id) === String(a.linkedAccountId));
          return l ? l.accountNumber + ' · ' + l.currency : '';
        })(), 'linked-account') : '')) +
    (prod && prod.interestBearing ? sect('Interest',
      ro2('Product rate', a.productRate === '' || a.productRate == null ? '' : btPct(a.productRate),
          'rate-resolution') +
      ro2('Special offer rate', a.introRate === '' || a.introRate == null ? '' : btPct(a.introRate)) +
      ro2('Offer ends', a.introEndsOn ? btDate(a.introEndsOn) : '') +
      ro2('Preferential rate', a.preferentialRate ? btPct(a.preferentialRate) : btPct(0)) +
      ro2('Total interest', a.totalInterest === '' || a.totalInterest == null ? '' : btPct(a.totalInterest),
          'total-interest') +
      ro2('Interest paid', a.payoutFreq ? btHuman(a.payoutFreq) : '') +
      ro2('Payout to', a.payoutTarget ? btHuman(a.payoutTarget) : '')) : '') +
    (isTerm ? sect('Term & maturity',
      ro2('Term', btTermLabel(a.termMonths, a.termDays)) +
      ro2('Term length', a.termLength ? a.termLength + ' days' : '') +
      ro2('Maturity date', btDate(a.maturityDate)) +
      ro2('Renewal', btRenewalLabel(a.renewal), 'renewal') +
      ro2('Interest calculated on', a.calcDayMode ? btHuman(a.calcDayMode) : '', 'calc-day') +
      ro2('Day of the month', a.calcDay || '') +
      ro2('Short month handling', a.shortMonthHandling ? btHuman(a.shortMonthHandling) : '',
          'short-month') +
      ro2('Irregular adjustment', a.irregularAdjustment ? btHuman(a.irregularAdjustment) : '',
          'irregular') +
      ro2('Schedule accepted', a.scheduleAcceptedAt ? btDate(a.scheduleAcceptedAt) : '')) : '') +
    '</div></div>';
}

function btAccTabSchedule(a) {
  const rows = a.depositSchedule || [];
  if (!rows.length) return '<div class="bt-card"><div class="bt-cb">' +
    'This account carries no schedule.</div></div>';
  return '<div class="bt-card"><div class="bt-cb">' +
    '<div class="bt-sched-t">Deposit schedule</div>' +
    '<div class="bt-sched-s">Accepted ' + btDate(a.scheduleAcceptedAt) +
      ' · version 1 · ' + rows.length + (rows.length === 1 ? ' period' : ' periods') +
      ' · matures ' + btDate(a.maturityDate) + '</div></div>' +
    '<div class="bt-sched-b bt-sched" style="box-shadow:none;border:0;max-height:none">' +
      btSchedTable(rows, a.currency) + '</div></div>';
}

function btAccTabTxns(a) {
  const all = btAccTxns(a);
  const f = BT.accTxnFilter || {};
  const rows = all.filter(t =>
    (!f.type   || t.type === f.type) &&
    (!f.status || t.status === f.status) &&
    (!f.from   || t.date >= f.from) &&
    (!f.to     || t.date <= f.to));
  const types = Array.from(new Set(all.map(t => t.type)));
  const selOpt = (v, cursel) => '<option value="' + btEsc(v) + '"' +
    (String(cursel) === String(v) ? ' selected' : '') + '>' + btEsc(btHuman(v)) + '</option>';

  return '<div class="bt-card"><div class="bt-cb">' +
    '<div class="bt-sched-t">Transactions</div>' +
    '<div class="bt-sched-s">Movements on ' + btEsc(a.accountNumber) +
      ' — derived from the opening credit and this account’s own schedule</div>' +
    '<div class="bt-txnf">' +
      '<div class="bt-f"><label>Type</label><select data-bt-txnf="type">' +
        '<option value="">All</option>' + types.map(t => selOpt(t, f.type)).join('') +
      '</select></div>' +
      '<div class="bt-f"><label>Status</label><select data-bt-txnf="status">' +
        '<option value="">All</option>' + ['posted','scheduled'].map(t => selOpt(t, f.status)).join('') +
      '</select></div>' +
      '<div class="bt-f"><label>Date from</label>' +
        '<input type="date" data-bt-txnf="from" value="' + btEsc(f.from || '') + '"></div>' +
      '<div class="bt-f"><label>Date to</label>' +
        '<input type="date" data-bt-txnf="to" value="' + btEsc(f.to || '') + '"></div>' +
      '<div class="bt-f"><label>&nbsp;</label>' +
        '<button class="bt-btn sm" data-bt-act="txn-clear">Clear</button></div>' +
    '</div></div>' +
    '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
      '<th>Reference</th><th>Date</th><th>Type</th><th>Description</th>' +
      '<th class="bt-a">Amount</th><th>Status</th>' +
    '</tr></thead><tbody>' +
    (rows.length ? rows.map(t =>
      '<tr><td class="bt-m">' + btEsc(t.id) + '</td>' +
      '<td>' + btDate(t.date) + '</td>' +
      '<td>' + btEsc(btHuman(t.type)) + '</td>' +
      '<td>' + btEsc(t.description) + '</td>' +
      '<td class="bt-a' + (t.amount < 0 ? ' bt-neg' : '') + '">' + btAmt(t.amount.toFixed(2), a.currency) + '</td>' +
      '<td><span class="bt-seg' + (t.status === 'posted' ? ' credit' : '') + '">' +
        btEsc(btHuman(t.status)) + '</span></td></tr>').join('')
      : '<tr><td colspan="6" style="color:var(--bt-subtle)">No movement matches that filter.</td></tr>') +
    '</tbody></table></div></div>';
}

function btAccTabEarly(a) {
  const prod = btProduct(a.productId);
  const date = BT.accBreakDate || btToday();
  const q = btBreakQuote(a, date);
  const ccy = a.currency;

  const head = '<div class="bt-cb" style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px">' +
    '<div><div class="bt-sched-t">Early withdrawal</div>' +
    '<div class="bt-sched-s">Razročenje — what breaking this placement would pay, and what it costs</div></div>' +
    '<button class="bt-btn pri" data-bt-act="break-quote">Get quote</button></div>';

  if (!prod || !prod.dep || !prod.dep.earlyWithdrawal)
    return '<div class="bt-card">' + head +
      '<div class="bt-cb"><div class="bt-note-sg"><b>Not allowed on this product.</b> ' +
      'The placement runs to maturity; there is nothing to quote.</div></div></div>';

  if (!q) return '<div class="bt-card">' + head +
    '<div class="bt-cb">Pick a settlement date after the opening date.</div></div>';

  const line = (lbl, val, strong) => '<div class="bt-sum-c"><div class="bt-sum-l">' + btEsc(lbl) +
    '</div><div class="bt-sum-v"' + (strong ? ' style="font-weight:700"' : '') + '>' + val + '</div></div>';

  return '<div class="bt-card">' + head +
    '<div class="bt-cb"><div class="bt-open-grid2" style="max-width:420px">' +
      '<div class="bt-f"><label>Settlement date</label>' +
      '<input type="date" data-bt-breakdate value="' + btEsc(date) + '"></div></div></div>' +
    '<div class="bt-summary" style="margin:0 16px 16px"><div class="bt-summary-t">Break quote</div>' +
    '<div class="bt-summary-g">' +
      line('Principal', btAmt(q.principal, ccy)) +
      line('Days held', q.days + ' of ' + q.fullDays) +
      line('Contract rate', btPct(q.rate)) +
      line('Interest earned', btAmt(q.gross.toFixed(2), ccy)) +
      line('Break cost' + (q.penaltyRate == null ? '' : '  ·  ' + btPct(q.penaltyRate)),
           q.penaltyRate == null ? '— no penalty on this product'
                                 : '− ' + btAmt(q.penalty.toFixed(2), ccy)) +
      line('Withholding tax', q.tax ? '− ' + btAmt(q.tax.toFixed(2), ccy) : btAmt(0, ccy)) +
      line('Net interest', btAmt(q.net.toFixed(2), ccy)) +
      line('Total payout', btAmt(q.payout.toFixed(2), ccy), true) +
    '</div></div>' +
    '<div class="bt-cb"><p style="margin:0;font-size:11.5px;color:var(--bt-subtle);line-height:1.6">' +
      'A break ends the contract: the remaining schedule rows are cancelled and the placement closes ' +
      'on the settlement date. Only a full withdrawal is possible on this product — a deposit is a ' +
      'contract for a stated principal, and part of one is a different contract.</p></div></div>';
}

/* The schedule table. One renderer for the modal shown before the deposit
   exists and the tab shown ever after, so the figures the customer accepted
   and the figures they are later shown are laid out by the same code. */
function btSchedTable(rows, ccy) {
  const sum = k => rows.reduce((t, r) => t + r[k], 0);
  return '<table class="bt-t"><thead><tr>' +
        '<th>#</th><th>Due date</th><th>Period start</th><th>Period end</th><th>Days</th>' +
        '<th class="bt-a">Opening balance</th><th class="bt-a">Rate</th>' +
        '<th class="bt-a">Interest raw</th><th class="bt-a">Interest</th>' +
        '<th class="bt-a">Residual</th>' +
        '<th class="bt-a">Tax raw</th><th class="bt-a">Tax</th>' +
        '<th class="bt-a">Residual</th>' +
        '<th class="bt-a">Net</th>' +
        '<th class="bt-a">Closing balance</th><th>Event</th>' +
      '</tr></thead><tbody>' +
      rows.map(r =>
        '<tr' + (r.event === 'maturity' ? ' style="font-weight:600"' : '') + '>' +
        '<td class="bt-n">' + r.n + '</td>' +
        '<td><b>' + btDate(r.due) + '</b></td>' +
        '<td>' + btDate(r.from) + '</td><td>' + btDate(r.to) + '</td>' +
        '<td class="bt-n">' + r.days + '</td>' +
        '<td class="bt-a">' + btAmt(r.openingBalance.toFixed(2), ccy) + '</td>' +
        '<td class="bt-a">' + btPct(r.rate) + '</td>' +
        '<td class="bt-a bt-raw">' + r.grossRaw.toFixed(6) + '</td>' +
        '<td class="bt-a">' + btAmt(r.gross.toFixed(2), ccy) +
          (r.grossApplied ? '<span class="bt-adj">' +
            (r.grossApplied > 0 ? '+' : '\u2212') + '0.01</span>' : '') + '</td>' +
        '<td class="bt-a bt-raw">' + r.grossResidual.toFixed(6) + '</td>' +
        '<td class="bt-a bt-raw">' + r.taxRaw.toFixed(6) + '</td>' +
        '<td class="bt-a">' + btAmt(r.tax.toFixed(2), ccy) +
          (r.taxApplied ? '<span class="bt-adj">' +
            (r.taxApplied > 0 ? '+' : '\u2212') + '0.01</span>' : '') + '</td>' +
        '<td class="bt-a bt-raw">' + r.taxResidual.toFixed(6) + '</td>' +
        '<td class="bt-a">' + btAmt(r.net.toFixed(2), ccy) + '</td>' +
        '<td class="bt-a">' + btAmt(r.closingBalance.toFixed(2), ccy) + '</td>' +
        '<td><span class="bt-seg' + (r.event === 'maturity' ? ' credit' : '') + '">' +
          btHuman(r.event) + '</span></td></tr>').join('') +
      '</tbody><tfoot><tr>' +
        '<td colspan="4"><b>Total</b></td><td class="bt-n"><b>' + sum('days') + '</b></td>' +
        '<td></td><td></td>' +
        '<td class="bt-a bt-raw"><b>' + sum('grossRaw').toFixed(6) + '</b></td>' +
        '<td class="bt-a"><b>' + btAmt(sum('gross').toFixed(2), ccy) + '</b></td>' +
        '<td class="bt-a bt-raw"><b>' +
          (rows.length ? rows[rows.length - 1].grossResidual.toFixed(6) : '') + '</b></td>' +
        '<td class="bt-a bt-raw"><b>' + sum('taxRaw').toFixed(6) + '</b></td>' +
        '<td class="bt-a"><b>' + btAmt(sum('tax').toFixed(2), ccy) + '</b></td>' +
        '<td class="bt-a bt-raw"><b>' +
          (rows.length ? rows[rows.length - 1].taxResidual.toFixed(6) : '') + '</b></td>' +
        '<td class="bt-a"><b>' + btAmt(sum('net').toFixed(2), ccy) + '</b></td>' +
        '<td class="bt-a"><b>' + btAmt(
            (rows.length ? rows[rows.length - 1].closingBalance : 0).toFixed(2), ccy) + '</b></td>' +
        '<td></td>' +
      '</tr></tfoot></table>';
}

/* The schedule modal: the table the customer is shown before the deposit
   exists. Nothing is created until it is accepted, so what they agree to and
   what is written are the same figures. */
function btScheduleModal() {
  const d = BT.opening2; if (!d) return '';
  const prod = d.productId ? btProduct(d.productId) : null;
  const cur  = prod ? (prod.currencies || []).find(c => c.currency === d.currency) : null;
  const rate = btTotalInterest(
    btBoardRate(cur, d.initial, d.termMonths, d.termDays, d.openingDate),
    prod && prod.interestBearing ? btIntroFor(prod, d.currency, d.openingDate) : null,
    d.preferential);
  const rows = btSchedulePreview(d, prod, cur, rate) || [];
  const ccy = d.currency;

  /* No data-bt-act on the backdrop and no stopPropagation on the panel: every
     click in here has to reach the delegated handler on #bt-app, and stopping
     propagation to keep a backdrop click from closing the dialog killed the
     buttons with it. A step that blocks the opening should not be dismissable
     by a stray click outside it anyway. */
  return '<div class="bt-sched-ovl">' +
    '<div class="bt-sched">' +
      '<div class="bt-sched-h">' +
        '<div><div class="bt-sched-t">Deposit schedule</div>' +
        '<div class="bt-sched-s">' + btEsc(btTermLabel(d.termMonths, d.termDays)) +
          ' \u00b7 ' + btEsc(btAmt(d.initial, ccy)) + ' \u00b7 ' + btPct(rate) +
          ' \u00b7 matures ' + btDate(btMaturityOf(d, prod)) +
        '</div></div>' +
        '<button class="bt-help-x" data-bt-act="sched-cancel" aria-label="Close">\u00d7</button>' +
      '</div>' +
        '<div class="bt-sched-b">' + btSchedTable(rows, ccy) +
      '<div class="bt-sched-f">' +
        '<span class="bt-sched-n">Interest is worked out at full precision and quoted to the cent. ' +
          'The fraction left over is carried, and a whole cent is released into a period only once ' +
          'one is actually owed \u2014 shown as \u00b10.01 beside the figure. The deposit is created ' +
          'only when this schedule is accepted, so the figures agreed and the figures written are ' +
          'the same ones.</span>' +
        '<span><button class="bt-btn" data-bt-act="sched-cancel">Back</button> ' +
        '<button class="bt-btn pri" data-bt-act="sched-accept">Accept and open</button></span>' +
      '</div>' +
    '</div></div>';
}

/* Everything the schedule needs, gathered once. The screen, the modal and the
   save all read this, so none of them can quietly disagree about what was
   agreed. */
/* The maturity date of the placement being keyed, anchored as the product
   says. One helper, so the screen, the modal and the save cannot disagree
   about when the deposit matures. */
function btMaturityOf(d, prod) {
  if (!prod || !d || !d.openingDate) return '';
  return btMaturityFor(d.openingDate, d.termMonths, d.termDays, {
    freq: d.payout || prod.capFreq || 'at_maturity',
    shortMonth: (prod.dep && prod.dep.shortMonth) || 'fixed_day_of_month',
    irregular: !!(prod.dep && prod.dep.irregularAllowed),
    adjust: (prod.dep && prod.dep.irregAdj) || 'initial_maturity_date',
    mode: d.calcMode || 'opening_day',
    day: d.calcDay
  });
}

function btScheduleCfg(d, prod, cur, rate) {
  if (!prod || prod.accountType !== 'term_deposit') return null;
  if (!d.openingDate) return null;
  const opts = {
    freq: d.payout || prod.capFreq || 'at_maturity',
    shortMonth: (prod.dep && prod.dep.shortMonth) || 'fixed_day_of_month',
    irregular: !!(prod.dep && prod.dep.irregularAllowed),
    adjust: (prod.dep && prod.dep.irregAdj) || 'initial_maturity_date',
    mode: d.calcMode || 'opening_day',
    day: d.calcDay
  };
  const maturity = btMaturityFor(d.openingDate, d.termMonths, d.termDays, opts);
  if (!maturity) return null;
  return {
    start: d.openingDate, maturity: maturity,
    freq: d.payout || prod.capFreq || 'at_maturity',
    shortMonth: (prod.dep && prod.dep.shortMonth) || 'fixed_day_of_month',
    irregular: !!(prod.dep && prod.dep.irregularAllowed),
    adjust: (prod.dep && prod.dep.irregAdj) || 'initial_maturity_date',
    mode: d.calcMode || 'opening_day',
    day: d.calcDay,
    principal: d.initial,
    rate: rate,
    dayCount: prod.acc && prod.acc.dayCount,
    wht: !!prod.whtApplicable,
    whtRate: prod.whtRate || 12,
    payoutTarget: d.payoutTarget
  };
}

function btViewOpening() {
  const d = BT.opening2 || (BT.opening2 = btBlankOpening());
  const prods   = btProducts().filter(p => p.status === 'active');
  const prod    = d.productId ? btProduct(d.productId) : null;
  const type    = prod ? prod.accountType : '';
  const isTerm  = type === 'term_deposit';
  const isSav   = type === 'savings';
  const ccys    = prod ? (prod.currencies || []) : [];
  const cur     = ccys.find(c => c.currency === d.currency) || null;
  const odOk    = !!(prod && prod.acc && prod.acc.overdraftAllowed);
  const custs   = btCustomers();
  const picked  = d.customerId ? custs.find(c => String(c.id) === String(d.customerId)) : null;
  /* The branch is not asked: it comes from the operator's own posting unit,
     the way it does in a real core, so it cannot be keyed wrongly. */
  const branches = ((btOrgs()[0] || {}).branches || []).map(b => b.name);
  if (!d.branch && branches.length) d.branch = branches[0];
  const maturity = isTerm ? btMaturityOf(d, prod) : '';
  const board    = btBoardRate(cur, d.initial, d.termMonths, d.termDays, d.openingDate);
  const intro    = btIntroFor(prod, d.currency, d.openingDate);
  const introEnd = btIntroEnds(intro, d.openingDate);
  const total    = btTotalInterest(board, intro, d.preferential);
  const bearing  = !!(prod && prod.interestBearing);
  /* A multi-currency product opens ONE position now — the primary. The rest
     open later on the customer's instruction, so this screen asks which
     currency is the anchor, not which currencies the account will hold. */
  const multiCcy = !!(prod && prod.multiCurrency);
  /* an account the interest may be swept to: this customer's, open, and not a
     placement of its own — a term deposit cannot receive someone's interest */
  const payoutCands = (function () {
    if (!picked) return [];
    const full = picked.name + ' ' + picked.surname;
    return btAccounts().filter(a => {
      /* accounts opened here carry customerId; the seeded register predates it
         and carries only the name, so both are accepted. */
      const mine = a.customerId
        ? String(a.customerId) === String(picked.id)
        : String(a.customerName || '').trim() === full;
      if (!mine || a.status === 'closed') return false;
      const ap = btProduct(a.productId);
      return !ap || ap.accountType !== 'term_deposit';
    });
  })();

  /* The account a savings balance is settled against: money in, money out,
     and where the balance goes if the savings account is closed. The
     customer's own current accounts come first because that is what one
     almost always is; anything else they hold is offered below, since a
     savings account linked to someone else's account is a different product
     and a different conversation. */
  const linkCands = (function () {
    if (!picked) return [];
    const full = picked.name + ' ' + picked.surname;
    const mine = btAccounts().filter(a => {
      const own = a.customerId
        ? String(a.customerId) === String(picked.id)
        : String(a.customerName || '').trim() === full;
      return own && a.status !== 'closed';
    });
    const kind = a => {
      const ap = btProduct(a.productId);
      return ap ? ap.accountType : '';
    };
    const cur = mine.filter(a => kind(a) === 'current');
    const rest = mine.filter(a => kind(a) !== 'current' && kind(a) !== 'term_deposit');
    return cur.concat(rest).map(a => [a.id,
      a.accountNumber + ' \u00b7 ' + a.currency + ' \u00b7 ' +
      ((btProduct(a.productId) || {}).name || '') +
      (kind(a) === 'current' ? '' : '  \u2014 not a current account')]);
  })();

  const fld = (label, inner, hint, help) =>
    '<div class="bt-f"><label>' + btEsc(label) + btHelpBtn(help) + '</label>' + inner +
    (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>';
  const txt = (key, ph, type2, ro) => '<input ' + btNumAttrs(type2) + ' data-bt-of2="' + key +
    '" value="' + btEsc(d[key]) + '"' + (ph ? ' placeholder="' + btEsc(ph) + '"' : '') +
    (ro ? ' readonly style="background:var(--bt-chrome-2)"' : '') + '>';
  const sel = (key, opts, blank, dis) => '<select data-bt-of2="' + key + '"' + (dis ? ' disabled' : '') + '>' +
    (blank ? '<option value="">' + btEsc(blank) + '</option>' : '') +
    opts.map(o => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return '<option value="' + btEsc(v) + '"' + (String(d[key]) === String(v) ? ' selected' : '') +
             '>' + btEsc(l) + '</option>'; }).join('') + '</select>';
  const ro = (label, value, help) => fld(label,
    '<input type="text" value="' + btEsc(value || '—') + '" readonly ' +
    'style="background:var(--bt-chrome-2);color:var(--bt-subtle)">', '', help);

  let h = '<div class="bt-h"><div><h1>Account opening</h1></div></div>';

  if (d.err) h += '<div class="bt-card" style="margin-bottom:16px"><div class="bt-err" ' +
    'style="padding:13px 16px">' + btEsc(d.err) + '</div></div>';

  h += '<div class="bt-open-grid"><form class="bt-open-form" onsubmit="return false">' +

    /* ── product ─────────────────────────────── */
    '<section class="bt-sect"><h2>' + BT_ICON_FILE + 'Product</h2>' +
      '<div class="bt-open-grid2">' +
        fld('Product', sel('productId', prods.map(p => [p.id, p.code + ' — ' + p.name]),
            'Select a product')) +
      '</div></section>' +

    /* ── customer ───────────────────────────────────────────────────── */
    '<section class="bt-sect"><h2>' + BT_ICON_USER + 'Customer details</h2>' +
      '<div class="bt-open-grid2">' +
        /* The three below are read from the customer record, never keyed:
           a holder is a customer of the bank, which is what makes them
           KYC-checked and screened. Onboarding happens in Customer Data,
           not in the middle of opening an account. */
        fld('Customer', sel('customerId',
              custs.map(c => [c.id, c.name + ' ' + c.surname + ' · ' + c.extId]),
              'Select a customer'),
            picked ? 'On file since ' + btEsc(picked.createdAt) + ', risk class ' + btEsc(picked.riskClass)
                   : 'Pick a customer on file. A new one is onboarded in Customer Data first.') +
        ro('Customer reference', picked ? picked.extId : '') +
        ro('Customer name',      picked ? picked.name + ' ' + picked.surname : '') +
        ro('Customer type',      picked ? picked.custType : '') +
        (prod && (prod.minAge !== '' || prod.maxAge !== '')
          ? ro('Holder age',
               (function () { const a = picked ? btAge(picked.dob) : null;
                 return a == null ? '' : a + '  \u00b7  born ' + picked.dob; })(),
               'holder-age')
          : '') +
        /* The joint question belongs beside the holder it multiplies, not
           down among the account's own parameters. */
        (prod && prod.jointAllowed
          ? fld('Joint account',
              '<label style="display:flex;align-items:center;gap:8px;font-size:13px;height:36px">' +
              '<input type="checkbox" data-bt-of2joint="1"' + (d.joint ? ' checked' : '') +
              ' style="width:auto;height:auto"> More than one holder</label>', '', 'joint-account')
          : '') +
      '</div></section>' +

    /* ── holders ──────────────────────────────────── */
    (prod && prod.jointAllowed && d.joint ? btOpenHolders(d, custs) : '') +

    /* ── account ────────────────────────────────────────────────────── */
    '<section class="bt-sect"><h2>' + BT_ICON_FILE + 'Account details</h2>' +
      '<div class="bt-open-grid2">' +
        fld(multiCcy ? 'Primary currency' : 'Currency',
            sel('currency', ccys.map(c => c.currency),
            prod ? 'Select a currency' : 'Select a product first', !prod),
            multiCcy
              ? 'The anchor position, opened now. It is the fallback for fees, the default for an '
                + 'indicative total, and the last position to close.'
              : '') +
        (multiCcy
          ? '<div class="bt-f wide"><div class="bt-note-sg">'
            + '<b>Multi-currency account.</b> One IBAN'
            + (prod.ibanAssignment === 'per_currency' ? ' per currency position' : ' for every currency')
            + ', and one position per currency in <b>account_currencies</b>. '
            + (ccys.length > 1
                ? 'Only the primary is opened now; the others this product offers \u2014 '
                  + ccys.map(c => c.currency).join(' \u00b7 ')
                  + ' \u2014 open later on the customer\u2019s instruction. '
                : 'Only the primary is opened now. This product offers no second currency yet, so add '
                  + 'one to the product before an account can hold more than one position. ')
            + 'A credit arriving in a currency '
            + 'with no position is '
            + (prod.unknownCcyPolicy === 'reject' ? 'rejected and returned.'
               : prod.unknownCcyPolicy === 'convert_to_primary'
                 ? 'converted into the primary position at the dealt rate.'
                 : 'opened automatically, in the same transaction as the credit.')
            + '</div></div>'
          : '') +
        fld('Opening date', txt('openingDate', '', 'date'), '', 'opening-date') +
        fld('Account name (optional)', txt('accountName', 'Shown on statements')) +
        (isSav
          ? fld('Initial deposit' + (cur && Number(cur.minOpening) ? '' : ' (optional)'),
              txt('initial', '', 'number'),
              cur && Number(cur.minOpening)
                ? 'Minimum ' + btAmt(cur.minOpening, d.currency) + ' on this product.'
                : (prod ? 'No minimum on this product.' : ''), 'initial-deposit') +
            fld('Linked current account',
                sel('linkedAccountId', linkCands,
                    !picked ? 'Pick a customer first'
                            : (linkCands.length ? 'Select an account\u2026'
                                                : 'This customer holds no open account'),
                    !picked || !linkCands.length),
                linkCands.length
                  ? 'Funds the opening deposit and receives the balance when the account closes.'
                  : (picked ? 'A savings account settles against an account the customer already '
                            + 'holds, so open a current account for them first.' : ''),
                'linked-account')
          : '') +
      '</div></section>' +


    /* ── whichever type-specific block applies ──────────────────────── */
    (type === 'current' && odOk
      ? '<section class="bt-sect"><h2>' + BT_ICON_FILE + 'Overdraft</h2>' +
          '<div class="bt-open-grid2">' +
            fld('Overdraft limit requested', txt('overdraft', '0.00', 'number'),
                'Product ceiling ' + btAmt(cur && cur.maxOverdraft, d.currency) +
                '. Granting one consults the customer’s exposure envelope.', 'overdraft-request') +
            ro('Overdraft debit rate',
               cur ? btRateLabel(cur.debitRefId, d.openingDate) : '', 'overdraft-rates') +
            ro('Excess rate',
               cur ? btRateLabel(cur.excessRefId, d.openingDate) : '', 'overdraft-rates') +
          '</div></section>'
      : '') +

    (isSav
      ? '<section class="bt-sect"><h2>' + BT_ICON_FILE + 'Savings terms</h2>' +
          '<div class="bt-open-grid2">' +
            ro('Balance used for interest', prod.acc.interestBalanceBasis
                 ? btHuman(prod.acc.interestBalanceBasis) : '', 'balance-basis') +
            ro('Capitalisation', prod.capFreq ? btHuman(prod.capFreq) : '') +
            ro('Withholding tax', prod.whtApplicable ? 'Applies' : 'No') +
            ro('Withdrawal notice', prod.sav && prod.sav.noticeDays !== ''
                 ? (Number(prod.sav.noticeDays) ? prod.sav.noticeDays + ' days' : 'Instant access') : '',
                 'withdrawal-notice') +
            ro('Free withdrawals', prod.sav && prod.sav.freeWithdrawals !== ''
                 ? prod.sav.freeWithdrawals + ' per ' + btHuman(prod.sav.wdPeriod).toLowerCase() : '',
                 'free-withdrawals') +
            ro('Beyond the allowance', btFeeLabel(prod.sav && prod.sav.excessFeeId),
                 'excess-withdrawal-fee') +
            ro('Minimum withdrawal', cur && cur.minWithdrawal ? btAmt(cur.minWithdrawal, d.currency) : '') +
            ro('Repeated pay-in', prod.multiPayin ? 'Allowed' : 'Single funding event only') +
            ro('Repeated pay-out', prod.multiPayout ? 'Allowed' : 'One payout only') +
          '</div></section>'
      : '') +

    /* ── how this account's rate is arrived at ────────────────── */
    (isTerm
      ? '<section class="bt-sect"><h2>' + BT_ICON_FILE + 'Term &amp; maturity</h2>' +
          '<div class="bt-open-grid2">' +
            fld('Deposit amount', txt('initial', '', 'number'),
                cur && Number(cur.minOpening)
                  ? 'Minimum ' + btAmt(cur.minOpening, d.currency) + ' on this product.'
                  : '', 'initial-deposit') +
            fld('Term',
                '<div style="display:flex;gap:8px">' +
                  '<div style="flex:1;min-width:0;display:flex;align-items:center;gap:6px">' +
                    txt('termMonths', '0', 'number') +
                    '<span style="font-size:11.5px;color:var(--bt-subtle)">months</span></div>' +
                  '<div style="flex:1;min-width:0;display:flex;align-items:center;gap:6px">' +
                    (prod.dep.irregularAllowed
                      ? txt('termDays', '0', 'number')
                      : '<input type="text" value="0" disabled ' +
                        'style="background:var(--bt-chrome-2);color:var(--bt-subtle)">') +
                    '<span style="font-size:11.5px;color:var(--bt-subtle)">days</span></div>' +
                '</div>',
                (btTermLabel(prod.dep.minTermM, prod.dep.minTermD)
                  ? 'Between ' + btTermLabel(prod.dep.minTermM, prod.dep.minTermD) +
                    ' and ' + btTermLabel(prod.dep.maxTermM, prod.dep.maxTermD) + '. '
                  : '') +
                (prod.dep.irregularAllowed ? ''
                  : 'This product allows no irregular period, so the term is whole months.'),
                'term') +
            ro('Maturity date', maturity ? btDate(maturity) : '', 'term') +
            fld('Renewal', sel('renewal', prod.dep.renewalAllowed
                  ? [['none','No'],
                     ['principal_only','Principal'],
                     ['principal_interest','Principal + interest']]
                  : [['none','No']], '', !prod.dep.renewalAllowed),
                prod.dep.renewalAllowed ? '' : 'This product does not allow renewal.',
                'renewal') +
            (btMonthsPerPeriod(d.payout || prod.capFreq || 'at_maturity')
              ? fld('Interest calculated on',
                  sel('calcMode', prod.dep.irregularAllowed
                        ? AP_ENUM.calcDayMode
                        : [['opening_day', 'Anniversary of the opening day']],
                      '', !prod.dep.irregularAllowed),
                  prod.dep.irregularAllowed ? ''
                    : 'This product does not allow irregular periods, so every period runs '
                      + 'from anniversary to anniversary.',
                  'calc-day') +
                (d.calcMode === 'exact_day'
                  ? fld('Day of the month', txt('calcDay', 'e.g. 15', 'number'), '', 'calc-day')
                  : '')
              : '') +
            ro('Periods', (function () {
                 const rows = btSchedulePreview(d, prod, cur, board);
                 if (!rows || !rows.length) return '';
                 const f = rows[0], l = rows[rows.length - 1];
                 /* One period is the whole placement: saying "first 365d, last
                    365d" of the same row reads as a bug. */
                 return rows.length === 1
                   ? '1 period  \u00b7  ' + f.days + 'd  \u00b7  settled at maturity'
                   : rows.length + ' periods  \u00b7  first ' + f.days + 'd  \u00b7  last ' + l.days + 'd';
               })(), 'calc-day') +
            ro('Early withdrawal', prod.dep.earlyWithdrawal
                 ? 'Allowed' + (prod.dep.penaltyId ? ', break cost applies' : '') : 'Not allowed') +
          '</div></section>'
      : '') +

    (prod && bearing
      ? '<section class="bt-sect"><h2>' + BT_ICON_FILE + 'Interest</h2>' +
          '<div class="bt-open-grid2">' +
            ro('Product rate', board == null ? '' : btPct(board), 'rate-resolution') +
            (intro
              ? ro('Special offer rate', btPct(intro.rate) +
                   (introEnd ? ' until ' + btDate(introEnd)
                             : (intro.durationType === 'account_lifetime'
                                 ? ' for the life of the account' : '')), 'entitlement')
              : ro('Special offer rate', 'None \u2014 opened outside every offer window', 'intro-rates')) +
            (type === 'current' ? '' :
              fld('Preferential rate (%)', txt('preferential', '0.00', 'number'),
                  'The uplift the customer brings from their package or VIP tier. Added to the rate above.',
                  'preferential-rate')) +
            ro('Total interest', total == null ? '' : btPct(total), 'total-interest') +

            /* when */
            fld('Interest paid', sel('payout', isTerm
                  ? AP_ENUM.payoutFreq
                  : AP_ENUM.payoutFreq.filter(o => o[0] !== 'at_maturity')),
                'How often accrued interest is settled. The product capitalises ' +
                (prod.capFreq ? btHuman(prod.capFreq).toLowerCase() : 'not at all') +
                ' \u2014 change it here only for this account.', 'interest-payout-target') +

            /* where. On a term deposit this is not a free choice: renewing the
               interest IS capitalising it, and not renewing it means it leaves.
               Saying the same thing in two fields is how the two come to
               disagree, so the renewal choice decides this one. */
            fld('Payout to',
                sel('payoutTarget',
                    isTerm
                      ? (d.renewal === 'principal_interest'
                          ? [['capitalise','Capitalise to this account']]
                          : [['nominated_account','Pay to a nominated account']])
                      : AP_ENUM.payoutTarget,
                    '', isTerm),
                isTerm
                  ? (d.renewal === 'principal_interest'
                      ? 'Follows the renewal: the interest is renewed with the principal.'
                      : 'Follows the renewal: the interest leaves the deposit.')
                  : (d.payoutTarget === 'capitalise'
                      ? 'Added to the balance, and earning interest itself from then on.'
                      : 'Paid out to another account the customer holds.'),
                'interest-payout-target') +

            /* which account */
            (d.payoutTarget === 'nominated_account'
              ? fld('Nominated account',
                  sel('payoutAccountId',
                      payoutCands.map(a => [a.id, a.accountNumber + ' \u00b7 ' + a.currency +
                        ' \u00b7 ' + (btProduct(a.productId) || {}).name]),
                      payoutCands.length ? 'Select an account\u2026'
                                         : 'This customer holds no other open account',
                      !payoutCands.length) +
                  (payoutCands.length ? '' :
                    '<input type="text" data-bt-of2="payoutIban" value="' + btEsc(d.payoutIban) +
                    '" placeholder="or key an IBAN at another bank" style="margin-top:8px">'),
                  payoutCands.length
                    ? 'Only this customer\u2019s own open accounts are offered. A different currency ' +
                      'means the payout is converted at the rate of the day.'
                    : 'Key an IBAN, or capitalise instead.',
                  'interest-payout-target')
              : '') +
          '</div>' +
          '<p style="margin:10px 0 0;font-size:11.5px;color:var(--bt-subtle);line-height:1.6">' +
            'Resolved once, here, and written onto the account. The accrual engine reads that one figure ' +
            'afterwards rather than re-deriving it every day' +
            (intro && introEnd ? ', until ' + btDate(introEnd) + ' when the offer uplift falls away' : '') +
            (intro && !introEnd && intro.durationType === 'account_lifetime'
              ? '. This account keeps the offer uplift permanently \u2014 it never falls away' : '') +
            '.</p>' +
        '</section>'
      : '') +

    '<div class="bt-open-acts">' +
      '<button class="bt-btn" data-bt-act="open2-reset">Reset</button>' +
      '<button class="bt-btn pri right" data-bt-act="open2-open">Open account</button>' +
    '</div></form>' +

    /* ── aside ──────────────────────────────────────────────────────── */
    '<aside class="bt-aside" aria-label="Product summary"><h3>Selected product</h3>';

  if (!prod) {
    h += '<p style="margin:0;font-size:13px;color:var(--bt-subtle)">No product selected</p>';
  } else {
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">' +
      '<span class="bt-tag ' + btEsc(prod.accountType) + '">' + btEsc(btHuman(prod.accountType)) + '</span>' +
      '<span class="bt-tag ' + btEsc(prod.status) + '">' + btEsc(btHuman(prod.status)) + '</span></div><dl>' +
      '<div><dt>Code</dt><dd style="font-family:var(--bt-mono)">' + btEsc(prod.code) + '</dd></div>' +
      '<div><dt>Currencies</dt><dd style="font-family:var(--bt-mono)">' +
        btEsc(ccys.map(c => c.currency).join(' ') || '—') + '</dd></div>' +
      '<div><dt>Rate that will apply</dt><dd>' +
        btEsc(btOpeningRate(prod, cur, d.initial, d.termMonths, d.termDays, d.openingDate)) +
        '</dd></div>' +
      '<div><dt>Day count</dt><dd>' + btEsc(btHuman(prod.calcMethod)) + '</dd></div>' +
      '<div><dt>Rounding</dt><dd>' + btEsc(btHuman(prod.rounding)) + '</dd></div>' +
      '<div><dt>IBAN</dt><dd>' + (prod.acc && prod.acc.ibanRequired ? 'Assigned on opening' : 'Not required') + '</dd></div>' +
      '<div><dt>Opens in</dt><dd>' + btEsc(btHuman(prod.initialState)) + '</dd></div>' +
      (isTerm && maturity ? '<div><dt>Matures</dt><dd>' + btEsc(btDate(maturity)) + '</dd></div>' : '') +
      (odOk ? '<div><dt>Overdraft limit</dt><dd>' + btEsc(btAmt(cur && cur.maxOverdraft, d.currency)) +
              '</dd></div>' : '') +
      '</dl>';
  }
  return h + '</aside></div>';
}

/* ── opening ─────────────────────────────────────────────────────────────── */

function btValidateOpening(d) {
  const prod = d.productId ? btProduct(d.productId) : null;
  const picked = d.customerId ? btCustomers().find(c => String(c.id) === String(d.customerId)) : null;
  if (!picked) return 'Pick a customer on file. New customers are onboarded in Customer Data.';
  if (!prod)       return 'Select a product.';
  if (!d.currency) return 'Select a currency.';
  if (!d.openingDate) return 'Set the opening date.';
  if (d.joint) {
    const rows = d.holders || [];
    if (!rows.length) return 'Add at least one further holder, or untick the joint account box.';
    for (const r of rows) {
      if (!r.customerId) return 'Every holder must be an existing customer — one row has none selected.';
    }
    const ids = rows.map(r => String(r.customerId));
    if (new Set(ids).size !== ids.length) return 'The same customer is listed twice as a holder.';
    if (ids.includes(String(d.customerId)))
      return 'The primary holder is already on the account and cannot be added again.';
    if (!rows.some(r => r.role === 'joint'))
      return 'A joint account needs at least one further owner. Signatories and beneficiaries own nothing.';
    if (d.ownershipType === 'tenants_in_common') {
      const sum = rows.reduce((t, r) => t + (r.role === 'joint' ? Number(r.share || 0) : 0), 0);
      if (sum <= 0)  return 'State each owner’s share — tenants in common means the shares are defined.';
      if (sum >= 100) return 'The other owners’ shares total ' + sum.toFixed(2) +
                             '%, leaving nothing for the primary holder.';
    }
    if (d.mandate === 'any_two' && rows.filter(r => r.role !== 'beneficiary').length < 2)
      return 'A two-signature mandate needs at least two holders who may instruct, besides the primary.';
  }

  const cur = (prod.currencies || []).find(c => c.currency === d.currency);
  const init = Number(d.initial || 0);
  const keysAmount = prod.accountType !== 'current';
  if (init < 0) return 'The deposit cannot be negative.';
  if (prod.accountType === 'term_deposit' && !(init > 0))
    return 'Enter the deposit amount \u2014 a term deposit is a contract for a stated principal.';
  if (keysAmount && cur && cur.minOpening !== '' && init < Number(cur.minOpening))
    return 'This product needs a minimum opening amount of ' + btAmt(cur.minOpening, d.currency) + '.';
  if (cur && cur.maxAmount !== '' && cur.maxAmount != null && init > Number(cur.maxAmount))
    return 'This product caps the balance at ' + btAmt(cur.maxAmount, d.currency) + '.';

  if (prod.minAge !== '' || prod.maxAge !== '') {
    const age = picked ? btAge(picked.dob) : null;
    if (age == null)
      return 'This product has an age restriction, and the chosen customer has no usable ' +
             'date of birth on file. Correct it in Customer Data first.';
    if (prod.minAge !== '' && age < Number(prod.minAge))
      return 'This product is for holders of ' + prod.minAge + ' and over.';
    if (prod.maxAge !== '' && age > Number(prod.maxAge))
      return 'This product is for holders of ' + prod.maxAge + ' and under.';
  }
  if (d.preferential !== '' && Number(d.preferential) < 0)
    return 'A preferential rate is an uplift, so it cannot be negative.';

  if (prod.interestBearing && d.payoutTarget === 'nominated_account'
      && !d.payoutAccountId && !String(d.payoutIban || '').trim())
    return 'Interest is set to be paid to a nominated account, so name the account it goes to.';

  if (prod.accountType === 'savings' && !d.linkedAccountId)
    return 'Name the current account this savings account settles against.';

  if (prod.accountType === 'term_deposit') {
    const t = btTermDays(d.openingDate, d.termMonths, d.termDays);
    if (!t) return 'Enter the term, in months and days.';
    if (!prod.dep.irregularAllowed && Number(d.termDays || 0))
      return 'This product allows no irregular period, so the term must be whole months.';
    const lo = btTermDays(d.openingDate, prod.dep.minTermM, prod.dep.minTermD);
    const hi = btTermDays(d.openingDate, prod.dep.maxTermM, prod.dep.maxTermD);
    if (lo && (t < lo || t > hi))
      return 'The term must be between ' + btTermLabel(prod.dep.minTermM, prod.dep.minTermD) +
             ' and ' + btTermLabel(prod.dep.maxTermM, prod.dep.maxTermD) + '.';
    if (!init) return 'A term deposit needs a deposit amount.';
  }

  const od = Number(d.overdraft || 0);
  if (od > 0) {
    if (!(prod.acc && prod.acc.overdraftAllowed)) return 'This product does not allow an overdraft.';
    if (cur && cur.maxOverdraft !== '' && od > Number(cur.maxOverdraft))
      return 'The overdraft limit exceeds the product ceiling of ' + btAmt(cur.maxOverdraft, d.currency) + '.';
  }
  return null;
}

function btOpenAccount() {
  const d = BT.opening2;
  const err = btValidateOpening(d);
  if (err) { d.err = err; btRender();
             const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0; return; }

  const prod = btProduct(d.productId);
  const picked = d.customerId ? btCustomers().find(c => String(c.id) === String(d.customerId)) : null;
  const list = btAccounts();
  const no = btNextAccountNo();
  const isTerm = prod.accountType === 'term_deposit';

  /* the same three inputs the screen showed, resolved through the same helpers */
  const curR  = (prod.currencies || []).find(c => c.currency === d.currency) || null;
  const board = prod.interestBearing
    ? btBoardRate(curR, d.initial, d.termMonths, d.termDays, d.openingDate) : null;
  const intro = prod.interestBearing ? btIntroFor(prod, d.currency, d.openingDate) : null;
  const introEnd = btIntroEnds(intro, d.openingDate);
  const total = prod.interestBearing ? btTotalInterest(board, intro, d.preferential) : null;

  list.unshift({
    id: list.reduce((m, a) => Math.max(m, Number(a.id) || 0), 0) + 1,
    accountNumber: no,
    iban: (prod.acc && prod.acc.ibanRequired) ? btIban(no) : '',
    productId: d.productId,
    currency: d.currency,
    customerId: d.customerId || '',
    customerName: picked ? (picked.name + ' ' + picked.surname) : String(d.custName).trim(),
    customerType: (picked ? picked.custType : d.custType).toLowerCase(),
    accountName: String(d.accountName).trim(),
    branch: d.branch,
    status: prod.initialState === 'active' ? 'active' : 'pending',
    openedDate: d.openingDate,
    bookedBalance: Number(d.initial || 0),
    overdraftLimit: Number(d.overdraft || 0),
    /* every holder is a customer reference with a role, a dated row of its own */
    ownershipType: d.joint ? d.ownershipType : 'sole',
    signingMandate: d.joint ? d.mandate : 'any_one',
    holders: (function () {
      const sum = (d.holders || []).reduce(
        (t, r) => t + (r.role === 'joint' ? Number(r.share || 0) : 0), 0);
      const tic = d.joint && d.ownershipType === 'tenants_in_common';
      const primary = {
        customerId: d.customerId || '',
        name: picked ? (picked.name + ' ' + picked.surname) : String(d.custName).trim(),
        role: 'primary',
        share: tic ? Number((100 - sum).toFixed(2)) : '',
        validFrom: d.openingDate, validTo: ''
      };
      if (!d.joint) return [primary];
      return [primary].concat((d.holders || []).map(r => {
        const c = btCustomers().find(x => String(x.id) === String(r.customerId));
        return { customerId: r.customerId,
                 name: c ? (c.name + ' ' + c.surname) : '',
                 role: r.role,
                 share: tic && r.role === 'joint' ? Number(r.share || 0) : '',
                 validFrom: d.openingDate, validTo: '' };
      }));
    })(),
    /* The contract is the pair; the day count is what it works out to from
       this opening date, kept for the accrual engine and for reporting. */
    termMonths: isTerm ? Number(d.termMonths || 0) : '',
    termDays:   isTerm ? Number(d.termDays   || 0) : '',
    termLength: isTerm ? btTermDays(d.openingDate, d.termMonths, d.termDays) : '',
    /* The calculation calendar, as agreed, and the rows it produced. The
       schedule is stored rather than re-derived so that what the customer
       accepted survives a later change to the product. */
    /* the account this savings balance settles against */
    linkedAccountId: prod.accountType === 'savings' ? (d.linkedAccountId || '') : '',
    calcDayMode: isTerm ? (d.calcMode || 'opening_day') : '',
    calcDay: isTerm && d.calcMode === 'exact_day' ? Number(d.calcDay || 0) : '',
    shortMonthHandling: isTerm ? ((prod.dep && prod.dep.shortMonth) || '') : '',
    irregularAdjustment: isTerm ? ((prod.dep && prod.dep.irregAdj) || '') : '',
    depositSchedule: isTerm ? (btSchedulePreview(d, prod, curR, total) || []) : [],
    scheduleAcceptedAt: isTerm ? btToday() : '',
    maturityDate: isTerm ? btMaturityOf(d, prod) : '',
    renewal: isTerm ? (d.renewal || 'none') : '',
    /* How often, where to, and which account. On a term deposit the
       destination is the renewal choice restated, so it is derived here too
       rather than trusted from the form. */
    payoutFreq: d.payout || '',
    payoutTarget: isTerm
      ? (d.renewal === 'principal_interest' ? 'capitalise' : 'nominated_account')
      : (d.payoutTarget || 'capitalise'),
    payoutAccountId: d.payoutTarget === 'nominated_account' ? (d.payoutAccountId || '') : '',
    payoutIban: d.payoutTarget === 'nominated_account' ? String(d.payoutIban || '').trim() : '',
    holderAge: (function () { const c = btCustomers().find(x => String(x.id) === String(d.customerId));
      const a = c ? btAge(c.dob) : null; return a == null ? '' : a; })(),
    /* the rate, resolved once here and read by the accrual engine thereafter */
    productRate: board == null ? '' : board,
    introRate: intro ? Number(intro.rate) : '',
    introEndsOn: introEnd,
    preferentialRate: d.preferential === '' ? 0 : Number(d.preferential),
    totalInterest: total == null ? '' : total,
    /* one row per period the rate was unchanged; the open row is the one the
       account carries. A term deposit should never gain a second row. */
    interestHistory: total == null ? [] : [{
      validFrom: d.openingDate,
      validTo: '',
      productRate: board == null ? '' : board,
      introAdjustment: intro ? Number(intro.rate) : '',
      effectiveRate: board == null ? '' : board + (intro ? Number(intro.rate) : 0),
      preferentialRate: d.preferential === '' ? 0 : Number(d.preferential),
      totalInterest: total,
      changeReason: 'account_opening',
      sourceRef: '',
      recordedAt: btToday()
    }],
    lastActivity: d.openingDate
  });
  btSave(BT_ACC_KEY, list);
  BT.opening2 = btBlankOpening();
  BT.section = 'bt-accounts';
  btRender();
  btToast('Account ' + no + ' opened');
}

/* ═══════════════════════════════════════════════════════════════════════════
   Account product definition — selecting, creating and editing products

   The catalog writes to the same CBStore key the Accounts & Deposits module
   uses, so a product created here shows up there and vice versa. Only the
   fields this form manages are written; anything else on a record is carried
   through untouched, because the other front end may know about fields this
   one does not.
   ═══════════════════════════════════════════════════════════════════════════ */

const AP_ENUM = {
  accountType:  [['current','Current'],['savings','Savings'],['term_deposit','Term deposit']],
  /* The full lifecycle_status. Leaving pending out of this list did not
     hide it — it made the select fall back to its first option, so a
     pending product read as Active and saving promoted it without a word. */
  status:       [['pending','Pending'],['active','Active'],['inactive','Inactive']],
  initialState: [['pending','Pending'],['active','Active']],
  calcMethod:   [['act_365','Act/365'],['act_360','Act/360'],['act_act','Act/Act'],['thirty_360','30/360']],
  calcFreq:     [['daily','Daily'],['weekly','Weekly'],['monthly','Monthly'],
                 ['quarterly','Quarterly'],['semi_annually','Semi-annually'],['annually','Annually']],
  postFreq:     [['daily','Daily'],['monthly','Monthly']],
  capFreq:      [['','Not capitalised'],['monthly','Monthly'],['quarterly','Quarterly'],
                 ['semi_annually','Semi-annually'],['annually','Annually'],['at_maturity','At maturity']],
  timing:       [['end_of_period','End of period'],['beginning_of_period','Beginning of period']],
  accounting:   [['accrual','Accrual'],['cash','Cash']],
  rounding:     [['round_up','Round up'],['round_to_nearest','Round to nearest']],
  basis:        [['','Not applicable'],['daily_closing_balance','Daily closing balance'],
                 ['minimum_period_balance','Minimum balance in period']],
  stmtFreq:     [['none','None'],['monthly','Monthly'],['quarterly','Quarterly'],
                 ['annually','Annually'],['on_demand','On demand']],
  /* No 'none' value: the renewal flag already answers whether, and the field
     is shown only when it is on. */
  renewalType:  [['principal_only','Principal only'],
                 ['principal_interest','Principal and interest']],
  tierTreat:    [['whole_balance','Whole balance'],['banded','Banded']],
  /* What a calculation date does when the month is too short to hold it: a
     deposit opened on the 31st has no 31st in February. */
  shortMonth:   [['fixed_day_of_month','Fixed day of month'],
                 ['end_of_month','End of month'],
                 ['anniversary','Anniversary']],
  /* A calculation day that is not the opening day leaves a stub at each end of
     the schedule. This says what becomes of those stubs; the maturity date
     never moves, because the term is the contract. */
  irregAdj:     [['initial_maturity_date',
                  'Initial \u2014 maturity is the opening date plus the term'],
                 ['adjusted_maturity_date',
                  'Adjusted \u2014 maturity is the first calculation date plus the term']],
  calcDayMode:  [['opening_day','Anniversary of the opening day'],
                 ['end_of_month','End of month'],
                 ['exact_day','A fixed day of the month']],
  /* Not where the rate comes from — both point at a definition — but
     whether the account locks the value at opening or follows it. */
  rateType:     [['fixed','Fixed — locked at opening'],
                 ['variable','Variable — follows the definition']],
  wdPeriod:     [['month','Month'],['quarter','Quarter'],['half_year','Half-year'],['year','Year']],
  payoutTarget: [['capitalise','Capitalise to this account'],
                 ['nominated_account','Pay to a nominated account']],
  payoutFreq:   [['at_maturity','At maturity'],['monthly','Monthly'],['quarterly','Quarterly'],
                 ['semi_annually','Semi-annually'],['annually','Annually']],
  holderRole:   [['primary','Primary holder'],['joint','Joint holder'],
                 ['authorised_signatory','Authorised signatory'],['beneficiary','Beneficiary']],
  ownershipType:[['sole','Sole'],['joint_and_several','Joint and several'],
                 ['tenants_in_common','Tenants in common']],
  mandate:      [['any_one','Any one holder may instruct'],['any_two','Any two holders together'],
                 ['all_holders','All holders together']],
  ibanAssign:   [['account_level','One IBAN serves every currency'],
                 ['per_currency','A separate IBAN per currency']],
  unknownCcy:   [['reject','Reject the payment'],
                 ['auto_open','Open the position automatically'],
                 ['convert_to_primary','Convert into the primary currency']],
  durationType: [['offer_window','Until the offer window closes'],
                 ['months_from_opening','N months from account opening'],
                 ['account_lifetime','For the life of the account']]
};

const AP_CUST_TYPES = [['individual','Individual'],['sme','SME'],['corporate','Corporate']];

/* The excess-withdrawal fee is picked from the shared fee definitions rather
   than keyed here, so repricing it never touches a product. */
/* The reference rates a credit rate may price off, from the shared
   interest_rate_definitions. Picked the same way a fee is, so repricing a
   reference never touches a product. */
function btRateOptions() {
  if (typeof window.sdRateList !== 'function') return [['', 'Loading rate definitions\u2026']];
  const list = window.sdRateList() || [];
  return [['', 'Select a reference rate']].concat(list.map(r => [String(r.id), r.name]));
}

function btFeeOptions() {
  if (!btEnsureFees() || typeof window.sdFeesForScope !== 'function') {
    return [['', 'No fee'], ['__wait', 'Loading fee definitions\u2026']];
  }
  const list = window.sdFeesForScope('account');
  return [['', 'No fee']].concat(list.map(f => [String(f.id), f.code + ' \u2014 ' + f.name]));
}

/* Currencies this product may still be priced in, plus the one this row
   already carries so an edit keeps its own value. */
function btFreeCurrencyOptions(own) {
  const taken = ((BT.prodDraft || {}).currencies || [])
    .map(c => c.currency).filter(c => c && c !== own);
  const list = (btCurrencies() || [])
    .filter(c => c.status === 'Active' && taken.indexOf(c.code) < 0)
    .map(c => [c.code, c.code + ' \u2014 ' + c.name]);
  if (!list.length) return [['', 'Every currency is already priced']];
  return list;
}

function btBlankProduct() {
  return { id:null, code:'', name:'', accountType:'current', categoryId:1, initialState:'pending',
    jointAllowed:true, validFrom:btToday(), validTo:'', status:'active',
    customerTypes:['individual'],
    interestBearing:false, calcMethod:'act_365', calcFreq:'daily', accrualPostFreq:'daily',
    capFreq:'', interestTiming:'end_of_period', accountingMethod:'accrual',
    rounding:'round_to_nearest', whtApplicable:false, taxDefId:'',
    dgsEligible:true, safeguarded:false, interestPayoutTarget:'capitalise',
    multiPayin:true, multiPayout:true, minAge:'', maxAge:'',
    multiCurrency:false, ibanAssignment:'account_level', unknownCcyPolicy:'auto_open',
    acc:{ interestBalanceBasis:'daily_closing_balance', overdraftAllowed:false, debitInterest:false,
          maxOverdraft:'', debitRate:'', excessRate:'',
          ibanRequired:true, statementFreq:'monthly', dormancyDays:'730', closureNoticeDays:'' },
    sav:{ noticeDays:'', freeWithdrawals:'', wdPeriod:'month', excessFeeId:'' },
    dep:{ minTermM:'', minTermD:'', maxTermM:'', maxTermD:'', defTermM:'', defTermD:'',
          shortMonth:'fixed_day_of_month', irregularAllowed:true, irregAdj:'initial_maturity_date',
          renewalAllowed:false, renewalType:'none', maxRenewals:'',
          earlyWithdrawal:false, penaltyId:'' },
    currencies:[], introRates:[],
    audit:{ createdAt:'—', createdBy:'—', updatedAt:'—', updatedBy:'—' } };
}

/* The next currency the product does NOT already price, taken from the
   currency master. A product that already has EUR should not be offered EUR
   again: the pair (product, currency) is unique on product_currencies. */
function btNextCurrency() {
  const taken = ((BT.prodDraft || {}).currencies || []).map(c => c.currency);
  const free = (btCurrencies() || [])
    .filter(c => c.status === 'Active' && taken.indexOf(c.code) < 0);
  if (!free.length) return '';
  /* The organisation's base currency first, while it is still free: it is the
     one a product is most often priced in. After that, master order. */
  const baseId = ((btOrgs() || [])[0] || {}).baseCurrency;
  const base = baseId ? free.find(c => String(c.id) === String(baseId)) : null;
  return (base || free[0]).code;
}

function btBlankCurrency() {
  return { currency:btNextCurrency(), creditType:'fixed', creditRate:'', creditRefId:'', creditMargin:'',
    hasChart:false, tierTreatment:'whole_balance', tiers:[],
    debitType:'fixed', debitRate:'', debitRefId:'',
    excessType:'fixed', excessRate:'', excessRefId:'',
    minOpening:'0.00', minBalance:'0.00', maxBalance:'', defDeposit:'', maxOverdraft:'',
    minWithdrawal:'', maxAmount:'',
    minTermM:'', minTermD:'', maxTermM:'', maxTermD:'', defTermM:'', defTermD:'', validFrom:btToday(), validTo:'', status:'active', fees:[] };
}

/* ── small field helpers, shared by the product form ─────────────────────── */

/* The question mark that sits beside a label and deep-links into the
   Accounts & Deposits manual, the same way the Loan Management card does. */
const BT_HELP_FILE = 'help-accounts.html';

/* The drawer is built once and kept. Opening it again only moves the iframe to
   another anchor, so the manual is not reloaded and its scroll position and
   collapsed sidebar survive. */
function btHelpOpen(anchor) {
  const app = document.getElementById('bt-app');
  if (!app) return;
  let box = document.getElementById('bt-help');

  if (!box) {
    box = document.createElement('div');
    box.id = 'bt-help';
    box.innerHTML =
      '<button class="bt-help-tab" data-bt-helpclose="1" title="Close the manual">\u203a</button>' +
      '<div class="bt-help-top">' +
        '<b>Help &amp; Reference</b>' +
        '<button class="bt-btn sm" data-bt-helpfull="1" title="Open the manual in its own tab">Open in tab</button>' +
        '<button class="bt-help-x" data-bt-helpclose="1" aria-label="Close">\u00d7</button>' +
      '</div>' +
      '<iframe id="bt-help-frame" title="Accounts &amp; Deposits manual"></iframe>';
    app.appendChild(box);
  }

  const frame = document.getElementById('bt-help-frame');
  const target = BT_HELP_FILE + '?embed=1#' + anchor;
  const here = (frame.contentWindow && frame.contentWindow.location) || null;

  /* Same document already loaded: move it by hash, which is instant and keeps
     the reading position of everything else. Otherwise load it. */
  let moved = false;
  try {
    if (here && here.pathname.endsWith(BT_HELP_FILE)) {
      if (here.hash === '#' + anchor) {
        /* already there \u2014 nudge it so the flash plays again */
        here.hash = '';
      }
      here.hash = anchor;
      moved = true;
    }
  } catch (e) { moved = false; }
  if (!moved) frame.src = target;

  BT.help = anchor;
  app.classList.add('bt-helping');
  requestAnimationFrame(() => box.classList.add('open'));
}

function btHelpClose() {
  const box = document.getElementById('bt-help');
  const app = document.getElementById('bt-app');
  if (box) box.classList.remove('open');
  if (app) app.classList.remove('bt-helping');
  BT.help = null;
}

function btHelpBtn(anchor) {
  if (!anchor) return '';
  return '<button type="button" class="bt-help-q" data-bt-help="' + btEsc(anchor) +
    '" title="What does this mean?" aria-label="Help on this field">?</button>';
}

/* Field notes do not print on the product screens any more: what a field
   means belongs in the manual, behind the question mark beside its label,
   where it can be as long as it needs to be and is searchable. The text is
   kept at the call sites as the record of what moved. */
const BT_FIELD_NOTES = false;
/* A number field is rendered as text with a decimal keypad, not as
   type="number". The browser reports an incomplete decimal — "100." the
   instant the dot is typed — as the empty string, so the live listener
   stored nothing and the re-render wiped the field: you could never get
   past the dot. As text the value is exactly what was typed, and the
   existing caret restore already handles text. */
function btNumAttrs(type) {
  return type === 'number'
    ? 'type="text" inputmode="decimal" data-bt-num="1"'
    : 'type="' + (type || 'text') + '"';
}

function btFieldNote(hint) {
  return (BT_FIELD_NOTES && hint) ? '<span class="hint">' + hint + '</span>' : '';
}

/* Months and days are one answer, so they share a label and sit side by side
   rather than becoming two fields a reader has to associate. */
function apTerm(path, keyM, keyD, valM, valD, opts) {
  opts = opts || {};
  const box = (k, v, ph) =>
    '<div style="flex:1;min-width:0;display:flex;align-items:center;gap:6px">' +
    '<input ' + btNumAttrs('number') + ' data-bt-pf2="' + path + '" data-k="' + k + '"' +
    ' value="' + btEsc(v == null ? '' : v) + '" placeholder="0" style="min-width:0">' +
    '<span style="font-size:11.5px;color:var(--bt-subtle);white-space:nowrap">' + ph + '</span></div>';
  return '<div class="bt-f"><label>' + btEsc(opts.label) + btHelpBtn(opts.help) + '</label>' +
    '<div style="display:flex;gap:8px">' + box(keyM, valM, 'months') + box(keyD, valD, 'days') + '</div>' +
    btFieldNote(opts.hint) + '</div>';
}

function apTxt(path, key, value, opts) {
  opts = opts || {};
  return '<div class="bt-f"><label>' + btEsc(opts.label) + btHelpBtn(opts.help) + '</label>' +
    '<input ' + btNumAttrs(opts.type) + ' data-bt-pf2="' + path + '" data-k="' + key + '"' +
    ' value="' + btEsc(value == null ? '' : value) + '"' +
    (opts.placeholder ? ' placeholder="' + btEsc(opts.placeholder) + '"' : '') + '>' +
    btFieldNote(opts.hint) + '</div>';
}
function apSel(path, key, value, options, opts) {
  opts = opts || {};
  /* A stored value that is not in the list does not hide: the browser falls
     back to the first option, so the field reads as something else and the
     next save writes that something else. Show it instead, marked, so the
     gap in the enum is visible rather than silently destructive. */
  const known = (options || []).some(o => String(o[0]) === String(value));
  if (value != null && value !== '' && !known)
    options = [[value, value + ' \u2014 not in this list']].concat(options || []);
  return '<div class="bt-f"><label>' + btEsc(opts.label) + btHelpBtn(opts.help) + '</label>' +
    '<select data-bt-pf2="' + path + '" data-k="' + key + '">' +
    options.map(o => '<option value="' + btEsc(o[0]) + '"' +
      (String(value) === String(o[0]) ? ' selected' : '') + '>' + btEsc(o[1]) + '</option>').join('') +
    '</select>' + btFieldNote(opts.hint) + '</div>';
}
/* A flag another flag has already decided. It stays on screen, because a
   field that vanishes reads as a bug rather than as a rule: the user wants to
   see that deposit guarantee is OFF and why, not find the question gone. */
function apChkFixed(label, value, hint, help) {
  return '<div class="bt-f"><label>' + btEsc(label) + btHelpBtn(help) + '</label>' +
    '<label style="display:flex;align-items:center;gap:8px;height:36px;font-size:13px;' +
    'font-weight:400;opacity:.6;cursor:not-allowed">' +
    '<input type="checkbox" disabled' + (value ? ' checked' : '') +
    ' style="width:auto;height:auto"> ' + (value ? 'Yes' : 'No') + '</label>' +
    btFieldNote(hint) + '</div>';
}

function apChk(path, key, value, label, hint, help) {
  return '<div class="bt-f"><label>' + btEsc(label) + btHelpBtn(help) + '</label>' +
    '<label style="display:flex;align-items:center;gap:8px;height:36px;font-size:13px;font-weight:400">' +
    '<input type="checkbox" data-bt-pc="' + path + '" data-k="' + key + '"' + (value ? ' checked' : '') +
    ' style="width:auto;height:auto"> Yes</label>' +
    btFieldNote(hint) + '</div>';
}
/* The fourth argument now REMOVES the group rather than dimming it. A field
   that cannot apply to the product in front of you is noise: it invites a
   value that the model would have to null out on save, and it makes the form
   look twice as long as the product actually is. */
/* The badge now carries the name of the table the group maps to, so the form
   and the schema can be read side by side. A group that is removed is a table
   this product has no row in at all — which is the whole point of the
   parameter-set model: no column is null because of the account type. */
function apGroup(kind, table, title, note, hide, body) {
  if (hide) return '';
  return '<fieldset class="bt-fs"><legend>' +
    '<span class="bt-gb ' + kind + '">' + btEsc(table) + '</span><b>' + btEsc(title) + '</b>' +
    '<em>' + btEsc(note) + '</em></legend><div class="bt-g fill">' + body + '</div></fieldset>';
}

/* ── the product form ────────────────────────────────────────────────────── */

/* The fields of each group, defined once so the plain form and the guided
   view render the same questions rather than drifting apart. */

function apbIdentity(d, isTD, isSav, isCur) {
  return apTxt('', 'code', d.code, { label:'Product code', placeholder:'CA-STD-002' }) +
      apTxt('', 'name', d.name, { label:'Product name', placeholder:'Standard Current Account' }) +

      /* Each row is its own grid, so the three below start at the left edge
         whatever the window width rather than flowing on from the row above. */
      '</div><div class="bt-g fill">' +

      /* One value, picked by radio. A product for individuals is a different
         product from the SME version — its own pricing, its own eligibility. */
      '<div class="bt-f"><label>Customer type</label>' +
        '<div style="display:flex;gap:16px;flex-wrap:wrap;min-height:36px;align-items:center">' +
        AP_CUST_TYPES.map(t =>
          '<label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:400">' +
          '<input type="radio" name="bt-pctype" data-bt-pctype="' + t[0] + '"' +
          ((d.customerTypes || [])[0] === t[0] ? ' checked' : '') +
          ' style="width:auto;height:auto"> ' + t[1] + '</label>').join('') +
        '</div></div>' +
      apTxt('', 'minAge', d.minAge, { help:'holder-age', label:'Minimum holder age', type:'number',
        hint:'Checked at opening. Empty means no bound.' }) +
      apTxt('', 'maxAge', d.maxAge, { help:'holder-age', label:'Maximum holder age', type:'number',
        hint:'Checked at opening, and by the age-out job thereafter.' }) +
      apChk('', 'jointAllowed', d.jointAllowed, 'Joint holders allowed', '', 'joint-account') +

      '</div><div class="bt-g fill">' +

      /* A term deposit is single-currency by nature: a placement is made in one
         currency and matures in it, so the flag is removed rather than offered
         and refused. It sits beside IBAN required because the two together
         decide how many IBANs and how many positions an account carries. */
      /* No hints under these four: what each means is in the manual, behind the
         question mark beside its label. IBAN assignment follows IBAN required
         because the two are one question asked twice — whether there is an
         IBAN, and then how many. */
      /* Current accounts only. A placement is made in one currency and
         matures in it, and a notice account's allowance is counted in one
         currency, so the other two are shown fixed at No rather than asked. */
      (isCur
        ? apChk('', 'multiCurrency', d.multiCurrency, 'Multi-currency account', '', 'multi-currency')
        : apChkFixed('Multi-currency account', false, '', 'multi-currency')) +
      apChk('acc', 'ibanRequired', d.acc.ibanRequired, 'IBAN required', '', 'iban-required') +
      (isCur && d.multiCurrency
        ? apSel('', 'ibanAssignment', d.ibanAssignment, AP_ENUM.ibanAssign,
            { help:'iban-assignment', label:'IBAN assignment' }) +
          apSel('', 'unknownCcyPolicy', d.unknownCcyPolicy, AP_ENUM.unknownCcy,
            { help:'new-currency-income', label:'New currency income' }) +
          /* The row above is full, so the two that always apply start a new
             one. fill, not auto-fit: two fields on a row of their own should
             stay field-width, not stretch to half the card each. */
          '</div><div class="bt-g fill">'
        : '') +
      apSel('acc', 'statementFreq', d.acc.statementFreq, AP_ENUM.stmtFreq,
        { help:'statement-frequency', label:'Statement frequency' }) +
      apSel('', 'initialState', d.initialState, AP_ENUM.initialState,
        { help:'initial-account-state', label:'Initial account state' });
}

function apbOther(d, isTD, isSav, isCur) {
  /* Three different answers, so three different treatments.
     current      — always on, shown fixed: an account money moves through
                    every day cannot be a single-funding product.
     term deposit — always off, shown fixed: a placement is funded once and
                    paid once.
     savings      — a real choice, asked. */
  return (isCur
      ? apChkFixed('Multiple pay-in allowed', true, '', 'multiple-payin') +
        apChkFixed('Multiple pay-out allowed', true, '', 'multiple-payout')
      : isTD
        ? apChkFixed('Multiple pay-in allowed', false, '', 'multiple-payin') +
          apChkFixed('Multiple pay-out allowed', false, '', 'multiple-payout')
        : apChk('', 'multiPayin', d.multiPayin, 'Multiple pay-in allowed', '', 'multiple-payin') +
          apChk('', 'multiPayout', d.multiPayout, 'Multiple pay-out allowed', '', 'multiple-payout')) +
      apChk('', 'safeguarded', d.safeguarded, 'Safeguarded account', '', 'safeguarded') +
      /* Safeguarding, the guarantee scheme and the overdraft are three
         independent flags. A safeguarding account held at a credit institution
         is itself a deposit, so it can be guarantee-eligible, and nothing here
         decides whether credit may be granted on it. */
      apChk('', 'dgsEligible', d.dgsEligible, 'Deposit guarantee eligible', '', 'deposit-guarantee') +
      /* Current accounts only: a savings balance is governed by its notice
         terms, and a term deposit runs to maturity rather than lying idle. */
      (isCur
        ? apTxt('acc', 'dormancyDays', d.acc.dormancyDays, { help:'dormancy',
            label:'Dormancy after (days)', type:'number',
            hint:'Days without a customer-initiated movement before the account is marked dormant.' })
        : '');
}

function apbInterest(d, isTD, isSav, isCur) {
  return apChk('', 'interestBearing', d.interestBearing, 'Interest bearing', '', 'interest-bearing') +
      (d.interestBearing
        ? (isTD ? '' : apSel('acc', 'interestBalanceBasis', d.acc.interestBalanceBasis, AP_ENUM.basis,
              { help:'balance-basis', label:'Balance used for interest',
                hint:'Which balance the daily accrual is taken on. A term deposit has one balance for the '
                   + 'whole tenor, so the question does not arise.' })) +
          apSel('', 'calcMethod', d.calcMethod, AP_ENUM.calcMethod, { help:'day-count', label:'Day count' }) +
          apSel('', 'calcFreq', d.calcFreq, AP_ENUM.calcFreq, { help:'calculation-frequency', label:'Calculation frequency' }) +
          apSel('', 'capFreq', d.capFreq, AP_ENUM.capFreq, { help:'capitalisation', label:'Capitalisation' }) +
          apSel('', 'interestTiming', d.interestTiming, AP_ENUM.timing, { help:'interest-timing', label:'Interest timing' }) +
          apSel('', 'accountingMethod', d.accountingMethod, AP_ENUM.accounting, { help:'accounting-method', label:'Accounting method' }) +
          (d.accountingMethod === 'accrual'
            ? apSel('', 'accrualPostFreq', d.accrualPostFreq, AP_ENUM.postFreq,
                { help:'accrual-posting', label:'Accrual posting' })
            : '') +
          apSel('', 'rounding', d.rounding, AP_ENUM.rounding, { help:'rounding-mode', label:'Rounding mode',
            hint:'Here, not in a flags group: interest is the only thing it rounds. Round up — any '
               + 'remainder increases the amount. Round to nearest — exact halves go up.' }) +
          apChk('', 'whtApplicable', d.whtApplicable, 'Withholding tax', '', 'withholding-tax')
        : '');
}

function apbOverdraft(d, isTD, isSav, isCur) {
  /* Debit interest first: it is the wider question. A debit balance can arise
     without any granted facility — a fee posted on an empty account, an FX
     settlement difference, a card authorisation settling higher — so whether
     such a balance is charged for is asked before whether a limit may be
     granted at all. */
  return apChk('acc', 'debitInterest', d.acc.debitInterest, 'Debit interest', '', 'debit-interest') +
      apChk('acc', 'overdraftAllowed', d.acc.overdraftAllowed, 'Overdraft allowed', '', 'overdraft-allowed');
}

function apbWithdrawals(d, isTD, isSav, isCur) {
  return apTxt('sav', 'noticeDays', d.sav.noticeDays, { help:'withdrawal-notice', label:'Withdrawal notice (days)', type:'number',
        hint:'Zero is instant access. 32 and 95 are the usual notice tenors.' }) +
      apTxt('sav', 'freeWithdrawals', d.sav.freeWithdrawals, { help:'free-withdrawals', label:'Free withdrawals per period', type:'number' }) +
      apSel('sav', 'wdPeriod', d.sav.wdPeriod, AP_ENUM.wdPeriod, { help:'withdrawal-deposit-period', label:'Withdrawal / deposit period',
        hint:'One window: it resets the free-withdrawal count and measures the pay-in ceiling.' }) +
      apSel('sav', 'excessFeeId', d.sav.excessFeeId, btFeeOptions(), { help:'excess-withdrawal-fee', label:'Excess withdrawal fee',
        hint:'Charged beyond the free allowance. A reference — the fee carries its own versioned value.' });
}

function apbTerm(d, isTD, isSav, isCur) {
  return apTerm('dep', 'minTermM', 'minTermD', d.dep.minTermM, d.dep.minTermD,
        { help:'term-rules', label:'Minimum term' }) +
      apTerm('dep', 'maxTermM', 'maxTermD', d.dep.maxTermM, d.dep.maxTermD,
        { help:'term-rules', label:'Maximum term' }) +
      apSel('dep', 'shortMonth', d.dep.shortMonth, AP_ENUM.shortMonth,
        { help:'short-month', label:'Short month handling' }) +
      apChk('dep', 'irregularAllowed', d.dep.irregularAllowed, 'Irregular periods allowed', '', 'irregular') +
      (d.dep.irregularAllowed
        ? apSel('dep', 'irregAdj', d.dep.irregAdj, AP_ENUM.irregAdj,
            { help:'irregular', label:'Irregular period adjustment' })
        : '') +
      apChk('dep', 'renewalAllowed', d.dep.renewalAllowed, 'Renewal allowed', '', 'renewal') +
      (d.dep.renewalAllowed
        ? apSel('dep', 'renewalType', d.dep.renewalType, AP_ENUM.renewalType,
            { help:'renewal', label:'Renewal type' }) +
          apTxt('dep', 'maxRenewals', d.dep.maxRenewals,
            { help:'max-renewals', label:'Maximum renewals', type:'number', placeholder:'No limit' })
        : '') +
      apChk('dep', 'earlyWithdrawal', d.dep.earlyWithdrawal, 'Early withdrawal allowed', '', 'early-withdrawal') +
      (d.dep.earlyWithdrawal
        ? apSel('dep', 'penaltyId', d.dep.penaltyId, btFeeOptions(), { help:'break-cost', label:'Early withdrawal fee',
            hint:'A reference to a fee definition, so repricing a break never touches a product.' })
        : '');
}

function apbValidity(d, isTD, isSav, isCur) {
  return apTxt('', 'validFrom', d.validFrom, { label:'Valid from', type:'date' }) +
      apTxt('', 'validTo', d.validTo, { help:'product-validity', label:'Valid to', type:'date',
        hint:'Empty is open-ended. Closing a product stops new accounts opening on it and leaves '
           + 'the accounts already open alone.' }) +
      apSel('', 'status', d.status, AP_ENUM.status, { label:'Status' });
}


/* ── the guided view ─────────────────────────────────────────────────────
   The same product, the same fields, asked one step at a time instead of
   all at once. It exists beside the plain form rather than replacing it:
   the form is faster once you know the model, the steps are kinder when
   you do not. Both render from the apb* builders above, so a field added
   to one appears in the other.                                           */

/* What each step is, and when it counts as answered. `table` is the table
   the step writes to, shown on the badge exactly as the form shows it. */
function btWizSteps(d, isTD, isSav, isCur) {
  const typeStep = isTD
    ? { key:'dep', table:'product_deposit_term_settings', title:'Term & maturity',
        help:'term-rules',
        body:function () { return apbTerm(d, isTD, isSav, isCur); } }
    : isSav
      ? { key:'sav', table:'product_withdrawal_settings', title:'Withdrawals',
          help:'withdrawal-notice',
          body:function () { return apbWithdrawals(d, isTD, isSav, isCur); } }
      : { key:'ovr', table:'product_overdraft_settings', title:'Overdraft',
          help:'overdraft-request',
          body:function () { return apbOverdraft(d, isTD, isSav, isCur); },
 };

  return [
    { key:'type', table:'products', title:'Account type',
      help:'account-type',
      body:function () { return btWizTypePicker(d); },
      sum:function () { return [['Type', btHuman(d.accountType)]]; } },

    { key:'id', table:'products', title:'Identity & eligibility',
      help:'wiz-identity',
      body:function () { return '<div class="bt-g fill">' + apbIdentity(d, isTD, isSav, isCur) + '</div>'; },
      check:function () {
        if (!String(d.code || '').trim()) return 'A product code is needed.';
        if (!String(d.name || '').trim()) return 'A product name is needed.';
        return '';
      },
      sum:function () { return [['Code', d.code], ['Name', d.name],
        ['Holder', ((d.customerTypes || [])[0] || '—')]]; } },

    { key:'other', table:'products', title:'Other parameters',
      help:'wiz-other',
      body:function () { return '<div class="bt-g fill">' + apbOther(d, isTD, isSav, isCur) + '</div>'; },
      sum:function () { return [['Pay-in', d.multiPayin ? 'Multiple' : 'Single'],
        ['Pay-out', d.multiPayout ? 'Multiple' : 'Single'],
        ['Guarantee', d.dgsEligible ? 'DGS eligible' : 'Not DGS'],
        ['Safeguarded', d.safeguarded ? 'Yes' : 'No']]; } },

    { key:'int', table:'product_interest_settings', title:'Interest calculation and accruals',
      help:'interest-bearing',
      body:function () { return '<div class="bt-g fill">' + apbInterest(d, isTD, isSav, isCur) + '</div>'; },
      sum:function () { return d.interestBearing
        ? [['Interest', 'Bearing'], ['Day count', btHuman(d.calcMethod)],
           ['Capitalisation', d.capFreq ? btHuman(d.capFreq) : 'None']]
        : [['Interest', 'Not bearing']]; } },

    typeStep,

    { key:'ccy', table:'product_currencies', title:'Currencies and pricing',
      help:'wiz-currencies',
      body:function () { return btProductCurrencies(d) +
        (d.interestBearing ? btProductIntroRates(d) : ''); },
      bare:true,
      check:function () {
        return (d.currencies || []).length ? '' : 'Add at least one currency before continuing.';
      },
      sum:function () { return [['Priced in',
        (d.currencies || []).map(function (c) { return c.currency; }).join(' · ') || '—']]; } },

    { key:'val', table:'products', title:'Validity & status',
      help:'wiz-validity',
      body:function () { return '<div class="bt-g fill">' + apbValidity(d, isTD, isSav, isCur) + '</div>'; },
      check:function () { return d.validFrom ? '' : 'A valid-from date is needed.'; },
      sum:function () { return [['Valid from', d.validFrom || '—'],
        ['Valid to', d.validTo || 'Open-ended'], ['Status', btHuman(d.status)]]; } }
  ];
}

/* The three type cards, shared by both views. */
function btWizTypePicker(d) {
  const locked = !!d.id;
  const inUse = d.id ? btAccounts().filter(function (a) {
    return String(a.productId) === String(d.id); }).length : 0;
  const TYPES = [
    ['current','Current account','Daily balance, overdraft, statements and dormancy rules'],
    ['savings','Savings account','Interest-bearing balance, optional rate chart by amount band'],
    ['term_deposit','Term deposit','Fixed tenor, renewal and early-withdrawal rules; chart by amount × tenor']
  ];
  return '<div class="bt-types">' + TYPES.map(function (t) {
      return '<label class="bt-type' + (d.accountType === t[0] ? ' on' : '') +
      (locked ? ' locked' : '') + '">' +
      '<input type="radio" name="bt-ptype" value="' + t[0] + '"' +
        (d.accountType === t[0] ? ' checked' : '') + (locked ? ' disabled' : '') +
        ' data-bt-ptype="' + t[0] + '">' +
      '<span class="bt-type-t"><b>' + btEsc(t[1]) + '</b><em>' + btEsc(t[2]) + '</em></span></label>';
    }).join('') + '</div>' +
    (locked ? '<p style="margin:-6px 0 0;font-size:11.5px;color:var(--bt-subtle)">' +
       'Account type is fixed once a product exists' +
       (inUse ? ' — ' + inUse + ' account' + (inUse === 1 ? ' is' : 's are') + ' open on it' : '') +
       '. Create a new product to use a different type.</p>' : '');
}

/* After Continue, put the step that just opened where the eye is. Without it
   a long step can open below the fold and the click looks ignored. */
function btWizScroll() {
  setTimeout(function () {
    const panelErr = document.querySelector('#bt-view .bt-wz-err');
    if (panelErr && !panelErr.closest('.bt-wz')) { panelErr.scrollIntoView({ block:'center' }); return; }
    const el = document.querySelector('.bt-wz .bt-wz-foot');
    if (el && el.closest('.bt-wz')) { el.closest('.bt-wz').scrollIntoView({ block:'center' }); return; }
    /* nothing open any more: the last Finish was pressed, so show the panel
       that carries Create product */
    const save = document.querySelector('.bt-wiz ~ div [data-bt-act="prod-save"]') ||
                 document.querySelector('#bt-view [data-bt-act="prod-save"]');
    if (save) save.scrollIntoView({ block:'center' });
  }, 0);
}

function btViewProductWizard() {
  const d = BT.prodDraft || (BT.prodDraft = btBlankProduct());
  const isNew = !d.id;
  const isTD  = d.accountType === 'term_deposit';
  const isSav = d.accountType === 'savings';
  const isCur = d.accountType === 'current';
  const steps = btWizSteps(d, isTD, isSav, isCur);

  /* An existing product is already answered everywhere, so editing starts
     with every step closed and reachable. A new one walks forward. */
  if (typeof BT.wizDone !== 'number') BT.wizDone = isNew ? 0 : steps.length;
  if (typeof BT.wizOpen !== 'number') BT.wizOpen = isNew ? 0 : -1;
  /* A step that does not apply is not a step to walk through. */
  steps.forEach(function (st, i) { if (st.skip && BT.wizDone === i) BT.wizDone = i + 1; });
  if (BT.wizDone > steps.length) BT.wizDone = steps.length;
  const done = Math.min(BT.wizDone, steps.length);
  const next = steps[done];

  let h = '<div class="bt-h stick"><div>' +
    '<button class="bt-btn sm" data-bt-go="' + btProdParent() +
      '" style="margin-bottom:9px">&larr; Catalog</button>' +
    '<h1>' + (isNew ? 'New product' : btEsc(d.code || 'Product')) + '</h1>' +
    '</div>' +
    '<div class="bt-sp">' +
      '<button class="bt-btn" data-bt-act="prod-cancel">Cancel</button>' +
      '<button class="bt-btn pri" data-bt-act="prod-save"' +
        (done < steps.length ? ' disabled title="Answer every step first"' : '') + '>' +
        (isNew ? 'Create product' : 'Save') + '</button>' +
    '</div></div>';

  /* the three summary cards */
  h += '<div class="bt-kpis">' +
    '<div class="bt-card"><div class="bt-cb">' +
      '<div style="font-size:11.5px;color:var(--bt-subtle);margin-bottom:6px">Account type</div>' +
      '<div style="font-size:19px;font-weight:650">' + btEsc(btHuman(d.accountType)) + '</div></div></div>' +
    '<div class="bt-card"><div class="bt-cb">' +
      '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--bt-subtle)">' +
      '<span>Steps answered</span><span>' + done + ' / ' + steps.length + '</span></div>' +
      '<div class="bt-bar"><i style="width:' +
        Math.round(done / steps.length * 100) + '%"></i></div></div></div>' +
    '<div class="bt-card"><div class="bt-cb">' +
      '<div style="font-size:11.5px;color:var(--bt-subtle);margin-bottom:8px">Status</div>' +
      '<span class="bt-wz-st ' + (next ? 'ready' : 'done') + '">' +
        (next ? 'Next: ' + btEsc(next.title) : 'Every step answered') + '</span></div></div>' +
  '</div>';

  h += '<div class="bt-card"><div class="bt-cb"><div class="bt-wiz">';

  steps.forEach(function (st, i) {
    const isDone = i < done;
    const isOpen = i === BT.wizOpen && !st.skip;
    const isWait = i > done;
    const cls = isOpen ? 'on' : (isDone ? 'done' : (isWait ? 'wait' : 'on'));
    const state = st.skip ? 'Not applicable' : (isDone ? 'Answered' : (isWait ? 'Waiting' : 'Ready'));
    const stCls = st.skip ? '' : (isDone ? 'done' : (isWait ? '' : 'ready'));

    h += '<div class="bt-wz ' + cls + (isDone ? ' done' : '') + '">' +
      '<div class="bt-wz-rail"><div class="bt-wz-num">' +
        (isDone ? '✓' : String(i + 1)) + '</div><div class="bt-wz-line"></div></div>' +
      '<div class="bt-wz-body">' +
        '<div class="bt-wz-head">' +
          '<span class="bt-gb ' + btEsc(st.key === 'id' || st.key === 'other' || st.key === 'type' ||
            st.key === 'val' ? 'com' : st.key) + '">' + btEsc(st.table) + '</span>' +
          '<h3>' + btEsc(st.title) + '</h3>' + btHelpBtn(st.help) +
          '<div class="bt-wz-sp">' +
            '<span class="bt-wz-st ' + stCls + '">' + btEsc(state) + '</span>' +
            (!isOpen && !isWait && !st.skip
              ? '<button class="bt-btn sm" data-bt-wizopen="' + i + '">' +
                (isDone ? 'Edit' : 'Open') + '</button>' : '') +
          '</div>' +
          (st.skip ? '<p>' + btEsc(st.skipWhy) + '</p>' : '') +
        '</div>';

    if (isOpen) {
      h += (st.bare ? '' : '<div style="padding:0 20px">') + st.body() +
           (st.bare ? '' : '</div>') +
        '<div class="bt-wz-foot">' +
          '<button class="bt-btn pri" data-bt-wiznext="' + i + '">' +
            (i === steps.length - 1 ? 'Finish' : 'Continue') + '</button>' +
          (isDone ? '<button class="bt-btn sm" data-bt-wizclose="1">Close</button>' : '') +
          /* Beside the button that was refused. At the top of the page it was
             off-screen, so Continue looked as though it did nothing. */
          (BT.wizErr ? '<span class="bt-wz-err">' + btEsc(BT.wizErr) + '</span>' : '') +
        '</div>';
    } else if (isDone && st.sum) {
      h += '<div class="bt-wz-sum">' + st.sum().map(function (kv) {
        return '<span>' + btEsc(kv[0]) + ' <b>' + btEsc(kv[1] == null || kv[1] === ''
          ? '—' : kv[1]) + '</b></span>'; }).join('') + '</div>';
    } else if (!isOpen) {
      h += '<div style="height:4px"></div>';
    }
    h += '</div></div>';
  });

  h += '</div>';

  /* Finish on the last step leaves the eye at the bottom of the list, so the
     action that actually creates the product belongs here, not only in the
     header far above. While steps are outstanding this says which. */
  const left = steps.length - done;
  h += '<div style="border-top:1px solid var(--bt-rule);margin-top:4px;padding-top:18px;' +
       'display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
    (left
      ? '<span style="font-size:12.5px;color:var(--bt-subtle)">' + left + ' step' +
        (left === 1 ? '' : 's') + ' still to answer — ' + btEsc(next ? next.title : '') + '.</span>'
      : '<button class="bt-btn pri" data-bt-act="prod-save">Save</button>' +
        '<button class="bt-btn" data-bt-act="prod-cancel">Cancel</button>' +
        (BT.wizErr
          ? '<span class="bt-wz-err">' + btEsc(BT.wizErr) + '</span>'
          : '<span style="font-size:12.5px;color:var(--bt-subtle)">Every step answered.</span>')) +
  '</div>';

  h += '</div></div>';

  if (!isNew) h += '<div class="bt-card" style="margin-top:16px">' +
    '<div class="bt-ch"><h2>Audit trail</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle)">read-only</span></div>' +
    '<div class="bt-cb"><div class="bt-g">' +
      btReadonly('Created at', d.audit.createdAt) + btReadonly('Created by', d.audit.createdBy) +
      btReadonly('Updated at', d.audit.updatedAt) + btReadonly('Updated by', d.audit.updatedBy) +
      btReadonly('Deleted at', d.audit.deletedAt) + btReadonly('Deleted by', d.audit.deletedBy) +
    '</div></div></div>';

  return h;
}

function btViewProductForm() {
  if (BT.prodMode === 'guided') return btViewProductWizard();
  const d = BT.prodDraft || (BT.prodDraft = btBlankProduct());
  const isNew = !d.id;
  const isTD  = d.accountType === 'term_deposit';
  const isSav = d.accountType === 'savings';
  const isCur = d.accountType === 'current';
  const inUse = d.id ? btAccounts().filter(a => String(a.productId) === String(d.id)).length : 0;

  let h = '<div class="bt-h stick"><div>' +
    '<button class="bt-btn sm" data-bt-go="' + btProdParent() +
      '" style="margin-bottom:9px">&larr; Catalog</button>' +
    '<h1>' + (isNew ? 'New product' : btEsc(d.code || 'Product')) + '</h1>' +
    '<p>Account type is the discriminator — it decides which settings tables this product has a ' +
    'row in. A group that is not shown is a table with no row at all, not a group of null columns.</p></div>' +
    '<div class="bt-sp">' +
      '<button class="bt-btn" data-bt-act="prod-cancel">Cancel</button>' +
      '<button class="bt-btn pri" data-bt-act="prod-save">' + (isNew ? 'Create product' : 'Save') + '</button>' +
    '</div></div>';

  /* ── 1. type, then identification ──────────────────────────────────── */
  const TYPES = [
    ['current','Current account','Daily balance, overdraft, statements and dormancy rules'],
    ['savings','Savings account','Interest-bearing balance, optional rate chart by amount band'],
    ['term_deposit','Term deposit','Fixed tenor, renewal and early-withdrawal rules; chart by amount × tenor']
  ];
  const locked = !isNew;
  h += '<div class="bt-card"><div class="bt-cb">' +
    '<div class="bt-types">' + TYPES.map(([v, t, sub]) =>
      '<label class="bt-type' + (d.accountType === v ? ' on' : '') + (locked ? ' locked' : '') + '">' +
      '<input type="radio" name="bt-ptype" value="' + v + '"' +
        (d.accountType === v ? ' checked' : '') + (locked ? ' disabled' : '') +
        ' data-bt-ptype="' + v + '">' +
      '<span class="bt-type-t"><b>' + btEsc(t) + '</b><em>' + btEsc(sub) + '</em></span>' +
      '</label>').join('') + '</div>' +
    (locked ? '<p style="margin:-10px 0 20px;font-size:11.5px;color:var(--bt-subtle)">' +
       'Account type is fixed once a product exists' +
       (inUse ? ' — ' + inUse + ' account' + (inUse === 1 ? ' is' : 's are') + ' open on it' : '') +
       '. Create a new product to use a different type.</p>' : '') +

    apGroup('com', 'products', 'Identity & common parameters',
            'every account type · no column null because of the type', false,
      apbIdentity(d, isTD, isSav, isCur)) +

    /* Still product columns, so the badge still says products. A second group
       rather than a longer first one: what is above identifies the product and
       who may hold it, what is below is how it then behaves. */
    apGroup('com', 'products', 'Other parameters', 'every account type', false,
      apbOther(d, isTD, isSav, isCur)) +
    '</div><div class="bt-err" id="bt-prod-err"></div></div>';

  /* ── 2. the behaviour groups, BEFORE the currencies ────────────── */
  /* The flags decide which amounts are asked for at all, so they have to
     come first: the currency card used to ask for a credit rate before the
     product had said it bears interest, and for an overdraft ceiling before
     it had said it allows one. Behaviour first, then the amounts. */
  h += '<div class="bt-card"><div class="bt-cb">' +
    apGroup('int', 'product_interest_settings', 'Interest calculation and accruals',
            'every account type · dated, not per currency', false,
      apbInterest(d, isTD, isSav, isCur)) +

    apGroup('ovr', 'product_overdraft_settings', 'Overdraft', 'current account · PK = product_id',
            !isCur,
      apbOverdraft(d, isTD, isSav, isCur)) +

    apGroup('sav', 'product_withdrawal_settings', 'Withdrawals', 'savings · PK = product_id', !isSav,
      apbWithdrawals(d, isTD, isSav, isCur)) +

    apGroup('dep', 'product_deposit_term_settings', 'Term & maturity', 'term deposit · PK = product_id', !isTD,
      apbTerm(d, isTD, isSav, isCur)) +
    '</div></div>';

  /* ── 3. the amounts, per currency ────────────────────────── */
  h += btProductCurrencies(d);
  /* special offer periods, wherever a credit rate exists to be beaten */
  if (d.interestBearing) h += btProductIntroRates(d);

  /* ── 4. validity, status and audit, at the foot ────────────────────── */
  /* Still products columns, so the badge still says products. They sit last
     because they are the same three questions on every product and answer
     none of what the product actually does — the shape of the form should
     lead with what differs, not with the dates. */
  h += '<div class="bt-card"><div class="bt-cb">' +
    apGroup('com', 'products', 'Validity & status', 'every account type', false,
      apbValidity(d, isTD, isSav, isCur)) +
    '</div></div>';

  /* Edit only: a product that does not exist yet has no trail to show. */
  if (!isNew) h += '<div class="bt-card"><div class="bt-ch"><h2>Audit trail</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle)">read-only</span></div>' +
    '<div class="bt-cb"><div class="bt-g">' +
      btReadonly('Created at', d.audit.createdAt) + btReadonly('Created by', d.audit.createdBy) +
      btReadonly('Updated at', d.audit.updatedAt) + btReadonly('Updated by', d.audit.updatedBy) +
      btReadonly('Deleted at', d.audit.deletedAt) + btReadonly('Deleted by', d.audit.deletedBy) +
    '</div></div></div>';

  return h;
}

/* Special offer periods. An explicit rate, an offer window saying which accounts
   qualify, and an entitlement saying how long each one keeps it — the two are
   separate because "4% during March" and "4% for twelve months to anyone
   joining in March" share the same dates and differ only in the entitlement. */
function btProductIntroRates(d) {
  const rows = d.introRates || [];
  let h = '<div class="bt-card"><div class="bt-ch"><h2>Special offer period</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle)">' + rows.length +
    (rows.length === 1 ? ' period' : ' periods') + '</span>' +
    '<div class="bt-sp"><button class="bt-btn pri" data-bt-act="pintro-add">+ Add period</button></div></div>';

  if (!rows.length) {
    h += '<div class="bt-empty"><b>No special offer period</b>' +
      '<p>Accounts opened on this product start on the product rate.</p></div>';
    return h + '</div>';
  }

  h += '<div class="bt-cb"><div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
    '<th>Currency</th><th>Rate %</th><th>Offer from</th><th>Offer to</th>' +
    '<th>Entitlement</th><th>Months</th><th></th></tr></thead><tbody>';

  rows.forEach((r, j) => {
    const px = 'intro' + j;
    const cell = (k, v, type) => '<td><input type="' + (type || 'text') + '" data-bt-pf2="' + px +
      '" data-k="' + k + '" value="' + btEsc(v == null ? '' : v) +
      '" style="height:30px;font-size:12.5px"></td>';
    h += '<tr>' +
      '<td><input type="text" data-bt-pf2="' + px + '" data-k="currency" value="' + btEsc(r.currency || '') +
        '" placeholder="All" style="height:30px;font-size:12.5px;width:70px"></td>' +
      cell('rate', r.rate, 'number') +
      cell('validFrom', r.validFrom, 'date') +
      cell('validTo', r.validTo, 'date') +
      '<td><select data-bt-pf2="' + px + '" data-k="durationType" style="height:30px;font-size:12.5px">' +
        AP_ENUM.durationType.map(o => '<option value="' + o[0] + '"' +
          (r.durationType === o[0] ? ' selected' : '') + '>' + btEsc(o[1]) + '</option>').join('') +
      '</select></td>' +
      (r.durationType === 'months_from_opening' ? cell('durationMonths', r.durationMonths, 'number')
                                                : '<td class="bt-n">\u2014</td>') +
      '<td class="bt-a"><button class="bt-btn sm danger" data-bt-pintrodel="' + j + '">Remove</button></td>' +
      '</tr>';
  });

  h += '</tbody></table></div>' +
    '<p style="margin:10px 0 0;font-size:11.5px;color:var(--bt-subtle);line-height:1.6">' +
    'Leave <b>Currency</b> empty to apply the rate in every currency the product opens in. ' +
    'The <b>offer window</b> decides which accounts qualify \u2014 it is matched once, at opening. ' +
    'The <b>entitlement</b> decides how long each one keeps it: until the window closes, for its own ' +
    'number of months from its own opening date, or for the life of the account. Offer windows for the ' +
    'same currency must not overlap.</p></div></div>';
  return h;
}

function btProductCurrencies(d) {
  const isTD = d.accountType === 'term_deposit';
  let h = '<div class="bt-card"><div class="bt-ch"><h2>Currencies and pricing</h2>' +
    '<span style="font-size:11.5px;color:var(--bt-subtle)">' + (d.currencies || []).length +
    ' on this product</span>' +
    '<div class="bt-sp"><button class="bt-btn pri" data-bt-act="pccy-add">+ Add currency</button></div></div>';

  if (!(d.currencies || []).length) {
    h += '<div class="bt-empty"><b>No currencies</b>' +
      '<p>A product cannot be opened in any currency until one is added here.</p></div>';
  } else {
    const isCurCcy = d.accountType === 'current';
    h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
      '<th>Currency</th><th>Credit interest</th>' +
      '<th style="text-align:right">Min opening</th>' +
      '<th style="text-align:right">Max amount</th>' +
      (isCurCcy ? '<th style="text-align:right">Overdraft</th><th>Debit rates</th>' : '') +
      '<th>Status</th><th></th></tr></thead><tbody>';
    d.currencies.forEach((c, i) => {
      h += '<tr' + (BT.ccyIdx === i ? ' style="background:var(--bt-accent-soft)"' : '') + '>' +
        '<td class="bt-m" style="font-weight:600">' + btEsc(c.currency) + '</td>' +
        '<td>' + (c.hasChart
          ? 'Rate chart · ' + btHuman(c.tierTreatment) + ' · ' + (c.tiers || []).length + ' bands'
          : btCreditRateLabel(c)) + '</td>' +
        '<td class="bt-n">' + btEsc(btAmt(c.minOpening)) + '</td>' +
        '<td class="bt-n">' + (c.maxAmount ? btEsc(btAmt(c.maxAmount)) : '—') + '</td>' +
        (isCurCcy
          ? '<td class="bt-n">' + (c.maxOverdraft ? btEsc(btAmt(c.maxOverdraft)) : '—') + '</td>' +
            '<td>' + (c.debitRate || c.excessRate
               ? (c.debitRate ? btPct(c.debitRate) : '—') + ' / ' +
                 (c.excessRate ? btPct(c.excessRate) : '—')
               : '—') + '</td>'
          : '') +
        '<td><span class="bt-tag ' + btEsc(c.status) + '">' + btEsc(btHuman(c.status)) + '</span></td>' +
        '<td class="bt-a"><button class="bt-btn sm" data-bt-pccyedit="' + i + '">' +
          (BT.ccyIdx === i ? 'Close' : 'Edit') + '</button> ' +
          '<button class="bt-btn sm danger" data-bt-pccydel="' + i + '">Remove</button></td></tr>';
    });
    h += '</tbody></table></div>';
  }

  if (BT.ccyIdx != null && d.currencies[BT.ccyIdx]) {
    h += btCurrencyEditor(d.currencies[BT.ccyIdx], BT.ccyIdx, d);
  }
  return h + '</div>';
}

function btCurrencyEditor(c, i, d) {
  const isTD = d.accountType === 'term_deposit';
  const isSavCcy = d.accountType === 'savings';
  const px = 'ccy' + i;

  const isCurCcy = d.accountType === 'current';

  let h = '<div class="bt-cb" style="border-top:1px solid var(--bt-rule)">' +
    '<div style="font-size:13px;font-weight:600;margin-bottom:4px">' + btEsc(c.currency) +
    ' — amounts and rates</div>' +
    '<p style="margin:0 0 14px;font-size:11.5px;color:var(--bt-subtle);line-height:1.6">' +
    'Every amount and every rate lives here, because an amount without a currency means nothing. ' +
    'That now includes the overdraft ceiling and its two rates, which used to sit beside the two ' +
    'overdraft flags.</p><div class="bt-g fill">' +
    /* A select, not a free-text box: the code has to exist in the currency
       master, and a code already priced on this product would break the
       (product_id, currency_id) unique index. The row's own code stays in the
       list so editing it does not blank the field. */
    apSel(px, 'currency', c.currency, btFreeCurrencyOptions(c.currency),
      { label:'Currency code',
        hint:'Currencies already priced on this product are not offered again.' }) +
    apSel(px, 'status', c.status, AP_ENUM.status, { label:'Status' }) +
    apTxt(px, 'validFrom', c.validFrom, { label:'Valid from', type:'date' }) +
    apTxt(px, 'validTo', c.validTo, { label:'Valid to', type:'date' }) +
    apTxt(px, 'minOpening', c.minOpening, { help:'min-opening', label:'Minimum opening', type:'number' }) +
    apTxt(px, 'minBalance', c.minBalance, { help:'min-opening', label:'Minimum balance', type:'number' }) +
    /* One ceiling, not two. Maximum balance and maximum amount asked the same
       question twice, and on a term deposit maximum balance and maximum
       placement were the same number under two names. */
    apTxt(px, 'maxAmount', c.maxAmount, { help:'max-amount',
      label:isTD ? 'Maximum placement' : 'Maximum amount', type:'number',
      hint:'Rejects the credit that would breach it. Caps a promotion without capping the rate.' }) +
    (isSavCcy
      ? apTxt(px, 'minWithdrawal', c.minWithdrawal, { help:'min-withdrawal', label:'Minimum withdrawal', type:'number' })
      : '') +
    /* Savings and term deposits may band their credit rate by balance; a
       savings chart bands by amount alone, a term deposit's by amount and by
       tenor in days. A current account carries one rate per currency. */
    (isTD || isSavCcy
      ? apChk(px, 'hasChart', c.hasChart, 'Use a rate chart',
          'Off: one fixed credit rate. On: rates banded by amount'
          + (isTD ? ', and by tenor in days.' : '.'), 'rate-chart')
      : '');

  if ((isTD || isSavCcy) && c.hasChart) {
    h += apSel(px, 'tierTreatment', c.tierTreatment, AP_ENUM.tierTreat, { help:'rate-chart', label:'Tier treatment',
      hint:'Says how to read the chart, not which band to use. '
         + '<b>Whole balance</b> \u2014 find the band the balance falls into, apply that one rate to the '
         + 'entire balance. <b>Banded</b> \u2014 pay each slice at its own band\u2019s rate.' });
  } else {
    /* A rate is never typed onto a product: both types point at a definition
       in Shared, and the type says only whether the account locks the value
       at opening or follows the definition. The margin is the one typed
       number, because a spread is this product's pricing decision. */
    h += apSel(px, 'creditRefId', c.creditRefId, btRateOptions(),
        { help:'rate-resolution', label:'Credit interest rate' }) +
      apTxt(px, 'creditMargin', c.creditMargin,
        { help:'rate-resolution', label:'Credit margin rate (%)', type:'number' });
  }

  /* The overdraft ceiling and its two rates, moved here from the overdraft
     settings. Shown only where the product actually has the facility. */
  if (isCurCcy && (d.acc.overdraftAllowed || d.acc.debitInterest)) {
    h += (d.acc.overdraftAllowed
      ? apTxt(px, 'maxOverdraft', c.maxOverdraft, { help:'overdraft-ceiling', label:'Overdraft limit', type:'number',
          hint:'The most that may be granted on one account in this currency.' })
      : '') +
      /* Picked from the shared definitions, not typed: an overdraft is
         quoted as a rate, and the penalty one is set by statute, so one
         revision there has to reach every product that uses it. */
      (d.acc.debitInterest
        ? (d.acc.overdraftAllowed
            ? apSel(px, 'debitRefId', c.debitRefId, btRateOptions(),
                { help:'overdraft-rates', label:'Overdraft interest rate' })
            : '') +
          apSel(px, 'excessRefId', c.excessRefId, btRateOptions(),
            { help:'overdraft-rates', label:'Excess overdraft interest rate' })
        : '');
  }
  h += '</div>';

  if ((isTD || isSavCcy) && c.hasChart) {
    h += '<div class="bt-sub">Rate chart<em>' + (c.tiers || []).length + ' bands</em>' +
      '<button class="bt-btn sm" data-bt-act="ptier-add" style="float:right">+ Add band</button></div>';
    if (!(c.tiers || []).length) {
      h += '<p style="margin:0;font-size:12.5px;color:var(--bt-subtle)">' +
        'No bands yet, so nothing would price. Add at least one.</p>';
    } else {
      h += '<div class="bt-tscroll"><table class="bt-t"><thead><tr>' +
        '<th>#</th><th>Amount from' + (c.currency ? ' (' + btEsc(c.currency) + ')' : '') + '</th>' +
        '<th>Amount to' + (c.currency ? ' (' + btEsc(c.currency) + ')' : '') + '</th>' +
        (isTD ? '<th>Term from<br><span class="bt-soon">months / days</span></th>' +
                '<th>Term to<br><span class="bt-soon">months / days</span></th>' : '') +
        '<th>Rate %</th><th></th>' +
        '</tr></thead><tbody>';
      c.tiers.forEach((t, j) => {
        const tp = 'tier' + i + '_' + j;
        const cell = (k, v) => '<td><input ' + btNumAttrs('number') + ' data-bt-pf2="' + tp + '" data-k="' + k +
          '" value="' + btEsc(v == null ? '' : v) + '" style="height:30px;font-size:12.5px"></td>';
        const box = (k, v, ph) => '<input ' + btNumAttrs('number') + ' data-bt-pf2="' + tp + '" data-k="' + k +
          '" value="' + btEsc(v == null ? '' : v) + '" placeholder="' + ph +
          '" style="height:30px;font-size:12.5px;width:52px;min-width:0">';
        const pair = (km, vm, kd, vd) =>
          '<td><div style="display:flex;gap:4px">' + box(km, vm, 'm') + box(kd, vd, 'd') + '</div></td>';
        h += '<tr><td class="bt-n">' + (t.order || j + 1) + '</td>' +
          cell('from', t.from) + cell('to', t.to) +
          (isTD ? pair('fromTermM', t.fromTermM, 'fromTermD', t.fromTermD) +
                  pair('toTermM',   t.toTermM,   'toTermD',   t.toTermD) : '') +
          cell('rate', t.rate) +
          '<td class="bt-a"><button class="bt-btn sm danger" data-bt-ptierdel="' + j + '">Remove</button></td>' +
          '</tr>';
      });
      h += '</tbody></table></div>' +
        '<p style="margin:10px 0 0;font-size:11.5px;color:var(--bt-subtle);line-height:1.6">' +
        'Leave <b>Amount to</b> empty on the top band so it has no ceiling. Bands should meet without ' +
        'gaps or overlaps' + (isTD ? ', within each tenor range' : '') + '.' +
        (isTD ? ' Terms are <b>months and days</b>, the same unit as the product\u2019s term rules, and the bands ' +
                'should cover the whole range between the minimum and maximum term \u2014 a placement ' +
                'falling in a gap will not price.' : '') + '</p>';
    }
  }
  return h + '</div>';
}

/* ── validation and save ─────────────────────────────────────────────────── */

function btValidateProduct(d) {
  if (!String(d.code).trim()) return 'Enter the product code.';
  if (!String(d.name).trim()) return 'Enter the product name.';
  const clash = btProducts().some(p => String(p.code).toLowerCase() === String(d.code).trim().toLowerCase() &&
                                       String(p.id) !== String(d.id));
  if (clash) return 'Another product already uses that code.';
  if (!(d.customerTypes || []).length) return 'Pick at least one customer type.';
  if (d.accountType === 'term_deposit' && d.dep.renewalAllowed &&
      String(d.dep.maxRenewals).trim() !== '' && Number(d.dep.maxRenewals) < 1)
    return 'Maximum renewals must be 1 or more. Leave it empty for no limit, or turn renewal off.';
  if (!(d.currencies || []).length) return 'Add at least one currency, or the product cannot be opened.';

  const isTDv = d.accountType === 'term_deposit';
  for (const c of d.currencies) {
    const ccy = String(c.currency).trim();
    if (!/^[A-Za-z]{3}$/.test(ccy))
      return 'Each currency needs a three-letter code.';
    if (d.accountType === 'current' && c.hasChart)
      return 'A current account cannot use a rate chart. ' + ccy + ' must carry a single credit rate.';
    if (c.hasChart && !(c.tiers || []).length)
      return ccy + ' uses a rate chart but has no bands.';
    if (d.interestBearing && !c.hasChart && !c.creditRefId)
      return ccy + ' needs a credit interest rate definition'
           + (d.accountType === 'current' ? '.' : ', or a rate chart.')
           + ' Rates are defined in Shared definitions, never typed onto a product.';
    if (d.acc.overdraftAllowed && !c.maxOverdraft)
      return 'Set the overdraft ceiling on ' + ccy + ', or turn Overdraft allowed off. '
           + 'The ceiling is an amount, so it is held per currency.';
    if (d.acc.debitInterest && d.acc.overdraftAllowed && !c.debitRefId)
      return 'Choose the overdraft interest rate for ' + ccy +
             ' from the shared rate definitions.';
    if (d.acc.debitInterest && !c.excessRefId)
      return 'Choose the excess overdraft interest rate for ' + ccy +
             ' from the shared rate definitions.';
  }

  if (isTDv) {
    const minT = btTermDays(btToday(), d.dep.minTermM, d.dep.minTermD);
    const maxT = btTermDays(btToday(), d.dep.maxTermM, d.dep.maxTermD);
    if (!minT || !maxT)
      return 'A term deposit needs a minimum and maximum term, in months and days.';
    if (minT > maxT) return 'The minimum term is longer than the maximum.';
    if (d.dep.renewalAllowed && (!d.dep.renewalType || d.dep.renewalType === 'none'))
      return 'Renewal is allowed, so pick a renewal type.';
  }
  if (d.acc.overdraftAllowed && d.accountType !== 'current')
    return 'Only a current account can allow an overdraft.';
  return null;
}

function btSaveProduct() {
  const d = BT.prodDraft;
  const err = btValidateProduct(d);
  if (err) {
    /* The guided view has no error box at the top of the page on purpose, so
       a refusal there is shown beside the button that was pressed. Without
       this, Create product looked as though it did nothing. */
    if (BT.prodMode === 'guided') { BT.wizErr = err; btRender(); btWizScroll(); return; }
    const box = document.getElementById('bt-prod-err');
    if (box) box.textContent = err;
    const sc = document.querySelector('#bt-app .bt-scroll'); if (sc) sc.scrollTop = 0;
    return;
  }
  BT.wizErr = '';

  /* The screen refuses to let these be changed for the type; enforce the
     same on the way out, so a product seeded or imported with the wrong
     value is corrected rather than carried forward. */
  if (d.accountType === 'current') { d.multiPayin = true; d.multiPayout = true; }
  else {
    d.multiCurrency = false; d.ibanAssignment = 'account_level';
    /* No row in product_overdraft_settings for these types, so the two flags
       it owns cannot be carried forward either. */
    d.acc.overdraftAllowed = false; d.acc.debitInterest = false;
    if (d.accountType === 'term_deposit') { d.multiPayin = false; d.multiPayout = false; }
  }

  d.code = String(d.code).trim();
  (d.currencies || []).forEach(c => { c.currency = String(c.currency).trim().toUpperCase(); });
  (d.currencies || []).forEach(c => (c.tiers || []).forEach((t, j) => { t.order = j + 1; }));
  /* Nothing to mirror any more: the ceiling and the two rates are held on the
     currency row itself. All that is left is to clear what the flags rule out,
     so a row never carries a price the product cannot charge. */
  (d.currencies || []).forEach(c => {
    /* No typed credit rate exists any more, and the type is not asked for:
       it is whatever the chosen definition is, written here so the column
       the model defines is still populated. */
    c.creditRate = '';
    c.creditType = c.creditRefId ? btRateKind(c.creditRefId) : 'fixed';
    if (!d.acc.overdraftAllowed) c.maxOverdraft = '';
    c.debitRate = ''; c.excessRate = '';          /* never typed any more */
    if (!d.acc.debitInterest) { c.debitRefId = ''; c.excessRefId = ''; }
    else if (!d.acc.overdraftAllowed) c.debitRefId = '';
    if (d.accountType === 'current') { c.hasChart = false; c.tiers = []; }
    c.maxBalance = ''; c.defDeposit = ''; c.defTermM = ''; c.defTermD = '';
  });

  const list = btProducts();
  if (d.id) {
    const i = list.findIndex(p => String(p.id) === String(d.id));
    // Merge rather than replace: the other front end may hold fields this form
    // does not manage, and they must survive a save here.
    if (i >= 0) list[i] = Object.assign({}, list[i], d);
  } else {
    d.id = list.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1;
    d.audit = { createdAt: btStamp(), createdBy:'s.stanic', updatedAt:'—', updatedBy:'—' };
    list.push(d);
  }
  if (d.id && d.audit) { d.audit.updatedAt = btStamp(); d.audit.updatedBy = 's.stanic'; }
  btSave(BT_PROD_KEY, list);
  const back = btProdParent();
  BT.prodDraft = null; BT.ccyIdx = null;
  BT.section = back;
  btRender();
  btToast('Product saved');
}

/* ── view table ──────────────────────────────────────────────────────────── */

/* The guided catalog. The list is the same one; only the mode the rows open
   in differs, so the two entries are two ways in rather than two catalogs. */
function btViewProductsGuided() { BT.prodMode = 'guided'; return btViewProducts(); }

const BT_VIEWS = {
  'bt-accdetail': btViewAccDetail,
  'bt-products':     btViewProducts,
  'bt-products-g':   btViewProductsGuided,
  'bt-accounts':     btViewAccounts,
  'bt-cust-list':    btViewCustomers,
  'bt-cust-detail':  btViewCustDetail,
  'bt-jobs-cat':     btViewJobsCat,
  'bt-jobs-sched':   btViewSched,
  'bt-jobs-run':     btViewManual,
  'bt-jobs-recent':  btViewRuns,
  'bt-run-detail':   btViewRunDetail,
  'bt-gs-org':       btViewOrgs,
  'bt-gs-org-form':  btViewOrgForm,
  'bt-gs-ccy':       btViewCcys,
  'bt-gs-ccy-form':  btViewCcyForm,
  'bt-ls-params':    btViewParams,
  'bt-open2':        btViewOpening,
  'bt-loancat':      btViewRefList,
  'bt-loancat-form': btViewRefForm,
  'bt-loanpurp':     btViewRefList,
  'bt-loanpurp-form':btViewRefForm,
  'bt-prod-form':    btViewProductForm
};

/* ── exports ─────────────────────────────────────────────────────────────── */

window.openBancatola  = btOpen;
window.closeBancatola = btClose;

})();
