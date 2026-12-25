// 整頁是一趟路：往下滑＝往前騎，每個功能是路邊迎面而來的一面牌
import { Road, AT, clamp, lerp, ease, ramp } from './road.js';
import { Island } from './island.js';
import { avatar, HUE } from './art.js';
import { tint } from './site.js';

async function start() {
  const $ = s => document.querySelector(s), stage = $('.stage'), track = $('#track'), top = $('.top'), layer = $('.signs'), bar = $('.bar'), sheet = $('.sheet'), phone = $('.phone'), nav = $('.line');
  const exitSign = $('.board'); let hint;
  stage.addEventListener('scroll', () => { stage.scrollTop = 0; });      // 舊瀏覽器帶 #錨點 打開會去捲舞台，拉回來

  // MARK: 路程表
  /** [滑了幾個螢幕, 騎到第幾公尺]：站牌前放慢，站和站之間騎快 */
  const stop = (a, b, s) => [[a, s - 27], [lerp(a, b, .26), s - 16], [lerp(a, b, .6), s - 12.2], [lerp(a, b, .86), s - 10.9], [b, s - 10.3]];
  const RIDE = [[0, 24], [.4, 25.6], [1.45, 158], [2, 222], ...stop(2.35, 4, 262), [4.75, 450], [5.2, 556], ...stop(5.35, 6.5, 602), [7.05, 603.4], [8.2, 604], [8.8, 706], ...stop(9.1, 10.7, 790), [11.45, 890], ...stop(11.95, 13.3, 1000), [14.05, 1112], ...stop(14.35, 15.9, 1176), [16.5, 1262], ...stop(16.65, 17.9, 1300), [18.4, 1380], ...stop(18.5, 19.3, 1420), [19.8, 1410.4]];
  const OPEN = 19.05, END = 23.6;                                       // 大牌打開成地圖、最後一格
  track.style.setProperty('--n', END + 1);
  const road = pchip(RIDE);
  /** 每面牌：立在第幾公尺；z＝讀牌時離我們多遠；post＝怎麼掛 */
  const SIGNS = [
    { id: 'start', s: 37, post: 'arm', stop: 0 }, { id: 'mesh', s: 262, post: 'roof', stop: 3.5 }, { id: 'friends', s: 602, post: 'arm', stop: 6.2 }, { id: 'closed', s: 790, post: 'arm', stop: 10.2 },
    { id: 'bike', s: 1000, post: 'arm', stop: 12.9 }, { id: 'trip', s: 1176, post: 'arm', stop: 15.5 }, { id: 'more', s: 1300, post: 'arm', stop: 17.4 }, { id: 'map', s: 1420, post: 'arm', stop: 20.3 }, { id: 'recap', stop: 22.9 },
  ].map(o => ({ ...o, z: 10.4, el: document.getElementById(o.id) }));
  const S = Object.fromEntries(SIGNS.map(o => [o.id, o]));
  /** 手機畫面：從第幾個螢幕開始播什麼 */
  const SHOW = [[0, 'coast'], [1.5, 'call'], [4.5, 'coast'], [9.05, 'closed', 'webp'], [11.5, 'city'], [14, 'trip', 'webp'], [16.2, 'call'], [18, 'night'], [21.1, 'recap']];

  // MARK: 手機、龍頭
  const screen = phone.appendChild(Object.assign(document.createElement('div'), { className: 'screen' })), film = {};
  for (const [, n, still] of SHOW) if (!film[n]) { const e = document.createElement(still ? 'img' : 'video'); if (still) { e.alt = ''; e.dataset.src = `media/${n}.webp`; } else { Object.assign(e, { muted: true, loop: true, playsInline: true, preload: 'none', poster: `media/${n}.webp` }); e.setAttribute('muted', ''); e.setAttribute('playsinline', ''); e.dataset.src = `media/${n}.mp4`; } film[n] = screen.appendChild(e); }
  let playing = '', top0 = 0, swap = 0;
  function play(p) {
    let i = SHOW.length - 1; while (p < SHOW[i][0]) i--;
    for (const j of [i, i + 1, i - 1]) { const e = SHOW[j] && film[SHOW[j][1]]; if (e && !e.src && (j === i || Math.abs(p - SHOW[Math.max(i, j)][0]) < 2.2)) e.src = e.dataset.src; }
    const n = SHOW[i][1]; if (n === playing) return; playing = n; const e = film[n];
    // 新的畫面從上面淡入，舊的等它蓋滿才收，中間不會變暗
    e.classList.remove('on'); e.style.zIndex = ++top0; void e.offsetWidth; e.classList.add('on'); e.play?.().catch(() => {});
    clearTimeout(swap); swap = setTimeout(() => { for (const k in film) if (k !== playing) { film[k].classList.remove('on'); film[k].pause?.(); } }, 420);
  }
  bar.innerHTML = BAR; const kmh = bar.querySelector('text'), glass = [...bar.querySelectorAll('.m')]; hint = bar.querySelector('.hint');
  const mina = S.trip.el.querySelector('.new'), face = new Image(); face.alt = ''; face.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatar(HUE.mina)); mina.prepend(face);
  const rows = [...S.trip.el.querySelectorAll('.stops li')], num = [$('#n1'), $('#n2')], kmEl = $('#km'), dayEl = $('#days'), sum = $('.sum'); sum.style.position = 'absolute'; sum.style.left = '1.1em';
  nav.querySelectorAll('a').forEach(a => { const s = document.createElement('span'); s.textContent = a.textContent; a.textContent = ''; a.append(s); });

  // MARK: 版面
  let W, H, wide, em, unit, trackH, navH, dpr = Math.min(devicePixelRatio || 1, 2), box = {}, ph = {}, tagSize, st = 0, left = 0;
  const R = new Road($('#road')), I = new Island($('#island'));
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; wide = W > 820 && W / H > 1.5; stage.classList.toggle('tall', !wide); trackH = track.offsetHeight; unit = trackH / (END + 1);
    const css = getComputedStyle(document.documentElement), safe = n => parseFloat(css.getPropertyValue(n)) || 0; st = safe('--st'); left = Math.max(W * .068, safe('--sl') + 14); const head = top.offsetHeight + st;      // 標題列下緣，牌子和手機都不能被它蓋到
    em = wide ? clamp(Math.min(W * .0121, H * .0187), 7.4, 24) : clamp(Math.min(W * .0267, H * .0165), 8.6, 17); stage.style.setProperty('--em', em + 'px');
    R.resize(W, H, dpr, wide ? .425 : .5, wide ? .43 : .425); tagSize = wide ? clamp(H * .056, 36, 58) : 38;
    // 牌子：指定「讀牌時」在畫面的哪裡、多大，反推它在路上的真實位置和尺寸，之後就照透視走
    for (const o of SIGNS) {
      o.w = o.el.offsetWidth; o.h = o.el.offsetHeight; if (o.s == null) continue; const x = wide ? left + o.w / 2 : W / 2, y = (wide ? Math.max(H * .098, head - 4) : 62 + st) + o.h / 2, k = o.z / R.f;
      Object.assign(o, { u: R.lane0 + (x - R.cx) * k, v: R.eye - (y - R.hy0) * k, W: o.w * k, H: o.h * k });
    }
    const pw = wide ? Math.min(H * .39, W * .235, 372) : Math.min(W * .53, H * .3); ph = { w: pw, h: pw * 2.142, x: wide ? W * .815 - pw / 2 : W / 2 - pw / 2, y: wide ? Math.max(H * .515 - pw * 1.071, head + 2) : H * .6 };
    phone.style.setProperty('--pw', pw + 'px'); const bw = wide ? H * 1.62 : Math.max(W * 1.5, H * .82); Object.assign(box, { w: bw, h: bw * 260 / 1460 }); bar.style.width = bw + 'px';
    const low = wide && H < 560, tall = low ? H - head - 10 : wide ? H * .9 : H * .62; box.map = wide ? { x: Math.min(W * .53 - tall * .261, ph.x - 88 - tall * .475), y: low ? head + 2 : H * .06, h: tall } : { x: W > 600 ? (W - tall * .522) * .3 : 40, y: H * .25 + st * .6, h: tall }; I.resize(W, H, dpr, box.map.x, box.map.y, box.map.h);
    sum.style.top = (wide ? H * .73 - (H * .3 - S.recap.h / 2) : H * .87 - 52) + 'px';
    nav.classList.toggle('on', wide && W >= 1000 && H >= 540); navH = nav.offsetHeight;
    ph.map = wide ? { x: ph.x, y: ph.y, k: 1 } : { x: W - pw * .72 - 14, y: H * .545, k: .72 };
  }

  // MARK: 一隊人
  /** 平常的隊形：離我們幾公尺、車道裡的位置 */
  const FORM = { zhe: [9.6, 2.75], mina: [15, 1.05], bear: [23, 2.6], kai: [32, 1.1], ting: [41, 2.5] };
  /** 停紅燈時停在哪（路上的位置）：白牌在機車停等區，紅牌重機排在後面 */
  const LIGHT = { zhe: [616.6, .95], mina: [616.9, 2.05], kai: [616.4, 3.15], ting: [614, 1.5], bear: [610.8, 2.95] };
  const NAME = { zhe: '阿哲', mina: 'Mina', bear: '大熊', kai: '阿凱', ting: '小婷' };
  const riders = Object.keys(FORM).map(who => ({ who, z: 0, u: 0 })), by = Object.fromEntries(riders.map(r => [r.who, r]));
  function place(p, d, t) {
    const go = ramp(p, 8.02, 8.75), stop = ramp(p, 5.35, 6.95) * (p < 8.02 ? 1 : 0), far = wide ? 0 : 3.5;
    riders.forEach((r, i) => {
      let [z, u] = FORM[r.who]; z += far; r.bob = 1; r.tilt = 0;
      // 隧道裡：Mina 越騎越遠，阿哲騎到中間幫忙轉傳
      const m = ramp(p, 1.75, 2.1) * (1 - ramp(p, 4.3, 5)); if (r.who === 'mina') z = lerp(z, lerp(17 + far, 62, ramp(p, 2.5, 3.1)), m); if (r.who === 'zhe') z = lerp(z, lerp(z, 27, ramp(p, 2.75, 3.3)), m); if (r.who === 'bear') { z = lerp(z, 13 + far, m); u = lerp(u, 2.75, m); } if (i > 2) z += 120 * m;
      // 往紅綠燈：離多遠照 LED 上寫的，到了停好
      const [ls, lu] = LIGHT[r.who], w = ls - d, gap = { zhe: 40, mina: 140, bear: 22, kai: 70, ting: 95 }[r.who], near = ramp(p, 4.9, 5.4) * (p < 8.02 ? 1 : 0); z = lerp(z, Math.max(w, lerp(gap, w, ramp(p, 5.35, 6.85))), near); u = lerp(u, lu, stop);
      if (p >= 8.02) { z = lerp(ls - Math.min(d, 604), z, ramp(p, 8.02, 8.5)); u = lerp(lu, u, go); }
      if (stop > .98) r.bob = .5;
      // 一進網頁：大家從後面騎到前面
      const q = 1 - Math.pow(1 - clamp((t - .15 - i * .16) / 2.5), 3); if (q < 1) { z = lerp(-4 - i * 2, z, q); u = lerp(i % 2 ? .1 : 3.3, u, q); r.tilt = Math.sin(q * Math.PI) * (i % 2 ? .06 : -.06); }
      r.z = z; r.u = u;
    });
  }

  // MARK: 畫在路上的東西：頭像、連線、膠囊
  function over(o) {
    const p = P, t = T, sz = tagSize, { zhe, mina, bear } = by;
    const m = ramp(p, 2, 2.3) * (1 - ramp(p, 4.15, 4.5));
    if (m > 0) {
      const me = [wide ? ph.x + ph.w * .12 : ph.x + ph.w * .5, ph.y + ph.h * (wide ? .12 : .01) + phoneY], cut = ramp(p, 2.85, 3.12), gone = ramp(p, 3.12, 3.4), via = ramp(p, 3.15, 3.5), big = sz * 1.12, lw = clamp(sz * .1, 3.5, 6);
      // 頭像從騎士頭上往兩邊散開：Mina 左、阿哲中、大熊右
      const spot = wide ? { mina: [W * .335, H * .405], zhe: [W * .455, H * .372], bear: [W * .562, H * .418] } : { mina: [W * .17, H * .402], zhe: [W * .6, H * .342], bear: [W * .87, H * .42] }, far = ramp(p, 2.3, 2.9);
      const pos = r => { const h = o.head(r), [x, y] = spot[r.who]; return [lerp(h[0], x, m), lerp(h[1] - big * .62, y + (r === mina ? -4 * far : 0), m)]; }, a = pos(zhe), b = pos(mina), c = pos(bear), draw = (r, at, more) => { const h = o.head(r); o.lead(at[0], at[1] + big * .5, h[0], h[1] + h[2] * .12, m); o.tag(r, { size: big, k: m, dx: at[0] - h[0], dy: at[1] - h[1] + big * .62, ...more }); };
      o.link(...me, ...c, { on: m, w: lw, seed: .2, sag: .06 }); o.link(...me, ...a, { on: m, w: lw, seed: .5 }); o.link(...c, ...a, { on: m * .9, w: lw * .7, seed: .35, sag: .12 }); o.link(...me, ...b, { on: m * (1 - gone), cut, w: lw, seed: .8, sag: .2 }); o.link(...a, ...b, { on: m * via, w: lw, seed: .1, sag: .14 });
      draw(mina, b, { name: 'Mina', note: via > .5 ? '由阿哲轉傳' : '', talk: talk(t, 1), side: wide ? -1 : 1 }); draw(zhe, a, { name: wide || via < .5 ? '阿哲' : '', talk: talk(t, 0) }); draw(bear, c, { name: wide ? '大熊' : '' });
    }
    // 街上：頭像標距離 → 停紅燈疊成一顆 → 綠燈散開
    const f = ramp(p, 5, 5.35) * (1 - ramp(p, 8.75, 9.1)); if (f > 0) {
      const s = ramp(p, 6.6, 6.95) * (1 - ramp(p, 8.1, 8.45)), mid = o.head(mina), cx = mid[0], cy = mid[1] - sz * .42, list = [by.ting, by.kai, mina, bear, zhe].sort((x, y) => y.z - x.z);
      // 騎得遠的時候擠在地平線上，先往兩邊排開
      const apart = 1 - ramp(p, 6.35, 6.7), row = { mina: -1.5, zhe: .25, bear: 2.05, kai: -3, ting: 3.3 };
      if (s < 1) for (const r of list) { const h = o.head(r), n = NAME[r.who], small = r === by.kai || r === by.ting, before = p < 8, a = before ? apart : 0; if (small && (before ? s < .02 : s > .98)) continue; const size = sz * (small ? .86 : 1), hx = lerp(h[0], cx, ease(s)), hy = lerp(h[1] - size * .62, cy, ease(s)), x = lerp(hx, R.cx + row[r.who] * sz * (wide ? 1.75 : 1.45), a), y = lerp(hy, R.hy + sz * (wide ? .1 : .05), a);
        if (a > .05) o.lead(x, y + size * .5, h[0], h[1] + h[2] * .3, f * a); o.tag(r, { size, k: f * (1 - ramp(s, .7, 1)), name: !before || s > .15 || small || (!wide && r === bear) ? '' : n, dx: x - h[0], dy: y - h[1] + size * .62, side: r === mina && a > .3 ? -1 : 1, talk: r === zhe ? talk(t, 0) : 0 }); }
      if (s > .7) { const who = Math.floor(t / 2.4) % 3, order = [['zhe', 'mina', 'bear'], ['mina', 'zhe', 'bear'], ['kai', 'zhe', 'mina']][who]; o.stack(cx, cy, sz * 1.12, order, 3, ramp(s, .7, 1), order[0]); }
    }
  }
  const talk = (t, i) => clamp(Math.sin(t * 1.3 + i * Math.PI) * 3) * (.72 + .28 * Math.sin(t * 9));

  // MARK: 牌子
  let phoneY = 0; const last = {};
  const hide = (e, off) => { e.classList.toggle('off', off); if (off) e.style.opacity = 0; };
  const put = (e, k, v) => { if (last[k] !== v) { last[k] = v; return true; } return false; };
  function board(p, d) {
    layer.style.transform = `rotate(${R.roll.toFixed(4)}rad)`; layer.style.transformOrigin = `${R.cx.toFixed(1)}px ${R.hy.toFixed(1)}px`;
    for (const o of SIGNS) {
      if (o.s == null || o.id === 'map') continue; const z = o.s - d, on = z > .9 && z < 96 && !(o.id === 'mesh' && d < 197) && !(o.id === 'friends' && d < 452), v = on ? 'on' : 'off'; if (put(o, o.id, v)) hide(o.el, !on); if (!on) continue;
      const [x, y, m] = R.at(o.s, o.u, o.v), k = m * o.z / R.f; o.el.style.transform = `translate3d(${(x - o.w / 2 * k).toFixed(2)}px,${(y - o.h / 2 * k).toFixed(2)}px,0) scale(${k.toFixed(4)})`; o.el.style.opacity = (ramp(z, .9, 2.6) * (1 - ramp(z, 74, 95))).toFixed(3);
    }
    // LED 上的距離、行程牌多一站
    if (p > 4.6 && p < 7.6) [by.zhe, by.mina].forEach((r, i) => { const v = String(Math.max(5, Math.round(r.z / 5) * 5)); if (num[i].textContent !== v) num[i].textContent = v; });
    if (p > 13 && p < 17) { const k = ramp(p, 14.75, 15.15), a = ramp(p, 14.95, 15.3); rows[0].style.transform = `translateY(${((1 - k) * 50).toFixed(1)}%)`; rows[1].style.opacity = a.toFixed(3); rows[1].style.transform = `translateX(${((1 - a) * 1.6).toFixed(2)}em)`; for (const i of [2, 3]) rows[i].style.transform = `translateY(${((k - 1) * 50).toFixed(1)}%)`; }
  }
  /** 最後一面大牌：騎到面前就打開成整張地圖 */
  function chart(p, d, t) {
    const o = S.map, z = o.s - d, e = ramp(p, OPEN, OPEN + .75), on = z < 96, r = S.recap, out = ramp(p, 20.85, 21.1), sw = ramp(p, 21.08, 21.4), shown = on && out < 1; if (put(o, 'map', shown)) hide(o.el, !shown);
    const full = e > 0 ? 'visible' : 'hidden'; if (put(o, 'sheet', full)) sheet.style.visibility = full; if (put(r, 'recap', sw > 0)) hide(r.el, !(sw > 0)); if (!on) return;
    const [x, y, m] = R.at(o.s, o.u, o.v), k = m * o.z / R.f, l = x - o.w / 2 * k, tp = y - o.h / 2 * k, X = wide ? left - em * 1.7 : (W - o.w) / 2, Y = wide ? H * .3 - o.h / 2 : 52 + st; const flat = e >= 1, q = flat ? 1 : lerp(k, 1, e), tx = flat ? X : lerp(l, X, e), ty = flat ? Y : lerp(tp, Y, e);
    if (shown) o.el.style.transform = `translate3d(${tx.toFixed(2)}px,${(ty - out * em * 2.4).toFixed(2)}px,0) scale(${q.toFixed(4)})`; if (shown) o.el.style.opacity = (Math.min(1 - ramp(z, 74, 95), 1 - out)).toFixed(3); o.el.style.setProperty('--edge', (1 - ramp(e, 0, .3)).toFixed(3));
    r.el.style.transform = `translate3d(${X.toFixed(2)}px,${(Y + (1 - sw) * em * 2.4).toFixed(2)}px,0)`; r.el.style.opacity = sw.toFixed(3);
    if (e > 0) { const trip = clamp((p - 21.35) / 1.55), km = String(Math.round(448 * trip)); if (kmEl.textContent !== km) { kmEl.textContent = km; dayEl.textContent = km > 363 ? 3 : km > 188 ? 2 : 1; } const g = (a, b) => lerp(a, b, e).toFixed(1); sheet.style.clipPath = e < 1 ? `inset(${g(tp, 0)}px ${g(W - l - o.w * k, 0)}px ${g(H - tp - o.h * k, 0)}px ${g(l, 0)}px round ${g(em * 1.1 * k, 0)}px)` : 'none'; I.frame({ grow: ramp(p, OPEN + .1, 20.35), dim: ramp(p, 20.9, 21.4), ride: trip, show: ramp(p, 21.1, 21.35), t }); }
  }

  // MARK: 一格一格
  let P = 0, T = 0, goal = 0, prev = 0, d = 24, speed = 0, begun = 0, drawn = 0, rest = 0;
  const goalNow = () => clamp(scrollY / unit, 0, END + 1);
  function frame(now) {
    again();                                                            // 尺寸有沒有變：要在讀捲動位置之前。iPhone 橫放時 Safari 先給窄的再變寬，還不發 resize 事件，所以每格自己看
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - prev) / 1000); prev = now; if (!begun) begun = now; T = (now - begun) / 1000;
    goal = goalNow(); if (!auto && T < 3 && goal - P > .6) { P = goal; begun = now - 9000; T = 9; } const before = P; P += (goal - P) * (1 - Math.exp(-dt * 10.5)); if (Math.abs(goal - P) < .0004) P = goal; const p = Math.min(P, END), still = P === before && T > 4;
    // 停著看牌子的時候，先把後面的手機畫面一個一個準備好，滑到那裡才不會頓
    if (!still) rest = now; else if (now - rest > 900) { rest = now; const e = Object.values(film).find(e => !e.src); if (e) { e.preload = 'metadata'; e.src = e.dataset.src; } }
    if (still && now - drawn < 30) return; drawn = now;                 // 沒在滑的時候一秒畫 30 次就夠
    if (!still) tune(dt);
    const intro = 1 - Math.pow(1 - clamp(T / 2.9), 3.2), was = d; d = road(p) - 78 * (1 - intro); speed = lerp(speed, clamp((d - was) / Math.max(dt, .008), 0, 400), 1 - Math.exp(-dt * 6));
    const open = p >= OPEN + .76;
    if (!open) {
      place(p, d, T); const posts = SIGNS.filter(o => o.s != null && o.s > d + 1.5 && o.s < d + 96).map(o => ({ s: o.s, u0: o.u - o.W / 2, u1: o.u + o.W / 2, v0: o.v - o.H / 2, v1: o.v + o.H / 2, kind: o.post }));
      const red = p < 7.98, turn = ramp(p, 9.5, 9.95), again = ramp(p, 9.8, 10.35);
      R.frame({ d, flow: 0, t: T, riders, posts, over, light: red ? 'red' : 'green', left: red ? Math.max(1, Math.round(lerp(15, 1, clamp((p - 6.6) / 1.38)))) : 28, line: { from: -200, to: p < 9.8 ? Math.min(AT.turn - 4, d + lerp(4, 460, ramp(T, .5, 2.6))) : lerp(AT.turn - 4, 1500, again * again), bad: p > 8.3 ? 150 * (1 - turn) : 0 } }); board(p, d);
    }
    chart(p, d, T); play(p);
    // 手機、龍頭跟著路晃
    const inUp = 1 - Math.pow(1 - clamp((T - .5) / 1.6), 4), sheetK = ramp(p, OPEN + .1, OPEN + .8), bob = open ? 0 : Math.sin(d * .55) * Math.min(3, speed * .03) + Math.sin(T * 1.7) * .8; phoneY = (1 - inUp) * H * .75 + bob;
    const px = lerp(ph.x, ph.map.x, sheetK), py = lerp(ph.y, ph.map.y, sheetK) + phoneY, pk = lerp(1, ph.map.k, sheetK); phone.style.transform = `translate3d(${px.toFixed(2)}px,${py.toFixed(2)}px,0) rotate(${(R.roll * .55 * (1 - sheetK)).toFixed(4)}rad) scale(${pk.toFixed(4)})`; phone.style.transformOrigin = '0 0';
    if (!open) { bar.style.transform = `translate3d(${(R.cx - box.w / 2).toFixed(1)}px,${((1 - inUp) * box.h + bob * .6 + 2).toFixed(2)}px,0) rotate(${(-R.roll * 1.5).toFixed(4)}rad)`; const v = String(speed < 1.2 ? 0 : Math.round(58 * (1 - Math.exp(-speed / 34)))); if (kmh.textContent !== v) kmh.textContent = v; const c = R.inside ? ['#2A3230', '#3F4B48', '#1F2524'] : [R.k.sky, R.k.mid, R.k.road], key = c.join(); if (last.glass !== key && (R.inside || Math.abs(d - (last.gd ?? -99)) > 3)) { last.glass = key; last.gd = d; c.forEach((v, i) => glass[i].setAttribute('fill', v)); } }
    hint.style.opacity = (ramp(T, 2.4, 3) * (1 - ramp(p, .02, .18))).toFixed(3);
    const foot = trackH - scrollY, away = foot < H - 6, first = p < .5;
    if (last.first !== first) { last.first = first; top.classList.toggle('first', first); } if (last.away !== away) { last.away = away; top.classList.toggle('gone', away); nav.classList.toggle('gone', away); }
    const tone = away ? '#17694A' : open ? '#ffffff' : R.inside ? '#2A3230' : Math.abs(d - (last.td ?? -99)) > 24 || last.wasIn ? (last.td = d, R.k.sky) : last.tone; last.wasIn = R.inside || open || away; if (tone && tone !== last.tone) { last.tone = tone; tint(tone); }      // 狀態列、工具列的顏色跟著天空、隧道、地圖換
    // 左邊路線上的位置
    const st = SIGNS.slice(1); let i = 0; while (i < st.length - 1 && p > st[i + 1].stop) i++; const a = i === 0 && p < st[0].stop ? 0 : i + clamp((p - st[i].stop) / ((st[i + 1]?.stop ?? END) - st[i].stop)); nav.lastElementChild.style.transform = `translateY(${(-(Math.min(1, a / (st.length - 1))) * (navH - 22) + 17 * (1 - clamp(p / st[0].stop))).toFixed(1)}px)`;
  }
  /** 手機跟不上就降畫布解析度，動作優先；降了沒有變快（例如低耗電模式本來就只給 30 格）就還原，不要白白變糊 */
  let slow = 0, pace = 1 / 60, trial = null, fixed = false;
  function tune(dt) {
    if (T < 5 || fixed) return; pace = lerp(pace, dt, .05);
    if (trial) { if (++trial.n < 80) return; if (pace > trial.pace * .85) { dpr = trial.dpr; fixed = true; layout(); } trial = null; slow = 0; return; }
    slow = lerp(slow, dt > .0245 ? 1 : 0, .04); if (slow > .6 && dpr > 1) { trial = { pace, dpr, n: 0 }; dpr = dpr > 1.3 ? 1.25 : 1; layout(); }
  }

  // MARK: 跳站、開始
  let auto = 0; for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => auto++, { passive: true });
  function jump(id, ride) {
    const o = S[id], y = id === 'get' ? trackH : (o ? o.stop * unit : 0), from = scrollY, far = y - from; if (!ride) return scrollTo({ top: y, behavior: 'instant' });
    const ms = clamp(700 + Math.abs(far) / unit * 190, 700, 3400), t0 = performance.now(), me = ++auto;
    requestAnimationFrame(function go(n) { if (me !== auto) return; const k = clamp((n - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; scrollTo({ top: from + far * e, behavior: 'instant' }); if (k < 1) requestAnimationFrame(go); else if (o) { o.el.tabIndex = -1; o.el.focus({ preventScroll: true }); } });
  }
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const id = a.hash.slice(1); try { history.replaceState(null, '', id === 'start' ? location.pathname : a.hash); } catch {} jump(id, true); });
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (S[id]) jump(id, true); });      // 主頁已經開著，又點了別處連到某一站的連結
  let lw = 0, lh = 0; const again = () => { if (stage.clientWidth === lw && Math.abs(stage.clientHeight - lh) < 1) return; const at = lw ? goal : 0; lw = stage.clientWidth; lh = stage.clientHeight; layout(); if (at) scrollTo({ top: at * unit, behavior: 'instant' }); };
  // 直接開到某一站（index.html#mesh）：瀏覽器載入完會自己再捲去找這一段，位置不對，所以先把 # 收起來，騎到了再放回去。重新整理、按上一頁回來的，留在原本看到的地方
  const url = u => { try { history.replaceState(null, '', u); } catch {} }, hash = location.hash.slice(1), aim = S[hash] && (performance.getEntriesByType('navigation')[0]?.type ?? 'navigate') === 'navigate' ? hash : ''; if (aim) url(location.pathname + location.search);
  await Promise.all([R.load(), document.fonts.load('700 20px Sign', '揪好騎').catch(() => {})]); again(); document.fonts.ready.then(layout);
  if (aim) {
    const me = auto, put = () => { if (me === auto && Math.abs(goalNow() - S[aim].stop) > .01) jump(aim); }, off = () => setTimeout(() => { removeEventListener('scroll', put); if (!location.hash) url('#' + aim); }, 600);
    jump(aim); P = goalNow(); begun = performance.now() - 9000; addEventListener('scroll', put); document.readyState === 'complete' ? off() : addEventListener('load', off);
  }
  document.documentElement.classList.add('ride'); new IntersectionObserver(([e]) => exitSign.classList.toggle('in', e.isIntersecting), { threshold: .25 }).observe(exitSign);
  addEventListener('touchend', () => film[playing]?.play?.().catch(() => {}), { once: true });   // 低耗電模式不准自動播，碰過一次就可以
  prev = performance.now(); requestAnimationFrame(frame); I.load('media/roads.bin');
  window.ride = { get at() { return [P, goal, d]; }, get unit() { return unit; }, skip() { P = goalNow() - .0002; } };
}

/** 單調三次內插：經過每個點、速度連續、不會倒退 */
function pchip(pts) {
  const n = pts.length, h = [], s = [], m = []; for (let i = 0; i < n - 1; i++) { h.push(pts[i + 1][0] - pts[i][0]); s.push((pts[i + 1][1] - pts[i][1]) / h[i]); }
  m.push(s[0]); for (let i = 1; i < n - 1; i++) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m.push(s[i - 1] * s[i] <= 0 ? 0 : (a + b) / (a / s[i - 1] + b / s[i])); } m.push(s[n - 2]);
  return x => { if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1]; let i = 0; while (x > pts[i + 1][0]) i++; const t = (x - pts[i][0]) / h[i], u = t * t, v = u * t; return (2 * v - 3 * u + 1) * pts[i][1] + (v - 2 * u + t) * h[i] * m[i] + (3 * u - 2 * v) * pts[i + 1][1] + (v - u) * h[i] * m[i + 1]; };
}

/** 龍頭：儀表、把手、左後照鏡 */
const BAR = `<svg viewBox="-730 -260 1460 260" aria-hidden="true" style="overflow:visible">
<path d="M-236-86Q-420-66-560-92" stroke="#2B302E" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M236-86Q420-66 560-92" stroke="#2B302E" stroke-width="22" fill="none" stroke-linecap="round"/>
<path d="M-560-126L-700-142" stroke="#8E9895" stroke-width="9" stroke-linecap="round"/><path d="M560-126L700-142" stroke="#8E9895" stroke-width="9" stroke-linecap="round"/>
<rect x="-742" y="-122" width="196" height="46" rx="20" fill="#15201B" transform="rotate(6 -640 -100)"/><rect x="546" y="-122" width="196" height="46" rx="20" fill="#15201B" transform="rotate(-6 640 -100)"/>
<path d="M-346-84Q-372-176-408-214" stroke="#15201B" stroke-width="12" fill="none" stroke-linecap="round"/>
<path d="M-560-300Q-556-346-500-352L-392-358Q-340-356-336-310L-342-250Q-350-212-396-208L-496-206Q-548-208-556-250Z" fill="#15201B"/>
<clipPath id="mir"><path d="M-544-298Q-540-332-498-338L-394-344Q-354-342-350-308L-356-254Q-362-224-398-221L-494-219Q-534-221-541-252Z"/></clipPath>
<g clip-path="url(#mir)"><rect class="m" x="-560" y="-350" width="220" height="140" fill="#BFE4F0"/><path class="m" d="M-560-272Q-500-306-452-282T-340-288V-200H-560Z" fill="#4C9468"/><path class="m" d="M-476-200L-448-276H-440L-386-200Z" fill="#4A5250"/><path d="M-438-204L-443-262" stroke="#FFD21F" stroke-width="4" stroke-dasharray="14 10"/><path d="M-560-350H-340V-318Q-450-300-560-318Z" fill="#fff" opacity=".22"/></g>
<path d="M-262 6Q-262-92-190-124Q-98-158 0-158Q98-158 190-124Q262-92 262 6Z" fill="#23302B"/><path d="M-262 6Q-262-92-190-124Q-98-158 0-158Q98-158 190-124Q262-92 262 6L240 6Q238-80 176-108Q92-138 0-138Q-92-138-176-108Q-238-80-240 6Z" fill="#33423C"/>
<rect x="-118" y="-116" width="236" height="96" rx="26" fill="#0D1311"/><text x="22" y="-52" text-anchor="end" fill="#F1F4EE" font-size="60" font-weight="700" font-family="Sign, sans-serif">0</text><text x="34" y="-52" fill="#9FB0A8" font-size="22" font-weight="700" font-family="Sign, sans-serif">km/h</text><text x="0" y="-31" text-anchor="middle" fill="#FFC247" font-size="17" font-weight="700" font-family="Sign, sans-serif" class="hint">往下滑，出發</text>
</svg>`;

matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => location.reload());
if (document.documentElement.classList.contains('ride')) start();
