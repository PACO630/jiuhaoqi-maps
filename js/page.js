// 主頁以外的每一頁：一打開就騎到這頁的牌子前面；左邊那條路跟著捲動往下騎
import { Road, clamp, lerp, ramp } from './road.js';
import { avatar, HUE } from './art.js';
import { still, tint } from './site.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], top = $('.top');

// MARK: 頁首：路上的一面牌
async function hero(el) {
  const cv = $('canvas', el), sign = $('.sign', el), S = +el.dataset.at, R = new Road(cv), Z = 10.4, dpr = Math.min(devicePixelRatio || 1, 2);
  const crew = [['zhe', 9.6, 2.75], ['mina', 15, 1.05], ['bear', 23, 2.6], ['kai', 33, 1.1]].map(([who, z, u]) => ({ who, z, u, z0: z, u0: u, bob: 1, tilt: 0 }));
  let W = 0, H = 0, w, h, u, v, t0 = 0, last = 0, on = true, tone = '';
  function layout() {
    W = el.clientWidth; H = el.clientHeight; const wide = W > 820, em = wide ? clamp(Math.min(W * .0121, H * .024), 8.4, 20) : clamp(W * .0262, 8.4, 15); el.style.setProperty('--em', em + 'px'); w = sign.offsetWidth; h = sign.offsetHeight;
    // 手機：地平線壓到牌子下面，才看得到隊友
    const x = wide ? Math.max(24 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sl')) || 0), (W - 1120) / 2) + w / 2 : W / 2, y = (wide ? H * .2 : 84) + h / 2; R.resize(W, H, dpr, wide ? .59 : .5, wide ? .5 : clamp((118 + h) / H, .56, .74)); const k = Z / R.f; u = R.lane0 + (x - R.cx) * k; v = R.eye - (y - R.hy0) * k; el.classList.add('ready');
  }
  await Promise.all([R.load(), document.fonts.load('700 20px Sign', sign.textContent).catch(() => {})]); layout(); document.fonts.ready.then(layout);
  function frame(now) {
    if (!on) return; if (!still) requestAnimationFrame(frame); if (el.clientWidth !== W || Math.abs(el.clientHeight - H) > 1) layout(); if (!t0) t0 = now; const t = (now - t0) / 1000, gone = scrollY / H, idle = t > 4 && scrollY === last; if (idle && now - drawn < 30) return; drawn = now; last = scrollY;
    // 一打開從後面騎過來，停在牌子前；往下捲就繼續往前騎
    const k = still ? 1 : 1 - Math.pow(1 - clamp(t / 2.4), 3), d = S - Z - 62 * (1 - k) + gone * 9;
    crew.forEach((r, i) => { const q = still ? 1 : 1 - Math.pow(1 - clamp((t - i * .14) / 2.3), 3); r.z = lerp(-3 - i * 2, r.z0 + (W > 820 ? 0 : 3), q) + gone * 6; r.u = lerp(i % 2 ? .1 : 3.3, r.u0, q); r.tilt = q < 1 ? Math.sin(q * Math.PI) * (i % 2 ? .06 : -.06) : 0; });
    const box = { u0: u - w * Z / R.f / 2, u1: u + w * Z / R.f / 2, v0: v - h * Z / R.f / 2, v1: v + h * Z / R.f / 2 };
    R.frame({ d, flow: 0, t, riders: crew, posts: S > d + 1 ? [{ s: S, ...box, kind: el.dataset.post }] : [], light: 'green', line: { from: -200, to: d + lerp(4, 460, still ? 1 : ramp(t, .4, 2)), bad: 0 } });
    const z = S - d, [x, y, m] = R.at(S, u, v), q = m * Z / R.f; sign.style.transform = `translate3d(${(x - w / 2 * q).toFixed(2)}px,${(y - h / 2 * q).toFixed(2)}px,0) scale(${q.toFixed(4)})`; sign.style.opacity = ramp(z, .9, 2.6);
    const c = R.inside ? '#2A3230' : R.k.sky; if (c !== tone) { tone = c; paint(); }
  }
  let drawn = 0;
  function paint() { const over = scrollY > H - 72; top.classList.toggle('solid', over); if (tone) tint(over ? '#ffffff' : tone); }
  addEventListener('scroll', paint, { passive: true }); new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(frame); }).observe(el); requestAnimationFrame(frame);
  if (still) addEventListener('resize', () => requestAnimationFrame(frame));
}

// MARK: 左邊那條路：一站一站往下，隊友跟著你；停下來大家就靠在一起
function rail(main) {
  const el = main.appendChild(Object.assign(document.createElement('div'), { className: 'rail' })); el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i class="done"></i><i class="me"><svg viewBox="0 0 100 100"><path d="M50 92 84 10 50 29 16 10Z" fill="#1F74F2" stroke="#fff" stroke-width="10" stroke-linejoin="round"/></svg></i>';
  const done = $('.done', el), me = $('.me', el), stops = $$('.stop', main), pals = ['zhe', 'mina', 'bear'].map((who, i) => { const m = el.insertBefore(new Image(), me); m.alt = ''; m.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatar(HUE[who])); return { m, y: 0, far: [92, 156, -84][i], near: [43, 66, -43][i] }; });
  const toc = $$('.toc a', main); let L = 0, tops = [], y = -1, speed = 0, prev = 0, running = false, at = -1, pin = -1, listed = false;
  const measure = () => { const b = main.getBoundingClientRect().top; tops = stops.map(s => s.getBoundingClientRect().top - b + s.offsetHeight / 2); const a = tops[0], z = tops.at(-1); el.style.top = a + 'px'; el.style.height = z - a + 'px'; L = z - a; tops = tops.map(t => t - a); listed = toc[0]?.offsetWidth > 0; };
  /** 箭頭在畫面中間偏上。旁邊有目錄時，短的段落要等在下一站前面，目錄標的才會是正在看的那一段 */
  const goal = () => {
    const t = el.getBoundingClientRect().top, g = clamp(innerHeight * .42 - t, 0, L); if (!listed) return g;
    let n = pin; if (n < 0) { n = 0; tops.forEach((y, i) => { if (y <= 150 - t) n = i; }); if (scrollY + innerHeight > document.documentElement.scrollHeight - 4) n = tops.length - 1; } return clamp(g, tops[n], (tops[n + 1] ?? L + 40) - 40);
  };
  function step(now) {
    const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now; const g = goal(), was = y; y = still || y < 0 ? g : y + (g - y) * (1 - Math.exp(-dt * 11)); if (Math.abs(g - y) < .3) y = g;
    speed = lerp(speed, Math.abs(y - was) / dt, 1 - Math.exp(-dt * 7)); const apart = clamp(speed / 420); me.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; done.style.transform = `scaleY(${(L ? y / L : 0).toFixed(5)})`; let rest = true;
    for (const p of pals) { const to = clamp(y + lerp(p.near, p.far, apart), -40, L + 40); p.y += (to - p.y) * (still ? 1 : 1 - Math.exp(-dt * 6)); if (Math.abs(to - p.y) > .3) rest = false; p.m.style.transform = `translate3d(0,${p.y.toFixed(1)}px,0)`; }
    let n = -1; stops.forEach((s, i) => { const on = tops[i] <= y + 3; s.classList.toggle('here', on); if (on) n = i; }); if (toc.length && n !== at) { toc[at]?.removeAttribute('aria-current'); toc[n]?.setAttribute('aria-current', 'true'); at = n; }
    if (y === g && rest && speed < 2) { running = false; return; } requestAnimationFrame(step);
  }
  const wake = () => { if (!running) { running = true; prev = performance.now(); requestAnimationFrame(step); } };
  toc.forEach((a, i) => a.addEventListener('click', () => { pin = i; wake(); })); for (const e of ['wheel', 'touchmove', 'keydown']) addEventListener(e, () => { pin = -1; }, { passive: true });
  new ResizeObserver(() => { measure(); wake(); }).observe(main); addEventListener('scroll', wake, { passive: true });
}

// MARK: 使用教學：手機照著步驟示範，藍圈就是要按的地方
function guide(list) {
  const wide = matchMedia('(min-width: 1000px)'), hold = $('.hold'), all = [];
  function phone(home) {
    const el = document.createElement('div'); el.className = 'phone'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="screen"></div><div class="touch"><i class="tap"></i></div>'; home.append(el); const scr = $('.screen', el), box = $('.touch', el), tap = $('.tap', el), pics = {}; let shown = '', z = 0, off = 0, busy = null;
    const pic = n => pics[n] ??= (() => { const i = new Image(); i.alt = ''; i.decoding = 'async'; i.src = `media/guide/${n}.webp`; return scr.appendChild(i); })();
    return {
      el, warm: ns => ns.forEach(pic),
      /** 圖片載好才換上去；中途又換別張就回 false */
      show(n) { return n === shown ? busy : busy = this.swap(n); },
      async swap(n) { shown = n; const i = pic(n); try { await i.decode(); } catch {} if (shown !== n) return false; i.classList.remove('on'); i.style.zIndex = ++z; void i.offsetWidth; i.classList.add('on'); clearTimeout(off); off = setTimeout(() => { for (const k in pics) if (k !== shown) pics[k].classList.remove('on'); }, 420); return true; },
      /** at＝按哪裡，to＝拖到哪裡（畫面寬高的百分比） */
      point(at, to) { tap.getAnimations().forEach(a => a.cancel()); tap.classList.toggle('on', !!at); if (!at) return; const p = ([x, y]) => `${x}% ${y}%`, had = tap.dataset.at; tap.dataset.at = p(at); tap.style.left = at[0] + '%'; tap.style.top = at[1] + '%'; if (still) return;
        const b = box.getBoundingClientRect(), from = had ? had.split(' ').map(parseFloat) : [50, 104], dx = (from[0] - at[0]) / 100 * b.width, dy = (from[1] - at[1]) / 100 * b.height, tx = to ? (to[0] - at[0]) / 100 * b.width : 0, ty = to ? (to[1] - at[1]) / 100 * b.height : 0, T = (x, y, s) => `translate(${x}px,${y}px) scale(${s})`;
        tap.animate([{ transform: T(dx, dy, 1), easing: 'cubic-bezier(.3,0,.1,1)' }, { transform: T(0, 0, 1), offset: .36 }, { transform: T(0, 0, .74), offset: .46, easing: 'cubic-bezier(.4,0,.1,1)' }, { transform: T(tx, ty, to ? .74 : 1), offset: to ? .84 : .6 }, { transform: T(tx, ty, 1) }], { duration: 1500, fill: 'both' }); if (to) tap.dataset.at = p(to);
      },
    };
  }
  const items = $$('.lesson', list).map(el => { const steps = $$('.steps li', el).map(li => ({ li, shot: li.dataset.shot, at: li.dataset.at?.split(',').map(Number), to: li.dataset.to?.split(',').map(Number), then: li.dataset.then })); return { el, steps, i: 0, own: null }; });
  let big = null, now = null, timer = 0, after = 0, turn = 0, held = false; const view = it => { if (wide.matches) return big ??= phone(hold); return it.own ??= phone($('.pic', it.el)); };
  async function run(it, i, byHand) {
    clearTimeout(timer); clearTimeout(after); const mine = ++turn; it.i = i; const s = it.steps[i], v = view(it), n = it.steps.length; if (wide.matches) hold.className = 'hold tall ' + it.el.dataset.c; it.steps.forEach((o, j) => { o.li.classList.toggle('on', j === i); $('button', o.li).setAttribute('aria-pressed', j === i); }); v.warm(it.steps.flatMap(o => o.then ? [o.shot, o.then] : [o.shot])); 
    if (!await v.show(s.shot) || mine !== turn || document.hidden) return; v.point(s.at, s.to);
    if (s.then) after = setTimeout(() => { v.show(s.then); if (!s.to) v.point(); }, still ? 0 : s.to ? 1050 : 1000);      // 按下去、拖上去之後的樣子
    if (!still && n > 1) timer = setTimeout(() => run(it, (i + 1) % n), byHand ? 6000 : (i === n - 1 ? 3600 : 2700) + (s.then ? 900 : 0));
  }
  function pick() { const mid = innerHeight * (wide.matches ? .46 : .55); let best = null, far = 1e9; for (const it of items) { const b = it.el.getBoundingClientRect(), d = b.top > mid ? b.top - mid : b.bottom < mid ? mid - b.bottom : 0; if (d < far) { far = d; best = it; } } if (best !== now || held !== wide.matches) { now = best; held = wide.matches; items.forEach(o => o.el.classList.toggle('now', o === now)); run(now, 0); const n = items[items.indexOf(now) + 1]; if (n) setTimeout(() => view(n).warm(n.steps.map(o => o.shot)), 600); } }
  for (const it of items) it.steps.forEach((s, i) => $('button', s.li).addEventListener('click', () => { now = it; items.forEach(o => o.el.classList.toggle('now', o === it)); run(it, i, true); }));
  const soon = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && !wide.matches) { const it = items.find(o => o.el.contains(e.target)); soon.unobserve(e.target); if (it !== now) view(it).show(it.steps[0].shot); } }, { rootMargin: '120% 0px' }); items.forEach(it => soon.observe($('.pic', it.el)));
  let tick = false; addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; pick(); }); } }, { passive: true }); wide.addEventListener('change', pick); document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!document.hidden && now) run(now, now.i); }); pick();
}

// MARK: 常見問題：一個一個打開
function asks(all) {
  for (const d of all) { const s = $('summary', d), box = $('.a', d); let a = null; s.addEventListener('click', e => { if (still || !box.animate) return; e.preventDefault(); const opening = !d.open || d.classList.contains('closing'), h0 = d.open ? box.offsetHeight : 0; a?.cancel(); d.classList.toggle('closing', !opening); if (opening) d.open = true; const h1 = opening ? box.scrollHeight : 0; a = box.animate([{ height: h0 + 'px', opacity: opening ? .2 : 1 }, { height: h1 + 'px', opacity: opening ? 1 : 0 }], { duration: 260 + Math.min(140, box.scrollHeight * .5), easing: 'cubic-bezier(.3,0,.1,1)' }); a.onfinish = () => { a = null; if (!opening) d.open = false; d.classList.remove('closing'); }; }); }
  const open = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') d.open = true; }; addEventListener('hashchange', open); open();
}

// MARK: 直接開到某一段（guide.html#voice）
/** 版面排好之前會變高變矮（字型、手機橫放），每變一次就重新對準；手一碰、或是按上一頁回來就不管 */
function land() {
  let on = performance.getEntriesByType('navigation')[0]?.type === 'navigate'; const aim = () => { const e = on && location.hash && document.getElementById(location.hash.slice(1)); if (e) e.scrollIntoView({ behavior: 'instant' }); };
  for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(e, () => { on = false; }, { once: true, passive: true });
  const o = new ResizeObserver(aim); o.observe(document.body); addEventListener('load', aim); setTimeout(() => { on = false; o.disconnect(); document.documentElement.classList.add('smooth'); }, 1500);
}

// MARK: 開始
if (still) document.documentElement.classList.add('still'); const film = $('video'), exit = $('.board'), l = $('.lessons'), q = $$('details.ask');
hero($('.hero')); rail($('main.way')); if (l) guide(l); if (q.length) asks(q); new IntersectionObserver(([e]) => exit.classList.toggle('in', e.isIntersecting), { threshold: .2 }).observe(exit);
if (film) { if (still) film.pause(); else for (const e of ['touchend', 'click']) addEventListener(e, () => film.play().catch(() => {}), { once: true }); }      // 低耗電模式不准自動播，碰過一次就可以
land(); window.page = true;
