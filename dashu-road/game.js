'use strict';

// 大数之路（1001tree 世界 205）独立版
// 原逻辑见 js/world/205.js —— 这里把底层引擎剥离，只留玩法本身。

let SIZE = 6;
const SAVE_KEY = 'dashu-road-v1';

const UPGRADES = {
    11: { title: '奇数专精', desc: '每次合成奇数时，其基础分+0.1/0.3/0.5每块', cost: 5 },
    12: { title: '偶数专精', desc: '每次合成偶数时，其基础分+0.2/0.4/0.6每块', cost: 6 },
    13: { title: '大数字', desc: '每次合成4、5、6时，提升0.02的基础分倍率', cost: 9 },
    14: { title: '小数字', desc: '每次合成1、2、3时，获得0.05×点数分能量', cost: 14 },
    15: { title: 'COMBO!!!', desc: '保持在2combo以上的每回合提升0.05的combo倍率', cost: 10 },
    16: { title: 'MULT!!!', desc: '合成时，每块提升0.005的mult倍率', cost: 11 },
    21: { title: '胖宝宝可爱喵', desc: '增加4、5、6点的生成概率', cost: 16, effectDisplay: () => `权重+${fmt(effectValue(21))}` },
    22: { title: '分数压缩', desc: '你的分数获取被平方根，这有助于降低游戏难度系数并帮你完成一些东西，hehehe', cost: 0 },
    23: { title: '厚积薄发', desc: '你需要拥有分数压缩才能购买这个，你的分数获取基于log2(分数)²提升', cost: () => (hasUpgrade(22) ? 37 : Infinity), effectDisplay: () => `×${fmt(effectValue(23))}` },
    24: { title: '为坠落的点数命名', desc: '每回合点数会下落一格', cost: 24 },
    25: { title: '能量献祭', desc: '每回合消耗1%能量并转换为点数分倍率', cost: 7 },
    26: { title: '超级电池', desc: '每回合为一个点数升级，点数越小成功率越高', cost: 35 },
    31: { title: '升级!升级!升级!', desc: '增加升级的刷新数量由4至8', cost: 12 },
    32: { title: '炸弹', desc: '固定8%概率生成炸弹，炸掉一个块', cost: 20 },
    33: { title: '弱化药剂', desc: '降低25%难度', cost: 15 },
    34: { title: '腐化', desc: '每回合有50%概率清除一个1点或2点', cost: 32 },
    35: { title: 'Basic Farm', desc: '每回合保持的combo数增加所有点数0.01基础分数', cost: 13 },
    36: { title: '连击保持器', desc: '连击叠加起点变为0.5combo，且连击+50%', cost: 27 },
    41: { title: '反物质', desc: '降低1、2的生成概率，但是1、2、3点的得分反转', cost: 31, effectDisplay: () => `权重-${fmt(effectValue(41))}` },
    42: { title: '幸运6点', desc: '购买时6点基础分+66', cost: 8, onPurchase() { state.basic[5] += 66; } },
    43: { title: '清洁能源', desc: '每回合产生0.1能量', cost: 17 },
    44: { title: '难度驱动', desc: '基于当前难度每回合获得基础倍率', cost: 33 },
    45: { title: '1001', desc: '73;32;65;77;<br>32;71;65;89;', cost: 28 },
    46: { title: 'Elemental', desc: '合成时，增加基础分、combo分、muti分和基础分倍率，概率获得额外combo、额外基础分和额外能量', cost: 159 },
    51: { title: '利息', desc: '每回合分数×1.01', cost: 19 },
    52: { title: '相濡以沫', desc: 'combo的一半加成mult，mult的一半加成combo', cost: 30 },
    53: { title: '安全词', desc: '削弱难度惩罚', cost: 32 },
    54: { title: '集中精力', desc: '合成获得的点数降低50%，但每次合成加成6点的1基础分和0.01基础分倍率', cost: 21 },
    55: { title: '资产清算', desc: '将分数清零', cost: 4, onPurchase() { state.score = 0; } },
    56: { title: '第二次机会', desc: '第一次死局时，清除盘面上所有数字', cost: 137 },
    61: { title: '余温', desc: '没有合成发生的回合，COMBO 降到 1/3；降到 0.1 以下则清零', cost: 20 },
    62: { title: '聚能环', desc: '没有合成发生的回合，额外获得 0.2 能量', cost: 18 },
    63: { title: '四连击', desc: '4 个及以上相连的合成，该次得分 ×1.25', cost: 30 },
    64: { title: '炸弹改造', desc: '炸弹的出现概率从 8% 提升到 12%（需要先有「炸弹」）', cost: () => (hasUpgrade(32) ? 25 : Infinity) },
    66: { title: '丰收', desc: '合成获得的能量 ×1.25', cost: 26, effectDisplay: () => '×1.25' },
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
        worldUsed: false,
        undoUsed: false,
        casual: false,
    };
}

let state = blankState();

/* ---------------- 设置 / 练习模式 / 动画状态 ---------------- */

let animQueue = [];
let animLock = false;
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

function fmt(x, d = 2) {
    if (!isFinite(x)) return '∞';
    if (Math.abs(x) >= 1e9) return x.toExponential(2);
    return (+x).toFixed(d).replace(/\.?0+$/, '') || '0';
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

function getDiff() {
    let score = state.score;
    let round = state.round;
    let diff = 33 * (1 / (1 + Math.pow(2, -(score - 5000) / 1000)) - 1 / 33) / 32 + Math.pow(round, 0.9) / 400 + (Math.log2(score + 1024) - 10) / 5;
    if (hasUpgrade(33)) diff *= 0.75;
    if (state.casual) diff = Math.min(diff, 1);   // 休闲模式：难度上限 1
    return diff;
}

function effectValue(id) {
    switch (id) {
        case 21: return Math.pow(5 * getDiff() + 1, 0.65) - 1;
        case 23: return Math.pow(Math.log2(state.points + 2), 2);
        case 31: return 8;
        case 32: return 19;
        case 41: return Math.pow(5 * getDiff() + 1, 1.15) - 1;
    }
    return 0;
}

function getEffect(id, def) { return hasUpgrade(id) ? effectValue(id) : def; }

function upgradeCost(id) {
    const c = UPGRADES[id].cost;
    return typeof c === 'function' ? c() : c;
}

function getWeight(points) {
    let diff = getDiff();
    let weight = [
        Math.pow(5 * diff + 1, 1.6) - 0.6 - getEffect(41, 0),
        Math.pow(5 * diff + 1, 1.4) - 0.3 - getEffect(41, 0),
        Math.pow(5 * diff + 1, 1.25),
        Math.pow(5 * diff + 1, 1) - 0.3 + getEffect(21, 0),
        Math.pow(5 * diff + 1, 0.7) - 0.6 + getEffect(21, 0),
        Math.pow(5 * diff + 1, 0.5) - 1 + getEffect(21, 0),
    ];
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
    if (idx < 2) extra = -getEffect(41, 0);
    else if (idx > 2) extra = getEffect(21, 0);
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
    state.worldUsed = false;
    state.undoUsed = false;
    practiceHist = [];
    practiceRedo = [];
    animQueue = [];
    animLock = false;
    switchUpgrade();
    beginRecord();
    save();
    render();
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
    try {
        const hand = state.hand;
        state.board[y][x] = hand === 7 ? 0 : hand;
        if (hasUpgrade(43)) state.points += 0.1;
        state.hand = state.upcoming[0];
        state.upcoming = [state.upcoming[1], getRandomNum()];
        state.round++;
        if (state.round % 10 === 0) switchUpgrade();

        checkboard(xytoid(x, y));
    } finally {
        Math.random = origRandom;
    }

    if (state.casual) state.points = points0 + (state.points - points0) * 2;   // 休闲模式：能量获取 2x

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
            if (getDiff() > 2 && Math.random() < (hasUpgrade(53) ? 0.75 : 0.85)) {
                return null;
            }
            animQueue.push({
                before: board.map(function (r) { return r.slice(); }),
                cells: block.map(function (c) { return c.slice(); }),
                tx: sx, ty: sy, val: val
            });
            for (let [bx, by] of block) board[by][bx] = 0;
            if (val < 6) board[sy][sx] = val + 1;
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
            const quad = (hasUpgrade(63) && blc >= 4) ? 1.25 : 1;

            if ([1, 3, 5].includes(val) && hasUpgrade(11)) state.basic[val - 1] += val / 10;
            if ([2, 4, 6].includes(val) && hasUpgrade(12)) state.basic[val - 1] += val / 10;
            if ([4, 5, 6].includes(val) && hasUpgrade(13)) state.mult[2] += 0.02;
            if ([1, 2, 3].includes(val) && hasUpgrade(14)) state.points = state.points + 0.05 * state.basic[val - 1] * state.bmult[val - 1];
            if (hasUpgrade(16)) state.mult[1] += 0.005 * blc;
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

            if ([1, 2, 3].includes(val) && hasUpgrade(41)) {
                score -= (state.basic[val - 1] * state.bmult[val - 1])
                    * (1 + (state.combo + combo) * (state.mult[0] + (hasUpgrade(52) ? state.mult[1] / 2 : 0)) + (blc - 3) * (state.mult[1] + (hasUpgrade(52) ? state.mult[0] / 2 : 0)))
                    * state.mult[2] * quad;
            } else {
                score += (state.basic[val - 1] * state.bmult[val - 1])
                    * (1 + (state.combo + combo) * (state.mult[0] + (hasUpgrade(52) ? state.mult[1] / 2 : 0)) + (blc - 3) * (state.mult[1] + (hasUpgrade(52) ? state.mult[0] / 2 : 0)))
                    * state.mult[2] * quad;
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
        for (let row = 0; row < SIZE; row++) {
            for (let col = 0; col < SIZE; col++) {
                if (col == x && row == y) continue;
                let value = state.board[row][col];
                if (value >= 1 && value <= 5) positions.push({ col: col, row: row, value: value });
            }
        }

        if (positions.length > 0) {
            let pos = positions[Math.floor(Math.random() * positions.length)];
            let prob = { 1: 1.0, 2: 0.9, 3: 0.8, 4: 0.7, 5: 0.5 }[pos.value];
            if (Math.random() < prob) state.board[pos.row][pos.col]++;
        }

        let { c, s, p } = checkboard(101, true);
        combo += c; score += s; points += p;
    }

    if (hasUpgrade(34)) {
        if (Math.random() < 0.5) {
            let { x, y } = idtoxy(id);

            let positions = [];
            for (let row = 0; row < SIZE; row++) {
                for (let col = 0; col < SIZE; col++) {
                    if (col == x && row == y) continue;
                    let value = state.board[row][col];
                    if (value == 1 || value == 2) positions.push({ col: col, row: row });
                }
            }

            if (positions.length > 0) {
                let pos = positions[Math.floor(Math.random() * positions.length)];
                state.board[pos.row][pos.col] = 0;
            }
        }

        let { c, s, p } = checkboard(101, true);
        combo += c; score += s; points += p;
    }

    if (getDiff() > 1) {
        let positions = [];
        for (let y = 0; y < SIZE; y++) {
            for (let x = 0; x < SIZE; x++) {
                if (state.board[y][x] == 0) positions.push({ x: x, y: y });
            }
        }

        if (positions.length > 0 &&
            (Math.random() < (hasUpgrade(53) ? getDiff() / 2 : getDiff()) - 1)) {
            let pos = positions[Math.floor(Math.random() * positions.length)];
            state.board[pos.y][pos.x] = Math.floor(Math.random() * 5) + 1;
        }

        let { c, s, p } = checkboard(101, true);
        combo += c; score += s; points += p;
    }

    if (getDiff() > 2 && !hasUpgrade(53)) {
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

        let { c, s, p } = checkboard(101, true);
        combo += c; score += s; points += p;
    }

    if (getDiff() > 3) {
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

        let { c, s, p } = checkboard(101, true);
        combo += c; score += s; points += p;
    }

    if (hasUpgrade(25)) {
        let eng = state.points * 0.01;
        state.points = state.points * 0.99;
        for (let i = 0; i < 6; i++) state.bmult[i] += eng / (i + 1) / 6;

        let { c, s, p } = checkboard(101, true);
        combo += c; score += s; points += p;
    }

    if (hasUpgrade(22)) {
        if (score < 0) score = -Math.pow(-score, 0.5);
        else score = Math.pow(score, 0.5);
    }

    score *= getEffect(23, 1);

    if (hasUpgrade(54)) score = score / 2;
    if (hasUpgrade(36)) combo *= 1.5;

    if (combo == 0) {
        state.combo = hasUpgrade(61) ? state.combo / 3 : 0;
        if (hasUpgrade(61) && state.combo < 0.1 - 1e-9) state.combo = 0;   // 余温：衰减后不足 0.1 则清零（容差防浮点误差）
    } else {
        state.combo = state.combo + combo;
    }
    state.getscore = score;
    state.score = Math.max(0, state.score + score);
    state.points = state.points + points * (hasUpgrade(66) ? 1.25 : 1);
    if (hasUpgrade(62) && combo == 0) state.points += 0.2;   // 聚能环：只在没有合成的回合

    if (hasUpgrade(36)) state.combo = Math.max(state.combo, 0.5);

    if (state.combo >= 2 && hasUpgrade(15)) state.mult[0] += 0.05;

    if (hasUpgrade(35)) for (let i = 0; i < 6; i++) state.basic[i] += state.combo * 0.01;

    if (hasUpgrade(44)) state.mult[2] += getDiff() / 50;

    if (hasUpgrade(51)) state.score *= 1.01;

    let isBoardFull = true;
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            if (board[y][x] == 0) { isBoardFull = false; break; }
        }
        if (!isBoardFull) break;
    }
    if (isBoardFull && !state.end) {
        if (hasUpgrade(56) && !state.worldUsed) {
            // 第二次机会：第一次死局 → 清空盘面所有数字，继续游戏（仅一次）
            state.worldUsed = true;
            for (let sy = 0; sy < SIZE; sy++) for (let sx = 0; sx < SIZE; sx++) state.board[sy][sx] = 0;
            window.dispatchEvent(new CustomEvent('dashu:worldcleared'));
        } else {
            state.end = true;
            window.dispatchEvent(new CustomEvent('dashu:gameover', { detail: { score: state.score, round: state.round, undoUsed: !!state.undoUsed, casual: !!state.casual } }));
        }
    }
}

/* ---------------- 购买升级 ---------------- */

function buy(id) {
    if (state.upgrades.indexOf(id) >= 0) return;
    if (state.offer.indexOf(id) < 0) return;
    const cost = upgradeCost(id);
    if (!(state.points >= cost)) return;
    state.points -= cost;
    state.upgrades.push(id);
    const u = UPGRADES[id];
    if (u.onPurchase) u.onPurchase();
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
        e: state.end ? 1 : 0, w: state.worldUsed ? 1 : 0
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

    document.getElementById('score').textContent = fmtWhole(state.score);
    document.getElementById('points').textContent = fmt(state.points, 1);
    document.getElementById('round').textContent = state.round;
    document.getElementById('gay').textContent = hasUpgrade(45) ? '，而且你是Gay' : '';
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
            w += `<div class="dfx">w = 基础 ${fmt(wp.base)} + 额外 ${fmt(wp.extra)}</div>`;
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
    let d = `<div>难度系数 ${fmt(diff)}</div>`;
    if (diff > 1) d += '<div>每回合随机在场上生成点数1~5</div>';
    if (diff > 2) d += '<div>概率跳过合成判定</div>';
    document.getElementById('diffbox').innerHTML = d;

    const next = state.end ? '' : `（${10 - state.round % 10} 回合后刷新）`;
    document.getElementById('nextrefresh').textContent = next;

    const box = document.getElementById('upgrades');
    box.innerHTML = '';
    // 顺序：未购买的（offer 原顺序） → 已购买且在 offer 里的 → 已购买但没 roll 到的
    const offerNow = state.offer.slice();
    const unownedOffer = offerNow.filter(function (id) { return UPGRADES[id] && !hasUpgrade(id); });
    const ownedInOffer = offerNow.filter(function (id) { return UPGRADES[id] && hasUpgrade(id); });
    const ownedNotInOffer = state.upgrades.filter(function (id) { return UPGRADES[id] && offerNow.indexOf(id) < 0; });
    const upgradeShow = unownedOffer.concat(ownedInOffer, ownedNotInOffer);
    for (const id of upgradeShow) {
        const u = UPGRADES[id];
        const owned = hasUpgrade(id);
        const cost = upgradeCost(id);
        const div = document.createElement('div');
        const canBuy = !owned && state.points >= cost;
        div.className = 'upg' + (owned ? ' owned' : (canBuy ? ' can' : ''));
        let price;
        if (owned) price = '✓ 已拥有' + (u.effectDisplay ? '　' + u.effectDisplay() : '');
        else price = `花费 ${fmtWhole(cost)} 能量`;
        div.innerHTML = `<h3>${u.title}</h3><p>${u.desc}</p><p class="price">${price}</p>` + (canBuy ? '<span class="buybadge">可购买</span>' : '');
        if (!owned) div.addEventListener('click', () => buy(id));
        box.appendChild(div);
    }

    // 已拥有的升级：常驻显示（与每次刷新的 offer 无关）
    const ownedBox = document.getElementById('owned');
    if (ownedBox) {
        if (!state.upgrades.length) {
            ownedBox.innerHTML = '<span class="ownednone">暂无</span>';
        } else {
            ownedBox.innerHTML = state.upgrades.filter(function (id) { return UPGRADES[id]; }).map(function (id) {
                const u = UPGRADES[id];
                let s = u.title;
                if (u.effectDisplay) { try { s += '　' + u.effectDisplay(); } catch (e) { } }
                return '<span class="ownedpill">' + s + '</span>';
            }).join('');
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
    module.exports = { state, start, cellClick, buy, checkboard, getDiff, getWeight, getRandomNum, hasUpgrade, UPGRADES, getEffect, upgradeCost };
}
