'use strict';

(function () {
    window.addEventListener('error', function (ev) {
        try {
            var el = document.getElementById('dmsg') || document.getElementById('amsg');
            if (el) el.textContent = 'JS 错误: ' + (ev.message || ev.error || ev);
        } catch (e) { }
    });

    function $(id) { return document.getElementById(id); }

    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function fmtDate(ms) {
        if (!ms) return '-';
        try { return new Date(ms).toLocaleString('zh-CN', { hour12: false }); } catch (e) { return String(ms); }
    }

    async function api(path, body) {
        var opt = { method: body ? 'POST' : 'GET', headers: {}, credentials: 'same-origin' };
        if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
        try {
            var r = await fetch(path, opt);
            var d = null;
            try { d = await r.json(); } catch (e) { }
            return { ok: r.ok, status: r.status, data: d || {} };
        } catch (e) { return { ok: false, status: 0, data: { error: '无法连接服务器' } }; }
    }

    function showLogin() {
        $('loginbox').hidden = false;
        $('adminbox').hidden = true;
        $('alogout').hidden = true;
        $('astate').textContent = '';
    }

    function showAdmin(d) {
        $('loginbox').hidden = true;
        $('adminbox').hidden = false;
        $('alogout').hidden = false;
        $('astate').textContent = '管理员';
        try { render(d); } catch (e) { $('dmsg').textContent = '渲染出错: ' + (e && e.message || e); }
    }

    function render(d) {
        $('astats').innerHTML = '<div class="accrow"><span>玩家数</span><b>' + d.users.length + '</b></div>' +
            '<div class="accrow"><span>成绩流水</span><b>' + d.runs.length + '</b></div>';

        var tb = $('utbody');
        tb.innerHTML = '';
        if (!d.users.length) tb.innerHTML = '<tr><td colspan="6" class="dim">还没有玩家</td></tr>';
        d.users.forEach(function (u) {
            var tr = document.createElement('tr');
            tr.innerHTML = '<td>' + esc(u.name) + '</td><td>' + u.best + '</td><td>' + u.bestRound + '</td><td>' + u.plays + '</td><td>' + fmtDate(u.created) + '</td>' +
                '<td><button class="btn ghost delu" data-name="' + esc(u.name) + '">删除</button></td>';
            tb.appendChild(tr);
        });
        Array.prototype.forEach.call(document.querySelectorAll('.delu'), function (b) {
            b.addEventListener('click', async function () {
                var name = b.getAttribute('data-name');
                if (!confirm('删除玩家「' + name + '」及其全部成绩？')) return;
                var r = await api('/api/admin/delete-user', { name: name });
                if (!r.ok) alert(r.data.error || '失败');
                await load();
            });
        });

        var rtb = $('rtbody');
        rtb.innerHTML = '';
        if (!d.runs.length) rtb.innerHTML = '<tr><td colspan="5" class="dim">还没有成绩</td></tr>';
        d.runs.forEach(function (r) {
            var tr = document.createElement('tr');
            tr.innerHTML = '<td>' + esc(r.name) + '</td><td>' + r.score + '</td><td>' + r.round + '</td><td>' + fmtDate(r.at) + '</td>' +
                '<td><button class="btn ghost delr" data-i="' + r.i + '">删除</button></td>';
            rtb.appendChild(tr);
        });
        Array.prototype.forEach.call(document.querySelectorAll('.delr'), function (b) {
            b.addEventListener('click', async function () {
                var i = Number(b.getAttribute('data-i'));
                if (!confirm('删除这条成绩记录？')) return;
                var r = await api('/api/admin/delete-run', { i: i });
                if (!r.ok) alert(r.data.error || '失败');
                await load();
            });
        });
    }

    async function load() {
        var r = await api('/api/admin/overview');
        if (!r.ok) { showLogin(); return; }
        showAdmin(r.data);
    }

    $('aform').addEventListener('submit', async function (e) {
        e.preventDefault();
        var pw = $('apass').value;
        if (!pw) return;
        var r = await api('/api/admin/login', { password: pw });
        if (r.ok) { $('amsg').textContent = ''; $('apass').value = ''; await load(); }
        else $('amsg').textContent = r.data.error || '口令不对';
    });

    $('alogout').addEventListener('click', async function () {
        await api('/api/admin/logout', {});
        showLogin();
    });

    $('resetscores').addEventListener('click', async function () {
        if (!confirm('清空所有成绩（保留账号，最高分归零）？')) return;
        var r = await api('/api/admin/reset', { mode: 'scores' });
        $('dmsg').textContent = r.ok ? '已清空成绩' : (r.data.error || '失败');
        await load();
    });

    $('resetall').addEventListener('click', async function () {
        if (!confirm('清空全部用户（账号、成绩、登录状态）？这不可恢复！')) return;
        var r = await api('/api/admin/reset', { mode: 'users' });
        $('dmsg').textContent = r.ok ? '已清空全部用户' : (r.data.error || '失败');
        await load();
    });

    load();
})();
