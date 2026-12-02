#!/usr/bin/env bash
# Download the large source corpora used to build the dictionaries.
# They are gitignored (tens of MB); the generated src/dict.json and
# src/words.json are what the app ships.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data

echo "Fetching CC-CEDICT (words + pinyin)..."
curl -fsSL -A "dict-builder/1.0" \
  "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz" \
  | gunzip -c > data/cedict.u8

echo "Fetching jieba corpus dict (word frequency)..."
curl -fsSL "https://raw.githubusercontent.com/fxsjy/jieba/master/jieba/dict.txt" \
  -o data/jieba.txt

echo "Done. Now run:  npm run dict && npm run words && npm run build"
