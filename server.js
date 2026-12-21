'use strict';
/* PLAYZONE - ملف واحد: سيرفر + قاعدة بيانات + واجهة */
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const { Server } = require('socket.io');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const INDEX = "<!DOCTYPE html>\n<html lang=\"ar\" dir=\"rtl\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>PLAYZONE \u2013 \u0639\u0627\u0644\u0645 \u0627\u0644\u062a\u062d\u062f\u064a\u0627\u062a</title>\n<meta name=\"description\" content=\"\u0645\u0646\u0635\u0629 \u0623\u0644\u0639\u0627\u0628 \u0623\u0648\u0646\u0644\u0627\u064a\u0646 \u062c\u0645\u0627\u0639\u064a\u0629: \u063a\u0631\u0641\u060c \u0623\u0635\u062f\u0642\u0627\u0621\u060c \u062a\u0631\u062a\u064a\u0628\u060c \u062a\u062d\u062f\u064a\u0627\u062a \u064a\u0648\u0645\u064a\u0629.\">\n<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 64 64%27%3E%3Crect width=%2764%27 height=%2764%27 rx=%2714%27 fill=%27%237c5cff%27/%3E%3Ctext x=%2732%27 y=%2744%27 font-size=%2734%27 text-anchor=%27middle%27%3E%F0%9F%8E%AE%3C/text%3E%3C/svg%3E\">\n<link rel=\"stylesheet\" href=\"/css/pz.css\">\n</head>\n<body>\n<header class=\"top\">\n  <div class=\"wrap top-in\">\n    <a class=\"logo\" href=\"#/\"><i>\ud83c\udfae</i><b>PLAYZONE</b></a>\n    <nav class=\"main\" id=\"nav\">\n      <a href=\"#/\" data-r=\"/\">\u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629</a>\n      <a href=\"#/games\" data-r=\"/games\">\u0627\u0644\u0623\u0644\u0639\u0627\u0628</a>\n      <a href=\"#/leaderboard\" data-r=\"/leaderboard\">\u0627\u0644\u062a\u0631\u062a\u064a\u0628</a>\n      <a href=\"#/friends\" data-r=\"/friends\">\u0627\u0644\u0623\u0635\u062f\u0642\u0627\u0621</a>\n      <a href=\"#/profile\" data-r=\"/profile\">\u062d\u0633\u0627\u0628\u064a</a>\n      <a href=\"#/settings\" data-r=\"/settings\">\u0627\u0644\u0625\u0639\u062f\u0627\u062f\u0627\u062a</a>\n    </nav>\n    <div class=\"user-chip\" id=\"userChip\"></div>\n  </div>\n</header>\n\n<main class=\"wrap\" id=\"app\"></main>\n<div class=\"foot\">PLAYZONE \u2014 \u0646\u0633\u062e\u0629 1.0 \u00b7 \u0627\u0644\u0639\u0628 \u0645\u0639 \u0623\u0635\u062d\u0627\u0628\u0643 \u0623\u0648\u0646\u0644\u0627\u064a\u0646</div>\n<div class=\"toast\" id=\"toast\"></div>\n<script src=\"/socket.io/socket.io.js\"></script>\n<script src=\"/js/app.js\"></script>\n</body>\n</html>\n";
const CSS = ":root{\n  --bg:#0b0d18;--card:#161b33;--line:#252c4d;\n  --ink:#eef1ff;--muted:#9aa4c7;--p:#7c5cff;--p2:#22d3ee;--ok:#37d399;--bad:#ff5d7a;\n}\n*{box-sizing:border-box}\nbody{margin:0;background:\n  radial-gradient(900px 500px at 85% -10%,rgba(124,92,255,.25),transparent 60%),\n  radial-gradient(700px 400px at 0% 100%,rgba(34,211,238,.15),transparent 55%),var(--bg);\n  color:var(--ink);font:400 15px/1.7 system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;min-height:100vh}\na{color:inherit;text-decoration:none}\nbutton{font:inherit;cursor:pointer}\n.hidden{display:none !important}\n.wrap{max-width:1120px;margin:0 auto;padding:0 18px}\nheader.top{position:sticky;top:0;z-index:50;backdrop-filter:blur(14px);background:rgba(11,13,24,.75);border-bottom:1px solid var(--line)}\n.top-in{display:flex;align-items:center;gap:18px;height:64px}\n.logo{display:flex;align-items:center;gap:9px;font-weight:800;font-size:1.15rem}\n.logo b{background:linear-gradient(135deg,var(--p),var(--p2));-webkit-background-clip:text;background-clip:text;color:transparent}\n.logo i{width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,var(--p),var(--p2));display:grid;place-items:center;font-style:normal}\nnav.main{display:flex;gap:4px;margin-inline-start:10px;flex-wrap:wrap}\nnav.main a{padding:8px 12px;border-radius:10px;color:var(--muted);font-weight:600;font-size:.92rem}\nnav.main a:hover,nav.main a.on{background:rgba(124,92,255,.16);color:#fff}\n.user-chip{margin-inline-start:auto;display:flex;align-items:center;gap:10px}\n.av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:linear-gradient(135deg,var(--p),var(--p2));color:#0b0d18}\n.btn{padding:11px 18px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-weight:700}\n.btn.main{background:linear-gradient(135deg,var(--p),var(--p2));border:0;color:#0b0d18}\n.btn.sm{padding:7px 12px;font-size:.85rem}\n.btn.ghost{background:transparent}\n.btn:disabled{opacity:.5;cursor:default}\n.hero{padding:46px 0 26px;text-align:center}\n.hero h1{font-size:clamp(1.8rem,4vw,2.8rem);margin:0 0 10px}\n.hero p{color:var(--muted);max-width:52ch;margin:0 auto 22px}\n.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:26px 0}\n.stat{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;text-align:center}\n.stat b{display:block;font-size:1.4rem;background:linear-gradient(135deg,var(--p),var(--p2));-webkit-background-clip:text;background-clip:text;color:transparent}\n.stat span{font-size:.8rem;color:var(--muted)}\nh2.sec{font-size:1.2rem;margin:30px 0 14px;display:flex;align-items:center;gap:8px}\nh2.sec:before{content:'';width:4px;height:18px;border-radius:4px;background:linear-gradient(180deg,var(--p),var(--p2))}\n.games{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}\n.gcard{position:relative;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;overflow:hidden;transition:.25s;cursor:pointer}\n.gcard:hover{transform:translateY(-4px);border-color:rgba(124,92,255,.6);box-shadow:0 16px 40px rgba(0,0,0,.35)}\n.gcard .ico{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:1.4rem;background:rgba(124,92,255,.18);margin-bottom:12px}\n.gcard h3{margin:0 0 4px;font-size:1.02rem}\n.gcard p{margin:0;color:var(--muted);font-size:.85rem}\n.gcard .tag{position:absolute;top:14px;inset-inline-end:14px;font-size:.7rem;padding:3px 9px;border-radius:999px;background:rgba(34,211,238,.16);color:var(--p2);font-weight:700}\n.panel{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px}\n.grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}\n.field{margin-bottom:12px}\n.field label{display:block;font-size:.85rem;color:var(--muted);margin-bottom:6px;font-weight:600}\ninput,select,textarea{width:100%;padding:11px 14px;border-radius:12px;border:1px solid var(--line);background:#0f1428;color:var(--ink);font:inherit}\ninput:focus,select:focus,textarea:focus{outline:none;border-color:var(--p)}\n.msg{font-size:.85rem;color:var(--bad);min-height:20px}\n.ok{color:var(--ok)}\ntable{width:100%;border-collapse:collapse}\nth,td{padding:10px;border-bottom:1px solid var(--line);text-align:start;font-size:.9rem}\nth{color:var(--muted);font-size:.78rem}\n.tabs{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}\n.tabs button{padding:7px 14px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--muted);font-weight:600;font-size:.85rem}\n.tabs button.on{background:rgba(124,92,255,.2);color:#fff;border-color:var(--p)}\n.room-code{font-size:2rem;font-weight:800;letter-spacing:.3em;text-align:center;margin:10px 0}\n.plist{display:grid;gap:8px}\n.pl{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#121730}\n.pl .sc{margin-inline-start:auto;font-weight:800;color:var(--p2)}\n.arena{background:#0a0e1c;border:1px solid var(--line);border-radius:18px;padding:18px;min-height:320px}\n.qtext{font-size:1.15rem;font-weight:800;text-align:center;margin:8px 0 16px}\n.colors{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}\n.colorbtn{height:84px;border-radius:16px;border:2px solid transparent;font-weight:800;color:#0b0d18;font-size:1rem}\n.colorbtn.sel{border-color:#fff}\n.opts{display:grid;gap:10px}\n.opt{padding:13px 16px;border-radius:14px;border:1px solid var(--line);background:#121730;text-align:start;color:var(--ink);font-weight:600}\n.opt.right{border-color:var(--ok);background:rgba(55,211,153,.14)}\n.opt.wrong{border-color:var(--bad);background:rgba(255,93,122,.12)}\n.board{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:320px;margin:0 auto}\n.cell{aspect-ratio:1;border-radius:12px;border:1px solid var(--line);background:#121730;font-size:2rem;font-weight:800;display:grid;place-items:center;color:var(--p2)}\n.mem{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-width:420px;margin:0 auto}\n.cardm{aspect-ratio:1;border-radius:12px;border:1px solid var(--line);background:#121730;display:grid;place-items:center;font-size:1.6rem}\n.cardm.open{background:#1b2246}\n.cardm.done{background:rgba(55,211,153,.16);border-color:var(--ok)}\n.timer{height:6px;border-radius:6px;background:var(--line);overflow:hidden;margin-bottom:14px}\n.timer i{display:block;height:100%;background:linear-gradient(90deg,var(--p),var(--p2));width:100%;transition:width .25s linear}\n.chat{max-height:160px;overflow:auto;font-size:.85rem;color:var(--muted);margin-top:10px}\ncanvas.draw{width:100%;height:300px;background:#fff;border-radius:14px;touch-action:none}\n.badge{display:inline-block;padding:3px 9px;border-radius:999px;font-size:.72rem;font-weight:700;background:rgba(124,92,255,.18);color:#c9c0ff;margin:2px}\n.toast{position:fixed;inset-inline:0;bottom:18px;margin:auto;width:max-content;max-width:90vw;background:#1b2140;border:1px solid var(--line);padding:11px 18px;border-radius:12px;font-size:.88rem;opacity:0;transition:.3s;z-index:99;pointer-events:none}\n.toast.show{opacity:1}\n.foot{color:var(--muted);font-size:.82rem;text-align:center;padding:30px 0}\n@media(max-width:760px){nav.main{display:none}.stats{grid-template-columns:1fr 1fr}.grid2{grid-template-columns:1fr}.top-in{height:58px}}\n";
const CLIENT = "'use strict';\nconst $ = (s, r = document) => r.querySelector(s);\nconst app = $('#app');\nconst S = { me: null, ach: [], history: [], socket: null, room: null, game: null, lbPeriod: 'all' };\n\nconst GAMES = {\n  color:  { ico: '\ud83c\udfa8', name: '\u0633\u0628\u0627\u0642 \u0627\u0644\u0623\u0644\u0648\u0627\u0646', desc: '\u0627\u062e\u062a\u0631 \u0627\u0644\u0644\u0648\u0646 \u0627\u0644\u0635\u062d\u064a\u062d \u0642\u0628\u0644 \u0627\u0644\u062c\u0645\u064a\u0639', tag: '\u0633\u0631\u064a\u0639' },\n  trivia: { ico: '\ud83e\udde0', name: '\u062a\u062d\u062f\u064a \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062a', desc: '\u0623\u0633\u0626\u0644\u0629 \u0639\u0631\u0628\u064a\u0629 \u0645\u062a\u0646\u0648\u0639\u0629 \u0628\u0646\u0642\u0627\u0637 \u0648\u0648\u0642\u062a', tag: '\u0645\u0628\u0627\u0634\u0631' },\n  xo:     { ico: '\u2b55', name: '\u0625\u0643\u0633 \u0623\u0648', desc: '\u0644\u0627\u0639\u0628\u064a\u0646 \u0648\u062c\u0647 \u0644\u0648\u062c\u0647 \u0639\u0644\u0649 \u0627\u0644\u0634\u0628\u0643\u0629', tag: '\u0644\u0627\u0639\u0628\u064a\u0646' },\n  memory: { ico: '\ud83c\udccf', name: '\u0644\u0639\u0628\u0629 \u0627\u0644\u0630\u0627\u0643\u0631\u0629', desc: '\u0627\u0642\u0644\u0628 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062a \u0648\u0637\u0627\u0628\u0642 \u0627\u0644\u0623\u0632\u0648\u0627\u062c', tag: '\u062a\u0631\u0643\u064a\u0632' },\n  draw:   { ico: '\ud83d\udd8c\ufe0f', name: '\u0627\u0631\u0633\u0645 \u0648\u062e\u0645\u0651\u0646', desc: '\u0627\u0631\u0633\u0645 \u0627\u0644\u0643\u0644\u0645\u0629 \u0648\u062e\u0644\u064a \u0623\u0635\u062d\u0627\u0628\u0643 \u064a\u062e\u0645\u0646\u0648\u0627', tag: '\u062c\u0645\u0627\u0639\u064a' }\n};\n\nfunction esc(s) { return String(s == null ? '' : s).replace(/[&<>\"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;' }[c])); }\nfunction toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2600); }\nasync function api(path, opts = {}) {\n  const r = await fetch(path, { headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', ...opts });\n  let d = {}; try { d = await r.json(); } catch (e) {}\n  if (!r.ok) throw new Error(d.error || '\u062d\u062f\u062b \u062e\u0637\u0623');\n  return d;\n}\nfunction go(h) { location.hash = h; }\n\n/* ---------- \u0627\u0644\u0647\u064a\u062f\u0631 ---------- */\nfunction paintChip() {\n  const c = $('#userChip');\n  if (S.me) {\n    c.innerHTML = `<a class=\"av\" href=\"#/profile\" title=\"${esc(S.me.username)}\">${esc(S.me.username[0].toUpperCase())}</a>\n      <span style=\"font-weight:700;font-size:.9rem\">${esc(S.me.username)}</span>\n      <span class=\"badge\">\u0645\u0633\u062a\u0648\u0649 ${S.me.level}</span>\n      ${S.me.is_admin ? '<a class=\"btn sm ghost\" href=\"#/admin\">\u0627\u0644\u0625\u062f\u0627\u0631\u0629</a>' : ''}\n      <button class=\"btn sm ghost\" id=\"logoutBtn\">\u062e\u0631\u0648\u062c</button>`;\n    $('#logoutBtn').onclick = async () => { await api('/api/logout', { method: 'POST' }); S.me = null; paintChip(); go('#/'); render(); };\n  } else {\n    c.innerHTML = `<a class=\"btn sm\" href=\"#/login\">\u062f\u062e\u0648\u0644</a><a class=\"btn sm main\" href=\"#/register\">\u062d\u0633\u0627\u0628 \u062c\u062f\u064a\u062f</a>`;\n  }\n}\n\n/* ---------- \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629 ---------- */\nasync function viewHome() {\n  app.innerHTML = `\n    <section class=\"hero\">\n      <h1>\u0627\u0644\u0639\u0628 \u0645\u0639 \u0623\u0635\u062d\u0627\u0628\u0643\u060c <span style=\"background:linear-gradient(135deg,var(--p),var(--p2));-webkit-background-clip:text;background-clip:text;color:transparent\">\u0628\u0646\u0641\u0633 \u0627\u0644\u0644\u062d\u0638\u0629</span></h1>\n      <p>\u0627\u0639\u0645\u0644 \u063a\u0631\u0641\u0629\u060c \u0627\u0628\u0639\u062a \u0627\u0644\u0643\u0648\u062f \u0644\u0635\u0627\u062d\u0628\u0643\u060c \u0648\u0627\u0644\u0639\u0628\u0648\u0627 \u062e\u0645\u0633 \u0623\u0644\u0639\u0627\u0628 \u062c\u0645\u0627\u0639\u064a\u0629. \u062d\u0633\u0627\u0628\u060c \u0646\u0642\u0627\u0637\u060c \u0645\u0633\u062a\u0648\u064a\u0627\u062a\u060c \u062a\u0631\u062a\u064a\u0628\u060c \u0648\u062a\u062d\u062f\u064a\u0627\u062a \u064a\u0648\u0645\u064a\u0629.</p>\n      <div style=\"display:flex;gap:10px;justify-content:center;flex-wrap:wrap\">\n        <a class=\"btn main\" href=\"#/games\">\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628</a>\n        <a class=\"btn\" href=\"#/leaderboard\">\u0634\u0648\u0641 \u0627\u0644\u062a\u0631\u062a\u064a\u0628</a>\n      </div>\n    </section>\n    <div class=\"stats\" id=\"hstats\">\n      <div class=\"stat\"><b>\u2014</b><span>\u0645\u062a\u0635\u0644 \u0627\u0644\u0622\u0646</span></div>\n      <div class=\"stat\"><b>\u2014</b><span>\u063a\u0631\u0641 \u0645\u0641\u062a\u0648\u062d\u0629</span></div>\n      <div class=\"stat\"><b>\u2014</b><span>\u0644\u0627\u0639\u0628\u064a\u0646</span></div>\n      <div class=\"stat\"><b>\u2014</b><span>\u0645\u0628\u0627\u0631\u064a\u0627\u062a</span></div>\n    </div>\n    <h2 class=\"sec\">\u0627\u0644\u0623\u0644\u0639\u0627\u0628</h2>\n    <div class=\"games\">${Object.entries(GAMES).map(([k, g]) => `\n      <div class=\"gcard\" onclick=\"location.hash='#/play/${k}'\">\n        <span class=\"tag\">${g.tag}</span>\n        <div class=\"ico\">${g.ico}</div>\n        <h3>${g.name}</h3><p>${g.desc}</p>\n      </div>`).join('')}</div>\n    <h2 class=\"sec\">\u062a\u062d\u062f\u064a\u0627\u062a \u0627\u0644\u064a\u0648\u0645</h2>\n    <div class=\"grid2\">\n      <div class=\"panel\"><b>\ud83c\udfaf \u0627\u0644\u0639\u0628 3 \u0645\u0628\u0627\u0631\u064a\u0627\u062a</b><p style=\"color:var(--muted);font-size:.88rem;margin:6px 0 0\">\u0645\u0643\u0627\u0641\u0623\u0629 150 XP</p></div>\n      <div class=\"panel\"><b>\ud83d\udd25 \u0627\u0643\u0633\u0628 \u0645\u0628\u0627\u0631\u0627\u0629 \u0648\u0627\u062d\u062f\u0629</b><p style=\"color:var(--muted);font-size:.88rem;margin:6px 0 0\">\u0645\u0643\u0627\u0641\u0623\u0629 100 XP</p></div>\n    </div>`;\n  try {\n    const s = await api('/api/stats');\n    const b = app.querySelectorAll('#hstats b');\n    b[0].textContent = s.online; b[1].textContent = s.rooms; b[2].textContent = s.players; b[3].textContent = s.matches;\n  } catch (e) {}\n}\n\n/* ---------- \u062f\u062e\u0648\u0644 / \u062a\u0633\u062c\u064a\u0644 ---------- */\nfunction viewLogin() {\n  app.innerHTML = `<div style=\"max-width:430px;margin:40px auto\"><div class=\"panel\">\n    <h2 style=\"margin:0 0 16px\">\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644</h2>\n    <div class=\"field\"><label>\u0627\u0644\u0628\u0631\u064a\u062f \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a</label><input id=\"em\" type=\"email\" autocomplete=\"email\"></div>\n    <div class=\"field\"><label>\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631</label><input id=\"pw\" type=\"password\" autocomplete=\"current-password\"></div>\n    <div class=\"msg\" id=\"m\"></div>\n    <button class=\"btn main\" style=\"width:100%\" id=\"sub\">\u062f\u062e\u0648\u0644</button>\n    <p style=\"text-align:center;color:var(--muted);font-size:.88rem;margin:14px 0 0\">\u0645\u0627 \u0639\u0646\u062f\u0643 \u062d\u0633\u0627\u0628\u061f <a href=\"#/register\" style=\"color:var(--p2)\">\u0633\u062c\u0651\u0644 \u0627\u0644\u0622\u0646</a></p>\n  </div></div>`;\n  $('#sub').onclick = async () => {\n    try {\n      const d = await api('/api/login', { method: 'POST', body: JSON.stringify({ email: $('#em').value.trim(), password: $('#pw').value }) });\n      S.me = d.user; paintChip(); connect(); toast('\u0623\u0647\u0644\u0627\u064b ' + d.user.username); go('#/'); render();\n    } catch (e) { $('#m').textContent = e.message; }\n  };\n  $('#pw').onkeydown = e => { if (e.key === 'Enter') $('#sub').click(); };\n}\n\nfunction viewRegister() {\n  app.innerHTML = `<div style=\"max-width:430px;margin:40px auto\"><div class=\"panel\">\n    <h2 style=\"margin:0 0 16px\">\u062d\u0633\u0627\u0628 \u062c\u062f\u064a\u062f</h2>\n    <div class=\"field\"><label>\u0627\u0633\u0645 \u0627\u0644\u0644\u0627\u0639\u0628</label><input id=\"un\" autocomplete=\"username\"></div>\n    <div class=\"field\"><label>\u0627\u0644\u0628\u0631\u064a\u062f \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a</label><input id=\"em\" type=\"email\" autocomplete=\"email\"></div>\n    <div class=\"field\"><label>\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631</label><input id=\"pw\" type=\"password\" autocomplete=\"new-password\"></div>\n    <div class=\"msg\" id=\"m\"></div>\n    <button class=\"btn main\" style=\"width:100%\" id=\"sub\">\u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062d\u0633\u0627\u0628</button>\n    <p style=\"text-align:center;color:var(--muted);font-size:.88rem;margin:14px 0 0\">\u0639\u0646\u062f\u0643 \u062d\u0633\u0627\u0628\u061f <a href=\"#/login\" style=\"color:var(--p2)\">\u062f\u062e\u0648\u0644</a></p>\n  </div></div>`;\n  $('#sub').onclick = async () => {\n    try {\n      const d = await api('/api/register', { method: 'POST', body: JSON.stringify({ username: $('#un').value.trim(), email: $('#em').value.trim(), password: $('#pw').value }) });\n      S.me = d.user; paintChip(); connect(); toast('\u062a\u0645 \u0625\u0646\u0634\u0627\u0621 \u062d\u0633\u0627\u0628\u0643'); go('#/'); render();\n    } catch (e) { $('#m').textContent = e.message; }\n  };\n}\n\n/* ---------- \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0623\u0644\u0639\u0627\u0628 ---------- */\nasync function viewGames() {\n  app.innerHTML = `<h2 class=\"sec\">\u0627\u062e\u062a\u0631 \u0644\u0639\u0628\u0629</h2>\n    <div class=\"games\">${Object.entries(GAMES).map(([k, g]) => `\n      <div class=\"gcard\" onclick=\"location.hash='#/play/${k}'\">\n        <span class=\"tag\">${g.tag}</span><div class=\"ico\">${g.ico}</div>\n        <h3>${g.name}</h3><p>${g.desc}</p>\n      </div>`).join('')}</div>\n    <h2 class=\"sec\">\u063a\u0631\u0641 \u0645\u0641\u062a\u0648\u062d\u0629 \u0627\u0644\u0622\u0646</h2>\n    <div id=\"roomsBox\" class=\"panel\"><span style=\"color:var(--muted)\">\u062c\u0627\u0631\u064a \u0627\u0644\u062a\u062d\u0645\u064a\u0644\u2026</span></div>`;\n  try {\n    const d = await api('/api/rooms');\n    const box = $('#roomsBox');\n    box.innerHTML = d.list.length ? d.list.map(r => `\n      <div class=\"pl\" style=\"margin-bottom:8px\">\n        <span>${GAMES[r.game] ? GAMES[r.game].ico : '\ud83c\udfae'} ${GAMES[r.game] ? GAMES[r.game].name : r.game}</span>\n        <span style=\"color:var(--muted);font-size:.85rem\">${r.players} \u0644\u0627\u0639\u0628</span>\n        <span class=\"sc\">${esc(r.code)}</span>\n      </div>`).join('') : '<span style=\"color:var(--muted)\">\u0645\u0627 \u0641\u064a \u063a\u0631\u0641 \u0645\u0641\u062a\u0648\u062d\u0629. \u0627\u0639\u0645\u0644 \u063a\u0631\u0641\u0629 \u062c\u062f\u064a\u062f\u0629 \u0648\u0627\u0628\u0639\u062a \u0627\u0644\u0643\u0648\u062f \u0644\u0623\u0635\u062d\u0627\u0628\u0643.</span>';\n  } catch (e) { $('#roomsBox').textContent = e.message; }\n}\n\n/* ---------- \u0627\u0644\u0633\u0648\u0643\u064a\u062a ---------- */\nfunction connect() {\n  if (!S.me || S.socket) return;\n  const sock = io({ withCredentials: true });\n  S.socket = sock;\n  sock.on('room:update', r => { S.room = r; if (location.hash.startsWith('#/room')) paintRoom(r); });\n  sock.on('game:state', st => { S.game = st; paintGame(st); });\n  sock.on('game:end', e => paintEnd(e));\n  sock.on('room:error', m => toast(m));\n  sock.on('draw:clear', () => clearCanvas());\n  sock.on('draw:stroke', s => drawStroke(s));\n  sock.on('draw:word', d => { if (S.me && d && S.game && d.drawer === undefined) {} S.word = d.word; paintGame(S.game); });\n  sock.on('draw:reveal', d => { toast('\u0627\u0644\u0643\u0644\u0645\u0629 \u0643\u0627\u0646\u062a: ' + d.word); S.word = null; });\n  sock.on('draw:chat', c => addChat(c));\n  sock.on('connect_error', () => toast('\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u0627\u0644\u0633\u064a\u0631\u0641\u0631'));\n}\n\n/* ---------- \u0635\u0641\u062d\u0629 \u0627\u0644\u0644\u0639\u0628\u0629 ---------- */\nfunction viewPlay(key) {\n  const g = GAMES[key]; if (!g) return go('#/games');\n  if (!S.me) { go('#/login'); return; }\n  app.innerHTML = `<div class=\"grid2\">\n    <div class=\"panel\">\n      <div class=\"ico\" style=\"width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:1.4rem;background:rgba(124,92,255,.18);margin-bottom:10px\">${g.ico}</div>\n      <h2 style=\"margin:0 0 6px\">${g.name}</h2>\n      <p style=\"color:var(--muted);margin:0 0 16px\">${g.desc}</p>\n      <button class=\"btn main\" style=\"width:100%;margin-bottom:10px\" id=\"mk\">\u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629</button>\n      <label style=\"display:flex;align-items:center;gap:8px;font-size:.86rem;color:var(--muted);margin-bottom:14px\">\n        <input type=\"checkbox\" id=\"priv\" style=\"width:auto\"> \u063a\u0631\u0641\u0629 \u062e\u0627\u0635\u0629 (\u0645\u0627 \u062a\u0638\u0647\u0631 \u0628\u0627\u0644\u0642\u0627\u0626\u0645\u0629)\n      </label>\n      <div class=\"field\"><label>\u0639\u0646\u062f\u0643 \u0643\u0648\u062f\u061f \u0627\u062f\u062e\u0644 \u0627\u0644\u063a\u0631\u0641\u0629</label>\n        <div style=\"display:flex;gap:8px\"><input id=\"code\" placeholder=\"ABCD\" maxlength=\"4\" style=\"text-transform:uppercase\">\n        <button class=\"btn\" id=\"jn\">\u062f\u062e\u0648\u0644</button></div>\n      </div>\n    </div>\n    <div class=\"panel\">\n      <h3 style=\"margin:0 0 10px\">\u0643\u064a\u0641 \u062a\u0644\u0639\u0628</h3>\n      <p style=\"color:var(--muted);font-size:.9rem;margin:0\">${rules(key)}</p>\n    </div>\n  </div>`;\n  $('#mk').onclick = () => {\n    connect();\n    S.socket.emit('room:create', { game: key, isPrivate: $('#priv').checked }, r => {\n      if (!r || !r.ok) return toast('\u062a\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u063a\u0631\u0641\u0629');\n      go('#/room/' + r.code);\n    });\n  };\n  $('#jn').onclick = () => {\n    const code = $('#code').value.trim().toUpperCase();\n    if (code.length < 4) return toast('\u0627\u0644\u0643\u0648\u062f 4 \u0623\u062d\u0631\u0641');\n    connect();\n    S.socket.emit('room:join', { code }, r => {\n      if (!r || !r.ok) return toast(r ? r.error : '\u0645\u0627 \u0642\u062f\u0631\u062a \u0623\u062f\u062e\u0644');\n      go('#/room/' + r.code);\n    });\n  };\n}\n\nfunction rules(k) {\n  return {\n    color: '\u064a\u0638\u0647\u0631 \u0644\u0643 \u0627\u0633\u0645 \u0644\u0648\u0646\u060c \u0648\u0627\u0644\u0644\u0648\u0646 \u0646\u0641\u0633\u0647. \u0627\u062e\u062a\u0631 \u0627\u0644\u0644\u0648\u0646 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0628\u0633\u0631\u0639\u0629 \u2014 \u0623\u0633\u0631\u0639 \u0625\u062c\u0627\u0628\u0629 \u062a\u0627\u062e\u0630 \u0646\u0642\u0627\u0637 \u0623\u0643\u062b\u0631.',\n    trivia: '\u062e\u0645\u0633\u0629 \u0623\u0633\u0626\u0644\u0629\u060c 15 \u062b\u0627\u0646\u064a\u0629 \u0644\u0643\u0644 \u0633\u0624\u0627\u0644. \u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0635\u062d\u064a\u062d\u0629 \u062a\u0639\u0637\u064a\u0643 100 \u0646\u0642\u0637\u0629 + \u0633\u0631\u0639\u0629.',\n    xo: '\u0644\u0627\u0639\u0628\u064a\u0646 \u0641\u0642\u0637. \u0627\u0644\u0623\u0648\u0644 X \u0648\u0627\u0644\u062b\u0627\u0646\u064a O. \u062b\u0644\u0627\u062b \u0628\u0646\u0641\u0633 \u0627\u0644\u062e\u0637 = \u0641\u0648\u0632.',\n    memory: '16 \u0628\u0637\u0627\u0642\u0629\u060c 8 \u0623\u0632\u0648\u0627\u062c. \u0627\u0642\u0644\u0628 \u0628\u0637\u0627\u0642\u062a\u064a\u0646 \u0628\u0646\u0641\u0633 \u0627\u0644\u062f\u0648\u0631 \u2014 \u0627\u0644\u0632\u0648\u062c \u0627\u0644\u0635\u062d\u064a\u062d \u064a\u0628\u0642\u0649 \u0645\u0643\u0634\u0648\u0641 \u0648\u064a\u0632\u064a\u062f \u0646\u0642\u0627\u0637\u0643.',\n    draw: '\u0643\u0644 \u0644\u0627\u0639\u0628 \u064a\u0631\u0633\u0645 \u0643\u0644\u0645\u0629 \u0648\u0627\u0644\u0628\u0627\u0642\u064a \u064a\u062e\u0645\u0646\u0648\u0646 \u0628\u0627\u0644\u0634\u0627\u062a. \u0645\u0646 \u064a\u062e\u0645\u0646 \u0623\u0633\u0631\u0639 \u064a\u0627\u062e\u0630 \u0646\u0642\u0627\u0637 \u0623\u0643\u062b\u0631.'\n  }[k] || '';\n}\n\n/* ---------- \u0627\u0644\u063a\u0631\u0641\u0629 ---------- */\nfunction viewRoom(code) {\n  if (!S.me) { go('#/login'); return; }\n  connect();\n  app.innerHTML = `<div class=\"panel\" id=\"roomBox\"><span style=\"color:var(--muted)\">\u062c\u0627\u0631\u064a \u0627\u0644\u062f\u062e\u0648\u0644\u2026</span></div>`;\n  S.socket.emit('room:join', { code }, r => {\n    if (!r || !r.ok) { app.innerHTML = `<div class=\"panel\">${esc(r ? r.error : '\u0627\u0644\u063a\u0631\u0641\u0629 \u063a\u064a\u0631 \u0645\u0648\u062c\u0648\u062f\u0629')} \u00b7 <a href=\"#/games\" style=\"color:var(--p2)\">\u0627\u0631\u062c\u0639 \u0644\u0644\u0623\u0644\u0639\u0627\u0628</a></div>`; return; }\n    paintRoom(r.room);\n  });\n}\n\nfunction paintRoom(r) {\n  if (!r) return;\n  if (r.state === 'playing') { arenaEl(); return; }\n  let box = document.getElementById('roomBox');\n  if (!box) { app.innerHTML = '<div class=\"panel\" id=\"roomBox\"></div>'; box = document.getElementById('roomBox'); }\n  const isHost = S.me && r.hostId === S.me.id;\n  const me = r.players.find(p => p.id === S.me.id);\n  box.innerHTML = `\n    <div style=\"display:flex;align-items:center;gap:10px;flex-wrap:wrap\">\n      <span class=\"badge\">${GAMES[r.game] ? GAMES[r.game].ico + ' ' + GAMES[r.game].name : r.game}</span>\n      <span style=\"color:var(--muted);font-size:.85rem\">\u0643\u0648\u062f \u0627\u0644\u063a\u0631\u0641\u0629</span>\n      <b class=\"room-code\" style=\"font-size:1.5rem;margin:0\">${esc(r.code)}</b>\n      <button class=\"btn sm\" id=\"copyCode\">\u0646\u0633\u062e \u0627\u0644\u0643\u0648\u062f</button>\n      <button class=\"btn sm ghost\" style=\"margin-inline-start:auto\" id=\"leaveBtn\">\u062e\u0631\u0648\u062c \u0645\u0646 \u0627\u0644\u063a\u0631\u0641\u0629</button>\n    </div>\n    <div class=\"plist\" style=\"margin:16px 0\">\n      ${r.players.map(p => `<div class=\"pl\">\n        <span class=\"av\">${esc(p.username[0].toUpperCase())}</span>\n        <span>${esc(p.username)}${p.id === r.hostId ? ' <span class=\"badge\">\u0627\u0644\u0645\u0636\u064a\u0641</span>' : ''}</span>\n        <span class=\"sc\">${p.ready ? '\u2705 \u062c\u0627\u0647\u0632' : '\u23f3 \u064a\u0646\u062a\u0638\u0631'}</span>\n      </div>`).join('')}\n    </div>\n    <div style=\"display:flex;gap:10px;flex-wrap:wrap\">\n      <button class=\"btn ${me && me.ready ? '' : 'main'}\" id=\"readyBtn\">${me && me.ready ? '\u0623\u0644\u063a\u064a \u0627\u0644\u062c\u0627\u0647\u0632\u064a\u0629' : '\u0623\u0646\u0627 \u062c\u0627\u0647\u0632'}</button>\n      ${isHost ? `<button class=\"btn main\" id=\"startBtn\" ${r.players.length < 2 && r.game !== 'draw' ? 'disabled' : ''}>\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628\u0629</button>` : '<span style=\"color:var(--muted);font-size:.86rem;align-self:center\">\u0627\u0646\u062a\u0638\u0631 \u0627\u0644\u0645\u0636\u064a\u0641 \u064a\u0628\u062f\u0623</span>'}\n    </div>\n    <p style=\"color:var(--muted);font-size:.82rem;margin:14px 0 0\">\u0634\u0627\u0631\u0643 \u0627\u0644\u0643\u0648\u062f \u0645\u0639 \u0635\u0627\u062d\u0628\u0643 \u2014 \u064a\u0641\u062a\u062d \u0627\u0644\u0645\u0648\u0642\u0639\u060c \u064a\u062e\u062a\u0627\u0631 \u0646\u0641\u0633 \u0627\u0644\u0644\u0639\u0628\u0629\u060c \u0648\u064a\u0643\u062a\u0628 \u0627\u0644\u0643\u0648\u062f.</p>`;\n  $('#copyCode').onclick = () => { navigator.clipboard.writeText(r.code); toast('\u062a\u0645 \u0646\u0633\u062e \u0627\u0644\u0643\u0648\u062f'); };\n  $('#leaveBtn').onclick = () => { S.socket.emit('room:leave'); S.room = null; S.game = null; go('#/games'); };\n  const rb = $('#readyBtn'); if (rb) rb.onclick = () => S.socket.emit('room:ready', { ready: !(me && me.ready) });\n  const sb = $('#startBtn'); if (sb) sb.onclick = () => S.socket.emit('room:start');\n}\n\n/* ---------- \u0631\u0633\u0645 \u062d\u0627\u0644\u0629 \u0627\u0644\u0644\u0639\u0628\u0629 ---------- */\nfunction arenaEl() {\n  let a = document.getElementById('arena');\n  if (!a) { app.innerHTML = '<div class=\"arena\" id=\"arena\"></div>'; a = document.getElementById('arena'); }\n  return a;\n}\nfunction timerHtml(endsAt) { return `<div class=\"timer\"><i id=\"tbar\" style=\"width:100%\"></i></div>`; }\nfunction startTimer(endsAt, dur) {\n  clearInterval(window._tick);\n  const bar = () => document.getElementById('tbar');\n  const upd = () => {\n    const b = bar(); if (!b) return clearInterval(window._tick);\n    const left = Math.max(0, endsAt - Date.now());\n    b.style.width = Math.max(0, Math.min(100, (left / (dur || 6000)) * 100)) + '%';\n    if (left <= 0) clearInterval(window._tick);\n  };\n  upd(); window._tick = setInterval(upd, 200);\n}\n\nfunction paintGame(st) {\n  if (!st) return;\n  const a = arenaEl();\n  if (st.type === 'color') return paintColor(a, st);\n  if (st.type === 'trivia') return paintTrivia(a, st);\n  if (st.type === 'xo') return paintXO(a, st);\n  if (st.type === 'memory') return paintMemory(a, st);\n  if (st.type === 'draw') return paintDraw(a, st);\n}\n\nfunction scoresHtml(scores) {\n  if (!scores) return '';\n  return `<div class=\"plist\" style=\"margin-top:14px\">${scores.slice().sort((x, y) => y.score - x.score).map(p => `\n    <div class=\"pl\"><span class=\"av\">${esc(p.username[0].toUpperCase())}</span><span>${esc(p.username)}</span><span class=\"sc\">${p.score}</span></div>`).join('')}</div>`;\n}\n\nfunction paintColor(a, st) {\n  if (st.reveal) {\n    a.innerHTML = `<div class=\"qtext\">\u0627\u0646\u062a\u0647\u0649 \u0627\u0644\u062f\u0648\u0631 ${st.round} \u0645\u0646 ${st.rounds}</div>\n      <p style=\"text-align:center;color:var(--muted)\">\u0627\u0644\u0644\u0648\u0646 \u0627\u0644\u0635\u062d\u064a\u062d \u0643\u0627\u0646: <b style=\"color:#fff\">${esc(st.colors[st.right].name)}</b></p>\n      ${scoresHtml(st.scores)}`;\n    return;\n  }\n  a.innerHTML = `<div class=\"qtext\">\u0627\u062e\u062a\u0631 \u0627\u0644\u0644\u0648\u0646: <span style=\"color:${st.colors.find(c => c.name === st.target).hex}\">${esc(st.target)}</span></div>\n    ${timerHtml(st.endsAt)}\n    <div class=\"colors\">${st.colors.map((c, i) => `<button class=\"colorbtn\" data-i=\"${i}\" style=\"background:${c.hex}\">${esc(c.name)}</button>`).join('')}</div>\n    <p style=\"text-align:center;color:var(--muted);font-size:.82rem;margin-top:12px\">\u062f\u0648\u0631 ${st.round} \u0645\u0646 ${st.rounds}</p>`;\n  startTimer(st.endsAt, 6000);\n  a.querySelectorAll('.colorbtn').forEach(b => b.onclick = () => {\n    a.querySelectorAll('.colorbtn').forEach(x => x.classList.remove('sel'));\n    b.classList.add('sel');\n    S.socket.emit('game:action', { choice: +b.dataset.i });\n  });\n}\n\nfunction paintTrivia(a, st) {\n  if (st.reveal) {\n    a.innerHTML = `<div class=\"qtext\">\u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0635\u062d\u064a\u062d\u0629: ${esc(st.options[st.right])}</div>${scoresHtml(st.scores)}`;\n    return;\n  }\n  a.innerHTML = `<div class=\"qtext\">${esc(st.q.text)}</div>\n    <div style=\"text-align:center;margin-bottom:10px\"><span class=\"badge\">${esc(st.q.category || '\u0639\u0627\u0645')}</span>\n    <span style=\"color:var(--muted);font-size:.82rem\">\u0633\u0624\u0627\u0644 ${st.round} \u0645\u0646 ${st.rounds}</span></div>\n    ${timerHtml(st.endsAt)}\n    <div class=\"opts\">${st.q.options.map((o, i) => `<button class=\"opt\" data-i=\"${i}\">${esc(o)}</button>`).join('')}</div>`;\n  startTimer(st.endsAt, 15000);\n  a.querySelectorAll('.opt').forEach(b => b.onclick = () => {\n    a.querySelectorAll('.opt').forEach(x => x.disabled = true);\n    b.classList.add('right');\n    S.socket.emit('game:action', { choice: +b.dataset.i });\n  });\n}\n\nfunction paintXO(a, st) {\n  const mySym = S.me ? st.sym[S.me.id] : '';\n  const mine = S.me && st.turn === S.me.id;\n  const turnName = st.turn ? (st.names[st.turn] || '') : '';\n  a.innerHTML = `<div class=\"qtext\">${st.winner ? '\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629' : st.draw ? '\u062a\u0639\u0627\u062f\u0644!' : (mine ? '\u062f\u0648\u0631\u0643 \u0627\u0644\u0622\u0646' : '\u062f\u0648\u0631 ' + esc(turnName))}</div>\n    <p style=\"text-align:center;color:var(--muted);font-size:.85rem;margin:0 0 12px\">\u0623\u0646\u062a: <b style=\"color:var(--p2)\">${mySym || '\u2014'}</b></p>\n    <div class=\"board\">${st.board.map((c, i) => `<button class=\"cell\" data-i=\"${i}\">${c || ''}</button>`).join('')}</div>`;\n  a.querySelectorAll('.cell').forEach(b => b.onclick = () => {\n    if (!mine || st.board[+b.dataset.i]) return;\n    S.socket.emit('game:action', { cell: +b.dataset.i });\n  });\n}\n\nfunction paintMemory(a, st) {\n  const mine = S.me && st.turn === S.me.id;\n  a.innerHTML = `<div class=\"qtext\">${mine ? '\u062f\u0648\u0631\u0643 \u2014 \u0627\u0642\u0644\u0628 \u0628\u0637\u0627\u0642\u062a\u064a\u0646' : '\u062f\u0648\u0631 ' + esc(st.names[st.turn] || '')}</div>\n    <div class=\"mem\">${st.deck.map(c => `<button class=\"cardm ${c.done ? 'done' : c.open ? 'open' : ''}\" data-i=\"${c.i}\">${c.s || ''}</button>`).join('')}</div>\n    <p style=\"text-align:center;color:var(--muted);font-size:.85rem;margin-top:12px\">\u0623\u0632\u0648\u0627\u062c \u0645\u0643\u062a\u0634\u0641\u0629: ${st.done} / 8</p>`;\n  a.querySelectorAll('.cardm').forEach(b => b.onclick = () => {\n    if (!mine || b.classList.contains('done') || b.classList.contains('open')) return;\n    S.socket.emit('game:action', { card: +b.dataset.i });\n  });\n}\n\nlet ctx2 = null, drawing = false, lastP = null;\nfunction initCanvas() {\n  const c = document.getElementById('dcv'); if (!c) return;\n  c.width = c.clientWidth || 600; c.height = 300;\n  ctx2 = c.getContext('2d');\n  ctx2.lineWidth = 4; ctx2.lineCap = 'round'; ctx2.strokeStyle = '#111';\n  const pos = e => {\n    const r = c.getBoundingClientRect();\n    const t = e.touches ? e.touches[0] : e;\n    return { x: (t.clientX - r.left) * (c.width / r.width), y: (t.clientY - r.top) * (c.height / r.height) };\n  };\n  const down = e => { if (!isDrawer()) return; drawing = true; lastP = pos(e); e.preventDefault(); };\n  const move = e => {\n    if (!drawing || !isDrawer()) return;\n    const p = pos(e);\n    const s = { x0: lastP.x, y0: lastP.y, x1: p.x, y1: p.y, c: '#111' };\n    drawStroke(s); lastP = p;\n    S.socket.emit('game:action', { kind: 'stroke', s });\n    e.preventDefault();\n  };\n  const up = () => { drawing = false; };\n  c.addEventListener('mousedown', down); c.addEventListener('mousemove', move);\n  window.addEventListener('mouseup', up);\n  c.addEventListener('touchstart', down, { passive: false });\n  c.addEventListener('touchmove', move, { passive: false });\n  c.addEventListener('touchend', up);\n}\nfunction isDrawer() { return S.game && S.me && S.game.drawer === S.me.id; }\nfunction drawStroke(s) {\n  if (!ctx2) return;\n  ctx2.strokeStyle = s.c || '#111'; ctx2.beginPath();\n  ctx2.moveTo(s.x0, s.y0); ctx2.lineTo(s.x1, s.y1); ctx2.stroke();\n}\nfunction clearCanvas() { if (ctx2) ctx2.clearRect(0, 0, 4000, 4000); }\nfunction addChat(c) {\n  const box = document.getElementById('dchat'); if (!box) return;\n  const div = document.createElement('div');\n  div.innerHTML = `<b>${esc(c.user)}:</b> ${c.ok ? '\u2705 \u062e\u0645\u0651\u0646\u0647\u0627 \u0635\u062d!' : esc(c.text)}`;\n  if (c.ok) div.style.color = 'var(--ok)';\n  box.appendChild(div); box.scrollTop = box.scrollHeight;\n}\n\nfunction paintDraw(a, st) {\n  const drawerName = st.names[st.drawer] || '';\n  const amDrawer = S.me && st.drawer === S.me.id;\n  a.innerHTML = `<div class=\"qtext\">${amDrawer ? '\u0627\u0631\u0633\u0645: ' + esc(S.word || '...') : esc(drawerName) + ' \u064a\u0631\u0633\u0645 \u2014 \u062e\u0645\u0651\u0646 \u0628\u0627\u0644\u0634\u0627\u062a'}</div>\n    ${timerHtml(st.endsAt)}\n    <canvas class=\"draw\" id=\"dcv\"></canvas>\n    <div style=\"display:flex;gap:8px;margin-top:10px;align-items:center\">\n      ${amDrawer ? '<button class=\"btn sm\" id=\"clr\">\u0645\u0633\u062d</button>' : `\n        <input id=\"guess\" placeholder=\"\u0627\u0643\u062a\u0628 \u062a\u062e\u0645\u064a\u0646\u0643\u2026\" style=\"flex:1\">\n        <button class=\"btn sm main\" id=\"send\">\u0625\u0631\u0633\u0627\u0644</button>`}\n      <span style=\"color:var(--muted);font-size:.82rem;margin-inline-start:auto\">\u062c\u0648\u0644\u0629 ${st.round} \u0645\u0646 ${st.rounds}</span>\n    </div>\n    <div class=\"chat\" id=\"dchat\"></div>`;\n  initCanvas();\n  startTimer(st.endsAt, 60000);\n  const clr = document.getElementById('clr');\n  if (clr) clr.onclick = () => { clearCanvas(); S.socket.emit('game:action', { kind: 'clear' }); };\n  const send = document.getElementById('send');\n  if (send) send.onclick = () => {\n    const v = document.getElementById('guess').value.trim();\n    if (!v) return;\n    S.socket.emit('game:action', { kind: 'guess', text: v });\n    document.getElementById('guess').value = '';\n  };\n  const gi = document.getElementById('guess');\n  if (gi) gi.onkeydown = e => { if (e.key === 'Enter') send.click(); };\n}\n\n/* ---------- \u0646\u0647\u0627\u064a\u0629 \u0627\u0644\u0644\u0639\u0628\u0629 ---------- */\nfunction paintEnd(e) {\n  const a = arenaEl();\n  const host = S.room && S.me && S.room.hostId === S.me.id;\n  a.innerHTML = `<div class=\"qtext\">\ud83c\udfc1 \u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629</div>\n    <div class=\"plist\">${e.list.map((p, i) => `<div class=\"pl\">\n      <span class=\"av\">${esc(p.username[0].toUpperCase())}</span>\n      <span>${i === 0 ? '\ud83e\udd47 ' : i === 1 ? '\ud83e\udd48 ' : i === 2 ? '\ud83e\udd49 ' : ''}${esc(p.username)}</span>\n      <span class=\"sc\">${p.score}</span></div>`).join('')}</div>\n    <div style=\"display:flex;gap:10px;justify-content:center;margin-top:18px;flex-wrap:wrap\">\n      ${host ? '<button class=\"btn main\" id=\"again\">\u0644\u0639\u0628\u0629 \u062c\u062f\u064a\u062f\u0629</button>' : ''}\n      <a class=\"btn\" href=\"#/leaderboard\">\u0627\u0644\u062a\u0631\u062a\u064a\u0628</a>\n      <a class=\"btn ghost\" href=\"#/games\">\u063a\u0631\u0641\u0629 \u062b\u0627\u0646\u064a\u0629</a>\n    </div>`;\n  const ag = document.getElementById('again');\n  if (ag) ag.onclick = () => S.socket.emit('room:again');\n  refreshMe();\n}\n\nasync function refreshMe() {\n  try {\n    const d = await api('/api/me');\n    S.me = d.user; S.ach = d.achievements || []; S.history = d.history || [];\n    paintChip();\n  } catch (e) {}\n}\n\n/* ---------- \u0627\u0644\u062a\u0631\u062a\u064a\u0628 ---------- */\nasync function viewLeaderboard() {\n  app.innerHTML = `<h2 class=\"sec\">\u0644\u0648\u062d\u0629 \u0627\u0644\u0645\u062a\u0635\u062f\u0631\u064a\u0646</h2>\n    <div class=\"tabs\" id=\"lbtabs\">\n      <button data-p=\"all\" class=\"${S.lbPeriod === 'all' ? 'on' : ''}\">\u0643\u0644 \u0627\u0644\u0648\u0642\u062a</button>\n      <button data-p=\"month\" class=\"${S.lbPeriod === 'month' ? 'on' : ''}\">\u0647\u0630\u0627 \u0627\u0644\u0634\u0647\u0631</button>\n      <button data-p=\"week\" class=\"${S.lbPeriod === 'week' ? 'on' : ''}\">\u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639</button>\n    </div>\n    <div class=\"panel\" id=\"lbBox\"><span style=\"color:var(--muted)\">\u062c\u0627\u0631\u064a \u0627\u0644\u062a\u062d\u0645\u064a\u0644\u2026</span></div>`;\n  const load = async () => {\n    try {\n      const d = await api('/api/leaderboard?period=' + S.lbPeriod);\n      $('#lbBox').innerHTML = d.list.length ? `<table><thead><tr><th>#</th><th>\u0627\u0644\u0644\u0627\u0639\u0628</th><th>\u0627\u0644\u0645\u0633\u062a\u0648\u0649</th><th>XP</th><th>\u0641\u0648\u0632</th></tr></thead><tbody>\n        ${d.list.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.username)}</td><td>${r.level}</td><td>${r.xp}</td><td>${r.wins || 0}</td></tr>`).join('')}\n      </tbody></table>` : '<span style=\"color:var(--muted)\">\u0645\u0627 \u0641\u064a \u0646\u062a\u0627\u0626\u062c \u0628\u0639\u062f.</span>';\n    } catch (e) { $('#lbBox').textContent = e.message; }\n  };\n  app.querySelectorAll('#lbtabs button').forEach(b => b.onclick = () => {\n    S.lbPeriod = b.dataset.p;\n    app.querySelectorAll('#lbtabs button').forEach(x => x.classList.toggle('on', x === b));\n    load();\n  });\n  load();\n}\n\n/* ---------- \u062d\u0633\u0627\u0628\u064a ---------- */\nconst ACH = {\n  first_match: '\ud83c\udfae \u0623\u0648\u0644 \u0645\u0628\u0627\u0631\u0627\u0629', first_win: '\ud83e\udd47 \u0623\u0648\u0644 \u0641\u0648\u0632', ten_matches: '\ud83d\udd1f \u0639\u0634\u0631 \u0645\u0628\u0627\u0631\u064a\u0627\u062a',\n  three_streak: '\ud83d\udd25 \u062b\u0644\u0627\u062b \u0627\u0646\u062a\u0635\u0627\u0631\u0627\u062a \u0645\u062a\u062a\u0627\u0644\u064a\u0629', all_games: '\ud83c\udf1f \u0644\u0639\u0628\u062a \u0643\u0644 \u0627\u0644\u0623\u0644\u0639\u0627\u0628'\n};\nasync function viewProfile() {\n  if (!S.me) { go('#/login'); return; }\n  await refreshMe();\n  if (!S.me) return go('#/login');\n  const u = S.me;\n  app.innerHTML = `<h2 class=\"sec\">\u062d\u0633\u0627\u0628\u064a</h2>\n    <div class=\"grid2\">\n      <div class=\"panel\">\n        <div style=\"display:flex;align-items:center;gap:14px;margin-bottom:16px\">\n          <span class=\"av\" style=\"width:60px;height:60px;font-size:1.5rem\">${esc(u.username[0].toUpperCase())}</span>\n          <div><b style=\"font-size:1.15rem\">${esc(u.username)}</b><div style=\"color:var(--muted);font-size:.85rem\">${esc(u.email)}</div></div>\n        </div>\n        <div class=\"stats\" style=\"grid-template-columns:1fr 1fr;margin:0\">\n          <div class=\"stat\"><b>${u.xp}</b><span>XP</span></div>\n          <div class=\"stat\"><b>${u.level}</b><span>\u0627\u0644\u0645\u0633\u062a\u0648\u0649</span></div>\n          <div class=\"stat\"><b>${u.matches}</b><span>\u0645\u0628\u0627\u0631\u064a\u0627\u062a</span></div>\n          <div class=\"stat\"><b>${u.wins}</b><span>\u0627\u0646\u062a\u0635\u0627\u0631\u0627\u062a</span></div>\n        </div>\n      </div>\n      <div class=\"panel\">\n        <h3 style=\"margin:0 0 10px\">\u0627\u0644\u0625\u0646\u062c\u0627\u0632\u0627\u062a</h3>\n        <div>${Object.keys(ACH).map(k => `<span class=\"badge\" style=\"${S.ach.includes(k) ? '' : 'opacity:.35'}\">${ACH[k]}</span>`).join('')}</div>\n        <h3 style=\"margin:18px 0 10px\">\u0622\u062e\u0631 \u0627\u0644\u0645\u0628\u0627\u0631\u064a\u0627\u062a</h3>\n        <div style=\"font-size:.88rem;color:var(--muted)\">${S.history.length ? S.history.map(h => `<div style=\"padding:6px 0;border-bottom:1px solid var(--line)\">\n          ${GAMES[h.game] ? GAMES[h.game].ico + ' ' + GAMES[h.game].name : h.game} \u2014 <b style=\"color:${h.result === 'win' ? 'var(--ok)' : 'var(--muted)'}\">${h.result === 'win' ? '\u0641\u0648\u0632' : '\u062e\u0633\u0627\u0631\u0629'}</b> \u00b7 ${h.score} \u0646\u0642\u0637\u0629</div>`).join('') : '\u0645\u0627 \u0644\u0639\u0628\u062a \u0628\u0639\u062f.'}</div>\n      </div>\n    </div>`;\n}\n\nasync function viewFriends() {\n  if (!S.me) { go('#/login'); return; }\n  app.innerHTML = `<h2 class=\"sec\">\u0627\u0644\u0623\u0635\u062f\u0642\u0627\u0621</h2>\n    <div class=\"grid2\">\n      <div class=\"panel\">\n        <h3 style=\"margin:0 0 10px\">\u0623\u0636\u0641 \u0635\u062f\u064a\u0642</h3>\n        <div style=\"display:flex;gap:8px\"><input id=\"fname\" placeholder=\"\u0627\u0633\u0645 \u0627\u0644\u0644\u0627\u0639\u0628\"><button class=\"btn main\" id=\"fadd\">\u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628</button></div>\n        <div class=\"msg\" id=\"fmsg\"></div>\n      </div>\n      <div class=\"panel\"><h3 style=\"margin:0 0 10px\">\u0637\u0644\u0628\u0627\u062a \u0648\u0635\u0644\u062a\u0643</h3><div id=\"fin\"></div></div>\n    </div>\n    <div class=\"panel\" style=\"margin-top:16px\"><h3 style=\"margin:0 0 10px\">\u0623\u0635\u062f\u0642\u0627\u0624\u0643</h3><div id=\"flist\"></div></div>`;\n  $('#fadd').onclick = async () => {\n    try { await api('/api/friends/request', { method: 'POST', body: JSON.stringify({ username: $('#fname').value.trim() }) }); $('#fmsg').textContent = '\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0637\u0644\u0628'; loadF(); }\n    catch (e) { $('#fmsg').textContent = e.message; }\n  };\n  async function loadF() {\n    try {\n      const d = await api('/api/friends');\n      const acc = d.friends.filter(f => f.status === 'accepted');\n      $('#flist').innerHTML = acc.length ? acc.map(f => `<div class=\"pl\" style=\"margin-bottom:8px\">\n        <span class=\"av\">${esc(f.username[0].toUpperCase())}</span><span>${esc(f.username)}</span>\n        <span class=\"sc\">${f.xp} XP</span></div>`).join('') : '<span style=\"color:var(--muted)\">\u0645\u0627 \u0639\u0646\u062f\u0643 \u0623\u0635\u062f\u0642\u0627\u0621 \u0628\u0639\u062f \u2014 \u0627\u0628\u0639\u062a \u0637\u0644\u0628 \u0628\u0627\u0644\u0627\u0633\u0645.</span>';\n      $('#fin').innerHTML = d.incoming.length ? d.incoming.map(f => `<div class=\"pl\" style=\"margin-bottom:8px\">\n        <span>${esc(f.username)}</span><button class=\"btn sm main\" style=\"margin-inline-start:auto\" data-id=\"${f.id}\">\u0642\u0628\u0648\u0644</button></div>`).join('') : '<span style=\"color:var(--muted)\">\u0645\u0627 \u0641\u064a \u0637\u0644\u0628\u0627\u062a \u062c\u062f\u064a\u062f\u0629.</span>';\n      $('#fin').querySelectorAll('button').forEach(b => b.onclick = async () => {\n        await api('/api/friends/accept', { method: 'POST', body: JSON.stringify({ id: +b.dataset.id }) }); loadF();\n      });\n    } catch (e) {}\n  }\n  loadF();\n}\n\nasync function viewSettings() {\n  if (!S.me) { go('#/login'); return; }\n  const s = S.me.settings || {};\n  app.innerHTML = `<h2 class=\"sec\">\u0627\u0644\u0625\u0639\u062f\u0627\u062f\u0627\u062a</h2>\n    <div class=\"panel\" style=\"max-width:560px\">\n      <div class=\"field\"><label>\u0627\u0633\u0645 \u0627\u0644\u0644\u0627\u0639\u0628</label><input value=\"${esc(S.me.username)}\" disabled></div>\n      <div class=\"field\"><label>\u0627\u0644\u0628\u0631\u064a\u062f</label><input value=\"${esc(S.me.email)}\" disabled></div>\n      <label style=\"display:flex;gap:10px;align-items:center;margin-bottom:12px\"><input type=\"checkbox\" id=\"sfx\" style=\"width:auto\" ${s.sfx !== false ? 'checked' : ''}> \u0623\u0635\u0648\u0627\u062a \u0627\u0644\u0644\u0639\u0628\u0629</label>\n      <label style=\"display:flex;gap:10px;align-items:center;margin-bottom:12px\"><input type=\"checkbox\" id=\"notif\" style=\"width:auto\" ${s.notif !== false ? 'checked' : ''}> \u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0627\u0644\u062f\u0639\u0648\u0627\u062a</label>\n      <label style=\"display:flex;gap:10px;align-items:center;margin-bottom:16px\"><input type=\"checkbox\" id=\"pub\" style=\"width:auto\" ${s.publicProfile !== false ? 'checked' : ''}> \u062d\u0633\u0627\u0628\u064a \u064a\u0638\u0647\u0631 \u0628\u0644\u0648\u062d\u0629 \u0627\u0644\u062a\u0631\u062a\u064a\u0628</label>\n      <button class=\"btn main\" id=\"save\">\u062d\u0641\u0638</button>\n      <span class=\"msg ok\" id=\"sok\" style=\"margin-inline-start:10px\"></span>\n    </div>`;\n  $('#save').onclick = async () => {\n    const body = { sfx: $('#sfx').checked, notif: $('#notif').checked, publicProfile: $('#pub').checked };\n    await api('/api/settings', { method: 'POST', body: JSON.stringify(body) });\n    S.me.settings = body; $('#sok').textContent = '\u062a\u0645 \u0627\u0644\u062d\u0641\u0638';\n  };\n}\n\n/* ---------- \u0644\u0648\u062d\u0629 \u0627\u0644\u0625\u062f\u0627\u0631\u0629 ---------- */\nasync function viewAdmin() {\n  const wrap = `<div id=\"admRoot\"></div>`;\n  app.innerHTML = `<h2 class=\"sec\">\u0644\u0648\u062d\u0629 \u0627\u0644\u0625\u062f\u0627\u0631\u0629</h2>${wrap}`;\n  const root = $('#admRoot');\n  const who = await api('/api/admin/whoami').catch(() => ({ admin: false }));\n  if (!who.admin) return paintAdminLogin(root);\n  const st = await api('/api/admin/stats').catch(() => null);\n  if (!st) return paintAdminLogin(root);\n  paintAdminPanel(root, st);\n}\nfunction paintAdminLogin(root) {\n  root.innerHTML = `<div class=\"panel\" style=\"max-width:420px\">\n    <h3 style=\"margin:0 0 12px\">\u062f\u062e\u0648\u0644 \u0627\u0644\u0645\u062f\u064a\u0631</h3>\n    <div class=\"field\"><label>\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645</label><input id=\"au\" value=\"admin\"></div>\n    <div class=\"field\"><label>\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631</label><input id=\"ap\" type=\"password\"></div>\n    <div class=\"msg\" id=\"am\"></div>\n    <button class=\"btn main\" style=\"width:100%\" id=\"al\">\u062f\u062e\u0648\u0644</button>\n  </div>`;\n  $('#al').onclick = async () => {\n    try { await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ username: $('#au').value.trim(), password: $('#ap').value }) }); viewAdmin(); }\n    catch (e) { $('#am').textContent = e.message; }\n  };\n}\nasync function paintAdminPanel(root, st) {\n  root.innerHTML = `<div class=\"stats\">\n      <div class=\"stat\"><b>${st.users}</b><span>\u0644\u0627\u0639\u0628\u064a\u0646</span></div>\n      <div class=\"stat\"><b>${st.online}</b><span>\u0645\u062a\u0635\u0644 \u0627\u0644\u0622\u0646</span></div>\n      <div class=\"stat\"><b>${st.matches}</b><span>\u0645\u0628\u0627\u0631\u064a\u0627\u062a</span></div>\n      <div class=\"stat\"><b>${st.rooms.length}</b><span>\u063a\u0631\u0641 \u0646\u0634\u0637\u0629</span></div>\n    </div>\n    <div class=\"grid2\">\n      <div class=\"panel\"><h3 style=\"margin:0 0 10px\">\u0627\u0644\u0644\u0627\u0639\u0628\u064a\u0646</h3>\n        <div style=\"display:flex;gap:8px;margin-bottom:10px\"><input id=\"uq\" placeholder=\"\u0628\u062d\u062b \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0644\u0628\u0631\u064a\u062f\"><button class=\"btn sm\" id=\"us\">\u0628\u062d\u062b</button></div>\n        <div id=\"ulist\"></div>\n      </div>\n      <div class=\"panel\"><h3 style=\"margin:0 0 10px\">\u0627\u0644\u0623\u0633\u0626\u0644\u0629</h3>\n        <div id=\"qlist\" style=\"max-height:260px;overflow:auto\"></div>\n        <div class=\"field\" style=\"margin-top:10px\"><label>\u0633\u0624\u0627\u0644 \u062c\u062f\u064a\u062f</label><input id=\"qtext\" placeholder=\"\u0646\u0635 \u0627\u0644\u0633\u0624\u0627\u0644\"></div>\n        <div class=\"field\"><input id=\"qopts\" placeholder=\"\u062e\u064a\u0627\u06311 | \u062e\u064a\u0627\u06312 | \u062e\u064a\u0627\u06313 | \u062e\u064a\u0627\u06314\"></div>\n        <div class=\"field\"><input id=\"qans\" type=\"number\" min=\"0\" max=\"3\" placeholder=\"\u0631\u0642\u0645 \u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0635\u062d\u064a\u062d\u0629 (0-3)\"></div>\n        <button class=\"btn main\" id=\"qadd\">\u0625\u0636\u0627\u0641\u0629</button>\n      </div>\n    </div>`;\n  const loadU = async (q = '') => {\n    const d = await api('/api/admin/users?q=' + encodeURIComponent(q));\n    $('#ulist').innerHTML = `<table><thead><tr><th>\u0627\u0644\u0644\u0627\u0639\u0628</th><th>XP</th><th>\u0627\u0644\u062d\u0627\u0644\u0629</th><th></th></tr></thead><tbody>\n      ${d.list.map(u => `<tr><td>${esc(u.username)}</td><td>${u.xp}</td><td>${u.banned ? '\u0645\u0639\u0637\u0651\u0644' : '\u0646\u0634\u0637'}</td>\n      <td><button class=\"btn sm\" data-id=\"${u.id}\" data-b=\"${u.banned ? 0 : 1}\">${u.banned ? '\u062a\u0641\u0639\u064a\u0644' : '\u062d\u0638\u0631'}</button></td></tr>`).join('')}\n      </tbody></table>`;\n    $('#ulist').querySelectorAll('button').forEach(b => b.onclick = async () => {\n      await api('/api/admin/ban', { method: 'POST', body: JSON.stringify({ id: +b.dataset.id, banned: +b.dataset.b }) }); loadU($('#uq').value);\n    });\n  };\n  const loadQ = async () => {\n    const d = await api('/api/admin/questions');\n    $('#qlist').innerHTML = d.list.map(q => `<div style=\"padding:8px 0;border-bottom:1px solid var(--line);font-size:.86rem\">\n      <b>${esc(q.text)}</b><div style=\"color:var(--muted)\">${esc((q.options || []).join(' \u00b7 '))}</div></div>`).join('') || '<span style=\"color:var(--muted)\">\u0645\u0627 \u0641\u064a \u0623\u0633\u0626\u0644\u0629</span>';\n  };\n  $('#us').onclick = () => loadU($('#uq').value);\n  $('#qadd').onclick = async () => {\n    const options = $('#qopts').value.split('|').map(s => s.trim()).filter(Boolean);\n    try {\n      await api('/api/admin/questions', { method: 'POST', body: JSON.stringify({ text: $('#qtext').value.trim(), options, answer: +$('#qans').value, category: '\u0639\u0627\u0645' }) });\n      $('#qtext').value = ''; $('#qopts').value = ''; $('#qans').value = ''; loadQ();\n    } catch (e) { toast(e.message); }\n  };\n  loadU(); loadQ();\n}\n\n/* ---------- \u0627\u0644\u0631\u0627\u0648\u062a\u0631 ---------- */\nfunction render() {\n  const h = location.hash.replace(/^#/, '') || '/';\n  app.querySelectorAll('nav.main a').forEach(a => a.classList.toggle('on', h === a.dataset.r || (a.dataset.r === '/games' && h.startsWith('#/play'))));\n  const [_, seg, arg] = h.split('/');\n  clearInterval(window._tick);\n  S.game = null; S.word = null;\n  if (h === '/' ) return viewHome();\n  if (h === '/games') return viewGames();\n  if (h === '/leaderboard') return viewLeaderboard();\n  if (h === '/friends') return viewFriends();\n  if (h === '/profile') return viewProfile();\n  if (h === '/settings') return viewSettings();\n  if (h === '/login') return viewLogin();\n  if (h === '/register') return viewRegister();\n  if (h === '/admin') return viewAdmin();\n  if (seg === 'play' && arg) return viewPlay(arg);\n  if (seg === 'room' && arg) return viewRoom(arg.toUpperCase());\n  go('#/');\n}\n\nwindow.addEventListener('hashchange', render);\n(async function boot() {\n  await refreshMe();\n  paintChip();\n  if (S.me) connect();\n  if (!location.hash) {\n    if (S.me) location.hash = '#/';\n  }\n  render();\n})();\n";
const SCHEMA = "CREATE TABLE IF NOT EXISTS users (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  username TEXT UNIQUE NOT NULL,\n  email TEXT UNIQUE NOT NULL,\n  password_hash TEXT NOT NULL,\n  avatar TEXT DEFAULT '',\n  xp INTEGER DEFAULT 0,\n  matches INTEGER DEFAULT 0,\n  wins INTEGER DEFAULT 0,\n  streak INTEGER DEFAULT 0,\n  banned INTEGER DEFAULT 0,\n  is_admin INTEGER DEFAULT 0,\n  settings TEXT DEFAULT '{}',\n  created_at INTEGER NOT NULL\n);\nCREATE TABLE IF NOT EXISTS matches (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  game TEXT NOT NULL,\n  winner_id INTEGER,\n  created_at INTEGER NOT NULL\n);\nCREATE TABLE IF NOT EXISTS match_players (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  match_id INTEGER NOT NULL,\n  user_id INTEGER NOT NULL,\n  score INTEGER DEFAULT 0,\n  result TEXT\n);\nCREATE TABLE IF NOT EXISTS friends (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  user_id INTEGER NOT NULL,\n  friend_id INTEGER NOT NULL,\n  status TEXT DEFAULT 'pending',\n  UNIQUE(user_id, friend_id)\n);\nCREATE TABLE IF NOT EXISTS achievements (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  user_id INTEGER NOT NULL,\n  code TEXT NOT NULL,\n  created_at INTEGER NOT NULL,\n  UNIQUE(user_id, code)\n);\nCREATE TABLE IF NOT EXISTS questions (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  category TEXT DEFAULT '\u0639\u0627\u0645',\n  text TEXT NOT NULL,\n  options TEXT NOT NULL,\n  answer INTEGER NOT NULL,\n  active INTEGER DEFAULT 1\n);\n";

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(process.env.DB_PATH || path.join(DATA_DIR, 'playzone.db'));
db.pragma('journal_mode = WAL');
db.exec(SCHEMA);
const QUESTIONS = [
  ['عام', 'ما عاصمة اليابان؟', ['طوكيو', 'أوساكا', 'كيوتو', 'سيول'], 0],
  ['جغرافيا', 'ما أطول نهر في العالم؟', ['الأمازون', 'النيل', 'الميسيسيبي', 'اليانغتسي'], 1],
  ['علوم', 'ما العنصر الذي رمزه Fe؟', ['الفضة', 'الحديد', 'النحاس', 'الرصاص'], 1],
  ['تاريخ', 'في أي سنة هبط الإنسان على القمر أول مرة؟', ['1965', '1969', '1972', '1961'], 1],
  ['رياضة', 'كم لاعباً في فريق كرة السلة؟', ['5', '6', '7', '4'], 0],
  ['تكنولوجيا', 'ماذا تعني HTTP؟', ['بروتوكول نقل النص التشعبي', 'نظام تشغيل', 'لغة برمجة', 'قاعدة بيانات'], 0],
  ['عام', 'كم عدد أيام السنة الكبيسة؟', ['365', '366', '364', '367'], 1],
  ['جغرافيا', 'ما أكبر محيط في العالم؟', ['الأطلسي', 'الهندي', 'الهادي', 'المتجمد'], 2],
  ['علوم', 'ما أكبر كوكب في المجموعة الشمسية؟', ['زحل', 'المشتري', 'نبتون', 'الأرض'], 1],
  ['ألغاز', 'شيء كلما أخذت منه كبر، ما هو؟', ['الحفرة', 'البئر', 'الظل', 'الصدى'], 0],
  ['عام', 'ما أصغر دولة في العالم؟', ['موناكو', 'الفاتيكان', 'ناورو', 'مالطا'], 1],
  ['تكنولوجيا', 'ما الشركة المطورة للغة JavaScript؟', ['مايكروسوفت', 'نتسكيب', 'جوجل', 'أوراكل'], 1],
  ['رياضة', 'في أي رياضة يُستخدم مصطلح «سلام دانك»؟', ['كرة القدم', 'كرة السلة', 'التنس', 'الطائرة'], 1],
  ['تاريخ', 'من بنى الأهرامات؟', ['الرومان', 'المصريون القدماء', 'الإغريق', 'الفينيقيون'], 1],
  ['علوم', 'كم كوكباً في المجموعة الشمسية؟', ['7', '8', '9', '10'], 1]
];

if (db.prepare('SELECT COUNT(*) c FROM questions').get().c === 0) {
  const ins = db.prepare('INSERT INTO questions (category, text, options, answer) VALUES (?,?,?,?)');
  const tx = db.transaction(() => QUESTIONS.forEach(q => ins.run(q[0], q[1], JSON.stringify(q[2]), q[3])));
  tx();
}



const COLORS = [
  { name: 'أحمر', hex: '#e74c3c' }, { name: 'أزرق', hex: '#3498db' },
  { name: 'أخضر', hex: '#2ecc71' }, { name: 'أصفر', hex: '#f1c40f' },
  { name: 'بنفسجي', hex: '#9b59b6' }, { name: 'برتقالي', hex: '#e67e22' }
];

const rooms = new Map();

function code4() {
  let c = '', s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 4; i++) c += s[Math.floor(Math.random() * s.length)];
  return rooms.has(c) ? code4() : c;
}

function createRoom(game, hostUser, isPrivate) {
  const room = {
    code: code4(), game, hostId: hostUser.id, private: !!isPrivate,
    players: [], state: 'lobby', data: {}, createdAt: Date.now()
  };
  rooms.set(room.code, room);
  return room;
}

function addPlayer(room, user) {
  if (room.players.some(p => p.id === user.id)) return true;
  if (room.state !== 'lobby') return false;
  if (room.players.length >= 8) return false;
  room.players.push({ id: user.id, username: user.username, avatar: user.avatar || '', score: 0, ready: false });
  return true;
}

function publicRoom(room) {
  return {
    code: room.code, game: room.game, state: room.state, hostId: room.hostId,
    private: room.private,
    players: room.players.map(p => ({ id: p.id, username: p.username, avatar: p.avatar, score: p.score, ready: p.ready }))
  };
}

setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    if (r.players.length === 0 && now - r.createdAt > 60000) rooms.delete(code);
    if (now - r.createdAt > 3 * 3600 * 1000) rooms.delete(code);
  }
}, 60000).unref();

module.exports = { rooms, createRoom, addPlayer, publicRoom, COLORS, db };


const WORDS = ['شمس','قمر','بيت','سيارة','شجرة','كتاب','قطة','جبل','بحر','طائرة','ساعة','قلم','زهرة','مفتاح','كرة'];

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function pub(io, room, payload) {
  room.data.pub = payload;
  io.to(room.code).emit('game:state', payload);
}

function finish(io, room) {
  const list = room.players.map(p => ({ id: p.id, username: p.username, score: p.score }))
    .sort((a, b) => b.score - a.score);
  const winner = list.length ? list[0].id : null;
  const now = Date.now();
  const m = db.prepare('INSERT INTO matches (game, winner_id, created_at) VALUES (?,?,?)').run(room.game, winner, now);
  const insP = db.prepare('INSERT INTO match_players (match_id, user_id, score, result) VALUES (?,?,?,?)');
  const upU = db.prepare('UPDATE users SET xp = xp + ?, matches = matches + 1, wins = wins + ?, streak = ? WHERE id = ?');
  for (const p of list) {
    insP.run(m.lastInsertRowid, p.id, p.score, p.id === winner ? 'win' : 'lose');
    const u = db.prepare('SELECT streak FROM users WHERE id = ?').get(p.id);
    const streak = p.id === winner ? (u.streak || 0) + 1 : 0;
    upU.run(10 + Math.floor(p.score / 10), p.id === winner ? 1 : 0, streak, p.id);
  }
  award(room, list, winner);
  room.state = 'ended';
  io.to(room.code).emit('game:end', { list, winner });
}

function award(room, list, winner) {
  const give = (uid, code) => {
    try { db.prepare('INSERT OR IGNORE INTO achievements (user_id, code, created_at) VALUES (?,?,?)').run(uid, code, Date.now()); } catch (e) {}
  };
  for (const p of list) {
    const u = db.prepare('SELECT matches, wins, streak FROM users WHERE id = ?').get(p.id);
    if (u.matches === 1) give(p.id, 'first_match');
    if (u.wins >= 1) give(p.id, 'first_win');
    if (u.matches >= 10) give(p.id, 'ten_matches');
    if (u.streak >= 3) give(p.id, 'three_streak');
    const games = db.prepare('SELECT COUNT(DISTINCT game) c FROM matches m JOIN match_players mp ON mp.match_id = m.id WHERE mp.user_id = ?').get(p.id).c;
    if (games >= 5) give(p.id, 'all_games');
  }
}

/* ---------- سباق الألوان + تحدي المعلومات ---------- */
function roundStart(io, room) {
  const d = room.data;
  d.answers = {};
  d.endsAt = Date.now() + d.dur;
  pub(io, room, d.makePub());
  clearTimeout(d.timer);
  d.timer = setTimeout(() => roundEnd(io, room), d.dur + 250);
}

function roundEnd(io, room) {
  const d = room.data;
  clearTimeout(d.timer);
  for (const id in d.answers) {
    const a = d.answers[id];
    if (a.correct) {
      const left = Math.max(0, d.endsAt - a.at);
      const p = room.players.find(x => x.id === +id);
      if (p) p.score += 100 + Math.round(60 * left / d.dur);
    }
  }
  pub(io, room, d.makeReveal());
  d.round++;
  if (d.round >= d.rounds) {
    d.timer = setTimeout(() => finish(io, room), 1800);
  } else {
    d.timer = setTimeout(() => { d.prepare(); roundStart(io, room); }, 1800);
  }
}

function answer(io, room, user, choice) {
  const d = room.data;
  if (!d.answers) d.answers = {};
  if (d.answers[user.id]) return;
  d.answers[user.id] = { at: Date.now(), correct: +choice === d.right };
  pub(io, room, Object.assign(d.makePub(), { answeredCount: Object.keys(d.answers).length }));
  if (Object.keys(d.answers).length >= room.players.length) roundEnd(io, room);
}

function startColor(io, room) {
  room.state = 'playing';
  const d = room.data;
  d.rounds = 5; d.round = 0; d.dur = 6000;
  d.prepare = () => {
    const target = COLORS[Math.floor(Math.random() * COLORS.length)];
    d.target = target.name;
    d.right = COLORS.findIndex(c => c.name === target.name);
  };
  d.makePub = () => ({
    type: 'color', round: d.round + 1, rounds: d.rounds,
    target: d.target, colors: COLORS, endsAt: d.endsAt
  });
  d.makeReveal = () => ({
    type: 'color', round: d.round + 1, rounds: d.rounds, reveal: true,
    right: d.right, colors: COLORS,
    scores: room.players.map(p => ({ id: p.id, username: p.username, score: p.score }))
  });
  d.prepare(); roundStart(io, room);
}

function startTrivia(io, room) {
  room.state = 'playing';
  const d = room.data;
  const rows = db.prepare('SELECT * FROM questions WHERE active = 1').all();
  d.qs = shuffle(rows).slice(0, 5).map(r => ({
    text: r.text, options: JSON.parse(r.options), answer: r.answer, category: r.category
  }));
  d.rounds = d.qs.length; d.round = 0; d.dur = 15000;
  d.prepare = () => { const q = d.qs[d.round]; d.q = q; d.right = q.answer; };
  d.makePub = () => ({
    type: 'trivia', round: d.round + 1, rounds: d.rounds,
    q: { text: d.q.text, options: d.q.options, category: d.q.category }, endsAt: d.endsAt
  });
  d.makeReveal = () => ({
    type: 'trivia', round: d.round + 1, rounds: d.rounds, reveal: true,
    right: d.right, options: d.q.options,
    scores: room.players.map(p => ({ id: p.id, username: p.username, score: p.score }))
  });
  d.prepare(); roundStart(io, room);
}

/* ---------- XO ---------- */
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function startXO(io, room) {
  if (room.players.length < 2) return false;
  room.state = 'playing';
  const d = room.data;
  d.board = Array(9).fill(null);
  d.turn = room.players[0].id;
  d.sym = {}; d.sym[room.players[0].id] = 'X'; d.sym[room.players[1].id] = 'O';
  d.names = {}; room.players.forEach(p => d.names[p.id] = p.username);
  pub(io, room, { type: 'xo', board: d.board, turn: d.turn, sym: d.sym, names: d.names });
  return true;
}
function xoAction(io, room, user, data) {
  const d = room.data;
  if (d.turn !== user.id || d.board[data.cell] != null) return;
  d.board[data.cell] = d.sym[user.id];
  let win = null;
  for (const L of LINES) {
    if (d.board[L[0]] && d.board[L[0]] === d.board[L[1]] && d.board[L[1]] === d.board[L[2]]) win = d.board[L[0]];
  }
  const full = d.board.every(c => c);
  if (win) {
    const w = room.players.find(p => d.sym[p.id] === win);
    if (w) w.score = 100;
    pub(io, room, { type: 'xo', board: d.board, turn: null, sym: d.sym, names: d.names, winner: w ? w.id : null });
    setTimeout(() => finish(io, room), 1200);
    return;
  }
  if (full) {
    pub(io, room, { type: 'xo', board: d.board, turn: null, sym: d.sym, names: d.names, draw: true });
    setTimeout(() => finish(io, room), 1200);
    return;
  }
  d.turn = room.players.find(p => p.id !== user.id).id;
  pub(io, room, { type: 'xo', board: d.board, turn: d.turn, sym: d.sym, names: d.names });
}

/* ---------- الذاكرة ---------- */
const SYMS = ['🍎','🍌','🍇','🍓','🍒','🥝','🍑','🍍'];
function startMemory(io, room) {
  room.state = 'playing';
  const d = room.data;
  const deck = shuffle(SYMS.concat(SYMS)).map((s, i) => ({ i, s, open: false, done: false }));
  d.deck = deck; d.opened = []; d.turn = room.players[0].id; d.done = 0;
  d.names = {}; room.players.forEach(p => d.names[p.id] = p.username);
  memoryPub(io, room);
}
function memoryPub(io, room, extra) {
  const d = room.data;
  pub(io, room, Object.assign({
    type: 'memory',
    deck: d.deck.map(c => ({ i: c.i, s: c.done || c.open ? c.s : '', done: c.done, open: c.open })),
    turn: d.turn, names: d.names, done: d.done
  }, extra || {}));
}
function memoryAction(io, room, user, data) {
  const d = room.data;
  if (d.turn !== user.id) return;
  const card = d.deck[data.card];
  if (!card || card.done || card.open) return;
  card.open = true;
  d.opened.push(card);
  if (d.opened.length < 2) { memoryPub(io, room); return; }
  const a = d.opened[0], b = d.opened[1];
  if (a.s === b.s) {
    a.done = b.done = true;
    d.done++;
    const p = room.players.find(x => x.id === user.id);
    if (p) p.score += 50;
    d.opened = [];
    memoryPub(io, room);
    if (d.done === 8) setTimeout(() => finish(io, room), 900);
  } else {
    memoryPub(io, room);
    setTimeout(() => {
      a.open = b.open = false;
      d.opened = [];
      d.turn = room.players.find(p => p.id !== user.id).id;
      memoryPub(io, room);
    }, 900);
  }
}

/* ---------- الرسم والتخمين ---------- */
function startDraw(io, room) {
  room.state = 'playing';
  const d = room.data;
  d.round = 0; d.rounds = Math.min(room.players.length, 3); d.dur = 60000;
  drawRound(io, room);
}
function drawRound(io, room) {
  const d = room.data;
  clearTimeout(d.timer);
  if (d.round >= d.rounds) return finish(io, room);
  d.drawer = room.players[d.round % room.players.length].id;
  d.word = WORDS[Math.floor(Math.random() * WORDS.length)];
  d.guessed = {}; d.endsAt = Date.now() + d.dur;
  io.to(room.code).emit('draw:clear');
  pub(io, room, {
    type: 'draw', round: d.round + 1, rounds: d.rounds, drawer: d.drawer,
    mask: d.word.replace(/./g, '•'), endsAt: d.endsAt,
    names: room.players.reduce((a, p) => (a[p.id] = p.username, a), {})
  });
  const socks = io._socks && io._socks.get(d.drawer);
  if (socks) for (const sid of socks) io.to(sid).emit('draw:word', { word: d.word });
  d.timer = setTimeout(() => drawEnd(io, room), d.dur + 200);
}
function drawEnd(io, room) {
  const d = room.data;
  clearTimeout(d.timer);
  io.to(room.code).emit('draw:reveal', { word: d.word });
  d.round++;
  d.timer = setTimeout(() => drawRound(io, room), 2500);
}
function drawAction(io, room, user, data) {
  const d = room.data;
  if (data.kind === 'stroke') {
    if (user.id !== d.drawer) return;
    io.to(room.code).emit('draw:stroke', data.s);
    return;
  }
  if (data.kind === 'clear') {
    if (user.id !== d.drawer) return;
    io.to(room.code).emit('draw:clear');
    return;
  }
  if (data.kind === 'guess') {
    if (user.id === d.drawer || d.guessed[user.id]) return;
    const text = String(data.text || '').trim();
    const ok = text === d.word;
    io.to(room.code).emit('draw:chat', { user: user.username, text, ok });
    if (ok) {
      d.guessed[user.id] = true;
      const p = room.players.find(x => x.id === user.id);
      const left = Math.max(0, d.endsAt - Date.now());
      if (p) p.score += 50 + Math.round(100 * left / d.dur);
      const guessers = room.players.filter(x => x.id !== d.drawer).length;
      if (Object.keys(d.guessed).length >= guessers) drawEnd(io, room);
    }
  }
}

function start(room, io) {
  switch (room.game) {
    case 'color': return startColor(io, room);
    case 'trivia': return startTrivia(io, room);
    case 'xo': return startXO(io, room);
    case 'memory': return startMemory(io, room);
    case 'draw': return startDraw(io, room);
    default: return false;
  }
}
function action(room, user, data, io) {
  switch (room.game) {
    case 'color':
    case 'trivia': return answer(io, room, user, data.choice);
    case 'xo': return xoAction(io, room, user, data);
    case 'memory': return memoryAction(io, room, user, data);
    case 'draw': return drawAction(io, room, user, data);
  }
}
module.exports = { start, action, finish };


function socketInit(io, sessionMiddleware) {
  io.engine.use(sessionMiddleware);

  io._socks = new Map();
  io.on('connection', (socket) => {
    const sess = socket.request.session;
    if (!sess || !sess.user) return socket.disconnect(true);
    const user = sess.user;
    if (!io._socks.has(user.id)) io._socks.set(user.id, new Set());
    io._socks.get(user.id).add(socket.id);
    socket.on('disconnect', () => {
      const set = io._socks.get(user.id);
      if (set) { set.delete(socket.id); if (!set.size) io._socks.delete(user.id); }
    });

    socket.on('room:create', ({ game, isPrivate }, cb) => {
      const room = createRoom(game, user, isPrivate);
      addPlayer(room, user);
      socket.join(room.code);
      socket.data.room = room.code;
      if (cb) cb({ ok: true, code: room.code });
      io.to(room.code).emit('room:update', publicRoom(room));
    });

    socket.on('room:join', ({ code }, cb) => {
      const room = rooms.get(String(code || '').toUpperCase());
      if (!room) return cb && cb({ ok: false, error: 'الغرفة غير موجودة' });
      if (!addPlayer(room, user)) return cb && cb({ ok: false, error: 'لا يمكن الدخول الآن' });
      socket.join(room.code);
      socket.data.room = room.code;
      if (cb) cb({ ok: true, code: room.code, room: publicRoom(room) });
      io.to(room.code).emit('room:update', publicRoom(room));
    });

    socket.on('room:ready', ({ ready }) => {
      const room = rooms.get(socket.data.room);
      if (!room) return;
      const p = room.players.find(x => x.id === user.id);
      if (p) p.ready = !!ready;
      io.to(room.code).emit('room:update', publicRoom(room));
    });

    socket.on('room:start', () => {
      const room = rooms.get(socket.data.room);
      if (!room || room.hostId !== user.id) return;
      if (room.players.length < 2 && room.game !== 'draw') return;
      const ok = start(room, io);
      if (ok === false) socket.emit('room:error', 'تحتاج لاعبين أكثر');
      io.to(room.code).emit('room:update', publicRoom(room));
    });

    socket.on('room:again', () => {
      const room = rooms.get(socket.data.room);
      if (!room || room.hostId !== user.id) return;
      room.state = 'lobby'; room.data = {};
      room.players.forEach(p => { p.score = 0; p.ready = false; });
      io.to(room.code).emit('room:update', publicRoom(room));
    });

    socket.on('game:action', (data) => {
      const room = rooms.get(socket.data.room);
      if (!room || room.state !== 'playing') return;
      action(room, user, data || {}, io);
    });

    socket.on('room:leave', () => {
      const room = rooms.get(socket.data.room);
      if (!room) return;
      room.players = room.players.filter(p => p.id !== user.id);
      socket.leave(room.code);
      socket.data.room = null;
      if (room.players.length === 0) { rooms.delete(room.code); return; }
      if (room.hostId === user.id) room.hostId = room.players[0].id;
      io.to(room.code).emit('room:update', publicRoom(room));
    });

    socket.on('disconnect', () => {
      const room = rooms.get(socket.data.room);
      if (!room) return;
      room.players = room.players.filter(p => p.id !== user.id);
      if (room.players.length === 0) { rooms.delete(room.code); return; }
      if (room.hostId === user.id) room.hostId = room.players[0].id;
      io.to(room.code).emit('room:update', publicRoom(room));
    });
  });
}


const app = express();
const server = http.createServer(app);
const io = new Server(server);

const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(24).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 7 }
});

app.use(express.json({ limit: '64kb' }));
app.use(sessionMiddleware);
app.get('/', (req, res) => res.type('html').send(INDEX));
app.get('/index.html', (req, res) => res.type('html').send(INDEX));
app.get('/css/pz.css', (req, res) => res.type('css').send(CSS));
app.get('/js/app.js', (req, res) => res.type('js').send(CLIENT));

const hits = new Map();
app.use('/api', (req, res, next) => {
  const k = req.ip + ':' + req.path;
  const now = Date.now();
  const rec = hits.get(k) || { n: 0, t: now };
  if (now - rec.t > 60000) { rec.n = 0; rec.t = now; }
  rec.n++; hits.set(k, rec);
  if (rec.n > 40) return res.status(429).json({ error: 'محاولات كثيرة، انتظر قليلاً' });
  next();
});

function safeUser(u) {
  if (!u) return null;
  return {
    id: u.id, username: u.username, email: u.email, avatar: u.avatar,
    xp: u.xp, level: Math.floor(Math.sqrt(u.xp / 100)) + 1,
    matches: u.matches, wins: u.wins, streak: u.streak,
    is_admin: !!u.is_admin, created_at: u.created_at,
    settings: JSON.parse(u.settings || '{}')
  };
}

app.post('/api/register', (req, res) => {
  const { username, email, password } = req.body || {};
  if (!username || username.length < 3) return res.status(400).json({ error: 'اسم المستخدم 3 أحرف على الأقل' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email || '')) return res.status(400).json({ error: 'بريد غير صحيح' });
  if (!password || password.length < 6) return res.status(400).json({ error: 'كلمة المرور 6 أحرف على الأقل' });
  const exists = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email, username);
  if (exists) return res.status(400).json({ error: 'الاسم أو البريد مستخدم' });
  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare('INSERT INTO users (username,email,password_hash,created_at) VALUES (?,?,?,?)')
    .run(username, email, hash, Date.now());
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  req.session.user = { id: user.id, username: user.username };
  res.json({ user: safeUser(user) });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email || '');
  if (!u || !bcrypt.compareSync(password || '', u.password_hash)) return res.status(401).json({ error: 'بيانات غير صحيحة' });
  if (u.banned) return res.status(403).json({ error: 'الحساب معطّل' });
  req.session.user = { id: u.id, username: u.username };
  res.json({ user: safeUser(u) });
});

app.post('/api/logout', (req, res) => { req.session.destroy(() => res.json({ ok: true })); });

app.get('/api/me', (req, res) => {
  if (!req.session.user) return res.json({ user: null });
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.user.id);
  if (!u) return res.json({ user: null });
  const ach = db.prepare('SELECT code FROM achievements WHERE user_id = ?').all(u.id).map(a => a.code);
  const hist = db.prepare('SELECT m.game, m.created_at, mp.score, mp.result FROM matches m JOIN match_players mp ON mp.match_id = m.id WHERE mp.user_id = ? ORDER BY m.created_at DESC LIMIT 10').all(u.id);
  res.json({ user: safeUser(u), achievements: ach, history: hist });
});

app.post('/api/settings', (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'غير مسجل' });
  const s = JSON.stringify(req.body || {}).slice(0, 4000);
  db.prepare('UPDATE users SET settings = ? WHERE id = ?').run(s, req.session.user.id);
  res.json({ ok: true });
});

app.get('/api/leaderboard', (req, res) => {
  const period = req.query.period || 'all';
  let since = 0;
  if (period === 'week') since = Date.now() - 7 * 86400000;
  if (period === 'month') since = Date.now() - 30 * 86400000;
  const rows = since
    ? db.prepare('SELECT u.id,u.username,u.avatar,u.xp, COUNT(mp.id) games, SUM(CASE WHEN mp.result=\'win\' THEN 1 ELSE 0 END) wins FROM users u JOIN match_players mp ON mp.user_id=u.id JOIN matches m ON m.id=mp.match_id WHERE m.created_at >= ? GROUP BY u.id ORDER BY wins DESC, u.xp DESC LIMIT 50').all(since)
    : db.prepare('SELECT id,username,avatar,xp,matches games,wins FROM users WHERE banned=0 ORDER BY xp DESC LIMIT 50').all();
  res.json({ list: rows.map(r => ({ ...r, level: Math.floor(Math.sqrt(r.xp / 100)) + 1 })) });
});

app.get('/api/stats', (req, res) => {
  res.json({
    online: io.engine.clientsCount || 0,
    rooms: rooms.size,
    players: db.prepare('SELECT COUNT(*) c FROM users').get().c,
    matches: db.prepare('SELECT COUNT(*) c FROM matches').get().c
  });
});

app.get('/api/rooms', (req, res) => {
  const list = [...rooms.values()].filter(r => !r.private).map(r => ({
    code: r.code, game: r.game, players: r.players.length, state: r.state
  }));
  res.json({ list });
});

function me(req) { return req.session.user || null; }

app.get('/api/friends', (req, res) => {
  const u = me(req); if (!u) return res.status(401).json({ error: 'غير مسجل' });
  const rows = db.prepare('SELECT f.id, f.friend_id, f.status, u.username, u.xp FROM friends f JOIN users u ON u.id = f.friend_id WHERE f.user_id = ?').all(u.id);
  const incoming = db.prepare('SELECT f.id, f.user_id, u.username FROM friends f JOIN users u ON u.id = f.user_id WHERE f.friend_id = ? AND f.status = ?').all(u.id, 'pending');
  res.json({ friends: rows, incoming });
});

app.post('/api/friends/request', (req, res) => {
  const u = me(req); if (!u) return res.status(401).json({ error: 'غير مسجل' });
  const target = db.prepare('SELECT * FROM users WHERE username = ?').get(String(req.body.username || '').trim());
  if (!target || target.id === u.id) return res.status(400).json({ error: 'لاعب غير موجود' });
  db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, status) VALUES (?,?,?)').run(u.id, target.id, 'pending');
  res.json({ ok: true });
});

app.post('/api/friends/accept', (req, res) => {
  const u = me(req); if (!u) return res.status(401).json({ error: 'غير مسجل' });
  db.prepare('UPDATE friends SET status = ? WHERE id = ? AND friend_id = ?').run('accepted', +req.body.id, u.id);
  const row = db.prepare('SELECT user_id FROM friends WHERE id = ?').get(+req.body.id);
  if (row) db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, status) VALUES (?,?,?)').run(u.id, row.user_id, 'accepted');
  res.json({ ok: true });
});

app.post('/api/friends/remove', (req, res) => {
  const u = me(req); if (!u) return res.status(401).json({ error: 'غير مسجل' });
  const id = +req.body.id;
  db.prepare('DELETE FROM friends WHERE id = ? AND (user_id = ? OR friend_id = ?)').run(id, u.id, u.id);
  res.json({ ok: true });
});

/* ---------- الإدارة ---------- */
function isAdmin(req) { return req.session && req.session.admin === true; }

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE username = ? AND is_admin = 1').get(username || '');
  if (!u || !bcrypt.compareSync(password || '', u.password_hash)) return res.status(401).json({ error: 'بيانات غير صحيحة' });
  req.session.admin = true;
  req.session.user = { id: u.id, username: u.username };
  res.json({ ok: true });
});

app.get('/api/admin/whoami', (req, res) => res.json({ admin: isAdmin(req) }));

app.get('/api/admin/users', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: 'ممنوع' });
  const q = '%' + String(req.query.q || '') + '%';
  const rows = db.prepare('SELECT id,username,email,xp,matches,wins,banned,created_at FROM users WHERE username LIKE ? OR email LIKE ? ORDER BY id DESC LIMIT 100').all(q, q);
  res.json({ list: rows });
});

app.post('/api/admin/ban', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: 'ممنوع' });
  db.prepare('UPDATE users SET banned = ? WHERE id = ? AND is_admin = 0').run(req.body.banned ? 1 : 0, +req.body.id);
  res.json({ ok: true });
});

app.get('/api/admin/questions', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: 'ممنوع' });
  res.json({ list: db.prepare('SELECT * FROM questions ORDER BY id DESC').all().map(q => ({ ...q, options: JSON.parse(q.options) })) });
});

app.post('/api/admin/questions', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: 'ممنوع' });
  const { category, text, options, answer } = req.body || {};
  if (!text || !Array.isArray(options) || options.length < 2) return res.status(400).json({ error: 'بيانات ناقصة' });
  db.prepare('INSERT INTO questions (category,text,options,answer) VALUES (?,?,?,?)').run(category || 'عام', text, JSON.stringify(options), +answer || 0);
  res.json({ ok: true });
});

app.delete('/api/admin/questions/:id', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: 'ممنوع' });
  db.prepare('DELETE FROM questions WHERE id = ?').run(+req.params.id);
  res.json({ ok: true });
});

app.get('/api/admin/stats', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: 'ممنوع' });
  const g = db.prepare('SELECT game, COUNT(*) c FROM matches GROUP BY game ORDER BY c DESC').all();
  res.json({
    users: db.prepare('SELECT COUNT(*) c FROM users').get().c,
    banned: db.prepare('SELECT COUNT(*) c FROM users WHERE banned=1').get().c,
    matches: db.prepare('SELECT COUNT(*) c FROM matches').get().c,
    online: io.engine.clientsCount || 0,
    rooms: [...rooms.values()].map(r => ({ code: r.code, game: r.game, players: r.players.length, state: r.state })),
    games: g
  });
});

/* ---------- تشغيل ---------- */
socketInit(io, sessionMiddleware);

function bootstrapAdmin() {
  const admin = db.prepare('SELECT id FROM users WHERE is_admin = 1 LIMIT 1').get();
  if (admin) return;
  const pass = process.env.ADMIN_PASSWORD || crypto.randomBytes(6).toString('hex');
  db.prepare('INSERT INTO users (username,email,password_hash,is_admin,created_at) VALUES (?,?,?,?,?)')
    .run('admin', 'admin@playzone.local', bcrypt.hashSync(pass, 10), 1, Date.now());
  console.log('\n=== حساب المدير أُنشئ ===');
  console.log('اسم المستخدم: admin');
  console.log('كلمة المرور: ' + pass);
  console.log('احفظها الآن — لن تُطبع مرة أخرى.\n');
}
bootstrapAdmin();

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('PLAYZONE يعمل على http://localhost:' + PORT));
