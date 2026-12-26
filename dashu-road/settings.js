'use strict';

// 大数之路 · 设置（动画 / 练习模式）—— 右上角按钮 + 模态框，存 localStorage
(function () {
    var KEY = 'dashu-settings-v1';
    var DEFAULTS = { anim: 'full', practice: false, formula: false, casual: false };

    function read() {
        try {
            var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
            var anim = (o.anim === 'full' || o.anim === 'simple' || o.anim === 'none') ? o.anim : DEFAULTS.anim;
            return { anim: anim, practice: !!o.practice, formula: !!o.formula, casual: !!o.casual };
        } catch (e) { return { anim: DEFAULTS.anim, practice: DEFAULTS.practice, formula: DEFAULTS.formula, casual: DEFAULTS.casual }; }
    }

    function write(s) {
        try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { }
    }

    function apply(s) {
        try { document.documentElement.setAttribute('data-anim', s.anim); } catch (e) { }
    }

    var cur = read();
    apply(cur);

    window.DashuSettings = {
        get: function () { return read(); },
        set: function (patch) {
            cur = read();
            if (patch && typeof patch.anim === 'string') cur.anim = patch.anim;
            if (patch && typeof patch.practice === 'boolean') cur.practice = patch.practice;
            if (patch && typeof patch.formula === 'boolean') cur.formula = patch.formula;
            if (patch && typeof patch.casual === 'boolean') cur.casual = patch.casual;
            write(cur);
            apply(cur);
            try { window.dispatchEvent(new CustomEvent('dashu:settingschange', { detail: cur })); } catch (e) { }
        }
    };

    document.addEventListener('DOMContentLoaded', function () {
        var bar = document.querySelector('.bar');

        // 右上角「设置」按钮
        if (bar) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'settingsbtn';
            btn.className = 'btn ghost';
            btn.textContent = '设置';
            btn.addEventListener('click', function () { openModal(); });
            bar.appendChild(btn);
        }

        // 模态框
        var modal = document.createElement('div');
        modal.id = 'settingsmodal';
        modal.className = 'overlay';
        modal.hidden = true;
        modal.innerHTML =
            '<div class="dialog settings-dialog">' +
              '<div class="dlgtitle">设置</div>' +
              '<div class="setrow">' +
                '<span class="setlabel">动画</span>' +
                '<label class="opt"><input type="radio" name="animopt" value="full"> 完整</label>' +
                '<label class="opt"><input type="radio" name="animopt" value="simple"> 简洁</label>' +
                '<label class="opt"><input type="radio" name="animopt" value="none"> 无</label>' +
              '</div>' +
              '<div class="setrow">' +
                '<label class="opt"><input type="checkbox" id="practiceopt"> 练习模式</label>' +
              '</div>' +
              '<div class="setrow">' +
                '<label class="opt"><input type="checkbox" id="formulaopt"> 详细公式</label>' +
              '</div>' +
              '<div class="setrow">' +
                '<label class="opt"><input type="checkbox" id="casualopt"> 休闲模式</label>' +
                '<div class="sethint">难度上限 1 · 能量获取 ×2（只翻倍获取，消耗不翻倍）· 盘面 7×7 · 不能上传成绩</div>' +
              '</div>' +
              '<div class="dlgbtns"><button type="button" id="settingsclose" class="btn">关闭</button></div>' +
            '</div>';
        document.body.appendChild(modal);

        var radios = modal.querySelectorAll('input[name="animopt"]');
        var cb = modal.querySelector('#practiceopt');
        var fcb = modal.querySelector('#formulaopt');
        var ccb = modal.querySelector('#casualopt');

        function inGame() {
            try {
                var st = JSON.parse(localStorage.getItem('dashu-road-v1') || 'null');
                return !!(st && st.end === false);
            } catch (e) { return false; }
        }

        function sync() {
            var s = read();
            for (var i = 0; i < radios.length; i++) radios[i].checked = (radios[i].value === s.anim);
            if (cb) cb.checked = !!s.practice;
            if (fcb) fcb.checked = !!s.formula;
            if (ccb) { ccb.checked = !!s.casual; ccb.disabled = inGame(); }   // 游戏进行中不可开关
        }

        for (var i = 0; i < radios.length; i++) {
            radios[i].addEventListener('change', function () { window.DashuSettings.set({ anim: this.value }); });
        }
        if (cb) cb.addEventListener('change', function () { window.DashuSettings.set({ practice: cb.checked }); });
        if (fcb) fcb.addEventListener('change', function () { window.DashuSettings.set({ formula: fcb.checked }); });
        if (ccb) ccb.addEventListener('change', function () { window.DashuSettings.set({ casual: ccb.checked }); });

        modal.querySelector('#settingsclose').addEventListener('click', function () { modal.hidden = true; });
        modal.addEventListener('click', function (e) { if (e.target === modal) modal.hidden = true; });
        window.addEventListener('keydown', function (e) { if (e.key === 'Escape') modal.hidden = true; });

        function openModal() { sync(); modal.hidden = false; }
        window.addEventListener('storage', function () { if (!modal.hidden) sync(); });
        sync();
    });
})();
