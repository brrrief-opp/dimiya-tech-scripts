/* DIMIYA Tech — site-wide scripts: no-hover, smooth-scroll, main. Source: original DIMIYA v2, class names patched for Webflow */
/* RULE #1 (15 Dec): no hover effects on mobile — anywhere on the site.
   "Mobile" = a touch screen without a real hover pointer, or a viewport ≤ 767px.
   Hover is allowed only where this matches: (hover: hover) and (pointer: fine) and (min-width: 768px).

   How it is enforced (loaded first in <head> on every page, before any other script):
   1. CSS: every rule with :hover — in all stylesheets, inline <style> and styles injected later by JS —
      is moved inside @media (hover: hover) and (pointer: fine) and (min-width: 768px).
      Mixed selectors ("a:hover, a:focus-visible") are split, so focus styles stay everywhere.
   2. JS: mouseenter / mouseover / mouseleave / mouseout and pointer- equivalents are ignored
      on mobile, so scripted hover effects (tilts, magnets, previews, hover menus) never fire there.
   New code needs nothing special: write :hover as usual and this file keeps it off mobile.
   In Webflow: put hover states inside the same media query (custom code) or use this script as-is. */
(function () {
  var Q = '(hover: hover) and (pointer: fine) and (min-width: 768px)';
  var mq = window.matchMedia ? window.matchMedia(Q) : { matches: true };
  var HOVER_EVENTS = { mouseenter: 1, mouseover: 1, mouseleave: 1, mouseout: 1, pointerenter: 1, pointerover: 1, pointerleave: 1, pointerout: 1 };

  /* ---------- 1. JS hover events: ignored on mobile ---------- */
  var ET = window.EventTarget && EventTarget.prototype;
  if (ET && !ET.__noHover) {
    ET.__noHover = true;
    var add = ET.addEventListener, rem = ET.removeEventListener, wraps = new WeakMap();
    var wrap = function (fn) {
      if (!fn) return fn;
      var w = wraps.get(fn);
      if (!w) {
        w = function (e) {
          if (!mq.matches) return;
          return typeof fn === 'function' ? fn.apply(this, arguments) : fn.handleEvent(e);
        };
        wraps.set(fn, w);
      }
      return w;
    };
    ET.addEventListener = function (type, fn, opts) {
      return add.call(this, type, HOVER_EVENTS[type] ? wrap(fn) : fn, opts);
    };
    ET.removeEventListener = function (type, fn, opts) {
      return rem.call(this, type, HOVER_EVENTS[type] && fn ? (wraps.get(fn) || fn) : fn, opts);
    };
  }

  /* ---------- 2. CSS :hover rules: only inside the desktop media query ---------- */
  var MARK = '/*no-hover*/';
  function splitSelectors(sel) {
    var out = [], depth = 0, cur = '';
    for (var i = 0; i < sel.length; i++) {
      var c = sel[i];
      if (c === '(' || c === '[') depth++;
      else if (c === ')' || c === ']') depth--;
      if (c === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function fixList(list, owner) {
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.type === 1 && r.selectorText && r.selectorText.indexOf(':hover') !== -1) {
        var parts = splitSelectors(r.selectorText);
        var hov = parts.filter(function (p) { return p.indexOf(':hover') !== -1; });
        var rest = parts.filter(function (p) { return p.indexOf(':hover') === -1; });
        var body = r.cssText.slice(r.cssText.indexOf('{'));
        var wrapped = '@media ' + Q + ' { ' + MARK + hov.join(', ') + ' ' + body + ' }';
        try {
          if (rest.length) { r.selectorText = rest.join(', '); owner.insertRule(wrapped, i + 1); i++; }
          else { owner.deleteRule(i); owner.insertRule(wrapped, i); }
        } catch (e) {}
        continue;
      }
      if (r.type === 4 && r.conditionText && r.conditionText.indexOf('hover: hover') !== -1 && r.conditionText.indexOf('768px') !== -1) continue;
      if (r.cssRules) fixList(r.cssRules, r);
    }
  }
  var done = new WeakSet();
  function fixSheet(s) {
    if (done.has(s)) return;
    var rules; try { rules = s.cssRules; } catch (e) { return; } /* cross-origin (fonts) */
    if (!rules) return;
    done.add(s);
    fixList(rules, s);
  }
  function fixAll() { for (var i = 0; i < document.styleSheets.length; i++) fixSheet(document.styleSheets[i]); }

  /* sheets load at different times: fix each as it arrives, and anything injected later */
  document.addEventListener('load', function (e) { if (e.target && e.target.sheet) fixSheet(e.target.sheet); }, true);
  var mo = new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      m.addedNodes.forEach(function (n) {
        if (n.nodeName === 'STYLE' && n.sheet) fixSheet(n.sheet);
        else if (n.nodeName === 'LINK' && n.sheet) fixSheet(n.sheet);
      });
      if (m.type === 'characterData' || (m.target && m.target.nodeName === 'STYLE')) {
        var st = m.target.nodeName === 'STYLE' ? m.target : m.target.parentNode;
        if (st && st.sheet) { done.delete(st.sheet); fixSheet(st.sheet); }
      }
    });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  document.addEventListener('DOMContentLoaded', fixAll);
  window.addEventListener('load', fixAll);
  fixAll();
})();

;
/*
  Плавный скролл страницы с кастомным скроллбаром и управлением блокировкой.

  - Заменяет нативную прокрутку колесом на плавную инерционную.
  - Прячет системный скроллбар и показывает свой тонкий ползунок справа,
    который появляется при прокрутке и исчезает через паузу. Ползунок можно тянуть.
  - Внутренние блоки со своим скроллом (textarea, модалки, меню) прокручиваются
    плавно; когда блок упирается в край, прокрутка переходит на страницу.
  - Горизонтальная прокрутка (тачпад, Shift+колесо) остаётся нативной — слайдеры работают.
  - Учитывает настройку системы «уменьшить движение» (prefers-reduced-motion).

  Включение / выключение скролла через атрибут на любом элементе (по клику):
    data-scroll="stop"    — выключить скролл (синонимы: off, disable)
    data-scroll="start"   — включить скролл  (синонимы: on, enable)
    data-scroll="toggle"  — переключить

  Атрибут data-scroll-locked на <html> или <body> — страница стартует с выключенным скроллом.

  Управление из JS: smoothScroll.stop(), smoothScroll.start(), smoothScroll.toggle(), smoothScroll.isLocked()
  Событие при смене состояния: window 'scrolllock', в e.detail.locked — true / false.

  Настройки в начале скрипта:
    HIDE_DELAY — через сколько мс без прокрутки скрыть ползунок
    SMOOTH     — плавность (меньше = мягче)
    WHEEL_MULT — скорость колеса
    PAD_REM    — отступ ползунка сверху и снизу, в rem
    EDGE       — ширина зоны у правого края (px): навели мышь — ползунок появляется
*/
(function () {
    var HIDE_DELAY = 1500;
    var SMOOTH = 5;
    var WHEEL_MULT = 1;
    var PAD_REM = 2;
    var EDGE = 16;

    function init() {
      var root = document.documentElement;

      var sb = document.createElement('div');
      sb.id = 'custom-sb';
      sb.setAttribute('aria-hidden', 'true');
      var thumb = document.createElement('div');
      thumb.id = 'custom-sb-thumb';
      sb.appendChild(thumb);
      document.body.appendChild(sb);

      function pickScroller() {
        var se = document.scrollingElement || document.documentElement;
        if (se.scrollHeight - se.clientHeight > 1) return se;
        var b = document.body;
        if (b.scrollHeight - b.clientHeight > 1) return b;
        return se;
      }
      var scroller = pickScroller();

      var maxScroll = 0, vh = 0, thumbH = 0, pad = 0, track = 1;
      function measure() {
        scroller = pickScroller();
        maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        vh = window.innerHeight;
        pad = PAD_REM * parseFloat(getComputedStyle(root).fontSize);
        thumbH = thumb.offsetHeight;
        track = Math.max(1, vh - thumbH - pad * 2);
      }

      function render(pos) {
        if (maxScroll <= 1) { sb.style.display = 'none'; return; }
        sb.style.display = '';
        var p = Math.min(1, Math.max(0, pos / maxScroll));
        thumb.style.transform = 'translate3d(0,' + (pad + p * track) + 'px,0)';
      }

      var reduce = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      var locked = false;
      var current = 0, target = 0, animating = false, last = 0;
      var hideTimer = null, dragging = false, hovering = false, nearEdge = false;
      var prevBehavior = '';

      function startAnim() {
        if (animating) return;
        animating = true;
        prevBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto'; // иначе CSS scroll-behavior:smooth борется с анимацией
        last = performance.now();
        requestAnimationFrame(loop);
      }
      function stopAnim() {
        if (!animating) return;
        animating = false;
        root.style.scrollBehavior = prevBehavior;
        current = target = scroller.scrollTop;
      }

      function lock() {
        if (locked) return;
        stopAnim();
        locked = true;
        dragging = false;
        sb.classList.remove('dragging');
        root.classList.remove('sb-dragging');
        root.classList.add('scroll-locked');
        sb.classList.remove('visible');
        window.dispatchEvent(new CustomEvent('scrolllock', { detail: { locked: true } }));
      }

      function unlock() {
        if (!locked) return;
        locked = false;
        root.classList.remove('scroll-locked');
        measure();
        current = target = scroller.scrollTop;
        render(current);
        window.dispatchEvent(new CustomEvent('scrolllock', { detail: { locked: false } }));
      }

      function toggle() { locked ? unlock() : lock(); }

      document.addEventListener('click', function (e) {
        var el = e.target.closest && e.target.closest('[data-scroll]');
        if (el) {
          var v = (el.getAttribute('data-scroll') || '').trim().toLowerCase();
          if (v === 'stop' || v === 'off' || v === 'disable') lock();
          else if (v === 'start' || v === 'on' || v === 'enable') unlock();
          else if (v === 'toggle' || v === '') toggle();
        }
        // клик по якорной ссылке во время инерции — отдаём прокрутку браузеру/Webflow
        if (e.target.closest && e.target.closest('a[href*="#"]')) stopAnim();
      });

      window.smoothScroll = {
        stop: lock,
        start: unlock,
        toggle: toggle,
        isLocked: function () { return locked; }
      };

      function loop(now) {
        if (!animating) return;
        var dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        var diff = target - current;
        if (Math.abs(diff) < 0.5) {
          current = target;
          scroller.scrollTop = current;
          render(current);
          stopAnim();
          return;
        }
        current += diff * (1 - Math.exp(-SMOOTH * dt));
        scroller.scrollTop = current;
        render(current);
        requestAnimationFrame(loop);
      }

      var inner = { el: null, current: 0, target: 0, animating: false, last: 0 };

      function innerLoop(now) {
        if (!inner.animating || !inner.el) return;
        var dt = Math.min(0.05, (now - inner.last) / 1000);
        inner.last = now;

        var diff = inner.target - inner.current;
        if (Math.abs(diff) < 0.5) {
          inner.current = inner.target;
          inner.animating = false;
        } else {
          inner.current += diff * (1 - Math.exp(-SMOOTH * dt));
        }
        inner.el.scrollTop = inner.current;
        if (inner.animating) requestAnimationFrame(innerLoop);
      }

      // Ближайший блок со своим вертикальным скроллом, который ещё может прокрутиться в сторону dy
      function getScrollableParent(el, dy) {
        while (el && el !== document.body && el !== document.documentElement) {
          if (el !== scroller && el.nodeType === 1) {
            var oy = getComputedStyle(el).overflowY;
            if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
              if (dy === undefined) return el;
              var pos = (inner.el === el && inner.animating) ? inner.target : el.scrollTop;
              var max = el.scrollHeight - el.clientHeight;
              if ((dy < 0 && pos > 0.5) || (dy > 0 && pos < max - 0.5)) return el;
            }
          }
          el = el.parentNode;
        }
        return null;
      }

      window.addEventListener('wheel', function (e) {
        if (e.ctrlKey || e.defaultPrevented) return;

        var dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 32;
        else if (e.deltaMode === 2) dy *= window.innerHeight;

        // горизонтальная прокрутка и Shift+колесо — нативно (слайдеры, таблицы)
        var horizontal = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);

        var box = getScrollableParent(e.target, horizontal ? undefined : dy);

        if (locked && !box) { e.preventDefault(); return; }
        if (reduce || horizontal || !dy) return;

        if (box) {
          e.preventDefault();
          if (inner.el !== box || !inner.animating) {
            inner.el = box;
            inner.current = inner.target = box.scrollTop;
          }
          var boxMax = box.scrollHeight - box.clientHeight;
          inner.target = Math.min(boxMax, Math.max(0, inner.target + dy * WHEEL_MULT));
          if (!inner.animating) {
            inner.animating = true;
            inner.last = performance.now();
            requestAnimationFrame(innerLoop);
          }
          return;
        }

        if (!animating) measure();
        if (maxScroll <= 1) return;

        e.preventDefault();

        if (!animating) {
          current = target = scroller.scrollTop;
        }
        target = Math.min(maxScroll, Math.max(0, target + dy * WHEEL_MULT));

        show();
        startAnim();
      }, { passive: false });

      window.addEventListener('touchmove', function (e) {
        if (locked && !getScrollableParent(e.target)) e.preventDefault();
      }, { passive: false });

      var SCROLL_KEYS = { ' ': 1, 'PageUp': 1, 'PageDown': 1, 'Home': 1, 'End': 1, 'ArrowUp': 1, 'ArrowDown': 1 };
      window.addEventListener('keydown', function (e) {
        if (!SCROLL_KEYS[e.key]) return;
        var t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        if (getScrollableParent(t)) return;
        if (locked) { e.preventDefault(); return; }
        stopAnim(); // клавиши прокручивают нативно — не мешаем им инерцией
      });

      function show() {
        if (locked) return;
        sb.classList.add('visible');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          if (!dragging && !hovering && !nearEdge) sb.classList.remove('visible');
        }, HIDE_DELAY);
      }

      var startY = 0, startScroll = 0;
      thumb.addEventListener('pointerdown', function (e) {
        if (locked || e.button !== 0) return;
        stopAnim();
        dragging = true;
        sb.classList.add('dragging');
        root.classList.add('sb-dragging');
        measure();
        startY = e.clientY;
        startScroll = scroller.scrollTop;
        thumb.setPointerCapture(e.pointerId);
        show();
        e.preventDefault();
      });
      thumb.addEventListener('pointermove', function (e) {
        if (locked || !thumb.hasPointerCapture(e.pointerId)) return;
        var ratio = maxScroll / track;
        var y = Math.min(maxScroll, Math.max(0, startScroll + (e.clientY - startY) * ratio));
        scroller.scrollTop = y;
        current = target = y;
        render(y);
      });
      function endDrag(e) {
        dragging = false;
        sb.classList.remove('dragging');
        root.classList.remove('sb-dragging');
        if (thumb.hasPointerCapture(e.pointerId)) thumb.releasePointerCapture(e.pointerId);
        show();
      }
      thumb.addEventListener('pointerup', endDrag);
      thumb.addEventListener('pointercancel', endDrag);
      thumb.addEventListener('mouseenter', function () { hovering = true; show(); });
      thumb.addEventListener('mouseleave', function () { hovering = false; show(); });

      // мышь у правого края — сразу показываем ползунок, пока она там
      document.addEventListener('mousemove', function (e) {
        var near = !locked && e.clientX >= root.clientWidth - EDGE;
        if (near === nearEdge) return;
        nearEdge = near;
        if (near) { measure(); render(scroller.scrollTop); }
        show();
      }, { passive: true });
      document.addEventListener('mouseout', function (e) {
        if (!e.relatedTarget && nearEdge) { nearEdge = false; show(); }
      });

      // одного слушателя в фазе захвата хватает и для документа, и для вложенных блоков
      document.addEventListener('scroll', function (e) {
        var t = e.target;
        if (t !== document && t !== scroller &&
            t !== document.body && t !== document.documentElement) return;

        if (!animating) {
          current = target = scroller.scrollTop;
          render(current);
        }
        show();
      }, { passive: true, capture: true });

      var rmPending = false;
      function remeasure() {
        if (rmPending) return;
        rmPending = true;
        requestAnimationFrame(function () {
          rmPending = false;
          measure();
          if (target > maxScroll) target = maxScroll;
          if (!animating) render(scroller.scrollTop);
        });
      }
      window.addEventListener('resize', remeasure);
      window.addEventListener('load', remeasure);
      if (window.ResizeObserver) new ResizeObserver(remeasure).observe(document.body);

      measure();
      render(scroller.scrollTop);

      if (root.hasAttribute('data-scroll-locked') || document.body.hasAttribute('data-scroll-locked')) lock();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  })();

;
!function(){"use strict";document.documentElement.classList.add("js-enabled");var t=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches,e=[[0,[255,149,0]],[.53,[239,0,145]],[1,[0,148,255]]];function n(t){var n=(t=Math.max(0,Math.min(1,t)))<=.53?0:1,a=e[n],i=e[n+1],o=(t-a[0])/(i[0]-a[0]);return[0,1,2].map(function(t){return(a[1][t]+(i[1][t]-a[1][t])*o)/255})}function a(t,e){return(e||document).querySelector(t)}function i(t,e){return Array.prototype.slice.call((e||document).querySelectorAll(t))}function o(t,e,n){"IntersectionObserver"in window?new IntersectionObserver(function(t){e(t[0].isIntersecting)},{threshold:n||0}).observe(t):e(!0)}var r={shield:'<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6L12 3z"/><path d="m9 12 2 2 4-4"/>',spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',cloud:'<path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 10.5 3.75 3.75 0 0 0 7 18z"/>',people:'<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c2.3.2 4 1.8 4.5 4.8"/>',users:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',grid:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',wrench:'<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.5 2.5-2.5-.5-.5-2.5 2.5-2.5z"/>',rocket:'<path d="M12 15c4-2 7-6 7-11-5 0-9 3-11 7l4 4z"/><path d="M8 11 5 12l-1 4 4-1M13 16l-1 3-4 1"/>',flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'};function s(t){return'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(r[t]||"")+"</svg>"}var c,d,l,u=a("#nav"),h=a("#burger"),f=a("#mmenu");function v(){u.classList.toggle("is-scrolled",window.scrollY>24)}window.addEventListener("scroll",v,{passive:!0}),v(),i('#nav a[href="#"]').forEach(function(t){t.addEventListener("click",function(t){t.preventDefault()})}),h.addEventListener("click",function(){var t=!u.classList.contains("is-open");u.classList.toggle("is-open",t),f.hidden=!t,h.setAttribute("aria-expanded",String(t))}),i("#mmenu a").forEach(function(t){t.addEventListener("click",function(){u.classList.remove("is-open"),f.hidden=!0,h.setAttribute("aria-expanded","false")})}),c=.06,i("#heroTitle > span").forEach(function(t){var e=t.textContent.trim().split(/\s+/);t.innerHTML=e.map(function(t){return'<span class="hero-heading-word" style="animation-delay:'+(c+=.035).toFixed(2)+'s">'+t+"</span>"}).join(" "),c+=.12}),d=i("#ticker .hero-ticker-word-active"),l=0,d.length&&(d[0].classList.add("is-active"),t||setInterval(function(){d[l].classList.remove("is-active"),l=(l+1)%d.length,d[l].classList.add("is-active")},1300));var p="IntersectionObserver"in window?new IntersectionObserver(function(t){t.forEach(function(t){t.isIntersecting&&(t.target.classList.add("is-revealed"),p.unobserve(t.target))})},{rootMargin:"0px 0px -6% 0px"}):null;function m(t){return t.toLocaleString("en-US")}i("[data-reveal]").forEach(function(t){p?p.observe(t):t.classList.add("is-revealed")});var g="IntersectionObserver"in window?new IntersectionObserver(function(e){e.forEach(function(e){if(e.isIntersecting){g.unobserve(e.target);var n=e.target,a=+n.getAttribute("data-to"),i=n.getAttribute("data-suffix")||"";if(t)n.textContent=m(a)+i;else{var o=performance.now();!function t(e){var r=Math.min(1,(e-o)/1400),s=Math.round(a*(1-Math.pow(1-r,3)));n.textContent=m(s)+i,r<1&&requestAnimationFrame(t)}(o)}}})},{threshold:.6}):null;function w(t){var e=document.createRange();e.selectNodeContents(t);var n=getSelection();n.removeAllRanges(),n.addRange(e)}i("[data-to]").forEach(function(t){g&&g.observe(t)}),i(".footer-copy-button").forEach(function(t){t.addEventListener("click",function(){var e=t.getAttribute("data-copy");try{navigator.clipboard.writeText(e).then(function(){t.textContent="Copied",setTimeout(function(){t.textContent="Copy"},1400)},function(){w(t.previousElementSibling)})}catch(e){w(t.previousElementSibling)}})});var M,y={};function b(t,e,n){return setInterval(function(){y[t]&&!document.hidden&&e()},n)}i(".services-card[data-svk]").forEach(function(t){var e=t.getAttribute("data-svk");y[e]=!("IntersectionObserver"in window),"IntersectionObserver"in window?new IntersectionObserver(function(n){y[e]=n[0].isIntersecting,n[0].isIntersecting&&t.classList.add("is-inview")},{threshold:.15}).observe(t):t.classList.add("is-inview")}),function(){var e=i(".services-card");if(!t){e.forEach(function(t){t.addEventListener("pointermove",function(e){var n=t.getBoundingClientRect();t.style.setProperty("--cx",((e.clientX-n.left)/n.width-.5).toFixed(3)),t.style.setProperty("--cy",((e.clientY-n.top)/n.height-.5).toFixed(3))}),t.addEventListener("pointerleave",function(){t.style.setProperty("--cx",0),t.style.setProperty("--cy",0)})});var n=i(".services-card [data-par]"),a=!1;addEventListener("scroll",function(){a||(a=!0,requestAnimationFrame(o))},{passive:!0}),addEventListener("resize",o),o()}function o(){a=!1;var t=innerHeight;n.forEach(function(e){var n=e.closest(".services-card").getBoundingClientRect();n.bottom<-50||n.top>t+50||e.style.setProperty("--py",((n.top+n.height/2-t/2)*+e.getAttribute("data-par")).toFixed(1))})}}(),function(){var e=i("#svc0 .services-task"),n=a("#msDev");if(e.length){var o=[["Set up new laptop","Grant system access","Deploy updates"],["Patch 214 devices","Renew Microsoft 365 licences","Back up file servers"],["Onboard new starter","Reset MFA for remote user","Rotate admin credentials"]],r=0,s=0;t?e.forEach(function(t){t.classList.add("is-done")}):b("ms",function(){s<3?(e[s].classList.add("is-done"),3===++s&&(n.textContent="All online")):s<5?s++:(s=0,r=(r+1)%o.length,e.forEach(function(t){t.classList.remove("is-done")}),n.textContent="Updating…",function(t){e.forEach(function(e,n){var a=e.querySelector(".services-task-label");a.style.opacity=0,setTimeout(function(){a.textContent=o[t][n],a.style.opacity=1},300)})}(r))},900)}}(),function(){var e=a("#msWave");if(e){var n=[0,1,2,3].map(function(t){return a("#msW"+t)}),i=document.createElement("div");i.className="services-managed-layers",e.parentNode.appendChild(i);var r=[18,7,7,2.2],s=[];n.forEach(function(t,e){t.removeAttribute("filter");var n=document.createElementNS("http://www.w3.org/2000/svg","svg");n.setAttribute("viewBox","0 0 900 380"),n.setAttribute("preserveAspectRatio","none"),n.classList.add("services-managed-layer"),n.appendChild(t),i.appendChild(n),s.push(n)}),e.classList.add("services-managed-defs"),h(),addEventListener("resize",h),window.ResizeObserver&&new ResizeObserver(h).observe(i);var c=[{y0:350,y1:120,a:26,k:.006,s:.35,ph:0,th:120},{y0:335,y1:85,a:22,k:.0075,s:.45,ph:1.2,th:58},{y0:368,y1:140,a:18,k:.009,s:.55,ph:2.6,th:38},{y0:322,y1:72,a:22,k:.0075,s:.45,ph:1.2,th:5}];window.msWaveCfg={waves:c,blur:r,speed:1,refresh:function(){h();v(window.msWaveCfg.t||0)}};if(v(0),!t){var d=!1;o(i,function(t){d=t});var l=performance.now(),u=0;!function t(e){requestAnimationFrame(t),!d||e-u<33||(u=e,window.msWaveCfg.t=(window.msWaveCfg.t||0)+Math.min(.1,(e-(window.msWaveCfg.last||e))/1e3)*window.msWaveCfg.speed,window.msWaveCfg.last=e,v(window.msWaveCfg.t))}(l)}}function h(){var t=i.getBoundingClientRect();if(t.width){var e=(t.width/900+t.height/380)/2;s.forEach(function(t,n){t.style.filter="blur("+(r[n]*e).toFixed(2)+"px)"})}}function f(t,e,n){for(var a=[],i=[],o=-40;o<=940;o+=28){var r=(o+40)/980,s=t.y0+(t.y1-t.y0)*(r*r*(3-2*r)*.6+.4*r)+t.a*Math.sin(o*t.k+e*t.s+t.ph)+.45*t.a*Math.sin(o*t.k*2.1-e*t.s*1.4+2*t.ph)+n,c=t.th*(.6+.4*Math.sin(.004*o+.3*e+t.ph))*(.55+.45*r);a.push([o,s-c/2]),i.push([o,s+c/2])}function d(t){for(var e="",n=1;n<t.length-1;n++){var a=(t[n][0]+t[n+1][0])/2,i=(t[n][1]+t[n+1][1])/2;e+=" Q"+t[n][0].toFixed(1)+" "+t[n][1].toFixed(1)+" "+a.toFixed(1)+" "+i.toFixed(1)}var o=t[t.length-1];return e+" L"+o[0].toFixed(1)+" "+o[1].toFixed(1)}return i.reverse(),"M"+a[0][0]+" "+a[0][1].toFixed(1)+d(a)+" L"+i[0][0]+" "+i[0][1].toFixed(1)+d(i)+"Z"}function v(t){for(var e=0;e<4;e++)n[e].setAttribute("d",f(c[e],t,3===e?-14:0))}}(),function(){if(a("#cyWrap")){var e=i("#cyWrap .services-cyber-orb"),n=a("#cyCount"),o=1284,r=-16*Math.PI/180,s=[.4,3.4,1.9],c=[.45,.45,.7];!function n(a){if(requestAnimationFrame(n),y.cy&&!document.hidden){var i=(a||0)/1e3;e.forEach(function(e,n){var a=s[n]+i*c[n]*(t?0:1),o=150*Math.cos(a),d=46*Math.sin(a),l=o*Math.cos(r)-d*Math.sin(r),u=o*Math.sin(r)+d*Math.cos(r)+5,h=Math.sin(a)>0;e.style.transform="translate("+l.toFixed(1)+"px,"+u.toFixed(1)+"px) scale("+(h?1:.78)+")",e.style.zIndex=h?3:0,e.style.opacity=h?1:.75})}}(),t||b("cy",function(){o+=1+Math.floor(3*Math.random()),n.textContent=o.toLocaleString("en-US")},1600)}}(),function(){var e=a("#aiCv");if(e){for(var n=e.getContext("2d"),i=0,o=0,r=1,s=[],c=-999,d=-999,l=["#EF0091","#EF0091","#FF4FB8","#C03BFF","#FF7AC6"],u=0;u<900;u++)s.push({a:Math.random()*Math.PI*2,sp:.08+.12*Math.random(),r:Math.random()-.5,z:Math.random(),c:l[Math.random()*l.length|0],s:.6+1.8*Math.random(),ox:0,oy:0});L(),addEventListener("resize",L);var h=a("#svc2");h.addEventListener("pointermove",function(t){var n=e.getBoundingClientRect();c=t.clientX-n.left,d=t.clientY-n.top}),h.addEventListener("pointerleave",function(){c=d=-999}),function e(a){if(requestAnimationFrame(e),y.ai&&!document.hidden){var l=(a||0)/1e3;n.setTransform(r,0,0,r,0,0),n.clearRect(0,0,i,o);for(var u=.52*i,h=.5*o,f=.46*i,v=.3*o,p=-.42,m=0;m<900;m++){var g=s[m];t||(g.a+=.016*g.sp);var w=g.a,M=1+.55*g.r+.12*Math.sin(3*w+.6*l),b=Math.cos(w)*f*M,x=Math.sin(w)*v*M*(.85+.25*Math.sin(2*w+.4*l)),E=u+b*Math.cos(p)-x*Math.sin(p),L=h+b*Math.sin(p)+x*Math.cos(p),A=E-c,C=L-d,k=A*A+C*C;if(k<9e3){var F=18*(1-k/9e3);g.ox+=A/Math.sqrt(k+1)*F*.08,g.oy+=C/Math.sqrt(k+1)*F*.08}g.ox*=.94,g.oy*=.94;var R=.45+.55*(.5+.5*Math.sin(w));n.globalAlpha=.25+.6*R*(.4+.6*g.z),n.fillStyle=g.c,n.beginPath(),n.arc(E+g.ox,L+g.oy,g.s*(.6+.7*R),0,6.283),n.fill()}n.globalAlpha=1}}();var f=["Summarise our service requests","Draft a Copilot rollout plan","Find risky sign-ins this week"],v=["Your summary is ready","Your rollout plan is ready","3 sign-ins flagged for review"],p=0,m=a("#aiQ"),g=a("#aiA"),w=a("#aiAt");if(t)return m.textContent=f[0],void g.classList.add("is-shown");var M=0,x=0,E=0;m.textContent="",b("ai",function(){0===x?(M++,m.textContent=f[p].slice(0,M),M>=f[p].length&&(x=1,E=0)):1===x?(6===++E&&(w.textContent=v[p],g.classList.add("is-shown")),E>40&&(x=2)):(g.classList.remove("is-shown"),p=(p+1)%f.length,M=0,x=0,m.textContent="")},55)}function L(){r=Math.min(devicePixelRatio||1,2),i=e.clientWidth,o=e.clientHeight,e.width=i*r,e.height=o*r}}(),function(){var e=a("#dgSvg");if(e){var n=320,r=300,s=150,c=58,d=[["n1","Salesforce CRM",190,90],["n2","Dynamics 365 CRM",450,90],["n3","Dynamics 365 ERP",100,300],["n4","Power BI & Analytics",536,300],["n5","Digital Platforms",320,510]],l='<defs><linearGradient id="dgGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient><linearGradient id="dgEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient><linearGradient id="dgGrad" x1="0" x2="1"><stop offset="0" stop-color="#FF9A2E"/><stop offset=".3" stop-color="#F44B86"/><stop offset=".55" stop-color="#D945B5"/><stop offset=".78" stop-color="#8463F5"/><stop offset="1" stop-color="#2F98FF"/></linearGradient></defs>';d.forEach(function(e,a){var i,o,d,u=+e[2],h=e[3];if(h<r-50){var f=n+(u<n?-36:36);i="M"+u+" "+(h+26)+" V"+(h+66)+" H"+f+" V"+(r-c/2),o=(u+f)/2,d=h+66}else if(h>r+50&&Math.abs(u-n)<4)i="M"+u+" "+(h-26)+" V"+(r+c/2+10),o=u,d=(h-26+r+c/2+10)/2;else if(h>r+50){var v=n+(u<n?-36:36);i="M"+u+" "+(h-26)+" V"+(h-66)+" H"+v+" V"+(r+c/2),o=(u+v)/2,d=h-66}else{var p=u<n?u+m(e[1])/2:u-m(e[1])/2;i="M"+p+" "+h+" H"+(u<n?n-s/2:n+s/2),o=(p+(u<n?n-s/2-10:n+s/2+10))/2,d=h}l+='<path class="solutions-diagram-wire" data-node="'+e[0]+'" id="dw'+a+'" d="'+i+'"/>',l+='<circle class="solutions-diagram-joint" data-node="'+e[0]+'" cx="'+o+'" cy="'+d+'" r="2.6"/>',t||(l+='<circle r="2.2" fill="#fff" opacity=".85"><animateMotion dur="'+(2.6+.3*a)+'s" begin="'+.3*a+'s" repeatCount="indefinite" keyPoints="'+(a%2?"1;0":"0;1")+'" keyTimes="0;1" calcMode="linear"><mpath href="#dw'+a+'"/></animateMotion></circle>')}),d.forEach(function(t){var e=+t[2],n=t[3],a=m(t[1]);l+='<g class="solutions-diagram-box'+("n1"===t[0]||"n2"===t[0]?" solutions-diagram-crm":"")+'" data-node="'+t[0]+'"><rect x="'+(e-a/2)+'" y="'+(n-26)+'" width="'+a+'" height="52" rx="10"/><text x="'+e+'" y="'+(n+5)+'" text-anchor="middle">'+t[1].replace("&","&amp;")+"</text></g>"}),l+='<rect x="'+(n-s/2-10)+'" y="'+(r-c/2-10)+'" width="'+(s+20)+'" height="'+(c+20)+'" rx="14" fill="none" stroke="rgba(169,166,217,.25)" stroke-dasharray="3 5"/>',l+='<rect x="'+(n-s/2)+'" y="'+(r-c/2)+'" width="'+s+'" height="'+c+'" rx="9" fill="#fff"/><use href="#logo" x="'+(n-58)+'" y="'+(r-13.5)+'" width="116" height="27" style="color:#04032d"/>',e.innerHTML=l;var u=i("#solList .solutions-row"),h=u.map(function(t){return t.getAttribute("data-node")}),f="n1",v=!1;u.forEach(function(t){var e=t.getAttribute("data-node");t.addEventListener("pointerenter",function(){v=!0,g(e)}),t.addEventListener("focus",function(){g(e)}),t.addEventListener("pointerleave",function(){v=!1})}),i(".solutions-diagram-box",e).forEach(function(t){t.addEventListener("pointerenter",function(){v=!0,g(t.getAttribute("data-node"))}),t.addEventListener("pointerleave",function(){v=!1})}),g("n1");var p=!1;o(e,function(t){p=t}),t||setInterval(function(){if(p&&!v&&!document.hidden){var t=h.indexOf(f);g(h[(t+1)%h.length])}},3e3)}function m(t){return 8.1*t.length+36}function g(t){f=t,i("[data-node]",e).forEach(function(e){e.classList.toggle("is-highlighted",e.getAttribute("data-node")===t)}),u.forEach(function(e){e.classList.toggle("is-highlighted",e.getAttribute("data-node")===t)})}}(),function(){var e=a("#tlRow"),n=a("#tlRole");if(e){var r=i(".services-team-avatar.services-team-avatar-new",e),s=0,c=!1;d(0),o(e,function(t){c=t}),i(".services-team-avatar.services-team-avatar-new",e).forEach(function(t,e){t.addEventListener("pointerenter",function(){s=e,d(e)})}),t||setInterval(function(){c&&!document.hidden&&d(s=(s+1)%r.length)},2600)}function d(e){r.forEach(function(t,n){t.classList.toggle("is-active",n===e)});var a=n.parentNode;a.classList.add("is-hidden"),setTimeout(function(){n.textContent=r[e].getAttribute("data-role"),a.classList.remove("is-hidden")},t?0:220)}}(),function(){var e=a("#solAmb");if(e){for(var n=e.getContext("2d"),i=0,r=0,s=1,c=!1,d=-999,l=-999,u=[],h=0;h<120;h++)u.push({ang:6.2832*Math.random(),rd:Math.pow(Math.random(),.85),va:.0016*(Math.random()-.5),ph:6.28*Math.random(),w:.04+.06*Math.random(),r:1.9*Math.random()+.8,c:f(Math.random()),a:.45+.45*Math.random(),ox:0,oy:0});v(),window.addEventListener("resize",v),o(e,function(t){c=t}),e.parentElement.addEventListener("pointermove",function(t){var n=e.getBoundingClientRect();d=t.clientX-n.left,l=t.clientY-n.top}),e.parentElement.addEventListener("pointerleave",function(){d=l=-999}),function e(a){if(requestAnimationFrame(e),c&&!document.hidden){var o=(a||0)/1e3;n.setTransform(s,0,0,s,0,0),n.clearRect(0,0,i,r);var h=i-Math.min(320,.22*i),f=Math.min(110,.08*r),v=Math.min(560,.5*i),p=Math.min(440,.42*r);u.forEach(function(e){t||(e.ang+=e.va);var a=Math.min(1,e.rd+(t?0:e.w*Math.sin(.4*o+e.ph))),i=h+Math.cos(e.ang)*a*v,r=f+Math.sin(e.ang)*a*p;if(!t){var s=i+e.ox-d,c=r+e.oy-l,u=s*s+c*c;if(u<8e3){var m=Math.sqrt(u)||1,g=2.2*(1-u/8e3);e.ox+=s/m*g,e.oy+=c/m*g}e.ox*=.93,e.oy*=.93}var w=Math.pow(1-a,.8);w<.02||(n.globalAlpha=e.a*w*(.7+.3*Math.sin(1.3*o+e.ph)),n.fillStyle=e.c,n.beginPath(),n.arc(i+e.ox,r+e.oy,e.r,0,6.2832),n.fill())}),n.globalAlpha=1}}()}function f(t){var e,n,a,i=[239,0,145];return t<.53?(e=[255,149,0],n=i,a=t/.53):(e=i,n=[0,148,255],a=(t-.53)/.47),"rgb("+[0,1,2].map(function(t){return Math.round(e[t]+(n[t]-e[t])*a)}).join(",")+")"}function v(){s=Math.min(devicePixelRatio||1,2),i=e.clientWidth,r=e.clientHeight,e.width=i*s,e.height=r*s}}(),function(){var t=a("#svc3");if(t){var e=a(".services-visual",t),n=i(".services-cloud-layer[data-l]",t);n.forEach(function(t){t.addEventListener("pointerenter",function(){o(t.getAttribute("data-l"))})}),t.addEventListener("pointerleave",function(){o(null)})}function o(t){null==t?e.removeAttribute("data-cl"):e.setAttribute("data-cl",t),n.forEach(function(e){e.classList.toggle("is-active",e.getAttribute("data-l")===String(t))})}}(),function(){var e=a("#cases"),n=a("#tsDots"),o=a("#tsPrev"),r=a("#tsNext");if(e){var s,c=i(".cases-card",e);o.addEventListener("click",function(){p(f()-1)}),r.addEventListener("click",function(){p(f()+1)}),e.addEventListener("keydown",function(t){"ArrowRight"===t.key&&(t.preventDefault(),p(f()+1)),"ArrowLeft"===t.key&&(t.preventDefault(),p(f()-1))}),e.addEventListener("scroll",function(){clearTimeout(s),s=setTimeout(m,60)},{passive:!0});var d=0;window.addEventListener("resize",function(){Math.abs(innerWidth-d)>20&&(d=innerWidth,v())}),d=innerWidth,v()}function l(){return parseFloat(getComputedStyle(e).columnGap)||20}function u(){return Math.max(1,c.length-(t=c[0],Math.max(1,Math.round(e.clientWidth/(t.getBoundingClientRect().width+l()))))+1);var t}function h(){return c[0].getBoundingClientRect().width+l()}function f(){return Math.round(e.scrollLeft/h())}function v(){var t=u();n.innerHTML="";for(var e=0;e<t;e++){var a=document.createElement("button");a.type="button",a.className="tag-button",a.setAttribute("role","tab"),a.setAttribute("aria-label","Show testimonial "+(e+1)),function(t){a.addEventListener("click",function(){p(t)})}(e),n.appendChild(a)}m()}function p(n){n=Math.max(0,Math.min(u()-1,n)),e.scrollTo({left:n*h(),behavior:t?"auto":"smooth"})}function m(){var t=f(),e=u();i("button",n).forEach(function(e,n){e.classList.toggle("is-active",n===t),e.setAttribute("aria-selected",n===t?"true":"false")}),o.classList.toggle("is-disabled",t<=0),r.classList.toggle("is-disabled",t>=e-1),o.setAttribute("aria-disabled",t<=0),r.setAttribute("aria-disabled",t>=e-1)}}(),i(".cases-video").forEach(function(t){t.addEventListener("click",function(){var e=t.getAttribute("data-video");if(e&&!t.classList.contains("is-playing")){var n=document.createElement("video");n.src=e,n.controls=!0,n.autoplay=!0,n.playsInline=!0,t.appendChild(n),t.classList.add("is-playing")}})}),function(){var e=a("#ticker");if(e){var n=a(".hero-ticker-slot",e),o=i(".hero-ticker-word",e),r=["#FF9500","#FF4F4A","#EF0091","#B13BE8","#7A4DFF","#0094FF"];if(o.forEach(function(t,e){t.style.setProperty("--i",e)}),t)e.classList.add("is-done");else{e.classList.add("is-sequencing");var s=0;setTimeout(function t(){if(s>=o.length)return n.innerHTML="",void e.classList.add("is-done");var a=document.createElement("b");a.textContent=o[s].textContent.replace(".",""),a.style.color=r[s%r.length],n.innerHTML="",n.appendChild(a),s++,setTimeout(t,620)},350)}}}(),function(){var e=a("#advBody"),n=i("#advSteps i,#advSteps .tag-i");if(e){var o={},r=[["ops","Keep IT running smoothly","wrench","Managed Services","Operate, support and optimise your technology environment with enterprise-grade managed IT services."],["risk","Reduce cyber risk","shield","Cybersecurity","Proactive security services, threat detection, compliance and cyber resilience through DIMIYA Cyber."],["ai","Adopt AI securely","spark","AI Services","Adopt, integrate and scale AI through enterprise platforms, custom AI solutions, intelligent agents and responsible governance."],["cloud","Move to the cloud","cloud","DIMIYA Cloud","Private cloud, hybrid infrastructure, disaster recovery and cloud migration designed for security, performance and control."],["talent","Add specialist talent","people","Technology Resourcing","Access skilled technology, cybersecurity, cloud, AI, data and project professionals who integrate with your organisation."],["apps","Connect CRM, ERP and data","grid","Enterprise Applications & Data","Connect CRM, ERP, analytics and digital platforms to improve customer experiences, streamline operations and make better business decisions."]],c=[["full","We don’t have an internal IT team","flag","Fully Managed Services","End-to-end management of infrastructure, cloud, cybersecurity, applications and support services."],["co","Our IT team needs extra capacity","users","Co-Managed Services","Extend your internal IT team with specialist expertise and operational support."],["proj","We have a specific project in mind","rocket","Project & Transformation Delivery","Cloud migrations, cybersecurity programs, AI initiatives, ERP and CRM deployments, data platforms and digital transformation projects."],["team","We need people inside our team","people","Specialist Talent & Team Augmentation","Highly skilled technology, cybersecurity, cloud, AI, ERP, CRM, data and project professionals on demand."]];u()}function d(t){n.forEach(function(e,n){e.classList.toggle("is-active",n<=t)})}function l(n,r,c,l){d("a"===c?0:1),e.innerHTML='<p class="advisor-question">'+n+'</p><div class="advisor-options">'+r.map(function(t){return'<button class="advisor-option" data-v="'+t[0]+'"><span class="advisor-option-icon">'+s(t[2])+"</span>"+t[1]+"</button>"}).join("")+"</div>"+("b"===c?'<button class="advisor-link-button" id="advBack">← Back</button>':""),i(".advisor-option",e).forEach(function(e){e.addEventListener("click",function(){(e.classList.add("is-selected"),o[c]=r.filter(function(t){return t[0]===e.getAttribute("data-v")})[0],setTimeout(l,t?0:260))})});var h=a("#advBack");h&&h.addEventListener("click",u)}function u(){l("What matters most right now?",r,"a",h)}function h(){l("How would you like to work with us?",c,"b",f)}function f(){d(2);var t=o.a,n=o.b;e.innerHTML='<div class="advisor-result"><small>Your recommendation</small><h3>'+t[3].replace("&","&amp;")+"</h3><p>"+t[4]+'</p><div class="advisor-result-grid"><div><small>Engagement model</small><b>'+n[3].replace("&","&amp;")+"</b><p>"+n[4]+'</p></div><div><small>What happens next</small><b>A specialist contacts you</b><p>Within one business day, to discuss your goals and recommend next steps.</p></div></div><div class="advisor-result-buttons"><a class="button button-white" href="#contact">Book a Free Consultation</a><button class="button button-outline-light" id="advRe">Start again</button></div></div>',a("#advRe").addEventListener("click",u)}}(),window.__DMY={RM:t,$:a,$$:i,onVisible:o,grad:n,DOTS:[[115.25,53.76,6.25],[125,65.26,6],[136,75.76,5.75],[148.5,84.52,5.75],[162.75,89.52,5.75],[177.75,89.77,5.5],[192,85.52,5.5],[204,76.01,5.25],[211.75,63.26,5.25],[215.25,48.51,4.75],[213,33.51,4.75],[206.25,20,4.5],[195.25,10,4],[181.5,4,4],[166.25,3.5,3.5],[151.75,7.5,3],[139,15.75,2.25],[177,17,2.25],[190.5,22.75,2.5],[198.75,35.76,3.25],[200,51.51,4],[193,64.51,4.75],[179.75,72.01,5.25],[150,66.51,4.25],[137.75,57.01,3.75],[127.5,45.51,3.25],[164.5,72.26,4.75],[104.75,41.51,6.25],[95,30.01,6],[84,19.5,5.75],[71.5,10.75,5.75],[57.25,5.75,5.75],[42.25,5.5,5.5],[28,9.75,5.5],[16,19.25,5.25],[8.25,32.01,5.25],[4.75,46.76,4.75],[7,61.76,4.75],[13.75,75.26,4.5],[24.75,85.27,4],[38.5,91.27,4],[53.75,91.77,3.5],[68.25,87.77,3],[81,79.52,2.25],[43,78.26,2.25],[29.5,72.51,2.5],[21.25,59.51,3.25],[20,43.76,4],[27,30.76,4.75],[40.25,23.25,5.25],[70,28.76,4.25],[82.25,38.26,3.75],[92.5,49.76,3.25],[55.5,23,4.75]],icon:s}}();

;(()=>{if(!document.querySelector('.page-guides')){const g=document.createElement('div');g.className='page-guides';g.setAttribute('aria-hidden','true');document.body.prepend(g);}})();
