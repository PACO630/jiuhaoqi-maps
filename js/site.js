// 每一頁共用：App Store 連結、選單、iPhone 狀態列的顏色

/** App Store 連結。上架後貼在這裡，全站的「即將在 App Store 上架」就會變成下載按鈕 */
export const STORE = '';
if (STORE) document.querySelectorAll('.store').forEach(e => { const a = document.createElement('a'); a.className = 'store'; a.href = STORE; a.textContent = e.dataset.get; e.replaceWith(a); });

const root = document.documentElement, theme = document.querySelector('meta[name=theme-color]'), edge = document.querySelector('.edge');
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** iPhone 的 Safari：工具列後面填網頁底色，狀態列後面填 .edge 的顏色，兩個跟著場景換。
    Safari 在顏色畫上去之前就取樣，會慢一拍，所以隔一下把高度動 1px 讓它再取一次 */
let now = '', nudge = 0;
export function tint(c) {
  if (!c || c === now) return; now = c; theme.content = edge.style.backgroundColor = root.style.backgroundColor = c;
  clearTimeout(nudge); nudge = setTimeout(() => { edge.style.height = edge.style.height === '13px' ? '12px' : '13px'; }, 70);
}

// 換頁時 Safari 會先把播放中的影片清成黑的：先把當下那一格畫下來蓋在上面，回上一頁再拿掉
function freeze() { for (const v of document.querySelectorAll('.screen video.on')) if (v.videoWidth && !v.nextElementSibling?.matches('.frozen')) { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.className = 'on frozen'; c.style.zIndex = 99; try { c.getContext('2d').drawImage(v, 0, 0); v.after(c); } catch {} } }
addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (a && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && a.target !== '_blank' && a.origin + a.pathname !== location.origin + location.pathname) freeze(); });
addEventListener('pageswap', freeze); addEventListener('pageshow', () => document.querySelectorAll('.frozen').forEach(c => c.remove()));

// 選單：電腦直接排在上面，手機按「選單」放下一面服務區牌
const top = document.querySelector('.top'), btn = top.querySelector('.open'), menu = top.querySelector('.menu'); root.classList.add('js');
const got = new Set(), grab = u => { u = new URL(u, location.href).href.split('#')[0]; if (!got.has(u)) { got.add(u); fetch(u).catch(() => {}); } };      // 先抓好，點下去就換得過去
for (const a of menu.querySelectorAll('a')) a.addEventListener('pointerenter', () => { grab(a.href); grab('page.css'); grab('js/page.js'); });
let going; function toggle(on, focus) { if (on === root.classList.contains('menu-on')) return; root.classList.add('menu-go'); clearTimeout(going); going = setTimeout(() => root.classList.remove('menu-go'), 400);      // 只有按的時候才有動畫，手機轉向時不會閃一下
  if (on) ['page.css', 'js/page.js', ...[...menu.querySelectorAll('a')].map(a => a.href)].forEach(grab); root.classList.toggle('menu-on', on); btn.setAttribute('aria-expanded', on); btn.textContent = on ? '關閉' : '選單'; if (focus) btn.focus({ preventScroll: true }); }
btn.addEventListener('click', () => toggle(!root.classList.contains('menu-on'), true));
addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false, true); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.menu, .open')) toggle(false); });
menu.addEventListener('focusout', e => { if (root.classList.contains('menu-on') && e.relatedTarget && !e.relatedTarget.closest('.menu, .open')) toggle(false); });
addEventListener('scroll', () => { if (root.classList.contains('menu-on') && Math.abs(scrollY - at) > 60) toggle(false); }, { passive: true }); let at = 0; btn.addEventListener('click', () => { at = scrollY; });
addEventListener('pageshow', e => { if (e.persisted) toggle(false); }); matchMedia('(max-width: 820px)').addEventListener('change', () => toggle(false));
