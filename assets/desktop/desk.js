/* ============================================================
   电脑版增强：命令面板（Ctrl / ⌘ + K，或直接按 /）
   - 搜作品、搜页面、执行小动作
   - ↑ ↓ 选择，Enter 打开，Esc 关闭
   - 手机（粗指针）不出按钮，但快捷键仍然可用
   想撤掉：删掉 index.html 里引用本文件的那一行即可。
   ============================================================ */
(function () {
  'use strict';
  if (window.__deskPalette) return;
  window.__deskPalette = true;

  var FINE = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');

  var el = null;      // { dlg, input, list, wrap }
  var items = [];     // 当前渲染出来的条目
  var active = -1;
  var lastFocus = null;
  var built = null;   // 缓存索引，打开时重建

  /* ---------- 取数据 ---------- */
  function getApps() {
    try {
      if (typeof APPS !== 'undefined' && Array.isArray(APPS)) return APPS;
    } catch (e) { /* 忽略 */ }
    return [];
  }

  function getMail() {
    var a = document.querySelector('a[href^="mailto:"]');
    if (a) return a.getAttribute('href').replace(/^mailto:/, '').split('?')[0];
    return '3900178448@qq.com';
  }

  function getRepo() {
    try {
      if (typeof REPO === 'string') return REPO;
    } catch (e) { /* 忽略 */ }
    return 'LLD09025/LLD09025.github.io';
  }

  /* ---------- 建索引 ---------- */
  function build() {
    var out = [];

    // 1) 作品
    getApps().forEach(function (a) {
      var href = a.page || a.file;
      if (!href) return;
      var plats = Array.isArray(a.platforms) ? a.platforms.join(' · ') : '';
      out.push({
        group: '作品',
        title: a.name,
        sub: a.desc || '',
        hint: [a.version, plats].filter(Boolean).join(' · '),
        key: (a.name + ' ' + (a.desc || '') + ' ' + plats + ' ' + (a.version || '')).toLowerCase(),
        run: function () {
          location.href = href;
        },
      });
    });

    // 2) 页面（导航 + 页脚 + 几个常去的）
    var seen = {};
    var pages = [];
    document.querySelectorAll('.nav a[href], .flinks a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (!href || seen[href]) return;
      seen[href] = 1;
      var label = (a.textContent || '').trim();
      if (!label) return;
      if (href.charAt(0) === '#') {
        var target = document.getElementById(href.slice(1));
        if (!target) return;
        pages.push({
          group: '页面',
          title: label,
          sub: '跳到本页这一节',
          hint: href,
          key: (label + ' ' + href + ' 章节 跳转').toLowerCase(),
          run: function () {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (history.replaceState) history.replaceState(null, '', href);
          },
        });
      } else {
        pages.push({
          group: '页面',
          title: label,
          sub: '',
          hint: href,
          key: (label + ' ' + href).toLowerCase(),
          run: function () {
            location.href = href;
          },
        });
      }
    });
    document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (seen[href]) return;
      seen[href] = 1;
    });
    out = out.concat(pages);

    // 3) 动作
    out.push({
      group: '动作',
      title: '复制邮箱',
      sub: getMail(),
      hint: 'copy',
      key: '复制 邮箱 email contact mail copy',
      run: function () {
        copy(getMail());
        toast('邮箱已复制');
      },
    });
    out.push({
      group: '动作',
      title: '打开 GitHub 仓库',
      sub: 'github.com/' + getRepo(),
      hint: 'github',
      key: 'github 源码 仓库 repo source 开源',
      run: function () {
        location.href = 'https://github.com/' + getRepo();
      },
    });
    out.push({
      group: '动作',
      title: '回到顶部',
      sub: '',
      hint: 'top',
      key: '回到顶部 返回 top home 最上面',
      run: function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });

    return out;
  }

  /* ---------- 小工具 ---------- */
  function copy(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
        return;
      }
    } catch (e) { /* 退回到旧办法 */ }
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* 忽略 */ }
    document.body.removeChild(ta);
  }

  function toast(msg) {
    var t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:12vh;transform:translateX(-50%);' +
      'z-index:9999;padding:10px 16px;border-radius:999px;font:500 13px/1 system-ui,sans-serif;' +
      'color:#fff;background:rgba(20,20,28,.92);border:1px solid rgba(255,255,255,.12);' +
      'backdrop-filter:blur(12px);pointer-events:none;opacity:0;transition:opacity .2s';
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.style.opacity = '1'; });
    setTimeout(function () {
      t.style.opacity = '0';
      setTimeout(function () { t.remove(); }, 260);
    }, 1500);
  }

  /* ---------- 界面 ---------- */
  function mount() {
    if (el) return el;

    var dlg = document.createElement('div');
    dlg.className = 'desk-dlg';
    dlg.hidden = true;
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-label', '搜索和跳转');

    var panel = document.createElement('div');
    panel.className = 'desk-panel';

    var wrap = document.createElement('div');
    wrap.className = 'desk-input-wrap';
    wrap.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<circle cx="11" cy="11" r="6.5"/><path d="M16 16.5 20.5 21"/></svg>';

    var input = document.createElement('input');
    input.className = 'desk-input';
    input.type = 'text';
    input.placeholder = '搜作品、页面，或做点什么…';
    input.setAttribute('aria-label', '搜索作品和页面');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('spellcheck', 'false');
    wrap.appendChild(input);

    var list = document.createElement('div');
    list.className = 'desk-list';
    list.setAttribute('role', 'listbox');

    var foot = document.createElement('div');
    foot.className = 'desk-foot';
    foot.innerHTML =
      '<span><kbd>↑</kbd><kbd>↓</kbd>选择</span>' +
      '<span><kbd>Enter</kbd>打开</span>' +
      '<span><kbd>Esc</kbd>关闭</span>' +
      '<span class="desk-spacer"></span>' +
      '<span>' + (isMac ? '⌘K' : 'Ctrl K') + ' 随时呼出</span>';

    panel.appendChild(wrap);
    panel.appendChild(list);
    panel.appendChild(foot);
    dlg.appendChild(panel);
    dlg.addEventListener('mousedown', function (e) {
      if (e.target === dlg) close();
    });

    // 键盘：在输入框这一层拦，别影响页面上别的按键（比如彩蛋）
    input.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Enter' || k === 'Escape') {
        e.stopPropagation();
      }
      if (k === 'ArrowDown') {
        e.preventDefault();
        move(1);
      } else if (k === 'ArrowUp') {
        e.preventDefault();
        move(-1);
      } else if (k === 'Enter') {
        e.preventDefault();
        fire(active);
      } else if (k === 'Escape') {
        e.preventDefault();
        close();
      }
    });
    input.addEventListener('input', function () {
      render(input.value);
    });

    document.body.appendChild(dlg);
    el = { dlg: dlg, panel: panel, input: input, list: list };
    return el;
  }

  function render(query) {
    var q = String(query || '').trim().toLowerCase();
    var all = built || (built = build());
    var hits;

    if (!q) {
      hits = all.slice(0, 9);
    } else {
      hits = [];
      for (var i = 0; i < all.length; i++) {
        var it = all[i];
        var key = it.key || '';
        var at = key.indexOf(q);
        if (at < 0) continue;
        var score = (it.title || '').toLowerCase().indexOf(q) === 0 ? 0 : at === 0 ? 1 : 2;
        hits.push({ it: it, score: score, order: i });
      }
      hits.sort(function (a, b) { return a.score - b.score || a.order - b.order; });
      hits = hits.slice(0, 40).map(function (h) { return h.it; });
    }

    items = hits;
    active = hits.length ? 0 : -1;
    el.list.innerHTML = '';

    if (!hits.length) {
      var empty = document.createElement('div');
      empty.className = 'desk-empty';
      empty.textContent = '没找到「' + query + '」，换个词试试';
      el.list.appendChild(empty);
      return;
    }

    var lastGroup = '';
    hits.forEach(function (it, idx) {
      if (it.group !== lastGroup) {
        lastGroup = it.group;
        var g = document.createElement('div');
        g.className = 'desk-group';
        g.textContent = it.group;
        el.list.appendChild(g);
      }
      var row = document.createElement('div');
      row.className = 'desk-item';
      row.setAttribute('role', 'option');
      row.dataset.idx = String(idx);

      var main = document.createElement('div');
      main.className = 'desk-item-title';
      main.textContent = it.title;
      if (it.sub) {
        var sub = document.createElement('span');
        sub.className = 'desk-item-sub';
        sub.textContent = it.sub;
        main.appendChild(sub);
      }

      var hint = document.createElement('span');
      hint.className = 'desk-item-hint';
      hint.textContent = it.hint || '';

      row.appendChild(main);
      row.appendChild(hint);
      row.addEventListener('mousemove', function () {
        setActive(idx);
      });
      row.addEventListener('click', function () {
        fire(idx);
      });
      el.list.appendChild(row);
    });

    setActive(0);
  }

  function setActive(idx) {
    active = idx;
    Array.prototype.forEach.call(el.list.querySelectorAll('.desk-item'), function (n, i) {
      if (i === idx) {
        n.setAttribute('data-active', '1');
        n.scrollIntoView({ block: 'nearest' });
      } else {
        n.removeAttribute('data-active');
      }
    });
  }

  function move(delta) {
    if (!items.length) return;
    var next = active + delta;
    if (next < 0) next = items.length - 1;
    if (next >= items.length) next = 0;
    setActive(next);
  }

  function fire(idx) {
    var it = items[idx];
    if (!it) return;
    close();
    try { it.run(); } catch (e) { /* 忽略 */ }
  }

  function open() {
    mount();
    built = null;               // 每次打开重新取一次数据
    lastFocus = document.activeElement;
    el.dlg.hidden = false;
    document.body.classList.add('desk-locked');
    el.input.value = '';
    render('');
    setTimeout(function () { el.input.focus(); }, 0);
  }

  function close() {
    if (!el || el.dlg.hidden) return;
    el.dlg.hidden = true;
    document.body.classList.remove('desk-locked');
    if (lastFocus && lastFocus.focus) {
      try { lastFocus.focus(); } catch (e) { /* 忽略 */ }
    }
  }

  /* ---------- 触发按钮 + 快捷键 ---------- */
  function addTrigger() {
    if (!FINE) return;
    if (document.querySelector('.desk-trigger')) return;
    var b = document.createElement('button');
    b.className = 'desk-trigger';
    b.type = 'button';
    b.setAttribute('aria-label', '打开搜索（' + (isMac ? 'Command' : 'Ctrl') + ' + K）');
    b.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<circle cx="11" cy="11" r="6.5"/><path d="M16 16.5 20.5 21"/></svg>' +
      '<span>搜索</span><kbd>' + (isMac ? '⌘K' : 'Ctrl K') + '</kbd>';
    b.addEventListener('click', open);
    document.body.appendChild(b);
  }

  function isTyping(elm) {
    if (!elm) return false;
    var tag = (elm.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || elm.isContentEditable;
  }

  window.addEventListener('keydown', function (e) {
    if (e.defaultPrevented) return;
    var k = e.key || '';
    // 面板开着时，焦点万一跑到别处，Esc 也要能关
    if (el && !el.dlg.hidden && k === 'Escape') {
      close();
      return;
    }
    var mod = e.ctrlKey || e.metaKey;
    if (mod && k.toLowerCase() === 'k') {
      e.preventDefault();
      if (el && !el.dlg.hidden) close();
      else open();
      return;
    }
    if (k === '/' && !mod && !isTyping(document.activeElement)) {
      e.preventDefault();
      open();
    }
  });

  function boot() {
    addTrigger();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
