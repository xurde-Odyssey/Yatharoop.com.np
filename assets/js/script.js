(() => {
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const menuBtn = document.querySelector('.mobile-menu-btn');
  const menuLinks = document.querySelector('.nav-links');
  const mobile = window.matchMedia('(max-width: 860px)');
  let lenis = null;

  /* A reload starts at Home. Browsers still jump to the section they remember, so undo that
     once the page is in, unless the visitor has already started scrolling. */
  const goHome = () => {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  if ((performance.getEntriesByType('navigation')[0] || {}).type === 'reload') {
    let touched = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((type) => {
      window.addEventListener(type, () => { touched = true; }, { once: true, passive: true });
    });
    goHome();
    window.addEventListener('load', () => setTimeout(() => { if (!touched) goHome(); }, 0), { once: true });
  }

  /* Header: transparent over the opening image, solid once scrolled */
  const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 60);
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  /* Tabs: highlight the section currently on screen */
  const tabs = [...document.querySelectorAll('[data-tab]')].map((section) => ({
    section, link: menuLinks.querySelector(`a[href="#${section.id}"]`)
  }));
  let activeTab = null;
  const updateTabs = () => {
    const line = window.innerHeight * 0.4;
    const current = tabs.filter(({ section }) => section.getBoundingClientRect().top <= line).pop() || tabs[0];
    if (!current || current === activeTab) return;
    activeTab = current;
    tabs.forEach(({ link }) => link.removeAttribute('aria-current'));
    current.link.setAttribute('aria-current', 'location');
  };
  window.addEventListener('scroll', updateTabs, { passive: true });
  window.addEventListener('resize', updateTabs);
  updateTabs();

  /* Mobile menu */
  const setMenu = (open) => {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    document.querySelectorAll('main, .site-footer').forEach((el) => { el.inert = open; });
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  menuLinks.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
  });
  mobile.addEventListener('change', () => setMenu(false));

  /* Contact form: sent in the background through FormSubmit */
  const form = document.querySelector('.contact-form');
  if (form) {
    const subject = new URLSearchParams(window.location.search).get('subject');
    if (subject) form.elements.subject.value = subject.slice(0, 120);

    /* "Enquire" and "Get a Quote" links fill in the subject on their way to the form */
    document.querySelectorAll('[data-subject]').forEach((link) => {
      link.addEventListener('click', () => { form.elements.subject.value = link.dataset.subject; });
    });

    const status = form.querySelector('.form-status');
    const button = form.querySelector('button[type="submit"]');
    const report = (state, message) => { status.dataset.state = state; status.textContent = message; };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const label = button.textContent;
      button.textContent = 'Sending…';
      button.disabled = true;
      report('', '');
      try {
        const response = await fetch(form.getAttribute('action'), {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' }
        });
        if (response.ok) {
          report('success', 'Thank you! Your message has been sent successfully.');
          form.reset();
        } else {
          report('error', 'There was a problem sending your message. Please try again.');
        }
      } catch (error) {
        console.error('Error submitting form:', error);
        report('error', 'Your message could not be sent. Please check your connection and try again.');
      } finally {
        button.textContent = label;
        button.disabled = false;
      }
    });
  }

  /* Scroll motion. Without GSAP, or with reduced motion, the page is simply static. */
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const splitWords = (el) => {
    if (!el.dataset.split) {
      const words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      words.forEach((word, i) => {
        const mask = document.createElement('span');
        const inner = document.createElement('span');
        mask.className = 'word';
        inner.textContent = word;
        mask.append(inner);
        el.append(i ? ' ' : '', mask);
      });
      el.dataset.split = 'true';
    }
    return el.querySelectorAll('.word > span');
  };

  /* gsap.matchMedia reverts every tween and ScrollTrigger when a query stops matching;
     each returned function removes what GSAP does not own. */
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    let tick;
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.11, anchors: true });
      lenis.on('scroll', ScrollTrigger.update);
      tick = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    gsap.utils.toArray('[data-words]').forEach((el) => {
      gsap.from(splitWords(el), {
        yPercent: 112, duration: 1.1, ease: 'power3.out', stagger: 0.06,
        scrollTrigger: { trigger: el, start: 'top 86%', once: true }
      });
    });

    gsap.utils.toArray('[data-stagger]').forEach((el) => {
      gsap.from(el.children, {
        y: 34, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1,
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    gsap.utils.toArray('[data-clip]').forEach((el) => {
      gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power4.inOut', clearProps: 'clipPath',
        scrollTrigger: { trigger: el, start: 'top 80%', once: true }
      });
    });

    gsap.utils.toArray('[data-hero]').forEach((el) => {
      gsap.to(el, {
        yPercent: 12, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top top', end: 'bottom top', scrub: true }
      });
    });

    return () => {
      if (tick) gsap.ticker.remove(tick);
      if (lenis) lenis.destroy();
      lenis = null;
    };
  });

  /* Larger screens: parallax, perspective and the pinned featured project */
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 861px)', () => {
    gsap.utils.toArray('[data-parallax]').forEach((el) => {
      gsap.fromTo(el, { yPercent: -5, scale: 1.12 }, {
        yPercent: 5, ease: 'none',
        scrollTrigger: { trigger: el.closest('.frame'), start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    gsap.utils.toArray('[data-depth]').forEach((el) => {
      gsap.from(el, {
        rotationX: 9, y: 90, scale: 0.95, opacity: 0, transformPerspective: 1400, transformOrigin: '50% 100%',
        duration: 1.5, ease: 'power3.out', clearProps: 'transform,opacity',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      });
    });

    const feature = document.querySelector('.feature');
    if (!feature) return undefined;

    /* Held in place with CSS sticky, which avoids the layout shift of a scripted pin */
    feature.classList.add('is-pinned');
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: feature, start: 'top top', end: 'bottom bottom', scrub: 0.6 }
    })
      .fromTo('.feature-media', { clipPath: 'inset(16% 24% 16% 24%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6 }, 0)
      .fromTo('.feature-media img', { scale: 1.22 }, { scale: 1, duration: 1 }, 0)
      .from('.feature-text > *', { y: 70, opacity: 0, stagger: 0.07, duration: 0.25, ease: 'power2.out' }, 0.4);

    const unpin = () => feature.classList.remove('is-pinned');
    if (!window.matchMedia('(hover: hover)').matches) return unpin;
    const tilt = feature.querySelector('.tilt');
    gsap.set(tilt, { transformPerspective: 1400 });
    const rotateX = gsap.quickTo(tilt, 'rotationX', { duration: 1.1, ease: 'power3.out' });
    const rotateY = gsap.quickTo(tilt, 'rotationY', { duration: 1.1, ease: 'power3.out' });
    const move = (e) => {
      rotateY((e.clientX / window.innerWidth - 0.5) * 2.4);
      rotateX((0.5 - e.clientY / window.innerHeight) * 2);
    };
    const leave = () => { rotateX(0); rotateY(0); };
    feature.addEventListener('pointermove', move);
    feature.addEventListener('pointerleave', leave);
    return () => {
      unpin();
      feature.removeEventListener('pointermove', move);
      feature.removeEventListener('pointerleave', leave);
    };
  });

  /* Small screens: a light, unpinned version */
  mm.add('(prefers-reduced-motion: no-preference) and (max-width: 860px)', () => {
    gsap.utils.toArray('.feature-media').forEach((el) => {
      gsap.fromTo(el, { clipPath: 'inset(12% 8% 12% 8%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 15%', scrub: true }
      });
    });
  });

  /* Web fonts and the featured section change the page height, so measure again once
     everything is in, then line up with any section named in the URL */
  const align = () => {
    ScrollTrigger.refresh();
    const target = window.location.hash.length > 1 && document.getElementById(window.location.hash.slice(1));
    if (!target) return;
    requestAnimationFrame(() => {
      if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
      else target.scrollIntoView({ behavior: 'instant' });
    });
  };
  const loaded = new Promise((resolve) => {
    if (document.readyState === 'complete') resolve();
    else window.addEventListener('load', () => setTimeout(resolve, 0), { once: true });
  });
  Promise.all([loaded, document.fonts ? document.fonts.ready : null]).then(align);
})();
