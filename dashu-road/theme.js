'use strict';

// 主题切换：<html data-theme="road|fox|aqua|light|bloody">，选择存在 localStorage
(function () {
    // GitHub Pages 是纯静态托管，没有 /api 后端：访问 *.github.io 时自动跳到真正的服务器
    if (/(^|\.)github\.io$/i.test(location.hostname)) {
        var rel = location.pathname.replace(/^\/dashu-road(?=\/|$)/, '') || '/';
        location.replace('https://185-243-43-245.sslip.io' + rel + location.search + location.hash);
        return;
    }

    var THEMES = [
        ['road', '暗夜'],
        ['fox', '狐狸'],
        ['aqua', '碧海'],
        ['light', '白昼'],
        ['bloody', '血红']
    ];
    var KEY = 'dashu-theme';
    var root = document.documentElement;

    function valid(id) {
        for (var i = 0; i < THEMES.length; i++) if (THEMES[i][0] === id) return true;
        return false;
    }

    var saved = 'road';
    try { saved = localStorage.getItem(KEY) || 'road'; } catch (e) { }
    try {
        var q = new URLSearchParams(location.search).get('theme');
        if (q && valid(q)) saved = q;
    } catch (e) { }
    if (!valid(saved)) saved = 'road';
    root.setAttribute('data-theme', saved);

    function apply(id) {
        root.setAttribute('data-theme', id);
        try { localStorage.setItem(KEY, id); } catch (e) { }
    }

    document.addEventListener('DOMContentLoaded', function () {
        var bar = document.querySelector('.bar');
        if (!bar) return;
        var wrap = document.createElement('label');
        wrap.className = 'themewrap';
        wrap.title = '切换主题';
        var sel = document.createElement('select');
        sel.className = 'themesel';
        sel.setAttribute('aria-label', '主题');
        THEMES.forEach(function (t) {
            var o = document.createElement('option');
            o.value = t[0];
            o.textContent = '主题：' + t[1];
            sel.appendChild(o);
        });
        sel.value = saved;
        sel.addEventListener('change', function () { apply(sel.value); });
        wrap.appendChild(sel);
        bar.appendChild(wrap);
    });
})();
