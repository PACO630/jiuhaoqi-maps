// 一條台灣的公路。所有東西都放在真的距離（公尺）上，每一格用透視算出畫面位置，直接畫在一張 canvas
import { rider, CREW, palm, tree, cloud, avatar, sprite, HUE } from './art.js';

export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const ramp = (x, a, b) => ease((x - a) / (b - a));
const RAD = Math.PI / 180;
const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const noise = x => { const i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), f * f * (3 - 2 * f)); };

// MARK: 路線（公尺）
export const AT = { start: 24, mesh: 158, tunnel: [196, 452], friends: 540, stop: 618, cross: [623, 637], closed: 742, turn: 792, bike: 960, fork: 1010, trip: 1160, more: 1285, map: 1405 };
const TURNS = [[56, 126, 26], [126, 186, -22], [226, 330, -20], [330, 420, 16], [470, 530, 8], [660, 720, -12], [AT.turn, AT.turn + 30, 52], [AT.turn + 60, AT.turn + 120, -40], [1030, 1110, 18], [1185, 1262, 14], [1300, 1390, -20]];
const HILLS = [[40, 110, 2.2], [110, 180, -1.4], [470, 560, -1.6], [660, 740, 1.5], [860, 940, -1.2], [1060, 1150, 2.4], [1190, 1290, -2], [1310, 1400, 1.6]];
const LEN = 2700, OFF = 200, PX = new Float64Array(LEN), PZ = new Float64Array(LEN), PH = new Float64Array(LEN), PE = new Float64Array(LEN);
{
  let x = 0, z = 0;
  for (let i = 0; i < LEN; i++) {
    const s = i - OFF; let h = 0, e = 0;
    for (const [a, b, d] of TURNS) h += d * ramp(s, a, b);
    for (const [a, b, d] of HILLS) e += d * ramp(s, a, b);
    PH[i] = h * RAD; PE[i] = e; PX[i] = x; PZ[i] = z; x += Math.sin(PH[i]); z += Math.cos(PH[i]);
  }
}
const read = (A, s) => { const i = clamp(s + OFF, 0, LEN - 2), j = i | 0; return A[j] + (A[j + 1] - A[j]) * (i - j); };
export const curve = s => (read(PH, s + 5) - read(PH, s - 5)) / 10;

// MARK: 沿路地形
const BOX = 609;                                                        // 停等區從這裡開始，和路口一起畫
const inTunnel = s => s > AT.tunnel[0] && s < AT.tunnel[1];
/** 左邊山坡高度；路口、岔路附近是平的 */
const hill = s => (.55 + .75 * noise(s / 46)) * (1 - .93 * ramp(s, 556, 596) * (1 - ramp(s, 652, 690))) * (1 - .97 * ramp(s, 756, 782) * (1 - ramp(s, 880, 930))) * (1 - .9 * ramp(s, 985, 1010) * (1 - ramp(s, 1090, 1140)));
const wall = s => ramp(s, -200, 20) * (1 - ramp(s, 540, 580)) + ramp(s, 1130, 1160) * (1 - ramp(s, 1330, 1370));
/** 右邊離海多遠：0＝就在海邊，1＝內陸 */
const inland = s => ramp(s, 150, 190) * (1 - ramp(s, 452, 480)) + ramp(s, 556, 600) * (1 - ramp(s, 1085, 1150));

// MARK: 一天的顏色：早上出發，傍晚到
const SKY = {
  morning: { sky: '#BFE4F0', low: '#E3F3F3', cloud: '#FFFFFF', cloud2: '#DCEBF1', sea: '#3E9CC2', sea2: '#79C4D8', foam: '#F3FBFB', far: '#A9CDD6', far2: '#8CBDC2', far3: '#6FA9A2', top: '#4C9468', mid: '#3D855A', low1: '#5AA26C', grass: '#7DB76A', wall: '#CDD2C9', rock: '#8E8F7C', sand: '#E5D8B4', road: '#4A5250', shoulder: '#8F9890', line: '#FFFFFF', yellow: '#FFD21F', rail: '#E4E9E6', rail2: '#A9B3AF', pole: '#B9BDB4', wire: '#3C4B4A', leaf: '#4E9A5B', shade: .24 },
  noon: { sky: '#9FD6EC', low: '#D6EFF3', cloud: '#FFFFFF', cloud2: '#D3E8F0', sea: '#2E8DBB', sea2: '#66BAD2', foam: '#F3FBFB', far: '#9CC7D2', far2: '#7DB4B6', far3: '#5D9F92', top: '#448E60', mid: '#367C52', low1: '#539C64', grass: '#78B563', wall: '#D2D6CC', rock: '#8E8F7C', sand: '#E8DBB6', road: '#4A5250', shoulder: '#949D94', line: '#FFFFFF', yellow: '#FFD21F', rail: '#E9EDEA', rail2: '#AEB8B3', pole: '#BDC1B8', wire: '#3C4B4A', leaf: '#4C9A57', shade: .27 },
  gold: { sky: '#F4C98F', low: '#FBE6BF', cloud: '#FFF3DC', cloud2: '#F0C79B', sea: '#5B8FA0', sea2: '#D9B48E', foam: '#FFF3DC', far: '#D9AE93', far2: '#BE9282', far3: '#977E6E', top: '#6F8650', mid: '#5B7546', low1: '#8A9C55', grass: '#A9AE5C', wall: '#D9C6A6', rock: '#8F7D64', sand: '#EBCD9C', road: '#54504A', shoulder: '#A08F78', line: '#FFF6E3', yellow: '#FFC91F', rail: '#EBD9BC', rail2: '#B39C80', pole: '#BFAE93', wire: '#4A423A', leaf: '#74894A', shade: .3 },
  dusk: { sky: '#33496B', low: '#D98F73', cloud: '#7E7389', cloud2: '#5D5F7D', sea: '#33526E', sea2: '#7C6F80', foam: '#C9B8BC', far: '#5E5C7A', far2: '#4B5069', far3: '#3C4A59', top: '#2F4D46', mid: '#28433E', low1: '#385A4B', grass: '#46684F', wall: '#7B7F86', rock: '#4D5257', sand: '#8E7F80', road: '#363B41', shoulder: '#5A5F64', line: '#E9EDF2', yellow: '#F2C230', rail: '#A7AEB8', rail2: '#6D7580', pole: '#6D7076', wire: '#1E262C', leaf: '#33574A', shade: .34 },
};
const RGB = {}; for (const k in SKY) { RGB[k] = {}; for (const n in SKY[k]) RGB[k][n] = typeof SKY[k][n] === 'number' ? SKY[k][n] : [1, 3, 5].map(i => parseInt(SKY[k][n].slice(i, i + 2), 16)); }
const DAY = [[0, 'morning'], [180, 'morning'], [460, 'noon'], [900, 'noon'], [1120, 'gold'], [1270, 'gold'], [1395, 'dusk'], [9999, 'dusk']];
function colors(d) {
  let i = 0; while (d > DAY[i + 1][0]) i++;
  const k = ease((d - DAY[i][0]) / (DAY[i + 1][0] - DAY[i][0])), a = RGB[DAY[i][1]], b = RGB[DAY[i + 1][1]], o = {};
  for (const n in a) o[n] = typeof a[n] === 'number' ? lerp(a[n], b[n], k) : `rgb(${a[n].map((v, j) => Math.round(lerp(v, b[n][j], k))).join()})`;
  return o;
}

/** 隧道斷面：左牆 → 頂 → 右牆，每段一個顏色 */
const TUBE = [[-5.2, 0, [104, 116, 112]], [-5.2, 2.7, [66, 77, 75]], [-4.95, 4.1, [57, 67, 65]], [-4.1, 5.3, [48, 57, 56]], [-2.5, 6.15, [42, 50, 49]], [0, 6.5, [42, 50, 49]], [2.5, 6.15, [48, 57, 56]], [4.1, 5.3, [57, 67, 65]], [4.95, 4.1, [61, 71, 69]], [5.2, 2.7, [96, 107, 103]], [5.2, 0, [0, 0, 0]]];
/** 停等區裡漆的機車（側面，x 左右、y 前後） */
const SCOOTER = (() => { const ring = (x, y, r) => Array.from({ length: 14 }, (_, i) => [x + Math.cos(i / 7 * Math.PI) * r, y + Math.sin(i / 7 * Math.PI) * r * .72]); return [ring(-.3, .24, .15), ring(-.3, .24, .07), ring(.31, .24, .15), ring(.31, .24, .07), [[-.46, .52], [-.44, .62], [-.06, .62], [.02, .4], [.14, .4], [.2, .74], [.1, .8], [.1, .86], [.3, .84], [.28, .74], [.42, .42], [.36, .4], [.24, .42], [.13, .3], [-.12, .3], [-.18, .42], [-.4, .43]]]; })();
/** 街屋：從、到、哪一邊、幾層、顏色、招牌色、鐵皮加蓋 */
const HOUSES = [[574, 585, -1, 2, '#E9E3D3', ['#2F7A56', '#C8422E']], [586, 596, -1, 3, '#CBD8D5', ['#0C4DA2'], '#3E8E8A'], [597, 611, -1, 2, '#E6CFC2', ['#C8422E', '#E0A526']], [644, 656, -1, 3, '#E9E3D3', ['#0C4DA2', '#2F7A56'], '#B6503C'], [657, 668, -1, 2, '#D5D9CF', ['#E0A526']], [580, 592, 1, 2, '#DDE0D6', ['#C8422E'], '#4E7FA3'], [593, 610, 1, 3, '#EADFCB', ['#0C4DA2', '#E0A526', '#2F7A56']], [645, 659, 1, 2, '#E3D2C8', ['#2F7A56', '#C8422E']], [660, 672, 1, 3, '#CFD9DB', ['#C8422E'], '#3E8E8A']];
const TOWN = [568, 673];
const shade = (c, dusk, k = 0) => `rgb(${[1, 3, 5].map((i, j) => Math.round(lerp(parseInt(c.slice(i, i + 2), 16) * (1 - k), [38, 48, 66][j], dusk * .62))).join()})`;

export class Road {
  constructor(canvas) { this.roll = 0; this.inside = false; this.canvas = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.kit = {}; this.P = [0, 0, 0]; }

  async load() {
    const jobs = {};
    for (const k in CREW) jobs[k] = sprite(rider(CREW[k]), [760, 380, 190, 95, 48]);
    for (const k of ['me', 'zhe', 'yu', 'mina', 'bear', 'kai', 'ting']) jobs['tag-' + k] = sprite(avatar(HUE[k]), [168, 84, 42]);
    jobs.palm = sprite(palm('#4E9A5B', '#A79C86'), [900, 450, 225, 112, 56]); jobs.palmDusk = sprite(palm('#2F5145', '#57534F'), [900, 450, 225, 112, 56]);
    jobs.tree = sprite(tree('#4F9A62', '#6B5A45'), [640, 320, 160, 80, 40]); jobs.treeDusk = sprite(tree('#2C4C40', '#3B3732'), [640, 320, 160, 80, 40]);
    jobs.cloud = sprite(cloud('#FFFFFF', '#DCEBF1'), [260, 130, 65]); jobs.cloudDusk = sprite(cloud('#8A7D92', '#6B6884'), [260, 130, 65]);
    await Promise.all(Object.keys(jobs).map(async k => { this.kit[k] = await jobs[k]; }));
  }

  /** 畫面大小；vx、vy＝消失點在畫面的哪裡 */
  resize(w, h, dpr, vx, vy) {
    this.w = w; this.h = h; this.dpr = dpr; this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    this.cx = w * vx; this.hy0 = h * vy; this.f = .5 * h + .36 * w; this.eye = 2.2; this.lane0 = 1.75;
  }

  // MARK: 透視
  /** 沿路 s 公尺、離路中心 u（右邊是正的）、高 v → 畫面 x, y 和每公尺幾點 */
  at(s, u, v) {
    const j = clamp(s + OFF, 0, LEN - 2), i = j | 0, k = j - i, h = PH[i] + (PH[i + 1] - PH[i]) * k - this.hc;
    const dx = PX[i] + (PX[i + 1] - PX[i]) * k - this.x0, dz = PZ[i] + (PZ[i + 1] - PZ[i]) * k - this.z0;
    let x = dx * this.cs - dz * this.sn + u * Math.cos(h), z = dx * this.sn + dz * this.cs - u * Math.sin(h);
    if (z < .35) z = .35;
    const m = this.f / z, P = this.P; P[0] = this.cx + x * m; P[1] = this.hy + (this.ey - (PE[i] + (PE[i + 1] - PE[i]) * k) - v) * m; P[2] = m; return P;
  }
  quad(s0, s1, u0, u1, v, c) { this.face(s0, u0, v, s0, u1, v, s1, u1, v, s1, u0, v, c); }
  face(a, b, c, d, e, f, g, h, i, j, k, l, color) {
    const x = this.g, P = this.P; x.beginPath(); this.at(a, b, c); x.moveTo(P[0], P[1]); this.at(d, e, f); x.lineTo(P[0], P[1]); this.at(g, h, i); x.lineTo(P[0], P[1]); this.at(j, k, l); x.lineTo(P[0], P[1]); x.closePath(); x.fillStyle = color; x.fill();
  }

  /** 沿路的取樣點：近的密、遠的疏，再加上一定要準的邊界（隧道口、路口） */
  sample() {
    const S = this.S ??= [], d = this.d; S.length = 0;
    for (let i = 0, z = 1; i < 78; i++, z *= 1.0905) S.push(d + z);
    for (const b of this.cuts) if (b > d + 1.2 && b < d + 700) S.push(b);
    S.sort((a, b) => a - b);
    const n = S.length, need = n * 16; if (!this.C || this.C.length < need) this.C = new Float64Array(need + 320);
    const C = this.C, HL = this.HL ??= new Float64Array(140), WL = this.WL ??= new Float64Array(140), IN = this.IN ??= new Float64Array(140);
    for (let i = 0; i < n; i++) {
      const s = S[i], j = clamp(s + OFF, 0, LEN - 2), q = j | 0, k = j - q, h = PH[q] + (PH[q + 1] - PH[q]) * k - this.hc, dx = PX[q] + (PX[q + 1] - PX[q]) * k - this.x0, dz = PZ[q] + (PZ[q + 1] - PZ[q]) * k - this.z0;
      C[i * 5] = dx * this.cs - dz * this.sn; C[i * 5 + 1] = dx * this.sn + dz * this.cs; C[i * 5 + 2] = Math.cos(h); C[i * 5 + 3] = Math.sin(h); C[i * 5 + 4] = this.ey - (PE[q] + (PE[q + 1] - PE[q]) * k);
      HL[i] = hill(s); WL[i] = wall(s); IN[i] = inland(s);
    }
    return n;
  }
  /** 沿著路的一條帶子：從取樣點 a 到 b，兩邊各是（u, v），可以是固定數字或每點一個值 */
  strip(a, b, u0, v0, u1, v1, color) {
    const { g, C, f, cx, hy } = this, num = x => typeof x === 'number'; g.beginPath();
    for (let i = a; i <= b; i++) { const o = i * 5, u = num(u0) ? u0 : u0[i], v = num(v0) ? v0 : v0[i], z = Math.max(.35, C[o + 1] - u * C[o + 3]), m = f / z; g.lineTo(cx + (C[o] + u * C[o + 2]) * m, hy + (C[o + 4] - v) * m); }
    for (let i = b; i >= a; i--) { const o = i * 5, u = num(u1) ? u1 : u1[i], v = num(v1) ? v1 : v1[i], z = Math.max(.35, C[o + 1] - u * C[o + 3]), m = f / z; g.lineTo(cx + (C[o] + u * C[o + 2]) * m, hy + (C[o + 4] - v) * m); }
    g.closePath(); g.fillStyle = color; g.fill();
  }

  // MARK: 一格
  /** d＝騎到哪裡；flow＝路面流動的距離（停著不捲動時路也在走）；t＝秒 */
  frame(o) {
    const { g } = this; Object.assign(this, { d: o.d, flow: o.flow, t: o.t, o });
    this.lane = 1.75; this.hc = read(PH, o.d + 4); this.cs = Math.cos(this.hc); this.sn = Math.sin(this.hc);
    const h0 = read(PH, o.d); this.x0 = read(PX, o.d) + this.lane * Math.cos(h0); this.z0 = read(PZ, o.d) - this.lane * Math.sin(h0);
    this.ey = read(PE, o.d) + this.eye; this.hy = this.hy0 + this.f * .5 * (read(PE, o.d + 9) - read(PE, o.d - 3)) / 12;
    this.k = colors(o.d); this.dusk = ramp(o.d, 1290, 1390); this.roll = clamp(-curve(o.d + 6) * 3.1, -.075, .075);
    this.cuts = [AT.tunnel[0], AT.tunnel[1], BOX, AT.cross[0], AT.cross[1], AT.stop, AT.turn, ...TOWN];
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.translate(this.cx, this.hy); g.rotate(this.roll); g.translate(-this.cx, -this.hy);
    const n = this.sample(); this.inside = this.S[0] >= AT.tunnel[0] && o.d < AT.tunnel[1]; this.sky(); this.land(n); if (o.over) o.over(this);
  }

  sky() {
    const { g, k, w, h, hy, f, cx, hc } = this, M = 120;
    const air = g.createLinearGradient(0, hy - h * .42, 0, hy); air.addColorStop(0, k.sky); air.addColorStop(1, k.low); g.fillStyle = air; g.fillRect(-M, -M, w + M * 2, hy + M + 1);
    // 雲：跟著方向慢慢移動
    for (let i = 0; i < 9; i++) {
      const a = (i * .43 - 1.7) - hc * .9 + this.t * .0016 * (1 + hash(i)), x = cx + Math.tan(clamp(((a + 1.9) % 3.8 + 3.8) % 3.8 - 1.9, -1.25, 1.25)) * f, ch = h * (.055 + .06 * hash(i + 40)), y = hy - h * (.17 + .24 * hash(i + 9)), s = this.kit.cloud; if (!s) continue;
      const cw = ch * s.ratio; if (x + cw < -M || x > w + M) continue;
      g.globalAlpha = 1 - this.dusk; if (this.dusk < 1) g.drawImage(s.at(ch * this.dpr), x, y, cw, ch); g.globalAlpha = this.dusk; if (this.dusk > 0) g.drawImage(this.kit.cloudDusk.at(ch * this.dpr), x, y, cw, ch); g.globalAlpha = 1;
    }
    // 遠山：左邊高，往右降到海平面
    const ridge = (c, amp, len, seed, edge) => { g.beginPath(); g.moveTo(-M, hy + 2); for (let x = -M; x <= w + M; x += 14) { const a = hc + Math.atan((x - cx) / f), e = 1 - ramp(a, edge - .42, edge); g.lineTo(x, hy - h * amp * e * (.45 + .4 * noise(a * len + seed) + .25 * noise(a * len * 2.7 + seed * 3) + .08 * noise(a * len * 9 + seed))); } g.lineTo(w + M, hy + 2); g.closePath(); g.fillStyle = c; g.fill(); };
    ridge(k.far, .2, 3.1, 5, .5); ridge(k.far2, .145, 4.3, 17, .34); ridge(k.far3, .09, 6.1, 31, .2);
    // 海
    g.fillStyle = k.sea; g.fillRect(-M, hy, w + M * 2, h - hy + M); g.fillStyle = k.sea2; g.globalAlpha = .55;
    for (let i = 0; i < 26; i++) { const z = 34 * Math.pow(1.17, i), y = hy + f * 9.6 / z, a = hash(i) * .9 + .12 - hc, x = cx + Math.tan(clamp(a + .012 * Math.sin(this.t * .5 + i * 2.4), -1.2, 1.2)) * f, l = f * (3 + 9 * hash(i + 70)) / z * 1.6; g.fillRect(x, y, l * 3, Math.max(1, f * .5 / z)); }
    g.globalAlpha = 1;
  }

  land(n) {
    const { S, HL, WL, IN, k, g } = this, T = AT.tunnel, U = this.U ??= {}; const arr = (name, fn) => { const a = U[name] ??= new Float64Array(140); for (let i = 0; i < n; i++) a[i] = fn(i); return a; };
    const l2 = arr('l2', i => 1.5 * WL[i] + .02), l3 = arr('l3', i => l2[i] + 1.9 * HL[i]), l4 = arr('l4', i => 7.4 * HL[i] + .4), l5 = arr('l5', i => 13 * HL[i] + .5), l6 = arr('l6', i => 20 * HL[i] + .6), l7 = arr('l7', i => 15 * HL[i] + .4);
    const r2 = arr('r2', i => lerp(9, 60, IN[i])), r3 = arr('r3', i => lerp(13.5, 150, IN[i])), r4 = arr('r4', i => lerp(22, 330, IN[i])), r5 = arr('r5', i => r4[i] + 2.2 + .9 * Math.sin(this.t * .9 + S[i] * .12)), b2 = arr('b2', i => lerp(-.7, 0, IN[i])), b3 = arr('b3', i => lerp(-4, -.1, IN[i])), b4 = arr('b4', i => lerp(-7.2, -.2, IN[i]));
    const things = this.things(); this.deep = []; let ti = 0; const step = 8;
    const first = this.inside ? S.findIndex(s => s >= T[1]) : 0, portal = !this.inside && this.d < T[0] ? S.findIndex(s => s >= T[0]) : -1;
    const J = AT.turn; let join = this.d > J - 330 && this.d < J + 34; const fork = () => { if (!join) return; join = false; this.closedRoad(); this.badRoute(); const a = S.findIndex(s => s >= J - 2); let b = S.findIndex(s => s > J + 56); if (b < 0) b = n - 1; if (a >= 0 && b > a) { this.strip(a, b, 4.7, 0, 6.6, 0, k.shoulder); this.pave(a, b); this.route(a, b); } };
    // 從最遠的一段往近畫
    const i0 = Math.max(0, S.indexOf(BOX)), i1 = S.indexOf(AT.cross[1]);           // 路口連停等區一次鋪好，停在上面的車才不會被比較近的路面蓋掉
    for (let b = n - 1, a; b > 0; b = a) {
      a = Math.max(0, b - step); const over = i1 > 0 && b === i1, e = b; let lo = Math.max(0, a - 1); if (over) a = i0; else if (i1 > 0 && b > i1 && a <= i1) { a = i1; lo = i0; }
      let A = lo, B = e; if (over) A = B;
      if (portal > 0) { if (A >= portal) continue; if (B > portal) B = portal; while (ti < things.length && things[ti].s > T[0]) this.deep.push(things[ti++]); }          // 隧道後面先不畫，由山和洞口處理
      if (this.inside) { if (B <= first) continue; if (A < first) A = first; }
      if (B > A) {
        this.strip(A, B, -4.9, -.05, -420, -.6, k.mid); this.strip(A, B, 4.9, -.05, r2, b2, k.grass);
        this.strip(A, B, -70, l6, -420, l7, k.far3); this.strip(A, B, -34, l5, -70, l6, k.mid); this.strip(A, B, -17, l4, -34, l5, k.top); this.strip(A, B, -9, l3, -17, l4, k.mid); this.strip(A, B, -5.9, l2, -9, l3, k.low1);
        this.strip(A, B, r3, b3, r4, b4, k.sand); this.strip(A, B, r2, b2, r3, b3, k.low1); this.strip(A, B, r4, b4, r5, b4, k.foam);
        this.strip(A, B, -5.5, 0, -5.9, l2, k.wall); this.strip(A, B, 4.7, 0, 6.6, 0, k.shoulder); this.strip(A, B, -4.7, 0, -5.55, 0, k.shoulder);
        if (S[B] > 690 && S[A] < 1090) this.fields(Math.max(S[A], 690), Math.min(S[B], 1090));
        if (S[B] > TOWN[0] && S[A] < TOWN[1]) for (const m of [-1, 1]) this.quad(Math.max(S[A], TOWN[0]), Math.min(S[B], TOWN[1]), 4.8 * m, 9.3 * m, .02, '#C6CBC0');
        this.pave(A, B);
      }
      if (B > A) this.route(A, B);
      if (portal > 0 && e >= portal && a < portal) this.portal();
      let near = this.inside ? Math.max(S[a], T[1]) : S[a]; if (join && near < J + 70) { if (near > J + 6) near = J + 70; else fork(); }
      while (ti < things.length && things[ti].s >= near) things[ti++].draw();
    }
    if (this.inside) this.tunnel(0, first); fork();
    while (ti < things.length) things[ti++].draw();
  }

  /** 水田：一塊 26 公尺，田埂隔開，有的正在放水 */
  fields(a, b) {
    const { k, flow: f, g } = this, C = [k.low1, k.grass, k.mid, k.sea2], R = [[8.5, 25], [26, 49], [50, 88], [90, 170]]; g.globalAlpha = .62;
    for (let i = Math.ceil((a + f - 26) / 26); i * 26 - f < b; i++) { const s = Math.max(a, i * 26 - f), e = Math.min(b, i * 26 - f + 25); if (e <= s) continue; for (let r = 0; r < 4; r++) for (const m of [1, -1]) { if (m < 0 && (r === 0 || (a > 930 && a < 1090) || b < 770)) continue; const q = hash(i * 7 + r * 3 + m * 11), w = q > .74 ? 3 : q > .5 ? 2 : q > .22 ? 0 : 1; if (w !== 1) this.quad(s, e, R[r][0] * m, R[r][1] * m, .02, C[w]); } }
    g.globalAlpha = 1;
  }
  /** 路面和標線（取樣點 A 到 B） */
  pave(A, B) {
    const { S, k } = this, a = S[A], b = S[B]; this.strip(A, B, -4.85, 0, 4.85, 0, k.road);
    this.strip(A, B, -4.05, .01, -3.9, .01, k.line); this.strip(A, B, 3.9, .01, 4.05, .01, k.line);
    if (a < AT.cross[1] + 3.6 && b > AT.cross[1]) this.crossing();
    // 中間黃虛線：4 公尺畫、6 公尺空
    const f = this.flow; for (let i = Math.ceil((a + f - 4) / 10); i * 10 - f < b; i++) { const s = i * 10 - f; if (s + 4 < a || s < this.d - 3 || s - this.d > 420 || (s > AT.stop - 2 && s < AT.cross[1])) continue; this.quad(Math.max(s, this.d + .8), Math.max(s + 4, this.d + .9), -.09, .09, .01, k.yellow); }
  }

  /** 導航路線：貼在車道上的藍線。line＝{ from, to, bad }，bad＝往封閉道路的那段畫多長（公尺） */
  route(A, B) {
    const l = this.o.line; if (!l) return; const { S, d } = this, a = Math.max(S[A], l.from, d + 1.05), b = Math.min(S[B], l.to, d + 460); if (b <= a) return; const { g } = this;
    if (l.alpha != null) g.globalAlpha = l.alpha; for (let s = a; s < b;) { const e = Math.min(b, s + Math.max(2, (s - d) * .09)); this.quad(s, e + .03, 1.5, 2, .018, HUE.me); s = e; } g.globalAlpha = 1;
  }
  badRoute() {
    const l = this.o.line; if (!l || !l.bad) return; const at = this.branch(AT.turn - 4), { g } = this; g.globalAlpha = l.alpha ?? 1; for (let p = -4; p < l.bad;) { const e = Math.min(l.bad, p + Math.max(2, (p + AT.turn - this.d) * .07)); this.poly(at, [[p, 1.5, .02], [p, 2, .02], [e, 2, .02], [e, 1.5, .02]], HUE.me); p = e; } g.globalAlpha = 1;
  }

  // MARK: 隊友頭像、連線、疊在一起的膠囊
  /** 頭像要放哪：騎士頭上。top＝離地多高 */
  head(r) { const p = this.at(this.d + r.z, r.u, r.top ?? 2.42); return [p[0], p[1], p[2]]; }
  /** 一顆頭像；talk＝正在講話（綠圈，跟 App 一樣） */
  face1(x, y, size, who, talk = 0) {
    const { g } = this, r = size / 2; if (talk > .01) { g.fillStyle = '#43D98F'; g.globalAlpha *= Math.min(1, talk * 1.6); g.beginPath(); g.arc(x, y, r * (1 + .15 * talk), 0, 7); g.fill(); g.globalAlpha /= Math.min(1, talk * 1.6); }
    g.drawImage(this.kit['tag-' + who].at(size * this.dpr), x - r, y - r, size, size);
  }
  /** 頭像＋名字、距離的標籤。k＝出現多少 */
  tag(r, { size = 46, k = 1, name = '', note = '', talk = 0, dx = 0, dy = 0, side = 1 } = {}) {
    if (k <= .01 || r.z < 1.4) return; const { g } = this, [hx, hy] = this.head(r), x = hx + dx, y = hy - size * .62 + dy, s = size * (.6 + .4 * k), a = Math.min(1, k * 1.6); g.save(); g.globalAlpha = a;
    if (name || note) {
      g.font = `700 ${Math.round(size * .33)}px Sign, "PingFang TC", sans-serif`; const t = note ? `${name} ${note}` : name, w = g.measureText(t).width + size * .5, h = size * .62, full = (w + size * .3) * k, l = side > 0 ? x + size * .2 : x - size * .2 - full, tx = side > 0 ? x + size * .62 : x - size * .28 - w; g.fillStyle = 'rgba(21,32,27,.9)'; g.beginPath(); g.roundRect(l, y - h / 2, full, h, h / 2); g.fill();
      if (k > .5) { g.globalAlpha = a * (k - .5) * 2; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; const n = name ? name + (note ? ' ' : '') : ''; g.fillText(n, tx, y + 1); if (note) { g.fillStyle = '#FFD21F'; g.fillText(note, tx + g.measureText(n).width, y + 1); } g.globalAlpha = a; }
    }
    this.face1(x, y, s, r.who, talk); g.restore(); r.tx = x; r.ty = y; r.ts = s;
  }
  /** 頭像和騎士之間的細線 */
  lead(ax, ay, bx, by, k) { if (by - ay < 4) return; const { g } = this; g.globalAlpha = .8 * k; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.globalAlpha = 1; }
  /** 兩點之間的語音連線：黃線＋一直在跑的光點。on＝通不通（0–1），cut＝斷開的程度 */
  link(ax, ay, bx, by, { on = 1, cut = 0, w = 5, seed = 0, sag = .1 } = {}) {
    if (on <= .01) return; const { g } = this, mx = (ax + bx) / 2, my = (ay + by) / 2 - Math.hypot(bx - ax, by - ay) * sag, P = k => { const q = 1 - k; return [q * q * ax + 2 * q * k * mx + k * k * bx, q * q * ay + 2 * q * k * my + k * k * by]; };
    g.save(); g.globalAlpha = on; g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = cut > 0 ? '#D8232A' : '#FFD21F'; const half = .5 - cut * .5;
    for (const [s, e] of cut > 0 ? [[0, half], [1 - half, 1]] : [[0, 1]]) { if (e - s < .01) continue; g.beginPath(); for (let i = 0; i <= 14; i++) { const [x, y] = P(lerp(s, e, i / 14)); g.lineTo(x, y); } g.stroke(); }
    if (!cut) { g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const [x, y] = P((this.t * .55 + i / 3 + seed) % 1); g.beginPath(); g.arc(x, y, w * .72, 0, 7); g.fill(); } }
    g.restore();
  }
  /** 停在一起的隊友疊成一顆：最多三顆頭像，再加 +幾 */
  stack(x, y, size, list, more, k = 1, talk = '') {
    if (k <= .01) return; const { g } = this, step = size * .62 * k, n = list.length, plus = more ? size * .72 * k : 0, w = size * 1.14 + step * (n - 1) + plus, l = x - w / 2; g.save(); g.globalAlpha = Math.min(1, k * 2);
    g.fillStyle = 'rgba(21,32,27,.92)'; g.beginPath(); g.roundRect(l, y - size * .59, w, size * 1.18, size * .59); g.fill();
    for (let i = n - 1; i >= 0; i--) this.face1(l + size * .57 + step * i, y, size, list[i], list[i] === talk ? .55 + .35 * Math.sin(this.t * 7) : 0);
    if (more) { g.font = `700 ${Math.round(size * .4)}px Sign, "PingFang TC", sans-serif`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = clamp(k * 2 - 1); g.fillText('+' + more, l + w - plus * .62, y + 1); } g.restore();
  }

  // MARK: 隧道
  /** 取樣點 a 到 b 的隧道內部：牆、天花板、燈，由遠到近 */
  tunnel(a, b) {
    const { S, d, flow: f } = this, keep = this.k, W = TUBE; this.k = { ...keep, road: '#2A302F', shoulder: '#3B4442', line: '#DDE3DF', yellow: '#E9BE22' };
    for (let e = b; e > a; e -= 5) {
      const q = Math.max(a, e - 5), lo = Math.max(a, q - 1), z = S[q] - d, far = clamp(z / 170), c = (x, y) => `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], far))).join()})`;
      for (let i = 0; i < W.length - 1; i++) this.strip(lo, e, W[i][0], W[i][1], W[i + 1][0], W[i + 1][1], c(W[i][2], [22, 27, 27]));
      for (const m of [-1, 1]) this.strip(lo, e, 5.19 * m, 1.32, 5.19 * m, 1.02, c([240, 153, 30], [70, 50, 26]));
      this.strip(lo, e, -5.2, 0, 5.2, 0, c([59, 68, 66], [24, 29, 29])); this.pave(lo, e); this.route(lo, e);
    }
    // 燈：兩排，跟著路流過去
    for (let i = Math.ceil((Math.max(S[a], d) + f) / 9) + 18; i * 9 - f > S[a] - 7; i--) {
      const s = i * 9 - f; if (s < AT.tunnel[0] || s + 2.6 > AT.tunnel[1] || s - d > 168) continue; const z = clamp((s - d) / 168), on = `rgb(${Math.round(lerp(255, 150, z))},${Math.round(lerp(232, 130, z))},${Math.round(lerp(176, 92, z))})`;
      if (s > d + .6) for (const m of [-1, 1]) this.face(s, 2.2 * m, 6.06, s + 2.6, 2.2 * m, 6.06, s + 2.6, 3.1 * m, 5.74, s, 3.1 * m, 5.74, on);
      if (s - d < 90) for (const [p, q, w, l] of [[-2, 4.6, 3.7, .03], [-.6, 3.2, 2.7, .035]]) { const near = Math.max(s + p, d + .8); if (s + q > near) this.quad(near, s + q, -w, w, .02, `rgba(255,226,168,${l * (1 - z)})`); }
    }
    this.k = keep;
  }
  /** 從外面看的隧道口：山、混凝土洞門、洞裡 */
  portal() {
    const { g, k, S } = this, T = AT.tunnel, P = this.P, shape = (pts, c) => { g.beginPath(); for (const [u, v] of pts) { this.at(T[0], u, v); g.lineTo(P[0], P[1]); } g.closePath(); g.fillStyle = c; g.fill(); };
    shape([[-260, 0], [-260, 30], [-170, 38], [-120, 50], [-84, 47], [-52, 58], [-26, 55], [2, 46], [22, 37], [40, 30], [54, 18], [68, 12], [80, 2], [92, -8], [60, -7], [30, 0]], k.mid);
    shape([[-260, 0], [-260, 30], [-170, 38], [-120, 50], [-104, 40], [-86, 24], [-60, 16], [-40, 6], [-30, 0]], k.top); shape([[-52, 58], [-26, 55], [2, 46], [22, 37], [14, 24], [-6, 26], [-24, 34], [-40, 44]], k.top); shape([[54, 18], [68, 12], [80, 2], [92, -8], [60, -7], [44, 6]], k.rock);
    shape([[-14, 0], [-13.4, 10.2], [-9, 11.2], [9, 11.2], [13.4, 10.2], [14, 0]], k.wall); shape([[9, 11.2], [13.4, 10.2], [14, 0], [9, 0]], 'rgba(11,21,18,.12)'); shape([[-14, 9.4], [-13.4, 10.2], [-9, 11.2], [9, 11.2], [13.4, 10.2], [14, 9.4], [9, 10.3], [-9, 10.3]], 'rgba(255,255,255,.35)');
    const arch = r => TUBE.map(([u, v]) => [u * r, v * (r > 1 ? 1 + (r - 1) * .8 : 1)]); shape(arch(1.16), k.rail2); shape(arch(1), '#161B1B');
    const m = this.at(T[0], 0, 9)[2]; g.fillStyle = '#2C3633'; g.font = `700 ${1.15 * m}px Sign, "PingFang TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (m > 3) g.fillText('沒訊號隧道', P[0], P[1]);
    g.save(); g.beginPath(); for (const [u, v] of TUBE) { this.at(T[0], u, v); g.lineTo(P[0], P[1]); } g.closePath(); g.clip();
    const a = S.findIndex(s => s >= T[0]); let b = S.findIndex(s => s >= T[0] + 190); if (b < 0) b = S.length - 1; if (b > a) this.tunnel(a, b); for (const t of this.deep) if (t.ride) t.draw(); g.restore();
  }

  // MARK: 路口
  crossing() {
    const { k } = this, [a, b] = AT.cross, w = k.line, box = [612.6, AT.stop], lane = [.35, 3.7];
    this.quad(a, b, -95, 95, .005, k.road); for (const [s, e] of [[a - 3.6, a - .8], [b + .8, b + 3.6]]) for (let u = -4.5; u < 4.4; u += .95) this.quad(s, e, u, u + .5, .012, w);
    this.quad(box[1] - .3, box[1], lane[0], lane[1], .013, w); this.quad(box[0], box[0] + .3, lane[0], lane[1], .013, w); this.quad(box[0], box[1], lane[0], lane[0] + .13, .013, w); this.quad(box[0], box[1], lane[1] - .13, lane[1], .013, w);
    this.paint(SCOOTER, box[0] + .75, (lane[0] + lane[1]) / 2, 3.7, 2.5, w); this.quad(a - 5, a - 4.7, -3.9, -.2, .013, w);
  }
  /** 把平面圖形漆在路上（跟著透視變形） */
  paint(shapes, s, u, long, wide, c) { const { g, P } = this; g.beginPath(); for (const p of shapes) { p.forEach(([x, y], i) => { this.at(s + y * long, u + x * wide, .014); i ? g.lineTo(P[0], P[1]) : g.moveTo(P[0], P[1]); }); g.closePath(); } g.fillStyle = c; g.fill('evenodd'); }
  light(on, left) {
    const { g, k } = this, s = AT.cross[1] + 4, p = this.at(s, 6.8, 0), m = p[2], X = u => p[0] + 0 * u, base = [p[0], p[1]], y = v => base[1] - v * m, x = u => base[0] + (u - 6.8) * m; void X;
    g.fillStyle = k.pole; g.fillRect(x(6.7), y(6.7), .22 * m, 6.7 * m); g.fillRect(x(.9), y(6.5), 5.9 * m, .15 * m);
    g.fillStyle = '#1B2220'; g.beginPath(); g.roundRect(x(.7), y(6.9), 2.75 * m, .98 * m, .22 * m); g.fill(); [['#E5322D', 'red'], ['#F5B722', 'yellow'], ['#2FBF71', 'green']].forEach(([c, n], i) => { g.fillStyle = on === n ? c : '#313A37'; g.beginPath(); g.arc(x(1.2 + i * .87), y(6.41), .33 * m, 0, 7); g.fill(); });
    g.fillStyle = '#1B2220'; g.beginPath(); g.roundRect(x(3.6), y(6.9), 1.15 * m, .98 * m, .16 * m); g.fill(); if (left > 0 && m > 5) { g.fillStyle = on === 'green' ? '#2FBF71' : '#E5322D'; g.font = `700 ${.74 * m}px Sign, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(Math.ceil(left)).padStart(2, '0'), x(4.18), y(6.39)); }
  }
  /** 透天厝：靠路的一面、朝我們的一面、窗、鐵捲門、鐵皮加蓋、水塔 */
  house([a, b, side, floors, c, shop, roof]) {
    const u = side * 9.2, back = side * 21, h = 3.6 + floors * 3.1, F = (s0, s1, v0, v1, col, o = 0) => this.face(s0, u - side * o, v0, s1, u - side * o, v0, s1, u - side * o, v1, s0, u - side * o, v1, col), n = Math.max(1, Math.round((b - a) / 5.4)), wd = (b - a) / n, sh = shade(c, this.dusk), near = Math.max(a, this.d + 1);
    if (b < this.d + 2) return; if (roof) { this.face(a + 1, u + side * 1.2, h, b, u + side * 1.2, h, b, u + side * 1.2, h + 2.6, a + 1, u + side * 1.2, h + 2.6, shade(roof, this.dusk)); this.face(a + 1, u + side * 1.2, h, a + 1, back, h, a + 1, back, h + 2.6, a + 1, u + side * 1.2, h + 2.6, shade(roof, this.dusk, .16)); }
    else { const p = this.at(a + 3, u + side * 4, h), m = p[2]; this.g.fillStyle = '#C9D0D2'; this.g.fillRect(p[0] - .9 * m, p[1] - 2.5 * m, 1.8 * m, 2.1 * m); this.g.fillStyle = 'rgba(11,21,18,.16)'; this.g.fillRect(p[0] + .15 * m, p[1] - 2.5 * m, .75 * m, 2.1 * m); }
    F(near, b, 0, h, sh); this.face(near, u, 0, near, back, 0, near, back, h, near, u, h, shade(c, this.dusk, .13));
    for (let i = 0; i < n; i++) { const s = a + i * wd, e = s + wd; if (e < this.d + 2) continue; const q = Math.max(s, this.d + 1); F(Math.max(q, s + .5), e - .5, 0, 2.7, i % 2 ? '#6E7A78' : '#4B5654'); F(Math.max(q, s + .2), e - .2, 2.9, 3.7, shade(shop[i % shop.length], this.dusk), .5); for (let f = 0; f < floors; f++) { F(Math.max(q, s + .8), e - .8, 4.5 + f * 3.1, 6.2 + f * 3.1, this.dusk > .4 ? '#F3CF83' : '#7FA3AE'); F(Math.max(q, s + .8), e - .8, 4.3 + f * 3.1, 4.5 + f * 3.1, '#F4F1E6', .3); } }
  }

  // MARK: 岔出去的路（封閉的省道、快速道路匝道）
  /** 從 s 往某個方向直直出去的座標系：p＝往前、q＝往右、v＝高 */
  branch(s, turn = 0) {
    const h = read(PH, s) + turn * RAD, x = read(PX, s), z = read(PZ, s), e = read(PE, s), P = this.P, sh = Math.sin(h), ch = Math.cos(h);
    return (p, q, v = 0) => { const dx = x + p * sh + q * ch - this.x0, dz = z + p * ch - q * sh - this.z0, a = dx * this.cs - dz * this.sn, b = Math.max(.35, dx * this.sn + dz * this.cs), m = this.f / b; P[0] = this.cx + a * m; P[1] = this.hy + (this.ey - e - v) * m; P[2] = m; return P; };
  }
  poly(at, pts, c) { const { g, P } = this; g.beginPath(); for (const p of pts) { at(p[0], p[1], p[2]); g.lineTo(P[0], P[1]); } g.closePath(); g.fillStyle = c; g.fill(); }
  closedRoad() {
    const { g, k } = this, at = this.branch(AT.turn - 4), L = [2, 8, 14, 20, 28, 40, 60, 90, 130, 190, 260], z = p => { const m = at(p, 0)[2]; return this.f / m; }, side = (q, w, c) => { for (let i = 0; i < L.length - 1; i++) if (z(L[i]) > 1.4) this.poly(at, [[L[i], q, 0], [L[i + 1] + .1, q, 0], [L[i + 1] + .1, q + w, 0], [L[i], q + w, 0]], c); };
    side(-5.6, 11.2, k.shoulder); side(-4.7, 9.4, k.road); side(-4, .15, k.line); side(3.85, .15, k.line);
    // 落石
    this.poly(at, [[64, -26, 0], [66, -20, 9], [68, -14, 13], [66, -8, 8], [64, -4, 5], [62, 1, 3.2], [60, 5, 1.2], [58, 7, 0]], k.rock); this.poly(at, [[62, -18, 0], [62, -13, 6], [62, -8, 4], [60, -3, 0]], 'rgba(11,21,18,.16)');
    for (const [p, q, r] of [[52, -3, 1.7], [49, 1.6, 1.2], [54, 4.2, 1], [46, -1, .8], [50, -6.4, 1.3]]) { const c = at(p, q, 0), m = c[2], x = c[0], y = c[1]; g.fillStyle = k.rock; g.beginPath(); [[-1, 0], [-.8, .7], [-.2, 1.1], [.5, .95], [1, .4], [1, 0]].forEach(([a, b]) => g.lineTo(x + a * r * m, y - b * r * m)); g.closePath(); g.fill(); g.fillStyle = 'rgba(11,21,18,.2)'; g.beginPath(); [[.1, 0], [.2, 1], [.5, .95], [1, .4], [1, 0]].forEach(([a, b]) => g.lineTo(x + a * r * m, y - b * r * m)); g.closePath(); g.fill(); }
  }
  barrier() {
    const { g } = this, at = this.branch(AT.turn - 4); if (this.f / at(31, 0)[2] < 3) return;
    for (const [q, t] of [[-3.6, '道路封閉'], [0, '台 3 線'], [3.6, '道路封閉']]) {
      const [x, y, m] = at(31, q), w = 3.2 * m, h = 2.5 * m, l = x - w / 2, t0 = y - h; g.fillStyle = '#4A524F'; g.fillRect(l + .1 * w, y - .4 * m, .05 * w, .4 * m); g.fillRect(l + .85 * w, y - .4 * m, .05 * w, .4 * m); g.fillRect(l, y - .12 * m, w, .12 * m);
      g.fillStyle = '#F59331'; g.beginPath(); g.roundRect(l, t0, w, 1.4 * m, .1 * m); g.fill(); g.strokeStyle = '#15201B'; g.lineWidth = .07 * m; g.beginPath(); g.roundRect(l + .1 * m, t0 + .1 * m, w - .2 * m, 1.2 * m, .06 * m); g.stroke();
      if (m > 4) { g.fillStyle = '#15201B'; g.font = `700 ${.66 * m}px Sign, "PingFang TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, t0 + .72 * m); }
      g.save(); g.beginPath(); g.rect(l, t0 + 1.52 * m, w, .5 * m); g.clip(); g.fillStyle = '#fff'; g.fillRect(l, t0 + 1.5 * m, w, .56 * m); g.fillStyle = '#F59331'; for (let i = -1; i < 7; i++) { g.beginPath(); g.moveTo(l + i * .62 * m, t0 + 2.04 * m); g.lineTo(l + (i + .5) * .62 * m, t0 + 2.04 * m); g.lineTo(l + (i + 1.3) * .62 * m, t0 + 1.5 * m); g.lineTo(l + (i + .8) * .62 * m, t0 + 1.5 * m); g.closePath(); g.fill(); } g.restore();
    }
    for (const q of [-5.7, -1.8, 1.8, 5.7]) { const [x, y, m] = at(28.4, q); g.fillStyle = '#2B302E'; g.fillRect(x - .3 * m, y - .08 * m, .6 * m, .08 * m); g.fillStyle = '#F0642B'; g.beginPath(); g.moveTo(x - .23 * m, y - .08 * m); g.lineTo(x - .05 * m, y - .95 * m); g.lineTo(x + .05 * m, y - .95 * m); g.lineTo(x + .23 * m, y - .08 * m); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - .16 * m, y - .38 * m); g.lineTo(x - .11 * m, y - .64 * m); g.lineTo(x + .11 * m, y - .64 * m); g.lineTo(x + .16 * m, y - .38 * m); g.fill(); }
  }
  /** 替代路線：螢光黃綠底、黑字 */
  detour() {
    const { g } = this, [x, y, m] = this.at(AT.turn + 6, 6.9, 0); if (m < 3) return; const w = 3.1 * m, h = 1.75 * m, l = x - w / 2, t = y - 3.5 * m; g.fillStyle = this.k.rail2; g.fillRect(x - 1.1 * m, t, .13 * m, 3.5 * m); g.fillRect(x + .97 * m, t, .13 * m, 3.5 * m);
    g.fillStyle = '#C8F02B'; g.beginPath(); g.roundRect(l, t, w, h, .16 * m); g.fill(); g.strokeStyle = '#15201B'; g.lineWidth = .07 * m; g.beginPath(); g.roundRect(l + .1 * m, t + .1 * m, w - .2 * m, h - .2 * m, .1 * m); g.stroke(); g.fillStyle = '#15201B'; g.font = `700 ${.6 * m}px Sign, "PingFang TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('替代路線', x, t + .56 * m);
    g.beginPath(); [[-1.15, 1.12], [.45, 1.12], [.45, .92], [1.2, 1.24], [.45, 1.56], [.45, 1.36], [-1.15, 1.36]].forEach(([a, b]) => g.lineTo(x + a * m, t + b * m)); g.closePath(); g.fill();
  }
  /** 往上的快速道路匝道 */
  expressway() {
    const { k } = this, at = this.branch(AT.fork - 6, -5), up = p => 9.5 * ramp(p, 12, 118), side = p => -5.4 - 6 * ramp(p, 0, 60), L = [230, 170, 130, 104, 86, 70, 56, 44, 33, 24, 16, 9, 3, 0];
    for (let i = 0; i < L.length - 1; i++) {
      const a = L[i + 1], b = L[i], qa = side(a), qb = side(b), va = up(a), vb = up(b); if (vb > 1.2) { this.poly(at, [[a, qa + 4.7, 0], [b, qb + 4.7, 0], [b, qb + 4.7, vb], [a, qa + 4.7, va]], i % 2 ? '#8D968F' : k.rail2); }
      this.poly(at, [[a, qa - 4.7, va], [b, qb - 4.7, vb], [b, qb + 4.7, vb], [a, qa + 4.7, va]], k.road); this.poly(at, [[a, qa - .08, va], [b, qb - .08, vb], [b, qb + .08, vb], [a, qa + .08, va]], k.line);
      if (vb > .4) for (const m of [-1, 1]) { this.poly(at, [[a, qa + 4.7 * m, va], [b, qb + 4.7 * m, vb], [b, qb + 4.7 * m, vb + .95], [a, qa + 4.7 * m, va + .95]], m < 0 ? k.rail : k.wall); }
    }
  }
  /** 三仙台的八拱橋，在右邊海上 */
  bridge() {
    const { g, k } = this, at = this.branch(AT.trip + 30, 5), [x, y, m] = at(250, 40, -8), X = u => x + u * m, Y = v => y - v * m; if (x < -900) return;
    g.fillStyle = k.far3; g.beginPath(); [[86, 0], [90, 9], [98, 12], [106, 22], [116, 25], [124, 18], [132, 21], [144, 30], [156, 27], [168, 14], [182, 9], [196, 0]].forEach(([u, v]) => g.lineTo(X(u), Y(v))); g.closePath(); g.fill();
    g.strokeStyle = k.wall; g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = -70 + i * 20; g.lineWidth = 2.1 * m; g.beginPath(); g.moveTo(X(a), Y(3)); g.quadraticCurveTo(X(a + 10), Y(15.5), X(a + 20), Y(3)); g.stroke(); g.fillStyle = k.wall; g.fillRect(X(a) - 1.3 * m, Y(3.4), 2.6 * m, 3.8 * m); } g.fillRect(X(90) - 1.3 * m, Y(3.4), 2.6 * m, 3.8 * m);
  }

  /** 路邊的東西，由遠到近 */
  things() {
    const L = [], { d, flow: f, k, g } = this, add = (s, draw) => { if (s > d + 1.3 && s < d + 640) L.push({ s, draw }); }, clear = s => !inTunnel(s) && s < 9000;
    const town = s => s > 566 && s < 668, flat = s => (s > 756 && s < 930) || (s > 985 && s < 1130);
    // 電線桿和電線
    for (let i = Math.ceil((d + f) / 46); i * 46 - f < d + 420; i++) { const s = i * 46 - f; if (clear(s) && clear(s + 46) && !(s > AT.tunnel[0] - 52 && s < AT.tunnel[1]) && !flat(s) && !flat(s + 46) && !(s > 575 && s < 640)) add(s, () => this.pole(s, s + 46)); }
    // 護欄：4 公尺一根柱子，一段一段畫
    for (let i = Math.ceil((d + f) / 4) - 1; i * 4 - f < d + 230; i++) { const s = i * 4 - f; if (s < AT.tunnel[0] - 4 || (s > AT.tunnel[1] + 2 && s < 560) || s > 1112) add(Math.max(s, d + 1.4), () => this.rail(Math.max(s, d + 1.1), s + 4, i)); }
    // 樹：位置跟著路流動，種類固定
    for (let i = Math.ceil((d + f) / 13); i * 13 - f < d + 460; i++) {
      const s = i * 13 - f, r = hash(i), q = hash(i + 500); if (!clear(s) || (s > AT.tunnel[0] - 16 && s < AT.tunnel[1] + 8) || town(s) || flat(s)) continue;
      if (r < .5) add(s, () => this.plant('tree', s, -10.5 - q * 9, (3 + 5 * q) * hill(s) * .8 + 1, 3.6 + 2.6 * hash(i + 90))); else if (r > .72) add(s, () => this.plant('palm', s, -8.4 - q * 4, 1.5 + 2 * q * hill(s), 7.5 + 3 * q));
      if (hash(i + 900) > .7 && inland(s) < .3) add(s + 5, () => this.plant('palm', s + 5, 9.4 + 2 * q, -1.2, 7 + 2.5 * q));
    }
    for (const h of HOUSES) if (h[1] > d) add(Math.max(h[0], d + 1.4), () => this.house(h));
    add(AT.cross[1] + 4, () => this.light(this.o.light || 'green', this.o.left || 0));
    add(AT.turn + 27, () => this.barrier()); add(AT.turn + 6, () => this.detour()); if (d > AT.turn - 200 && d < AT.fork + 60) add(AT.fork + 2, () => this.expressway()); if (d > AT.bike + 20 && d < AT.map) L.push({ s: d + 639, draw: () => this.bridge() });
    for (const o of this.o.posts || []) add(o.s + .05, () => this.posts(o));
    for (const r of this.o.riders || []) if (r.z > 1.3) L.push({ s: d + r.z, ride: true, draw: () => this.ride(r) });
    return L.sort((a, b) => b.s - a.s);
  }
  /** 牌子怎麼掛：arm＝路邊一根桿子伸出來，roof＝從隧道頂吊下來，legs＝兩支腳 */
  posts({ s, u0, u1, v0, v1, kind }) {
    const { g, k } = this, at = (u, v) => { const p = this.at(s, u, v); return [p[0], p[1], p[2]]; }, rod = (u, v, w, h, c = k.rail2) => { const [x, y, m] = at(u, v); g.fillStyle = c; g.fillRect(x - w / 2 * m, y - h * m, w * m, h * m); };
    if (kind === 'roof') { for (const u of [lerp(u0, u1, .16), lerp(u0, u1, .84)]) rod(u, v1 - .1, .09, Math.max(.2, 6.2 - v1), '#8D968F'); return; }
    if (kind === 'legs') { for (const u of [lerp(u0, u1, .14), lerp(u0, u1, .86)]) rod(u, 0, .16, v0 + .1); return; }
    const x = Math.min(-5.6, u0 - .5); rod(x, 0, .26, v1 + .25); for (const v of [lerp(v0, v1, .3), lerp(v0, v1, .72)]) { const a = at(x, v), b = at(u1 - .4, v); g.fillStyle = k.rail2; g.fillRect(a[0], a[1] - .07 * a[2], b[0] - a[0], .14 * a[2]); }
  }
  plant(name, s, u, v, tall) {
    const [x, y, m] = this.at(s, u, v), h = tall * m, K = this.kit[name], D = this.kit[name + 'Dusk'], w = h * K.ratio, g = this.g; if (x + w < -140 || x - w > this.w + 140 || h < 3) return;
    g.drawImage(K.at(h * this.dpr), x - w / 2, y - h, w, h); if (this.dusk > 0) { g.globalAlpha = this.dusk; g.drawImage(D.at(h * this.dpr), x - w / 2, y - h, w, h); g.globalAlpha = 1; }
  }
  pole(s, next) {
    const { g, k } = this, a = this.at(s, -7.4, 0), x = a[0], y = a[1], m = a[2], t = this.at(s, -7.4, 8.6), tx = t[0], ty = t[1], w = Math.max(.8, .15 * m); if (x < -400) return;
    g.fillStyle = k.pole; g.beginPath(); g.moveTo(x - w, y); g.lineTo(tx - w * .6, ty); g.lineTo(tx + w * .6, ty); g.lineTo(x + w, y); g.closePath(); g.fill(); g.fillRect(tx - 1.1 * m, ty + .55 * m, 2.2 * m, Math.max(.8, .14 * m)); g.fillRect(tx - .8 * m, ty + 1.35 * m, 1.6 * m, Math.max(.8, .12 * m));
    g.strokeStyle = k.wire; g.lineWidth = Math.max(.5, .028 * m); g.globalAlpha = .75;
    for (const [u, v] of [[-1, 8.1], [1, 8.1], [-.7, 7.3]]) { const p = this.at(s, -7.4 + u, v), px = p[0], py = p[1], q = this.at(next, -7.4 + u, v), qx = q[0], qy = q[1], c = this.at((s + next) / 2, -7.4 + u, v - 1.5); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(c[0], c[1], qx, qy); g.stroke(); }
    g.globalAlpha = 1;
  }
  rail(a, b, i) {
    const { k, g } = this; this.face(a, 5.5, .8, b, 5.5, .8, b, 5.5, .42, a, 5.5, .42, k.rail); this.face(a, 5.5, .64, b, 5.5, .64, b, 5.5, .58, a, 5.5, .58, k.rail2);
    const [x, y, m] = this.at(a, 5.5, 0); g.fillStyle = k.rail2; g.fillRect(x - .07 * m, y - .84 * m, .14 * m, .84 * m); if (i % 3 === 0) { g.fillStyle = i % 2 ? '#F39A1E' : '#fff'; g.fillRect(x - .05 * m, y - .98 * m, .1 * m, .13 * m); }
  }
  ride(r) {
    const { g } = this, s = this.d + r.z, [x, y, m] = this.at(s, r.u, 0), h = 440 / 259 * m, K = this.kit[r.who], w = h * K.ratio; r.x = x; r.y = y; r.m = m; if (h < 4) return;
    g.fillStyle = `rgba(8,18,16,${this.k.shade})`; g.beginPath(); g.ellipse(x + .1 * m, y, .5 * m, .1 * m, 0, 0, 7); g.fill();
    const lean = clamp(curve(s) * 11 * (r.lean ?? 1) + (r.tilt || 0), -.4, .4), bob = Math.sin(this.t * 9 + r.z) * .006 * m * (r.bob ?? 1);
    g.save(); g.translate(x, y); g.rotate(lean); g.drawImage(K.at(h * this.dpr), -w / 2, -h * 430 / 440 + bob, w, h); g.restore();
  }
}
