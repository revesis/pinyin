#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从字频表生成 IME 倒排字典：音节 -> 按词频排序的候选字。
输入: data/char-freq.utf8.txt (Jun Da 现代汉语字频表, UTF-8, Tab 分隔, 含拼音)
输出: src/dict.json  { "ni": "你呢尼…", ... }
用法: python3 build.py   (或 npm run dict)
"""
import re, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'data', 'char-freq.utf8.txt')
OUT = os.path.join(HERE, 'src', 'dict.json')
CAP = 60  # 每个音节最多保留多少候选字

rows = []  # (char, freq, {base_syllables})
with open(SRC, encoding='utf-8') as fh:
    for ln in fh:
        if ln.startswith('/*') or ln.startswith('#') or not ln.strip():
            continue
        p = ln.rstrip('\n').split('\t')
        if len(p) < 5:
            continue
        ch = p[1].strip()
        if len(ch) != 1 or not ('一' <= ch <= '鿿'):
            continue
        try:
            freq = int(p[2])
        except ValueError:
            continue
        bases = set()
        for py in p[4].split('/'):
            py = re.sub(r'\d+$', '', py.strip().lower())  # 去声调数字
            py = py.replace('u:', 'v')                     # ü -> v
            py = re.sub(r'[^a-z]', '', py)
            if py:
                bases.add(py)
        if bases:
            rows.append((ch, freq, bases))

rows.sort(key=lambda r: -r[1])  # 高频在前
d = {}
for ch, freq, bases in rows:
    for b in bases:
        lst = d.setdefault(b, [])
        if ch not in lst and len(lst) < CAP:
            lst.append(ch)
d = {k: ''.join(v) for k, v in d.items()}

with open(OUT, 'w', encoding='utf-8') as fh:
    json.dump(d, fh, ensure_ascii=False, separators=(',', ':'))

print('syllables: %d  chars indexed: %d  bytes: %d'
      % (len(d), len(rows), os.path.getsize(OUT)))
