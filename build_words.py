#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the phrase dictionary: concatenated toneless pinyin -> words (ranked).

Input:  data/cedict.u8           (CC-CEDICT, UTF-8 - supplies words + pinyin)
        data/jieba.txt           (jieba corpus dict - supplies word frequency for ranking)
        data/char-freq.utf8.txt  (char frequency - fallback ranking signal)
Output: src/words.json           e.g. { "ruanjian": ["软件", ...], ... }
Usage:  python3 build_words.py   (or: npm run words)
"""
import re, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
CEDICT = os.path.join(HERE, 'data', 'cedict.u8')
JIEBA = os.path.join(HERE, 'data', 'jieba.txt')
FREQ = os.path.join(HERE, 'data', 'char-freq.utf8.txt')
OUT = os.path.join(HERE, 'src', 'words.json')

MINW, MAXW = 2, 4   # word length in characters
TOPN = 12           # max words kept per pinyin key

def is_cjk(s):
    return all(0x4e00 <= ord(c) <= 0x9fff for c in s)

# char frequency (higher = more common); used to rank words
charfreq = {}
with open(FREQ, encoding='utf-8') as fh:
    for ln in fh:
        if ln.startswith('/*') or ln.startswith('#') or not ln.strip():
            continue
        p = ln.rstrip('\n').split('\t')
        if len(p) >= 3 and len(p[1].strip()) == 1:
            try:
                charfreq[p[1].strip()] = int(p[2])
            except ValueError:
                pass

# word frequency from jieba corpus dict (primary ranking signal)
wordfreq = {}
with open(JIEBA, encoding='utf-8') as fh:
    for ln in fh:
        p = ln.split(' ')
        if len(p) >= 2:
            try:
                wordfreq[p[0]] = int(p[1])
            except ValueError:
                pass

def word_score(w):
    # jieba corpus frequency dominates; char frequency breaks ties for
    # words jieba does not know (kept small so known words always rank above).
    return wordfreq.get(w, 0) * 100000 + sum(charfreq.get(c, 0) for c in w) // 100000

line_re = re.compile(r'^\S+\s+(\S+)\s+\[([^\]]+)\]')
buckets = {}  # pinyinkey -> { word: score }
with open(CEDICT, encoding='utf-8') as fh:
    for ln in fh:
        if ln.startswith('#'):
            continue
        m = line_re.match(ln)
        if not m:
            continue
        simp, py = m.group(1), m.group(2)
        if not (MINW <= len(simp) <= MAXW) or not is_cjk(simp):
            continue
        key_parts = []
        ok = True
        for syl in py.split(' '):
            syl = re.sub(r'\d+$', '', syl.strip().lower()).replace('u:', 'v')
            syl = re.sub(r'[^a-z]', '', syl)
            if not syl:
                ok = False
                break
            key_parts.append(syl)
        if not ok or len(key_parts) != len(simp):
            continue
        key = ''.join(key_parts)
        b = buckets.setdefault(key, {})
        sc = word_score(simp)
        if simp not in b or sc > b[simp]:
            b[simp] = sc

out = {}
for key, b in buckets.items():
    ranked = sorted(b.items(), key=lambda kv: -kv[1])
    out[key] = [w for w, _ in ranked[:TOPN]]

with open(OUT, 'w', encoding='utf-8') as fh:
    json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))

print('word keys: %d  bytes: %d' % (len(out), os.path.getsize(OUT)))
for t in ['ruanjian', 'ceshi', 'nihao', 'beijing', 'zhongguo', 'ruanjianceshi', 'mima', 'zhanghao']:
    print(' ', t, '->', out.get(t, [])[:5])
