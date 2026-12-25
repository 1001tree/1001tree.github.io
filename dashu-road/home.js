'use strict';

(function () {
    var $ = function (id) { return document.getElementById(id); };

    function num(x) {
        x = Number(x) || 0;
        return Math.round(x).toLocaleString('en-US');
    }

    async function api(path, body) {
        var opt = { method: body ? 'POST' : 'GET', headers: {} };
        if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
        try {
            var r = await fetch(path, opt);
            var data = null;
            try { data = await r.json(); } catch (e) { }
            return { ok: r.ok, status: r.status, data: data || {} };
        } catch (e) {
            return { ok: false, status: 0, data: { error: '无法连接服务器' } };
        }
    }

    function setMsg(t) { $('authmsg').textContent = t || ''; }

    var meName = null;

    async function refreshMe() {
        var r = await api('/api/me');
        meName = (r.ok && r.data.name) ? r.data.name : null;
        if (r.ok && r.data.name) {
            $('userbar').hidden = false;
            $('authform').hidden = true;
            $('hello').textContent = '你好，' + r.data.name + '　最高分 ' + num(r.data.best) + '　已玩 ' + (r.data.plays || 0) + ' 局';
        } else {
            $('userbar').hidden = true;
            $('authform').hidden = false;
        }
    }

    async function refreshLeaderboard() {
        var r = await api('/api/leaderboard');
        var tbody = $('lb');
        var msg = $('lbmsg');
        tbody.innerHTML = '';
        if (!r.ok || !r.data.list) {
            msg.textContent = '排行榜不可用（未连接服务器）';
            return;
        }
        msg.textContent = r.data.list.length ? '' : '还没有成绩，来抢第一吧';
        for (var i = 0; i < r.data.list.length; i++) {
            var it = r.data.list[i];
            var tr = document.createElement('tr');
            if (meName === it.name) tr.className = 'me';
            tr.innerHTML = '<td>' + (i + 1) + '</td><td>' + esc(it.name) + '</td><td>' + num(it.best) + '</td><td>' + num(it.bestRound) + '</td>';
            tbody.appendChild(tr);
        }
    }

    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    async function doAuth(kind) {
        var name = $('username').value.trim();
        var password = $('password').value;
        if (!name || !password) { setMsg('请填写用户名和密码'); return; }
        var r = await api(kind === 'reg' ? '/api/register' : '/api/login', { name: name, password: password });
        if (r.ok) {
            setMsg(kind === 'reg' ? '注册成功，已自动登录' : '登录成功');
            $('password').value = '';
            await refreshMe();
            await refreshLeaderboard();
        } else {
            setMsg(r.data.error || '失败');
        }
    }

    $('authform').addEventListener('submit', function (e) { e.preventDefault(); doAuth('login'); });
    $('registerbtn').addEventListener('click', function () { doAuth('reg'); });
    $('logout').addEventListener('click', async function () {
        await api('/api/logout', {});
        setMsg('已退出');
        await refreshMe();
        await refreshLeaderboard();
    });
    $('startbtn').addEventListener('click', function () { location.href = 'play.html'; });

    refreshMe();
    refreshLeaderboard();
})();
