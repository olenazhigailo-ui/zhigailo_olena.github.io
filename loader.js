(() => {
  const page = document.documentElement;
  if (!page.classList.contains('is-loading')) return;

  const loader = document.querySelector('.site-loader');
  let watchdog;
  const finish = () => {
    clearTimeout(watchdog);
    page.classList.remove('is-loading', 'is-loading-reduced', 'is-revealing');
  };
  const reveal = () => {
    if (!page.classList.contains('is-loading') || page.classList.contains('is-revealing')) return;
    page.classList.add('is-revealing');
    document.dispatchEvent(new Event('landing-ready'));
  };

  const compact = matchMedia('(max-width: 767px), (max-width: 950px) and (max-height: 500px) and (pointer: coarse)').matches;
  const revealAt = compact ? 3.3 : 5.3;
  const hero = document.querySelector('.hero-image');
  const counter = loader.querySelector('.loader-count');
  clearTimeout(window.landingWatchdog);
  watchdog = setTimeout(() => { reveal(); finish(); }, compact ? 4500 : 8500);

  if (page.classList.contains('is-loading-reduced') || !window.gsap) {
    const duration = compact ? 4000 : 850;
    const start = performance.now();
    let ready = false;
    hero.decode().then(() => { ready = true; }, () => {});
    const progress = setInterval(() => {
      const percent = Math.floor((performance.now() - start) / duration * 100);
      counter.textContent = Math.min(ready ? 100 : 99, percent) + '%';
    }, 70);
    setTimeout(() => {
      clearInterval(progress);
      reveal();
      finish();
    }, duration);
    return;
  }

  const { gsap, CustomEase } = window;
  if (CustomEase) gsap.registerPlugin(CustomEase);
  const drift = CustomEase?.create('loaderDrift', '0.55,0.08,0.45,0.96') ?? 'sine.inOut';
  const gallery = loader.querySelector('.loader-photos');
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const images = [...gallery.querySelectorAll('.loader-tile')];
  const tiles = images.map((image, index) => {
    image.src = 'assets/loader/' + image.dataset.photo + '.webp';
    image.style.setProperty('--photo-aspect', Number(image.getAttribute('width')) / Number(image.getAttribute('height')));

    // Evenly spaced latitudes and golden-angle longitudes on the unit sphere.
    const y = 1 - 2 * (index + .5) / images.length;
    const ring = Math.sqrt(1 - y * y);
    const longitude = index * goldenAngle;
    return { image, x: ring * Math.cos(longitude), y, z: ring * Math.sin(longitude), depth: 0 };
  });
  const depthOrder = [...tiles];

  const fonts = document.fonts?.load('800 32px "JetBrains Mono"');
  let ready = false;
  Promise.all([hero.decode(), fonts, ...tiles.map(({ image }) => image.decode())])
    .then(() => { ready = true; }, () => {});
  const progress = { value: 0 };
  const clock = { angle: -.36, spread: .88 };
  const cameraDistance = 3.75;
  const tilt = 12 * Math.PI / 180;
  const tiltCos = Math.cos(tilt);
  const tiltSin = Math.sin(tilt);
  let radius = gallery.clientWidth * .435;

  function draw() {
    const cos = Math.cos(clock.angle);
    const sin = Math.sin(clock.angle);
    for (const tile of tiles) {
      // First rotate around Y, then tilt the entire axis toward the viewer.
      const x = tile.x * cos + tile.z * sin;
      const spunZ = tile.z * cos - tile.x * sin;
      const y = tile.y * tiltCos - spunZ * tiltSin;
      const z = tile.y * tiltSin + spunZ * tiltCos;
      const perspective = cameraDistance / (cameraDistance - z);
      const distance = radius * clock.spread * perspective;
      const proximity = (z + 1) / 2;

      tile.depth = z;
      tile.image.style.transform = `translate3d(${x * distance}px, ${-y * distance}px, 0) scale(${perspective})`;
      tile.image.style.opacity = .17 + .83 * proximity ** 1.15;
    }

    depthOrder.sort((a, b) => a.depth - b.depth);
    depthOrder.forEach(({ image }, index) => {
      image.style.zIndex = index;
    });
  }

  const observer = new ResizeObserver(() => {
    radius = gallery.clientWidth * .435;
    draw();
  });
  observer.observe(gallery);

  let handoff;
  const intro = gsap.timeline();
  const exit = () => {
    if (!page.classList.contains('is-loading')) return;
    reveal();
    handoff = gsap.fromTo(loader, { clipPath: 'inset(0% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 100% 0%)',
      duration: .7,
      ease: 'power3.inOut',
      onComplete: finish,
    });
  };

  draw();
  intro
    .to(gallery, { opacity: 1, duration: .9, ease: 'sine.out' }, .08)
    .to(clock, { spread: 1, duration: 1.25, ease: 'power2.out', onUpdate: draw }, 0)
    .to(clock, { angle: compact ? 3.15 : 5.05, duration: revealAt, ease: drift, onUpdate: draw }, 0)
    .to(gallery, { opacity: 0, scale: .93, duration: .62, ease: 'sine.inOut' }, revealAt - .37)
    .to(progress, {
      value: 100, duration: revealAt, ease: 'none',
      onUpdate: () => {
        const label = Math.min(ready ? 100 : 99, Math.floor(progress.value)) + '%';
        if (counter.textContent !== label) counter.textContent = label;
      },
    }, 0)
    .call(() => {
      observer.disconnect();
      if (ready || compact) {
        exit();
        return;
      }

      const wait = gsap.to({}, {
        duration: 1.1,
        onUpdate() {
          if (!ready) return;
          counter.textContent = '100%';
          this.kill();
          exit();
        },
        onComplete: exit,
      });
      handoff = wait;
    }, [], revealAt);

  const cleanup = new MutationObserver(() => {
    if (page.classList.contains('is-loading')) return;
    intro.kill();
    handoff?.kill();
    observer.disconnect();
    cleanup.disconnect();
  });
  cleanup.observe(page, { attributes: true, attributeFilter: ['class'] });
})();
