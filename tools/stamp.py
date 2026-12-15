#!/usr/bin/env python3
"""מעדכן אוטומטית את ?v= בכל הפניה לקובץ js/css מקומי, לפי תוכן הקובץ (וכל מה שהוא מייבא).
כך כתובת הקובץ משתנה אם ורק אם התוכן שלו (או של תלות שלו) השתנה – אין יותר תערובת של קבצים ישנים וחדשים.
להריץ לפני כל העלאה:  python3 tools/stamp.py"""
import re, hashlib, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = re.compile(r'((?:\./)?[A-Za-z0-9_\-/]+\.(?:js|css))\?v=[0-9A-Za-z]+')
files = [f for f in os.listdir(ROOT) if f.endswith(('.js', '.css', '.html')) and os.path.isfile(os.path.join(ROOT, f))]
raw = {f: open(os.path.join(ROOT, f), encoding='utf-8').read() for f in files}
MARK = re.compile(r"/\*V\*/'[0-9a-f]*'")
norm = lambda t: MARK.sub("/*V*/''", REF.sub(lambda m: m.group(1), t))
def deps(f):
    out = []
    for m in REF.finditer(raw[f]):
        d = m.group(1).lstrip('./') if m.group(1).startswith('./') else m.group(1)
        if d in raw and d != f and d not in out: out.append(d)
    return out
memo = {}
def h(f, stack=()):
    if f in memo: return memo[f]
    if f in stack: return ''
    parts = [hashlib.sha1(norm(raw[f]).encode()).hexdigest()]
    for d in sorted(deps(f)): parts.append(h(d, stack + (f,)))
    memo[f] = hashlib.sha1('|'.join(parts).encode()).hexdigest()[:10]
    return memo[f]
changed = 0
for f in files:
    def rep(m):
        p = m.group(1); d = p[2:] if p.startswith('./') else p
        return f'{p}?v={h(d)}' if d in raw else m.group(0)
    new = REF.sub(rep, raw[f])
    if new != raw[f]:
        open(os.path.join(ROOT, f), 'w', encoding='utf-8').write(new); changed += 1
# גרסה כוללת: index.html בודק מול version.json (בלי מטמון) ואם הוא ישן – מרענן את עצמו
total = hashlib.sha1('|'.join(h(f) for f in sorted(files)).encode()).hexdigest()[:10]
ip = os.path.join(ROOT, 'index.html'); t = open(ip, encoding='utf-8').read()
t2 = MARK.sub("/*V*/'" + total + "'", t)
if t2 != t: open(ip, 'w', encoding='utf-8').write(t2); changed += 1
vp = os.path.join(ROOT, 'version.json'); vj = '{"v":"' + total + '"}\n'
if not os.path.exists(vp) or open(vp).read() != vj: open(vp, 'w').write(vj); changed += 1
print(f'stamped {changed} files, version {total}')
