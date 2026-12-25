'use strict';

// 游戏页：登录态 + 成绩提交
(function () {
    var me = null;
    var busy = false;

    function $(id) { return document.getElementById(id); }

    function msg(t) { var el = $('submitmsg'); if (el) el.textContent = t || ''; }

    async function jget(path) {
        try { var r = await fetch(path); return await r.json(); } catch (e) { return null; }
    }

    async function jpost(path, body) {
        try {
            var r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            var d = null;
            try { d = await r.json(); } catch (e) { }
            return { ok: r.ok, data: d };
        } catch (e) { return { ok: false, data: null }; }
    }

    async function refreshMe() {
        var d = await jget('/api/me');
        me = d && d.name ? d : null;
        var who = $('whoami');
        if (who) who.textContent = me ? ('已登录：' + me.name) : '未登录 · 成绩不会上传';
    }

    async function submitScore(score, round) {
        if (busy) return;
        busy = true;
        try {
            if (!me) { msg('未登录 —— 成绩不保存（回首页登录后再玩）'); return; }
            var r = await jpost('/api/score', { score: score, round: round });
            if (r.ok) msg('成绩已提交：' + Math.round(score) + ' 分（最佳 ' + Math.round(r.data.best) + '）');
            else msg((r.data && r.data.error) || '提交失败');
        } finally { busy = false; }
    }

    window.addEventListener('dashu:gameover', function (e) {
        var d = e.detail || {};
        submitScore(d.score || 0, d.round || 0);
    });

    window.addEventListener('load', async function () {
        await refreshMe();
        try {
            if (typeof state !== 'undefined' && state.end && state.round > 0) submitScore(state.score, state.round);
        } catch (e) { }
    });
})();
