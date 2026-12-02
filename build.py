#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate the IME reverse dictionary: syllable -> candidate chars ranked by frequency.

Input:  data/char-freq.utf8.txt  (Jun Da modern Chinese character frequency list,
                                   UTF-8, tab-separated, includes pinyin)
Output: src/dict.json            e.g. { "ni": "...", ... }
Usage:  python3 build.py   (or: npm run dict)
"""
import re, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'data', 'char-freq.utf8.txt')
OUT = os.path.join(HERE, 'src', 'dict.json')
CAP = 60  # max candidate characters kept per syllable

rows = []  # (char, freq, {base_syllables})
with open(SRC, encoding='utf-8') as fh:
    for ln in fh:
        if ln.startswith('/*') or ln.startswith('#') or not ln.strip():
            continue
        p = ln.rstrip('\n').split('\t')
        if len(p) < 5:
            continue
        ch = p[1].strip()
        if len(ch) != 1 or not (0x4e00 <= ord(ch) <= 0x9fff):
            continue
        try:
            freq = int(p[2])
        except ValueError:
            continue
        bases = set()
        for py in p[4].split('/'):
            py = re.sub(r'\d+$', '', py.strip().lower())  # drop tone number
            py = py.replace('u:', 'v')                     # u-umlaut -> v
            py = re.sub(r'[^a-z]', '', py)
            if py:
                bases.add(py)
        if bases:
            rows.append((ch, freq, bases))

rows.sort(key=lambda r: -r[1])  # most frequent first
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
