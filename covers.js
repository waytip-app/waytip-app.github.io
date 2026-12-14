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
// travel tints: flat ground + darker ink of the same hue (sea, clay, olive, sand, terracotta, dusk, sun)
const TINT={sea:['#dfeced','#2c6e78'],clay:['#f0e4dc','#9b6248'],olive:['#e5ebdc','#56703f'],sand:['#f2e8d9','#94683a'],terra:['#f3e1dc','#a24f42'],dusk:['#e4e3ee','#4d4b80'],sun:['#f4ebd2','#97731c']};
const CAT_TINT={see:'sea',beach:'sea',transport:'sea',jewish:'sea',spa:'clay',stay:'clay',tour:'olive',nature:'olive',hike:'olive',tip:'olive',cafe:'sand',food:'sand',streetfood:'sand',shop:'terra',night:'dusk',museum:'dusk',kidsfun:'sun',sport:'sun'};
export function mini(cat){
 const [bg,ink]=TINT[CAT_TINT[cat]||'sea'];
 const g=(GLYPH[cat]||GLYPH.see).replace(/(fill|stroke)="#fff"/g,'$1="currentColor"');
 return `<svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" style="color:${ink}"><rect width="400" height="230" fill="${bg}"/>${g}</svg>`}
export const TRIP_ICON={couple:'see',honeymoon:'spa',army:'hike',backpack:'tour',solo:'cafe',girls:'shop',friends:'night',bachelor:'night',family:'kidsfun',teens:'sport',multigen:'stay',seniors:'museum',business:'transport',short:'food'};
