'use strict';

// 游戏页：登录态 + 结束时询问是否上传成绩
(function () {
    var me = null;
    var busy = false;
    var last = null;
    var PENDING_KEY = 'dashu-pending-v1';

    function $(id) { return document.getElementById(id); }

    function msg(t) { var el = $('submitmsg'); if (el) el.textContent = t || ''; }

    function readPending() {
        try {
            var s = localStorage.getItem(PENDING_KEY);
            if (!s) return null;
            var d = JSON.parse(s);
            if (d && typeof d.score === 'number' && typeof d.round === 'number') return d;
        } catch (e) { }
        return null;
    }

    function savePending(d) {
        try { localStorage.setItem(PENDING_KEY, JSON.stringify({ score: d.score, round: d.round })); } catch (e) { }
    }

    function clearPending() {
        try { localStorage.removeItem(PENDING_KEY); } catch (e) { }
    }

    async function jget(path) {
        try { var r = await fetch(path, { credentials: 'same-origin' }); return await r.json(); } catch (e) { return null; }
    }

    async function jpost(path, body) {
        try {
            var r = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            var d = null;
            try { d = await r.json(); } catch (e) { }
            return { ok: r.ok, status: r.status, data: d };
        } catch (e) { return { ok: false, status: 0, data: null }; }
    }

    async function refreshMe() {
        var d = await jget('/api/me');
        me = d && d.name ? d : null;
        var who = $('whoami');
        if (who) who.textContent = me ? ('已登录：' + me.name) : '未登录';
    }

    function openPrompt(d) {
        last = d;
        savePending(d);
        $('dlgscore').textContent = '得分 ' + Math.round(d.score) + ' · 回合 ' + d.round;
        $('overlay').hidden = false;
        $('uploadbtn').textContent = '上传成绩';
        $('uploadbtn').hidden = !me;
        $('uploadbtn').disabled = false;
        $('loginlink').hidden = !!me;
        if (me) $('dlgtext').textContent = '要把成绩上传到排行榜吗？';
        else $('dlgtext').textContent = '未登录 —— 登录后才能上传成绩（本局回放已保存在本机）。';
    }

    async function doUpload() {
        if (busy || !last || !me) return;
        busy = true;
        try {
            var r = await jpost('/api/score', { score: last.score, round: last.round });
            if (r.ok) {
                clearPending();
                $('dlgtext').textContent = '已上传：' + Math.round(last.score) + ' 分，最佳 ' + Math.round(r.data.best) + ' 分';
                $('uploadbtn').hidden = true;
                $('loginlink').hidden = true;
            } else {
                if (r.status === 401) { me = null; $('loginlink').hidden = false; }
                $('dlgtext').textContent = ((r.data && r.data.error) || '提交失败') + ' —— 可以点「重试上传」';
                $('uploadbtn').textContent = '重试上传';
            }
        } finally { busy = false; }
    }

    window.addEventListener('dashu:gameover', function (e) {
        var d = e.detail || { score: 0, round: 0 };
        if (d.casual) {
            msg('休闲模式：本局不计分，不能上传成绩。');
            return;
        }
        if (d.undoUsed) {
            msg('本局撤回过 —— 不计分，不会上传成绩。');
            return;
        }
        openPrompt(d);
    });

    window.addEventListener('dashu:worldcleared', function (e) {
        var d = (e && e.detail) || {};
        var nm = d.name || (d.used >= 2 ? '第三次机会' : '第二次机会');
        var t = '「' + nm + '」触发：盘面已清空，继续！';
        if (d.total) t += '（已用 ' + d.used + '/' + d.total + ' 次' + (d.left > 0 ? '，还剩 ' + d.left + ' 次' : '，已用完') + '）';
        msg(t);
    });

    window.addEventListener('load', async function () {
        await refreshMe();
        $('uploadbtn').addEventListener('click', doUpload);
        $('skipbtn').addEventListener('click', function () {
            clearPending();
            $('overlay').hidden = true;
            msg('已跳过上传（回放已保存在这台设备的「个人」页）');
        });

        // 上次死局后页面被重载/关掉 —— 把没结算的成绩补弹出来
        var p = readPending();
        if (p && $('overlay').hidden) openPrompt(p);
    });
})();
