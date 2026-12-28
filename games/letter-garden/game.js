(() => {
  'use strict';

  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const LEVEL_SIZES = [8, 8, 10];
  const PASS_SCORE = 13;

  const FLOWERS = [
    'flower-red.png', 'flower-orange.png', 'flower-yellow.png', 'flower-blue.png',
    'flower-turquoise.png', 'flower-purple.png', 'flower-pink.png', 'flower-green.png'
  ];

  // Eight non-overlapping planting slots inside the grassy clearing.
  // Six are chosen at random each question, so layouts still vary without flowers touching.
  const FLOWER_POSITIONS = [
    { left: 7.0, top: 41.0 },  { left: 22.0, top: 41.0 },
    { left: 7.0, top: 66.0 },  { left: 22.0, top: 66.0 },
    { left: 66.0, top: 41.0 }, { left: 81.0, top: 41.0 },
    { left: 66.0, top: 66.0 }, { left: 81.0, top: 66.0 }
  ];

  const TROPHIES = {
    bronze: { name: 'BRONZE CARROT', image: 'trophy-bronze.png', alt: 'Bronze Carrot trophy' },
    silver: { name: 'SILVER CARROT', image: 'trophy-silver.png', alt: 'Silver Carrot trophy' },
    gold:   { name: 'GOLD CARROT',   image: 'trophy-gold.png',   alt: 'Gold Carrot trophy' }
  };

  const els = {
    game: document.getElementById('game'),
    flowerLayer: document.getElementById('flowerLayer'),
    bunnyWrap: document.getElementById('bunnyWrap'),
    basketLetter: document.getElementById('basketLetter'),
    levelNumber: document.getElementById('levelNumber'),
    levelProgress: document.getElementById('levelProgress'),
    progressFill: document.getElementById('progressFill'),
    carrotCount: document.getElementById('carrotCount'),
    feedback: document.getElementById('feedback'),
    carrotPop: document.getElementById('carrotPop'),
    helpBtn: document.getElementById('helpBtn'),
    helpModal: document.getElementById('helpModal'),
    levelModal: document.getElementById('levelModal'),
    levelModalTitle: document.getElementById('levelModalTitle'),
    levelModalText: document.getElementById('levelModalText'),
    continueLevelBtn: document.getElementById('continueLevelBtn'),
    finishModal: document.getElementById('finishModal'),
    finishCard: document.getElementById('finishCard'),
    successVisuals: document.getElementById('successVisuals'),
    trophyImage: document.getElementById('trophyImage'),
    rewardName: document.getElementById('rewardName'),
    finishTitle: document.getElementById('finishTitle'),
    finishMessage: document.getElementById('finishMessage'),
    finalCarrots: document.getElementById('finalCarrots'),
    gamesBtn: document.getElementById('gamesBtn'),
    playAgainBtn: document.getElementById('playAgainBtn'),
    pawCursor: document.getElementById('pawCursor')
  };

  let runLetters = [];
  let levels = [];
  let levelIndex = 0;
  let questionIndex = 0;
  let carrots = 0;
  let hadWrongAttempt = false;
  let locked = false;
  let currentTarget = '';
  let basketUpper = false;
  let audioCtx = null;

  const shuffle = arr => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  function buildRun() {
    runLetters = shuffle(ALPHABET);
    levels = [
      runLetters.slice(0, 8),
      runLetters.slice(8, 16),
      runLetters.slice(16, 26)
    ];
  }

  function makeSpecialGlyph(kind) {
    const wrap = document.createElement('span');
    wrap.className = `special-glyph ${kind === 'I' ? 'cap-i' : 'lower-g'}`;
    const img = document.createElement('img');
    img.src = kind === 'I' ? 'assets/glyph-I.svg' : 'assets/glyph-g.svg';
    img.alt = '';
    img.draggable = false;
    wrap.appendChild(img);
    return wrap;
  }

  function setGlyph(el, char) {
    el.replaceChildren();
    el.dataset.char = char;
    el.setAttribute('aria-label', `Letter ${char}`);

    if (char === 'I' || char === 'g') {
      el.appendChild(makeSpecialGlyph(char));
    } else {
      el.textContent = char;
    }
  }

  function letterDisplay(letter, uppercase) {
    return uppercase ? letter.toUpperCase() : letter.toLowerCase();
  }

  function chooseDistractors(target, count = 5) {
    return shuffle(ALPHABET.filter(l => l !== target)).slice(0, count);
  }

  function updateHud() {
    const levelSize = LEVEL_SIZES[levelIndex];
    els.levelNumber.textContent = String(levelIndex + 1);
    els.levelProgress.textContent = `${questionIndex} / ${levelSize}`;
    els.progressFill.style.width = `${(questionIndex / levelSize) * 100}%`;
    els.carrotCount.textContent = String(carrots);
  }

  function makeFlower(letter, image, position, index) {
    const display = letterDisplay(letter, !basketUpper);
    const btn = document.createElement('button');
    btn.className = 'flower-choice';
    btn.type = 'button';
    btn.style.left = `${position.left}%`;
    btn.style.top = `${position.top}%`;
    btn.style.animationDelay = `${(index * 0.19).toFixed(2)}s`;
    btn.dataset.letter = letter;
    btn.setAttribute('aria-label', `Letter ${display}`);

    const img = document.createElement('img');
    img.src = `assets/${image}`;
    img.alt = '';
    img.draggable = false;

    const hit = document.createElement('span');
    hit.className = 'flower-hit';
    hit.setAttribute('aria-hidden', 'true');

    const span = document.createElement('span');
    span.className = 'flower-letter letter-glyph';
    setGlyph(span, display);

    btn.append(img, hit, span);
    btn.addEventListener('click', () => handleChoice(btn, span));
    return btn;
  }

  function renderQuestion() {
    locked = false;
    hadWrongAttempt = false;
    hideFeedback();
    els.flowerLayer.innerHTML = '';

    currentTarget = levels[levelIndex][questionIndex];
    basketUpper = Math.random() < 0.5;
    setGlyph(els.basketLetter, letterDisplay(currentTarget, basketUpper));

    const options = shuffle([currentTarget, ...chooseDistractors(currentTarget)]);
    const images = shuffle(FLOWERS).slice(0, 6);
    const positions = shuffle(FLOWER_POSITIONS).slice(0, 6);

    options.forEach((letter, i) => {
      els.flowerLayer.appendChild(makeFlower(letter, images[i], positions[i], i));
    });

    updateHud();
  }

  function handleChoice(btn, span) {
    if (locked || btn.disabled) return;
    ensureAudio();

    const chosen = btn.dataset.letter;
    if (chosen === currentTarget) {
      locked = true;
      [...els.flowerLayer.children].forEach(b => b.disabled = true);
      btn.classList.add('correct');

      els.bunnyWrap.classList.remove('correct-bounce');
      void els.bunnyWrap.offsetWidth;
      els.bunnyWrap.classList.add('correct-bounce');

      playCorrect();
      showFeedback('Great!', 'good');
      flyLetter(span);

      if (!hadWrongAttempt) {
        carrots += 1;
        els.carrotCount.textContent = String(carrots);
        showCarrotPop();
      }

      setTimeout(advanceQuestion, 760);
    } else {
      hadWrongAttempt = true;
      btn.disabled = true;
      btn.classList.add('wrong');
      playWilt();
      showFeedback('Try again!', 'try');
    }
  }

  function flyLetter(sourceSpan) {
    const gameRect = els.game.getBoundingClientRect();
    const s = sourceSpan.getBoundingClientRect();
    const t = els.basketLetter.getBoundingClientRect();
    const flying = document.createElement('div');
    const char = sourceSpan.dataset.char || sourceSpan.textContent;

    flying.className = 'flying-letter';
    setGlyph(flying, char);
    flying.style.left = `${s.left - gameRect.left}px`;
    flying.style.top = `${s.top - gameRect.top}px`;
    flying.style.width = `${s.width}px`;
    flying.style.height = `${s.height}px`;
    flying.style.fontSize = `${parseFloat(getComputedStyle(sourceSpan).fontSize)}px`;
    els.game.appendChild(flying);

    requestAnimationFrame(() => {
      flying.style.left = `${t.left - gameRect.left + t.width * .26}px`;
      flying.style.top = `${t.top - gameRect.top + t.height * .12}px`;
      flying.style.transform = 'scale(.82)';
      flying.style.opacity = '.15';
    });
    setTimeout(() => flying.remove(), 620);
  }

  function advanceQuestion() {
    questionIndex += 1;
    const levelSize = LEVEL_SIZES[levelIndex];

    if (questionIndex >= levelSize) {
      questionIndex = levelSize;
      updateHud();
      if (levelIndex < 2) showLevelComplete();
      else finishGame();
      return;
    }
    renderQuestion();
  }

  function showLevelComplete() {
    playLevel();
    const next = levelIndex + 2;
    els.levelModalTitle.textContent = `Level ${levelIndex + 1} complete!`;
    els.levelModalText.textContent = `Ready for Level ${next}?`;
    els.levelModal.classList.remove('hidden');
  }

  function continueLevel() {
    els.levelModal.classList.add('hidden');
    levelIndex += 1;
    questionIndex = 0;
    renderQuestion();
  }

  function trophyFor(score) {
    if (score >= 23) return { key: 'gold', ...TROPHIES.gold };
    if (score >= 19) return { key: 'silver', ...TROPHIES.silver };
    if (score >= 13) return { key: 'bronze', ...TROPHIES.bronze };
    return null;
  }

  function getStoredComplete() {
    try { return localStorage.getItem('bfe_letterGardenComplete') === 'true'; }
    catch (_) { return false; }
  }

  function finishGame() {
    const trophy = trophyFor(carrots);
    const passedThisRun = carrots >= PASS_SCORE;
    const wasAlreadyComplete = getStoredComplete();

    els.finalCarrots.textContent = `${carrots} / 26`;
    els.finishCard.classList.toggle('success-state', passedThisRun);
    els.finishCard.classList.toggle('fail-state', !passedThisRun);

    if (passedThisRun) {
      playFinish();
      els.trophyImage.src = `assets/${trophy.image}`;
      els.trophyImage.alt = trophy.alt;
      els.rewardName.textContent = trophy.name;
      els.finishTitle.textContent = 'Page 1 Found!';
      els.finishMessage.textContent = 'Reading Bridges is now unlocked.';
      els.playAgainBtn.textContent = 'PLAY AGAIN';

      els.rewardName.style.background = trophy.key === 'gold'
        ? 'linear-gradient(#ffe66a,#eaaa0c)'
        : trophy.key === 'silver'
          ? 'linear-gradient(#f4f7fa,#adb8c5)'
          : 'linear-gradient(#e8b06c,#9b5c2b)';
      els.rewardName.style.color = trophy.key === 'silver' ? '#39444f' : '#633708';
    } else {
      playNotPassed();
      els.rewardName.textContent = 'TRY AGAIN!';
      els.finishTitle.textContent = wasAlreadyComplete ? 'Try for a trophy!' : 'Page 1 is still missing';
      els.finishMessage.textContent = wasAlreadyComplete
        ? 'You already found Page 1. Get 13 or more carrots in one run to earn a trophy.'
        : 'Get 13 or more carrots in one run to find Page 1 and earn your first trophy.';
      els.playAgainBtn.textContent = 'TRY AGAIN';
      els.rewardName.style.background = 'linear-gradient(#fff0b9,#e8c36c)';
      els.rewardName.style.color = '#7b4d16';
    }

    try {
      const oldBest = Number(localStorage.getItem('bfe_letterGardenBest') || 0);
      const best = Math.max(oldBest, carrots);
      localStorage.setItem('bfe_letterGardenBest', String(best));

      if (passedThisRun) {
        localStorage.setItem('bfe_letterGardenComplete', 'true');
        localStorage.setItem('bfe_page1Found', 'true');
        localStorage.setItem('bfe_game2Unlocked', 'true');
        const bestTrophy = best >= 23 ? 'gold' : best >= 19 ? 'silver' : 'bronze';
        localStorage.setItem('bfe_letterGardenTrophy', bestTrophy);
        localStorage.setItem('bfe_lostPages', String(Math.max(1, Number(localStorage.getItem('bfe_lostPages') || 0))));
      }
    } catch (_) {}

    setTimeout(() => els.finishModal.classList.remove('hidden'), 420);
  }

  function restart() {
    els.finishModal.classList.add('hidden');
    levelIndex = 0;
    questionIndex = 0;
    carrots = 0;
    buildRun();
    renderQuestion();
  }

  function showFeedback(text, kind) {
    els.feedback.textContent = text;
    els.feedback.className = `feedback ${kind} show`;
    clearTimeout(showFeedback.t);
    showFeedback.t = setTimeout(hideFeedback, 700);
  }
  function hideFeedback() { els.feedback.className = 'feedback'; }

  function showCarrotPop() {
    els.carrotPop.classList.remove('show');
    void els.carrotPop.offsetWidth;
    els.carrotPop.classList.add('show');
  }

  /* ---------- Audio ---------- */
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function tone(freq, start, duration, type = 'sine', volume = .06, endFreq = null) {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, start);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), start + duration);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(volume, start + .012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    o.connect(g).connect(audioCtx.destination);
    o.start(start);
    o.stop(start + duration + .03);
  }

  function airyWhoosh(start, duration = .5) {
    if (!audioCtx) return;
    const rate = audioCtx.sampleRate;
    const buffer = audioCtx.createBuffer(1, Math.floor(rate * duration), rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const fade = 1 - i / data.length;
      data[i] = (Math.random() * 2 - 1) * fade;
    }
    const src = audioCtx.createBufferSource();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();
    src.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, start);
    filter.frequency.exponentialRampToValueAtTime(260, start + duration);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(.11, start + .035);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    src.connect(filter).connect(gain).connect(audioCtx.destination);
    src.start(start);
    src.stop(start + duration);
  }

  function playCorrect() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    tone(660,t,.13,'sine',.18);
    tone(880,t+.11,.18,'sine',.20);
  }

  // Soft cartoon "wuuuf" — the flower seems to droop/deflate instead of playing a harsh error beep.
  function playWilt() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    tone(245, t, .48, 'triangle', .15, 92);
    tone(150, t + .045, .38, 'sine', .075, 72);
    airyWhoosh(t + .01, .52);
  }

  function playLevel() {
    ensureAudio();
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    [523,659,784].forEach((f,i) => tone(f,t+i*.09,.2,'sine',.16));
  }

  function playFinish() {
    ensureAudio();
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    [523,659,784,1047].forEach((f,i) => tone(f,t+i*.1,.25,'sine',.18));
  }

  function playNotPassed() {
    ensureAudio();
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    tone(330,t,.18,'sine',.03,294);
    tone(262,t+.17,.28,'sine',.028,220);
  }


  /* ---------- Custom paw cursor ---------- */
  const finePointer = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (finePointer && els.pawCursor) {
    const movePaw = e => {
      const r = els.game.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        els.pawCursor.classList.remove('visible');
        return;
      }
      els.pawCursor.style.left = `${e.clientX - r.left}px`;
      els.pawCursor.style.top = `${e.clientY - r.top}px`;
      els.pawCursor.classList.add('visible');
    };
    window.addEventListener('mousemove', movePaw, {passive:true});
    els.game.addEventListener('mouseleave', () => els.pawCursor.classList.remove('visible'));
    els.game.addEventListener('mousedown', () => {
      els.pawCursor.classList.remove('tap');
      void els.pawCursor.offsetWidth;
      els.pawCursor.classList.add('tap');
    });
  }

  els.helpBtn.addEventListener('click', () => {
    ensureAudio();
    els.helpModal.classList.remove('hidden');
  });
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => document.getElementById(btn.dataset.close).classList.add('hidden'));
  });
  els.continueLevelBtn.addEventListener('click', continueLevel);
  els.gamesBtn.addEventListener('click', () => {
    if (window.BunnyNavigation) window.BunnyNavigation.home();
    else window.location.href = '../../index.html#library';
  });
  els.playAgainBtn.addEventListener('click', restart);

  document.addEventListener('dragstart', e => e.preventDefault());

  buildRun();
  renderQuestion();
})();
