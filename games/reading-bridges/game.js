(() => {
  const VOWELS = ['a', 'e', 'i', 'o', 'u'];
  const AUTO_PLAY_DELAY = 420;
  const PASS_SCORE = 9;

  const LEVELS = {
    1: {
      type: 'piranha',
      bank: {
        a: { vc: ['am', 'at'], cv: ['ma', 'sa', 'ta'] },
        e: { vc: ['em', 'en', 'et'], cv: ['pe', 'le', 'ze'] },
        i: { vc: ['in', 'it', 'if'], cv: ['bi', 'li', 'si'] },
        o: { vc: ['on', 'op', 'ot'], cv: ['mo', 'lo', 'zo'] },
        u: { vc: ['up', 'us', 'um'], cv: ['mu', 'lu', 'zu'] }
      },
      audioDir: 'audio/level1',
      backgroundPrefix: 'assets/level1_bg_aligned_',
      wrongAudio: 'audio/level1/piranha-bite.mp3',
      bunnyPoints: [
        { left: 21.9, top: 47.0 }, { left: 28.0, top: 40.8 }, { left: 36.3, top: 37.0 },
        { left: 45.1, top: 35.2 }, { left: 54.2, top: 35.7 }, { left: 63.0, top: 39.2 },
        { left: 86.6, top: 47.0 }
      ],
      completeText: 'The first bridge is ready.'
    },
    2: {
      type: 'hippo',
      bank: {
        a: ['bat', 'mat', 'rat', 'fan', 'jam', 'lat'],
        e: ['bed', 'hen', 'red', 'ten', 'web', 'zem'],
        i: ['bin', 'fit', 'lid', 'rim', 'sit', 'win'],
        o: ['hop', 'log', 'mop', 'nod', 'rod', 'top'],
        u: ['bug', 'fun', 'mug', 'run', 'sun', 'tub']
      },
      audioDir: 'audio/level2',
      backgroundPrefix: 'assets/level2_bg_aligned_',
      wrongAudio: 'audio/level2/hippo-error.mp3',
      bunnyPoints: [
        { left: 21.9, top: 47.0 }, { left: 28.0, top: 40.8 }, { left: 36.3, top: 37.0 },
        { left: 45.1, top: 35.2 }, { left: 54.2, top: 35.7 }, { left: 63.0, top: 39.2 },
        { left: 90.5, top: 47.0 }
      ],
      completeText: 'The savanna bridge is ready.'
    },
    3: {
      type: 'croc',
      bank: {
        a: ['hand', 'lamp', 'sand', 'cash', 'chat', 'math'],
        e: ['nest', 'belt', 'tent', 'neck', 'mesh', 'check'],
        i: ['milk', 'fist', 'lift', 'fish', 'thin', 'six'],
        o: ['pond', 'lost', 'soft', 'sock', 'moth', 'box'],
        u: ['jump', 'must', 'fund', 'duck', 'much', 'rush']
      },
      audioDir: 'audio/level3',
      backgroundPrefix: 'assets/level3_bg_aligned_',
      wrongAudio: 'audio/level3/croc-error.mp3',
      bunnyPoints: [
        { left: 21.9, top: 47.0 }, { left: 28.0, top: 40.8 }, { left: 36.3, top: 37.0 },
        { left: 45.1, top: 35.2 }, { left: 54.2, top: 35.7 }, { left: 63.0, top: 39.2 },
        { left: 90.5, top: 47.0 }
      ],
      completeText: 'The final bridge is ready.'
    }
  };

  const $ = id => document.getElementById(id);
  const els = {
    game: $('game'), scene: $('sceneImg'), levelLine: $('levelLine'), progress: $('levelProgress'), fill: $('progressFill'),
    carrot: $('carrotCount'), promptBtn: $('listenBtn'), tray: $('answerTray'), bunnyWrap: $('bunnyWrap'), bunny: $('bunnyImg'),
    feedback: $('feedback'), carrotPop: $('carrotPop'), help: $('helpModal'), helpBtn: $('helpBtn'),
    piranhaZone: $('piranhaZone'), hippoWrap: $('hippoWrap'), hippo: $('hippoImg'), crocWrap: $('crocWrap'), croc: $('crocImg'),
    cursor: $('hammerCursor'), levelComplete: $('levelCompleteModal'), levelCompleteTitle: $('levelCompleteTitle'),
    levelCompleteText: $('levelCompleteText'), levelCarrots: $('levelCarrots'), totalCarrotsTransition: $('totalCarrotsTransition'),
    nextLevelBtn: $('nextLevelBtn'), success: $('successModal'), retry: $('retryModal'), grandCarrots: $('grandCarrots'),
    retryCarrots: $('retryCarrots'), trophyImg: $('trophyImg'), trophyName: $('trophyName'), successPlayAgainBtn: $('successPlayAgainBtn'), successGamesBtn: $('successGamesBtn'),
    retryBtn: $('retryBtn')
  };

  let level = 1;
  let index = 0;
  let totalCarrots = 0;
  let levelCarrots = 0;
  let wrongCount = 0;
  let locked = false;
  let roundQuestions = [];
  let audioCtx = null;
  let currentAudio = null;
  let pendingAutoplay = false;
  let animalResetTimer = null;
  let wrongAudio = null;

  const shuffle = arr => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const unique = arr => [...new Set(arr)];

  function allWordsForLevel(n) {
    const bank = LEVELS[n].bank;
    if (n === 1) return Object.values(bank).flatMap(g => [...g.vc, ...g.cv]);
    return VOWELS.flatMap(v => bank[v]);
  }

  function level1Kind(word) { return VOWELS.includes(word[0]) ? 'vc' : 'cv'; }
  function level1Vowel(word) { return level1Kind(word) === 'vc' ? word[0] : word[1]; }
  function level1Consonant(word) { return level1Kind(word) === 'vc' ? word[1] : word[0]; }
  function isLevel1BannedPair(a, b) {
    return new Set(['mu|ma', 'ma|mu', 'am|em', 'em|am']).has(`${a}|${b}`);
  }

  function buildRound(n) {
    const cfg = LEVELS[n];
    if (n === 1) {
      const fiveCvCount = Math.random() < .5 ? 2 : 3;
      const pattern = shuffle([...Array(fiveCvCount).fill('cv'), ...Array(5 - fiveCvCount).fill('vc')]);
      const chosen = VOWELS.map((v, i) => pick(cfg.bank[v][pattern[i]]));
      const sixthKind = fiveCvCount === 2 ? 'cv' : 'vc';
      const candidates = VOWELS.flatMap(v => cfg.bank[v][sixthKind]).filter(w => !chosen.includes(w));
      chosen.push(pick(candidates));
      return shuffle(chosen);
    }
    const chosen = VOWELS.map(v => pick(cfg.bank[v]));
    const all = allWordsForLevel(n);
    chosen.push(pick(all.filter(w => !chosen.includes(w))));
    return shuffle(chosen);
  }

  function buildOptions(target) {
    if (level === 1) {
      const all = allWordsForLevel(1);
      const kind = level1Kind(target);
      const vowel = level1Vowel(target);
      const consonant = level1Consonant(target);
      const safeSameKind = all.filter(w => w !== target && level1Kind(w) === kind && !isLevel1BannedPair(target, w));
      const sameConsonant = shuffle(safeSameKind.filter(w => level1Consonant(w) === consonant && level1Vowel(w) !== vowel));
      const sameVowel = shuffle(safeSameKind.filter(w => level1Vowel(w) === vowel && level1Consonant(w) !== consonant));
      const chosen = [];
      if (sameConsonant.length) chosen.push(sameConsonant[0]);
      if (sameVowel.length && !chosen.includes(sameVowel[0])) chosen.push(sameVowel[0]);
      for (const w of shuffle(safeSameKind)) {
        if (chosen.length >= 2) break;
        if (!chosen.includes(w) && !chosen.some(existing => isLevel1BannedPair(existing, w))) chosen.push(w);
      }
      const options = unique([target, ...chosen]);
      for (const w of shuffle(safeSameKind)) {
        if (options.length >= 3) break;
        if (!options.includes(w) && !options.some(existing => isLevel1BannedPair(existing, w))) options.push(w);
      }
      return shuffle(options.slice(0, 3));
    }

    const bank = LEVELS[level].bank;
    const wordVowel = Object.fromEntries(VOWELS.flatMap(v => bank[v].map(w => [w, v])));
    const v = wordVowel[target];
    const all = allWordsForLevel(level);
    const sameVowel = shuffle(bank[v].filter(w => w !== target));
    const differentVowel = shuffle(all.filter(w => wordVowel[w] !== v));
    const options = [target];
    if (sameVowel.length) options.push(sameVowel[0]);

    if (level === 2) {
      const varied = differentVowel.find(w => w[0] !== target[0] && w[2] !== target[2]);
      options.push(varied || differentVowel[0]);
    } else {
      const varied = differentVowel.find(w => !(w[0] === target[0] && w[w.length - 1] === target[target.length - 1]));
      options.push(varied || differentVowel[0]);
    }
    return shuffle(options);
  }

  function ensureAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function tone(freq, dur, type = 'sine', gain = .05, delay = 0) {
    ensureAudio();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = 0; o.connect(g); g.connect(audioCtx.destination);
    const t = audioCtx.currentTime + delay;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.start(t); o.stop(t + dur + .03);
  }

  function noiseBurst(duration = .09, gain = .1, cutoff = 900) {
    ensureAudio();
    const length = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.5);
    const src = audioCtx.createBufferSource(), filter = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
    src.buffer = buffer; filter.type = 'lowpass'; filter.frequency.value = cutoff; g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(audioCtx.destination); src.start();
  }

  function playCorrect() { tone(650, .13, 'sine', .07); tone(875, .2, 'sine', .065, .1); }
  function playHammer() { noiseBurst(.11, .44, 800); tone(125, .16, 'triangle', .28); tone(78, .18, 'sine', .16, .018); }

  function stopCurrentAudio() {
    window.BunnyMusic?.duck(false);
    clearTimeout(scheduleAutoplay.t);
    if (currentAudio) {
      currentAudio.pause();
      try { currentAudio.currentTime = 0; } catch (_) {}
      currentAudio = null;
    }
    els.promptBtn.classList.remove('speaking');
  }

  function playCurrent() {
    if (locked || !roundQuestions.length || index >= roundQuestions.length) return;
    ensureAudio();
    stopCurrentAudio();
    const cfg = LEVELS[level];
    currentAudio = new Audio(`${cfg.audioDir}/${roundQuestions[index]}.wav`);
    currentAudio.volume = 1;
    currentAudio.onplay = () => { pendingAutoplay = false; window.BunnyMusic?.duck(true); els.promptBtn.classList.add('speaking'); };
    const stop = () => { window.BunnyMusic?.duck(false); els.promptBtn.classList.remove('speaking'); };
    currentAudio.onended = stop; currentAudio.onerror = stop; currentAudio.onpause = stop;
    const p = currentAudio.play();
    if (p?.catch) p.catch(() => { pendingAutoplay = true; stop(); });
  }

  function scheduleAutoplay() {
    clearTimeout(scheduleAutoplay.t);
    pendingAutoplay = false;
    scheduleAutoplay.t = setTimeout(playCurrent, AUTO_PLAY_DELAY);
  }

  function setBridgeState(step) {
    const safe = Math.max(0, Math.min(6, step));
    const sceneSrc = `${LEVELS[level].backgroundPrefix}${safe}.png`;
    els.scene.src = sceneSrc;
  }

  function setOuterBackgroundForLevel() {
    // Keep the blurred widescreen surround completely static while the bridge
    // is being built. It changes only once, when a new level begins.
    const staticSrc = `${LEVELS[level].backgroundPrefix}0.png`;
    document.documentElement.style.setProperty('--outer-bg', `url("${staticSrc}")`);
  }

  function setBunnyPoint(n) {
    const p = LEVELS[level].bunnyPoints[Math.max(0, Math.min(n, 6))];
    els.bunnyWrap.style.left = p.left + '%';
    els.bunnyWrap.style.top = p.top + '%';
  }

  function clearAnimalTimer() {
    clearTimeout(animalResetTimer);
    animalResetTimer = null;
  }

  function setHippoState(state) {
    clearAnimalTimer();
    els.hippoWrap.className = `hippo-wrap ${state}`;
    els.hippo.src = `assets/level2_hippo_${state}.png`;
    if (state !== 'idle') animalResetTimer = setTimeout(() => setHippoState('idle'), state === 'warning' ? 760 : 980);
  }

  function setCrocState(state) {
    clearAnimalTimer();
    els.crocWrap.className = `croc-wrap ${state}`;
    els.croc.src = `assets/level3_croc_${state}.png`;
    if (state !== 'idle') animalResetTimer = setTimeout(() => setCrocState('idle'), state === 'warning' ? 820 : 1020);
  }

  function wakeRandomFish() {
    const fishes = [...els.piranhaZone.querySelectorAll('.fish-lane')];
    const f = pick(fishes);
    f.classList.remove('alert'); void f.offsetWidth; f.classList.add('alert');
    setTimeout(() => f.classList.remove('alert'), 650);
  }

  function reactWrong() {
    if (wrongAudio) {
      wrongAudio.pause(); wrongAudio.currentTime = 0; wrongAudio.play().catch(() => {});
    }
    if (level === 1) wakeRandomFish();
    if (level === 2) setHippoState(wrongCount === 1 ? 'warning' : 'lunge');
    if (level === 3) setCrocState(wrongCount === 1 ? 'warning' : 'lunge');
  }

  function updateHud() {
    els.levelLine.textContent = `Level ${level} / 3`;
    els.progress.textContent = `${index} / 6`;
    els.fill.style.width = `${(index / 6) * 100}%`;
    els.carrot.textContent = String(totalCarrots);
  }

  function showFeedback(text, kind) {
    els.feedback.textContent = text;
    els.feedback.className = `feedback ${kind} show`;
    clearTimeout(showFeedback.t);
    showFeedback.t = setTimeout(() => els.feedback.className = 'feedback', 650);
  }

  function showCarrot() {
    els.carrotPop.classList.remove('show'); void els.carrotPop.offsetWidth; els.carrotPop.classList.add('show');
  }

  function configureLevelVisuals() {
    els.game.className = `game level-${level}`;
    els.piranhaZone.classList.toggle('hidden', level !== 1);
    els.hippoWrap.classList.toggle('hidden', level !== 2);
    els.crocWrap.classList.toggle('hidden', level !== 3);
    clearAnimalTimer();
    if (level === 2) setHippoState('idle');
    if (level === 3) setCrocState('idle');
  }

  function renderQuestion() {
    locked = false;
    wrongCount = 0;
    els.tray.innerHTML = '';
    stopCurrentAudio();
    if (level === 2) setHippoState('idle');
    if (level === 3) setCrocState('idle');

    const target = roundQuestions[index];
    buildOptions(target).forEach(word => {
      const b = document.createElement('button');
      b.className = 'word-card'; b.type = 'button'; b.textContent = word; b.dataset.word = word;
      b.setAttribute('aria-label', word); b.onclick = () => choose(b); els.tray.appendChild(b);
    });
    updateHud();
    scheduleAutoplay();
  }

  function choose(btn) {
    if (locked || btn.disabled) return;
    ensureAudio();
    const target = roundQuestions[index];
    if (btn.dataset.word === target) {
      locked = true;
      stopCurrentAudio();
      [...els.tray.children].forEach(x => x.disabled = true);
      btn.classList.add('correct');
      if (wrongCount === 0) {
        totalCarrots++;
        levelCarrots++;
        els.carrot.textContent = String(totalCarrots);
        showCarrot();
      }
      playCorrect();
      showFeedback('Great!', 'good');
      hammerBuildAndMove();
    } else {
      wrongCount++;
      btn.disabled = true;
      btn.classList.add('wrong');
      reactWrong();
      showFeedback('Try again!', 'try');
    }
  }

  function hammerBuildAndMove() {
    els.bunny.src = 'assets/bunny-bridge-hammer-tight.png';
    els.bunnyWrap.classList.remove('tap'); void els.bunnyWrap.offsetWidth; els.bunnyWrap.classList.add('tap');
    setTimeout(() => { playHammer(); setBridgeState(index + 1); }, 190);
    setTimeout(() => {
      const nextStep = index + 1;
      els.bunny.src = nextStep === 6 ? 'assets/bunny-happy-tight.png' : 'assets/bunny-bridge-builder-tight.png';
      setBunnyPoint(nextStep);
    }, 540);
    setTimeout(() => {
      index++;
      if (index >= 6) finishLevel();
      else renderQuestion();
    }, 1180);
  }

  function finishLevel() {
    stopCurrentAudio();
    clearAnimalTimer();
    if (level === 2) setHippoState('idle');
    if (level === 3) setCrocState('idle');
    updateHud();

    if (level < 3) {
      els.levelCompleteTitle.textContent = `Level ${level} complete!`;
      els.levelCompleteText.textContent = LEVELS[level].completeText;
      els.levelCarrots.textContent = `${levelCarrots} / 6`;
      els.totalCarrotsTransition.textContent = `${totalCarrots} / 18`;
      setTimeout(() => els.levelComplete.classList.remove('hidden'), 650);
    } else {
      setTimeout(showFinalResult, 650);
    }
  }

  function showFinalResult() {
    try {
      const prev = Number(localStorage.getItem('bfe_readingBridgesBest') || 0);
      localStorage.setItem('bfe_readingBridgesBest', String(Math.max(prev, totalCarrots)));
    } catch (_) {}

    if (totalCarrots < PASS_SCORE) {
      els.retryCarrots.textContent = `${totalCarrots} / 18`;
      els.retry.classList.remove('hidden');
      return;
    }

    let trophy = 'bronze';
    let trophyLabel = 'Bronze Carrot Trophy';
    if (totalCarrots >= 16) { trophy = 'gold'; trophyLabel = 'Gold Carrot Trophy'; }
    else if (totalCarrots >= 13) { trophy = 'silver'; trophyLabel = 'Silver Carrot Trophy'; }

    els.trophyImg.src = `assets/trophy-${trophy}.png`;
    els.trophyImg.alt = trophyLabel;
    els.trophyName.textContent = trophyLabel;
    els.grandCarrots.textContent = `${totalCarrots} / 18`;

    try {
      localStorage.setItem('bfe_readingBridgesComplete', 'true');
      localStorage.setItem('bfe_page2Found', 'true');
      localStorage.setItem('bfe_game3Unlocked', 'true');
      const best = Number(localStorage.getItem('bfe_readingBridgesBest') || totalCarrots);
      const bestTrophy = best >= 16 ? 'gold' : best >= 13 ? 'silver' : 'bronze';
      localStorage.setItem('bfe_readingBridgesTrophy', bestTrophy);
    } catch (_) {}

    els.success.classList.remove('hidden');
  }

  function startLevel(n) {
    level = n;
    index = 0;
    levelCarrots = 0;
    wrongCount = 0;
    locked = false;
    roundQuestions = buildRound(level);
    stopCurrentAudio();
    configureLevelVisuals();
    setOuterBackgroundForLevel();
    setBridgeState(0);
    els.bunny.src = 'assets/bunny-bridge-builder-tight.png';
    setBunnyPoint(0);
    wrongAudio = new Audio(LEVELS[level].wrongAudio);
    wrongAudio.preload = 'auto'; wrongAudio.volume = 1;
    renderQuestion();
    console.info(`[Reading Bridges Level ${level}] round:`, roundQuestions.join(', '));
  }

  function resetGame() {
    totalCarrots = 0;
    els.levelComplete.classList.add('hidden');
    els.success.classList.add('hidden');
    els.retry.classList.add('hidden');
    startLevel(1);
  }

  function setupCursor() {
    const c = els.cursor, game = els.game;
    if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    game.addEventListener('pointerenter', () => c.classList.add('visible'));
    game.addEventListener('pointerleave', () => c.classList.remove('visible'));
    game.addEventListener('pointermove', e => {
      const r = game.getBoundingClientRect();
      c.style.left = (e.clientX - r.left) + 'px';
      c.style.top = (e.clientY - r.top) + 'px';
    });
    game.addEventListener('pointerdown', e => {
      if (e.target.closest('.word-card')) { c.classList.remove('tap'); void c.offsetWidth; c.classList.add('tap'); }
      if (pendingAutoplay) { pendingAutoplay = false; playCurrent(); }
    });
  }

  function preload() {
    for (const n of [1, 2, 3]) {
      for (const w of allWordsForLevel(n)) {
        const a = new Audio(`${LEVELS[n].audioDir}/${w}.wav`); a.preload = 'auto';
      }
      for (let i = 0; i <= 6; i++) {
        const img = new Image(); img.src = `${LEVELS[n].backgroundPrefix}${i}.png`;
      }
    }
  }

  document.addEventListener('keydown', () => {
    if (pendingAutoplay) { pendingAutoplay = false; playCurrent(); }
  }, { passive: true });

  els.promptBtn.onclick = () => { pendingAutoplay = false; playCurrent(); };
  els.helpBtn.onclick = () => els.help.classList.remove('hidden');
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.add('hidden'));
  els.nextLevelBtn.onclick = () => {
    els.levelComplete.classList.add('hidden');
    startLevel(level + 1);
  };
  els.successPlayAgainBtn.onclick = resetGame;
  if (els.successGamesBtn) els.successGamesBtn.onclick = () => {
    if (window.BunnyNavigation) window.BunnyNavigation.home();
    else window.location.href = '../../index.html#library';
  };
  els.retryBtn.onclick = resetGame;

  setupCursor();
  preload();
  resetGame();
})();
