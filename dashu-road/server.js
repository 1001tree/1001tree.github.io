'use strict';

// 大数之路 —— 账号 / 排行榜 / 成绩提交 服务端（仅用 Node 内置模块）
// 用法: node server.js        （PORT 环境变量可改端口，默认 80）

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const LOG_FILE = path.join(DATA_DIR, 'server.log');
const PORT = Number(process.env.PORT || 80);

fs.mkdirSync(DATA_DIR, { recursive: true });

let db = { users: {}, sessions: {}, runs: [] };
try {
    const old = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    db.users = old.users || {};
    db.sessions = old.sessions || {};
    db.runs = old.runs || [];
} catch (e) { /* 首次启动 */ }

function saveDb() {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
}

function log() {
    try {
        fs.appendFileSync(LOG_FILE, new Date().toISOString() + ' ' + Array.from(arguments).join(' ') + '\n');
    } catch (e) { }
}

/* ---------------- 静态文件 ---------------- */

const STATIC = {
    '/': 'index.html',
    '/index.html': 'index.html',
    '/play': 'play.html',
    '/play.html': 'play.html',
    '/style.css': 'style.css',
    '/game.js': 'game.js',
    '/home.js': 'home.js',
    '/submit.js': 'submit.js',
    '/profile': 'profile.html',
    '/profile.html': 'profile.html',
    '/replay': 'replay.html',
    '/replay.html': 'replay.html',
    '/profile.js': 'profile.js',
    '/replay.js': 'replay.js',
};

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
};

/* ---------------- 小工具 ---------------- */

function sendJson(res, status, obj, headers) {
    const body = JSON.stringify(obj);
    const h = {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Length': Buffer.byteLength(body),
    };
    if (headers) Object.assign(h, headers);
    res.writeHead(status, h);
    res.end(body);
}

function cookieHeader(token) {
    return 'sid=' + token + '; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000';
}

function getSid(req) {
    const c = req.headers.cookie || '';
    const m = c.match(/(?:^|;\s*)sid=([^;]+)/);
    return m ? m[1] : null;
}

function currentUser(req) {
    const sid = getSid(req);
    if (!sid) return null;
    const s = db.sessions[sid];
    if (!s) return null;
    if (s.exp < Date.now()) { delete db.sessions[sid]; return null; }
    return db.users[s.name] ? s.name : null;
}

function makeSession(name) {
    const token = crypto.randomBytes(24).toString('hex');
    db.sessions[token] = { name: name, exp: Date.now() + 30 * 24 * 3600 * 1000 };
    return token;
}

const NAME_RE = /^[A-Za-z0-9_\u4e00-\u9fa5]{2,16}$/;

function readJson(req) {
    return new Promise(function (resolve) {
        let size = 0;
        const chunks = [];
        req.on('data', function (c) {
            size += c.length;
            if (size > 16384) { req.destroy(); resolve(null); return; }
            chunks.push(c);
        });
        req.on('end', function () {
            try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
            catch (e) { resolve(null); }
        });
        req.on('error', function () { resolve(null); });
    });
}

/* 登录 / 注册 按 IP 限速：每分钟 30 次 */
const rate = new Map();
function limited(ip) {
    const now = Date.now();
    let arr = rate.get(ip);
    if (!arr) { arr = []; rate.set(ip, arr); }
    while (arr.length && now - arr[0] > 60000) arr.shift();
    arr.push(now);
    return arr.length > 30;
}

/* ---------------- API ---------------- */

async function api(req, res, p) {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

    if (p === '/api/leaderboard' && req.method === 'GET') {
        const list = Object.keys(db.users).map(function (n) {
            return { name: n, best: db.users[n].best || 0, bestRound: db.users[n].bestRound || 0 };
        }).sort(function (a, b) { return b.best - a.best || (a.name < b.name ? -1 : 1); }).slice(0, 50);
        return sendJson(res, 200, { ok: true, list: list });
    }

    if (p === '/api/me' && req.method === 'GET') {
        const name = currentUser(req);
        if (!name) return sendJson(res, 200, { ok: true, name: null });
        const u = db.users[name];
        return sendJson(res, 200, { ok: true, name: name, best: u.best || 0, bestRound: u.bestRound || 0, plays: u.plays || 0 });
    }

    if ((p === '/api/login' || p === '/api/register') && req.method === 'POST') {
        if (limited(ip)) return sendJson(res, 429, { ok: false, error: '太快了，歇一会儿' });
        const body = await readJson(req);
        if (!body) return sendJson(res, 400, { ok: false, error: '请求格式不对' });
        const name = String(body.name || '').trim();
        const password = String(body.password || '');
        if (!NAME_RE.test(name)) return sendJson(res, 400, { ok: false, error: '用户名需 2-16 位，仅字母/数字/下划线/中文' });
        if (password.length < 4 || password.length > 64) return sendJson(res, 400, { ok: false, error: '密码需 4-64 位' });

        if (p === '/api/register') {
            if (db.users[name]) return sendJson(res, 409, { ok: false, error: '用户名已被注册' });
            const salt = crypto.randomBytes(8).toString('hex');
            const hash = crypto.scryptSync(password, salt, 32).toString('hex');
            db.users[name] = { salt: salt, hash: hash, best: 0, bestRound: 0, plays: 0, created: Date.now() };
            const token = makeSession(name);
            saveDb();
            log('register', name);
            return sendJson(res, 200, { ok: true, name: name }, { 'Set-Cookie': cookieHeader(token) });
        }

        const u = db.users[name];
        if (!u) return sendJson(res, 401, { ok: false, error: '用户名或密码错误' });
        const hash = crypto.scryptSync(password, u.salt, 32).toString('hex');
        if (hash !== u.hash) return sendJson(res, 401, { ok: false, error: '用户名或密码错误' });
        const token = makeSession(name);
        saveDb();
        log('login', name);
        return sendJson(res, 200, { ok: true, name: name }, { 'Set-Cookie': cookieHeader(token) });
    }

    if (p === '/api/logout' && req.method === 'POST') {
        const sid = getSid(req);
        if (sid) delete db.sessions[sid];
        saveDb();
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Set-Cookie': 'sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0' });
        return res.end(JSON.stringify({ ok: true }));
    }

    if (p === '/api/score' && req.method === 'POST') {
        const name = currentUser(req);
        if (!name) return sendJson(res, 401, { ok: false, error: '需要登录' });
        const body = await readJson(req);
        if (!body) return sendJson(res, 400, { ok: false, error: '请求格式不对' });
        const score = Number(body.score);
        const round = Number(body.round);
        if (!isFinite(score) || score < 0 || score > 1e15) return sendJson(res, 400, { ok: false, error: '分数不合法' });
        if (!isFinite(round) || round < 0 || round > 100000 || Math.floor(round) !== round) return sendJson(res, 400, { ok: false, error: '回合不合法' });

        const u = db.users[name];
        if (score > (u.best || 0)) { u.best = score; u.bestRound = round; }
        u.plays = (u.plays || 0) + 1;
        db.runs.push({ name: name, score: score, round: round, at: Date.now() });
        if (db.runs.length > 500) db.runs = db.runs.slice(-500);
        saveDb();
        log('score', name, score, round);
        return sendJson(res, 200, { ok: true, name: name, best: u.best, bestRound: u.bestRound });
    }

    return sendJson(res, 404, { ok: false, error: 'not found' });
}

/* ---------------- HTTP 入口 ---------------- */

const server = http.createServer(function (req, res) {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    try {
        if (p.indexOf('/api/') === 0) { api(req, res, p); return; }

        if (p === '/favicon.ico') { res.writeHead(204); res.end(); return; }

        const file = STATIC[p];
        if (!file) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404'); return; }

        const full = path.join(ROOT, file);
        const data = fs.readFileSync(full);
        res.writeHead(200, {
            'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
            'Cache-Control': 'no-cache',
            'Content-Length': data.length,
        });
        res.end(data);
    } catch (e) {
        log('ERROR', req.method, p, String(e && e.stack || e));
        try { res.writeHead(500, { 'Content-Type': 'text/plain' }); res.end('500'); } catch (e2) { }
    }
});

server.listen(PORT, function () {
    log('listening on', PORT);
    console.log('dashu-road server listening on http://0.0.0.0:' + PORT);
});
