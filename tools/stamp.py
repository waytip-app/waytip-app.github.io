#!/usr/bin/env python3
"""מעדכן אוטומטית את ?v= בכל הפניה לקובץ js/css מקומי, לפי תוכן הקובץ (וכל מה שהוא מייבא).
כך כתובת הקובץ משתנה אם ורק אם התוכן שלו (או של תלות שלו) השתנה – אין יותר תערובת של קבצים ישנים וחדשים.
להריץ לפני כל העלאה:  python3 tools/stamp.py"""
import re, hashlib, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = re.compile(r'((?:\./)?[A-Za-z0-9_\-/]+\.(?:js|css))\?v=[0-9A-Za-z]+')
files = [f for f in os.listdir(ROOT) if f.endswith(('.js', '.css', '.html')) and os.path.isfile(os.path.join(ROOT, f))]
raw = {f: open(os.path.join(ROOT, f), encoding='utf-8').read() for f in files}
norm = lambda t: REF.sub(lambda m: m.group(1), t)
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
print(f'stamped {changed} files')
