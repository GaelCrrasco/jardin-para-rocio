(() => {
  'use strict';

  const experience = document.getElementById('experience');
  const garden = document.getElementById('garden');
  const canvas = document.getElementById('particles');
  const ctx = canvas.getContext('2d', { alpha: true });
  const intro = document.getElementById('intro');
  const ending = document.getElementById('ending');
  const enterButton = document.getElementById('enter');
  const replayButton = document.getElementById('replay');
  const soundButton = document.getElementById('sound');
  const note = document.getElementById('topNote');
  const nightVeil = document.getElementById('nightVeil');
  const progressBar = document.querySelector('#progress span');

  if (!ctx) {
    console.error('Este navegador no permite dibujar los efectos del jardín.');
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = window.matchMedia('(max-width: 650px)').matches;
  const duration = reducedMotion ? 10000 : 31000;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let started = false;
  let finished = false;
  let startTime = 0;
  let rafId = 0;
  let lastTime = 0;
  let audioContext = null;
  let musicGain = null;
  let musicTimer = null;
  let musicPlaying = false;
  let noteIndex = 0;

  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const easeInOut = (v) => v * v * (3 - 2 * v);

  const stars = [];
  const fireflies = [];
  const petals = [];
  const sparkles = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, isSmall ? 1.35 : 1.75);
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedParticles();
  }

  function seedParticles() {
    stars.length = fireflies.length = petals.length = sparkles.length = 0;
    const starCount = isSmall ? 110 : 210;
    const fireflyCount = isSmall ? 26 : 48;
    const petalCount = isSmall ? 13 : 25;
    const sparkleCount = isSmall ? 30 : 55;

    for (let i = 0; i < starCount; i++) {
      stars.push({ x: Math.random() * width, y: Math.random() * height * .78, r: rand(.35, 1.55), phase: rand(0, Math.PI * 2), speed: rand(.6, 2.2) });
    }
    for (let i = 0; i < fireflyCount; i++) {
      fireflies.push({ x: rand(0, width), y: rand(height * .2, height * .94), r: rand(1.2, 3.3), phase: rand(0, Math.PI * 2), speed: rand(.35, 1.2), drift: rand(5, 28), hue: Math.random() < .72 ? 42 : 320 });
    }
    for (let i = 0; i < petalCount; i++) {
      petals.push({ x: rand(-30, width + 30), y: rand(-height, height), size: rand(7, 17), speed: rand(13, 38), sway: rand(8, 34), phase: rand(0, 7), rotation: rand(0, Math.PI * 2), spin: rand(-.8, .8), opacity: rand(.52, .9) });
    }
    for (let i = 0; i < sparkleCount; i++) {
      sparkles.push({ x: rand(0, width), y: rand(height * .18, height * .82), phase: rand(0, Math.PI * 2), size: rand(.7, 2.0) });
    }
  }

  function drawGlow(x, y, radius, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color.replace('ALPHA', String(alpha)));
    g.addColorStop(1, color.replace('ALPHA', '0'));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPetal(p, time, dt) {
    p.y += p.speed * dt;
    p.x += Math.sin(time * .00045 + p.phase) * p.sway * dt;
    p.rotation += p.spin * dt;
    if (p.y > height + 40) {
      p.y = -30;
      p.x = rand(0, width);
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.globalAlpha = p.opacity;
    const grad = ctx.createLinearGradient(-p.size, 0, p.size, 0);
    grad.addColorStop(0, '#9d275c');
    grad.addColorStop(.48, '#ffd0df');
    grad.addColorStop(1, '#e95c91');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -p.size * .9);
    ctx.bezierCurveTo(p.size * 1.08, -p.size * .35, p.size * .78, p.size * .65, 0, p.size);
    ctx.bezierCurveTo(-p.size * .8, p.size * .55, -p.size, -p.size * .3, 0, -p.size * .9);
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(x, y, size, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(255,225,238,.9)';
    ctx.lineWidth = 1.4 / size;
    ctx.shadowColor = '#ffc7df';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, .35);
    ctx.bezierCurveTo(-.95, -.25, -.45, -.85, 0, -.38);
    ctx.bezierCurveTo(.45, -.85, .95, -.25, 0, .35);
    ctx.stroke();
    ctx.restore();
  }

  function renderParticles(time, dt, night) {
    ctx.clearRect(0, 0, width, height);
    const starAlpha = .05 + night * .92;
    for (const s of stars) {
      const twinkle = .35 + .65 * (Math.sin(time * .001 * s.speed + s.phase) * .5 + .5);
      ctx.globalAlpha = starAlpha * twinkle;
      ctx.fillStyle = '#fff6e8';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const f of fireflies) {
      const pulse = .38 + .62 * (Math.sin(time * .001 * f.speed + f.phase) * .5 + .5);
      const driftX = Math.sin(time * .00028 + f.phase) * f.drift;
      const driftY = Math.cos(time * .00034 + f.phase) * f.drift * .55;
      const color = f.hue === 42 ? 'rgba(255,218,143,ALPHA)' : 'rgba(255,159,220,ALPHA)';
      drawGlow(f.x + driftX, f.y + driftY, f.r * 5.2, color, pulse * (.12 + night * .36));
      ctx.globalAlpha = pulse * (.4 + night * .55);
      ctx.fillStyle = f.hue === 42 ? '#ffe4ad' : '#ffc4e5';
      ctx.beginPath();
      ctx.arc(f.x + driftX, f.y + driftY, f.r * .56, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const petalVisibility = started ? .25 + night * .65 : .16;
    for (const p of petals) {
      ctx.globalAlpha = petalVisibility;
      drawPetal(p, time, dt);
    }
    ctx.globalAlpha = 1;

    if (night > .55) {
      const heartAlpha = clamp((night - .55) / .4) * .72;
      drawHeart(width * .18, height * .26, Math.min(width, height) * .033, heartAlpha);
      drawHeart(width * .83, height * .3, Math.min(width, height) * .027, heartAlpha * .9);
    }

    for (const s of sparkles) {
      const pulse = Math.max(0, Math.sin(time * .0017 + s.phase));
      ctx.globalAlpha = pulse * night * .8;
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * (0.65 + pulse), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function startScene() {
    started = true;
    finished = false;
    experience.classList.remove('completed');
    startTime = performance.now();
    experience.classList.add('playing');
    intro.classList.add('hidden');
    ending.classList.add('hidden');
    note.style.opacity = '1';
    startMusic();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(animate);
  }

  function animate(now) {
    if (!started || finished) return;
    const elapsed = now - startTime;
    const progress = clamp(elapsed / duration);
    const eased = easeInOut(progress);
    const night = clamp((progress - .38) / .62);
    const dt = lastTime ? Math.min((now - lastTime) / 1000, .04) : .016;
    lastTime = now;

    // Camera-like move: starts close to the blossoms, then pulls back to reveal the whole meadow and sky.
    const zoom = 2.2 - eased * 1.18;
    garden.style.transform = `scale(${zoom.toFixed(3)}) translate3d(${(Math.sin(progress * Math.PI) * -0.5).toFixed(2)}%,0,0)`;
    garden.style.filter = `saturate(${(1.05 + night * .25).toFixed(2)}) contrast(${(1.03 + night * .08).toFixed(2)}) brightness(${(1 - night * .14).toFixed(2)})`;
    nightVeil.style.opacity = String((night * .42).toFixed(3));
    progressBar.style.width = `${(progress * 100).toFixed(2)}%`;
    renderParticles(now, dt, night);

    if (progress >= 1) {
      finished = true;
      note.style.opacity = '0';
      ending.classList.remove('hidden');
      experience.classList.add('completed');
      experience.classList.remove('playing');
      progressBar.style.width = '100%';
      return;
    }
    rafId = requestAnimationFrame(animate);
  }

  // Original gentle ambient melody built with Web Audio; no commercial recording is embedded.
  const melody = [261.63, 329.63, 392.00, 329.63, 293.66, 349.23, 440.00, 392.00, 261.63, 329.63, 392.00, 523.25];
  function playNote() {
    if (!musicPlaying || !audioContext || !musicGain) return;
    const now = audioContext.currentTime;
    const frequency = melody[noteIndex % melody.length];
    noteIndex++;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, now);
    filter.type = 'lowpass';
    filter.frequency.value = 1250;
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.11, now + .18);
    gain.gain.exponentialRampToValueAtTime(.0001, now + 2.1);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(musicGain);
    osc.start(now);
    osc.stop(now + 2.15);
    musicTimer = window.setTimeout(playNote, 850);
  }

  async function startMusic() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      audioContext = audioContext || new AudioContext();
      await audioContext.resume();
      musicGain = audioContext.createGain();
      musicGain.gain.value = .2;
      musicGain.connect(audioContext.destination);
      musicPlaying = true;
      soundButton.setAttribute('aria-pressed', 'true');
      soundButton.innerHTML = '♫ <span>Sonido: sí</span>';
      playNote();
    } catch (error) {
      console.warn('El sonido no está disponible en este navegador.', error);
    }
  }

  function stopMusic() {
    musicPlaying = false;
    if (musicTimer) window.clearTimeout(musicTimer);
    if (musicGain && audioContext) musicGain.gain.setTargetAtTime(.0001, audioContext.currentTime, .08);
    soundButton.setAttribute('aria-pressed', 'false');
    soundButton.innerHTML = '♫ <span>Sonido: no</span>';
  }

  enterButton.addEventListener('click', startScene);
  replayButton.addEventListener('click', startScene);
  soundButton.addEventListener('click', () => musicPlaying ? stopMusic() : startMusic());
  window.addEventListener('resize', resize, { passive: true });

  garden.addEventListener('error', () => {
    document.body.classList.add('image-error');
    intro.querySelector('.hint').textContent = 'No se ha podido cargar la escena. Comprueba que garden-scene.webp está en el repositorio.';
  });

  resize();
  renderParticles(0, 0, 0);
})();
