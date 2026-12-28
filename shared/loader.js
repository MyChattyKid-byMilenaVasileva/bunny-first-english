(() => {
  const game = document.currentScript.dataset.game;
  const critical = {
    garden: ['assets/letter-garden-bg.png','assets/bunny-basket.png','assets/reward-carrot.png', ...['red','orange','yellow','blue','turquoise','purple','pink','green'].map(c => `assets/flower-${c}.png`)],
    bridges: ['assets/bunny-bridge-builder-tight.png','assets/audio-button.png', ...[1,2,3].flatMap(level => Array.from({length:7},(_,i) => `assets/level${level}_bg_aligned_${i}.png`))],
    cleanup: ['assets/word_plaque.png', ...['yard','room','study'].flatMap(place => [`assets/${place}_messy.jpg`,`assets/${place}_clean.jpg`]), ...['yard_ant','yard_pig','yard_hat','yard_nest','yard_star','room_egg','room_fan','room_jam','room_koala','room_gorilla','study_queen','study_ship','study_zebra','study_lizard','study_train'].map(name => `assets/${name}.png`)]
  }[game] || [];
  if (game === 'bridges') {
    const words = [
      'am an at bi em en et if in it le li lo lu ma mo mu on op ot pe sa si ta um up us ze zo zu',
      'bat bed bin bug fan fit fun hen hop jam lat lid log mat mop mug nod rat red rim rod run sit sun ten top tub web win zem',
      'belt box cash chat check duck fish fist fund hand jump lamp lift lost math mesh milk moth much must neck nest pond rush sand six sock soft tent thin'
    ];
    words.forEach((list, i) => list.split(' ').forEach(word => critical.push(`audio/level${i+1}/${word}.wav`)));
  }
  const el = document.createElement('div');
  el.className = 'bfe-loader';
  el.setAttribute('role','status');
  el.innerHTML = '<div class="bfe-loader-card"><div class="bfe-loader-book" aria-hidden="true">✦ 📖 ✦</div><h2>Getting everything ready…</h2><p>Our adventure is loading!</p><div class="bfe-loader-track"><span></span></div><p class="bfe-loader-error" hidden>Some pictures could not load. Please check your connection.</p><button class="bfe-loader-retry" hidden>Try again</button></div>';
  document.body.appendChild(el);
  const fill = el.querySelector('.bfe-loader-track span');
  const error = el.querySelector('.bfe-loader-error');
  const retry = el.querySelector('.bfe-loader-retry');
  let generation = 0;
  let gameStarted = false;
  async function load() {
    const id = ++generation; let count = 0;
    error.hidden = retry.hidden = true; fill.style.width = '0%';
    let next = 0;
    const results = [];
    async function worker() {
      while (next < critical.length) {
        const src = critical[next++];
        const ok = await new Promise(resolve => {
          const isAudio = src.endsWith('.wav');
          const media = isAudio ? new Audio() : new Image(); let done = false;
          const finish = success => { if(done) return; done = true; clearTimeout(timer); resolve(success); };
          const timer = setTimeout(() => finish(false), 60000);
          if (isAudio) { media.preload = 'auto'; media.oncanplaythrough = () => finish(true); }
          else media.onload = () => finish(true);
          media.onerror = () => finish(false); media.src = src;
          if (isAudio) media.load();
        });
        results.push(ok); count++;
        if(id === generation) fill.style.width = `${100 * count / Math.max(critical.length,1)}%`;
      }
    }
    await Promise.all(Array.from({length: Math.min(6,critical.length)},worker));
    if (id !== generation) return;
    if (results.every(Boolean)) {
      if (gameStarted) { el.remove(); return; }
      const script = document.createElement('script');
      script.src = 'game.js?v=fullscreen-1';
      script.onload = () => { gameStarted = true; el.remove(); };
      script.onerror = () => { error.hidden = retry.hidden = false; };
      document.body.appendChild(script);
    } else { error.hidden = retry.hidden = false; }
  }
  retry.addEventListener('click', load);
  load();
})();
