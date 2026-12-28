'use strict';

(function () {
    var UPGRADE_TITLES = {"11":"奇数专精","12":"偶数专精","13":"大数字","14":"小数字","15":"COMBO!!!","16":"MULT!!!","21":"胖宝宝可爱喵","22":"分数压缩","23":"厚积薄发","24":"为坠落的点数命名","25":"能量献祭","26":"超级电池","31":"升级!升级!升级!","32":"炸弹","33":"弱化药剂","34":"腐化","35":"Basic Farm","36":"连击保持器","41":"反物质","42":"幸运6点","43":"清洁能源","44":"难度驱动","45":"1001","46":"Elemental","51":"利息","52":"相濡以沫","53":"安全词","54":"集中精力","55":"资产清算","56":"第二次机会","61":"余温","62":"聚能环","63":"连锁采集","64":"炸弹改造","66":"丰收","17":"跃迁","18":"熵减","19":"纯净灵魂","27":"狂热","28":"六六大顺","29":"残局大师","37":"收藏家","38":"返利"};
    var $ = function (id) { return document.getElementById(id); };
    var SIZE = 6;

    var BG = { 1: '#ffe65d', 2: '#4d52e3', 3: '#861fde', 4: '#1fdbde', 5: '#ff2b75', 6: '#2bffa3', 7: '#444444' };
    var BD = { 1: '#cfba4b', 2: '#3e42b8', 3: '#6d19b4', 4: '#19b1b4', 5: '#cf235f', 6: '#23cf84', 7: '#222222' };

    var LEVEL_TITLES = { '56': ['第二次机会', '第三次机会'] };
    var rec = null, idx = 0, playing = false, timer = null, cells = [];

    function color(v) {
        return { backgroundColor: BG[v] || '#ffffff', borderColor: BD[v] || '#cfcfcf' };
    }

    function readRecord() {
        var qs = new URLSearchParams(location.search);
        var i = Number(qs.get('i') || 0);
        var arr = [];
        try { arr = JSON.parse(localStorage.getItem('dashu-records-v1') || '[]'); } catch (e) { }
        rec = (Array.isArray(arr) && arr[i]) ? arr[i] : null;
    }

    function buildBoard() {
        var board = $('board');
        board.style.setProperty('--cols', SIZE);
        for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
            var c = document.createElement('div');
            c.className = 'cell replaycell';
            board.appendChild(c);
            cells.push(c);
        }
    }

    // —— 回放中重算「数字权重 / 每块得分 / 难度」所需的小工具（与 game.js 的公式保持一致）——
    function fmtR(x, d) {
        if (d == null) d = 2;
        if (!isFinite(x)) return '∞';
        if (Math.abs(x) >= 1e9) return x.toExponential(2).replace('e+', 'e');
        var s = (+x).toFixed(d).replace(/\.?0+$/, '') || '0';
        var p = s.split('.');
        p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return p.join('.');
    }
    function pctR(x) { return (x * 100).toFixed(2) + '%'; }
    function lvlIn(st, id) { var n = 0, u = st.u || []; for (var i = 0; i < u.length; i++) if (u[i] === id) n++; return n; }
    function safeWordPOf(st) { var l = lvlIn(st, 53); return l ? [0.45, 0.55, 2 / 3][Math.min(l, 3) - 1] : 0; }
    function removed33Of(st) { var l = lvlIn(st, 33); return (l >= 2 ? 1 : 0) + (l >= 4 ? 1 : 0) + (l >= 5 ? 1 : 0); }
    function diffOf(st) {
        var score = st.s, round = st.r;
        var diff = 33 * (1 / (1 + Math.pow(2, -(score - 5000) / 1000)) - 1 / 33) / 32 + Math.pow(round, 0.9) / 400 + (Math.log2(score + 1024) - 10) / 5;
        var l33 = lvlIn(st, 33);
        if (l33) diff *= (1 - [0.16, 0.20, 0.25, 0.33, 0.42][Math.min(l33, 5) - 1]);
        var casual = (typeof st.k === 'number') ? !!st.k : (SIZE === 7);
        if (casual) diff = Math.min(diff, 1);
        return diff;
    }
    function skipBaseOf(d) {
        if (d <= 2) return 0;
        if (d <= 3) return (d - 2) * 0.55;
        if (d <= 4) return 0.55 + (d - 3) * 0.30;
        if (d <= 5) return 0.85 + (d - 4) * 0.15;
        if (d <= 6) return 1.00 + (d - 5) * 0.20;
        return 1.20;
    }
    function skipChanceOf(st, diff) {
        return Math.max(0, Math.min(1.2, skipBaseOf(diff) - safeWordPOf(st) / 2));
    }
    function spawnChancesOf(st, diff) {
        var x = diff - 1;   // 生成 1~5 从难度 1 开始算
        if (x <= 0) return [];
        var p = safeWordPOf(st), arr = [];
        var y = Math.max(0, x - removed33Of(st));   // 33 整体扣掉再拆整数/余数
        if (y <= 0) return arr;
        var whole = Math.floor(y);
        for (var k = 0; k < whole; k++) arr.push(Math.max(0, 1 - p));
        var frac = y - Math.floor(y);
        if (frac > 1e-9) arr.push(Math.max(0, frac - p));
        return arr;
    }
    function weightOf(st, diff, points) {
        var exps = [1.6, 1.4, 1.25, 1.0, 0.7, 0.5];
        var cuts = [0.6, 0.3, 0, 0.3, 0.6, 1];
        var w = [];
        for (var i = 0; i < 6; i++) w[i] = Math.pow(5 * diff + 1, exps[i]) - cuts[i];
        var l41 = lvlIn(st, 41);
        if (l41) {
            var e41 = Math.pow(5 * diff + 1, [1.1, 1.15, 1.2][Math.min(l41, 3) - 1]) - 1;
            var ai = l41 >= 2 ? [0, 1] : [0];
            for (var j = 0; j < ai.length; j++) w[ai[j]] -= e41;
        }
        var l21 = lvlIn(st, 21);
        if (l21) {
            var e21 = Math.pow(5 * diff + 1, 0.65) - 1;
            for (var k2 = 3; k2 < 6; k2++) w[k2] += e21;
            if (l21 >= 2) { var f21 = l21 >= 3 ? 1.33 : 1.25; for (var k3 = 3; k3 < 6; k3++) w[k3] *= f21; }
            var af = l21 >= 3 ? 1 : (l21 === 2 ? 1 / 2 : 0);
            var cut = e21 * af;
            if (cut) for (var k4 = 0; k4 < 3; k4++) w[k4] -= cut;
        }
        var total = w[0] + w[1] + w[2] + w[3] + w[4] + w[5];
        return w[points - 1] / total;
    }
    function draw() {
        if (!rec) return;
        var st = rec.states[idx];
        for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
            var el = cells[y * SIZE + x];
            var v = st.b[y * SIZE + x];
            el.textContent = (v >= 1 && v <= 6) ? v : '';
            var c = color(v);
            el.style.backgroundColor = c.backgroundColor;
            el.style.borderColor = c.borderColor;
        }
        $('score').textContent = Math.round(st.s).toLocaleString('en-US');
        $('points').textContent = (+st.p).toFixed(1);
        $('round').textContent = st.r;
        $('step').textContent = idx;
        $('total').textContent = rec.states.length - 1;
        $('combo').textContent = st.c ? (+st.c).toFixed(2) + ' COMBO' : '　';
        $('gain').textContent = st.g ? '+' + (+st.g).toFixed(2) : '　';
        var hand = $('hand');
        hand.textContent = st.h === 7 ? '💣' : st.h;
        var hc = color(st.h);
        hand.style.backgroundColor = hc.backgroundColor;
        hand.style.borderColor = hc.borderColor;
        $('mults').innerHTML = '<div>COMBO倍率 +' + (+st.m[0]).toFixed(2) + '</div><div>MUTI倍率 +' + (+st.m[1]).toFixed(2) + '</div><div>基础分倍率 ×' + (+st.m[2]).toFixed(2) + '</div>';
        // —— 数字权重 / 数字基础分 / 难度（按该步快照重算）——
        var dcur = diffOf(st);
        var wh = '';
        for (var wi = 1; wi <= 6; wi++) wh += '<div class="gitem"><div>' + wi + '点 ' + pctR(weightOf(st, dcur, wi)) + '</div></div>';
        $('weights').innerHTML = wh;
        var sh = '';
        for (var si = 0; si < 6; si++) {
            var sv = st.bs[si] * st.bm[si];
            sh += '<div class="gitem"><div>' + (si + 1) + '点 ' + fmtR(sv) + ' 分</div></div>';
        }
        $('scores').innerHTML = sh;
        var dh = '<div>难度系数 ' + fmtR(dcur) + '</div>';
        var psw = safeWordPOf(st);
        if (psw > 0) dh += '<div>安全词：生成概率 −' + fmtR(psw * 100, 1) + '%，跳过概率 −' + fmtR(psw * 50, 1) + '%</div>';
        var chs = spawnChancesOf(st, dcur);
        if (chs.length) dh += '<div>生成点数1~5：' + chs.map(function (x) { return Math.round(x * 100) + '%'; }).join(' / ') + '</div>';
        var skp = skipChanceOf(st, dcur);
        if (skp > 0) dh += '<div>跳过合成判定概率 ' + (Math.round(skp * 1000) / 10) + '%</div>';
        $('diffbox').innerHTML = dh;
        var ownedIds = st.u || [];
        var oc = {}, oo = [];
        ownedIds.forEach(function (id) { if (!oc[id]) oo.push(id); oc[id] = (oc[id] || 0) + 1; });
        $('rowned').innerHTML = oo.length ? oo.map(function (id) { var n = oc[id]; var lt = LEVEL_TITLES[id]; var tx = lt ? lt[Math.min(n, lt.length) - 1] : (UPGRADE_TITLES[id] || ('#' + id)) + (n > 1 ? ' ' + ['I','II','III','IV','V'][n - 1] : ''); return '<span class="ownedpill">' + tx + '</span>'; }).join('') : '<span class="ownednone">暂无</span>';
        $('range').value = idx;
        $('prev').disabled = idx <= 0;
        $('next').disabled = idx >= rec.states.length - 1;
    }

    function go(i) {
        if (!rec) return;
        idx = Math.max(0, Math.min(rec.states.length - 1, i));
        draw();
        if (idx >= rec.states.length - 1) stopPlay();
    }

    function stopPlay() {
        playing = false;
        if (timer) { clearTimeout(timer); timer = null; }
        $('playbtn').textContent = '▶ 自动';
    }

    function tick() {
        if (!playing) return;
        if (idx >= rec.states.length - 1) { stopPlay(); return; }
        idx++;
        draw();
        var sp = Math.max(0.2, Number($('speed').value) || 2);
        timer = setTimeout(tick, 1000 / sp);
        if (idx >= rec.states.length - 1) stopPlay();
    }

    function startPlay() {
        if (!rec) return;
        if (idx >= rec.states.length - 1) idx = 0;
        playing = true;
        $('playbtn').textContent = '⏸ 暂停';
        tick();
    }

    function init() {
        readRecord();
        if (rec && rec.states && rec.states[0] && rec.states[0].b) {
            var bn = Math.round(Math.sqrt(rec.states[0].b.length));
            if (bn === 6 || bn === 7) SIZE = bn;
        }
        buildBoard();
        if (!rec) {
            $('rmsg').textContent = '没有找到这条记录（可能已被清空）。';
            $('prev').disabled = true; $('next').disabled = true; $('playbtn').disabled = true;
            return;
        }
        $('range').max = rec.states.length - 1;
        idx = 0;
        draw();

        $('prev').addEventListener('click', function () { stopPlay(); go(idx - 1); });
        $('next').addEventListener('click', function () { stopPlay(); go(idx + 1); });
        $('playbtn').addEventListener('click', function () { if (playing) stopPlay(); else startPlay(); });
        $('range').addEventListener('input', function () { stopPlay(); go(Number($('range').value)); });

        window.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft') { stopPlay(); go(idx - 1); }
            else if (e.key === 'ArrowRight') { stopPlay(); go(idx + 1); }
        });
    }

    init();
})();
