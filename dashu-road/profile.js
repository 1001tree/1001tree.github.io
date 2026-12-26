'use strict';

(function () {
    function $(id) { return document.getElementById(id); }

    function num(x) { return Math.round(Number(x) || 0).toLocaleString('en-US'); }

    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    async function loadMe() {
        try {
            var r = await fetch('/api/me', { credentials: 'same-origin' });
            var d = await r.json();
            if (d && d.name) {
                $('whoami').textContent = '已登录：' + d.name;
                $('accinfo').innerHTML =
                    '<div class="accrow"><span>玩家</span><b>' + esc(d.name) + '</b></div>' +
                    '<div class="accrow"><span>最高分</span><b>' + num(d.best) + '</b></div>' +
                    '<div class="accrow"><span>最高分回合</span><b>' + num(d.bestRound) + '</b></div>' +
                    '<div class="accrow"><span>已玩局数</span><b>' + num(d.plays) + '</b></div>';
            } else {
                $('whoami').textContent = '未登录';
                $('accinfo').innerHTML = '未登录 —— 回首页登录后可以上传成绩。';
            }
        } catch (e) {
            $('whoami').textContent = '未连接服务器';
            $('accinfo').innerHTML = '未连接服务器（本地记录仍然可以回放）。';
        }
    }

    function getRecords() {
        try {
            var a = JSON.parse(localStorage.getItem('dashu-records-v1') || '[]');
            return Array.isArray(a) ? a : [];
        } catch (e) { return []; }
    }

    function renderRecords() {
        var arr = getRecords();
        var box = $('reclist');
        box.innerHTML = '';
        if (!arr.length) {
            box.innerHTML = '<div class="msg">还没有本地记录，去玩一局吧。</div>';
            return;
        }
        arr.forEach(function (rec, i) {
            var steps = (rec.states ? rec.states.length : 1) - 1;
            var row = document.createElement('div');
            row.className = 'recrow';
            row.innerHTML = '<div class="recinfo"><b>#' + (i + 1) + '</b>' +
                '<span>分数 ' + num(rec.score) + '</span>' +
                '<span>回合 ' + num(rec.round) + '</span>' +
                '<span>步数 ' + num(steps) + '</span></div>';
            var a = document.createElement('a');
            a.className = 'btn';
            a.textContent = '▶ 回放';
            a.href = 'replay.html?i=' + i;
            row.appendChild(a);
            box.appendChild(row);
        });
    }

    $('clearrec').addEventListener('click', function () {
        if (!confirm('清空本地所有游玩记录？')) return;
        localStorage.removeItem('dashu-records-v1');
        renderRecords();
    });

    loadMe();
    renderRecords();
})();
