import { T } from './vocab.js?v=4e75a090ce';
// איורים קטנים לכרטיסי מקומות וסוגי טיול (כשאין צילום)
export const PAL={food:['#f4a261','#e76f51'],cafe:['#d4a373','#8d5b3a'],streetfood:['#f6bd60','#f28482'],see:['#8ecae6','#219ebc'],museum:['#cdb4db','#7b5ea7'],tour:['#90be6d','#43aa8b'],nature:['#a7c957','#386641'],hike:['#b5c99a','#5a7a3a'],beach:['#90e0ef','#0096c7'],kidsfun:['#ffd166','#ef476f'],sport:['#4cc9f0','#4361ee'],spa:['#e0c3fc','#8e7dbe'],night:['#3a0ca3','#7209b7'],shop:['#ffafcc','#c9184a'],stay:['#bde0fe','#5e60ce'],jewish:['#a2d2ff','#1d4e89'],transport:['#adb5bd','#495057'],tip:['#e9edc9','#6c8a45']};
export const GLYPH={
 food:'<circle cx="200" cy="120" r="54" fill="#fff" opacity=".9"/><circle cx="200" cy="120" r="36" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="6"/><rect x="120" y="70" width="8" height="100" rx="4" fill="#fff"/><rect x="272" y="70" width="8" height="100" rx="4" fill="#fff"/>',
 cafe:'<path d="M150 95h90v50a40 40 0 0 1-40 40h-10a40 40 0 0 1-40-40z" fill="#fff"/><path d="M240 105h14a18 18 0 0 1 0 36h-14" fill="none" stroke="#fff" stroke-width="8"/><path d="M175 60c0 12 12 12 12 24M200 55c0 12 12 12 12 24" stroke="#fff" stroke-width="5" fill="none" opacity=".8"/>',
 streetfood:'<path d="M120 150h160l-20 40H140z" fill="#fff"/><path d="M110 90h180l-15-30H125z" fill="#fff" opacity=".85"/><rect x="128" y="90" width="8" height="60" fill="#fff"/><rect x="264" y="90" width="8" height="60" fill="#fff"/>',
 see:'<path d="M110 190V95q90-40 180 0v95z" fill="#fff" opacity=".9"/>'+[0,1,2,3,4].map(i=>`<path d="M${122+i*34} 190v-32a12 12 0 0 1 24 0v32z" fill="#000" opacity=".18"/><path d="M${122+i*34} 140v-18a12 12 0 0 1 24 0v18z" fill="#000" opacity=".18"/>`).join(''),
 museum:'<path d="M200 55l95 40H105z" fill="#fff"/><rect x="110" y="170" width="180" height="16" fill="#fff"/>'+[0,1,2,3].map(i=>`<rect x="${125+i*44}" y="100" width="18" height="66" fill="#fff" opacity=".9"/>`).join(''),
 tour:'<path d="M110 175q90-90 180 0" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="4 12" stroke-linecap="round"/><circle cx="110" cy="175" r="12" fill="#fff"/><path d="M290 175c0-30 30-40 30-60a30 30 0 0 0-60 0c0 20 30 30 30 60z" fill="#fff"/>',
 nature:'<path d="M60 200l90-110 60 70 40-40 90 80z" fill="#fff" opacity=".9"/><circle cx="300" cy="70" r="22" fill="#fff" opacity=".85"/>',
 hike:'<path d="M60 200l110-130 50 60 30-30 90 100z" fill="#fff" opacity=".85"/><path d="M120 200q40-40 80-30t70-40" stroke="#000" stroke-opacity=".2" stroke-width="5" fill="none" stroke-dasharray="8 8"/>',
 beach:'<rect y="150" width="400" height="80" fill="#fff" opacity=".35"/><path d="M0 160q50-14 100 0t100 0 100 0 100 0v70H0z" fill="#fff" opacity=".6"/><circle cx="300" cy="70" r="26" fill="#fff"/><path d="M130 150v-70" stroke="#fff" stroke-width="6"/><path d="M130 80q-40 0-55 25M130 80q40 0 55 25M130 80q-10-30-35-38M130 80q10-30 35-38" stroke="#fff" stroke-width="6" fill="none"/>',
 kidsfun:'<circle cx="160" cy="95" r="30" fill="#fff"/><circle cx="220" cy="85" r="34" fill="#fff" opacity=".85"/><circle cx="270" cy="105" r="26" fill="#fff" opacity=".7"/><path d="M160 125l-4 80M220 119l0 86M270 131l4 74" stroke="#fff" stroke-width="2"/>',
 sport:'<path d="M80 180q60-70 120-10t120-40" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="300" cy="80" r="18" fill="#fff"/>',
 spa:'<path d="M200 70c30 30 30 60 0 90-30-30-30-60 0-90z" fill="#fff"/><path d="M200 160c40-10 70-40 80-80-40 10-70 40-80 80zM200 160c-40-10-70-40-80-80 40 10 70 40 80 80z" fill="#fff" opacity=".75"/>',
 night:'<circle cx="290" cy="60" r="24" fill="#fff"/><circle cx="302" cy="52" r="22" fill="currentColor"/>'+[[60,110,50],[115,80,45],[165,120,40],[210,70,55],[270,100,50]].map(([x,y,w])=>`<rect x="${x}" y="${y}" width="${w}" height="${230-y}" fill="#fff" opacity=".2"/>`).join(''),
 shop:'<path d="M140 95h120l-10 100H150z" fill="#fff"/><path d="M170 95v-15a30 30 0 0 1 60 0v15" fill="none" stroke="#fff" stroke-width="8"/>',
 stay:'<rect x="110" y="120" width="180" height="50" rx="8" fill="#fff"/><rect x="110" y="95" width="60" height="30" rx="8" fill="#fff" opacity=".8"/><rect x="110" y="170" width="10" height="25" fill="#fff"/><rect x="280" y="170" width="10" height="25" fill="#fff"/>',
 jewish:'<path d="M200 60l40 70H160zM200 170l-40-70h80z" fill="none" stroke="#fff" stroke-width="8"/>',
 transport:'<rect x="120" y="80" width="160" height="90" rx="18" fill="#fff"/><rect x="138" y="96" width="124" height="34" rx="6" fill="#000" opacity=".15"/><circle cx="155" cy="178" r="12" fill="#fff"/><circle cx="245" cy="178" r="12" fill="#fff"/>',
 tip:'<circle cx="200" cy="105" r="45" fill="#fff"/><rect x="182" y="155" width="36" height="22" rx="4" fill="#fff"/>'};
let mid=0;
// sunset tints: soft ground + purple, pink and peach ink (no hue gradients)
const TINT={purple:['#efe6fb','#6a4bb0'],pink:['#fde4ea','#d4506f'],peach:['#ffeadd','#e07a4f']};
const CAT_TINT={see:'purple',museum:'purple',night:'purple',stay:'purple',jewish:'purple',transport:'purple',spa:'pink',shop:'pink',kidsfun:'pink',food:'peach',cafe:'peach',streetfood:'peach',tour:'peach',nature:'peach',hike:'peach',beach:'purple',sport:'pink',tip:'peach'};
const G={
 a:'linear-gradient(160deg,#7d5fc0,#d9709a 60%,#f4a583)',
 f:'linear-gradient(160deg,#f4a583,#ec7f95 70%,#c76fb0)',
 n:'linear-gradient(160deg,#3d2a7a,#8a5cc4 60%,#e46f9a)',
 b:'linear-gradient(160deg,#9a7bdc,#e98fb8 60%,#f8b99a)',
 c:'linear-gradient(160deg,#6f58b8,#a86fc8 55%,#f08fb0)'};
const CG={nature:'a',hike:'a',tour:'a',sport:'a',food:'f',cafe:'f',streetfood:'f',night:'n',beach:'b',spa:'b',shop:'b',kidsfun:'b',see:'c',museum:'c',jewish:'c',transport:'c',stay:'c',tip:'c'};
const IC={
 see:'M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2 3 8h18z',
 museum:'M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2 3 8h18z',
 tour:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0zM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
 nature:'m8 3 4 8 5-5 5 15H2z',hike:'m8 3 4 8 5-5 5 15H2z',
 beach:'M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1',
 food:'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7',
 streetfood:'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7',
 cafe:'M10 2v2M14 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1M6 2v2',
 night:'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z',
 shop:'M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0',
 spa:'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10zM2 21c0-3 1.9-5.5 5-7',
 kidsfun:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01',
 sport:'M22 12h-4l-3 9L9 3l-3 9H2',
 stay:'M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9',
 jewish:'M12 3l7.5 13h-15zM12 21 4.5 8h15z',
 transport:'M8 6v6M16 6v6M2 12h20M7 18H4a2 2 0 0 1-2-2V6a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2h-2M9 18h6M18 18v2M6 18v2',
 tip:'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.3 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4'};
// כיסוי לכרטיס בלי צילום: גוון שקיעה לפי קטגוריה + תגית זכוכית עם אייקון קו
export function mini(cat){
 const k=G[CG[cat]]?CG[cat]:'c', d=IC[cat]||IC.see;
 return `<div class="cv" style="background:${G[k]}"><span class="cvt"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>${T[cat]||''}</span></div>`}
export const TRIP_ICON={couple:'see',honeymoon:'spa',army:'hike',backpack:'tour',solo:'cafe',girls:'shop',friends:'night',bachelor:'night',family:'kidsfun',teens:'sport',multigen:'stay',seniors:'museum',business:'transport',short:'food'};
