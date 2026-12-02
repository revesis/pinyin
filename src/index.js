import './styles.css';
import DICT from './dict.json';

var SYLS = Object.keys(DICT);
var MAXLEN = 6; // longest pinyin syllable length (e.g. zhuang)
var buf = '';   // raw pinyin buffer (lowercase a-z and v)

var out = document.getElementById('out');
var pybufEl = document.getElementById('pybuf');
var candsEl = document.getElementById('cands');
var hidden = document.getElementById('hidden');

function longestSyl(s) { // longest valid syllable prefix of s
  for (var L = Math.min(MAXLEN, s.length); L >= 1; L--) {
    var p = s.slice(0, L);
    if (DICT[p]) return p;
  }
  return '';
}

function segment(s) { // greedy split into { segs:[...], rest }
  var segs = [], i = 0;
  while (i < s.length) {
    var p = longestSyl(s.slice(i));
    if (!p) return { segs: segs, rest: s.slice(i) };
    segs.push(p);
    i += p.length;
  }
  return { segs: segs, rest: '' };
}

function render() {
  var r = segment(buf);
  var segs = r.segs, rest = r.rest;
  var key = segs.length ? segs[0] : longestSyl(rest);
  var cands = key ? DICT[key] : '';

  if (!buf) {
    pybufEl.innerHTML = '<span class="ph">Type pinyin here...</span>';
  } else {
    var html = '';
    for (var idx = 0; idx < segs.length; idx++) {
      var sg = segs[idx];
      html += '<span class="' + (idx === 0 ? 'cur' : 'seg') + '">' + sg + '</span>' +
              ((idx < segs.length - 1 || rest) ? "'" : '');
    }
    if (rest) html += '<span class="' + (segs.length ? 'seg' : 'cur') + '">' + rest + '</span>';
    pybufEl.innerHTML = html;
  }

  candsEl.innerHTML = '';
  var list = cands ? cands.split('').slice(0, 40) : [];
  for (var i = 0; i < list.length; i++) {
    (function (ch, n) {
      var d = document.createElement('div');
      d.className = 'cand';
      d.innerHTML = (n < 9 ? '<span class="n">' + (n + 1) + '</span>' : '') + '<span>' + ch + '</span>';
      d.onclick = function () { pick(n); };
      candsEl.appendChild(d);
    })(list[i], i);
  }
  window._curKey = key;
  window._curList = list;
}

function commitChar(ch) {
  insertOut(ch);
  var segs = segment(buf).segs;
  var removeLen = segs.length ? segs[0].length : (longestSyl(buf) || buf).length;
  buf = buf.slice(removeLen);
  render();
}

function pick(i) {
  var list = window._curList || [];
  if (!list[i]) return;
  commitChar(list[i]);
}

function insertOut(text) {
  var s = out.selectionStart, e = out.selectionEnd;
  if (s != null && document.activeElement === out) {
    out.value = out.value.slice(0, s) + text + out.value.slice(e);
    var p = s + text.length;
    out.selectionStart = out.selectionEnd = p;
  } else {
    out.value += text;
  }
}

function handleKey(ch) {
  if (/^[a-z]$/.test(ch)) { buf += ch; render(); }
}

document.addEventListener('keydown', function (e) {
  if (document.activeElement === out && buf === '') return;
  var k = e.key;
  if (/^[a-zA-Z]$/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault(); handleKey(k.toLowerCase()); return;
  }
  if (buf !== '') {
    if (k === ' ') { e.preventDefault(); pick(0); return; }
    if (/^[1-9]$/.test(k)) { e.preventDefault(); pick(parseInt(k, 10) - 1); return; }
    if (k === 'Backspace') { e.preventDefault(); buf = buf.slice(0, -1); render(); return; }
    if (k === 'Enter' || k === 'Escape') { e.preventDefault(); buf = ''; render(); return; }
    if (k === "'") { e.preventDefault(); return; }
  }
});

pybufEl.addEventListener('click', function () { hidden.focus(); });
hidden.addEventListener('input', function (e) {
  var v = e.target.value;
  for (var i = 0; i < v.length; i++) {
    var c = v.charAt(i);
    if (/[a-z]/i.test(c)) handleKey(c.toLowerCase());
  }
  e.target.value = '';
});

document.getElementById('pyclr').onclick = function () { buf = ''; render(); };
document.getElementById('space').onclick = function () { if (buf) pick(0); else insertOut(' '); };
document.getElementById('back').onclick = function () {
  if (buf) { buf = buf.slice(0, -1); render(); return; }
  out.value = out.value.slice(0, -1);
};
document.getElementById('clear').onclick = function () { out.value = ''; buf = ''; render(); };
document.getElementById('copy').onclick = function () {
  out.focus(); out.select();
  var done = function () { toast('Copied'); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(out.value).then(done, function () {
      try { document.execCommand('copy'); done(); } catch (e) { toast('Please copy manually'); }
    });
  } else {
    try { document.execCommand('copy'); done(); } catch (e) { toast('Please copy manually'); }
  }
};

function toast(m) {
  var t = document.getElementById('toast');
  t.textContent = m;
  t.className = 'toast show';
  setTimeout(function () { t.className = 'toast'; }, 1300);
}

render();
