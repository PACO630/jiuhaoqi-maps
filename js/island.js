// 最後的台灣：真的路網（OpenStreetMap），和一趟從高雄騎到蘇澳的路線
import { avatar, sprite, HUE } from './art.js';
import { clamp, lerp, ease } from './road.js';

const GREEN = '#17694A', INK = '#15201B', FONT = '"PingFang TC", "Noto Sans TC", sans-serif';
/** 每種路：顏色、粗細（畫面高 900 時） */
const STYLE = [null, ['#17694A', .55, .5], ['#17694A', .85, .72], ['#17694A', 1.7, 1], ['#17694A', 2.5, 1], ['#17694A', 3.4, 1]];
/** 停靠站：名字、字放哪一邊 */
const STOPS = [['高雄', -1], ['', 0], ['台東', 1], ['', 0], ['', 0], ['', 0], ['花蓮', 1], ['蘇澳', 1]];
const TEAM = ['me', 'zhe', 'mina', 'bear', 'yu'];

export class Island {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.net = document.createElement('canvas'); this.drawn = 0; }

  async load(url) {
    const v = new DataView(await (await fetch(url)).arrayBuffer()), L = []; let o = 0;
    for (let c = 0; c < 6; c++) {
      const n = v.getUint32(o, true); o += 4;
      for (let i = 0; i < n; i++) {
        const k = v.getUint16(o, true); let x = v.getInt16(o + 2, true), y = v.getInt16(o + 4, true); o += 6; const p = new Int16Array(k * 2); p[0] = x; p[1] = y;
        for (let j = 1; j < k; j++) { x += v.getInt8(o++); y += v.getInt8(o++); p[j * 2] = x; p[j * 2 + 1] = y; }
        if (c) L.push({ c, p, key: Math.hypot(x - 3250, (y - 900) * .9) + (c < 3 ? 500 : 0) });       // 從台北往外長
      }
    }
    const n = v.getUint16(o, true); o += 2; this.R = []; for (let i = 0; i < n; i++, o += 4) this.R.push([v.getInt16(o, true), v.getInt16(o + 2, true)]);
    const m = v.getUint8(o); o += 1; this.M = []; for (let i = 0; i < m; i++, o += 2) this.M.push(v.getUint16(o, true));
    this.D = [0]; for (let i = 1; i < n; i++) this.D.push(this.D[i - 1] + Math.hypot(this.R[i][0] - this.R[i - 1][0], this.R[i][1] - this.R[i - 1][1]));
    L.sort((a, b) => a.key - b.key); this.L = L; this.far = L[L.length - 1].key;
    this.kit = {}; await Promise.all(TEAM.map(async k => { this.kit[k] = await sprite(avatar(HUE[k]), [132, 66, 33]); })); this.drawn = 0; if (this.w) this.fresh();
  }

  /** x、y＝島的左上角，h＝島多高 */
  resize(w, h, dpr, x, y, tall) { Object.assign(this, { w, h, dpr, x, y, k: tall / 8000, tall }); for (const c of [this.canvas, this.net]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } this.fresh(); }
  fresh() { const g = this.net.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.net.width, this.net.height); this.drawn = 0; }

  /** 路網長到哪（0–1）：只補畫新的，往回捲才重畫 */
  grow(k) {
    if (!this.L) return; const g = this.net.getContext('2d'), end = k * (this.far + 1); let n = this.drawn; if (n && this.L[n - 1].key > end) { this.fresh(); n = 0; }
    if (n >= this.L.length || this.L[n].key > end) { this.drawn = n; return; }
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.lineCap = g.lineJoin = 'round'; const z = this.k, sw = this.tall / 800, B = STYLE.map(() => null);
    for (; n < this.L.length && this.L[n].key <= end; n++) { const { c, p } = this.L[n], b = B[c] ??= new Path2D(); b.moveTo(this.x + p[0] * z, this.y + p[1] * z); for (let j = 2; j < p.length; j += 2) b.lineTo(this.x + p[j] * z, this.y + p[j + 1] * z); }
    B.forEach((b, c) => { if (!b) return; const [col, w, a] = STYLE[c]; g.strokeStyle = col; g.lineWidth = w * sw; g.globalAlpha = a; g.stroke(b); }); g.globalAlpha = 1; this.drawn = n;
  }
  /** 路線上走了 k（0–1）的位置 */
  spot(k) { const D = this.D, t = clamp(k) * D[D.length - 1]; let a = 0, b = D.length - 1; while (b - a > 1) { const m = a + b >> 1; D[m] > t ? b = m : a = m; } const q = (t - D[a]) / (D[b] - D[a] || 1); return [this.x + lerp(this.R[a][0], this.R[b][0], q) * this.k, this.y + lerp(this.R[a][1], this.R[b][1], q) * this.k, a]; }

  /** grow＝路網、dim＝路網變淡、ride＝騎到哪、show＝路線看不看得到 */
  frame({ grow, dim, ride, show, t }) {
    const { g } = this; this.grow(grow); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height); g.globalAlpha = 1 - dim * .74; g.drawImage(this.net, 0, 0); g.globalAlpha = 1; if (!this.R || show <= 0) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.globalAlpha = show; const q = this.tall / 800, size = clamp(this.tall * .052, 24, 44), [hx, hy, at] = this.spot(ride); g.lineCap = g.lineJoin = 'round';
    g.beginPath(); for (let i = 0; i <= at; i++) g.lineTo(this.x + this.R[i][0] * this.k, this.y + this.R[i][1] * this.k); g.lineTo(hx, hy); g.strokeStyle = '#fff'; g.lineWidth = 12 * q; g.stroke(); g.strokeStyle = HUE.me; g.lineWidth = 7 * q; g.stroke();
    // 停靠站
    const total = this.D[this.D.length - 1]; g.textBaseline = 'middle';
    this.M.forEach((m, i) => { const [x, y] = [this.x + this.R[m][0] * this.k, this.y + this.R[m][1] * this.k], on = ease((ride - this.D[m] / total + .03) / .03), [name, side] = STOPS[i], r = (name ? 6.5 : 4.2) * Math.max(.8, q) * on; if (on <= 0) return;
      g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 2.4 * on, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      if (name) { g.globalAlpha = show * on; g.font = `700 ${Math.round(clamp(20 * q, 14, 20))}px Sign, ${FONT}`; g.textAlign = side < 0 ? 'right' : 'left'; g.lineWidth = 5; g.strokeStyle = '#fff'; const far = side * (i === this.M.length - 1 ? size / 2 + 9 : 16); g.strokeText(name, x + far, y); g.fillStyle = INK; g.fillText(name, x + far, y); g.globalAlpha = show; } });
    // 一隊人跟著騎
    for (let i = TEAM.length - 1; i >= 0; i--) { const k = ride - i * .021; const [x, y] = this.spot(Math.max(0, k)), b = Math.sin(t * 5 + i) * .8; g.drawImage(this.kit[TEAM[i]].at(size * this.dpr), x - size / 2, y - size / 2 + b, size, size); }
    g.globalAlpha = 1;
  }
}
