const audio = document.querySelector('#audio');
const player = document.querySelector('.player');
const playButton = document.querySelector('.play-button');
const seek = document.querySelector('#seek');
const currentTime = document.querySelector('#current-time');
const duration = document.querySelector('#duration');
const errorMessage = document.querySelector('.audio-error');
const volume = document.querySelector('#volume');
const volumeValue = document.querySelector('#volume-value');

function updateVolume() {
  audio.volume = Number(volume.value) / 100;
  volume.style.setProperty('--volume', `${volume.value}%`);
  volumeValue.textContent = `${volume.value}%`;
}
volume.addEventListener('input', updateVolume);
updateVolume();

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}
function updateProgress() {
  const progress = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.currentTime / audio.duration * 100 : 0;
  seek.value = progress;
  seek.style.setProperty('--progress', `${progress}%`);
  currentTime.textContent = formatTime(audio.currentTime);
  if (Number.isFinite(audio.duration)) duration.textContent = formatTime(audio.duration);
}
function updatePlaybackState() {
  const playing = !audio.paused;
  player.classList.toggle('playing', playing);
  playButton.setAttribute('aria-label', playing ? 'Поставить трек на паузу' : 'Воспроизвести трек');
}
playButton.addEventListener('click', async () => {
  if (audio.paused) {
    try {
      errorMessage.hidden = true;
      await audio.play();
    } catch {
      errorMessage.hidden = false;
    }
  } else audio.pause();
});
seek.addEventListener('input', () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) audio.currentTime = Number(seek.value) / 100 * audio.duration;
  updateProgress();
});
audio.addEventListener('timeupdate', updateProgress);
audio.addEventListener('loadedmetadata', updateProgress);
audio.addEventListener('durationchange', updateProgress);
audio.addEventListener('play', updatePlaybackState);
audio.addEventListener('pause', updatePlaybackState);
audio.addEventListener('error', () => { errorMessage.hidden = false; });

// Осень — капли на стекле, зима — снег с редкими золотыми искрами.
// Зимняя тема (data-season="winter") включается с 1 декабря по 10 января включительно.
(() => {
  const canvas = document.querySelector('.rain');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, particles = [], frame = 0, last = 0;
  let season = readSeason();
  const random = (min, max) => min + Math.random() * (max - min);

  function readSeason() {
    const now = new Date();
    const month = now.getMonth();
    return month === 11 || (month === 0 && now.getDate() <= 10) ? 'winter' : 'autumn';
  }

  function makeDrop(initial = false) {
    const moving = Math.random() < 0.22;
    return {
      x: random(0, width), y: initial ? random(0, height) : random(-height * .15, -10),
      radius: moving ? random(2.1, 4.5) : random(.8, 2.5),
      speed: moving ? random(9, 34) : random(.05, .5),
      moving, trail: moving ? random(16, 65) : 0, opacity: random(.3, .7),
      wobble: random(0, Math.PI * 2)
    };
  }
  // Зима: мягкие снежинки, изредка — золотая искра.
  function makeFlake(initial = false) {
    const gold = Math.random() < .05;
    const radius = gold ? random(.9, 1.6) : random(1.1, 3.4);
    return {
      gold, radius,
      x: random(-10, width + 10),
      y: initial ? random(0, height) : random(-height * .12, -8),
      speed: random(16, 42) * (.65 + radius / 5),
      drift: random(4, 16),
      sway: random(.35, 1.1),
      phase: random(0, Math.PI * 2),
      opacity: gold ? random(.7, 1) : random(.3, .8)
    };
  }
  function drawFlake(f, time) {
    const twinkle = f.gold ? .55 + .45 * Math.sin(time / 260 + f.phase) : 1;
    const opacity = Math.max(0, f.opacity * twinkle);
    const halo = f.radius * 2.6;
    const gradient = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, halo);
    if (f.gold) {
      gradient.addColorStop(0, `rgba(255,242,185,${opacity})`);
      gradient.addColorStop(.35, `rgba(255,214,110,${opacity * .55})`);
      gradient.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath(); ctx.arc(f.x, f.y, halo, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(255,238,175,${opacity * .85})`;
      ctx.lineWidth = .7;
      ctx.beginPath();
      ctx.moveTo(f.x - f.radius * 3.2, f.y); ctx.lineTo(f.x + f.radius * 3.2, f.y);
      ctx.moveTo(f.x, f.y - f.radius * 3.2); ctx.lineTo(f.x, f.y + f.radius * 3.2);
      ctx.stroke();
      return;
    }
    gradient.addColorStop(0, `rgba(255,255,255,${opacity})`);
    gradient.addColorStop(.4, `rgba(244,248,255,${opacity * .6})`);
    gradient.addColorStop(1, 'rgba(235,242,255,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.arc(f.x, f.y, halo, 0, Math.PI * 2); ctx.fill();
  }
  function makeParticle(initial = false) {
    return season === 'winter' ? makeFlake(initial) : makeDrop(initial);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    particles = Array.from({length: Math.min(220, Math.max(60, Math.round(width * height / 6500)))}, () => makeParticle(true));
  }
  function drawDrop(d) {
    const r = d.radius;
    if (d.moving) {
      const trail = ctx.createLinearGradient(d.x, d.y - d.trail, d.x, d.y);
      trail.addColorStop(0, 'rgba(220,230,240,0)');
      trail.addColorStop(1, `rgba(220,230,240,${d.opacity * .25})`);
      ctx.fillStyle = trail;
      ctx.beginPath();
      ctx.moveTo(d.x - r * .22, d.y - d.trail);
      ctx.quadraticCurveTo(d.x - r * .42, d.y - r * 2, d.x - r * .55, d.y);
      ctx.lineTo(d.x + r * .55, d.y);
      ctx.quadraticCurveTo(d.x + r * .42, d.y - r * 2, d.x + r * .22, d.y - d.trail);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.scale(1, d.moving ? 1.35 : 1.08);
    const gradient = ctx.createRadialGradient(-r * .35, -r * .4, 0, 0, 0, r);
    gradient.addColorStop(0, `rgba(255,255,255,${d.opacity * .8})`);
    gradient.addColorStop(.28, `rgba(210,220,225,${d.opacity * .14})`);
    gradient.addColorStop(.72, `rgba(30,35,40,${d.opacity * .25})`);
    gradient.addColorStop(1, `rgba(255,255,255,${d.opacity * .45})`);
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${d.opacity * .42})`;
    ctx.lineWidth = .55;
    ctx.beginPath(); ctx.arc(0, 0, r * .88, .15, Math.PI * .8); ctx.stroke();
    ctx.restore();
  }
  function render(time) {
    const dt = last ? Math.min((time - last) / 1000, .05) : 0;
    last = time;
    ctx.clearRect(0, 0, width, height);
    if (season === 'winter') {
      for (let i = 0; i < particles.length; i++) {
        const f = particles[i];
        f.y += f.speed * dt;
        f.x += Math.sin(time / 1000 * f.sway + f.phase) * f.drift * dt;
        if (f.x < -24) f.x += width + 48;
        else if (f.x > width + 24) f.x -= width + 48;
        if (f.y - f.radius > height) {
          particles[i] = makeFlake();
          continue;
        }
        drawFlake(particles[i], time);
      }
    } else {
      for (let i = 0; i < particles.length; i++) {
        const d = particles[i];
        d.y += d.speed * dt;
        if (d.moving) d.x += Math.sin(time / 1100 + d.wobble) * dt * 1.5;
        if (d.y - d.trail > height) particles[i] = makeDrop();
        drawDrop(particles[i]);
      }
    }
    frame = requestAnimationFrame(render);
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    last = 0;
    ctx.clearRect(0, 0, width, height);
    if (!reducedMotion.matches && !document.hidden) frame = requestAnimationFrame(render);
  }
  function syncSeason() {
    const next = readSeason();
    if (next === season) return;
    season = next;
    document.documentElement.dataset.season = season;
    resize();
    ctx.clearRect(0, 0, width, height);
    last = 0;
  }
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
  setInterval(syncSeason, 30000);
  document.documentElement.dataset.season = season;
  resize();
  syncMotion();
})();
