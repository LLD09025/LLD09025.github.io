/* ============================================================
   头像彩蛋（丰富版）
   - 点一下：抖一下 + 冒星星 + 一句吐槽
   - 连点：连击计数，越连越响
   - 里程碑（跨访问累计）：10 鱼雨 / 20 头像翻面 / 30 彩虹扫光 / 50 彩带 / 100 特别台词
   - 长按 1.2 秒：转圈 + 一句
   - 键盘可点（Tab 到头像，Enter / 空格）
   关闭动画：系统开「减弱动态效果」时只保留文字，不撒东西。
   想改文案或节奏：改下面的 LINES / MILESTONES 就行。
   ============================================================ */
(function () {
  'use strict';
  if (window.__avaEgg) return;
  window.__avaEgg = true;

  var ava = document.querySelector('.ava');
  if (!ava) return;
  var face = ava.querySelector('img') || ava;

  var REDUCE = false;
  try {
    REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) { /* 忽略 */ }

  /* ---------- 文案 ---------- */
  var LINES = [
    '别戳了，我在偷懒。',
    '头像是画的，不是我。',
    '再点就把你写进 README。',
    '这个按钮没有功能，纯好玩。',
    '好吧，你赢了。',
    '戳一下掉一点灵感，捡起来还你。',
    '头像是社恐，你这样它会缩。',
    '这一下是替 Bug 挨的。',
    '你在电脑上也能点，别用手机戳。',
    '戳它不会变快，GitHub 也不会涨星。'
  ];

  var MILESTONES = {
    10: { text: '十次。鱼都给你戳出来了。', fx: 'rain' },
    20: { text: '二十次，它开始怀疑人生了。', fx: 'flip' },
    30: { text: '三十次，你确定不是手滑？', fx: 'rainbow' },
    50: { text: '五十次。我把你加进「最闲粉丝」名单了（并没有这个名单）。', fx: 'party' },
    100: { text: '一百次。行，你已经是这个头像的家人了。', fx: 'party' }
  };

  var COMBO_WORDS = ['', '', '', '×3 手速可以', '×4', '×5 别停', '×6', '×7', '×8 头像要裂了', '×9', '×10 记录！'];
  var EMOJI = ['🐟', '✨', '💜', '⭐', '🫧'];

  var KEY_N = 'lld-ava-taps';
  var KEY_M = 'lld-ava-done';

  /* ---------- 存取 ---------- */
  function getNum(k) {
    try {
      return parseInt(localStorage.getItem(k) || '0', 10) || 0;
    } catch (e) {
      return 0;
    }
  }
  function setNum(k, v) {
    try {
      localStorage.setItem(k, String(v));
    } catch (e) { /* 隐私模式就算了 */ }
  }

  var total = getNum(KEY_N);
  var done = {};
  try {
    done = JSON.parse(localStorage.getItem(KEY_M) || '{}') || {};
  } catch (e) {
    done = {};
  }

  var combo = 0;
  var lastTap = 0;
  var comboTimer = null;
  var lineIdx = -1;
  var audio = null;

  /* ---------- 基础工具 ---------- */
  function node(tag, cls, css) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (css) n.style.cssText = css;
    return n;
  }

  function center(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }

  function animate(el, frames, opts) {
    if (REDUCE || !el.animate) return null;
    try {
      return el.animate(frames, opts);
    } catch (e) {
      return null;
    }
  }

  function say(msg) {
    try {
      if (typeof showToast === 'function') {
        showToast(msg);
        return;
      }
    } catch (e) { /* 落到下面自己画 */ }
    var t = node('div', '', 'position:fixed;left:50%;bottom:12vh;transform:translateX(-50%);' +
      'z-index:9998;padding:10px 16px;border-radius:999px;font:500 13px/1.4 system-ui,sans-serif;' +
      'color:#fff;background:rgba(18,18,26,.94);border:1px solid rgba(255,255,255,.14);' +
      'backdrop-filter:blur(12px);pointer-events:none;max-width:82vw');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2200);
  }

  function blip(freq) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio = audio || new Ctx();
      if (audio.state === 'suspended' && audio.resume) audio.resume();
      var t = audio.currentTime;
      var o = audio.createOscillator();
      var g = audio.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 1.6, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g);
      g.connect(audio.destination);
      o.start(t);
      o.stop(t + 0.18);
    } catch (e) { /* 没声音就算了 */ }
  }

  /* ---------- 效果 ---------- */
  function floatText(cx, cy, text, color) {
    var n = node('span', '', 'position:fixed;left:' + cx + 'px;top:' + cy + 'px;z-index:9997;' +
      'pointer-events:none;font:700 13px/1 ui-monospace,monospace;color:' + (color || '#bdf3ee') + ';' +
      'text-shadow:0 2px 10px rgba(0,0,0,.5);transform:translate(-50%,-50%)');
    n.textContent = text;
    document.body.appendChild(n);
    var a = animate(n, [
      { transform: 'translate(-50%,-50%) scale(.7)', opacity: 0 },
      { transform: 'translate(-50%,-160%) scale(1)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%,-320%) scale(1)', opacity: 0 }
    ], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (a) a.onfinish = function () { n.remove(); };
    else setTimeout(function () { n.remove(); }, 900);
  }

  function burst(cx, cy, count) {
    if (REDUCE) return;
    for (var i = 0; i < count; i++) {
      (function (i) {
        var glyph = EMOJI[Math.floor(Math.random() * EMOJI.length)];
        var n = node('span', '', 'position:fixed;left:' + cx + 'px;top:' + cy + 'px;z-index:9996;' +
          'pointer-events:none;font-size:' + (12 + Math.random() * 10) + 'px;' +
          'transform:translate(-50%,-50%)');
        n.textContent = glyph;
        document.body.appendChild(n);
        var ang = (-Math.PI / 2) + (Math.random() - 0.5) * 2.2;
        var dist = 40 + Math.random() * 70;
        var dx = Math.cos(ang) * dist;
        var dy = Math.sin(ang) * dist;
        var rot = (Math.random() - 0.5) * 220;
        var a = animate(n, [
          { transform: 'translate(-50%,-50%) scale(.4) rotate(0deg)', opacity: 0 },
          { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(1) rotate(' + rot + 'deg)', opacity: 1, offset: 0.45 },
          { transform: 'translate(calc(-50% + ' + dx * 1.25 + 'px), calc(-50% + ' + (dy + 46) + 'px)) scale(.85) rotate(' + rot * 1.4 + 'deg)', opacity: 0 }
        ], { duration: 700 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)', delay: i * 26 });
        if (a) a.onfinish = function () { n.remove(); };
        else setTimeout(function () { n.remove(); }, 1100);
      })(i);
    }
  }

  function rain() {
    if (REDUCE) return;
    for (var i = 0; i < 44; i++) {
      (function (i) {
        var n = node('span', '', 'position:fixed;top:-40px;z-index:9995;pointer-events:none;' +
          'font-size:' + (14 + Math.random() * 14) + 'px;left:' + (Math.random() * 100) + 'vw');
        n.textContent = Math.random() < 0.7 ? '🐟' : '✨';
        document.body.appendChild(n);
        var dur = 1600 + Math.random() * 1400;
        var a = animate(n, [
          { transform: 'translateY(0) rotate(0deg)', opacity: 0 },
          { transform: 'translateY(20vh) rotate(120deg)', opacity: 1, offset: 0.12 },
          { transform: 'translateY(112vh) rotate(320deg)', opacity: 1 }
        ], { duration: dur, easing: 'linear', delay: i * 28 });
        if (a) a.onfinish = function () { n.remove(); };
        else setTimeout(function () { n.remove(); }, dur + i * 28);
      })(i);
    }
  }

  function flip() {
    if (REDUCE) return;
    animate(face, [
      { transform: 'rotateY(0deg) scale(1)' },
      { transform: 'rotateY(180deg) scale(1.16)', offset: 0.5 },
      { transform: 'rotateY(360deg) scale(1)' }
    ], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)' });
  }

  function rainbow() {
    if (REDUCE) return;
    var n = node('div', '', 'position:fixed;inset:0;z-index:9994;pointer-events:none;' +
      'background:linear-gradient(105deg,transparent 30%,rgba(124,92,255,.22) 46%,' +
      'rgba(84,215,255,.24) 52%,rgba(255,190,90,.2) 58%,transparent 72%);' +
      'background-size:220% 100%;background-position:120% 0');
    document.body.appendChild(n);
    var a = animate(n, [
      { backgroundPosition: '120% 0', opacity: 0 },
      { backgroundPosition: '-40% 0', opacity: 1 }
    ], { duration: 1100, easing: 'ease-out' });
    if (a) a.onfinish = function () { n.remove(); };
    else setTimeout(function () { n.remove(); }, 1100);
  }

  function party() {
    if (REDUCE) return;
    var colors = ['#7c5cff', '#54d7ff', '#ffbe5a', '#ff6b8b', '#4dffc3'];
    for (var i = 0; i < 60; i++) {
      (function (i) {
        var c = colors[i % colors.length];
        var n = node('span', '', 'position:fixed;left:50%;top:46%;z-index:9996;pointer-events:none;' +
          'width:7px;height:7px;border-radius:' + (i % 3 === 0 ? '50%' : '2px') + ';background:' + c);
        document.body.appendChild(n);
        var ang = Math.random() * Math.PI * 2;
        var dist = 90 + Math.random() * 260;
        var dx = Math.cos(ang) * dist;
        var dy = Math.sin(ang) * dist - 80;
        var a = animate(n, [
          { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 },
          { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(.6) rotate(' + (Math.random() * 540) + 'deg)', opacity: 0 }
        ], { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.15,.7,.3,1)' });
        if (a) a.onfinish = function () { n.remove(); };
        else setTimeout(function () { n.remove(); }, 1800);
      })(i);
    }
    var big = node('div', '', 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);' +
      'z-index:9997;pointer-events:none;text-align:center;font:700 clamp(22px,4vw,40px)/1.2 ' +
      'ui-monospace,monospace;color:#fff;text-shadow:0 6px 30px rgba(124,92,255,.6)');
    big.innerHTML = '彩蛋达成<span style="display:block;font-size:.42em;font-weight:500;' +
      'opacity:.8;margin-top:10px;letter-spacing:.08em">第 ' + total + ' 次戳头像</span>';
    document.body.appendChild(big);
    var b = animate(big, [
      { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.3 },
      { transform: 'translate(-50%,-58%) scale(1)', opacity: 0 }
    ], { duration: 2000, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (b) b.onfinish = function () { big.remove(); };
    else setTimeout(function () { big.remove(); }, 2000);
  }

  function comboBadge(cx, cy, n) {
    var word = COMBO_WORDS[Math.min(n, COMBO_WORDS.length - 1)] || ('×' + n);
    floatText(cx + 34, cy - 10, word, '#ffbe5a');
  }

  /* ---------- 点击 ---------- */
  function onTap() {
    var c = center(ava);

    ava.classList.remove('wobble');
    void ava.offsetWidth;
    ava.classList.add('wobble');

    total += 1;
    setNum(KEY_N, total);

    // 连击
    var now = Date.now();
    combo = (now - lastTap < 820) ? combo + 1 : 1;
    lastTap = now;
    clearTimeout(comboTimer);
    comboTimer = setTimeout(function () { combo = 0; }, 900);

    // 立刻的反馈
    floatText(c.x, c.y - 6, '+1');
    burst(c.x, c.y, REDUCE ? 0 : (2 + Math.min(combo, 6)));

    if (combo >= 3) {
      comboBadge(c.x, c.y, combo);
      blip(430 + Math.min(combo, 12) * 46);
    }

    // 里程碑
    var ms = MILESTONES[total];
    if (ms && !done[total]) {
      done[total] = 1;
      try {
        localStorage.setItem(KEY_M, JSON.stringify(done));
      } catch (e) { /* 忽略 */ }
      say(ms.text);
      blip(880);
      if (ms.fx === 'rain') rain();
      else if (ms.fx === 'flip') flip();
      else if (ms.fx === 'rainbow') rainbow();
      else if (ms.fx === 'party') party();
      return;
    }

    // 平时的吐槽
    if (total <= 8) {
      lineIdx = (lineIdx + 1) % LINES.length;
    } else {
      var next = Math.floor(Math.random() * LINES.length);
      if (next === lineIdx) next = (next + 1) % LINES.length;
      lineIdx = next;
    }
    var line = LINES[lineIdx];
    if (total > 8 && total % 7 === 0) line = '你一共戳了 ' + total + ' 次了，真的。';
    say(line);
  }

  /* ---------- 长按 ---------- */
  var pressTimer = null;
  var pressed = false;

  ava.addEventListener('pointerdown', function () {
    pressed = false;
    clearTimeout(pressTimer);
    pressTimer = setTimeout(function () {
      pressed = true;
      animate(face, [
        { transform: 'rotate(0deg) scale(1)' },
        { transform: 'rotate(-16deg) scale(1.12)', offset: 0.2 },
        { transform: 'rotate(380deg) scale(1)' }
      ], { duration: 900, easing: 'cubic-bezier(.3,0,.2,1)' });
      flip();
      say('按住不放是想把它按碎吗？');
      blip(300);
    }, 1200);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
    ava.addEventListener(ev, function () {
      clearTimeout(pressTimer);
    });
  });

  /* ---------- 点击 / 键盘 ---------- */
  ava.addEventListener('click', function () {
    if (pressed) {
      pressed = false;
      return;               // 长按已经给过反馈，别再触发一次
    }
    onTap();
  });

  ava.setAttribute('role', 'button');
  ava.setAttribute('tabindex', '0');
  ava.setAttribute('aria-label', '点头像，有彩蛋');
  ava.title = '点点看';
  ava.style.cursor = 'pointer';

  ava.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      onTap();
    }
  });
})();
