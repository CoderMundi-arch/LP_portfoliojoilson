/* Joilson Junior — Portfólio: interações e movimento */
(() => {
  const cfg = window.PORTFOLIO_CONFIG || {};
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ---------- links do config (itens vazios somem) ---------- */
  document.querySelectorAll('[data-link]').forEach((el) => {
    const url = cfg[el.dataset.link];
    if (url) { el.href = el.dataset.link === 'email' ? `mailto:${url}` : url; }
    else el.remove();
  });
  document.querySelectorAll('[data-link-fallback]').forEach((el) => {
    if (cfg[el.dataset.linkFallback]) el.remove();
  });

  /* ---------- menu mobile ---------- */
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  if (toggle && menu) {
    const setMenu = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('.sr-only').textContent = open ? 'Fechar menu' : 'Abrir menu';
      menu.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- nav: estado ao rolar ---------- */
  const nav = document.querySelector('[data-nav]');
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    nav?.classList.toggle('is-scrolled', y > 20);
    nav?.classList.toggle('is-hidden', y > 400 && y > lastY && !menu?.classList.contains('is-open'));
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- réplica do MundiOps (usada no hero e na seção do projeto) ---------- */
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const money = (v) => brl.format(v).replace(/ /g, ' ');
  const fmt = (v, f) => f === 'brl' ? money(v)
    : f === 'pct' ? `${v.toFixed(1).replace('.', ',')}%` : Math.round(v).toLocaleString('pt-BR');
  const moTitles = { dashboard: 'Dashboard', produtos: 'Produtos', pdv: 'PDV', receber: 'Contas a Receber', fiscal: 'Notas Fiscais', integracoes: 'Integrações' };

  // escala a tela de 1440 × 654 para a largura do quadro
  const fitMo = (frame, mo) => {
    const f = () => mo.style.setProperty('--s', frame.clientWidth / 1440);
    f();
    if ('ResizeObserver' in window) new ResizeObserver(f).observe(frame);
  };

  const createMo = (mo) => {
    const $ = (s) => mo.querySelector(s);
    const countUp = (scope) => scope.querySelectorAll('[data-count]').forEach((el) => {
      const to = parseFloat(el.dataset.count), f = el.dataset.fmt;
      if (reduce) { el.textContent = fmt(to, f); return; }
      const t0 = performance.now(), dur = 1300;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)), f);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const openGroup = (name) => mo.querySelectorAll('[data-group]').forEach((g) => g.classList.toggle('is-open', g.dataset.group === name));
    const setActive = (screen) => {
      mo.querySelectorAll('.mo-link').forEach((a) => a.classList.toggle('is-active', a.dataset.go === screen));
      $('[data-mo-title]').textContent = moTitles[screen];
    };
    const setItems = (n, total) => {
      mo.querySelectorAll('[data-item]').forEach((i) => i.classList.toggle('is-on', +i.dataset.item <= n));
      $('[data-items-empty]').hidden = n > 0;
      $('[data-items-count]').textContent = String(n);
      $('[data-pdv-total]').textContent = money(total);
    };
    const resetPdv = () => {
      setItems(0, 0);
      const tt = $('[data-type-target]'); tt.textContent = tt.dataset.placeholder;
      $('[data-t="pdv-search"]').classList.remove('is-focus');
      $('[data-toast]').classList.remove('is-on');
    };
    const show = (screen) => {
      mo.querySelectorAll('[data-screen]').forEach((s) => {
        const on = s.dataset.screen === screen;
        if (on && !s.classList.contains('is-on')) {
          s.classList.add('is-entering', 'is-on');
          void s.offsetWidth;
          requestAnimationFrame(() => s.classList.remove('is-entering'));
          countUp(s);
        } else if (!on) s.classList.remove('is-on');
      });
      setActive(screen);
      if (screen === 'pdv') resetPdv();
    };
    return { mo, $, countUp, openGroup, show, setItems };
  };

  /* hero: a réplica é navegada por um cursor */
  const tour = document.querySelector('[data-tour]');
  const heroMo = tour && tour.querySelector('[data-mo]');
  if (tour && heroMo) {
    const app = createMo(heroMo);
    const { $, countUp, openGroup, show, setItems } = app;
    const T = (name) => heroMo.querySelector(`[data-t="${name}"]`);
    const cursor = tour.querySelector('[data-tour-cursor]');
    const ripple = tour.querySelector('[data-tour-ripple]');
    let alive = 0; // muda a cada (re)início para encerrar roteiros antigos
    // espera que aborta o roteiro quando ele é reiniciado ou pausado
    const wait = (ms) => { const a = alive; return new Promise((r, j) => setTimeout(() => (a === alive ? r() : j(new Error('stop'))), ms)); };

    // posição de um elemento da réplica em px do quadro (desconta a escala do hero)
    const point = (el, ax = 0.5, ay = 0.5) => {
      const tr = tour.getBoundingClientRect(), r = el.getBoundingClientRect();
      const k = tour.offsetWidth / tr.width;
      return [(r.left - tr.left + r.width * ax) * k, (r.top - tr.top + r.height * ay) * k];
    };
    const moveTo = async (el, ms = 1150, ax, ay) => {
      const [x, y] = point(el, ax, ay);
      const w = cursor.clientWidth;
      cursor.style.setProperty('--cx', `${x - w * 5 / 24}px`);
      cursor.style.setProperty('--cy', `${y - w * 3 / 24}px`);
      await wait(ms);
    };
    const hover = (el, on) => el && el.classList.toggle('is-hover', on);
    const click = async (el) => {
      const [x, y] = point(el);
      ripple.style.setProperty('--rx', `${x}px`);
      ripple.style.setProperty('--ry', `${y}px`);
      cursor.classList.add('is-down');
      el.classList.add('is-press');
      ripple.classList.remove('is-on'); void ripple.offsetWidth; ripple.classList.add('is-on');
      await wait(170);
      cursor.classList.remove('is-down');
      el.classList.remove('is-press');
    };
    const go = async (el, ax, ay) => { hover(el, true); await moveTo(el, 1100, ax, ay); await wait(160); await click(el); hover(el, false); };
    const typeIn = async (text) => {
      const tt = $('[data-type-target]');
      tt.innerHTML = '<span class="mo-caret"></span>';
      for (const ch of text) { tt.insertBefore(document.createTextNode(ch), tt.lastChild); await wait(70); }
      await wait(260);
    };
    const addItem = (n, total) => { setItems(n, total); $('[data-type-target]').innerHTML = '<span class="mo-caret"></span>'; };

    const run = async (id) => {
      const ok = () => id === alive;
      openGroup(null); show('dashboard'); countUp($('[data-screen="dashboard"]'));
      cursor.classList.add('is-on');
      try {
        await moveTo($('.mo-main'), 0, 0.62, 0.55);
        while (ok()) {
          // 1. Dashboard → passa pelo gráfico → Catálogo › Produtos
          await moveTo(T('chart'), 1300, 0.62, 0.52);
          $('[data-tip]').classList.add('is-on'); await wait(1500);
          $('[data-tip]').classList.remove('is-on');
          await go(T('grp-catalogo')); openGroup('catalogo'); await wait(520);
          await go(T('nav-produtos')); show('produtos'); await wait(700);

          // 2. Produtos → linha da tabela → Operações › PDV
          const row = T('prod-row');
          hover(row, true); await moveTo(row, 1200, 0.3, 0.5); await wait(1100); hover(row, false);
          await go(T('grp-operacoes')); openGroup('operacoes'); await wait(520);
          await go(T('nav-pdv')); show('pdv'); await wait(700);

          // 3. PDV → busca dois produtos → finaliza a venda
          await go(T('pdv-search'), 0.3, 0.5); T('pdv-search').classList.add('is-focus');
          await typeIn('Camiseta'); addItem(1, 79.9); await wait(500);
          await typeIn('Tênis'); addItem(2, 329.8); await wait(600);
          T('pdv-search').classList.remove('is-focus');
          await go(T('pdv-finish')); $('[data-toast]').classList.add('is-on'); await wait(1400);

          // 4. Financeiro › Contas a Receber
          await go(T('grp-financeiro')); openGroup('financeiro'); await wait(520);
          await go(T('nav-receber')); show('receber'); await wait(900);
          const rec = T('rec-row');
          hover(rec, true); await moveTo(rec, 1200, 0.45, 0.5); await wait(1100); hover(rec, false);

          // 5. NF Saída → gráfico → volta ao Dashboard
          await go(T('nav-nf')); show('fiscal'); await wait(1300);
          const bar = T('nf-chart').querySelector('.mo-bars > div:last-child');
          await moveTo(bar, 1200, 0.4, 0.35); hover(bar, true); await wait(1200); hover(bar, false);
          openGroup(null); await wait(200);
          await go(T('nav-dashboard')); show('dashboard'); await wait(1600);
        }
      } catch (e) { /* roteiro interrompido */ }
    };

    if (!reduce) {
      let visible = false;
      const startTour = () => { if (visible && !document.hidden) run(++alive); };
      const stopTour = () => { alive++; };
      new IntersectionObserver(([en]) => {
        const was = visible; visible = en.isIntersecting;
        if (visible && !was) setTimeout(startTour, 1400);
        if (!visible && was) stopTour();
      }, { threshold: 0.2 }).observe(tour);
      document.addEventListener('visibilitychange', () => { if (document.hidden) stopTour(); else startTour(); });
    }
  }

  /* seção MundiOps: cópia clara da réplica, trocada pelos módulos */
  const modules = document.querySelectorAll('.module');
  const scFrame = document.querySelector('[data-showcase-screen]');
  let scApp = null;
  if (scFrame && heroMo) {
    const clone = heroMo.cloneNode(true);
    clone.querySelector('svg defs')?.parentElement.remove(); // os ícones vêm do sprite do hero
    clone.classList.add('mo--light');
    const logo = clone.querySelector('.mo-brand img');
    if (logo) { logo.loading = 'lazy'; logo.src = 'assets/images/mundiops-logo-claro.webp'; }
    clone.removeAttribute('style');
    scFrame.querySelector('img')?.remove();
    scFrame.prepend(clone);
    fitMo(scFrame, clone);
    scApp = createMo(clone);
  }
  const focusModule = (btn) => {
    modules.forEach((m) => m.setAttribute('aria-pressed', String(m === btn)));
    if (!scApp) return;
    const screen = btn.dataset.moScreen;
    scApp.openGroup(btn.dataset.moGroup || null);
    scApp.show(screen);
    if (screen === 'pdv') scApp.setItems(2, 329.8); // carrinho de exemplo já montado
  };
  modules.forEach((m) => m.addEventListener('click', () => focusModule(m)));
  if (modules[0]) focusModule(modules[0]);

  /* ---------- agentes de IA: central com os agentes trabalhando ---------- */
  document.querySelectorAll('[data-agents]').forEach((wrap) => {
    const tabs = [...wrap.querySelectorAll('[data-agent-tab]')];
    const runs = [...wrap.querySelectorAll('[data-agent-run]')];
    const STEP = 750, HOLD = 3200;
    let current = 0, timers = [], visible = false, started = false;
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    const play = (i, auto = true) => {
      clear();
      current = i;
      tabs.forEach((t, k) => {
        t.setAttribute('aria-pressed', String(k === i));
        t.classList.remove('is-timing');
      });
      runs.forEach((r, k) => r.classList.toggle('is-on', k === i));
      const run = runs[i];
      const steps = [...run.querySelectorAll('.console__log li')];
      const out = run.querySelector('.console__out');
      if (reduce) { steps.forEach((s) => s.classList.add('is-done')); out.classList.add('is-ready'); return; }
      steps.forEach((s) => s.classList.remove('is-done', 'is-doing'));
      out.classList.remove('is-ready');
      // cada passo "roda" e depois fica concluído
      steps.forEach((s, k) => {
        later(() => s.classList.add('is-doing'), k * STEP);
        later(() => { s.classList.remove('is-doing'); s.classList.add('is-done'); }, k * STEP + STEP * 0.8);
      });
      const total = steps.length * STEP;
      later(() => out.classList.add('is-ready'), total - STEP * 0.4);
      if (auto && visible) {
        const tab = tabs[i];
        tab.style.setProperty('--agent-dur', `${(total + HOLD) / 1000}s`);
        void tab.offsetWidth;
        tab.classList.add('is-timing');
        later(() => play((i + 1) % runs.length), total + HOLD);
      }
    };

    tabs.forEach((t, k) => t.addEventListener('click', () => play(k)));
    if (reduce || !('IntersectionObserver' in window)) { play(0, false); return; }
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) play(started ? current : 0); else clear();
      started = true;
    }, { threshold: 0.35 }).observe(wrap);
  });

  /* ---------- índice: prévia seguindo o cursor ---------- */
  const box = document.querySelector('[data-preview-box]');
  if (box && window.matchMedia('(hover: hover) and (min-width: 861px)').matches) {
    const img = box.querySelector('img');
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const loop = () => {
      cx += (x - cx) * 0.18; cy += (y - cy) * 0.18;
      box.style.translate = `${cx + 24}px ${cy - 100}px`;
      raf = requestAnimationFrame(loop);
    };
    document.querySelectorAll('[data-preview]').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        img.src = row.dataset.preview; box.classList.add('is-on');
        if (!raf) loop();
      });
      row.addEventListener('mouseleave', () => box.classList.remove('is-on'));
    });
    window.addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
  }

  /* ---------- transição entre páginas (fallback sem View Transitions) ---------- */
  const curtain = document.querySelector('[data-curtain]');
  if (curtain && !reduce && !('startViewTransition' in document)) {
    document.querySelectorAll('[data-transition]').forEach((a) => {
      a.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        curtain.classList.add('is-on');
        setTimeout(() => { window.location.href = a.href; }, 380);
      });
    });
    window.addEventListener('pageshow', () => curtain.classList.remove('is-on'));
  }

  /* ---------- tema escuro da seção MundiOps (sem GSAP também) ---------- */
  const dark = document.querySelector('[data-dark]');
  if (dark && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => root.classList.toggle('is-dark', en.isIntersecting),
      { rootMargin: '-45% 0px -45% 0px' }).observe(dark);
  }

  /* ---------- movimento (GSAP) ---------- */
  const start = () => {
    if (reduce || !window.gsap || !window.ScrollTrigger) return;
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add('js-motion');

    if (window.Lenis) {
      const lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (id.length < 2) return;
        const t = document.querySelector(id);
        if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: id === '#topo' ? 0 : -20 }); }
      }));
    }

    // Hero: entrada única
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.hero__title .w > span', { yPercent: 110, duration: 1.3, stagger: 0.09 })
      .from('[data-hero-fade]', { y: 16, opacity: 0, duration: 1, stagger: 0.08 }, 0.35);

    // Hero: fica fixo e encolhe como um cartão sobre o fundo preto (referência: menzzo.com.br)
    const heroPin = document.querySelector('[data-hero-pin]');
    const heroCard = document.querySelector('[data-hero-card]');
    if (heroPin && heroCard) {
      const hmm = gsap.matchMedia();
      hmm.add({ big: '(min-width: 861px)', small: '(max-width: 860px)' }, (ctx) => {
        gsap.timeline({ scrollTrigger: { trigger: heroPin, start: 'top top', end: '+=100%', pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true } })
          .to(heroCard, { scale: ctx.conditions.big ? 0.7 : 0.84, borderRadius: ctx.conditions.big ? 32 : 22, ease: 'power1.inOut' });
      });
    }

    // Hero: o notebook abre com o scroll (a tampa sobe e a tela "acorda")
    const laptop = document.querySelector('[data-laptop]');
    if (laptop) {
      const lid = laptop.querySelector('.laptop__lid');
      const shade = laptop.querySelector('.laptop__shade');
      const lmm = gsap.matchMedia();
      // como na página do MacBook: a base fica parada e a tampa sobe de deitada para trás até ficar em pé
      const build = (st) => gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: st })
        .fromTo(lid, { rotateX: 80 }, { rotateX: 0, ease: 'power2.out', duration: 1 }, 0)
        .fromTo(laptop, { scale: 0.92 }, { scale: 1, ease: 'power1.inOut', duration: 1 }, 0)
        .fromTo(shade, { opacity: 0.6 }, { opacity: 0, duration: 0.5 }, 0.35);
      // desktop: a página segura enquanto a tampa abre
      lmm.add('(min-width: 861px)', () => {
        build({ trigger: '.hero__stage', start: 'top 18px', end: '+=110%', scrub: 0.9, pin: true, anticipatePin: 1 });
      });
      lmm.add('(max-width: 860px)', () => {
        build({ trigger: '.hero__stage', start: 'top 92%', end: 'bottom 62%', scrub: 0.6 });
      });
    }

    // Títulos: revelação por linha (só títulos, uma vez)
    document.querySelectorAll('[data-split]').forEach((h) => {
      const lines = h.innerHTML.split(/<br\s*\/?>/i);
      h.innerHTML = lines.map((l) => `<span class="line-mask"><span>${l.trim()}</span></span>`).join('');
      gsap.from(h.querySelectorAll('.line-mask > span'), {
        yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: h, start: 'top 85%', once: true }
      });
    });

    // Imagens: máscara de revelação
    document.querySelectorAll('[data-clip]').forEach((el) => {
      const fromRight = el.dataset.clip === 'right';
      gsap.fromTo(el, { clipPath: fromRight ? 'inset(0 0 0 100% round 16px)' : 'inset(12% 8% 12% 8% round 24px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 80%', once: true }
      });
    });
    document.querySelectorAll('[data-parallax] img').forEach((img) => {
      gsap.fromTo(img, { scale: 1.03, yPercent: -1.2 }, {
        scale: 1.03, yPercent: 1.2, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, scrub: true }
      });
    });

    const mm = gsap.matchMedia();

    // Agente IA: pan horizontal do fluxo n8n
    mm.add('(min-width: 861px)', () => {
      const pan = document.querySelector('[data-pan]');
      const track = document.querySelector('[data-pan-track]');
      if (!pan || !track) return;
      gsap.to(track, {
        x: () => -(track.scrollWidth - pan.clientWidth), ease: 'none',
        scrollTrigger: { trigger: pan, start: 'top 75%', end: 'bottom 15%', scrub: 0.6, invalidateOnRefresh: true }
      });
    });

    // Sites: galeria horizontal fixada
    mm.add('(min-width: 1024px)', () => {
      const g = document.querySelector('[data-gallery]');
      const t = document.querySelector('[data-gallery-track]');
      if (!g || !t) return;
      gsap.to(t, {
        x: () => -(t.scrollWidth - window.innerWidth), ease: 'none',
        scrollTrigger: {
          trigger: g, start: 'center center', end: () => `+=${t.scrollWidth - window.innerWidth}`,
          pin: true, pinType: 'transform', scrub: 0.7, invalidateOnRefresh: true
        }
      });
    });

    // Especialidades: linha ativa ao passar pelo centro
    document.querySelectorAll('.skill').forEach((s) => {
      ScrollTrigger.create({
        trigger: s, start: 'top 62%', end: 'bottom 38%',
        toggleClass: { targets: s, className: 'is-active' }
      });
    });

    // Sobre: palavras acendem com o scroll
    const st = document.querySelector('[data-words]');
    if (st) {
      st.innerHTML = st.textContent.trim().split(/\s+/).map((w) => `<span class="word">${w}</span>`).join(' ');
      const words = st.querySelectorAll('.word');
      ScrollTrigger.create({
        trigger: st, start: 'top 80%', end: 'bottom 45%', scrub: true,
        onUpdate: (self) => {
          const n = Math.round(self.progress * words.length);
          words.forEach((w, i) => w.classList.toggle('is-lit', i < n));
        }
      });
    }

    /* ---------- camada premium de scroll ---------- */
    // barra de progresso de leitura na navegação
    if (nav) {
      const bar = document.createElement('span');
      bar.className = 'nav__progress';
      bar.setAttribute('aria-hidden', 'true');
      nav.appendChild(bar);
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => bar.style.setProperty('--p', self.progress.toFixed(4)) });
    }

    // faixa de texto: as duas linhas andam em sentidos opostos com o scroll
    document.querySelectorAll('[data-kinetic]').forEach((band) => {
      band.querySelectorAll('[data-kinetic-row]').forEach((row) => {
        const dir = +row.dataset.kineticRow;
        gsap.fromTo(row, { xPercent: dir > 0 ? -28 : -2 }, {
          xPercent: dir > 0 ? -2 : -28, ease: 'none',
          scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: 0.8 }
        });
      });
    });

    // retrato: leve zoom de saída enquanto fica fixo ao lado do texto
    const portraitImg = document.querySelector('.about .portrait img');
    if (portraitImg) {
      gsap.fromTo(portraitImg, { scale: 1.18 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: '.about', start: 'top 90%', end: 'bottom 40%', scrub: true }
      });
    }

    // números: linha se desenha e os valores contam até o final
    const numbers = document.querySelector('.numbers');
    if (numbers) {
      const cells = numbers.querySelectorAll(':scope > div');
      gsap.set(cells, { y: 30, opacity: 0 });
      ScrollTrigger.create({
        trigger: numbers, start: 'top 85%', once: true,
        onEnter: () => {
          gsap.to(numbers, { '--line': 1, duration: 1.2, ease: 'expo.out' });
          gsap.to(cells, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.1 });
          numbers.querySelectorAll('b').forEach((b) => {
            const end = parseInt(b.textContent, 10);
            if (!end) return;
            const o = { v: 0 };
            gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', delay: 0.15, onUpdate: () => { b.textContent = Math.round(o.v); } });
          });
        }
      });
    }

    // habilidades: linhas entram em sequência e as etiquetas em cascata
    document.querySelectorAll('.skills-cv > div').forEach((row) => {
      const chips = row.querySelectorAll('dd span');
      const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%', once: true } });
      tl.from(row.querySelector('dt'), { x: -18, opacity: 0, duration: 0.7, ease: 'expo.out' })
        .from(chips, { y: 14, opacity: 0, scale: 0.94, duration: 0.6, ease: 'back.out(1.6)', stagger: 0.04 }, 0.08);
    });

    // textos de apoio sobem de leve ao entrar na tela
    const soft = gsap.utils.toArray('.sec-head .lead, .project__head .lead, .about__body p, .career__h, .cv-list li, .stack__col, .upcoming li');
    gsap.set(soft, { y: 28, opacity: 0 });
    ScrollTrigger.batch(soft, {
      start: 'top 90%', once: true,
      onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.08 })
    });

    window.addEventListener('load', () => ScrollTrigger.refresh());
  };

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
