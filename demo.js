/*
 * Demo mode for Orbit (index.html?demo=1): for presentations.
 *
 *  - Signs in as the Admin view on its own, no username needed.
 *  - Every Power Automate call is answered here with made-up sample data
 *    (fictional moderators, participants and bookings), so nothing is read
 *    from or written to SharePoint/Excel and no email is sent.
 *  - Storage is kept in memory for this tab, so the demo never touches the
 *    real app's saved data on the same site.
 *
 * Must load before the app's own script. Without ?demo=1 it does nothing.
 */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search).get('demo');
  var KEY = 'orbit-demo';
  try {
    if (q === '1') sessionStorage.setItem(KEY, '1');
    if (q === '0') sessionStorage.removeItem(KEY);
  } catch (e) {}
  var on = q === '1';
  try { on = on || sessionStorage.getItem(KEY) === '1'; } catch (e) {}
  if (!on) return;
  window.ORBIT_DEMO = true;

  /* ---------- In-memory storage (never the real app's) ---------- */
  function MemStorage() { this._m = new Map(); }
  MemStorage.prototype = {
    get length() { return this._m.size; },
    key: function (i) { return Array.from(this._m.keys())[i] || null; },
    getItem: function (k) { return this._m.has(String(k)) ? this._m.get(String(k)) : null; },
    setItem: function (k, v) { this._m.set(String(k), String(v)); },
    removeItem: function (k) { this._m.delete(String(k)); },
    clear: function () { this._m.clear(); },
  };
  try { Object.defineProperty(window, 'localStorage', { value: new MemStorage(), configurable: true }); } catch (e) {}

  /* ---------- Sample data ---------- */
  var seed = 20260601;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function clock(min) { var h = Math.floor(min / 60), m = min % 60, ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + (m ? ':' + pad(m) : '') + ' ' + ap; }

  var MOD_NAMES = [
    ['Avery', 'Collins'], ['Jordan', 'Hayes'], ['Riley', 'Morgan'], ['Casey', 'Bennett'],
    ['Taylor', 'Price'], ['Morgan', 'Reed'], ['Quinn', 'Foster'], ['Drew', 'Sullivan'],
    ['Skyler', 'Ward'], ['Jamie', 'Brooks'], ['Reese', 'Carter'], ['Emerson', 'Gray'],
  ];
  var moderators = MOD_NAMES.map(function (n, i) {
    return {
      orbitLoginId: n[0] + '-Orbit' + (i + 1),
      firstName: n[0], lastName: n[1],
      phoneNumber: '(425) 555-01' + pad(i + 10),
      centificEmail: n[0].toLowerCase() + '.' + n[1].toLowerCase() + '@example.com',
      LoginRole: 'Mod',
    };
  });
  var TEAMS = [
    { id: 1, name: 'Team Redmond', mods: [0, 1, 2] },
    { id: 2, name: 'Team Bellevue', mods: [3, 4, 5] },
    { id: 3, name: 'Team Kirkland', mods: [6, 7, 8] },
    { id: 4, name: 'Team Seattle', mods: [9, 10, 11] },
  ];
  var FIRST = ['Alex', 'Sam', 'Chris', 'Pat', 'Robin', 'Jesse', 'Kim', 'Lee', 'Dana', 'Terry', 'Jordan', 'Casey', 'Morgan', 'Shawn', 'Kerry', 'Ari', 'Blake', 'Cameron', 'Devon', 'Elliot'];
  var LAST = ['Smith', 'Lee', 'Garcia', 'Nguyen', 'Patel', 'Kim', 'Lopez', 'Clark', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Green', 'Baker', 'Adams', 'Nelson', 'Hill', 'Rivera', 'Campbell'];
  var CITIES = [['Redmond', '98052'], ['Bellevue', '98004'], ['Kirkland', '98033'], ['Seattle', '98101'], ['Bothell', '98011'], ['Issaquah', '98027']];
  var participants = [];
  for (var p = 0; p < 140; p++) {
    var c = pick(CITIES);
    participants.push({
      orbitLoginId: 'P' + (10400 + p),
      firstName: pick(FIRST), lastName: pick(LAST),
      email: 'participant' + (p + 1) + '@example.com',
      phoneNumber: '(206) 555-' + String(1000 + p),
      address: (100 + Math.floor(rnd() * 9800)) + ' Sample St, ' + c[0] + ', WA',
      state: 'WA', zipCode: c[1],
      status: p < 120 ? 'Active' : 'New',
    });
  }

  // Bookings: five weeks back (mostly completed) and two weeks ahead (booked).
  var rows = [];
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var n = 0;
  for (var day = -35; day <= 14; day++) {
    var d = new Date(today.getTime() + day * 864e5);
    var dow = d.getDay();
    if (dow === 0) continue;
    var perDay = dow === 6 ? 2 : 3 + Math.floor(rnd() * 3);
    for (var k = 0; k < perDay; k++) {
      var team = TEAMS[(n + k) % TEAMS.length];
      var start = [9 * 60, 11 * 60, 13 * 60 + 30, 16 * 60, 18 * 60][k % 5];
      var part = participants[n % participants.length];
      var status = day < 0 ? (rnd() < 0.08 ? 'Cancelled' : 'Completed') : day === 0 ? (start < 13 * 60 ? 'Completed' : 'Notified') : (rnd() < 0.6 ? 'Booked' : 'Notified');
      var active = new Date(d.getTime() + (start + 150) * 6e4).toISOString();
      team.mods.slice(0, 2).forEach(function (mi) {
        var m = moderators[mi];
        rows.push({
          assignmentId: 'demo-asgn-' + n,
          assignedDate: ymd(d) + ' ' + clock(start) + ' – ' + clock(start + 120),
          teamId: team.id, team: team.name,
          orbitLoginId: m.orbitLoginId, firstName: m.firstName, lastName: m.lastName,
          phoneNumber: m.phoneNumber, centificEmail: m.centificEmail,
          participantOrbitId: part.orbitLoginId,
          assignedTo: part.firstName + ' ' + part.lastName,
          address: part.address, phonenumber: part.phoneNumber,
          participantEmail: part.email, participantState: 'WA', participantZipCode: part.zipCode,
          status: status, comment: '', lastActive: active,
        });
      });
      n++;
    }
  }

  /* ---------- Answer Power Automate locally ---------- */
  var FLOWS = {
    acc0b1c2810e454593fe42431c3cc207: function () { return moderators; },        // Moderators
    '4b5a0dc8941740a8990406a808240b07': function () { return participants; },   // Participants
    '007ccc87394e486893f6ea13a9f5769a': function () { return rows; },           // Assignment Read
  };
  function flowId(url) { var m = /workflows\/([0-9a-f]{32})/i.exec(url); return m ? m[1].toLowerCase() : ''; }
  function answer(url) {
    var f = FLOWS[flowId(url)];
    return new Response(JSON.stringify({ value: f ? f() : [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = String((input && input.url) || input || '');
    if (/powerplatform\.com|powerautomate|logic\.azure\.com|lakitu\./i.test(url)) {
      return new Promise(function (res) { setTimeout(function () { res(answer(url)); }, 180); });
    }
    return realFetch(input, init);
  };
  if (navigator.sendBeacon) {
    var realBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (url, data) { return /powerplatform\.com/i.test(String(url)) ? true : realBeacon(url, data); };
  }

  /* ---------- Sign straight in as the Admin view ---------- */
  function autoLogin() {
    var input = document.getElementById('loginUsername');
    if (!input || typeof window.doLogin !== 'function') return setTimeout(autoLogin, 50);
    input.value = 'Admin-orbit';
    window.doLogin();
    refreshOverview(0);
  }
  // The Overview paints before the sample data lands; repaint its numbers once everything is in.
  function refreshOverview(tries) {
    var s = typeof adminState !== 'undefined' ? adminState : null; // app global (let), not on window
    var ready = s && s.moderators && s.moderators.length && s.participants && s.participants.length && s.assignments && s.assignments.length;
    if (ready && typeof window.updateOverviewMetrics === 'function') {
      if (document.querySelector('.ov-stat-tile')) window.updateOverviewMetrics();
      return;
    }
    if (tries < 100) setTimeout(function () { refreshOverview(tries + 1); }, 100);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(autoLogin, 0); });
  else setTimeout(autoLogin, 0);
})();
