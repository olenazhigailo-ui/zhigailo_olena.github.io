function startLandingMotion() {
  if (!window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const motion = gsap.matchMedia();
  const maskOpen = 'inset(-30% -4px -30% -4px)';
  const maskLow = 'inset(100% -4px -30% -4px)';
  const maskFlat = 'inset(0% 0% 0% 0%)';
  const maskTop = 'inset(0% 0% 100% 0%)';
  const maskLeft = 'inset(0% 100% 0% 0%)';
  const maskRight = 'inset(0% 0% 0% 100%)';

  for (const control of document.querySelectorAll('.action, .footer-grid a')) {
    const caption = control.textContent;
    const window = document.createElement('span');
    const label = document.createElement('span');
    const copy = document.createElement('span');
    window.className = 'roll-window';
    label.className = 'roll-label';
    copy.className = 'roll-copy';
    copy.setAttribute('aria-hidden', 'true');
    label.textContent = copy.textContent = caption;
    label.append(copy);
    window.append(label);
    control.replaceChildren(window);
    control.classList.add('can-roll');
  }

  const touchControls = matchMedia('(hover: none), (pointer: coarse)');
  const feedbackTimers = new WeakMap();
  document.addEventListener('click', event => {
    if (event.pointerType !== 'touch' && (!touchControls.matches || !event.detail)) return;
    const control = event.target.closest('.can-roll, .header button, .footer-grid summary');
    if (!control || control.matches(':disabled')) return;

    clearTimeout(feedbackTimers.get(control));
    control.classList.remove('is-tap-feedback');
    void control.offsetWidth;
    control.classList.add('is-tap-feedback');
    feedbackTimers.set(control, setTimeout(() => control.classList.remove('is-tap-feedback'), 480));
  }, { capture: true });

  motion.add({
    enabled: '(prefers-reduced-motion: no-preference)',
    compact: '(max-width: 767px), (max-width: 950px) and (max-height: 500px) and (pointer: coarse)',
  }, ({ conditions }) => {
    if (!conditions.enabled) return;
    const { compact } = conditions;
    const scrub = compact ? .65 : 1.05;
    const scene = (trigger, start = 'top 94%', end = 'center 55%', damping = scrub) =>
      gsap.timeline({ scrollTrigger: { trigger, start, end, scrub: damping } });

    function revealWordmark(timeline, wordmark, start) {
      for (const [index, line] of wordmark.querySelectorAll('.wordmark-line > span').entries()) {
        if (!line.querySelector('.wordmark-glyph')) {
          const glyphs = [...line.textContent].map(character => {
            if (character === ' ') return document.createTextNode(character);
            const glyph = document.createElement('span');
            glyph.className = 'wordmark-glyph';
            glyph.textContent = character;
            return glyph;
          });
          line.replaceChildren(...glyphs);
        }

        timeline.fromTo(line.querySelectorAll('.wordmark-glyph'),
          { '--glyph-rise': 44, opacity: .12 },
          { '--glyph-rise': 0, opacity: 1, duration: .82, stagger: .038, ease: 'sine.inOut' },
          start + index * .62);
      }
    }

    if (!document.documentElement.dataset.introPlayed && scrollY < 80 && !location.hash) {
      document.documentElement.dataset.introPlayed = 'true';
      const intro = gsap.timeline();
      intro.fromTo('.hero-image',
        { clipPath: 'inset(0% 0% 44% 0%)', scale: 1.045, yPercent: -1.2 },
        { clipPath: maskFlat, scale: 1, yPercent: 0, duration: 1.65, ease: 'power3.inOut', clearProps: 'transform,clipPath' }, 0);
      revealWordmark(intro, document.querySelector('.hero .wordmark'), .3);
      intro.fromTo('.hero-description > span',
        { opacity: 0, x: index => index ? 8 : -8 },
        { opacity: 1, x: 0, stagger: .14, duration: .9, ease: 'power2.out', clearProps: 'transform,opacity' }, .68);
    }

    for (const sectionNode of document.querySelectorAll('.editorial')) {
      const rows = [...sectionNode.querySelectorAll('.editorial-row')];
      const composition = compact ? null : gsap.timeline({
        scrollTrigger: {
          trigger: rows[0],
          endTrigger: rows.at(-1),
          start: 'top 96%',
          end: 'center 54%',
          scrub,
        },
      });
      for (const [index, row] of rows.entries()) {
        const direction = index % 2 ? -1 : 1;
        const word = row.querySelector('.editorial-word');
        const photo = row.querySelector('.brackets');
        const lineTimeline = compact
          ? scene(row, 'top 98%', 'top 62%', .6)
          : gsap.timeline();

        lineTimeline.fromTo(row.querySelectorAll('.rule'),
          { scaleX: .08, transformOrigin: direction > 0 ? 'left center' : 'right center' },
          { scaleX: 1, duration: .77, ease: 'power3.inOut' }, 0);
        lineTimeline.fromTo(word, { clipPath: compact ? maskFlat : maskLow, opacity: compact ? .28 : 1, yPercent: compact ? 8 : 12 },
          { clipPath: maskOpen, opacity: 1, yPercent: 0, duration: .86, ease: compact ? 'sine.inOut' : 'power4.out' }, .07);
        if (photo) {
          lineTimeline.fromTo(photo, { opacity: .3, x: direction * (compact ? 5 : 12) },
            { opacity: 1, x: 0, duration: .71, ease: 'power2.out' }, .24);
        }
        // Appending each complete row gives it an exclusive interval on the scroll timeline.
        composition?.add(lineTimeline, '>');
      }
    }

    for (const item of document.querySelectorAll('.ingredient')) {
      const shot = item.querySelector('img');
      scene(item, 'top 95%', 'top 55%')
        .fromTo(shot, { scale: 1.045 }, { scale: 1, ease: 'power2.out' });
    }

    for (const [index, frame] of [...document.querySelectorAll('.captioned-banner, .photo-banner')].entries()) {
      const image = frame.querySelector('img');
      const shift = compact ? .85 : 2.5;
      const reveal = scene(frame, 'top 99%', 'top 43%', compact ? .65 : 1.25);
      reveal.fromTo(image, { clipPath: index % 2 ? 'inset(9% 0% 0% 0%)' : 'inset(0% 0% 13% 0%)' }, { clipPath: maskFlat, ease: 'power2.out' });
      const camera = scene(frame, 'top bottom', 'center 48%', compact ? .65 : 1.25);
      camera.fromTo(image,
        { yPercent: -shift, scale: compact ? 1.021 : 1.058 },
        { yPercent: 0, scale: 1, ease: 'none' });
    }

    const tube = document.querySelector('.floating-tube');
    const tubeImage = tube.querySelector('img');
    scene(tube, 'top 97%', 'center 50%')
      .fromTo(tubeImage, { clipPath: maskLeft, xPercent: compact ? -3 : -7 },
        { clipPath: maskFlat, xPercent: 0, ease: 'power3.inOut' });
    for (const [index, row] of [...document.querySelectorAll('.formula > div')].entries()) {
      const startSide = index === 1 ? 'right' : 'left';
      row.style.setProperty('--formula-origin', startSide);
      const sequence = scene(row, 'top 95%', 'center 57%', compact ? .65 : 1.15);
      sequence.fromTo(row, { '--formula-line': .08 }, { '--formula-line': 1, duration: .77, ease: 'power3.inOut' }, 0);
      sequence.fromTo(row.querySelector('b'), { clipPath: maskLow, yPercent: 12 },
        { clipPath: maskOpen, yPercent: 0, duration: .86, ease: 'power4.out' }, .07);
      sequence.fromTo(row.querySelector('p'), { opacity: .3, x: (index === 1 ? -1 : 1) * (compact ? 5 : 12) },
        { opacity: 1, x: 0, duration: .71, ease: 'power2.out' }, .24);
    }

    const finale = scene('.footer-wordmark', 'top 94%', 'bottom bottom', compact ? .65 : 1.05);
    revealWordmark(finale, document.querySelector('.footer-wordmark .wordmark'), 0);

    // The browser retains wheel, touch, and keyboard scrolling. Lenis eases only explicit in-page navigation.
    if (!window.Lenis) return;
    const lenis = new Lenis({ smoothWheel: false, syncTouch: false });
    const tick = seconds => lenis.raf(seconds * 1000);
    const navigate = event => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('.footer-grid a[href^="#"]');
      const target = link && document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      history.pushState(null, '', link.hash);
      lenis.scrollTo(target, { duration: compact ? .83 : 1.16, easing: progress => 1 - (1 - progress) ** 4 });
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    const cancelAnchorScroll = () => {
      if (!lenis.isScrolling) return;
      lenis.scrollTo(window.scrollY, { immediate: true, force: true });
    };
    gsap.ticker.add(tick);
    document.body.addEventListener('click', navigate);
    window.addEventListener('wheel', cancelAnchorScroll, { passive: true });
    window.addEventListener('touchstart', cancelAnchorScroll, { passive: true });
    window.addEventListener('keydown', cancelAnchorScroll);
    return () => {
      gsap.ticker.remove(tick);
      document.body.removeEventListener('click', navigate);
      window.removeEventListener('wheel', cancelAnchorScroll);
      window.removeEventListener('touchstart', cancelAnchorScroll);
      window.removeEventListener('keydown', cancelAnchorScroll);
      lenis.destroy();
    };
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  let refreshTimer;
  new ResizeObserver(() => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 180);
  }).observe(document.body);
}

if (document.documentElement.classList.contains('is-loading')) {
  document.addEventListener('landing-ready', startLandingMotion, { once: true });
} else {
  startLandingMotion();
}

for (const banner of document.querySelectorAll('.focus-banner')) {
  let frame = 0;
  let pointer;

  function paintFocus() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!pointer) return;
      const bounds = banner.getBoundingClientRect();
      banner.style.setProperty('--focus-x', `${pointer.clientX - bounds.left}px`);
      banner.style.setProperty('--focus-y', `${pointer.clientY - bounds.top}px`);
      banner.classList.add('is-focused');
    });
  }

  function moveFocus(event) {
    if (event.pointerType !== 'mouse' && event.pointerId !== pointer?.id) return;
    if (!pointer) window.addEventListener('scroll', paintFocus, { passive: true });
    pointer = { id: event.pointerId, clientX: event.clientX, clientY: event.clientY };
    paintFocus();
  }

  function closeFocus() {
    window.removeEventListener('scroll', paintFocus);
    pointer = undefined;
    banner.classList.remove('is-focused');
  }

  banner.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    banner.classList.add('is-touch-lens');
    if (pointer) closeFocus();
    pointer = { id: event.pointerId, clientX: event.clientX, clientY: event.clientY };
    paintFocus();
  });
  banner.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch') closeFocus();
  });
  banner.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    banner.classList.remove('is-touch-lens');
    moveFocus(event);
  });
  banner.addEventListener('pointermove', moveFocus);
  banner.addEventListener('pointerleave', closeFocus);
  banner.addEventListener('pointercancel', closeFocus);
  banner.classList.add('is-focus-ready');
}
