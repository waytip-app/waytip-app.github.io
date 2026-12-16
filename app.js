import { isEN, startI18n, langButton } from './i18n.js?v=f380cb308b';
import { searchExtra, extraById, searchPop } from './places.js?v=fbb507a7d1';
import './a11y.js?v=9a1d22b4b4';
import {
  auth, db, logout, onAuthStateChanged, collection, query, where, getDocs,
  addDoc, serverTimestamp, esc, MONTHS, doc, getDoc, deleteDoc, removeUser, resendVerification,
} from './firebase.js?v=5d5752073b';
import { openAuth } from './account.js?v=95df279349';
import { onSaved, isSaved, toggleSaved, syncSaved, savedList, clearLocalSaved } from './saved.js?v=23424ffed6';
import { SERVER_URL, SITE_NAME } from './config.js?v=1a666df55a';
import { loaderBlock, showLoader, hideLoader } from './loader.js?v=3ca4f9bec0';
import { parseVideo, videoButton } from './video.js?v=2a53209a67';
import './reviews-web.js?v=5e388bfba4';
import { TRIPS, CATS, PREFS, PREF_GROUPS, T, KW, catFor } from './vocab.js?v=4e75a090ce';
import { mini, TRIP_ICON } from './covers.js?v=c527c1a3bf';
import { startRegistration, startAuthentication } from './vendor/webauthn.js';
// חייב להיות מוגדר לפני כל קוד שרץ בטעינה (רשימת השמורים משתמשת בו מיד)
const fmt = (s) => { const d = new Date(s); return d.getDate() + ' ב' + MONTHS[d.getMonth()]; };
const HEART = (on) => `<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`;

const $ = (id) => document.getElementById(id);
let user = null, dest = null, reviews = [], web = [], rating = 5;
let F = { trip: '', cat: '', prefs: new Set() };
const toast = (t) => { $('toast').textContent = t; $('toast').classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').classList.add('hidden'), 2800); };
document.title = SITE_NAME;

// ================= התחברות =================
const login = (o) => openAuth(o);
const who = (u) => u.isAnonymous ? 'אורח' : ((u.displayName || u.email || '').split(/[ @]/)[0] || 'החשבון שלי');
onAuthStateChanged(auth, (u) => {
  user = u;
  document.querySelectorAll('[data-login]').forEach((b) => {
    b.textContent = u ? who(u) : 'התחברות';
    b.onclick = () => (u ? openMenu(b) : login().catch(() => {}));
  });
  $('delAcc').classList.toggle('hidden', !u);
  syncSaved(u);
});
// תפריט חשבון קטן
function openMenu(btn) {
  let m = $('acctMenu');
  if (!m) { m = document.createElement('div'); m.id = 'acctMenu'; m.className = 'acctmenu hidden'; m.setAttribute('role', 'menu'); document.body.appendChild(m);
    document.addEventListener('click', (e) => { if (!e.target.closest('#acctMenu') && !e.target.closest('[data-login]') && !e.target.closest('#bnAcct')) m.classList.add('hidden'); }); }
  const u = user;
  m.innerHTML = `<div class="am-h">${esc(u.isAnonymous ? 'מחוברים כאורח' : (u.email || u.displayName || ''))}</div>
    <button role="menuitem" data-a="saved">היעדים השמורים שלי (${savedList().length})</button>
    ${u.isAnonymous ? '<button role="menuitem" data-a="upgrade">יצירת חשבון (כדי לכתוב המלצות)</button>' : ''}
    ${!u.isAnonymous && !u.emailVerified ? '<button role="menuitem" data-a="verify">שליחת מייל אימות שוב</button>' : ''}
    ${!u.isAnonymous && u.emailVerified && window.PublicKeyCredential ? '<button role="menuitem" data-a="passkey">הפעלת כניסה עם טביעת אצבע / Face ID</button>' : ''}
    <button role="menuitem" data-a="out">יציאה</button>`;
  if (btn.closest('.bnav')) { m.classList.add('sheet-up'); m.style.top = ''; m.style.left = ''; }
  else { m.classList.remove('sheet-up'); const r = btn.getBoundingClientRect(); m.style.top = (r.bottom + scrollY + 8) + 'px'; m.style.left = Math.max(12, r.left + scrollX) + 'px'; }
  m.classList.toggle('hidden');
  m.querySelectorAll('[data-a]').forEach((b) => b.onclick = async () => {
    m.classList.add('hidden');
    if (b.dataset.a === 'saved') goSaved();
    if (b.dataset.a === 'upgrade') login({ allowGuest: false, signup: true, reason: 'צרו חשבון. היעדים ששמרתם יישארו.' }).catch(() => {});
    if (b.dataset.a === 'verify') { try { await resendVerification(); toast('שלחנו שוב מייל אימות'); } catch (e) { toast('נסו שוב בעוד כמה דקות'); } }
    if (b.dataset.a === 'passkey') {
      try {
        const st = await api('/passkey/status');
        if (!st.registered) await api('/passkey/register/verify', await startRegistration(await api('/passkey/register/options', {})));
        toast('כניסה עם טביעת אצבע הופעלה ✓');
      } catch (e) { if (e.name !== 'NotAllowedError') toast(e.message); }
    }
    if (b.dataset.a === 'out') { await logout(); clearLocalSaved(); toast('יצאתם מהחשבון'); }
  });
}
$('delAcc').onclick = async () => {
  if (!confirm('למחוק את החשבון שלך? כל ההמלצות שכתבת, הדיווחים והיעדים השמורים יימחקו לצמיתות. אי אפשר לבטל את זה.')) return;
  try {
    if (user.isAnonymous || !user.emailVerified) { await deleteDoc(doc(db, 'saved', user.uid)).catch(() => {}); await removeUser(); }
    else { await api('/account/delete', {}); await logout(); }
    clearLocalSaved(); toast('החשבון והמידע שלך נמחקו');
  } catch (e) { toast(e.code === 'auth/requires-recent-login' ? 'מטעמי אבטחה, התחברו מחדש ונסו שוב' : e.message); }
};

// ================= יעדים שמורים =================
function drawSaved(list) {
  const box = $('savedSec'); if (!box) return;
  box.classList.toggle('hidden', !list.length);
  $('savedList').innerHTML = list.map((s) => `<a class="sv" href="#d=${esc(s.id)}" data-sid="${esc(s.id)}">${s.cc ? flag(s.cc) : ''}<span><b>${esc(s.name)}</b><small>${esc(s.country)}${s.from ? ' · ' + esc(fmt(s.from)) : ''}</small></span>
    <button class="svx" data-unsave="${esc(s.id)}" aria-label="הסרה מהשמורים">✕</button></a>`).join('');
  $('savedList').querySelectorAll('[data-sid]').forEach((a) => a.onclick = (e) => {
    if (e.target.closest('[data-unsave]')) { e.preventDefault(); const s = list.find((x) => x.id === e.target.closest('[data-unsave]').dataset.unsave); toggleSaved(s); return; }
    e.preventDefault(); const s = list.find((x) => x.id === a.dataset.sid);
    if (s.from) { $('from').value = s.from; $('to').value = s.to || s.from; }
    openById(s.id);
  });
}
onSaved((l) => { drawSaved(l); drawSaveBtn(); });
function goSaved() {
  if ($('destPage').classList.contains('hidden')) $('savedSec').scrollIntoView({ behavior: 'smooth' });
  else { $('home').click(); setTimeout(() => $('savedSec').scrollIntoView({ behavior: 'smooth' }), 50); }
  if (!savedList().length) toast('עוד לא שמרתם יעדים. לחצו על שמירה בדף של יעד');
}
function drawSaveBtn() {
  const b = $('saveDest'); if (!b || !dest) return;
  const on = isSaved(dest.id);
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  b.innerHTML = `${HEART(on)} ${on ? 'נשמר' : 'שמירה'}`;
}
$('saveDest').onclick = async () => {
  if (!user) { try { await login({ reason: 'כדי לשמור את היעד גם לפעם הבאה' }); } catch (e) { return; } }
  const on = await toggleSaved({ id: dest.id, name: dest.name, country: dest.country, cc: dest.cc, from: $('from').value, to: $('to').value, trip: F.trip });
  toast(on ? `${dest.name} נשמר ביעדים שלך` : 'הוסר מהשמורים');
};

// ================= תמונות =================
// 1. Pexels דרך השרת (צילום גדול ומקצועי)  2. Wikimedia כגיבוי
// מעירים את השרת ברקע כבר כשהאתר נפתח (בתוכנית החינמית הוא נרדם כשאין שימוש)
fetch(SERVER_URL + '/').catch(() => {});
const photoKey = (q, c) => ('v2-' + q + '-' + (c || '')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120) || 'x';
// צילומים נבחרים (Wikimedia Commons, נטענים מיד מהשרתים המהירים של ויקימדיה)
const CURATED = {
  'Rome': { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Colosseum_in_Rome-April_2007-1-_copie_2B.jpg/1280px-Colosseum_in_Rome-April_2007-1-_copie_2B.jpg', big: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Colosseum_in_Rome-April_2007-1-_copie_2B.jpg/1920px-Colosseum_in_Rome-April_2007-1-_copie_2B.jpg', file: 'Colosseum_in_Rome-April_2007-1-_copie_2B.jpg' },
  'Paris': { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Paris_-_The_Eiffel_Tower_in_spring_-_2307.jpg/1280px-Paris_-_The_Eiffel_Tower_in_spring_-_2307.jpg', big: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Paris_-_The_Eiffel_Tower_in_spring_-_2307.jpg/1920px-Paris_-_The_Eiffel_Tower_in_spring_-_2307.jpg', file: 'Paris_-_The_Eiffel_Tower_in_spring_-_2307.jpg' },
  'Bangkok': { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Templo_Wat_Arun%2C_Bangkok%2C_Tailandia%2C_2013-08-22%2C_DD_37.jpg/1280px-Templo_Wat_Arun%2C_Bangkok%2C_Tailandia%2C_2013-08-22%2C_DD_37.jpg', big: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Templo_Wat_Arun%2C_Bangkok%2C_Tailandia%2C_2013-08-22%2C_DD_37.jpg/1920px-Templo_Wat_Arun%2C_Bangkok%2C_Tailandia%2C_2013-08-22%2C_DD_37.jpg', file: 'Templo_Wat_Arun,_Bangkok,_Tailandia,_2013-08-22,_DD_37.jpg' },
  'New York City': { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Midtown_Manhattan_from_Weehawken_September_2021_HDR.jpg/1280px-Midtown_Manhattan_from_Weehawken_September_2021_HDR.jpg', big: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Midtown_Manhattan_from_Weehawken_September_2021_HDR.jpg/1920px-Midtown_Manhattan_from_Weehawken_September_2021_HDR.jpg', file: 'Midtown_Manhattan_from_Weehawken_September_2021_HDR.jpg' },
  'London': { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Tower_Bridge_London_Feb_2006.jpg/1280px-Tower_Bridge_London_Feb_2006.jpg', big: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Tower_Bridge_London_Feb_2006.jpg/1920px-Tower_Bridge_London_Feb_2006.jpg', file: 'Tower_Bridge_London_Feb_2006.jpg' },
  'Barcelona': { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/Sagrada_Familia_01.jpg/1280px-Sagrada_Familia_01.jpg', big: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/Sagrada_Familia_01.jpg/1920px-Sagrada_Familia_01.jpg', file: 'Sagrada_Familia_01.jpg' },
  'waytip hero': { src: 'assets/hero.jpg', big: 'assets/hero.jpg' },
};
async function wvPhoto(en) {
  try {
    const v = await (await fetch(`https://en.wikivoyage.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail|original|name&pithumbsize=1920&titles=${encodeURIComponent(en)}&redirects=1&format=json&origin=*`)).json();
    const p = Object.values(v.query.pages)[0];
    const name = String(p.pageimage || ''), o = p.original || {};
    // רק צילום אמיתי: לא מפה, לא דגל, לא באנר צר
    const photo = /\.jpe?g$/i.test(name) && !/map|karte|carte|locator|location|flag|region|banner|diagram|svg/i.test(name);
    if (photo && p.thumbnail && p.thumbnail.width >= 1000 && o.width / o.height < 2.2) return p.thumbnail.source;
  } catch (e) {}
  return null;
}
// גיבוי אחרון: תמונת הערך בוויקיפדיה (רק צילום, לא מפה/דגל)
async function wikiPhoto(title) {
  if (!title) return null;
  try {
    const v = await (await fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail|name&pithumbsize=1600&titles=${encodeURIComponent(title)}&redirects=1&format=json&origin=*`)).json();
    const p = Object.values(v.query.pages)[0], name = String(p.pageimage || '');
    if (p.thumbnail && /\.jpe?g$/i.test(name) && !/map|locator|location|flag|coat|seal|logo|diagram|svg/i.test(name) && p.thumbnail.width / p.thumbnail.height < 2.6) return p.thumbnail.source;
  } catch (e) {}
  return null;
}
async function cachedPhoto(en, country) {
  try {
    const k = photoKey(en, country);
    const meta = await getDoc(doc(db, 'photoCache', k));
    if (meta.exists() && !meta.data().none) {
      const b = await getDoc(doc(db, 'photoBlobs', k));
      if (b.exists() && b.data().data) return 'data:image/jpeg;base64,' + b.data().data;
    }
  } catch (e) {}
  return null;
}
async function serverPhoto(en, country) {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 7000);
    const r = await fetch(`${SERVER_URL}/photo?q=${encodeURIComponent(en)}&c=${encodeURIComponent(country || '')}`, { signal: ctl.signal });
    clearTimeout(t);
    if (r.ok) { const d = await r.json(); if (d.src) return d.src; }
  } catch (e) {}
  return null;
}
// יעד: קודם הבאנר של היעד מוויקימסע (צילום של העיר עצמה, נטען מהר), ואם אין – צילום מ-Pixabay
async function photoFor(en, country, hero) {
  if (CURATED[en]) return hero || innerWidth > 900 ? CURATED[en].big : CURATED[en].src;
  if (hero) return (await cachedPhoto(en, country)) || (await serverPhoto(en, country)) || (await wvPhoto(en)) || (await wikiPhoto(en)) || (await wikiPhoto(en + ', ' + country)) || (await wikiPhoto(country)) || CURATED['waytip hero'].big;
  return (await wvPhoto(en)) || (await cachedPhoto(en, country)) || (await serverPhoto(en, country)) || (await wikiPhoto(en)) || (await wikiPhoto(country));
}
// מכינים את תמונת הכיסוי מראש (עד כמה שניות), כדי שהדף ייפתח כשהתמונה כבר מוכנה
const preload = (src) => new Promise((res) => { if (!src) return res(null); const i = new Image(); i.decoding = 'async'; i.onload = () => res(src); i.onerror = () => res(null); i.src = src; });
const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(undefined), ms))]);
const ready = {};
function prepareCover(en, country, hero) {
  const k = (hero ? 'h:' : '') + en + '|' + (country || '');
  if (!ready[k]) { const p = photoFor(en, country, hero).then(preload); p.then((s) => { p.done = s; }); ready[k] = p; }
  return ready[k];
}
function photoDiv(src, alt, instant) {
  const d = document.createElement('div');
  d.className = 'photo' + (instant ? ' in' : '');
  d.style.backgroundImage = `url("${String(src).replace(/"/g, '%22')}")`;
  if (alt) { d.setAttribute('role', 'img'); d.setAttribute('aria-label', alt); } else d.setAttribute('aria-hidden', 'true');
  return d;
}
function paint(el, en, country, alt, fallback = 'see', hero = false) {
  const k = (hero ? 'h:' : '') + en + '|' + (country || '');
  const mine = (el._p = (el._p || 0) + 1);
  if (ready[k] && ready[k].done !== undefined) {
    el.innerHTML = ready[k].done ? '' : '<div class="artwait done" aria-hidden="true"></div>';
    if (ready[k].done) el.appendChild(photoDiv(ready[k].done, alt, true));
    return;
  }
  el.innerHTML = '<div class="artwait" aria-hidden="true"></div>';
  prepareCover(en, country, hero).then((src) => {
    if (mine !== el._p) return;
    if (!src) { el.innerHTML = '<div class="artwait done" aria-hidden="true"></div>'; return; }
    const ph = photoDiv(src, alt, false); el.appendChild(ph);
    requestAnimationFrame(() => requestAnimationFrame(() => ph.classList.add('in')));
    setTimeout(() => { if (mine === el._p) el.querySelectorAll('.artwait').forEach((x) => x.remove()); }, 700);
  });
}
function flag(cc) {
  if (!cc) return '';
  const c = String(cc).toLowerCase(), emo = [...c.toUpperCase()].map((ch) => String.fromCodePoint(127397 + ch.charCodeAt(0))).join('');
  // אם התמונה לא נטענת – מנסים פורמט אחר, ובסוף דגל אמוג'י (תמיד מופיע משהו)
  return `<img src="https://flagcdn.com/w80/${c}.png" alt="" data-cc="${c}" data-emo="${emo}" referrerpolicy="no-referrer" onerror="var s=+this.dataset.t||0;this.dataset.t=s+1;if(s===0)this.src='https://flagcdn.com/${c}.svg';else if(s===1)this.src='https://flagpedia.net/data/flags/w160/${c}.png';else this.replaceWith(Object.assign(document.createElement('span'),{textContent:this.dataset.emo,style:'font-size:22px;line-height:1'}))">`;
}

// ================= דף הבית =================
const POPULAR = [
  { id: 3169070, he: 'רומא', en: 'Rome', country: 'Italy', heC: 'איטליה', cc: 'it' },
  { id: 2988507, he: 'פריז', en: 'Paris', country: 'France', heC: 'צרפת', cc: 'fr' },
  { id: 1609350, he: 'בנגקוק', en: 'Bangkok', country: 'Thailand', heC: 'תאילנד', cc: 'th' },
  { id: 5128581, he: 'ניו יורק', en: 'New York City', country: 'United States', heC: 'ארצות הברית', cc: 'us' },
  { id: 2643743, he: 'לונדון', en: 'London', country: 'United Kingdom', heC: 'בריטניה', cc: 'gb' },
  { id: 3128760, he: 'ברצלונה', en: 'Barcelona', country: 'Spain', heC: 'ספרד', cc: 'es' },
];
$('pop').innerHTML = POPULAR.map((p, i) => `<button class="pc" data-i="${i}"><div class="art" id="pa${i}"></div><span class="pheart" role="button" tabindex="0" data-ps="${i}" aria-label="שמירה">${HEART(false)}</span><div class="t"><b>${p.he}</b><span><span class="flag">${flag(p.cc)}</span>${p.heC}</span></div></button>`).join('');
POPULAR.forEach((p, i) => paint($('pa' + i), p.en, p.country));
const popSave = (i) => { const p = POPULAR[i]; toggleSaved({ id: p.id, name: p.he, country: p.heC, cc: p.cc }).then((on) => toast(on ? 'נשמר' : 'הוסר מהשמורים')); };
document.querySelectorAll('.pc').forEach((b) => b.onclick = (e) => { const h = e.target.closest('.pheart'); if (h) { e.stopPropagation(); popSave(+h.dataset.ps); return; } openById(POPULAR[+b.dataset.i].id); });
document.querySelectorAll('.pheart').forEach((h) => h.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); popSave(+h.dataset.ps); } });
onSaved(() => document.querySelectorAll('.pheart').forEach((h) => { const on = isSaved(POPULAR[+h.dataset.ps].id); h.innerHTML = HEART(on); h.classList.toggle('on', on); }));

// ================= תכנון: יעד ← תאריכים ← אופי טיול ← העדפות =================
const W = { id: null, trip: '', cat: '', prefs: new Set() };
let step = 1, timer, lastList = [];
function wzShow() {
  document.querySelectorAll('[data-step]').forEach((x) => x.classList.toggle('hidden', +x.dataset.step !== step));
  document.querySelectorAll('.wz-steps span').forEach((x) => { const n = +x.dataset.s; x.classList.toggle('on', n === step); x.classList.toggle('done', n < step); });
  $('wzBack').style.visibility = step > 1 ? 'visible' : 'hidden';
  $('wzNext').textContent = step < 4 ? 'המשך' : 'הצג המלצות';
  $('wzCount').textContent = `שלב ${step} מתוך 4`;
  chips($('wTrip'), TRIPS, (k) => W.trip === k, (v) => { W.trip = v; wzShow(); }, 'עוד לא יודעים');
  chips($('wCat'), CATS, (k) => W.cat === k, (v) => { W.cat = v; wzShow(); }, 'הכל');
  chipsGrouped($('wPref'), (k) => W.prefs.has(k), (v) => { W.prefs.has(v) ? W.prefs.delete(v) : W.prefs.add(v); wzShow(); });
}
// יעד מהרשימה המהירה: מחפשים את השם באנגלית כדי לקבל את המזהה הנכון
async function choose(p) {
  if (!p.lookup) return pick(p);
  const cc = String(p.country_code || '').toUpperCase();
  try {
    const d = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(p.lookup)}&count=10&language=${isEN ? 'en' : 'he'}&format=json`)).json();
    const rs = d.results || [];
    const r = rs.find((x) => x.country_code === cc && x.feature_code === 'PCLI') || rs.find((x) => x.country_code === cc && x.feature_code !== 'AIRP') || (cc ? null : rs[0]);
    if (r) return pick(r);
  } catch (e) {}
  // מדינה שלמה שלא נמצאה במאגר הערים (למשל קוסטה ריקה): מזהה מיוחד, הפרטים נטענים ב-openById
  if (/^[A-Z]{2}$/.test(cc)) return pick({ id: 'c-' + cc.toLowerCase(), name: isEN ? p.lookup : (p.name || p.lookup), country: '', country_code: cc });
  toast('לא הצלחנו לטעון את היעד, נסו שוב');
}
window.wtChoose = (en, cc) => choose({ lookup: en, country_code: cc.toUpperCase() });
function pick(p) {
  W.id = p.id;
  $('sug').classList.add('hidden');
  $('q').value = p.name; $('q').blur();
  $('picked').innerHTML = `<span class="flag" style="box-shadow:0 0 0 1px #cfe0dc">${flag(p.country_code)}</span>${esc(p.name)}${p.country ? ', ' + esc(p.country) : ''}<button type="button" id="unpick">שינוי</button>`;
  $('picked').classList.remove('hidden');
  $('unpick').onclick = () => { W.id = null; $('picked').classList.add('hidden'); $('q').value = ''; $('q').focus(); };
}
// בטלפון: כשהמקלדת נפתחת, מזיזים את הדף בעדינות כך ששדה היעד נשאר מתחת לסרגל העליון (בלי קפיצה)
$('q').addEventListener('focus', () => {
  if (innerWidth > 900) return;
  setTimeout(() => { const top = $('q').getBoundingClientRect().top + scrollY - 150; window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }, 250);
});
$('q').addEventListener('input', () => {
  W.id = null; $('picked').classList.add('hidden');
  clearTimeout(timer);
  const q = $('q').value.trim();
  if (q.length < 2) { $('sug').classList.add('hidden'); return; }
  // איים ואזורים (קוסמוי, סנטוריני, באלי…) מופיעים מיד, בלי לחכות לרשת
  const ex0 = searchExtra(q).map((p) => ({ id: p.id, name: isEN ? p.en : p.he, country: isEN ? p.countryEn : p.country, country_code: p.cc, admin1: '' }));
  const ex = [...searchPop(q, isEN).filter((p) => !ex0.some((x) => x.name === p.name)), ...ex0].slice(0, 7);
  const draw = (list) => {
    lastList = list;
    $('sug').innerHTML = lastList.map((p, i) => `<li><button type="button" data-i="${i}"><span class="flag" style="box-shadow:0 0 0 1px #ddd">${flag(p.country_code)}</span>${esc(p.name)} <small>${esc([p.admin1, p.country].filter(Boolean).join(', '))}</small></button></li>`).join('') || '<li><small>לא נמצא יעד</small></li>';
    $('sug').classList.remove('hidden');
    $('sug').querySelectorAll('[data-i]').forEach((b) => b.onclick = () => choose(lastList[+b.dataset.i]));
  };
  if (ex.length) draw(ex);
  timer = setTimeout(async () => {
    try {
      const d = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=${isEN ? 'en' : 'he'}&format=json`)).json();
      if ($('q').value.trim() !== q) return;
      const seen = new Set(ex.map((x) => x.name));
      const found = (d.results || []).filter((p) => p.feature_code !== 'AIRP' && !seen.has(p.name));
      lastList = [...ex, ...found].slice(0, 6);
      $('sug').innerHTML = lastList.map((p, i) => `<li><button type="button" data-i="${i}"><span class="flag" style="box-shadow:0 0 0 1px #ddd">${flag(p.country_code)}</span>${esc(p.name)} <small>${esc([p.admin1, p.country].filter(Boolean).join(', '))}</small></button></li>`).join('') || '<li><small>לא נמצא יעד</small></li>';
      $('sug').classList.remove('hidden');
      $('sug').querySelectorAll('[data-i]').forEach((b) => b.onclick = () => choose(lastList[+b.dataset.i]));
    } catch (e) {}
  }, 150);
});
$('wzNext').onclick = () => {
  if (step === 1 && !W.id) { if (lastList[0]) { choose(lastList[0]).then(() => { if (W.id) $('wzNext').click(); }); return; } else { $('q').focus(); toast('הקלידו יעד ובחרו מהרשימה'); return; } }
  if (step === 2 && !$('from').value) { toast('בחרו תאריך התחלה'); return; }
  if (step < 4) { step++; wzShow(); return; }
  openById(W.id, true);
};
$('wzBack').onclick = () => { if (step > 1) { step--; wzShow(); } };
// לחיצה על שם השלב (יעד / תאריכים / אופי הטיול / העדפות) קופצת ישר אליו
document.querySelectorAll('.wz-steps span').forEach((x) => {
  x.setAttribute('role', 'button'); x.tabIndex = 0;
  const go = async () => {
    const n = +x.dataset.s;
    if (n > 1 && !W.id) {
      if (lastList[0]) await choose(lastList[0]);
      if (!W.id) { step = 1; wzShow(); $('q').focus(); toast('קודם בוחרים יעד'); return; }
    }
    step = n; wzShow();
  };
  x.onclick = go; x.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
});

async function openById(id, fromWz) {
  showLoader();
  const x = extraById(String(id));
  if (x) { // אי או אזור מהרשימה שלנו
    dest = { key: x.id, id: x.id, name: isEN ? x.en : x.he, enName: x.en, country: isEN ? x.countryEn : x.country, countryEn: x.countryEn, cc: x.cc, lat: x.lat, lon: x.lon };
    location.hash = 'd=' + x.id;
    await within(prepareCover(dest.enName, dest.countryEn), 2500);
    showDest(fromWz); setTimeout(hideLoader, 150); return;
  }
  const cm = String(id).match(/^c-([a-z]{2})$/i);
  if (cm) {
    try {
      const c = (await (await fetch(`https://restcountries.com/v3.1/alpha/${cm[1]}?fields=name,translations,latlng,cca2`)).json());
      const r = Array.isArray(c) ? c[0] : c, heN = (r.translations && r.translations.heb && r.translations.heb.common) || r.name.common, enN = r.name.common;
      dest = { key: 'c-' + cm[1].toLowerCase(), id: 'c-' + cm[1].toLowerCase(), name: isEN ? enN : heN, enName: enN, country: isEN ? enN : heN, countryEn: enN, cc: r.cca2, lat: r.latlng[0], lon: r.latlng[1] };
      location.hash = 'd=' + dest.id;
      await within(prepareCover(dest.enName, dest.countryEn), 2500);
      showDest(fromWz);
    } catch (e) { toast('לא הצלחתי לטעון את היעד'); }
    finally { setTimeout(hideLoader, 150); }
    return;
  }
  try {
    const [he, en] = await Promise.all([
      fetch(`https://geocoding-api.open-meteo.com/v1/get?id=${id}&language=${isEN ? 'en' : 'he'}`).then((r) => r.json()),
      fetch(`https://geocoding-api.open-meteo.com/v1/get?id=${id}&language=en`).then((r) => r.json()),
    ]);
    dest = { key: 'g' + id, id, name: he.name, enName: en.name, country: he.country || '', countryEn: en.country || '', cc: he.country_code || '', lat: he.latitude, lon: he.longitude };
    location.hash = 'd=' + id;
    await within(prepareCover(dest.enName, dest.countryEn), 2500); // הדף נפתח עם התמונה מוכנה
    showDest(fromWz);
  } catch (e) { toast('לא הצלחתי לטעון את היעד'); }
  finally { setTimeout(hideLoader, 150); }
}
(function fromHash() { const m = location.hash.match(/d=(\d+|a-[a-z0-9-]+|c-[a-z]{2})/); if (m) openById(m[1]); })();
$('home').onclick = (e) => { e.preventDefault(); history.replaceState(null, '', location.pathname); $('saveDest').classList.add('hidden'); $('destPage').classList.add('hidden'); $('landing').classList.remove('hidden'); scrollTo(0, 0); };

// ================= תאריכים =================
const iso = (d) => d.toISOString().slice(0, 10);
function sync(fromBar) {
  const f = fromBar ? $('from2').value : $('from').value;
  let t = fromBar ? $('to2').value : $('to').value;
  if (f && (!t || t < f)) t = f;
  $('from').value = $('from2').value = f; $('to').value = $('to2').value = t;
  if (f) { $('to').min = $('to2').min = f; }
}
['from', 'to'].forEach((id) => $(id).addEventListener('change', () => sync(false)));
['from2', 'to2'].forEach((id) => $(id).addEventListener('change', () => { sync(true); loadWeather(); render(); }));
function months() {
  const f = $('from').value, t = $('to').value || f;
  if (!f) return null;
  const s = new Date(f), e = new Date(t), set = new Set(), d = new Date(s.getFullYear(), s.getMonth(), 1);
  while (d <= e && set.size < 12) { set.add(d.getMonth() + 1); d.setMonth(d.getMonth() + 1); }
  return set;
}


// ================= כפתורי סינון =================
let openP='';
document.querySelectorAll('.fbtn').forEach(b=>b.onclick=e=>{e.stopPropagation();openP=openP===b.dataset.p?'':b.dataset.p;showPanels();const fb=document.querySelector('.fbar');if(openP&&fb.getBoundingClientRect().bottom>innerHeight-90)smoothTo(fb,84,350)});
document.querySelectorAll('.pdone').forEach(b=>b.onclick=()=>{openP='';showPanels();document.querySelector('.fbar').scrollIntoView({behavior:'smooth',block:'nearest'})});
function showPanels(){document.querySelectorAll('.fbtn').forEach(b=>{b.classList.toggle('open',b.dataset.p===openP);b.setAttribute('aria-expanded',b.dataset.p===openP)});document.querySelectorAll('[data-panel]').forEach(p=>p.classList.toggle('hidden',p.dataset.panel!==openP))}
document.addEventListener('click',e=>{if(openP&&!e.composedPath().some(n=>n.classList&&n.classList.contains('fbar'))){openP='';showPanels()}});
function labels(){
  const set=(id,p,txt)=>{document.getElementById(id).textContent=txt;document.querySelector(`.fbtn[data-p="${p}"]`).classList.toggle('has',!!txt)};
  set('lbTrip','trip',F.trip?T[F.trip]:'');set('lbCat','cat',F.cat?T[F.cat]:'');
  set('lbPref','pref',F.prefs.size===1?T[[...F.prefs][0]]:F.prefs.size?F.prefs.size+' נבחרו':'');
  const f=document.getElementById('from').value,t=document.getElementById('to').value;
  document.getElementById('lbDates').textContent=f?`${new Date(f).getDate()}.${new Date(f).getMonth()+1} – ${new Date(t||f).getDate()}.${new Date(t||f).getMonth()+1}`:'';
  document.getElementById('clearF').classList.toggle('hidden',!(F.trip||F.cat||F.prefs.size));
}

// ================= דף יעד =================
function showDest(fromWz) {
  sync(false);
  F = fromWz ? { trip: W.trip, cat: W.cat, prefs: new Set(W.prefs) } : { trip: '', cat: '', prefs: new Set() };
  $('landing').classList.add('hidden'); $('destPage').classList.remove('hidden'); $('sug').classList.add('hidden');
  $('dName').textContent = dest.name; $('wName').textContent = dest.name;
  $('dCountry').textContent = dest.country; $('dFlag').innerHTML = flag(dest.cc);
  paint($('destArt'), dest.enName, dest.countryEn, 'צילום של ' + dest.name);
  $('saveDest').classList.remove('hidden');
  drawSaveBtn();
  scrollTo(0, 0);
  loadWeather(); loadReviews(); loadWeb(); render();
}

async function loadWeather() {
  const f = $('from').value, t = $('to').value || f;
  $('dSub').textContent = (f ? `${fmt(f)} – ${fmt(t)}` : 'בחרו תאריכים') + (F.trip ? ' · ' + T[F.trip] : '');
  if (!f) return;
  const ids = ['fDay', 'fNight', 'fRain'];
  ids.forEach((k) => $(k).classList.add('ld'));
  const my = ++wxSeq;
  const D = 864e5, d0 = new Date(f + 'T00:00:00Z'), d1 = new Date(t + 'T00:00:00Z');
  const days = Math.max(1, Math.round((d1 - d0) / D) + 1);
  const today = new Date(iso(new Date()) + 'T00:00:00Z');
  const daily = 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max';
  const mean = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
  try {
    let tmax, tmin, rain, label;
    if (d1 >= today && d0 - today <= 15 * D) {
      // תאריכים קרובים (עד 16 יום): תחזית אמיתית
      const e = new Date(Math.min(d1, new Date(today.getTime() + 15 * D)));
      const q = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${dest.lat}&longitude=${dest.lon}&start_date=${iso(d0 < today ? today : d0)}&end_date=${iso(e)}&daily=${daily}&timezone=auto`)).json();
      const dd = q.daily;
      tmax = mean(dd.temperature_2m_max); tmin = mean(dd.temperature_2m_min);
      rain = dd.time.map((_, k) => (dd.precipitation_sum[k] >= 1 || (dd.precipitation_probability_max[k] || 0) >= 60 ? 1 : 0)).reduce((x, y) => x + y, 0);
      label = 'תחזית לתאריכים';
      rain = { n: rain, of: dd.time.length };
    } else {
      // רחוק יותר: ממוצע של 5 השנים האחרונות לאותם תאריכים (ולא שנה אחת בודדת)
      const yrs = []; const cur = new Date().getUTCFullYear();
      for (let y = cur - 1; y >= cur - 5; y--) yrs.push(y);
      const res = await Promise.all(yrs.map(async (y) => {
        const a = new Date(d0), b = new Date(d1); const span = d1.getFullYear() - d0.getFullYear();
        a.setUTCFullYear(y); b.setUTCFullYear(y + span);
        if (b - a > 92 * D) b.setTime(a.getTime() + 92 * D);
        if (b >= today - 7 * D) return null;
        try { return (await (await fetch(`https://archive-api.open-meteo.com/v1/archive?latitude=${dest.lat}&longitude=${dest.lon}&start_date=${iso(a)}&end_date=${iso(b)}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`)).json()).daily; } catch (e) { return null; }
      }));
      const ok = res.filter((r) => r && r.time && r.time.length);
      if (!ok.length) throw new Error('no data');
      tmax = mean(ok.map((r) => mean(r.temperature_2m_max))); tmin = mean(ok.map((r) => mean(r.temperature_2m_min)));
      const per = ok.map((r) => ({ n: r.precipitation_sum.filter((x) => x >= 1).length, of: r.time.length }));
      rain = { n: mean(per.map((x) => x.n)), of: per[0].of };
      label = `ממוצע ${ok.length} שנים לתאריכים`;
    }
    if (my !== wxSeq) return;
    const night = Math.round(tmin);
    $('fDay').textContent = Math.round(tmax) + '°'; $('fNight').textContent = night + '°';
    $('fDayT').textContent = label;
    $('fWear').textContent = night < 8 ? 'מעיל חם בערב' : night < 15 ? 'ז׳קט קל בערב' : 'בגדים קלים';
    const rn = Math.round(rain.n);
    $('fRain').textContent = rn === 0 && rain.n > 0 ? 'פחות מיום' : `${rn} מתוך ${rain.of}`;
    $('fRainT').textContent = rain.n > rain.of / 3 ? 'כדאי מטריה' : rain.n >= 1 ? 'יום או יומיים של גשם' : 'רוב הימים יבשים';
  } catch (err) { if (my === wxSeq) { $('fDay').textContent = $('fNight').textContent = $('fRain').textContent = '–'; } }
  if (my === wxSeq) ids.forEach((k) => $(k).classList.remove('ld'));
}
var wxSeq = 0;

let loadingR = false, loadingW = false;
async function loadReviews() {
  reviews = []; loadingR = true; render();
  try {
    const q = query(collection(db, 'reviews'), where('destKey', '==', dest.key), where('status', '==', 'approved'));
    reviews = (await getDocs(q)).docs.map((d) => ({ id: d.id, tags: [], ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (e) {}
  loadingR = false; render();
}

// ================= סינון =================
function chips(el, list, isOn, onClick, all) {
  el.innerHTML = (all ? `<button type="button" class="chip ${isOn('') ? 'on' : ''}" aria-pressed="${isOn('')}" data-v="">${all}</button>` : '') +
    list.map(([k, v]) => `<button type="button" class="chip ${isOn(k) ? 'on' : ''}" aria-pressed="${isOn(k)}" data-v="${k}">${v}</button>`).join('');
  el.querySelectorAll('.chip').forEach((c) => c.onclick = () => onClick(c.dataset.v));
}
function chipsGrouped(el, isOn, onClick) {
  el.innerHTML = PREF_GROUPS.map(([g, list]) => `<div class="cgroup"><div class="cg-title">${g}</div><div class="chips">${
    list.map(([k, v]) => `<button type="button" class="chip ${isOn(k) ? 'on' : ''}" aria-pressed="${isOn(k)}" data-v="${k}">${v}</button>`).join('')}</div></div>`).join('');
  el.querySelectorAll('.chip').forEach((c) => c.onclick = () => onClick(c.dataset.v));
}
function drawFilters() {
  chips($('tripChips'), TRIPS, (k) => F.trip === k, (v) => { F.trip = v; openP = ''; showPanels(); loadWeather(); goTop(); render(); }, 'הכל');
  chips($('catChips'), CATS, (k) => F.cat === k, (v) => { F.cat = v; openP = ''; showPanels(); goTop(); render(); }, 'הכל');
  chipsGrouped($('prefChips'), (k) => F.prefs.has(k), (v) => { F.prefs.has(v) ? F.prefs.delete(v) : F.prefs.add(v); goTop(); render(); });
  labels();
}
$('clearF').onclick = () => { F = { trip: '', cat: '', prefs: new Set() }; loadWeather(); goTop(); render(); };
const passR = (r) => (!F.trip || r.trip === F.trip) && (!F.cat || r.cat === F.cat) && [...F.prefs].every((p) => (r.tags || []).includes(p));
const placeTags = (t) => Object.keys(KW).filter((k) => KW[k].test(t));
const wTags = (w) => [...new Set([...(w.tags || []), ...placeTags((w.name || '') + ' ' + (w.text || '') + ' ' + (w.he || ''))])];
// למה המקום מתאים לסינון: מה סומן ב-OpenStreetMap ומה מוזכר בתיאור
function why(w) {
  const out = [];
  if (F.cat && w.cat === F.cat) out.push([T[F.cat], '']);
  for (const p of F.prefs) {
    if ((w.tags || []).includes(p)) out.push([T[p], w.osm ? 'מסומן במפה' : '']);
    else if (wTags(w).includes(p)) out.push([T[p], 'מוזכר בתיאור']);
  }
  return out;
}
let aiT = 0, aiKey = '', aiData = null, aiLoading = false;
const DIETP = ['kosher', 'vegan', 'vegetarian', 'glutenfree', 'halal', 'shabbat'];
const EATS = ['food', 'cafe', 'streetfood', 'jewish', 'shop'];
// דירוג לפי המסננים: מקומות שמסומנים בדיוק לפי ההעדפות קודם (כשר וכו׳ – מקומות האוכל המתאימים בראש), ואז מה שמתאים לסוג הטיול
const TRIP_FIT = { couple: ['food', 'cafe', 'see', 'beach', 'spa'], honeymoon: ['spa', 'beach', 'food', 'see'], army: ['hike', 'nature', 'tour', 'night', 'streetfood'], backpack: ['streetfood', 'hike', 'nature', 'tour'], solo: ['tour', 'cafe', 'museum', 'see'], girls: ['shop', 'spa', 'cafe', 'food'], friends: ['night', 'food', 'streetfood', 'tour'], bachelor: ['night', 'food', 'tour'], family: ['kidsfun', 'nature', 'beach', 'museum'], teens: ['sport', 'kidsfun', 'beach', 'tour'], multigen: ['see', 'museum', 'food', 'nature'], seniors: ['museum', 'see', 'cafe'], business: ['food', 'cafe'], short: ['see', 'food', 'cafe'] };
const fitScore = (w) => {
  let s = w.curated ? 20 : w.ai ? (w.verified ? 3 : w.src ? 2 : 1) : 0; const tg = wTags(w);
  for (const p of F.prefs) { if ((w.tags || []).includes(p)) s += 6; else if (tg.includes(p)) s += 3; if (DIETP.includes(p) && EATS.includes(w.cat) && tg.includes(p)) s += 4; }
  if (F.trip && (TRIP_FIT[F.trip] || []).includes(w.cat)) s += 1;
  return s;
};
const byFit = (list) => list.map((w, i) => [fitScore(w), i, w]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[2]);
const passW = (w) => (!F.cat || w.cat === F.cat) && [...F.prefs].every((p) => wTags(w).includes(p) || (DIETP.includes(p) && !EATS.includes(w.cat)));
const wText = (w) => w.osm ? w.text : ((!isEN && w.he) ? w.he : (w.text || ''));

function rv(r, inS) {
  const tags = [r.trip && `<span class="tag j">${T[r.trip]}</span>`, r.cat && `<span class="tag">${T[r.cat]}</span>`, ...(r.tags || []).map((t) => `<span class="tag">${T[t] || ''}</span>`)].filter(Boolean).join('');
  return `<article class="rv"><div class="top"><div class="who"><span class="av">${esc((r.userName || '?')[0])}</span><div><b>${esc(r.userName)}</b>
    <small><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12l5 5L20 7"/></svg>מטייל מאומת</small></div></div>
    <span class="stars" role="img" aria-label="דירוג ${r.rating} מתוך 5">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span></div>
    <h4>${r.place ? esc(r.place) : (T[r.cat] || 'טיפ')}</h4><p>${esc(r.text)}</p>${videoButton(r.video)}<div class="tags">${tags}</div>
    <div class="foot"><span>${inS ? 'בעונה שלכם · ' : ''}${MONTHS[r.month - 1]} ${r.year}</span><button class="lnk" data-rep="${r.id}">דיווח</button></div></article>`;
}

// כשהרשימה מתעדכנת (מקומות נוספים מהמפה או מה-AI) – הכרטיס שקוראים עכשיו נשאר באותו מקום על המסך
// באתר בעברית – כל התיאורים שמוצגים מתורגמים לעברית (ומתעדכנים במקום)
let heBusy = false;
async function heFill(list) {
  if (heBusy) return;
  const need = list.filter((w) => !w.osm && !w.ai && !w.curated && w.text && !w.he && !w.heTried);
  if (!need.length) return;
  need.forEach((w) => { w.heTried = true; });
  heBusy = true;
  try { await translateWeb(need); } finally { heBusy = false; }
  if (!isEN && dest) render();
}
// גלילה חלקה משלנו (ב-iOS גלילה חלקה מובנית קופצת בדפים ארוכים): מחשבים את היעד מחדש בכל פריים
function smoothTo(el, offset = 90, ms = 750) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const y0 = scrollY, t0 = performance.now();
  const target = () => (el ? Math.max(0, el.getBoundingClientRect().top + scrollY - offset) : 0);
  if (reduce) { scrollTo(0, target()); return; }
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const stop = () => { cancelled = true; };
  let cancelled = false;
  addEventListener('touchstart', stop, { once: true, passive: true }); addEventListener('wheel', stop, { once: true, passive: true });
  (function step(now) {
    if (cancelled) return;
    const k = Math.min(1, (now - t0) / ms);
    scrollTo(0, y0 + (target() - y0) * ease(k));
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}
// אחרי הוספת סינון: חוזרים חלק לראש הדף (ומבטלים את עיגון המיקום בזמן הגלילה)
let topUntil = 0;
function goTop() { if (scrollY < 300) return; topUntil = performance.now() + 1500; smoothTo(null, 0, 650); }
function keepPlace() {
  if (performance.now() < topUntil) return () => {};
  const cards = [...document.querySelectorAll('#web .pl')];
  const top = cards.find((c) => c.getBoundingClientRect().bottom > 90);
  const lt = $('web').getBoundingClientRect().top;
  // מי שנמצא בתחילת הרשימה נשאר בתחילתה (הרשימה מתמיינת מחדש כשמגיעות המלצות חדשות); עיגון רק למי שגלל עמוק
  if (!top || scrollY < 200 || lt > -700) return () => {};
  const name = top.dataset.n, y = top.getBoundingClientRect().top;
  return () => { const el = [...document.querySelectorAll('#web .pl')].find((c) => c.dataset.n === name); if (el) window.scrollBy(0, el.getBoundingClientRect().top - y); };
}
function render() {
  if (!dest) return;
  drawFilters();
  const m = months();
  const allApproved = reviews;
  const all = reviews.filter(passR);
  const sea = m ? all.filter((r) => m.has(r.month)) : all, oth = m ? all.filter((r) => !m.has(r.month)) : [];
  const active = (F.trip ? 1 : 0) + (F.cat ? 1 : 0) + F.prefs.size;
  $('fCount').textContent = allApproved.length;
  $('fCountT').textContent = `${(m ? allApproved.filter((x) => m.has(x.month)) : allApproved).length} מהעונה שלכם`;
  $('revSub').textContent = `${sea.length} המלצות מהחודשים של הטיול שלכם${active ? ` · ${active} סינונים פעילים` : ''}`;
  $('revMain').innerHTML = loadingR ? loaderBlock('קוראים ביקורות של מטיילים…') : sea.map((r) => rv(r, !!m)).join('') ||
    `<div class="empty" style="grid-column:1/-1"><b>אין עדיין המלצות שמתאימות</b>${active ? 'נסו להסיר חלק מהסינונים, או ' : ''}היו הראשונים לכתוב על ${esc(dest.name)}</div>`;
  $('moreBox').classList.toggle('hidden', !oth.length);
  $('moreSum').textContent = `עוד ${oth.length} המלצות מעונות אחרות ↓`;
  $('revOther').innerHTML = oth.map((r) => rv(r, false)).join('');
  document.querySelectorAll('[data-rep]').forEach((b) => b.onclick = () => report(b.dataset.rep));

  const DIET = ['kosher', 'vegan', 'vegetarian', 'glutenfree', 'halal'];
  const emptyWeb = () => {
    const g = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q + ' ' + dest.enName);
    const k = F.prefs.has('kosher') || F.prefs.has('shabbat');
    if (osmLoading) return `<div class="empty" style="grid-column:1/-1"><b>מחפשים עוד מקומות במפה…</b>זה יכול לקחת כמה שניות</div>`;
    return `<div class="empty" style="grid-column:1/-1"><b>${osmFail ? 'לא הצלחנו לטעון כרגע את המקומות מהמפה' : 'אין ברשימה הזו מקומות שמתאימים לסינון'}</b>`
      + `${osmFail ? '<button class="btn" type="button" id="osmRetry">לנסות לטעון שוב</button> ' : 'ההמלצות של ה-AI למעלה מתאימות לסינון שבחרתם. '}`
      + '</div>';
  };
  const inLang = (w) => !w.wp || w.wp === (isEN ? 'en' : 'he') || !isEN;
  const seenN = new Set(), keyN = (w) => String(w.enTitle || w.name || '').toLowerCase().replace(/[^a-z0-9\u0590-\u05ff]+/g, '');
  const aiItems = (aiData?.picks || []).map((p) => ({ ai: true, verified: p.verified, cat: CATS.some(([k]) => k === p.cat) ? p.cat : /chabad|habad|synagogue|חב"ד|בית כנסת/i.test(p.name + ' ' + p.why) ? 'jewish' : /bakery|מאפי/i.test(p.name + ' ' + p.why) ? 'streetfood' : /grocery|market|supermarket|shop|מכולת|סופר|חנות/i.test(p.name + ' ' + p.why) ? 'shop' : /beach|חוף/i.test(p.name) ? 'beach' : /temple|museum|מקדש|מוזיאון/i.test(p.name) ? 'see' : 'food', name: p.name, text: p.why + (p.address ? ' · ' + p.address : ''), lat: p.lat, lon: p.lon, src: p.src || '', url: p.src || '' }));
  let W = [...web, ...aiItems].filter((w) => inLang(w) && passW(w)).filter((w) => { const k = keyN(w); if (!k || seenN.has(k)) return !k; seenN.add(k); return true; });
  if (F.prefs.size || F.trip) W = byFit(W);
  $('webSub').textContent = !web.length ? '' : `${W.length} מקומות${active ? ' שמתאימים לסינון' : ''}`;
  const dietOn = [...F.prefs].some((p) => DIETP.includes(p));
  const osmNote = !loadingW && dietOn ? (osmLoading ? '<div class="osmnote" style="grid-column:1/-1"><span class="wtspin" style="--s:22px"></span>מחפשים במפה מקומות שמתאימים להעדפות שלכם…</div>' : osmFail ? '<div class="osmnote" style="grid-column:1/-1"><span>לא הצלחנו לטעון כרגע מהמפה את המקומות שמתאימים להעדפות שלכם (למשל כשר). שאר ההמלצות מופיעות למטה.</span><button class="btn" type="button" id="osmRetry">לנסות לטעון שוב</button></div>' : '') : '';
  const anchor = keepPlace();
  $('web').innerHTML = loadingW ? loaderBlock('אוספים המלצות מהרשת…') : osmNote + W.slice(0, webShow).map((w) => {
    const g = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((w.enTitle || w.name) + ' ' + dest.enName);
    const diet = wTags(w).filter((t) => DIET.includes(t)).map((t) => ' · ' + T[t]).join('');
    const tx = wText(w), y = why(w);
    return `<article class="pl" data-n="${esc(w.name)}"><div class="ph${w.img ? ' img' : ''}"${w.img ? ` style="background-image:url('${esc(w.img)}')"` : ''}>${w.img ? '' : mini(w.cat)}</div><span class="k">${T[w.cat]}${diet}${w.curated ? ' · <i class="cur">נבדק על ידי WayTip</i>' : w.ai ? (w.verified ? ' · <i class="cur">הצעת AI · ✓ נמצא במפה</i>' : w.src ? ' · <i class="cur">נמצא ברשת · כדאי לוודא</i>' : ' · <i class="osm">הצעת AI · כדאי לוודא</i>') : w.osm ? ' · <i class="osm">OpenStreetMap</i>' : w.wp ? ' · <i class="osm">ויקיפדיה</i>' : ''}</span><h4>${esc(w.name)}</h4>${y.length ? `<div class="why"><b>מתאים לכם:</b> ${y.map(([t, src]) => `<span>✓ <em>${esc(t)}</em>${src ? ` <small>${src}</small>` : ''}</span>`).join('')}</div>` : ''}${tx ? `<p dir="auto">${tx.length > 260 ? `${esc(tx.slice(0, 240))}<span class="txmore hidden">${esc(tx.slice(240))}</span><button class="dots" type="button" aria-label="הצגת כל הטקסט" title="הצגת כל הטקסט">…</button>` : esc(tx)}</p>` : ''}
      <button class="revbtn" data-q="${esc(w.name + ', ' + dest.enName)}"><span aria-hidden="true">★</span> דירוג וביקורות</button>
      <div class="acts"><a href="${g}" target="_blank" rel="noopener">ביקורות בגוגל</a><a href="https://www.tripadvisor.com/Search?q=${encodeURIComponent(w.name + ' ' + dest.enName)}" target="_blank" rel="noopener">טריפאדווייזר</a>${/^https?:\/\//.test(w.url) ? `<a href="${esc(w.url)}" target="_blank" rel="noopener">${w.wp ? 'ויקיפדיה' : 'אתר'}</a>` : ''}
      <button data-w="${esc(w.name)}" data-c="${w.cat}">כתבו המלצה</button></div></article>`;
  }).join('') || (web.length || osmFail ? emptyWeb() : `<div class="empty" style="grid-column:1/-1"><b>אין מידע מפורט ליעד הזה</b>ראו בקישור למטה</div>`);
  if (!loadingW && W.length > webShow) $('web').insertAdjacentHTML('beforeend', `<div style="grid-column:1/-1;text-align:center"><button class="btn line" type="button" id="webMore">עוד ${Math.min(60, W.length - webShow)} המלצות (מתוך ${W.length})</button></div>`);
  if ($('webMore')) $('webMore').onclick = () => { webShow += 60; render(); };
  anchor();
  if (!isEN && !loadingW) heFill(W.slice(0, webShow));
  $('web').querySelectorAll('.dots').forEach((b) => b.onclick = () => { b.previousElementSibling.classList.remove('hidden'); b.remove(); });
  if ($('osmRetry')) $('osmRetry').onclick = () => loadWeb();
  scheduleAI();
  document.querySelectorAll('[data-w]').forEach((b) => b.onclick = () => { $('fPlace').value = b.dataset.w; $('fCat').value = b.dataset.c; $('s-write').scrollIntoView({ behavior: 'smooth' }); });
}

async function report(reviewId) {
  if (!user || user.isAnonymous) { try { await login({ allowGuest: false, reason: 'כדי לדווח צריך חשבון' }); } catch (e) { return; } }
  const reason = prompt('מה הבעיה בהמלצה? (למשל: פרסומת, מידע לא נכון, תוכן פוגעני, פגיעה בפרטיות, לשון הרע או הפרת זכויות יוצרים)');
  if (!reason) return;
  try { await addDoc(collection(db, 'reports'), { reviewId, uid: auth.currentUser.uid, reason: reason.slice(0, 300), createdAt: serverTimestamp() }); toast('תודה, הדיווח נשלח לבדיקה'); }
  catch (e) { toast('לא הצלחתי לשלוח את הדיווח'); }
}

// ================= מקומות מהרשת (Wikivoyage) =================
function splitParams(s) {
  const parts = []; let cur = '', depth = 0;
  for (let i = 0; i < s.length; i++) {
    const two = s.substr(i, 2);
    if (two === '{{' || two === '[[') { depth++; cur += two; i++; continue; }
    if ((two === '}}' || two === ']]') && depth > 0) { depth--; cur += two; i++; continue; }
    if (s[i] === '|' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += s[i];
  }
  parts.push(cur);
  const p = {};
  parts.slice(1).forEach((x) => { const k = x.indexOf('='); if (k > 0) p[x.slice(0, k).trim().toLowerCase()] = x.slice(k + 1).trim(); });
  return p;
}
function cleanWiki(t) {
  let s = String(t || '');
  for (let n = 0; n < 5; n++) s = s.replace(/\{\{[^{}]*\}\}/g, '');
  return s.replace(/<ref[^>]*>[\s\S]*?<\/ref>|<ref[^>]*\/>/g, '').replace(/<[^>]+>/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, '$1').replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, '$1')
    .replace(/\[https?:\/\/\S+\]/g, '').replace(/'{2,}/g, '').replace(/\s+/g, ' ').trim();
}
export function parseListings(wt) {
  const out = [];
  const re = /\{\{\s*(see|do|eat|drink|buy|sleep|listing)\s*\|/gi;
  let m;
  while ((m = re.exec(wt))) {
    let i = m.index + 2, depth = 1;
    while (i < wt.length && depth > 0) { if (wt.startsWith('{{', i)) { depth++; i += 2; } else if (wt.startsWith('}}', i)) { depth--; i += 2; } else i++; }
    const p = splitParams(wt.slice(m.index + 2, i - 2));
    let type = m[1].toLowerCase();
    if (type === 'listing') type = (p.type || '').toLowerCase();
    const name = cleanWiki(p.name), text = cleanWiki(p.content || p.description || '');
    re.lastIndex = i;
    if (!name) continue;
    const cat = ['see', 'do', 'eat', 'drink', 'buy', 'sleep'].includes(type) ? catFor(type, name, text) : null;
    if (cat) out.push({ cat, name, text, url: (p.url || '').trim() });
  }
  return out;
}
async function loadWeb() {
  web = [];
  const me = dest;
  $('wvLink').href = 'https://en.wikivoyage.org/wiki/' + encodeURIComponent(dest.enName.replace(/ /g, '_'));
  loadingW = true; webShow = 60; webT0 = Date.now(); render();
  // מה שמגיע מהר (ויקימסע, ויקיפדיה) מוצג מיד; המקומות מהמפה מצטרפים כשהם מגיעים
  osmLoading = true;
  const osmP = loadOSM(dest).finally(() => { osmLoading = false; });
  const genP = osmP.then(() => loadOSMGeneral(dest)).catch(() => []);
  const curP = fetch(`${SERVER_URL}/curated?dest=${encodeURIComponent(dest.enName)}&lat=${dest.lat}&lon=${dest.lon}`).then((r) => r.json()).then((j) => (j.places || []).map((p) => ({ curated: true, cat: p.cat, tags: p.tags || [], name: p.name, text: [p.note, p.address].filter(Boolean).join(' · '), url: p.url || '' }))).catch(() => []);
  const [wv, wp, cur] = await Promise.all([loadWV(dest.enName), loadWiki(dest), curP]);
  if (me !== dest) return;
  const names = new Set(wv.map((w) => w.name.toLowerCase()));
  web = [...cur, ...wv, ...wp.filter((w) => !names.has((w.enTitle || '').toLowerCase()))];
  await within(translateWeb(wv), 4000); // תיאורים בעברית (נשמרים, אז רק בפעם הראשונה זה לוקח רגע)
  if (me !== dest) return;
  loadingW = false; render();
  const osm = await osmP;
  if (me !== dest) return;
  if (osm.length) web = [...osm, ...web];
  loadingW = false; render();
  const gen = await genP;
  if (me !== dest || !gen.length) return;
  web = [...web, ...gen];
  render();
}

// ---- ויקימסע: הדף של היעד, ואם יש בו מעט מקומות – גם דפי השכונות / הערים שלו ----
const wvText = (t) => fetch(`https://en.wikivoyage.org/w/api.php?action=parse&page=${encodeURIComponent(t)}&prop=wikitext&redirects=1&format=json&formatversion=2&origin=*`)
  .then((r) => r.json()).then((d) => (d.parse ? d.parse.wikitext : '')).catch(() => '');
async function loadWV(title) {
  const wt = await wvText(title);
  let list = parseListings(wt);
  if (list.length >= 150) return list;
  // דפי משנה (שכונות): Paris/Le Marais וכו׳, ואם אין – הערים המרכזיות שמופיעות בדף
  let subs = [];
  try {
    const d = await (await fetch(`https://en.wikivoyage.org/w/api.php?action=query&list=prefixsearch&pssearch=${encodeURIComponent(title + '/')}&pslimit=8&format=json&origin=*`)).json();
    subs = (d.query?.prefixsearch || []).map((x) => x.title);
  } catch (e) {}
  if (!subs.length) {
    const sec = (wt.match(/==\s*(Cities|Districts|Regions)\s*==([\s\S]*?)\n==[^=]/i) || [])[2] || '';
    subs = [...sec.matchAll(/\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]/g)].map((m) => m[1].trim()).filter((t) => !/:/.test(t));
  }
  subs = [...new Set(subs)].slice(0, 8);
  const more = await Promise.all(subs.map((t) => within(wvText(t), 5000).then((w) => parseListings(w || ''))));
  const seen = new Set(list.map((w) => w.name));
  for (const arr of more) for (const w of arr) if (!seen.has(w.name)) { seen.add(w.name); list.push(w); }
  // שילוב: קצת מכל שכונה ולא הכול מהראשונה
  return list;
}

// ---- ויקיפדיה: אתרים ואטרקציות ליד היעד, בעברית ובאנגלית (חינמי, CC BY-SA) ----
async function wikiNear(lang, d) {
  const u = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${d.lat}|${d.lon}&ggsradius=10000&ggslimit=150&ggsnamespace=0`
    + `&prop=extracts|pageimages|description|langlinks&exintro=1&explaintext=1&exsentences=2&exlimit=max&piprop=thumbnail&pithumbsize=400&lllang=en&lllimit=max&format=json&formatversion=2&origin=*`;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
    const r = await (await fetch(u, { signal: ctl.signal })).json(); clearTimeout(t);
    return (r.query?.pages || []).filter((p) => p.extract && p.extract.length > 60);
  } catch (e) { return []; }
}
// לא מציגים ערים, רחובות, תחנות ומחוזות – רק מקומות שכדאי לבקר בהם
const WP_SKIP = /(city|town|village|municipality|district|neighbou?rhood|commune|county|province|region|street|road|avenue|railway|metro|station|airport|bridge over|river in|electoral|company|school|university|hospital|embassy|hotel chain|עיר|כפר|רובע|שכונה|מחוז|רחוב|תחנת|נמל תעופה|בית ספר|אוניברסיט|בית חולים|שגרירות|חברה)/i;
async function loadWiki(d) {
  if (d.lat == null) return [];
  const [he, en] = await Promise.all([wikiNear('he', d), wikiNear('en', d)]);
  const mk = (p, lang) => {
    const desc = p.description || '';
    if (WP_SKIP.test(desc) || WP_SKIP.test(p.extract.slice(0, 90)) && !/(museum|palace|castle|temple|church|cathedral|park|garden|square|market|monument|מוזיאון|ארמון|מבצר|מקדש|כנסייה|קתדרלה|פארק|גן|כיכר|שוק|אנדרטה)/i.test(desc + p.extract.slice(0, 90))) return null;
    const enTitle = lang === 'en' ? p.title : (p.langlinks || []).find((l) => l.lang === 'en')?.title || '';
    const t = desc + ' ' + p.title + ' ' + p.extract.slice(0, 120);
    const cat = /(synagogue|בית כנסת|חב"ד)/i.test(t) ? 'jewish' : /(museum|gallery|מוזיאון|גלריה)/i.test(t) ? 'museum' : /(beach|חוף)/i.test(t) ? 'beach'
      : /(park|garden|nature reserve|mountain|lake|waterfall|פארק|גן |שמורת|הר |אגם|מפל)/i.test(t) ? 'nature' : /(market|שוק)/i.test(t) ? 'streetfood' : /(restaurant|מסעדה)/i.test(t) ? 'food' : 'see';
    return { wp: lang, cat, name: p.title, enTitle, text: p.extract, he: lang === 'he' ? p.extract : '', img: p.thumbnail?.source || '',
      url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}` };
  };
  return [...he.map((p) => mk(p, 'he')), ...en.map((p) => mk(p, 'en'))].filter(Boolean);
}

// ---- מקומות כשרים / טבעוניים / ללא גלוטן / חלאל ובתי כנסת מ-OpenStreetMap (חינמי, ODbL) ----
const OSM_SETS = [
  ['kosher', '["diet:kosher"~"^(yes|only)$"]'], ['vegan', '["diet:vegan"~"^(yes|only)$"]'], ['glutenfree', '["diet:gluten_free"~"^(yes|only)$"]'],
  ['halal', '["diet:halal"~"^(yes|only)$"]'], ['vegetarian', '["diet:vegetarian"="only"]'], ['jewish', '["amenity"="place_of_worship"]["religion"="jewish"]'],
  ['kosher2', '["kosher"~"^(yes|only)$"]'], ['kname', '["name"~"kosher|chabad|habad|lubavitch|beit chabad|beth chabad|כשר|חב\\"ד|חבד|בית חב",i]'], ['kcuisine', '["cuisine"~"kosher|jewish",i]'],
  ['klimited', '["diet:kosher"~"limited|partial"]'], ['jcomm', '["community"~"jewish",i]'], ['jop', '["operator"~"chabad|habad|jewish",i]'],
];
let osmFail = false, osmLoading = false, webShow = 60, webT0 = 0;
// שאילתה קטנה לכל סוג מקום (שאילתה אחת גדולה נתקעת בשרתי המפה), 3 במקביל, כל אחת מנסה כמה שרתים
const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
async function overpassSets(d, sets, per, deg = 0.3) {
  const dLon = deg / Math.max(0.3, Math.cos(d.lat * Math.PI / 180));
  const bbox = `${d.lat - deg},${d.lon - dLon},${d.lat + deg},${d.lon + dLon}`;
  const one = async (f, i) => {
    const qq = `[out:json][timeout:20][bbox:${bbox}];nwr${f};out center tags ${per};`;
    for (let k = 0; k < MIRRORS.length; k++) {
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
        const r = await fetch(MIRRORS[(i + k) % MIRRORS.length], { method: 'POST', body: 'data=' + encodeURIComponent(qq), signal: ctl.signal });
        clearTimeout(t);
        if (r.ok) return (await r.json()).elements || [];
      } catch (e) {}
    }
    return null;
  };
  const results = [], queue = sets.map((f, i) => [f, i]);
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const [f, i] = queue.shift(); results.push(await one(f, i)); } }));
  return results;
}
// עוד הרבה אפשרויות בכל יעד: מסעדות, בתי קפה, אטרקציות, מוזיאונים, תצפיות וחופים מהמפה
const GEN_SETS = ['["amenity"="restaurant"]["name"]', '["amenity"="cafe"]["name"]', '["leisure"~"^(beach_resort|water_park)$"]["name"]', '["amenity"~"^(spa|massage)$"]["name"]', '["shop"="massage"]["name"]', '["tourism"~"^(attraction|museum|viewpoint|gallery|theme_park|zoo|aquarium)$"]["name"]', '["natural"="beach"]["name"]', '["amenity"~"^(bar|pub|nightclub)$"]["name"]', '["shop"~"^(mall|department_store)$"]["name"]'];
async function loadOSMGeneral(d) {
  if (d.lat == null) return [];
  const res = await overpassSets(d, GEN_SETS, 150, 0.25);
  const seen = new Set();
  return res.filter(Boolean).flat().filter((e) => e.tags && e.tags.name && !seen.has(e.id) && seen.add(e.id)).map(osmItem);
}
async function loadOSM(d) {
  if (d.lat == null) return [];
  osmFail = false;
  // 1) קובץ מוכן מראש ביעדים הפופולריים (מתעדכן כל שבוע ב-GitHub) – מיידי ותמיד עובד
  try {
    const sl = String(d.enName || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const r = await fetch(`data/osm/${sl}.json`);
    if (r.ok) { const j = await r.json(); const seen = new Set(); return (j.elements || []).filter((e) => e.tags && e.tags.name && !seen.has(e.id) && seen.add(e.id)).map(osmItem); }
  } catch (e) {}
  // 2) ישירות מהדפדפן
  const results = await overpassSets(d, OSM_SETS.map(([, f]) => f), 80);
  const okSets = results.filter(Boolean);
  if (okSets.length) {
    const seen = new Set();
    return okSets.flat().filter((e) => e.tags && e.tags.name && !seen.has(e.id) && seen.add(e.id)).map(osmItem);
  }
  osmFail = true;
  return [];
}
function osmItem(e) {
  const g = e.tags;
  const tags = [];
  const nm = (g.name || '') + ' ' + (g['name:en'] || '') + ' ' + (g.cuisine || '') + ' ' + (g.operator || '');
  const chabad = /chabad|habad|חב"ד|חבד|lubavitch/i.test(nm);
  if (/^(yes|only|limited|partial)$/.test(g['diet:kosher'] || g.kosher || '') || /kosher|כשר/i.test(nm) || (chabad && /restaurant|cafe|fast_food|deli/.test((g.amenity || '') + (g.shop || '')))) tags.push('kosher');
  if (chabad || g.religion === 'jewish') tags.push('shabbat');
  if (/^(yes|only)$/.test(g['diet:vegan'] || '')) tags.push('vegan');
  if (/^(yes|only)$/.test(g['diet:vegetarian'] || '')) tags.push('vegetarian');
  if (/^(yes|only)$/.test(g['diet:gluten_free'] || '')) tags.push('glutenfree');
  if (/^(yes|only)$/.test(g['diet:halal'] || '')) tags.push('halal');
  if (g.wheelchair === 'yes') tags.push('access');
  const am = g.amenity || '', sh = g.shop || '';
  const tu = g.tourism || '';
  const cat = am === 'place_of_worship' || (chabad && !/restaurant|cafe|fast_food/.test(am)) ? 'jewish' : /museum|gallery/.test(tu) ? 'museum' : /theme_park|zoo|aquarium/.test(tu) ? 'kidsfun' : tu ? 'see' : g.natural === 'beach' || g.leisure === 'beach_resort' ? 'beach' : g.leisure === 'water_park' ? 'kidsfun' : /spa|massage/.test(am + ' ' + sh) ? 'spa' : /bar|pub|nightclub/.test(am) ? 'night' : /cafe|ice_cream/.test(am) ? 'cafe' : sh ? 'shop' : 'food';
  const it = { osm: true, g, cat, tags, url: g.website || g['contact:website'] || '' };
  Object.defineProperty(it, 'name', { get: () => (isEN ? g['name:en'] : (g['name:he'] || g['name:en'])) || g.name });
  Object.defineProperty(it, 'text', { get: () => osmText(g, tags) });
  return it;
}
function osmText(g, tags) {
  const am = g.amenity || '', sh = g.shop || '', E = isEN;
  const chabad = /chabad|habad|lubavitch|חב"ד/i.test((g.name || '') + (g.operator || ''));
  const K = E ? { restaurant: 'Restaurant', fast_food: 'Fast food', cafe: 'Café', ice_cream: 'Ice cream', bar: 'Bar', place_of_worship: chabad ? 'Chabad house' : 'Synagogue', supermarket: 'Supermarket', bakery: 'Bakery', butcher: 'Butcher', shop: 'Shop', other: 'Place' }
    : { restaurant: 'מסעדה', fast_food: 'מזון מהיר', cafe: 'בית קפה', ice_cream: 'גלידריה', bar: 'בר', place_of_worship: chabad ? 'בית חב"ד' : 'בית כנסת', supermarket: 'סופרמרקט', bakery: 'מאפייה', butcher: 'קצביה', shop: 'חנות', other: 'מקום' };
  const TK = E ? { attraction: 'Attraction', museum: 'Museum', viewpoint: 'Viewpoint', gallery: 'Gallery', theme_park: 'Theme park', zoo: 'Zoo', aquarium: 'Aquarium', beach: 'Beach', pub: 'Pub', nightclub: 'Nightclub', mall: 'Mall', department_store: 'Department store', spa: 'Spa', massage: 'Massage', beach_resort: 'Beach club', water_park: 'Water park' }
    : { attraction: 'אטרקציה', museum: 'מוזיאון', viewpoint: 'נקודת תצפית', gallery: 'גלריה', theme_park: 'פארק שעשועים', zoo: 'גן חיות', aquarium: 'אקווריום', beach: 'חוף', pub: 'פאב', nightclub: 'מועדון', mall: 'קניון', department_store: 'כלבו', spa: 'ספא', massage: 'עיסוי', beach_resort: 'ביץ׳ קלאב', water_park: 'פארק מים' };
  const kind = K[am] || TK[g.tourism] || TK[am] || TK[sh] || TK[g.leisure] || (g.natural === 'beach' ? TK.beach : '') || K[sh] || (sh ? K.shop : K.other);
  const addr = [g['addr:street'] && (g['addr:street'] + (g['addr:housenumber'] ? ' ' + g['addr:housenumber'] : '')), g['addr:city']].filter(Boolean).join(', ');
  const kos = tags.includes('kosher') ? (E ? ' · kosher' + (/only/.test(g['diet:kosher']) ? ' (fully)' : '') : ' כשר' + (/only/.test(g['diet:kosher']) ? ' (מלא)' : '')) : '';
  return [kind + kos, g.cuisine && ((E ? 'Cuisine: ' : 'מטבח: ') + g.cuisine.replace(/;/g, ', ')), addr && ((E ? 'Address: ' : 'כתובת: ') + addr),
    g.opening_hours && ((E ? 'Hours: ' : 'שעות: ') + g.opening_hours), g['kosher:certification'] && ((E ? 'Supervision: ' : 'השגחה: ') + g['kosher:certification'])].filter(Boolean).join(' · ');
}

// ---- תרגום תיאורי ויקימסע לעברית: קודם מהזיכרון במסד הנתונים, ומה שחסר דרך השרת ----
async function sha1(t) { const b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
async function translateWeb(list) {
  if (isEN || !list.length) return;
  const items = list.filter((w) => w.text && !w.he);
  await Promise.all(items.map(async (w) => {
    try { const d = await getDoc(doc(db, 'trCache', 'he-' + await sha1(w.text.slice(0, 480)))); if (d.exists()) w.he = d.data().t; } catch (e) {}
  }));
  const miss = items.filter((w) => !w.he);
  if (!miss.length) return;
  try {
    for (let a = 0; a < miss.length; a += 40) {
      const part = miss.slice(a, a + 40);
      const r = await fetch(SERVER_URL + '/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: 'he', texts: part.map((w) => w.text.slice(0, 480)) }) });
      const { out = [] } = await r.json();
      part.forEach((w, i) => { if (out[i]) w.he = out[i]; });
    }
  } catch (e) {}
}
// היעד שנבחר בטופס: מציגים את השם בשפה הנוכחית
window.addEventListener('langchange', async () => {
  if (!W.id) return;
  try {
    const ex = extraById(W.id);
    if (ex) return pick({ id: ex.id, name: isEN ? ex.en : ex.he, country: isEN ? ex.countryEn : ex.country, country_code: ex.cc });
    const r = await (await fetch(`https://geocoding-api.open-meteo.com/v1/get?id=${W.id}&language=${isEN ? 'en' : 'he'}`)).json();
    if (r && r.id) pick(r);
  } catch (e) {}
});
window.addEventListener('langchange', async () => { // החלפת שפה בלי לטעון מחדש
  if (dest) {
    const x = extraById(String(dest.id));
    if (x) { dest.name = isEN ? x.en : x.he; dest.country = isEN ? x.countryEn : x.country; }
    else { try { const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/get?id=${dest.id}&language=${isEN ? 'en' : 'he'}`)).json(); dest.name = g.name; dest.country = g.country || ''; } catch (e) {} }
    $('dName').textContent = dest.name; $('dCountry').textContent = dest.country; $('wName').textContent = dest.name;
    if (!isEN) await within(translateWeb(web.filter((w) => !w.osm && !w.wp)), 6000);
    render();
  }
});


// ================= המלצות AI לפי החיפוש והסינון =================
// ה-AI בוחר רק מתוך המקומות האמיתיים שנאספו (לא ממציא מקומות ולא כותב ביקורות), ומסביר למה כל אחד מתאים
function scheduleAI() {
  if (!dest || loadingW) { $('aiBox').classList.add('hidden'); return; }
  const inLang = (w) => !w.wp || w.wp === (isEN ? 'en' : 'he');
  const pool = web.filter((w) => inLang(w) && (!F.cat || w.cat === F.cat));
  const good = pool.filter(passW), rest = pool.filter((w) => !passW(w));
  const list = [...byFit(good), ...rest].slice(0, 50);
  const m = months();
  const body = { lang: isEN ? 'en' : 'he', dest: dest.enName, country: dest.country, lat: dest.lat, lon: dest.lon, month: m ? [...m][0] : 0, trip: F.trip, cat: F.cat, prefs: [...F.prefs],
    places: list.map((w) => { const tg = wTags(w).filter((t) => KW[t] || (w.tags || []).includes(t)); return { n: w.name, c: w.cat, t: (tg.length ? '[' + tg.join(',') + '] ' : '') + wText(w).slice(0, 120) }; }) };
  const reqBody = JSON.stringify(body);
  const key = JSON.stringify([dest.key, body.lang, body.month, body.trip, body.cat, body.prefs]);
  if (key === aiKey) { drawAI(); return; }
  // מחכים עד 6 שניות שהמקומות מהמפה ייטענו, ואז שואלים את ה-AI פעם אחת בלבד
  const waited = Date.now() - webT0;
  if (osmLoading && waited < 6000) { clearTimeout(aiT); aiT = setTimeout(scheduleAI, 6000 - waited); return; }
  clearTimeout(aiT);
  aiT = setTimeout(async () => {
    aiKey = key; aiLoading = true; aiData = null; drawAI();
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 60000);
      const r = await fetch(SERVER_URL + '/ai/recs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: reqBody, signal: ctl.signal });
      clearTimeout(t);
      const d = await r.json();
      if (aiKey === key) aiData = d.off ? null : d;
    } catch (e) { if (aiKey === key) aiData = null; }
    if (aiKey === key) { aiLoading = false; drawAI(); render(); }
  }, 700);
}
function drawAI() {
  const box = $('aiBox');
  if (aiLoading) { box.classList.remove('hidden'); box.innerHTML = `<h3>המלצות AI בשבילכם</h3>${loaderBlock('ה-AI בוחר מקומות שמתאימים לחיפוש שלכם…')}`; return; }
  if (!aiData || (!aiData.picks?.length && !aiData.tips?.length)) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  const g = (n) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(n + ' ' + dest.enName);
  box.classList.remove('hidden');
  box.innerHTML = `<h3>המלצות AI בשבילכם</h3>
    <p class="ainote">נבחר על ידי בינה מלאכותית לפי היעד, התאריכים, אופי הטיול והסינון. מקומות שנמצאו במפה מסומנים ✓, ואת המסומנים "כדאי לוודא" בדקו לפני שהולכים. אלה לא ביקורות של מטיילים, אז בדקו שעות וכשרות מול המקום עצמו.</p>
    ${aiData.picks.length ? `<p class="ainote"><b>${aiData.picks.length} מקומות שה-AI הציע נוספו לרשימה למטה</b>, מסודרים לפי הסינון שלכם.</p>` : ''}
    ${aiData.tips?.length ? `<div class="aitips"><b>טיפים לטיול שלכם</b><ul>${aiData.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}`;
}

// ================= הצעת מקום שחסר (נכנס לאישור בדף הניהול) =================
$('sgTags').innerHTML = [['kosher', 'כשר'], ['shabbat', 'שומרי שבת'], ['vegan', 'טבעוני'], ['vegetarian', 'צמחוני'], ['glutenfree', 'ללא גלוטן'], ['halal', 'חלאל'], ['kids', 'ילדים']].map(([k, v]) => `<label><input type="checkbox" value="${k}"> ${v}</label>`).join('');
$('sgSend').onclick = async () => {
  const say = (t, ok) => { $('sgMsg').textContent = t; $('sgMsg').className = 'amsg ' + (ok ? 'ok' : 'err'); };
  const name = $('sgName').value.trim();
  if (!dest || name.length < 2) return say('כתבו את שם המקום');
  if (!user || user.isAnonymous) { try { await login({ allowGuest: false, reason: 'כדי להציע מקום צריך חשבון' }); } catch (e) { return; } }
  try {
    $('sgSend').classList.add('busy');
    await api('/place/suggest', { dest: dest.enName, destName: dest.enName, cc: dest.cc, destLat: dest.lat, destLon: dest.lon, name, cat: $('sgCat').value, tags: [...$('sgTags').querySelectorAll('input:checked')].map((x) => x.value), address: $('sgAddr').value, url: $('sgUrl').value, note: $('sgNote').value });
    say('תודה! המקום נשלח לאישור ויופיע באתר אחרי בדיקה', true);
    ['sgName', 'sgAddr', 'sgUrl', 'sgNote'].forEach((id) => { $(id).value = ''; }); $('sgTags').querySelectorAll('input').forEach((x) => { x.checked = false; });
  } catch (e) { say(e.message); } finally { $('sgSend').classList.remove('busy'); }
};

// ================= טופס המלצה =================
$('fCat').innerHTML = CATS.map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('fTrip').innerHTML = TRIPS.map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('fMonth').innerHTML = MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
$('fMonth').value = new Date().getMonth() + 1;
const Y = new Date().getFullYear();
$('fYear').innerHTML = Array.from({ length: 11 }, (_, i) => `<option>${Y - i}</option>`).join('');
const fTags = new Set();
function drawTags() { chipsGrouped($('fTags'), (k) => fTags.has(k), (v) => { fTags.has(v) ? fTags.delete(v) : fTags.add(v); drawTags(); }); }
drawTags();
function drawRate() {
  $('rate').innerHTML = [1, 2, 3, 4, 5].map((i) => `<button type="button" class="${i <= rating ? 'on' : ''}" data-r="${i}" aria-label="${i} כוכבים">★</button>`).join('');
  $('rate').querySelectorAll('button').forEach((b) => b.onclick = () => { rating = +b.dataset.r; drawRate(); });
}
drawRate();
const fmsg = (t, c = 'info') => $('fMsg').innerHTML = t ? `<div class="msg ${c}">${esc(t)}</div>` : '';

async function api(path, body) {
  const token = await auth.currentUser.getIdToken();
  const r = await fetch(SERVER_URL + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'שגיאה בשרת');
  return d;
}

$('send').onclick = async () => {
  const review = {
    dest: dest.name, destKey: dest.key, cat: $('fCat').value, trip: $('fTrip').value, tags: [...fTags],
    place: $('fPlace').value, text: $('fText').value, rating, month: +$('fMonth').value, year: +$('fYear').value,
  };
  if (review.text.trim().length < 30) { fmsg('ההמלצה קצרה מדי – כתבו לפחות 30 תווים', 'err'); return; }
  const vurl = $('fVideo').value.trim();
  if (vurl && parseVideo(vurl) === false) { fmsg('הקישור לסרטון לא נראה תקין. העתיקו אותו מכפתור "שיתוף" בטיקטוק או באינסטגרם.', 'err'); $('fVideo').focus(); return; }
  review.videoUrl = vurl;
  if (!$('fAgree').checked) { fmsg('כדי לשלוח, סמנו את תיבת ההצהרה ואת ההסכמה לתנאי השימוש', 'err'); $('fAgree').focus(); return; }
  review.agree = true;
  if (!window.PublicKeyCredential) { fmsg('הדפדפן הזה לא תומך בטביעת אצבע / Face ID. נסו מהטלפון בדפדפן מעודכן.', 'err'); return; }
  if (!user || user.isAnonymous) { try { await login({ allowGuest: false, reason: 'כדי לכתוב המלצה צריך חשבון, כדי שנדע שאתם אנשים אמיתיים' }); } catch (e) { return; } }
  if (!auth.currentUser.emailVerified) { await auth.currentUser.reload().catch(() => {}); }
  if (!auth.currentUser.emailVerified) { fmsg('כמעט סיימנו: אשרו את כתובת המייל דרך הקישור ששלחנו אליכם, ואז שלחו שוב. לא קיבלתם? לחצו על שם החשבון למעלה ← "שליחת מייל אימות שוב".', 'err'); return; }
  $('send').disabled = true; $('send').classList.add('busy');
  try {
    fmsg('מתחבר… (בפעם הראשונה זה יכול לקחת עד דקה)');
    const st = await api('/passkey/status');
    if (!st.registered) {
      fmsg('פעם ראשונה: מאשרים את הטלפון שלכם עם טביעת אצבע או Face ID');
      const opts = await api('/passkey/register/options', {});
      await api('/passkey/register/verify', await startRegistration(opts));
    }
    fmsg('מאשרים את ההמלצה עם טביעת אצבע או Face ID');
    const assertion = await startAuthentication(await api('/review/options', {}));
    await api('/review/submit', { assertion, review });
    fmsg('תודה. ההמלצה נשלחה ותופיע באתר אחרי אישור.', 'ok');
    $('fText').value = ''; $('fPlace').value = ''; $('fVideo').value = ''; $('fAgree').checked = false; fTags.clear(); drawTags();
  } catch (e) {
    fmsg(e.name === 'NotAllowedError' ? 'האימות בוטל. נסו שוב.' : e.message, 'err');
  } finally { $('send').disabled = false; $('send').classList.remove('busy'); }
};

// תאריכי ברירת מחדל: שבוע, בעוד חודש
// תאריכים: מתחילים מהיום, ואי אפשר לבחור תאריך שכבר עבר
const localISO = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
(() => {
  const a = new Date(), b = new Date(); b.setDate(b.getDate() + 7);
  ['from', 'from2', 'to', 'to2'].forEach((id) => { $(id).min = localISO(a); });
  $('from').value = localISO(a); $('to').value = localISO(b); sync(false);
})();
wzShow();

// שורת "איזה טיול אתם מתכננים?"
const TI = { heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', ring: '<circle cx="12" cy="14" r="6"/><path d="M9 4h6l-3 4z"/>', mount: '<path d="M3 20l6-10 4 6 3-4 5 8z"/>', pack: '<rect x="6" y="6" width="12" height="15" rx="3"/><path d="M9 6V4h6v2M6 13h12"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>', users: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M15 20a4 4 0 0 1 7-2.6"/>', glass: '<path d="M7 3h10l-1 7a4 4 0 0 1-8 0z"/><path d="M12 14v6M8 21h8"/>' };
const TRIP_CARD = { couple: ['heart', 'מסעדות שקטות, תצפיות ומלונות רומנטיים'], honeymoon: ['ring', 'רגעים מיוחדים ושדרוגים ששווה לבקש'], army: ['mount', 'מסלולים, הוסטלים ומה שבאמת שווה את הכסף'], backpack: ['pack', 'זול, חכם ובלי לוותר על החוויה'], solo: ['user', 'בטיחות, מפגשים ומקומות נוחים לבד'], girls: ['bag', 'שופינג, ספא ובתי קפה יפים'], friends: ['users', 'אוכל, לילה וחוויות קבוצתיות'], bachelor: ['glass', 'מסיבות, ברים ופעילויות לקבוצה'] };
$('inspo').innerHTML = TRIPS.slice(0, 8).map(([k, v]) => { const [ic, d] = TRIP_CARD[k] || ['heart', '']; return `<button type="button" class="ins" data-t="${k}"><svg class="ins-ic" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${TI[ic]}</svg><b>${v}</b><span class="ins-d">${d}</span></button>`; }).join('');
document.querySelectorAll('.ins').forEach((b) => b.onclick = () => { W.trip = b.dataset.t; wzShow(); $('wz').scrollIntoView({ behavior: 'smooth', block: 'center' }); toast('נבחר: ' + T[b.dataset.t]); });

// רמז גלילה בתחתית התמונה
$('addRev').onclick = () => smoothTo($('s-write'), 100);
document.querySelectorAll('.cue').forEach((c) => c.onclick = () => document.getElementById(c.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' }));
addEventListener('scroll', () => document.querySelectorAll('.cue').forEach((c) => c.classList.toggle('gone', scrollY > 60)), { passive: true });

// שפה: כפתור החלפה בתפריט העליון, ותרגום הממשק לאנגלית כשנבחרה

// ================= תפריט תחתון (בטלפון) =================
try { (() => {
  const nb = document.querySelector('.bnav'); if (!nb) return;
  // בועה זכוכית שגולשת לכפתור הנבחר (כמו בתפריט של האייפון)
  const pill = document.createElement('span'); pill.className = 'bpill'; pill.setAttribute('aria-hidden', 'true'); nb.prepend(pill);
  const place = () => { const b = nb.querySelector('button.on'); if (!b) return; pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`; };
  const on = (id) => { nb.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b.id === id); b.setAttribute('aria-current', b.id === id ? 'page' : 'false'); }); place(); };
  requestAnimationFrame(place); addEventListener('resize', place); addEventListener('langchange', () => setTimeout(place, 50));
  // בגלילה למטה התפריט מתכווץ, בגלילה למעלה חוזר
  let lastY = scrollY;
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - lastY) < 28) return; const want = y > lastY && y > 160; if (want !== nb.classList.contains('mini')) nb.classList.toggle('mini', want); lastY = y; }, { passive: true });
  nb.addEventListener('transitionend', place);
  $('bnHome').onclick = () => { $('home').click(); on('bnHome'); };
  $('bnSearch').onclick = () => { if (!$('destPage').classList.contains('hidden')) $('home').click(); setTimeout(() => { $('wz').scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); on('bnSearch'); };
  $('bnSaved').onclick = () => { goSaved(); on('bnSaved'); };
  $('bnAcct').onclick = (e) => { e.stopPropagation(); if (user) openMenu($('bnAcct')); else login().catch(() => {}); };
})(); } catch (e) { console.error(e); setTimeout(() => { throw e; }); }
$('langSlot').replaceWith(langButton());
startI18n();
window.__wtReady = true; try { sessionStorage.removeItem('wtReload'); } catch (e) {}
