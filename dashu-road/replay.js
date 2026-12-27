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
