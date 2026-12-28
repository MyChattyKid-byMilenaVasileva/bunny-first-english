(() => {
  const AUTO_NEXT_DELAY = 700;
  const SWEEP_AUDIO = 'audio/sweep_correct.mp3';
  const WRONG_AUDIO = 'audio/wrong_choice.mp3';

  const LOCATIONS = [
    {
      number: 1,
      name: 'yard',
      completeTitle: 'Yard Clean!',
      messy: 'assets/yard_messy.jpg',
      clean: 'assets/yard_clean.jpg',
      words: ['ant','pig','hat','nest','star'],
      sizes: {ant:7.3,pig:10.6,hat:8.5,nest:9.4,star:6.8},
      patterns: [
        [{left:18,top:56},{left:31,top:70},{left:46,top:61},{left:63,top:74},{left:80,top:58}],
        [{left:19,top:72},{left:34,top:58},{left:49,top:75},{left:66,top:63},{left:81,top:54}],
        [{left:17,top:60},{left:32,top:74},{left:48,top:56},{left:64,top:69},{left:80,top:62}],
        [{left:21,top:74},{left:36,top:62},{left:52,top:55},{left:68,top:73},{left:82,top:59}],
        [{left:18,top:65},{left:33,top:55},{left:49,top:72},{left:65,top:60},{left:81,top:75}]
      ]
    },
    {
      number: 2,
      name: 'room',
      completeTitle: 'Room Clean!',
      messy: 'assets/room_messy.jpg',
      clean: 'assets/room_clean.jpg',
      words: ['egg','fan','jam','koala','gorilla'],
      sizes: {egg:5.4,fan:7.2,jam:6.2,koala:8.8,gorilla:10.4},
      // Each pattern has two believable floor zones reserved for the animals,
      // plus three mixed zones for the smaller objects. This keeps the search
      // random without putting a gorilla on a shelf or lining everything up.
      patterns: [
        {animal:[{left:34,top:73},{left:79,top:72}], small:[{left:18,top:52},{left:50,top:80},{left:66,top:59}]},
        {animal:[{left:43,top:77},{left:70,top:68}], small:[{left:26,top:58},{left:57,top:52},{left:84,top:75}]},
        {animal:[{left:31,top:80},{left:82,top:68}], small:[{left:20,top:49},{left:53,top:68},{left:68,top:56}]},
        {animal:[{left:40,top:69},{left:75,top:79}], small:[{left:16,top:61},{left:55,top:79},{left:86,top:54}]},
        {animal:[{left:29,top:72},{left:67,top:74}], small:[{left:22,top:55},{left:48,top:60},{left:82,top:81}]}
      ]
    },
    {
      number: 3,
      name: 'study',
      completeTitle: 'Study Clean!',
      messy: 'assets/study_messy.jpg',
      clean: 'assets/study_clean.jpg',
      words: ['queen','ship','zebra','lizard','train'],
      sizes: {queen:9.6,ship:7.2,zebra:9.0,lizard:7.0,train:7.5},
      // Queen, zebra and lizard stay in believable low/ground zones.
      // Ship and train can appear on furniture, shelves or the rug.
      patterns: [
        {ground:[{left:18,top:68},{left:48,top:72},{left:73,top:68}], prop:[{left:34,top:48},{left:82,top:72}]},
        {ground:[{left:24,top:75},{left:56,top:69},{left:79,top:76}], prop:[{left:17,top:52},{left:61,top:48}]},
        {ground:[{left:20,top:78},{left:46,top:66},{left:72,top:75}], prop:[{left:37,top:54},{left:84,top:58}]},
        {ground:[{left:28,top:69},{left:58,top:77},{left:80,top:66}], prop:[{left:20,top:50},{left:48,top:50}]},
        {ground:[{left:17,top:73},{left:52,top:79},{left:76,top:70}], prop:[{left:33,top:56},{left:85,top:74}]}
      ]
    }
  ];

  const $ = id => document.getElementById(id);
  const els = {
    game:$('game'), messyBg:$('messyBg'), cleanBg:$('cleanBg'), objectsLayer:$('objectsLayer'),
    targetWord:$('targetWord'), foundCount:$('foundCount'), progressFill:$('progressFill'),
    carrotCount:$('carrotCount'), feedback:$('feedback'), carrotPop:$('carrotPop'),
    broomCursor:$('broomCursor'), helpModal:$('helpModal'), completeModal:$('completeModal'),
    finalCarrots:$('finalCarrots'), finalMax:$('finalMax'), completeTitle:$('completeTitle'), completeMessage:$('completeMessage'),
    locationLine:$('locationLine'), helpBtn:$('helpBtn'), closeHelp:$('closeHelp'),
    startBtn:$('startBtn'), nextBtn:$('nextBtn'), page3Preview:$('page3Preview'), finalTrophy:$('finalTrophy'), finalTrophyImg:$('finalTrophyImg'), finalTrophyName:$('finalTrophyName')
  };

  let locationIndex = 0;
  let order = [], wordIndex = 0, carrots = 0, firstTry = true, locked = false, started = false;
  let objectButtons = [];
  let audioCtx = null;
  const sweepAudio = new Audio(SWEEP_AUDIO);
  sweepAudio.preload = 'auto';
  sweepAudio.volume = 1;
  const wrongAudio = new Audio(WRONG_AUDIO);
  wrongAudio.preload = 'auto';
  wrongAudio.volume = 1;

  const shuffle = a => {
    const b=[...a];
    for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}
    return b;
  };
  const currentLocation = () => LOCATIONS[locationIndex];
  const currentWord = () => order[wordIndex];

  function ensureAudio(){
    if(!audioCtx) audioCtx=new (window.AudioContext||window.webkitAudioContext)();
    if(audioCtx.state==='suspended') audioCtx.resume();
  }
  function tone(freq,dur,type='sine',gain=.08,delay=0){
    ensureAudio();
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type=type;o.frequency.value=freq;o.connect(g);g.connect(audioCtx.destination);
    const t=audioCtx.currentTime+delay;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.008);
    g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.start(t);o.stop(t+dur+.03);
  }
  function noiseBurst(duration=.055,gain=.16,cutoff=1150,delay=0){
    ensureAudio();
    const len=Math.max(1,Math.floor(audioCtx.sampleRate*duration));
    const buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate),data=buf.getChannelData(0);
    for(let i=0;i<len;i++) data[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.2);
    const src=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();
    src.buffer=buf;f.type='lowpass';f.frequency.value=cutoff;g.gain.value=gain;
    src.connect(f);f.connect(g);g.connect(audioCtx.destination);src.start(audioCtx.currentTime+delay);
  }
  function playWrong(){
    try{
      wrongAudio.pause();
      wrongAudio.currentTime=0;
      wrongAudio.volume=1;
      const p=wrongAudio.play();
      if(p?.catch)p.catch(()=>{});
    }catch(_){ }
  }
  function playSweep(){
    try{sweepAudio.pause();sweepAudio.currentTime=0;sweepAudio.volume=1;const p=sweepAudio.play();if(p?.catch)p.catch(()=>{});}catch(_){ }
    tone(660,.11,'sine',.075,.12);tone(910,.18,'sine',.07,.21);
  }

  function showFeedback(text,type){
    els.feedback.textContent=text;els.feedback.className=`feedback ${type} show`;
    clearTimeout(showFeedback.t);showFeedback.t=setTimeout(()=>els.feedback.classList.remove('show'),520);
  }
  function showCarrot(){els.carrotPop.classList.remove('show');void els.carrotPop.offsetWidth;els.carrotPop.classList.add('show')}
  function updateHud(){
    els.locationLine.textContent=`Location ${currentLocation().number} / 3`;
    els.foundCount.textContent=wordIndex;
    els.carrotCount.textContent=carrots;
    els.progressFill.style.width=`${(wordIndex/currentLocation().words.length)*100}%`;
  }
  function showWord(){
    if(wordIndex>=order.length)return;
    els.targetWord.textContent=currentWord();
    resizeTargetWord();
    els.targetWord.classList.remove('pop');void els.targetWord.offsetWidth;els.targetWord.classList.add('pop');
    firstTry=true;locked=false;
  }
  function resizeTargetWord(){
    const width = els.targetWord.clientWidth;
    const letters = Math.max(1, els.targetWord.textContent.length);
    if(width) els.targetWord.style.fontSize = `${Math.max(14, Math.min(100, width * .23, width * .76 / (letters * .62)))}px`;
  }
  window.addEventListener('resize', resizeTargetWord);
  function animateCursor(){els.broomCursor.classList.remove('sweep');void els.broomCursor.offsetWidth;els.broomCursor.classList.add('sweep')}

  function buildObjects(){
    const cfg=currentLocation();
    els.objectsLayer.innerHTML='';
    objectButtons=cfg.words.map(word=>{
      const b=document.createElement('button');
      b.className=`find-object ${word}`;
      b.dataset.word=word;b.type='button';b.setAttribute('aria-label',word);
      b.style.width=`${cfg.sizes[word]}%`;
      b.innerHTML=`<img src="assets/${cfg.name}_${word}.png" alt="${word}">`;
      b.addEventListener('click',()=>clickObject(b));
      els.objectsLayer.appendChild(b);
      return b;
    });
  }

  function randomizeObjectPositions(){
    const cfg=currentLocation();
    if(cfg.name==='yard'){
      const pattern=cfg.patterns[Math.floor(Math.random()*cfg.patterns.length)];
      const slots=shuffle(pattern);
      shuffle(objectButtons).forEach((btn,i)=>place(btn,slots[i],1.0,.8));
      return;
    }

    const pattern=cfg.patterns[Math.floor(Math.random()*cfg.patterns.length)];
    if(cfg.name==='room'){
      const animals=shuffle(objectButtons.filter(b=>['koala','gorilla'].includes(b.dataset.word)));
      const small=shuffle(objectButtons.filter(b=>!['koala','gorilla'].includes(b.dataset.word)));
      const animalSlots=shuffle(pattern.animal);
      const smallSlots=shuffle(pattern.small);
      animals.forEach((btn,i)=>place(btn,animalSlots[i],.8,.6));
      small.forEach((btn,i)=>place(btn,smallSlots[i],1.0,.8));
      return;
    }

    if(cfg.name==='study'){
      const ground=shuffle(objectButtons.filter(b=>['queen','zebra','lizard'].includes(b.dataset.word)));
      const props=shuffle(objectButtons.filter(b=>['ship','train'].includes(b.dataset.word)));
      const groundSlots=shuffle(pattern.ground);
      const propSlots=shuffle(pattern.prop);
      ground.forEach((btn,i)=>place(btn,groundSlots[i],.9,.7));
      props.forEach((btn,i)=>place(btn,propSlots[i],.9,.7));
    }
  }

  function place(btn,base,jx,jy){
    const left=base.left+(Math.random()*2*jx-jx);
    const top=base.top+(Math.random()*2*jy-jy);
    btn.style.left=`${left.toFixed(2)}%`;btn.style.top=`${top.toFixed(2)}%`;
    const tilt=(Math.random()*6)-3;btn.style.setProperty('--rest-tilt',`${tilt.toFixed(1)}deg`);
  }

  function clickObject(btn){
    if(!started||locked||btn.classList.contains('gone')) return;
    ensureAudio();animateCursor();
    const word=btn.dataset.word;
    if(word===currentWord()){
      locked=true;playSweep();btn.classList.add('correct-hit');
      if(firstTry){carrots++;showCarrot()}
      showFeedback('Great!','good');
      setTimeout(()=>{
        btn.classList.remove('correct-hit');btn.classList.add('gone');wordIndex++;updateHud();
        if(wordIndex>=currentLocation().words.length) finishLocation(); else showWord();
      },AUTO_NEXT_DELAY);
    }else{
      firstTry=false;playWrong();btn.classList.remove('wrong');void btn.offsetWidth;btn.classList.add('wrong');
      showFeedback('Try again!','try');setTimeout(()=>btn.classList.remove('wrong'),480);
    }
  }

  function finishLocation(){
    locked=true;updateHud();els.progressFill.style.width='100%';
    const cfg=currentLocation();
    setTimeout(()=>{
      els.cleanBg.classList.add('reveal');
      document.documentElement.style.setProperty('--outer-bg',`url("${cfg.clean}")`);
    },180);
    setTimeout(()=>{
      const finalLocation=locationIndex===LOCATIONS.length-1;
      els.completeTitle.textContent=finalLocation?'Page 3 Found!':cfg.completeTitle;
      els.completeMessage.textContent=finalLocation?'Word Clean-Up complete — all 3 locations are clean!':'You found all 5 words.';
      els.finalCarrots.textContent=carrots;
      els.finalMax.textContent=(locationIndex+1)*5;
      els.nextBtn.textContent=finalLocation?'GAMES':'NEXT LOCATION';
      $('againBtn').classList.toggle('hidden', !finalLocation);
      if(els.page3Preview) els.page3Preview.classList.toggle('show', finalLocation);
      els.completeModal.querySelector('.complete-card')?.classList.toggle('final-reward', finalLocation);
      if(els.finalTrophy) els.finalTrophy.classList.toggle('show', finalLocation);
      if(finalLocation){
        const trophy = carrots >= 14 ? 'gold' : carrots >= 11 ? 'silver' : 'bronze';
        const label = trophy === 'gold' ? 'Gold Carrot Trophy' : trophy === 'silver' ? 'Silver Carrot Trophy' : 'Bronze Carrot Trophy';
        if(els.finalTrophyImg){ els.finalTrophyImg.src=`assets/trophy-${trophy}.png`; els.finalTrophyImg.alt=label; }
        if(els.finalTrophyName) els.finalTrophyName.textContent=label;
        try{
          localStorage.setItem('bfe_wordCleanupComplete','true');
          localStorage.setItem('bfe_page3Found','true');
          localStorage.setItem('bfe_lostPages','3');
          const prev=Number(localStorage.getItem('bfe_wordCleanupBest')||0);
          const best=Math.max(prev,carrots);
          localStorage.setItem('bfe_wordCleanupBest',String(best));
          const bestTrophy = best >= 14 ? 'gold' : best >= 11 ? 'silver' : 'bronze';
          localStorage.setItem('bfe_wordCleanupTrophy',bestTrophy);
        }catch(_){ }
      }
      els.completeModal.classList.remove('hidden');
    },1250);
  }

  function loadLocation(index,{keepCarrots=true}={}){
    locationIndex=index;
    if(!keepCarrots) carrots=0;
    const cfg=currentLocation();
    order=shuffle(cfg.words);wordIndex=0;firstTry=true;locked=false;started=true;
    els.messyBg.src=cfg.messy;els.cleanBg.src=cfg.clean;els.cleanBg.classList.remove('reveal');
    document.documentElement.style.setProperty('--outer-bg',`url("${cfg.messy}")`);
    els.completeModal.classList.add('hidden');els.helpModal.classList.add('hidden');if(els.page3Preview)els.page3Preview.classList.remove('show');if(els.finalTrophy)els.finalTrophy.classList.remove('show');els.completeModal.querySelector('.complete-card')?.classList.remove('final-reward');
    buildObjects();randomizeObjectPositions();updateHud();showWord();
  }

  function resetWholeGame(){loadLocation(0,{keepCarrots:false})}

  els.helpBtn.addEventListener('click',()=>els.helpModal.classList.remove('hidden'));
  els.closeHelp.addEventListener('click',()=>els.helpModal.classList.add('hidden'));
  els.startBtn.addEventListener('click',()=>els.helpModal.classList.add('hidden'));
  $('againBtn').addEventListener('click', resetWholeGame);
  els.nextBtn.addEventListener('click',()=>{
    if(locationIndex<LOCATIONS.length-1) loadLocation(locationIndex+1,{keepCarrots:true});
    else if (window.BunnyNavigation) window.BunnyNavigation.home();
    else window.location.href='../../index.html#library';
  });

  const moveCursor=(clientX,clientY)=>{
    const r=els.game.getBoundingClientRect(),x=clientX-r.left,y=clientY-r.top;
    if(x>=0&&y>=0&&x<=r.width&&y<=r.height){els.broomCursor.style.left=`${x}px`;els.broomCursor.style.top=`${y}px`;els.broomCursor.classList.add('visible')}
    else els.broomCursor.classList.remove('visible');
  };
  window.addEventListener('mousemove',e=>moveCursor(e.clientX,e.clientY));
  window.addEventListener('mouseout',()=>els.broomCursor.classList.remove('visible'));
  els.game.addEventListener('mousedown',animateCursor);

  resetWholeGame();
})();
