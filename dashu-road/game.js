'use strict';

// 大数之路（1001tree 世界 205）独立版
// 原逻辑见 js/world/205.js —— 这里把底层引擎剥离，只留玩法本身。

let SIZE = 6;
const SAVE_KEY = 'dashu-road-v1';

const UPGRADES = {
    11: { title: '奇数专精', desc: '每次合成奇数时，所有奇数的基础分+0.1/0.3/0.5', cost: 5 },
    12: { title: '偶数专精', desc: '每次合成偶数时，所有偶数的基础分+0.2/0.4/0.6', cost: 6 },
    13: { title: '大数字', desc: '每次合成4、5、6时，提升0.02的基础分倍率', cost: 9 },
    14: { title: '小数字', desc: '每次合成1、2、3时，获得0.05×点数分能量', cost: 14 },
    15: { title: 'COMBO!!!', desc: '保持在2combo以上的每回合提升0.05的combo倍率', cost: 10 },
    16: { title: 'MULT!!!', desc: '合成时，每块提升0.005的mult倍率；一回合合成5块及以上时，这一回合的提升×1.5', cost: 11 },
    21: { title: '胖宝宝可爱喵', maxLevel: 3, costs: [16, 51, 93], desc: ['增加4、5、6点的生成概率', '4、5、6 权重 ×1.25，并降低 1、2、3 的生成概率（削弱量=增幅×1/2）', '4、5、6 权重 ×1.33，并降低 1、2、3 的生成概率（削弱量=增幅）'], effectDisplay: () => { const l21 = upgradeLevel(21); if (!l21) return ''; const e21 = effectValue(21); const f21 = l21 >= 3 ? 1.33 : (l21 === 2 ? 1.25 : 1); const af21 = l21 >= 3 ? 1 : (l21 === 2 ? 0.5 : 0); const up = [4, 5, 6].map(function (i) { const b = getWeightParts(i).base; return fmt((b + e21) * f21 - b, 3); }); let s = '4/5/6 权重 +' + up.join('/'); if (af21 > 0) s += '；1/2/3 −' + fmt(e21 * af21, 3); return s; } },
    22: { title: '分数压缩', maxLevel: 2, costs: [0, 420], desc: ['你的分数获取被平方根，这有助于降低游戏难度系数并帮你完成一些东西，hehehe', '取消分数平方根，分数获取恢复线性'] },
    23: { title: '厚积薄发', desc: '你需要拥有分数压缩才能购买这个，你的分数获取基于log2(分数)²提升', cost: () => (hasUpgrade(22) ? 37 : Infinity), effectDisplay: () => `×${fmt(effectValue(23))}` },
    24: { title: '为坠落的点数命名', desc: '每回合点数会下落一格', cost: 24 },
    25: { title: '能量献祭', desc: '每回合消耗有效能量的1%并转换为点数分倍率；有效能量 = √(能量/300)×300（≤300 时为能量本身）', cost: 7, effectDisplay: () => { const eng = effEnergy(state.points) * 0.01; const inc = [1, 2, 3, 4, 5, 6].map(function (i) { return fmt(eng / i / 6, 4); }); return '−' + fmt(eng, 4) + ' 能量/回合 · bmult+' + inc.join('/'); } },
    26: { title: '超级电池', desc: '每回合对每个点数独立判定升级，成功率=基础概率÷所有有数字格子的数量', cost: 35 },
    31: { title: '升级!升级!升级!', maxLevel: 2, costs: [12, 24], desc: ['增加升级的刷新数量由4至8', '增加升级的刷新数量由8至12'] },
    32: { title: '炸弹', desc: '固定8%概率生成炸弹，炸掉一个块', cost: 20 },
    33: { title: '弱化药剂', maxLevel: 5, costs: [10, 21, 57, 125, 268], desc: ['降低16%难度', '降低20%难度，累计消除1次生成判定', '降低25%难度', '降低33%难度，累计消除2次生成判定', '降低42%难度，累计消除3次生成判定'] },
    34: { title: '腐化', maxLevel: 3, costs: [28, 56, 135], desc: ['33%概率清除1个1点或2点（卡内可开关要清除的数字）', '50%概率清除1~2个1点或2点（卡内可开关要清除的数字）', '66%概率清除1~3个1点、2点或3点（卡内可开关要清除的数字）'] },
    35: { title: 'Basic Farm', desc: '每回合保持的combo数增加所有点数0.01基础分数', cost: 13 },
    36: { title: '连击保持器', maxLevel: 3, costs: [27, 81, 169], desc: ['连击起点变为0.25combo，且连击+35%', '连击起点变为0.5combo，且连击+50%', '连击起点变为1combo，且连击+65%；同回合第2次起每次合成再+35%'] },
    41: { title: '反物质', maxLevel: 3, costs: [31, 52, 124], desc: ['降低1的生成概率，但1、2、3点的得分反转', '降低1、2的生成概率，但1、2、3点的得分反转', '降低1、2的生成概率，但1、2点的得分反转'], effectDisplay: () => `权重-${fmt(effectValue(41))}` },
    42: { title: '幸运6点', desc: '购买时6点基础分+66', cost: 8, onPurchase() { state.basic[5] += 66; } },
    43: { title: '清洁能源', desc: '每回合产生 0.1 + 0.00025×回合数 的能量', cost: 17, effectDisplay: () => `+${fmt(0.1 + 0.00025 * (state.round + 1), 4)} 能量` },
    44: { title: '难度驱动', desc: '每回合基础分倍率 += diff² / 500', cost: 33, effectDisplay: () => `倍率+${fmt(getDiff() * getDiff() / 500, 4)}` },
    45: { title: '1001', desc: '73;32;65;77;<br>32;71;65;89;', cost: 28 },
    46: { title: 'Elemental', desc: '合成时，增加基础分、combo分、muti分和基础分倍率，概率获得额外combo、额外基础分和额外能量', cost: 159 },
    51: { title: '利息', maxLevel: 3, costs: [19, 46, 173], desc: ['每回合分数×1.005', '每回合分数×1.01', '每回合分数×1.02'] },
    52: { title: '相濡以沫', desc: 'combo的一半加成mult，mult的一半加成combo', cost: 30 },
    53: { title: '安全词', maxLevel: 3, costs: [32, 128, 256], desc: ['生成概率 −45%，跳过概率 −22.5%', '生成概率 −55%，跳过概率 −27.5%', '生成概率 −66.7%，跳过概率 −33.3%'] },
    54: { title: '集中精力', desc: '合成获得的得分降低50%，但每次合成加成6点的1基础分和0.01基础分倍率', cost: 21 },
    55: { title: '资产清算', desc: '将分数清零', cost: () => 4 + upgradeLevel(55) * upgradeLevel(55), maxLevel: Infinity, onPurchase() { state.score = 0; } },
    56: { title: '第二次机会', levelTitles: ['第二次机会', '第三次机会'], maxLevel: 2, costs: [137, 375], desc: ['第一次死局时，清除盘面上所有数字', '第二次死局时，再次清除盘面上所有数字'] },
    61: { title: '余温', maxLevel: 3, costs: [20, 57, 139], desc: ['没有合成发生的回合，COMBO 保留 1/3；降到 0.1 以下则清零', '没有合成发生的回合，COMBO 保留 1/2；降到 0.1 以下则清零', '没有合成发生的回合，COMBO 保留 2/3；降到 0.1 以下则清零'] },
    62: { title: '聚能环', desc: '没有合成发生的回合，额外获得 0.2 + 0.00035×回合数 的能量', cost: 18, effectDisplay: () => `+${fmt(0.2 + 0.00035 * (state.round + 1), 4)} 能量` },
    63: { title: '连锁采集', maxLevel: 4, costs: [30, 70, 145, 280], desc: ['合成时每块使本次合成得分 +15%，每次合成使本回合后续合成得分 +25%', '合成时每块使本次合成得分 +18%，每次合成使本回合后续合成得分 +40%', '合成时每块使本次合成得分 +21%，每次合成使本回合后续合成得分 +58%', '合成时每块使本次合成得分 +25%，每次合成使本回合后续合成得分 +75%'] },
    64: { title: '炸弹改造', desc: '炸弹的出现概率从 8% 提升到 12%（需要先有「炸弹」）', cost: () => (hasUpgrade(32) ? 25 : Infinity) },
    66: { title: '丰收', maxLevel: 2, costs: [26, 185], desc: ['合成获得的能量 ×1.25', '合成获得的能量 ×1.5，且「小数字」的效果 ×1.5'] },
    17: { title: '跃迁', maxLevel: 3, costs: [31, 82, 184], desc: ['合成得到的点数有 5% 概率额外 +1 级', '合成得到的点数有 12% 概率额外 +1 级', '合成得到的点数有 20% 概率额外 +1 级'] },
    18: { title: '熵减', maxLevel: 2, costs: [93, 207], desc: ['放置点数后，随机移动 1 个未和同点数相连的点数到同点数附近（没有目标则跳过）', '放置点数后，随机移动 2 个未和同点数相连的点数到同点数附近（没有目标则跳过）'] },
    19: { title: '纯净灵魂', maxLevel: 3, costs: [21, 46, 95], requires: 34, desc: ['「腐化」每清除 1 个数字，额外获得 0.5 能量', '「腐化」每清除 1 个数字，额外获得 1 能量', '「腐化」每清除 1 个数字，额外获得 2 能量'] },
    27: { title: '狂热', maxLevel: 3, costs: [28, 70, 170], desc: ['一回合合成 3 次及以上时，该回合得分 ×2', '一回合合成 3 次及以上时，该回合得分 ×3', '一回合合成 3 次及以上时，该回合得分 ×5'] },
    28: { title: '六六大顺', desc: '如果本回合合成过 6 点（含正在进行的这次），本回合每次合成额外 +1 块', cost: 88 },
    29: { title: '残局大师', maxLevel: 3, costs: [27, 75, 163], desc: ['放置点数后，盘面每有 1 个已占用格子，本回合合成得分 +0.75%', '放置点数后，盘面每有 1 个已占用格子，本回合合成得分 +1.5%', '放置点数后，盘面每有 1 个已占用格子，本回合合成得分 +2.25%'] },
    37: { title: '收藏家', maxLevel: 3, costs: [28, 70, 180], desc: ['每拥有一种不同升级，每回合基础分倍率累加 +0.0005', '每拥有一种不同升级，每回合基础分倍率累加 +0.0012', '每拥有一种不同升级，每回合基础分倍率累加 +0.002'] },
    38: { title: '返利', maxLevel: 3, costs: [3, 17, 51], desc: ['购买升级后，返还本次花费的 5% 能量', '购买升级后，返还本次花费的 10% 能量', '购买升级后，返还本次花费的 15% 能量'] },
};
const UPGRADE_IDS = Object.keys(UPGRADES).map(Number);

function blankState() {
    return {
        board: Array.from({ length: SIZE }, () => Array(SIZE).fill(0)),
        hand: 1,
        upcoming: [],
        score: 0,
        points: 0,
        combo: 0,
        getscore: 0,
        round: 0,
        end: true,
        basic: [1, 4, 9, 16, 25, 36],
        bmult: [1, 1, 1, 1, 1, 1],
        mult: [0, 0, 1],
        upgrades: [],
        offer: [],
        worldUsed: 0,
        undoUsed: false,
        casual: false,
        rotMask: [true, true, true],
    };
}

let state = blankState();

/* ---------------- 设置 / 练习模式 / 动画状态 ---------------- */

let animQueue = [];
let animLock = false;
let turnEnergySpent = 0;
let placedOccupied = 0;   // 29 残局大师：落子后盘面已占用格子数
let skipMemo = {};        // 本回合各合成组的「跳过」结论（同一组只判一次）
let sawSixThisTurn = false;   // 28 六六大顺：本回合是否已合成过 6 点
let turnBlockCount = 0;
let turnTileCount = 0;
let turnMult16 = 0;
let practiceHist = [];
let practiceRedo = [];

function getSettings() {
    try {
        var o = JSON.parse(localStorage.getItem('dashu-settings-v1') || '{}') || {};
        return { anim: o.anim || 'full', practice: !!o.practice, formula: !!o.formula, casual: !!o.casual };
    } catch (e) { return { anim: 'full', practice: false, formula: false, casual: false }; }
}

function animMode() {
    try { return document.documentElement.getAttribute('data-anim') || 'full'; } catch (e) { return 'full'; }
}

// 可复现的伪随机数（练习模式：撤回后再做同样的操作 → 结果完全一致）
function mulberry32(a) {
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        var t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/* ---------------- 小工具 ---------------- */

function addCommas(s) {
    const p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return p.join('.');
}
function fmt(x, d = 2) {
    if (!isFinite(x)) return '∞';
    if (Math.abs(x) >= 1e9) return x.toExponential(2).replace('e+', 'e').replace(/\.?0+e/, 'e');
    return addCommas((+x).toFixed(d).replace(/\.?0+$/, '') || '0');
}
function fmtWhole(x) {
    if (!isFinite(x)) return '∞';
    return Math.round(x).toLocaleString('en-US');
}
function pct(p) { return (p * 100).toFixed(2) + '%'; }

function idtoxy(id) { return { x: id % 100 - 1, y: Math.floor(id / 100) - 1 }; }
function xytoid(x, y) { return 100 * y + x + 101; }

function chooseFromArray(array, count) {
    const totalCount = Math.min(count, array.length);
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, totalCount);
}

function chooseWeightInArray(array) {
    let totalWeight = 0;
    for (const [item, weight] of array) totalWeight += weight;
    const random = Math.random() * totalWeight;
    let currentWeight = 0;
    for (const [item, weight] of array) {
        currentWeight += weight;
        if (random <= currentWeight) return item;
    }
}

/* ---------------- 规则 ---------------- */

function hasUpgrade(id) { return state.upgrades.indexOf(id) >= 0; }

function upgradeLevel(id) {
    let n = 0;
    for (let i = 0; i < state.upgrades.length; i++) if (state.upgrades[i] === id) n++;
    return n;
}

function descFor(id, level) {
    const u = UPGRADES[id];
    if (Array.isArray(u.desc)) {
        const i = Math.max(0, Math.min(level - 1, u.desc.length - 1));
        return u.desc[i];
    }
    return u.desc;
}

function romanNum(n) {
    return ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n - 1] || String(n);
}

function safeWordP() {
    const l = upgradeLevel(53);
    return l ? [0.45, 0.55, 2 / 3][Math.min(l, 3) - 1] : 0;
}

// 难度 → 跳过合成的基础概率（折线，未计安全词）
function skipMergeChanceBase(d) {
    if (d <= 2) return 0;
    if (d <= 3) return (d - 2) * 0.55;                 // 2→3：0 → 55%
    if (d <= 4) return 0.55 + (d - 3) * 0.30;          // 3→4：55% → 85%
    if (d <= 5) return 0.85 + (d - 4) * 0.15;          // 4→5：85% → 100%
    if (d <= 6) return 1.00 + (d - 5) * 0.20;          // 5→6：100% → 120%
    return 1.20;
}

// 安全词：跳过合成概率按 1/2 系数减少（− p/2 个百分点）
function skipMergeChance() {
    return Math.max(0, Math.min(1.2, skipMergeChanceBase(getDiff()) - safeWordP() / 2));
}

// 每回合的 1~5 生成判定（已扣安全词 p）：每 1 难度一次 100% 判定 + 余数一次按比例判定
function removed33() {
    // 33 弱化药剂：Ⅱ/Ⅳ/Ⅴ 级各多消除一次（整数次）生成判定
    const l = upgradeLevel(33);
    return (l >= 2 ? 1 : 0) + (l >= 4 ? 1 : 0) + (l >= 5 ? 1 : 0);
}

function spawnChances() {
    // 生成 1~5 从难度 1 开始算：驱动量 x = d − 1（难度 ≤1 不生成）
    const x = getDiff() - 1;
    if (x <= 0) return [];
    const p = safeWordP();
    const arr = [];
    const y = Math.max(0, x - removed33());   // 33 先把 x 整体扣掉再拆整数/余数（余数也能被删）
    if (y <= 0) return arr;
    const whole = Math.floor(y);
    for (let k = 0; k < whole; k++) arr.push(Math.max(0, 1 - p));
    const frac = y - Math.floor(y);
    if (frac > 1e-9) arr.push(Math.max(0, frac - p));
    return arr;
}

function getDiff() {
    let score = state.score;
    let round = state.round;
    let diff = 33 * (1 / (1 + Math.pow(2, -(score - 5000) / 1000)) - 1 / 33) / 32 + Math.pow(round, 0.9) / 400 + (Math.log2(score + 1024) - 10) / 5;
    const l33 = upgradeLevel(33);
    if (l33) diff *= (1 - [0.16, 0.20, 0.25, 0.33, 0.42][Math.min(l33, 5) - 1]);
    if (state.casual) diff = Math.min(diff, 1);   // 休闲模式：难度上限 1
    return diff;
}

function effEnergy(p) {
    // 25 能量献祭：能量 >300 时按 √(p/300)×300 折算的「有效能量」
    return p > 300 ? Math.sqrt(p / 300) * 300 : p;
}
function effectValue(id) {
    switch (id) {
        case 21: return Math.pow(5 * getDiff() + 1, 0.65) - 1;   // 原值：4、5、6 的增幅 / 1、2、3 的削弱基数
        case 23: return Math.pow(Math.log2(state.points + 2), 2);
        case 31: return upgradeLevel(31) >= 2 ? 12 : 8;
        case 32: return 19;
        case 41: {
            const exps = [1.1, 1.15, 1.2];
            const l41 = Math.min(Math.max(upgradeLevel(41), 1), 3);
            return Math.pow(5 * getDiff() + 1, exps[l41 - 1]) - 1;
        }
    }
    return 0;
}

function getEffect(id, def) { return hasUpgrade(id) ? effectValue(id) : def; }

function upgradeCost(id) {
    const u = UPGRADES[id];
    if (u.requires && !hasUpgrade(u.requires)) return Infinity;
    if (u.costs) return u.costs[Math.min(upgradeLevel(id), u.costs.length - 1)];
    const c = u.cost;
    return typeof c === 'function' ? c() : c;
}

function antiIdx() {
    const l = upgradeLevel(41);
    if (!l) return [];
    if (l >= 2) return [0, 1];
    return [0];
}

function anti21Factor() {
    const l = upgradeLevel(21);
    return l >= 3 ? 1 : (l === 2 ? 1 / 2 : 0);
}

function getWeight(points) {
    let diff = getDiff();
    const a41 = antiIdx();
    const e41 = effectValue(41);
    const weight = [
        Math.pow(5 * diff + 1, 1.6) - 0.6,
        Math.pow(5 * diff + 1, 1.4) - 0.3,
        Math.pow(5 * diff + 1, 1.25),
        Math.pow(5 * diff + 1, 1) - 0.3,
        Math.pow(5 * diff + 1, 0.7) - 0.6,
        Math.pow(5 * diff + 1, 0.5) - 1,
    ];
    for (let k = 0; k < a41.length; k++) weight[a41[k]] -= e41;
    if (hasUpgrade(21)) {
        const e21 = effectValue(21);
        const l21 = upgradeLevel(21);
        for (let k = 3; k < 6; k++) weight[k] += e21;     // 4、5、6：Ⅰ 级按原值增幅
        if (l21 >= 2) {
            const f21 = l21 >= 3 ? 1.33 : 1.25;            // 升级后：4、5、6 权重 ×1.25（II）/ ×1.33（III）
            for (let k = 3; k < 6; k++) weight[k] *= f21;
        }
        const cut = e21 * anti21Factor();                  // 1、2、3：按削弱权重减幅（II 1/3，III 1/2）
        if (cut) for (let k = 0; k < 3; k++) weight[k] -= cut;
    }
    let total = weight.reduce((a, b) => a + b, 0);
    return weight[points - 1] / total;
}

function getWeightParts(points) {
    // 基础权重（公式部分） + 额外权重（升级 21 / 41 的修正）
    let diff = getDiff();
    const idx = points - 1;
    const exps = [1.6, 1.4, 1.25, 1.0, 0.7, 0.5];
    const cuts = [0.6, 0.3, 0, 0.3, 0.6, 1];
    const base = Math.pow(5 * diff + 1, exps[idx]) - cuts[idx];
    let extra = 0;
    if (antiIdx().indexOf(idx) >= 0) extra -= effectValue(41);
    if (hasUpgrade(21)) {
        if (idx > 2) {
            const e21 = effectValue(21);
            const l21 = upgradeLevel(21);
            let w = base + e21;
            if (l21 >= 2) w *= (l21 >= 3 ? 1.33 : 1.25);
            extra += w - base;
        } else {
            extra -= effectValue(21) * anti21Factor();
        }
    }
    return { base: base, extra: extra };
}
function getColor(data) {
    const bg = { 1: '#ffe65d', 2: '#4d52e3', 3: '#861fde', 4: '#1fdbde', 5: '#ff2b75', 6: '#2bffa3', 7: '#444444' };
    const bd = { 1: '#cfba4b', 2: '#3e42b8', 3: '#6d19b4', 4: '#19b1b4', 5: '#cf235f', 6: '#23cf84', 7: '#222222' };
    return { backgroundColor: bg[data] || '#ffffff', borderColor: bd[data] || '#cfcfcf' };
}

function getRandomNum() {
    // 64「炸弹改造」：炸弹概率 8% → 20%
    if (hasUpgrade(32) && Math.random() < (hasUpgrade(64) ? 0.12 : 0.08)) return 7;
    return chooseWeightInArray([
        [1, getWeight(1)], [2, getWeight(2)], [3, getWeight(3)],
        [4, getWeight(4)], [5, getWeight(5)], [6, getWeight(6)],
    ]);
}

function switchUpgrade() {
    state.offer = chooseFromArray(UPGRADE_IDS, getEffect(31, 4));
}

/* ---------------- 核心：落子 + 合成 ---------------- */

function start() {
    state.casual = !!getSettings().casual;
    SIZE = state.casual ? 7 : 6;
    state.board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
    state.score = 0;
    state.getscore = 0;
    state.combo = 0;
    state.basic = [1, 4, 9, 16, 25, 36];
    state.bmult = [1, 1, 1, 1, 1, 1];
    state.mult = [0, 0, 1];
    state.hand = getRandomNum();
    state.upcoming = [getRandomNum(), getRandomNum()];
    state.points = 0;
    state.round = 0;
    state.end = false;
    state.upgrades = [];
    state.worldUsed = 0;
    state.undoUsed = false;
    state.rotMask = [true, true, true];
    practiceHist = [];
    practiceRedo = [];
    animQueue = [];
    animLock = false;
    switchUpgrade();
    beginRecord();
    save();
    render();
}

function entropyMove() {
    // 18 熵减：放置点数后，随机把 1 个（Ⅱ级 2 个）未和同点数相连的点数移到同点数附近；没目标则跳过
    const k = Math.min(upgradeLevel(18), 2);
    if (!k) return;
    const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    function inB(x, y) { return x >= 0 && x < SIZE && y >= 0 && y < SIZE; }
    for (let step = 0; step < k; step++) {
        const cands = [];
        for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
            const v = state.board[y][x];
            if (v < 1 || v > 6) continue;
            let linked = false;
            for (const d of dirs) { const nx = x + d[0], ny = y + d[1]; if (inB(nx, ny) && state.board[ny][nx] === v) { linked = true; break; } }
            if (linked) continue;
            const dests = [];
            for (let dy = 0; dy < SIZE; dy++) for (let dx = 0; dx < SIZE; dx++) {
                if (state.board[dy][dx] !== 0) continue;
                for (const d of dirs) { const nx = dx + d[0], ny = dy + d[1]; if (nx === x && ny === y) continue; if (inB(nx, ny) && state.board[ny][nx] === v) { dests.push({ x: dx, y: dy }); break; } }
            }
            if (dests.length) cands.push({ x: x, y: y, v: v, dests: dests });
        }
        if (!cands.length) break;
        const src = cands[Math.floor(Math.random() * cands.length)];
        const dst = src.dests[Math.floor(Math.random() * src.dests.length)];
        state.board[src.y][src.x] = 0;
        state.board[dst.y][dst.x] = src.v;
    }
}
function cellClick(x, y) {
    if (state.end || animLock) return;
    const data = state.board[y][x];
    const ok = data === 0 || state.hand === 7;
    if (!ok) return;

    const st = getSettings();
    const practice = !!st.practice;
    let before = null;
    let seed = null;

    if (practice) {
        before = JSON.stringify(state);
        const top = practiceRedo.length ? practiceRedo[practiceRedo.length - 1] : null;
        if (top && top.x === x && top.y === y) seed = top.seed;   // 撤回后做同样的操作 → 复用同一个随机种子
        practiceRedo = [];
    }

    const origRandom = Math.random;
    let usedSeed = null;
    if (practice) {
        if (seed === null) seed = Math.floor(Math.random() * 0xFFFFFFFF) >>> 0;
        usedSeed = seed;
        Math.random = mulberry32(seed);
    }

    animQueue = [];
    const points0 = state.points;
    turnEnergySpent = 0;
    try {
        const hand = state.hand;
        state.board[y][x] = hand === 7 ? 0 : hand;
        placedOccupied = 0;
        for (let py = 0; py < SIZE; py++) for (let px = 0; px < SIZE; px++) if (state.board[py][px] !== 0) placedOccupied++;
        state.hand = state.upcoming[0];
        state.upcoming = [state.upcoming[1], getRandomNum()];
        state.round++;
        if (state.round % 10 === 0) switchUpgrade();
        if (hasUpgrade(43)) state.points += 0.1 + 0.00025 * state.round;

        entropyMove();   // 18 熵减：放置点数后移动，新形成的 ≥3 连由本次 checkboard 同回合结算

        checkboard(xytoid(x, y));
    } finally {
        Math.random = origRandom;
    }

    if (state.casual) state.points = points0 + (state.points - points0) * 2 + turnEnergySpent;   // 休闲模式：仅能量获取 2x，消耗不翻倍（把消耗再加回来）
    reconcileGainPops(points0);

    recordStep();
    save();
    handPopPending = true;

    if (practice) {
        practiceHist.push({ before: before, seed: usedSeed, x: x, y: y });
        if (practiceHist.length > 10) practiceHist.shift();
    }

    if (animMode() === 'full' && animQueue.length) {
        const q = animQueue;
        animQueue = [];
        playMergeAnimation(q);
    } else {
        animQueue = [];
        render();
    }
}

function giveUp() {
    if (state.end || animLock) return;
    if (typeof confirm === 'function' && !confirm('确定放弃本局吗？放弃后可以上传成绩。')) return;
    state.end = true;
    recordStep();
    save();
    render();
    window.dispatchEvent(new CustomEvent('dashu:gameover', { detail: { score: state.score, round: state.round, undoUsed: !!state.undoUsed, casual: !!state.casual } }));
}
function undoMove() {
    const st = getSettings();
    if (!st.practice) return;
    if (!practiceHist.length) return;
    const rec = practiceHist.pop();
    practiceRedo.push(rec);
    state = JSON.parse(rec.before);
    state.undoUsed = true;
    animQueue = [];
    animLock = false;
    if (currentRecord && currentRecord.states && currentRecord.states.length > 1) currentRecord.states.pop();
    saveLiveRecord();
    save();
    render();
}

function checkboard(id, inround = false) {
    if (!inround) { turnBlockCount = 0; turnTileCount = 0; turnMult16 = 0; skipMemo = {}; sawSixThisTurn = false; }
    let board = state.board;
    const rows = SIZE, cols = SIZE;
    const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];

    function bfs(sx, sy, visited) {
        if (visited[sy][sx] || !board[sy][sx]) return null;

        let val = board[sy][sx];
        let block = [];
        let queue = [[sx, sy]];
        visited[sy][sx] = true;

        while (queue.length > 0) {
            let [cx, cy] = queue.shift();
            block.push([cx, cy]);

            for (let [dx, dy] of dirs) {
                let nx = cx + dx;
                let ny = cy + dy;
                if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
                    if (!visited[ny][nx] && board[ny][nx] == val) {
                        visited[ny][nx] = true;
                        queue.push([nx, ny]);
                    }
                }
            }
        }

        if (block.length >= 3) {
            const skipChance = skipMergeChance();
            if (skipChance > 0) {
                // 同一回合内同一合成组只判一次（组变了 — 格子或点数变化 — 才算新组）
                const skey = val + ':' + block.map(function (c) { return c[0] + ',' + c[1]; }).sort().join(';');
                let sk = skipMemo[skey];
                if (sk === undefined) {
                    sk = true;
                    for (let bi = 0; bi < block.length; bi++) {
                        if (!(Math.random() < skipChance)) { sk = false; break; }   // 每格独立掷，全部掷中才跳过
                    }
                    skipMemo[skey] = sk;
                }
                if (sk) return null;
            }
            animQueue.push({
                before: board.map(function (r) { return r.slice(); }),
                cells: block.map(function (c) { return c.slice(); }),
                tx: sx, ty: sy, val: val
            });
            for (let [bx, by] of block) board[by][bx] = 0;
            if (val < 6) {
                let nv = val + 1;
                const l17 = upgradeLevel(17);
                if (l17 && Math.random() < [0.05, 0.12, 0.20][Math.min(l17, 3) - 1]) nv = Math.min(6, nv + 1);
                board[sy][sx] = nv;
            }
            return { val: val, blc: block.length };
        }
        return null;
    }

    let combo = 0;
    let score = 0;
    let points = 0;
    let hasCleared = true;

    while (hasCleared) {
        hasCleared = false;
        let visited = Array.from({ length: rows }, () => Array(cols).fill(false));

        let { x, y } = idtoxy(id);
        let result = bfs(x, y, visited);
        if (result) {
            hasCleared = true;
            craft(result);
        }

        for (let yy = 0; yy < rows; yy++) {
            for (let xx = 0; xx < cols; xx++) {
                let r = bfs(xx, yy, visited);
                if (r) {
                    hasCleared = true;
                    craft(r);
                }
            }
        }

        function craft(result) {
            let val = result.val, blc = result.blc;
            const gainScore0 = score, gainPoints0 = points, gainStatePoints0 = state.points;
            turnBlockCount++;
            // 28 六六大顺：只要本回合合成过 6 点（含正在进行的这一次），之后每次合成 blcEff = blc + 1
            if (hasUpgrade(28) && val === 6) sawSixThisTurn = true;
            const blcEff = blc + ((hasUpgrade(28) && sawSixThisTurn) ? 1 : 0);
            turnTileCount += blcEff;
            // 63 连锁采集 Ⅰ~Ⅳ：独立乘数 = 1 + a×blc + b×k（k = 本回合此前合成次数）
            const l63 = upgradeLevel(63);
            const k63 = turnBlockCount - 1;
            const A63 = [0.15, 0.18, 0.21, 0.25], B63 = [0.25, 0.40, 0.58, 0.75];
            const f63 = l63 ? (1 + A63[Math.min(l63, 4) - 1] * blcEff + B63[Math.min(l63, 4) - 1] * k63) : 1;

            if ([1, 3, 5].includes(val) && hasUpgrade(11)) for (const i of [0, 2, 4]) state.basic[i] += val / 10;
            if ([2, 4, 6].includes(val) && hasUpgrade(12)) for (const i of [1, 3, 5]) state.basic[i] += val / 10;
            if ([4, 5, 6].includes(val) && hasUpgrade(13)) state.mult[2] += 0.02;
            if ([1, 2, 3].includes(val) && hasUpgrade(14)) state.points = state.points + (upgradeLevel(66) >= 2 ? 0.075 : 0.05) * state.basic[val - 1] * state.bmult[val - 1];
            if (hasUpgrade(16)) turnMult16 += 0.005 * blcEff;
            if (hasUpgrade(46)) {
                state.basic[val - 1] += val / 6;
                state.mult[0] += 0.075;
                state.mult[1] += 0.075;
                state.mult[2] += 0.015;

                let r2 = [Math.random(), Math.random(), Math.random()];
                if (r2[0] < 0.1) combo += 2;
                else if (r2[0] < 0.3) combo += 1;
                if (r2[1] < 0.1) state.basic[val - 1] += 2;
                else if (r2[1] < 0.3) state.basic[val - 1] += 1;
                if (r2[2] < 0.1) points += val / 5;
                else if (r2[2] < 0.3) points += val / 10;
            }
            if (hasUpgrade(54)) {
                state.basic[5] += 1;
                state.bmult[5] += 0.01;
            }

            combo += 1;
            points += val / 3;
            // 36 L3：同回合第 2 次起每次合成再 +0.35（加法：第2次=1+0.65+0.35=2.0）
            if (hasUpgrade(36) && upgradeLevel(36) >= 3) combo += (turnBlockCount >= 2 ? 0.65 + 0.35 * (turnBlockCount - 1) : 0.65);

            const rev41 = hasUpgrade(41) && (upgradeLevel(41) >= 3 ? (val === 1 || val === 2) : [1, 2, 3].includes(val));
            if (rev41) {
                score -= (state.basic[val - 1] * state.bmult[val - 1])
                    * (1 + (state.combo + combo) * (state.mult[0] + (hasUpgrade(52) ? state.mult[1] / 2 : 0)) + (blcEff - 3) * (state.mult[1] + (hasUpgrade(52) ? state.mult[0] / 2 : 0)))
                    * state.mult[2] * f63;
            } else {
                score += (state.basic[val - 1] * state.bmult[val - 1])
                    * (1 + (state.combo + combo) * (state.mult[0] + (hasUpgrade(52) ? state.mult[1] / 2 : 0)) + (blcEff - 3) * (state.mult[1] + (hasUpgrade(52) ? state.mult[0] / 2 : 0)))
                    * state.mult[2] * f63;
            }

            // 「完整」动画用：这次合成获得的分数 / 能量（能量含 14、46 的额外，按 66 倍率计）
            if (animQueue.length) {
                const evt = animQueue[animQueue.length - 1];
                const k66 = upgradeLevel(66) >= 2 ? 1.5 : (upgradeLevel(66) === 1 ? 1.25 : 1);
                evt.gainScore = score - gainScore0;
                evt.gainEnergy = (points - gainPoints0) * k66 + (state.points - gainStatePoints0);
            }
        }
    }

    if (inround) return { c: combo, s: score, p: points };

    if (hasUpgrade(24)) {
        const fallBefore = board.map(function (r) { return r.slice(); });
        let { x, y } = idtoxy(id);
        for (let row = SIZE - 1; row >= 0; row--) {
            for (let col = 0; col < SIZE; col++) {
                if (col == x && row == y) continue;
                if (state.board[row][col] !== 0 && row < SIZE - 1) {
                    if (state.board[row + 1][col] == 0) {
                        state.board[row + 1][col] = state.board[row][col];
                        state.board[row][col] = 0;
                    }
                }
            }
        }
        let anyFall = false;
        for (let fy = 0; fy < SIZE && !anyFall; fy++) for (let fx = 0; fx < SIZE; fx++) if (fallBefore[fy][fx] !== board[fy][fx]) { anyFall = true; break; }
        if (anyFall) animQueue.push({ type: 'fall', before: fallBefore, after: board.map(function (r) { return r.slice(); }) });

        let { c, s, p } = checkboard(101, true);
        combo += c; score += s; points += p;
    }

    if (hasUpgrade(26)) {
        let { x, y } = idtoxy(id);

        let positions = [];
        let numbered = 0;   // 所有有数字的格子数（1~6），作为除数
        for (let row = 0; row < SIZE; row++) {
            for (let col = 0; col < SIZE; col++) {
                let value = state.board[row][col];
                if (value >= 1 && value <= 6) numbered++;
                if (col == x && row == y) continue;
                if (value >= 1 && value <= 5) positions.push({ col: col, row: row, value: value });
            }
        }

        if (positions.length > 0 && numbered > 0) {
            const n26 = numbered;
            const baseProb = { 1: 1.0, 2: 0.9, 3: 0.8, 4: 0.7, 5: 0.5 };
            for (const pos of positions) {
                if (Math.random() < baseProb[pos.value] / n26) state.board[pos.row][pos.col]++;
            }
        }

        let { c, s, p } = checkboard(101, true);
        combo += c; score += s; points += p;
    }

    const lvl34 = upgradeLevel(34);
    if (lvl34) {
        const chance34 = [0.33, 0.5, 0.66][Math.min(lvl34, 3) - 1];
        if (Math.random() < chance34) {
            let { x, y } = idtoxy(id);

            let positions = [];
            for (let row = 0; row < SIZE; row++) {
                for (let col = 0; col < SIZE; col++) {
                    if (col == x && row == y) continue;
                    let value = state.board[row][col];
                    if (value >= 1 && value <= 3 && state.rotMask && state.rotMask[value - 1] === false) continue;   // 34 的 1/2/3 开关：关掉的不清
                    if (lvl34 >= 3 ? (value >= 1 && value <= 3) : (value == 1 || value == 2)) positions.push({ col: col, row: row });
                }
            }

            const count34 = lvl34 === 1 ? 1 : (lvl34 === 2 ? 1 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 3));
            let cleared34 = 0;
            for (let k = 0; k < count34 && positions.length > 0; k++) {
                const pi = Math.floor(Math.random() * positions.length);
                const pos = positions.splice(pi, 1)[0];
                state.board[pos.row][pos.col] = 0;
                cleared34++;
            }
            // 19 纯净灵魂：腐化每清除 1 个数字，额外获得能量
            const l19 = upgradeLevel(19);
            if (cleared34 > 0 && l19) state.points += cleared34 * [0.5, 1, 2][Math.min(l19, 3) - 1];
        }

        let { c, s, p } = checkboard(101, true);
        combo += c; score += s; points += p;
    }

    // —— 难度惩罚：每 1 难度 100% 生成 1 个 1~5；余数按比例再判 1 次；安全词让每次判定概率 −p ——
    {
        const chances = spawnChances();
        for (let ci = 0; ci < chances.length; ci++) {
            const prob = chances[ci];
            if (prob > 0 && Math.random() < prob) {
                let positions = [];
                for (let y = 0; y < SIZE; y++) {
                    for (let x = 0; x < SIZE; x++) {
                        if (state.board[y][x] == 0) positions.push({ x: x, y: y });
                    }
                }
                if (positions.length > 0) {
                    let pos = positions[Math.floor(Math.random() * positions.length)];
                    state.board[pos.y][pos.x] = Math.floor(Math.random() * 5) + 1;
                }
            }
            let { c, s, p } = checkboard(101, true);
            combo += c; score += s; points += p;
        }
    }
    if (hasUpgrade(25)) {
        const eng = effEnergy(state.points) * 0.01;
        state.points = state.points - eng;
        turnEnergySpent += eng;
        for (let i = 0; i < 6; i++) state.bmult[i] += eng / (i + 1) / 6;

        let { c, s, p } = checkboard(101, true);
        combo += c; score += s; points += p;
    }

    if (upgradeLevel(22) === 1) {   // 22 Ⅱ 级：取消分数平方根
        if (score < 0) score = -Math.pow(-score, 0.5);
        else score = Math.pow(score, 0.5);
    }

    score *= getEffect(23, 1);

    if (hasUpgrade(54)) score = score / 2;
    // 27 狂热：一回合合成 3 次及以上 → 该回合得分 ×2/×3/×5
    const l27 = upgradeLevel(27);
    if (l27 && turnBlockCount >= 3) score *= [2, 3, 5][Math.min(l27, 3) - 1];
    // 29 残局大师：落子后盘面每有 1 个已占用格子，本回合合成得分 +1%/2%/3%
    const l29 = upgradeLevel(29);
    if (l29 && placedOccupied > 0) score *= 1 + placedOccupied * [0.0075, 0.015, 0.0225][Math.min(l29, 3) - 1];
    // 16：一回合合成 5 块及以上 → 这一回合的 mult 提升 ×1.5
    if (hasUpgrade(16) && turnMult16) state.mult[1] += turnMult16 * (turnTileCount >= 5 ? 1.5 : 1);
    const l36 = upgradeLevel(36);
    if (l36 === 1) combo *= 1.35;
    else if (l36 === 2) combo *= 1.5;   // 3 级的加法已在 craft 内逐块处理

    if (combo == 0) {
        const l61 = upgradeLevel(61);
        state.combo = l61 ? state.combo * [1 / 3, 1 / 2, 2 / 3][Math.min(l61, 3) - 1] : 0;
        if (l61 && state.combo < 0.1 - 1e-9) state.combo = 0;   // 余温：衰减后不足 0.1 则清零（容差防浮点误差）
    } else {
        state.combo = state.combo + combo;
    }
    state.getscore = score;
    state.score = Math.max(0, state.score + score);
    const l66 = upgradeLevel(66);
    state.points = state.points + points * (l66 >= 2 ? 1.5 : (l66 === 1 ? 1.25 : 1));
    if (hasUpgrade(62) && combo == 0) state.points += 0.2 + 0.00035 * state.round;   // 聚能环：只在没有合成的回合

    if (l36) state.combo = Math.max(state.combo, [0.25, 0.5, 1][Math.min(l36, 3) - 1]);

    if (state.combo >= 2 && hasUpgrade(15)) state.mult[0] += 0.05;

    if (hasUpgrade(35)) for (let i = 0; i < 6; i++) state.basic[i] += state.combo * 0.01;

    if (hasUpgrade(44)) state.mult[2] += getDiff() * getDiff() / 500;
    // 37 收藏家：每拥有一种不同升级，每回合基础分倍率 +0.05%/0.12%/0.2%
    const l37 = upgradeLevel(37);
    if (l37) state.mult[2] += new Set(state.upgrades).size * [0.0005, 0.0012, 0.002][Math.min(l37, 3) - 1];

    const l51 = upgradeLevel(51);
    if (l51) state.score *= [1.005, 1.01, 1.02][Math.min(l51, 3) - 1];

    let isBoardFull = true;
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            if (board[y][x] == 0) { isBoardFull = false; break; }
        }
        if (!isBoardFull) break;
    }
    if (isBoardFull && !state.end) {
        if (hasUpgrade(56) && state.worldUsed < upgradeLevel(56)) {
            // 第二次机会：前 N 次死局（N=等级）各能清盘续命一次
            state.worldUsed++;
            for (let sy = 0; sy < SIZE; sy++) for (let sx = 0; sx < SIZE; sx++) state.board[sy][sx] = 0;
            window.dispatchEvent(new CustomEvent('dashu:worldcleared', { detail: { used: state.worldUsed, total: upgradeLevel(56), left: upgradeLevel(56) - state.worldUsed, name: state.worldUsed >= 2 ? '第三次机会' : '第二次机会' } }));
        } else {
            state.end = true;
            window.dispatchEvent(new CustomEvent('dashu:gameover', { detail: { score: state.score, round: state.round, undoUsed: !!state.undoUsed, casual: !!state.casual } }));
        }
    }
}

/* ---------------- 购买升级 ---------------- */

function buy(id) {
    if (state.offer.indexOf(id) < 0) return;
    const maxLv = UPGRADES[id].maxLevel || 1;
    const lvl = upgradeLevel(id);
    if (lvl >= maxLv) return;
    const cost = upgradeCost(id);
    if (!(state.points >= cost)) return;
    const rbLvlBefore = upgradeLevel(38);   // 返利按「购买前」已有的返利等级结算（与价格显示一致）
    state.points -= cost;
    state.upgrades.push(id);
    const u = UPGRADES[id];
    if (u.onPurchase) u.onPurchase(lvl + 1);
    if (rbLvlBefore) state.points += cost * [0.05, 0.10, 0.15][Math.min(rbLvlBefore, 3) - 1];   // 38 返利
    save();
    render();
}

/* ---------------- 存档 ---------------- */

function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { }
}

function load() {
    try {
        const s = localStorage.getItem(SAVE_KEY);
        if (!s) return false;
        const data = JSON.parse(s);
        state = Object.assign(blankState(), data);
        if (!Array.isArray(state.offer)) state.offer = [];
        if (!Array.isArray(state.upcoming) || state.upcoming.length !== 2) state.upcoming = [getRandomNum(), getRandomNum()];
        return true;
    } catch (e) { return false; }
}

/* ---------------- 本地游玩记录（全程盘面，可回放） ---------------- */

const REC_KEY = 'dashu-records-v1';
const REC_LIVE_KEY = 'dashu-record-live-v1';
let currentRecord = null;

function snapState() {
    return {
        b: state.board.flat(), h: state.hand, q: (state.upcoming || []).slice(),
        s: state.score, p: state.points, c: state.combo, g: state.getscore, r: state.round,
        bs: state.basic.slice(), bm: state.bmult.slice(), m: state.mult.slice(),
        u: state.upgrades.slice(), o: state.offer.slice(),
        e: state.end ? 1 : 0, w: state.worldUsed || 0, k: state.casual ? 1 : 0
    };
}

function loadRecords() {
    try {
        const a = JSON.parse(localStorage.getItem(REC_KEY) || '[]');
        return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
}

function saveLiveRecord() {
    try {
        if (currentRecord) localStorage.setItem(REC_LIVE_KEY, JSON.stringify(currentRecord));
        else localStorage.removeItem(REC_LIVE_KEY);
    } catch (e) { }
}

function loadLiveRecord() {
    try {
        const s = localStorage.getItem(REC_LIVE_KEY);
        if (!s) return null;
        const r = JSON.parse(s);
        if (r && Array.isArray(r.states) && r.states.length > 0) return r;
    } catch (e) { }
    return null;
}

function beginRecord() {
    currentRecord = { score: 0, round: 0, states: [snapState()] };
    saveLiveRecord();
}

function recordStep() {
    if (!currentRecord) return;
    currentRecord.states.push(snapState());
    if (state.end) {
        currentRecord.score = state.score;
        currentRecord.round = state.round;
        finishRecord();
    } else {
        saveLiveRecord();
    }
}

function finishRecord() {
    if (!currentRecord) return;
    const rec = currentRecord;
    currentRecord = null;
    try {
        let arr = loadRecords();
        arr.unshift(rec);
        arr = arr.slice(0, 12);
        let txt = JSON.stringify(arr);
        while (txt.length > 3000000 && arr.length > 1) { arr.pop(); txt = JSON.stringify(arr); }
        localStorage.setItem(REC_KEY, txt);
        localStorage.removeItem(REC_LIVE_KEY);
    } catch (e) { }
}
/* ---------------- 合成动画（完整模式） ---------------- */

function paintBoard(board) {
    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
            const el = cellEls[y * SIZE + x];
            const v = board[y][x];
            el.textContent = v >= 1 && v <= 6 ? v : '';
            const c = getColor(v);
            el.style.backgroundColor = c.backgroundColor;
            el.style.borderColor = c.borderColor;
        }
    }
}

function spawnGhosts(ev) {
    const tEl = cellEls[ev.ty * SIZE + ev.tx];
    const tr = tEl.getBoundingClientRect();
    const tcx = tr.left + tr.width / 2, tcy = tr.top + tr.height / 2;
    ev.cells.forEach(function (c) {
        const cx = c[0], cy = c[1];
        if (cx === ev.tx && cy === ev.ty) return;
        const r = cellEls[cy * SIZE + cx].getBoundingClientRect();
        const g = document.createElement('div');
        g.className = 'mergeghost';
        g.textContent = ev.val;
        const col = getColor(ev.val);
        g.style.left = r.left + 'px';
        g.style.top = r.top + 'px';
        g.style.width = r.width + 'px';
        g.style.height = r.height + 'px';
        g.style.backgroundColor = col.backgroundColor;
        g.style.borderColor = col.borderColor;
        document.body.appendChild(g);
        const dx = tcx - (r.left + r.width / 2);
        const dy = tcy - (r.top + r.height / 2);
        void g.offsetWidth;   // 强制 reflow，让 CSS transition 生效
        g.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(.25)';
        g.style.opacity = '0';
        setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 330);
    });
    tEl.classList.add('mergetarget');
    setTimeout(function () { tEl.classList.remove('mergetarget'); }, 260);
}

function popFlat(a, b) {
    if (!a || !b) return;
    for (let k = 0; k < SIZE * SIZE; k++) {
        cellEls[k].classList.remove('pop');
        if (a[k] !== b[k]) cellEls[k].classList.add('pop');
    }
}

function slideFall(ev, after) {
    for (let y = 0; y < SIZE - 1; y++) {
        for (let x = 0; x < SIZE; x++) {
            const v = ev.before[y][x];
            if (!v) continue;
            if (after[y][x] === 0 && after[y + 1][x] === v) {
                const el = cellEls[y * SIZE + x];
                const r = el.getBoundingClientRect();
                const r2 = cellEls[(y + 1) * SIZE + x].getBoundingClientRect();
                const g = document.createElement('div');
                g.className = 'fallghost';
                g.textContent = v === 7 ? '💣' : (v >= 1 && v <= 6 ? v : '');
                const col = getColor(v);
                g.style.left = r.left + 'px';
                g.style.top = r.top + 'px';
                g.style.width = r.width + 'px';
                g.style.height = r.height + 'px';
                g.style.backgroundColor = col.backgroundColor;
                g.style.borderColor = col.borderColor;
                document.body.appendChild(g);
                el.textContent = '';
                void g.offsetWidth;
                g.style.transform = 'translateY(' + (r2.top - r.top) + 'px)';
                setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 300);
            }
        }
    }
}
function showGainPop(ev) {
    if (!ev || (ev.gainScore == null && ev.gainEnergy == null)) return;
    const el = cellEls[ev.ty * SIZE + ev.tx];
    if (!el) return;
    const r = el.getBoundingClientRect();
    let h = '';
    if (ev.gainScore) h += '<div class="gscore">' + (ev.gainScore > 0 ? '+' : '') + fmt(ev.gainScore) + '</div>';
    if (ev.gainEnergy) h += '<div class="genergy">' + (ev.gainEnergy > 0 ? '+' : '') + fmt(ev.gainEnergy) + '</div>';
    if (!h) return;
    const d = document.createElement('div');
    d.className = 'gainpop';
    d.style.left = (r.left + r.width / 2) + 'px';
    d.style.top = (r.top + r.height / 2) + 'px';
    d.innerHTML = h;
    document.body.appendChild(d);

    // 一二象限随机角度 + 随机初速的抛物运动
    const ang = (0.12 + Math.random() * 0.76) * Math.PI;
    const speed = 150 + Math.random() * 140;
    const vx = Math.cos(ang) * speed;
    const vy = -Math.sin(ang) * speed;
    const gAcc = 620;
    const t0 = performance.now();
    const dur = 980;
    function tick() {
        const t = Math.min(1, (performance.now() - t0) / dur);
        const tt = t * dur / 1000;
        const sc = t < 0.08 ? 0.55 + 0.6 * (t / 0.08) : (t < 0.16 ? 1.15 - 0.15 * ((t - 0.08) / 0.08) : 1);
        d.style.opacity = String(t < 0.68 ? 1 : Math.max(0, 1 - (t - 0.68) / 0.32));
        d.style.transform = 'translate(-50%, -50%) translate(' + (vx * tt).toFixed(1) + 'px, ' + (vy * tt + 0.5 * gAcc * tt * tt).toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
        if (t < 1 && d.parentNode) setTimeout(tick, 16);
        else if (d.parentNode) d.parentNode.removeChild(d);
    }
    setTimeout(tick, 0);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, dur + 500);
}

// 回合结算完后，把飘字按实际最终结果校准（含 22 开方/23/54 减半/27 狂热/29 残局/66 等的影响）
function reconcileGainPops(points0) {
    if (!animQueue || !animQueue.length) return;
    let rawS = 0, rawE = 0;
    for (let i = 0; i < animQueue.length; i++) { rawS += animQueue[i].gainScore || 0; rawE += animQueue[i].gainEnergy || 0; }
    const finalS = state.getscore;
    if (rawS !== 0 && isFinite(finalS) && finalS !== rawS) {
        const k = finalS / rawS;
        for (let i = 0; i < animQueue.length; i++) if (animQueue[i].gainScore != null) animQueue[i].gainScore *= k;
    }
    const actualE = state.points - points0;
    if (rawE !== 0 && actualE !== rawE) {
        const k2 = actualE / rawE;
        for (let i = 0; i < animQueue.length; i++) if (animQueue[i].gainEnergy != null) animQueue[i].gainEnergy *= k2;
    }
}
function playMergeAnimation(q) {
    animLock = true;
    const finalBoard = state.board.map(function (r) { return r.slice(); });
    let i = 0;

    function step() {
        if (i >= q.length) {
            animLock = false;
            lastShownBoard = finalBoard.flat();
            render();
            return;
        }
        const ev = q[i];
        const beforeFlat = ev.before.flat();
        paintBoard(ev.before);
        // 完整动画的每一步也带「简洁」的 pop：落子那一下
        if (i === 0 && lastShownBoard) popFlat(lastShownBoard, beforeFlat);
        const after = (i + 1 < q.length) ? q[i + 1].before : finalBoard;

        if (ev.type === 'fall') {
            // 「为坠落的点数命名」：下落动画
            slideFall(ev, after);
            setTimeout(function () {
                paintBoard(after);
                popFlat(beforeFlat, after.flat());
                i++;
                setTimeout(step, 60);
            }, 260);
            return;
        }

        spawnGhosts(ev);
        setTimeout(function () {
            paintBoard(after);
            // 这一步合成之后变化的格子也 pop
            popFlat(beforeFlat, after.flat());
            showGainPop(ev);
            i++;
            setTimeout(step, 60);
        }, 260);
    }
    step();
}
/* ---------------- 渲染 ---------------- */

let cellEls = [];
let bound = false;
let lastShownBoard = null;
let lastShownHand = null;
let handPopPending = false;

function render() {
    if (!bound) return;

    const over = document.getElementById('gameover');
    over.hidden = !state.end;

    document.getElementById('score').textContent = fmt(state.score);
    document.getElementById('points').textContent = fmt(state.points, 1);
    document.getElementById('round').textContent = fmtWhole(state.round);
    document.getElementById('gay').textContent = hasUpgrade(45) ? '，而且你是Gay' : '';
    document.getElementById('score').classList.toggle('rainbow', hasUpgrade(45));
    document.getElementById('gain').textContent = state.getscore != 0 ? `+${fmt(state.getscore)}` : '　';
    document.getElementById('combo').textContent = state.combo != 0 ? `${fmt(state.combo)} COMBO` : '　';

    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
            const idx = y * SIZE + x;
            const el = cellEls[idx];
            const v = state.board[y][x];
            el.textContent = v >= 1 && v <= 6 ? v : '';
            const c = getColor(v);
            el.style.backgroundColor = c.backgroundColor;
            el.style.borderColor = c.borderColor;
            const can = !state.end && (v === 0 || state.hand === 7);
            const changed = animMode() !== 'none' && lastShownBoard && lastShownBoard[idx] !== v;
            el.className = 'cell' + (can ? '' : ' dead') + (changed ? ' pop' : '');
        }
    }
    lastShownBoard = state.board.flat();

    const handEl = document.getElementById('hand');
    handEl.textContent = state.hand === 7 ? '💣' : state.hand;
    const hc = getColor(state.hand);
    handEl.style.backgroundColor = hc.backgroundColor;
    handEl.style.borderColor = hc.borderColor;
    // 每次落子后都 pop —— 即使新点数和原来一样
    if (animMode() !== 'none' && (handPopPending || (lastShownHand !== null && lastShownHand !== state.hand))) {
        handEl.classList.remove('pop');
        void handEl.offsetWidth;
        handEl.classList.add('pop');
    }
    handPopPending = false;
    lastShownHand = state.hand;

    // 接下来两个手牌预览
    const up = state.upcoming || [];
    [['next1', up[0]], ['next2', up[1]]].forEach(function (p) {
        const nel = document.getElementById(p[0]);
        if (!nel) return;
        const v = p[1];
        nel.textContent = v === 7 ? '💣' : (v == null ? '' : v);
        const nc = getColor(v);
        nel.style.backgroundColor = nc.backgroundColor;
        nel.style.borderColor = nc.borderColor;
    });

    const formulaOn = getSettings().formula;
    let w = '';
    for (let i = 1; i <= 6; i++) {
        w += `<div class="gitem"><div>${i}点 ${pct(getWeight(i))}</div>`;
        if (formulaOn) {
            const wp = getWeightParts(i);
            w += `<div class="dfx">w = 基础 ${fmt(wp.base, 3)} + 额外 ${fmt(wp.extra, 3)} = ${fmt(wp.base + wp.extra, 3)}</div>`;
        }
        w += '</div>';
    }
    document.getElementById('weights').innerHTML = w;

    let sc = '';
    for (let i = 0; i < 6; i++) {
        const sval = state.basic[i] * state.bmult[i];
        sc += `<div class="gitem"><div>${i + 1}点 ${fmt(sval)} 分</div>`;
        if (formulaOn) sc += `<div class="dfx">${fmt(state.basic[i])} × ${fmt(state.bmult[i])} = ${fmt(sval)}</div>`;
        sc += '</div>';
    }
    document.getElementById('scores').innerHTML = sc;

    document.getElementById('mults').innerHTML =
        `<div>COMBO倍率 +${fmt(state.mult[0])}</div><div>MUTI倍率 +${fmt(state.mult[1])}</div><div>基础分倍率 ×${fmt(state.mult[2])}</div>`;

    const diff = getDiff();
    const skipP = skipMergeChance();
    const chances = spawnChances();
    let d = `<div>难度系数 ${fmt(diff)}</div>`;
    if (safeWordP() > 0) d += '<div>安全词：生成概率 −' + fmt(safeWordP() * 100, 1) + '%，跳过概率 −' + fmt(safeWordP() * 50, 1) + '%</div>';
    if (chances.length) d += '<div>生成点数1~5：' + chances.map(function (x) { return Math.round(x * 100) + '%'; }).join(' / ') + '</div>';
    if (skipP > 0) d += '<div>跳过合成判定概率 ' + (Math.round(skipP * 1000) / 10) + '%</div>';
    document.getElementById('diffbox').innerHTML = d;

    const next = state.end ? '' : `（${10 - state.round % 10} 回合后刷新）`;
    document.getElementById('nextrefresh').textContent = next;

    const box = document.getElementById('upgrades');
    box.innerHTML = '';
    // 顺序：未购买的（offer 原顺序） → 已购买且在 offer 里的 → 已购买但没 roll 到的（去重）
    const offerNow = state.offer.slice();
    const unownedOffer = offerNow.filter(function (id) { return UPGRADES[id] && !hasUpgrade(id); });
    const ownedInOffer = offerNow.filter(function (id) { return UPGRADES[id] && hasUpgrade(id); });
    const ownedNotInOffer = [];
    const seenOffer = {};
    for (const id of state.upgrades) {
        if (!UPGRADES[id] || offerNow.indexOf(id) >= 0 || seenOffer[id]) continue;
        seenOffer[id] = 1; ownedNotInOffer.push(id);
    }
    const upgradeShow = unownedOffer.concat(ownedInOffer, ownedNotInOffer);

    for (const id of upgradeShow) {
        const u = UPGRADES[id];
        const lvl = upgradeLevel(id);
        const maxLv = u.maxLevel || 1;
        const infinite = maxLv === Infinity;
        const maxed = !infinite && lvl >= maxLv;
        const inOffer = offerNow.indexOf(id) >= 0;   // 必须出现在本次升级列表里才能买（已买的只是强制显示）
        const cost = upgradeCost(id);
        const canBuy = inOffer && !maxed && state.points >= cost;
        const div = document.createElement('div');
        let cls = 'upg';
        if (lvl > 0) cls += (maxed || !inOffer) ? ' owned' : ' upgradable';
        if (canBuy) cls += ' can';
        div.className = cls;

        const shownLv = Math.max(1, (inOffer && !maxed) ? lvl + 1 : Math.min(lvl, maxLv));
        let name = u.levelTitles ? u.levelTitles[Math.min(shownLv, u.levelTitles.length) - 1] : u.title;
        if (!u.levelTitles && !infinite && maxLv > 1 && lvl > 0) name += ' ' + romanNum(shownLv);

        let right = '';
        if (inOffer && (lvl === 0 || !maxed)) {
            const rbLvl = upgradeLevel(38);
            let priceHtml;
            if (rbLvl && isFinite(cost) && cost > 0) {
                const rbRate = [0.05, 0.10, 0.15][Math.min(rbLvl, 3) - 1];
                const rbAmt = cost * rbRate;
                priceHtml = fmtWhole(cost) + '(返利' + fmt(rbAmt, 2) + ')能量';
                right = '<span class="upgprice energy" title="购买后返还本次花费的 ' + Math.round(rbRate * 1000) / 10 + '%（' + fmt(rbAmt, 2) + ' 能量）">' + priceHtml + '</span>';
            } else {
                right = '<span class="upgprice energy">' + fmtWhole(cost) + ' 能量</span>';
            }
        }
        else if (u.effectDisplay) right = '<span class="upgprice stat">' + u.effectDisplay() + '</span>';

        let html = '<div class="upghead"><h3>' + name + '</h3>' + right + '</div>';

        if (lvl === 0) {
            html += '<div class="upgsub">效果</div><div class="upgdesc">' + descFor(id, 1) + '</div>';
        } else if (maxed || infinite || !inOffer) {
            html += '<div class="upgsub">效果</div><div class="upgdesc">' + descFor(id, lvl) + '</div>';
        } else {
            html += '<div class="upgsub">当前效果</div><div class="upgdesc">' + descFor(id, lvl) + '</div>' +
                    '<div class="upgsub">升级效果</div><div class="upgnext">' + descFor(id, lvl + 1) + '</div>';
        }
        if (id === 34 && lvl > 0) {
            html += '<div class="rotmask"><span class="rotlabel">腐化清除</span>' + (lvl >= 3 ? [1, 2, 3] : [1, 2]).map(function (n) {
                const on = !state.rotMask || state.rotMask[n - 1] !== false;
                return '<button type="button" class="rotbtn' + (on ? ' on' : '') + '" data-rot="' + n + '">' + n + '</button>';
            }).join('') + '</div>';
        }
        if (canBuy) html += '<span class="buybadge">可购买</span>';
        div.innerHTML = html;
        if (canBuy) div.addEventListener('click', () => buy(id));
        if (id === 34 && lvl > 0) {
            Array.prototype.forEach.call(div.querySelectorAll('.rotbtn'), function (b) {
                b.addEventListener('click', function (ev) {
                    ev.stopPropagation();
                    const n = Number(b.getAttribute('data-rot'));
                    if (!Array.isArray(state.rotMask)) state.rotMask = [true, true, true];
                    state.rotMask[n - 1] = !state.rotMask[n - 1];
                    save(); render();
                });
            });
        }
        box.appendChild(div);
    }

    // 已拥有的升级：常驻显示（去重，多级带罗马数字）
    const ownedBox = document.getElementById('owned');
    if (ownedBox) {
        if (!state.upgrades.length) {
            ownedBox.innerHTML = '<span class="ownednone">暂无</span>';
        } else {
            const seenOwned = {};
            const pills = [];
            for (const id of state.upgrades) {
                if (!UPGRADES[id] || seenOwned[id]) continue;
                seenOwned[id] = 1;
                const u = UPGRADES[id];
                const ml = u.maxLevel || 1;
                const lv = upgradeLevel(id);
                let s = u.levelTitles ? u.levelTitles[Math.min(lv, u.levelTitles.length) - 1] : (u.title + (ml > 1 && ml !== Infinity ? ' ' + romanNum(lv) : ''));
                if (u.effectDisplay) { try { s += '　' + u.effectDisplay(); } catch (e) { } }
                pills.push('<span class="ownedpill">' + s + '</span>');
            }
            ownedBox.innerHTML = pills.join('');
        }
    }
    const pbtn = document.getElementById('undobtn');
    if (pbtn) pbtn.hidden = !getSettings().practice || practiceHist.length === 0;
    const gbEl = document.getElementById('giveupbtn');
    if (gbEl) gbEl.hidden = !!state.end;
    const ptag = document.getElementById('practicetag');
    if (ptag) ptag.hidden = !getSettings().practice;
    const nsEl = document.getElementById('noscores');
    if (nsEl) nsEl.hidden = !state.undoUsed;
    const ctagEl = document.getElementById('casualtag');
    if (ctagEl) ctagEl.hidden = !state.casual;
}

function init() {
    load();
    // 这局棋盘尺寸：续玩按存档的 casual，新局按当前设置
    SIZE = state.end ? (getSettings().casual ? 7 : 6) : (state.casual ? 7 : 6);

    const board = document.getElementById('board');
    board.style.setProperty('--cols', SIZE);
    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
            const b = document.createElement('button');
            b.className = 'cell';
            b.addEventListener('click', () => cellClick(x, y));
            board.appendChild(b);
            cellEls.push(b);
        }
    }
    const ub = document.getElementById('undobtn');
    if (ub) ub.addEventListener('click', undoMove);
    const gb = document.getElementById('giveupbtn');
    if (gb) gb.addEventListener('click', giveUp);
    window.addEventListener('dashu:settingschange', function () {
        if (!getSettings().practice) { practiceHist = []; practiceRedo = []; }
        render();
    });

    // 退出/刷新/切走页面：自动把当前进度写入临时存档
    window.addEventListener('pagehide', function () { save(); });
    window.addEventListener('beforeunload', function () { save(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });

    bound = true;
    if (state.end) {
        start();
    } else {
        // 中途刷新/续玩：尽量接上未完成这局的回放（states 数 == round+1 才对得上）
        const live = loadLiveRecord();
        if (live && live.states.length === state.round + 1) currentRecord = live;
        else beginRecord();
        saveLiveRecord();
        render();
    }
}

if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { state, start, cellClick, buy, checkboard, getDiff, skipMergeChance, skipMergeChanceBase, spawnChances, getWeight, getRandomNum, hasUpgrade, UPGRADES, getEffect, upgradeCost, upgradeLevel, effectValue, descFor, romanNum, getWeightParts, safeWordP, effEnergy, removed33, entropyMove, fmt };
}
