'use strict';

// 游戏页：登录态 + 结束时询问是否上传成绩
(function () {
    var me = null;
    var busy = false;
    var last = null;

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
        if (who) who.textContent = me ? ('已登录：' + me.name) : '未登录';
    }

    function openPrompt(d) {
        last = d;
        $('dlgscore').textContent = '得分 ' + Math.round(d.score) + ' · 回合 ' + d.round;
        $('overlay').hidden = false;
        $('uploadbtn').hidden = !me;
        $('uploadbtn').disabled = false;
        if (me) $('dlgtext').textContent = '要把成绩上传到排行榜吗？';
        else $('dlgtext').textContent = '未登录 —— 登录后才能上传成绩（本局回放已保存在本机）。';
    }

    async function doUpload() {
        if (busy || !last || !me) return;
        busy = true;
        try {
            var r = await jpost('/api/score', { score: last.score, round: last.round });
            if (r.ok) {
                $('dlgtext').textContent = '已上传：' + Math.round(last.score) + ' 分，最佳 ' + Math.round(r.data.best) + ' 分';
                $('uploadbtn').hidden = true;
            } else {
                $('dlgtext').textContent = (r.data && r.data.error) || '提交失败';
            }
        } finally { busy = false; }
    }

    window.addEventListener('dashu:gameover', function (e) {
        openPrompt(e.detail || { score: 0, round: 0 });
    });

    window.addEventListener('dashu:worldcleared', function () {
        msg('「第二次机会」触发：第一次死局，盘面已清空，继续！');
    });

    window.addEventListener('load', async function () {
        await refreshMe();
        $('uploadbtn').addEventListener('click', doUpload);
        $('skipbtn').addEventListener('click', function () {
            $('overlay').hidden = true;
            msg('已跳过上传（回放已保存在这台设备的「个人」页）');
        });
    });
})();
