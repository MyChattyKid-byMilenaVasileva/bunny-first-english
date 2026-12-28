(() => {
  const root = document.documentElement;
  const isEmbedded = window.self !== window.top;
  const home = () => {
    if (isEmbedded) {
      try {
        if (location.protocol === 'file:' || window.parent.location.origin === location.origin) {
          window.parent.postMessage({type:'bfe-return-to-games'}, location.protocol === 'file:' ? '*' : location.origin);
          return;
        }
      } catch (_) {}
    }
    window.location.href = '../../index.html#library';
  };
  window.BunnyNavigation = {home};
  if (isEmbedded) {
    document.addEventListener('click', event => {
      const link = event.target.closest('a.home-btn');
      if (link) { event.preventDefault(); home(); }
    });
    return;
  }
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!request) return;
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'bfe-fullscreen';
  button.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12V5h7M20 5h7v7M27 20v7h-7M12 27H5v-7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(button);
  const current = () => document.fullscreenElement || document.webkitFullscreenElement;
  function update() {
    const active = !!current();
    const label = active ? 'Exit full screen' : 'Full screen';
    button.setAttribute('aria-label', label); button.title = label;
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('is-fullscreen', active);
  }
  button.addEventListener('click', () => {
    try {
      const result = current() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : request.call(root);
      if (result?.catch) result.catch(() => {});
    } catch (_) {}
  });
  document.addEventListener('fullscreenchange', update);
  document.addEventListener('webkitfullscreenchange', update);
  update();
})();

