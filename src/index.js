import './styles.css';
import DICT from './dict.json';

var WORDS = {};
var wordsLoaded = false;

function loadWords() {
  if (wordsLoaded) return;
  wordsLoaded = true;
  import(/* webpackChunkName: "words" */ './words.json').then(function (mod) {
    WORDS = (mod && mod.default) ? mod.default : (mod || {});
    if (buf) render();
  }, function () {
    wordsLoaded = false;
  });
}

var MAXLEN = 6; // longest pinyin syllable length (e.g. zhuang)
var buf = '';   // raw pinyin buffer (lowercase a-z and v)
var isExpanded = false;
var copyTimer = null;
var toastTimer = null;

var out = document.getElementById('out');
var charCountEl = document.getElementById('charCount');
var imeDock = document.getElementById('imeDock');
var pybufEl = document.getElementById('pybuf');
var candsEl = document.getElementById('cands');
var candGridEl = document.getElementById('candGrid');
var candToggleBtn = document.getElementById('candToggle');
var kbEl = document.getElementById('kb');
var kbToggleBtn = document.getElementById('kbToggle');
var helpBtn = document.getElementById('helpBtn');
var helpPop = document.getElementById('helpPop');
var copyBtn = document.getElementById('copy');
var clearBtn = document.getElementById('clear');
var pyClrBtn = document.getElementById('pyclr');

function longestSyl(s) {
  for (var L = Math.min(MAXLEN, s.length); L >= 1; L--) {
    var p = s.slice(0, L);
    if (DICT[p]) return p;
  }
  return '';
}

function segment(s) {
  var segs = [];
  var i = 0;
  while (i < s.length) {
    var p = longestSyl(s.slice(i));
    if (!p) return { segs: segs, rest: s.slice(i) };
    segs.push(p);
    i += p.length;
  }
  return { segs: segs, rest: '' };
}

// top (most frequent) word for a concatenated-pinyin key, or '' if none
function firstWord(key) {
  var a = WORDS[key];
  return (a && a.length) ? a[0] : '';
}

// Greedily compose the whole syllable sequence into one string:
// at each step take the longest matching word (>=2 syllables), else the top
// single char. Returns { text, words } or null. e.g. [ruan,jian,ce,shi] -> 软件测试
function greedyCompose(segs) {
  var text = '';
  var i = 0;
  var words = 0;
  while (i < segs.length) {
    var matched = '';
    var mlen = 0;
    for (var k = segs.length - i; k >= 1; k--) {
      if (k >= 2) {
        var w = firstWord(segs.slice(i, i + k).join(''));
        if (w) { matched = w; mlen = k; break; }
      } else {
        var c = DICT[segs[i]];
        if (c) { matched = c.charAt(0); mlen = 1; break; }
      }
    }
    if (!matched) return null;
    text += matched;
    if (mlen >= 2) words++;
    i += mlen;
  }
  return { text: text, words: words };
}

// Build the candidate list. Each entry is { t: text, n: syllables consumed }.
// Order: whole-string phrase, then words for the longest prefixes, then single chars.
function buildCandidates(segs, rest) {
  var cands = [];
  var seen = {};
  function add(t, n) {
    var kk = n + ':' + t;
    if (seen[kk]) return;
    seen[kk] = 1;
    cands.push({ t: t, n: n });
  }

  if (segs.length >= 2) {
    var comp = greedyCompose(segs);
    if (comp && comp.words >= 1) add(comp.text, segs.length);
  }

  for (var k = segs.length; k >= 2; k--) {
    var ws = WORDS[segs.slice(0, k).join('')];
    if (ws) {
      for (var wi = 0; wi < ws.length; wi++) add(ws[wi], k);
    }
  }

  var fk = segs.length ? segs[0] : longestSyl(rest);
  var chars = fk ? DICT[fk] : '';
  if (chars) {
    for (var ci = 0; ci < chars.length; ci++) add(chars.charAt(ci), 1);
  }

  return cands.slice(0, 60);
}

function updateCharCount() {
  var len = out.value.length;
  charCountEl.textContent = len ? String(len) : '';
}

function setExpanded(next) {
  isExpanded = !!next;
  if (isExpanded) {
    imeDock.classList.add('expanded');
    imeDock.classList.remove('kb-collapsed');
    kbToggleBtn.classList.remove('active');
  } else {
    imeDock.classList.remove('expanded');
  }
}

function makeCandNode(cand, n) {
  var d = document.createElement('div');
  d.className = 'cand' + (n === 0 ? ' cand-first' : '') + (cand.n >= 2 ? ' cand-word' : '');
  d.innerHTML = (n < 9 ? '<span class="n">' + (n + 1) + '</span>' : '') + '<span>' + cand.t + '</span>';
  d.onclick = function () { pick(n); };
  return d;
}

function render() {
  var r = segment(buf);
  var segs = r.segs;
  var rest = r.rest;
  var key = segs.length ? segs[0] : longestSyl(rest);

  if (!buf) {
    imeDock.classList.remove('has-buf');
    pybufEl.innerHTML = '<span class="ph">拼音…</span>';
  } else {
    imeDock.classList.add('has-buf');
    var html = '';
    for (var idx = 0; idx < segs.length; idx++) {
      var sg = segs[idx];
      html += '<span class="' + (idx === 0 ? 'cur' : 'seg') + '">' + sg + '</span>' +
              ((idx < segs.length - 1 || rest) ? "'" : '');
    }
    if (rest) {
      html += '<span class="' + (segs.length ? 'seg' : 'cur') + '">' + rest + '</span>';
    }
    pybufEl.innerHTML = html;
  }

  candsEl.innerHTML = '';
  candGridEl.innerHTML = '';
  var list = buildCandidates(segs, rest);

  for (var i = 0; i < list.length; i++) {
    candsEl.appendChild(makeCandNode(list[i], i));
    candGridEl.appendChild(makeCandNode(list[i], i));
  }

  candsEl.scrollLeft = 0;
  candGridEl.scrollTop = 0;

  if (list.length > 0) {
    candToggleBtn.classList.add('visible');
  } else {
    candToggleBtn.classList.remove('visible');
    if (isExpanded) setExpanded(false);
  }

  window._curKey = key;
  window._curList = list;
  updateCharCount();
}

function insertOut(text) {
  var s = out.selectionStart;
  var e = out.selectionEnd;
  if (s != null && document.activeElement === out) {
    out.value = out.value.slice(0, s) + text + out.value.slice(e);
    var p = s + text.length;
    out.selectionStart = out.selectionEnd = p;
  } else {
    out.value += text;
  }
  updateCharCount();
}

function deleteOut() {
  var s = out.selectionStart;
  var e = out.selectionEnd;
  if (s != null && document.activeElement === out) {
    if (s !== e) {
      out.value = out.value.slice(0, s) + out.value.slice(e);
      out.selectionStart = out.selectionEnd = s;
    } else if (s > 0) {
      out.value = out.value.slice(0, s - 1) + out.value.slice(e);
      out.selectionStart = out.selectionEnd = s - 1;
    }
  } else {
    out.value = out.value.slice(0, -1);
  }
  updateCharCount();
}

// Commit a candidate: insert its text and drop the syllables it consumed.
function commitCand(cand) {
  insertOut(cand.t);
  var segs = segment(buf).segs;
  var removeLen = 0;
  for (var j = 0; j < cand.n && j < segs.length; j++) {
    removeLen += segs[j].length;
  }
  if (removeLen === 0) {
    removeLen = (longestSyl(buf) || buf).length;
  }
  buf = buf.slice(removeLen);
  render();
}

function pick(i) {
  var list = window._curList || [];
  var c = list[i];
  if (!c) return;
  commitCand(c);
}

function handleKey(ch) {
  if (/^[a-z]$/.test(ch)) {
    buf += ch;
    render();
  }
}

function doBackspace() {
  if (buf) {
    buf = buf.slice(0, -1);
    render();
    return;
  }
  deleteOut();
}

function doSpace() {
  if (buf) {
    pick(0);
  } else {
    insertOut(' ');
  }
}

function clearPinyin() {
  buf = '';
  render();
}

function flashKey(selector) {
  var el = kbEl.querySelector(selector);
  if (!el) return;
  el.classList.add('pressed');
  setTimeout(function () {
    el.classList.remove('pressed');
  }, 110);
}

function preventFocusSteal(el) {
  el.addEventListener('mousedown', function (e) {
    e.preventDefault();
  });
}

preventFocusSteal(kbEl);
preventFocusSteal(candsEl);
preventFocusSteal(candGridEl);
preventFocusSteal(candToggleBtn);
preventFocusSteal(pyClrBtn);

kbEl.addEventListener('click', function (e) {
  var target = e.target;
  while (target && target !== kbEl) {
    if (target.nodeType === 1 && target.classList.contains('key')) break;
    target = target.parentNode;
  }
  if (!target || target === kbEl) return;

  var ch = target.getAttribute('data-key');
  if (ch) {
    handleKey(ch);
    return;
  }
  var act = target.getAttribute('data-act');
  if (act === 'back') doBackspace();
  else if (act === 'space') doSpace();
  else if (act === 'pyclr') clearPinyin();
});

document.addEventListener('keydown', function (e) {
  var k = e.key;
  if (k === 'Escape') {
    if (helpPop.classList.contains('open')) {
      helpPop.classList.remove('open');
      helpBtn.classList.remove('active');
      return;
    }
    if (isExpanded) {
      e.preventDefault();
      setExpanded(false);
      return;
    }
  }

  if (document.activeElement === out && buf === '') return;

  if (/^[a-zA-Z]$/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) {
    var low = k.toLowerCase();
    e.preventDefault();
    flashKey('[data-key="' + low + '"]');
    handleKey(low);
    return;
  }

  if (buf !== '') {
    if (k === ' ') {
      e.preventDefault();
      flashKey('[data-act="space"]');
      pick(0);
      return;
    }
    if (/^[1-9]$/.test(k)) {
      e.preventDefault();
      pick(parseInt(k, 10) - 1);
      return;
    }
    if (k === 'Backspace') {
      e.preventDefault();
      flashKey('[data-act="back"]');
      buf = buf.slice(0, -1);
      render();
      return;
    }
    if (k === 'Enter' || k === 'Escape') {
      e.preventDefault();
      clearPinyin();
      return;
    }
    if (k === "'") {
      e.preventDefault();
    }
  }
});

out.addEventListener('input', updateCharCount);

pyClrBtn.onclick = clearPinyin;

candToggleBtn.onclick = function () {
  setExpanded(!isExpanded);
};

kbToggleBtn.onclick = function () {
  if (isExpanded) {
    setExpanded(false);
  }
  var collapsed = imeDock.classList.toggle('kb-collapsed');
  if (collapsed) kbToggleBtn.classList.add('active');
  else kbToggleBtn.classList.remove('active');
};

helpBtn.onclick = function (e) {
  e.stopPropagation();
  var open = helpPop.classList.toggle('open');
  if (open) helpBtn.classList.add('active');
  else helpBtn.classList.remove('active');
};

document.addEventListener('click', function (e) {
  if (!helpPop.classList.contains('open')) return;
  if (helpPop.contains(e.target) || helpBtn.contains(e.target)) return;
  helpPop.classList.remove('open');
  helpBtn.classList.remove('active');
});

clearBtn.onclick = function () {
  out.value = '';
  buf = '';
  render();
};

copyBtn.onclick = function () {
  out.focus();
  out.select();
  var done = function () {
    toast('已复制');
    copyBtn.classList.add('copied');
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = setTimeout(function () {
      copyBtn.classList.remove('copied');
    }, 1300);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(out.value).then(done, function () {
      try {
        document.execCommand('copy');
        done();
      } catch (err) {
        toast('请手动复制');
      }
    });
  } else {
    try {
      document.execCommand('copy');
      done();
    } catch (err) {
      toast('请手动复制');
    }
  }
};

function toast(m) {
  var t = document.getElementById('toast');
  t.textContent = m;
  t.className = 'toast show';
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    t.className = 'toast';
  }, 1300);
}

render();

if (document.readyState === 'complete') {
  setTimeout(loadWords, 0);
} else {
  window.addEventListener('load', function () {
    setTimeout(loadWords, 0);
  });
}
