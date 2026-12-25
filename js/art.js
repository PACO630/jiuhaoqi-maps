// 路上會看到的東西：騎士背影、樹、雲。都是自己畫的向量圖，載入時先畫成幾種大小的點陣，騎車時只要貼上去

export const HUE = { me: '#1F74F2', zhe: '#E8640C', yu: '#DB3F82', mina: '#7A4FE0', bear: '#5C6773', kai: '#0E8F8F', ting: '#C9A20C' };
const PLATE = { white: ['#fff', '#15201B'], yellow: ['#FACC29', '#15201B'], red: ['#CC2121', '#fff'], green: ['#fff', '#17694A'] };
const INK = '#1B2220';

const mix = (c, d, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + parseInt(d.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const dark = (c, k = .16) => mix(c, '#101816', k), light = (c, k = .2) => mix(c, '#ffffff', k);

/** 左右對稱的形狀：右半邊壓暗一階，光從左上來 */
const two = (d, fill, k = .15) => `<path d="${d}" fill="${fill}"/><path d="${d}" fill="#0B1512" fill-opacity="${k}" clip-path="url(#right)"/>`;

function helmet(cx, cy, r, c) {
  const k = r / 40;
  return `<g transform="translate(${cx} ${cy}) scale(${k})">
    <path d="M-39 4C-40-24-24-41 0-41S40-24 39 4C39 22 33 34 24 38Q0 45-24 38C-33 34-39 22-39 4Z" fill="${c}"/>
    <path d="M0-41C24-41 40-24 39 4C39 22 33 34 24 38Q12 41.500 0 41.600Z" fill="#0B1512" fill-opacity=".16"/>
    <path d="M-7.500-40.400Q0-41.500 7.500-40.400L10 41Q0 42.600-10 41Z" fill="#fff" fill-opacity=".92"/>
    <path d="M-34 22Q0 36 34 22L30 33Q26 38 22 38.800Q0 44-22 38.800Q-26 38-30 33Z" fill="${INK}"/>
    <path d="M-27-20Q-20-31-10-34" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" fill="none"/></g>`;
}

/** 坐著的人（背影）：肩膀在 y，寬 w */
function torso(x, y, w, h, jacket, stripe) {
  const l = x - w / 2, r = x + w / 2;
  return two(`M${l + 20} ${y}Q${x} ${y - 14} ${r - 20} ${y}Q${r + 2} ${y + 6} ${r - 2} ${y + 40}L${r - 16} ${y + h}Q${x} ${y + h + 10} ${l + 16} ${y + h}L${l + 2} ${y + 40}Q${l - 2} ${y + 6} ${l + 20} ${y}Z`, jacket)
    + `<path d="M${l + 5} ${y + 46}Q${x} ${y + 58} ${r - 5} ${y + 46}L${r - 7} ${y + 60}Q${x} ${y + 72} ${l + 7} ${y + 60}Z" fill="${stripe}"/>`
    + `<path d="M${x - 24} ${y - 7}Q${x} ${y - 13} ${x + 24} ${y - 7}L${x + 20} ${y + 8}Q${x} ${y + 2} ${x - 20} ${y + 8}Z" fill="${INK}" fill-opacity=".55"/>`;
}
function arms(x, y, w, jacket, glove = INK) {
  const one = m => { const s = x + m * (w / 2 - 14), e = x + m * (w / 2 + 25), g = x + m * (w / 2 + 28); return `<path d="M${s} ${y + 16}L${e} ${y + 62}L${g} ${y + 36}" stroke="${m > 0 ? dark(jacket) : jacket}" stroke-width="29" stroke-linejoin="round" stroke-linecap="round" fill="none"/><rect x="${g - 15}" y="${y + 13}" width="30" height="27" rx="11" fill="${glove}"/>`; };
  return one(-1) + one(1);
}
const mirrors = (x, y, s) => [-1, 1].map(m => `<path d="M${x + m * s * .72} ${y + 34}L${x + m * s} ${y}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><rect x="${x + m * s - 23}" y="${y - 24}" width="46" height="29" rx="11" fill="${INK}"/><rect x="${x + m * s - 18}" y="${y - 19.500}" width="36" height="20" rx="7" fill="#A9CFDD"/><path d="M${x + m * s - 18} ${y - 7}h36v1.500q0 6-7 6h-22q-7 0-7-6Z" fill="#7D9A97"/>`).join('');
const plate = (x, y, w, kind) => { const [bg, ink] = PLATE[kind], h = w * .5; return `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="4.500" fill="${bg}" stroke="${INK}" stroke-width="2.500"/><g fill="${ink}"><circle cx="${x}" cy="${y + h / 2}" r="${w * .032}"/>${[-.40, -.262, -.124, .076, .214, .352].map((o, i) => `<rect x="${x + o * w}" y="${y + h * .26}" width="${w * .085}" height="${h * .48}" rx="1.200" ${i % 2 ? '' : 'fill-opacity=".86"'}/>`).join('')}</g>`; };
const signals = (x, y, s) => [-1, 1].map(m => `<rect x="${x + m * s - 11}" y="${y}" width="22" height="13" rx="6" fill="#F39A1E"/>`).join('');
const tire = (x, y, w, h) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${w * .46}" fill="#161B1A"/><rect x="${x - w * .3}" y="${y + 6}" width="${w * .2}" height="${h - 12}" rx="${w * .1}" fill="#fff" fill-opacity=".09"/>`;

/** 速克達 */
function scooter(body, kind) {
  return tire(150, 300, 40, 130)
    + `<rect x="98" y="338" width="40" height="58" rx="14" fill="#353E3B"/><rect x="164" y="334" width="34" height="74" rx="15" fill="#8E9895"/><rect x="164" y="334" width="34" height="74" rx="15" fill="#0B1512" fill-opacity=".14" clip-path="url(#right)"/><circle cx="181" cy="394" r="8" fill="${INK}"/>`
    + `<path d="M116 288H184L178 330Q150 338 122 330Z" fill="${INK}"/>`
    + two('M92 238Q92 214 116 210H184Q208 214 208 238L200 284Q196 298 180 300H120Q104 298 100 284Z', body)
    + `<path d="M108 250Q150 240 192 250L188 270Q150 262 112 270Z" fill="#D8232A"/><path d="M128 250.600Q150 247.400 172 250.600L171 257Q150 254 129 257Z" fill="#fff" fill-opacity=".45"/>` + signals(150, 274, 43)
    + `<path d="M98 214Q98 194 122 192H178Q202 194 202 214Q150 224 98 214Z" fill="${INK}"/>` + plate(150, 292, 66, kind);
}
/** 檔車 */
function naked(body, kind, wide = 48) {
  return tire(150, 262, wide, 168)
    + `<path d="M${150 + wide / 2 + 2} 356L206 298L222 310L${150 + wide / 2 + 6} 388Z" fill="#59635F"/><rect x="190" y="262" width="36" height="86" rx="16" transform="rotate(16 208 305)" fill="#97A19D"/><circle cx="196" cy="344" r="8" fill="${INK}"/>`
    + two('M116 226Q118 204 150 202Q182 204 184 226L174 258Q150 266 126 258Z', body)
    + `<path d="M126 238Q150 232 174 238L170 250Q150 246 130 250Z" fill="#D8232A"/>` + `<path d="M138 256H162L166 292H134Z" fill="${INK}"/>` + signals(150, 262, 38)
    + `<path d="M112 214Q112 196 134 194H166Q188 196 188 214Q150 224 112 214Z" fill="${INK}"/>` + plate(150, 284, 62, kind);
}
const legs = (pants, y = 196, open = 72) => [-1, 1].map(m => `<path d="M${150 + m * 30} ${y + 8}L${150 + m * open} ${y + 48}L${150 + m * (open - 10)} ${y + 122}" stroke="${m > 0 ? dark(pants) : pants}" stroke-width="35" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="${150 + m * (open - 12) - 17}" y="${y + 112}" width="34" height="36" rx="10" fill="${INK}"/>`).join('');
const knees = pants => [-1, 1].map(m => `<path d="M${150 + m * 34} 206L${150 + m * 60} 240L${150 + m * 56} 290" stroke="${m > 0 ? dark(pants) : pants}" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`).join('');
const bar = `<path d="M46 150H254" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`;

const svg = (body, w = 300, h = 440, vb = '0 0 300 440') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}"><defs><clipPath id="right"><rect x="150" y="-60" width="200" height="560"/></clipPath></defs>${body}</svg>`;

/** 騎士背影。單位：300×440，地面在 y=430，1 公尺＝259 單位 */
export function rider({ bike = 'scooter', helmet: hc, jacket = '#2F5A73', stripe = '#F4F1E6', pants = '#2C3A44', body = '#E9ECEA', plate: kind = 'white', pillion }) {
  const y = pillion ? 84 : 104;
  let s = mirrors(150, 104, 108) + bar;
  if (bike === 'scooter') s += knees(pants); else if (bike === 'tourer') s += legs(pants, 192, 80);
  s += arms(150, y + 14, bike === 'tourer' ? 146 : 128, jacket) + torso(150, y + 4, bike === 'tourer' ? 146 : 128, 104, jacket, stripe) + helmet(150, y - 34, bike === 'tourer' ? 47 : 45, hc);
  if (bike === 'naked') s += legs(pants);
  s += bike === 'scooter' ? scooter(body, kind) : naked(body, kind, bike === 'tourer' ? 58 : 48);
  if (bike === 'tourer') s += [-1, 1].map(m => `<rect x="${150 + m * 82 - 26}" y="222" width="52" height="92" rx="13" fill="${m > 0 ? '#262E2C' : '#323B39'}"/><rect x="${150 + m * 82 - 26}" y="250" width="52" height="8" fill="${hc}"/>`).join('');
  if (pillion) s += [-1, 1].map(m => `<path d="M${150 + m * 26} 214L${150 + m * 62} 246L${150 + m * 60} 306" stroke="${m > 0 ? dark(pillion.pants) : pillion.pants}" stroke-width="29" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="${150 + m * 60 - 15}" y="298" width="30" height="28" rx="9" fill="#F4F1E6"/>`).join('')
    + [-1, 1].map(m => `<path d="M${150 + m * 46} 134L${150 + m * 58} 176L${150 + m * 34} 192" stroke="${m > 0 ? dark(pillion.jacket) : pillion.jacket}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`).join('')
    + torso(150, 118, 106, 92, pillion.jacket, pillion.stripe) + helmet(150, 84, 40, pillion.helmet);
  return svg(s);
}

/** 車隊：和 App 示範資料同一群人 */
export const CREW = {
  zhe: { bike: 'scooter', helmet: HUE.zhe, jacket: '#3B4A52', stripe: '#F59331', pants: '#2C3A44', body: '#F1F3F1', plate: 'white', pillion: { helmet: HUE.yu, jacket: '#E9D9C4', stripe: '#DB3F82', pants: '#4D6A8A' } },
  mina: { bike: 'naked', helmet: HUE.mina, jacket: '#23303A', stripe: '#B79CF5', pants: '#3A4A58', body: '#F4F1E6', plate: 'white' },
  bear: { bike: 'tourer', helmet: HUE.bear, jacket: '#7C5A36', stripe: '#F4F1E6', pants: '#33393B', body: '#D8232A', plate: 'red' },
  kai: { bike: 'scooter', helmet: HUE.kai, jacket: '#D9DEDA', stripe: '#0E8F8F', pants: '#2F3B44', body: '#1F6F74', plate: 'white' },
  ting: { bike: 'scooter', helmet: HUE.ting, jacket: '#8C3B4A', stripe: '#F4F1E6', pants: '#33393B', body: '#D9C27A', plate: 'white' },
};

/** 檳榔樹 */
export function palm(leaf, trunk) {
  const f = [[-86, 18, -58, -34], [-70, 52, -56, 0], [86, 18, 58, -34], [70, 52, 56, 0], [-46, -36, -36, -40], [46, -36, 36, -40], [0, -52, 14, -34]];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="560" viewBox="-100 -70 200 560"><path d="M-5 0Q-7 260-10 490H10Q6 260 5 0Z" fill="${trunk}"/><path d="M0 0Q3 260 5 490H10Q6 260 5 0Z" fill="#0B1512" fill-opacity=".18"/><rect x="-7" y="-4" width="14" height="44" rx="6" fill="${light(leaf, .28)}"/>${f.map(([x, y, a, b], i) => `<path d="M0 0Q${a} ${b} ${x} ${y}Q${a * .72} ${b + 26} 0 6Z" fill="${i % 2 ? dark(leaf, .12) : leaf}"/>`).join('')}</svg>`;
}
/** 一般的樹、樹叢 */
export function tree(a, trunk) {
  const b = dark(a, .14), c = light(a, .16);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="280" viewBox="0 0 240 280"><path d="M112 180L108 280H132L128 180Z" fill="${trunk}"/><path d="M120 6C152 4 172 26 172 50C206 52 224 82 212 110C232 134 216 176 182 178C166 202 132 204 116 190C92 206 56 200 48 176C16 172 8 134 28 112C14 82 36 52 68 54C70 26 92 8 120 6Z" fill="${b}"/><path d="M116 14C140 12 158 28 158 50C126 50 110 74 118 96C90 92 70 108 72 132C50 134 38 124 34 112C26 84 44 60 74 62C74 34 92 16 116 14Z" fill="${a}"/><path d="M84 40Q94 24 114 22M44 86Q52 72 68 70" stroke="${c}" stroke-width="8" stroke-linecap="round" fill="none"/></svg>`;
}
export function cloud(c, d) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="190" viewBox="0 0 520 190"><path d="M40 170C6 170 2 126 40 122C38 88 84 74 104 98C112 44 190 22 224 66C254 30 330 40 336 92C368 74 408 92 404 124C444 104 492 128 484 158C482 168 474 170 466 170Z" fill="${c}"/><path d="M40 170C6 170 2 126 40 122C44 140 72 146 96 140C130 156 196 158 236 144C280 158 340 156 372 142C408 156 456 152 484 146C488 164 478 170 466 170Z" fill="${d}"/></svg>`;
}

/** 安全帽頭像：和 App 一樣（正面） */
export function avatar(c) {
  const t = mix(c, '#ffffff', .74);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#fff"/><clipPath id="c"><circle cx="50" cy="50" r="45.500"/></clipPath><g clip-path="url(#c)"><rect width="100" height="100" fill="${t}"/><path fill="${c}" d="M22 58C20 33 33 19 50 19C67 19 80 33 78 58C78 73 73 82 62 84L38 84C27 82 22 73 22 58Z"/><path fill="#fff" fill-opacity=".85" d="M45 19.500L55 19.500L57 42L43 42Z"/><path fill="#1a1f29" d="M25 45Q50 37 75 45C76 55 73 62 66 64Q50 69 34 64C27 62 24 55 25 45Z"/><path fill="#fff" fill-opacity=".28" d="M32 46L43 44L37 61L32 58Z"/><g fill="#000" fill-opacity=".35"><rect x="41" y="73" width="4" height="5" rx="1"/><rect x="48" y="73" width="4" height="5" rx="1"/><rect x="55" y="73" width="4" height="5" rx="1"/></g></g></svg>`;
}

/** 把向量圖先畫成幾種大小；用的時候挑剛好夠大的那張，縮放乾淨又快 */
export async function sprite(source, sizes = [620, 310, 155, 78, 39]) {
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source); await im.decode();
  const r = im.width / im.height, levels = sizes.map(h => { const c = document.createElement('canvas'); c.height = h; c.width = Math.round(h * r); c.getContext('2d').drawImage(im, 0, 0, c.width, h); return c; });
  return { ratio: r, at: h => { let b = levels[0]; for (const l of levels) if (l.height >= h) b = l; return b; } };
}
