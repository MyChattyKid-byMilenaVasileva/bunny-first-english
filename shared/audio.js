(() => {
  const root = document.currentScript.dataset.root || './';
  const track = document.currentScript.dataset.track || 'title';
  const music = new Audio(`${root}assets/music/${track}.mp3`);
  music.loop = true;
  music.preload = 'auto';
  let muted = localStorage.getItem('bfe_musicMuted') === 'true';
  let level = Number(localStorage.getItem('bfe_musicVolume') ?? '35');
  if (!Number.isFinite(level)) level = 35;
  level = Math.max(0, Math.min(100, level));
  let ducked = false, suspended = false;
  let fadeTimer;
  const base = track === 'title' ? .42 : .17;
  function apply() {
    clearInterval(fadeTimer);
    const target = muted || suspended ? 0 : base * level / 100 * (ducked ? .16 : 1);
    fadeTimer = setInterval(() => {
      const step = (target - music.volume) * .28;
      if (Math.abs(target - music.volume) < .003) { music.volume = target; clearInterval(fadeTimer); }
      else music.volume = Math.max(0, Math.min(1, music.volume + step));
    }, 40);
    document.querySelectorAll('[data-music-toggle]').forEach(b => {
      b.textContent = muted ? 'Music: Off' : 'Music: On';
      b.setAttribute('aria-pressed', String(!muted));
    });
    document.querySelectorAll('[data-music-volume]').forEach(x => x.value = level);
  }
  function start() { if (!muted && !suspended) music.play().catch(() => {}); }
  function bind() {
    if (track !== 'title') {
      const panel = document.createElement('details');
      panel.className = 'bfe-sound-control';
      panel.innerHTML = '<summary aria-label="Music settings">♫</summary><div><button type="button" data-music-toggle>Music: On</button><label>Volume <input type="range" min="0" max="100" value="35" data-music-volume aria-label="Music volume"></label></div>';
      document.body.appendChild(panel);
    }
    document.querySelectorAll('[data-music-toggle]').forEach(b => b.addEventListener('click', () => {
      muted = !muted; localStorage.setItem('bfe_musicMuted', String(muted)); apply(); start();
    }));
    document.querySelectorAll('[data-music-volume]').forEach(x => x.addEventListener('input', () => {
      level = Number(x.value); localStorage.setItem('bfe_musicVolume', String(level)); apply(); start();
    }));
    apply();
  }
  music.volume = 0;
  document.addEventListener('DOMContentLoaded', bind);
  document.addEventListener('pointerdown', start, { passive: true });
  document.addEventListener('keydown', start);
  window.addEventListener('pagehide', () => music.pause());
  window.addEventListener('pageshow', () => { if (!document.hidden) start(); });
  window.addEventListener('storage', event => {
    if (event.key === 'bfe_musicMuted') muted = event.newValue === 'true';
    else if (event.key === 'bfe_musicVolume') {
      const next = Number(event.newValue);
      if (Number.isFinite(next)) level = Math.max(0, Math.min(100, next));
    } else return;
    apply(); start();
  });
  window.BunnyMusic = {
    duck(on) { ducked = on; apply(); },
    suspend(on) { suspended = on; apply(); if (!on) start(); }
  };
})();
