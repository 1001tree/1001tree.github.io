let layer10104 = 9
let upgrades10104 = {}
let upgradesformat10104 = []
let upgradescost10104 = []
let coststr10104 = {}
let costcount10104 = null
let milestones10104 = {}
let defined10104 = false
let base10104 = _D(3864)
let mbase10104 = _D(38640)
let total10104 = _D(2578037831577)
let cells10104 = layer10104 * layer10104 * layer10104
let mscount10104 = 57

if (!(defined10104)) define10104()

function id10104(i, j, k) {
    return 10000 * i + 100 * j + k
}

function define10104() {
    defined10104 = true
    upgradescost10104 = getDelannoy3Matrix(layer10104)

    total10104 = _D(0)
    for (let i = 0; i < layer10104; i++) {
        for (let j = 0; j < layer10104; j++) {
            for (let k = 0; k < layer10104; k++) {
                upgradescost10104[i][j][k] *= Math.floor(Math.sqrt((i + j + k) / 3)) + 1
                total10104 = total10104.add(upgradescost10104[i][j][k])
            }
        }
    }

    for (let i = 0; i < layer10104; i++) {
        for (let j = 0; j < layer10104; j++) {
            for (let k = 0; k < layer10104; k++) {
                let id = id10104(i, j, k)
                upgrades10104[id] = {
                    fullDisplay() {
                        if (costcount10104 !== options.count) {
                            costcount10104 = options.count
                            coststr10104 = {}
                        }
                        let cs = coststr10104[id]
                        if (cs === undefined) cs = coststr10104[id] = formatWhole(upgradescost10104[i][j][k])
                        return `<h3>${i + 1}${j + 1}${k + 1}</h3><br><span>${cs}</span>`
                    },
                    cost: _D(upgradescost10104[i][j][k]),
                    style: {
                        minHeight: "34px",
                        width: "67px"
                    },
                    canAfford() {
                        if (i + j + k == 0) return true
                        if (i > 0 && !hasUpgrade(10104, id10104(i - 1, j, k))) return false
                        if (j > 0 && !hasUpgrade(10104, id10104(i, j - 1, k))) return false
                        if (k > 0 && !hasUpgrade(10104, id10104(i, j, k - 1))) return false
                        return true
                    },
                    onPurchase() {
                        player[10104].power = player[10104].power.add(1)
                        player[10104].point = player[10104].point.add(this.cost)
                        player[10104].buy[0][i] = player[10104].buy[0][i].add(1)
                        player[10104].buy[1][j] = player[10104].buy[1][j].add(1)
                        player[10104].buy[2][k] = player[10104].buy[2][k].add(1)
                    }
                }
            }
        }
    }

    upgradesformat10104 = []
    for (let i = 0; i < layer10104; i += 2) {
        let row = ["row", []]
        for (let a = i; a < Math.min(i + 2, layer10104); a++) {
            let col = ["column", []]
            for (let j = 0; j < layer10104; j++) {
                let line = ["row", []]
                for (let k = 0; k < layer10104; k++) line[1].push(["upgrade", id10104(a, j, k)])
                col[1].push(line)
            }
            row[1].push(col)
        }
        upgradesformat10104.push(row)
        if (i + 2 < layer10104) upgradesformat10104.push(["blank"])
    }

    for (let i = 0; i < 10; i++) {
        milestones10104[i] = {
            requirementDescription: `${formatPersent((i + 1) / 10, 0)}的升级`,
            effectDescription() {
                return `购买一定数量的升级来解锁这个里程碑<br>目标是 ${format(this.target)}<br>完成了 ${formatPersent(player[this.layer].power.div(this.target).clamp(0, 1))}`
            },
            done() { return player[this.layer].power.gte(this.target) },
            onComplete() { player[this.layer].milestone = player[this.layer].milestone.add(1) },
            target: _D(cells10104 * (i + 1) / 10),
            style: { height: "90px", width: "300px" }
        }
        milestones10104[i + 10] = {
            requirementDescription: `${formatPersent((i + 1) / 10, 0)}的花费`,
            effectDescription() {
                return `花费一定数量的banana来解锁这个里程碑<br>目标是 ${format(this.target)}<br>完成了 ${formatPersent(player[this.layer].point.div(this.target).clamp(0, 1))}`
            },
            done() { return player[this.layer].point.gte(this.target) },
            onComplete() { player[this.layer].milestone = player[this.layer].milestone.add(1) },
            target: total10104.pow((i + 1) / 10),
            style: { height: "90px", width: "300px" }
        }
        milestones10104[i + 20] = {
            requirementDescription: `^${formatPersent(1 - (i + 1) / 10, 0)}+1的时间`,
            effectDescription() {
                return `距离一定时间的目标来解锁这个里程碑<br>目标是 ${formatTime(this.target)}<br>完成了 ${this.base().lte(this.target) ? formatPersent(1) : formatPersent(this.target.log(this.base()).clamp(0, 1))}`
            },
            done() { return this.base().lte(this.target) },
            onComplete() { player[this.layer].milestone = player[this.layer].milestone.add(1) },
            base() { return total10104.sub(player[this.layer].point).sub(player[this.layer].points).div(layers[this.layer].getPoint()) },
            target: total10104.pow(1 - (i + 1) / 10).add(1),
            style: { height: "90px", width: "300px" }
        }
    }

    for (let i = 0; i < layer10104; i++) {
        milestones10104[i + 30] = {
            requirementDescription() { return `${formatWhole(i + 1)}层完成!` },
            effectDescription() {
                return `完成第${formatWhole(i + 1)}层<br>目标是 ${formatWhole(this.target)}<br>完成了 ${formatPersent(player[this.layer].buy[0][i].div(this.target).clamp(0, 1))}`
            },
            done() { return this.base().gte(this.target) },
            onComplete() { player[this.layer].milestone = player[this.layer].milestone.add(1) },
            base() { return player[this.layer].buy[0][i] },
            target: _D(cells10104 / layer10104),
            style: { height: "101px", width: "132px" }
        }
        milestones10104[i + 39] = {
            requirementDescription() { return `${formatWhole(i + 1)}行完成!` },
            effectDescription() {
                return `完成第${formatWhole(i + 1)}行<br>目标是 ${formatWhole(this.target)}<br>完成了 ${formatPersent(player[this.layer].buy[1][i].div(this.target).clamp(0, 1))}`
            },
            done() { return this.base().gte(this.target) },
            onComplete() { player[this.layer].milestone = player[this.layer].milestone.add(1) },
            base() { return player[this.layer].buy[1][i] },
            target: _D(cells10104 / layer10104),
            style: { height: "101px", width: "132px" }
        }
        milestones10104[i + 48] = {
            requirementDescription() { return `${formatWhole(i + 1)}列完成!` },
            effectDescription() {
                return `完成第${formatWhole(i + 1)}列<br>目标是 ${formatWhole(this.target)}<br>完成了 ${formatPersent(player[this.layer].buy[2][i].div(this.target).clamp(0, 1))}`
            },
            done() { return this.base().gte(this.target) },
            onComplete() { player[this.layer].milestone = player[this.layer].milestone.add(1) },
            base() { return player[this.layer].buy[2][i] },
            target: _D(cells10104 / layer10104),
            style: { height: "101px", width: "132px" }
        }
    }
}

function getDelannoy3Matrix(n) {
    const M = []
    for (let i = 0; i < n; i++) {
        M[i] = []
        for (let j = 0; j < n; j++) {
            M[i][j] = []
            for (let k = 0; k < n; k++) {
                if (i == 0 || j == 0 || k == 0) M[i][j][k] = 1
                else M[i][j][k] = M[i - 1][j][k] + M[i][j - 1][k] + M[i][j][k - 1]
                    + M[i - 1][j - 1][k] + M[i - 1][j][k - 1] + M[i][j - 1][k - 1]
                    + M[i - 1][j - 1][k - 1]
            }
        }
    }
    return M
}

let cheapcache10104 = { n: -1, v: [] }

function cheapbtn10104(slot) {
    return {
        title() { let u = cheap10104()[slot]; return u ? `${u.name}` : "-" },
        display() { let u = cheap10104()[slot]; return u ? `${formatWhole(u.c)}` : "" },
        canClick() { let u = cheap10104()[slot]; return !!u && player[10104].points.gte(u.c) },
        onClick() { let u = cheap10104()[slot]; if (u) buyUpgrade(10104, u.id) },
        unlocked() { return !!cheap10104()[slot] },
        style: { minHeight: "34px", width: "67px" }
    }
}

function bonus10104() {
    let p2 = player[10102].milestones.length / 40
    let p3 = player[10103].milestone.toNumber() / 70
    return _D1.add(_D(p2 * p2)).add(_D(2 * p3 * p3))
}

function cheap10104() {
    let n = player[10104].upgrades.length
    if (cheapcache10104.n === n) return cheapcache10104.v
    let owned = new Set(player[10104].upgrades.map(x => Number(x)))
    let out = []
    for (let i = 0; i < layer10104; i++) {
        for (let j = 0; j < layer10104; j++) {
            for (let k = 0; k < layer10104; k++) {
                let id = id10104(i, j, k)
                if (owned.has(id)) continue
                let ok = i + j + k == 0 || (i > 0 && owned.has(id10104(i - 1, j, k))) || (j > 0 && owned.has(id10104(i, j - 1, k))) || (k > 0 && owned.has(id10104(i, j, k - 1)))
                if (!ok) continue
                out.push({ name: `${i + 1}${j + 1}${k + 1}`, id: id, c: upgradescost10104[i][j][k] })
            }
        }
    }
    out.sort((a, b) => a.c - b.c)
    out = out.slice(0, 5)
    cheapcache10104 = { n: n, v: out }
    return out
}

addLayer("10104", {
    symbol: "🍌",
    resource: "banana3864X",
    color: "#e8b30b",
    update(diff) {
        if (player.pause[this.layer]) return
        player[this.layer].points = player[this.layer].points.add(layers[this.layer].getPoint().mul(diff))
    },
    getPoint() {
        return base10104.pow(player[10104].power.div(cells10104)).mul(mbase10104.pow(player[10104].milestone.div(65))).mul(bonus10104())
    },
    startData() {
        return {
            unlocked: true,
            points: _D0,
            power: _D0,
            point: _D0,
            milestone: _D0,
            buy: [Array(layer10104).fill(_D0), Array(layer10104).fill(_D0), Array(layer10104).fill(_D0)]
        }
    },
    type: "none",
    tabFormat: [
        ["display-text", function () {
            return `你有 <h1 class="nmpt">${format(player[this.layer].points)}</h1> banana3864X<br>你被动地获得 banana3864X 为 <h2 class="nmpt">${format(layers[this.layer].getPoint())}</h2> 在每/秒`
        }],
        ["display-text", function () { return `里程碑加成 ×${format(bonus10104())}` }],
        ["bar", "foxbar"],
        ["bar", "stonebar"],
        ["bar", "pointbar"],
        ["microtabs", "fox"],
        ["bar", "pointbar"],
        ["bar", "stonebar"],
        ["bar", "foxbar"],
        ["display-text", function () {
            return `你被动地获得 banana3864X 为 <h2 class="nmpt">${format(layers[this.layer].getPoint())}</h2> 在每/秒<br>你有 <h1 class="nmpt">${format(player[this.layer].points)}</h1> banana3864X`
        }],
        "blank",
    ],
    microtabs: {
        fox: {
            upgrades: {
                content: [
                    ["row", [["clickable", 901], ["clickable", 902], ["clickable", 903], ["clickable", 904], ["clickable", 905]]],
                    "blank",
                    ...upgradesformat10104
                ],
                style: { width: "1440px" }
            },
            milestones: {
                content: [
                    ["row", [
                        ["column", Array.from({ length: 10 }, (_, i) => ["milestone", i])],
                        ["column", Array.from({ length: 10 }, (_, i) => ["milestone", 10 + i])],
                        ["column", Array.from({ length: 10 }, (_, i) => ["milestone", 20 + i])],
                        ["column", Array.from({ length: 9 }, (_, i) => ["milestone", 30 + i])],
                        ["column", Array.from({ length: 9 }, (_, i) => ["milestone", 39 + i])],
                        ["column", Array.from({ length: 9 }, (_, i) => ["milestone", 48 + i])],
                    ]]
                ],
                style: { width: "1440px" }
            }
        }
    },
    upgrades: upgrades10104,
    clickables: {
        901: cheapbtn10104(0), 902: cheapbtn10104(1), 903: cheapbtn10104(2), 904: cheapbtn10104(3), 905: cheapbtn10104(4),
    },
    bars: {
        foxbar: {
            direction: RIGHT,
            width: 1440,
            height: 20,
            progress() {
                return player[this.layer].power.div(cells10104)
            },
            display() {
                return `<span class="nmpt" style="text-shadow:1px 1px 0 #000;">${formatPersent(player[this.layer].power.div(cells10104))} - ${formatWhole(player[this.layer].power)} / ${formatWhole(cells10104)} 升级</span>`
            },
            fillStyle: { backgroundColor: "#e8b30b" },
            instant: true
        },
        stonebar: {
            direction: RIGHT,
            width: 1440,
            height: 20,
            progress() {
                return player[this.layer].milestone.div(mscount10104)
            },
            display() {
                return `<span class="nmpt" style="text-shadow:1px 1px 0 #000;">${formatPersent(player[this.layer].milestone.div(mscount10104))} - ${formatWhole(player[this.layer].milestone)} / ${formatWhole(mscount10104)} 里程碑</span>`
            },
            fillStyle: { backgroundColor: "#877edf" },
            instant: true
        },
        pointbar: {
            direction: RIGHT,
            width: 1440,
            height: 20,
            progress() {
                return player[this.layer].point.div(total10104)
            },
            display() {
                return `<span class="nmpt" style="text-shadow:1px 1px 0 #000;">${formatPersent(player[this.layer].point.div(total10104))} - ${formatWhole(player[this.layer].point)} / ${formatWhole(total10104)}, 完成在 ${formatTime(total10104.sub(player[this.layer].point).sub(player[this.layer].points).div(layers[this.layer].getPoint()).clamp(0, total10104))} 后</span>`
            },
            fillStyle: { backgroundColor: "#d323b0" },
            instant: true
        }
    },
    milestones: milestones10104,
    layerShown() { return true },
    tooltip() { return getGameName(this.layer) }
});
