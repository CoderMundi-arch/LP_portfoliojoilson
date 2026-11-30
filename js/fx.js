/* Efeitos de referência firecrawl.dev, em preto e cinza:
   moldura de grade com cruzes, rótulos que embaralham, campo ASCII animado e estrelas. */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const main = document.querySelector('main') || document.body;

  /* ---------- moldura: linhas verticais fixas + cruzes no topo de cada bloco ---------- */
  const frame = document.createElement('div');
  frame.className = 'fx-frame';
  frame.setAttribute('aria-hidden', 'true');
  document.body.prepend(frame);

  const blocks = main.querySelectorAll(':scope > section:not(.hero), :scope > article');
  blocks.forEach((b) => {
    b.classList.add('fx-block');
    ['l', 'r'].forEach((side) => {
      const c = document.createElement('span');
      c.className = `fx-cross fx-cross--${side}`;
      c.setAttribute('aria-hidden', 'true');
      b.appendChild(c);
    });
  });

  /* ---------- rótulos (eyebrows) que embaralham ao entrar na tela ---------- */
  const GLYPHS = '!<>-_\\/[]{}=+*^?#01:;';
  const scramble = (el) => {
    const nodes = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (walk.currentNode.nodeValue.trim()) nodes.push(walk.currentNode);
    const orig = nodes.map((n) => n.nodeValue);
    const total = orig.reduce((s, t) => s + t.length, 0);
    const dur = Math.min(900, 380 + total * 14);
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      let seen = 0;
      nodes.forEach((n, i) => {
        const src = orig[i];
        let out = '';
        for (let k = 0; k < src.length; k++) {
          const ch = src[k];
          const at = (seen + k) / total;
          out += ch === ' ' || at < p ? ch : (at < p + 0.25 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : ' ');
        }
        seen += src.length;
        n.nodeValue = out;
      });
      if (p < 1) requestAnimationFrame(tick);
      else nodes.forEach((n, i) => { n.nodeValue = orig[i]; });
    };
    requestAnimationFrame(tick);
  };
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((ens) => ens.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      scramble(en.target);
    }), { threshold: 0.6 });
    document.querySelectorAll('main .eyebrow').forEach((el) => {
      if (el.closest('.hero')) return; // o hero já tem entrada própria
      el.style.minWidth = `${el.getBoundingClientRect().width}px`;
      io.observe(el);
    });
  }

  /* ---------- campo ASCII animado (canvas) ---------- */
  const RAMP = ' .·:-=+*#';
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  document.querySelectorAll('[data-ascii]').forEach((host) => {
    const cv = document.createElement('canvas');
    cv.className = 'fx-ascii';
    cv.setAttribute('aria-hidden', 'true');
    host.prepend(cv);
    const ctx = cv.getContext('2d');
    const CELL = 14;
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0, on = false;
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `500 11px "Geist Mono", ui-monospace, monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    };
    const draw = (t) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = getComputedStyle(host).getPropertyValue('--ascii-ink') || '#8e8e93';
      const cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL), z = t * 0.00012;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          let n = noise(x * 0.09 + z, y * 0.14 - z * 0.6) * 0.65 + noise(x * 0.31 - z * 2, y * 0.31 + z) * 0.35;
          n = (n - 0.6) * 3.4;
          if (n <= 0) continue;
          const ch = RAMP[Math.min(RAMP.length - 1, (n * RAMP.length) | 0)];
          if (ch !== ' ') ctx.fillText(ch, x * CELL + CELL / 2, y * CELL + CELL / 2);
        }
      }
    };
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 66) return; // ~15 fps basta
      last = t; draw(t);
    };
    size(); draw(0);
    if ('ResizeObserver' in window) new ResizeObserver(() => { size(); draw(last); }).observe(cv);
    if (reduce || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !on) { on = true; raf = requestAnimationFrame(loop); }
      else if (!en.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
    }).observe(host);
  });
})();

/* ---------- Claude ⇄ Codex: quem está trabalhando e a passagem de tarefa ---------- */
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('MutationObserver' in window)) return;
  const NAME = { claude: 'Claude', codex: 'Codex' };
  const SAY = { claude: 'Claude → Codex', codex: 'Codex → Claude' };
  document.querySelectorAll('[data-agents]').forEach((root) => {
    const timers = new WeakMap();
    const handoff = (duo, from, to) => {
      clearTimeout(timers.get(duo));
      duo.classList.remove('is-ab', 'is-ba', 'is-say');
      void duo.offsetWidth; // reinicia a animação do pacote
      duo.classList.add(from === 'claude' ? 'is-ab' : 'is-ba', 'is-say');
      duo.querySelector('.duo__say').textContent = SAY[from];
      timers.set(duo, setTimeout(() => duo.classList.remove('is-say'), 1500));
    };
    new MutationObserver((muts) => muts.forEach((m) => {
      const el = m.target;
      if (!el.matches('.console__log li[data-by]')) return;
      if (!el.classList.contains('is-doing') || (m.oldValue || '').includes('is-doing')) return;
      const duo = el.closest('.console__run')?.querySelector('[data-duo]');
      if (!duo) return;
      const first = !el.previousElementSibling;
      const prev = first ? null : duo.dataset.active;
      const now = el.dataset.by;
      duo.dataset.active = now;
      if (prev && prev !== now && NAME[prev]) handoff(duo, prev, now);
    })).observe(root, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    // saída pronta: os dois ficam em repouso
    new MutationObserver((muts) => muts.forEach((m) => {
      const el = m.target;
      if (el.matches('.console__out') && el.classList.contains('is-ready')) {
        const duo = el.closest('.console__run')?.querySelector('[data-duo]');
        if (duo) duo.dataset.active = 'done';
      }
    })).observe(root, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
})();

/* ---------- 05 Vitrine de sites: filtros, "ver todos", rolagem no hover e entrada ---------- */
(() => {
  const root = document.querySelector('[data-vitrine]');
  if (!root) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = [...root.querySelectorAll('.vt')];
  const filters = [...document.querySelectorAll('[data-vt-filter]')];
  const more = document.querySelector('[data-vt-more]');
  const LIMIT = Number(root.dataset.limit || 8);
  let cat = 'all', expanded = false;

  // quanto cada print precisa rolar dentro do navegador
  const measure = (card) => {
    const img = card.querySelector('.vt__shot');
    const view = card.querySelector('.vt__view');
    if (!img || !view || !img.naturalWidth) return;
    const h = view.clientWidth * (img.naturalHeight / img.naturalWidth);
    const dist = Math.max(0, h - view.clientHeight);
    card.style.setProperty('--scroll', `${-dist}px`);
    card.style.setProperty('--dur', `${Math.min(10, Math.max(4, dist / 150))}s`);
  };
  cards.forEach((c) => {
    const img = c.querySelector('.vt__shot');
    if (img) img.complete ? measure(c) : img.addEventListener('load', () => measure(c), { once: true });
  });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver((ens) => ens.forEach((en) => measure(en.target.closest('.vt'))));
    cards.forEach((c) => { const v = c.querySelector('.vt__view'); if (v) ro.observe(v); });
  }

  // entrada ao rolar
  let io = null;
  if (!reduce && 'IntersectionObserver' in window) {
    io = new IntersectionObserver((ens) => {
      let k = 0;
      ens.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.style.transitionDelay = '0s';
        setTimeout(() => el.classList.add('is-vis'), (k++) * 90);
        io.unobserve(el);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  }
  const watch = (c) => { if (io) io.observe(c); else c.classList.add('is-vis'); };

  const apply = () => {
    let shown = 0;
    cards.forEach((c) => {
      const match = cat === 'all' || c.dataset.cat === cat;
      const within = expanded || cat !== 'all' || shown < LIMIT;
      const show = match && within;
      if (match) shown++;
      const was = !c.hidden;
      c.hidden = !show;
      if (show && !was) { c.classList.remove('is-vis'); watch(c); }
    });
    const total = cards.filter((c) => cat === 'all' || c.dataset.cat === cat).length;
    if (more) more.hidden = expanded || cat !== 'all' || total <= LIMIT;
    // o 1º e o 2º card visíveis ficam grandes só em "Todos"
    let n = 0;
    cards.forEach((c) => { if (!c.hidden) { c.classList.toggle('vt--lg', cat === 'all' && n < 2); n++; } });
    cards.forEach((c) => { if (!c.hidden) requestAnimationFrame(() => measure(c)); });
    if (window.ScrollTrigger) requestAnimationFrame(() => window.ScrollTrigger.refresh());
  };

  filters.forEach((b) => b.addEventListener('click', () => {
    cat = b.dataset.vtFilter;
    filters.forEach((f) => f.setAttribute('aria-pressed', String(f === b)));
    apply();
  }));
  if (more) more.querySelector('button').addEventListener('click', () => { expanded = true; apply(); });

  cards.forEach((c) => { if (!c.hidden) watch(c); });
  apply();
})();

/* ---------- botão flutuante de WhatsApp: aparece depois do topo, balão uma vez ---------- */
(() => {
  const btn = document.querySelector('[data-wa-float]');
  if (!btn) return;
  const cfg = window.PORTFOLIO_CONFIG || {};
  if (!cfg.whatsapp) { btn.remove(); return; }
  const msg = 'Olá, Joilson! Vi seu portfólio e gostaria de conversar sobre uma oportunidade.';
  btn.href = `${cfg.whatsapp}${cfg.whatsapp.includes('?') ? '&' : '?'}text=${encodeURIComponent(msg)}`;
  let shown = false, bubbled = false;
  const show = () => {
    if (shown) return;
    shown = true;
    btn.classList.add('is-on');
    if (bubbled) return;
    bubbled = true;
    setTimeout(() => btn.classList.add('is-msg'), 1400);
    setTimeout(() => btn.classList.remove('is-msg'), 8000);
  };
  btn.addEventListener('mouseenter', () => btn.classList.remove('is-msg'));
  const check = () => { if (window.scrollY > window.innerHeight * 0.6) show(); };
  window.addEventListener('scroll', check, { passive: true });
  setTimeout(show, 6000);
  check();
})();

/* ---------- 04 MundiFlow: abas que trocam a tela, avanço automático quando visível ---------- */
(() => {
  document.querySelectorAll('[data-mf]').forEach((root) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tabs = [...root.querySelectorAll('[data-mf-tab]')];
    const shots = [...root.querySelectorAll('[data-mf-shot]')];
    const DUR = 6000;
    let i = 0, timer = 0, visible = false, hover = false;
    const go = (n, auto) => {
      i = n;
      tabs.forEach((t, k) => { t.setAttribute('aria-pressed', String(k === n)); t.classList.remove('is-timing'); });
      shots.forEach((s, k) => s.classList.toggle('is-on', k === n));
      clearTimeout(timer);
      if (!auto || reduce || !visible || hover) return;
      const t = tabs[n];
      t.style.setProperty('--mf-dur', `${DUR / 1000}s`);
      void t.offsetWidth;
      t.classList.add('is-timing');
      timer = setTimeout(() => go((n + 1) % tabs.length, true), DUR);
    };
    tabs.forEach((t, k) => t.addEventListener('click', () => go(k, false)));
    root.addEventListener('mouseenter', () => { hover = true; go(i, false); });
    root.addEventListener('mouseleave', () => { hover = false; go(i, true); });
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; go(i, visible); }, { threshold: 0.35 }).observe(root);
  });
})();
