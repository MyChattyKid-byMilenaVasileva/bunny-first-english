(() => {
  const $ = id => document.getElementById(id);
  const get = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const set = (key,val) => { try { localStorage.setItem(key,val); } catch (_) {} };
  const del = key => { try { localStorage.removeItem(key); } catch (_) {} };

  const intro = $('introScreen');
  const shell = $('libraryShell');
  function alignIntroControls(){
    const img = intro.querySelector('img');
    if (!img.naturalWidth || !img.naturalHeight) return;
    const w=window.innerWidth, h=window.innerHeight;
    const scale=window.innerWidth<=700 ? Math.min(w/img.naturalWidth,h/img.naturalHeight) : Math.max(w/img.naturalWidth,h/img.naturalHeight);
    const iw=img.naturalWidth*scale, ih=img.naturalHeight*scale, x=(w-iw)/2, y=(h-ih)/2;
    const place=(id,left,top,width,height) => {const e=$(id); Object.assign(e.style,{left:`${x+iw*left}px`,top:`${y+ih*top}px`,width:`${iw*width}px`,height:`${ih*height}px`});};
    place('introStart',.55,.63,.32,.34); place('bookReplay',.36,.16,.40,.43);
  }
  intro.querySelector('img').addEventListener('load',alignIntroControls);
  window.addEventListener('resize',alignIntroControls);
  alignIntroControls();
  function enterLibrary(){ set('bfe_startedStory','true'); intro.classList.add('hidden'); shell.classList.remove('hidden'); refresh(); }
  if(get('bfe_startedStory') === 'true' || location.hash === '#library'){ intro.classList.add('hidden'); shell.classList.remove('hidden'); }
  $('introStart').addEventListener('click', enterLibrary);
  document.addEventListener('keydown', e => { if(!intro.classList.contains('hidden') && (e.key==='Enter'||e.key===' ')) enterLibrary(); });

  function teacherUnlocked(){ return get('bfe_teacherUnlockAll') === 'true'; }
  function trophyFromScore(game,best){
    if(game===1){ if(best>=23)return 'gold'; if(best>=19)return 'silver'; if(best>=13)return 'bronze'; }
    if(game===2){ if(best>=16)return 'gold'; if(best>=13)return 'silver'; if(best>=9)return 'bronze'; }
    if(game===3){ if(best>=14)return 'gold'; if(best>=11)return 'silver'; return 'bronze'; }
    return null;
  }
  function trophyLabel(t){ return t ? `${t[0].toUpperCase()+t.slice(1)} Carrot` : ''; }
  function setAchievement(n, complete, best, max, storedTrophy, srcBase){
    const box=$(`achievement${n}`); if(!complete){box.classList.add('hidden'); return;}
    const t=storedTrophy || trophyFromScore(n,best) || 'bronze';
    $(`trophy${n}`).src=`${srcBase}/trophy-${t}.png`;
    $(`trophy${n}`).alt=trophyLabel(t);
    $(`trophyLabel${n}`).textContent=trophyLabel(t);
    $(`best${n}`).textContent=`Best: ${best} / ${max}`;
    box.classList.remove('hidden');
  }
  let missionPending = false;
  let celebrationTimer;
  function finishCelebration(){
    clearTimeout(celebrationTimer);
    $('celebrationVideo').pause();
    $('celebration').classList.add('hidden');
    $('missionModal').classList.remove('hidden');
    $('missionModal').classList.add('celebrating');
    setTimeout(() => $('missionModal').classList.remove('celebrating'), 4500);
  }
  $('skipCelebration').addEventListener('click', finishCelebration);
  function maybeShowMission(page1,page2,page3){
    if(page1&&page2&&page3&&get('bfe_missionCelebrated')!=='true'&&!missionPending){
      missionPending = true;
      $('celebration').classList.remove('hidden');
      const clip = $('celebrationVideo');
      clip.onended = finishCelebration;
      clip.onerror = finishCelebration;
      clip.play().catch(finishCelebration);
      celebrationTimer = setTimeout(finishCelebration, 8000);
    }
  }
  function refresh(){
    const all = teacherUnlocked();
    const page1 = get('bfe_letterGardenComplete') === 'true' || get('bfe_page1Found') === 'true';
    const page2 = get('bfe_readingBridgesComplete') === 'true' || get('bfe_page2Found') === 'true';
    const page3 = get('bfe_wordCleanupComplete') === 'true' || get('bfe_page3Found') === 'true';
    const game2 = all || page1 || get('bfe_game2Unlocked') === 'true';
    const game3 = all || page2 || get('bfe_game3Unlocked') === 'true';
    $('card2').classList.toggle('locked', !game2); $('card3').classList.toggle('locked', !game3);
    [['card2',game2],['card3',game3]].forEach(([id,unlocked]) => {
      const link = $(id).querySelector('.play-btn');
      link.setAttribute('aria-disabled', String(!unlocked));
      link.tabIndex = unlocked ? 0 : -1;
      link.onclick = unlocked ? null : e => e.preventDefault();
    });
    $('card2').querySelector('.lock-badge').style.display = game2 ? 'none' : '';
    $('card3').querySelector('.lock-badge').style.display = game3 ? 'none' : '';
    $('page1Slot').classList.toggle('found', page1); $('page2Slot').classList.toggle('found', page2); $('page3Slot').classList.toggle('found', page3);
    [page1,page2,page3].forEach((found,i) => { const slot=$(`page${i+1}Slot`); slot.disabled=!found; slot.setAttribute('aria-label',found ? `View page ${i+1} and best result` : `Page ${i+1} not found yet`); });
    $('pageCount').textContent = `${[page1,page2,page3].filter(Boolean).length} / 3`;
    setAchievement(1,page1,Number(get('bfe_letterGardenBest')||0),26,get('bfe_letterGardenTrophy'),'games/letter-garden/assets');
    setAchievement(2,page2,Number(get('bfe_readingBridgesBest')||0),18,get('bfe_readingBridgesTrophy'),'games/reading-bridges/assets');
    setAchievement(3,page3,Number(get('bfe_wordCleanupBest')||0),15,get('bfe_wordCleanupTrophy'),'games/word-cleanup/assets');
    maybeShowMission(page1,page2,page3);
  }
  $('settingsBtn').onclick=()=>$('settingsPanel').classList.toggle('hidden');
  const pageInfo = [
    {name:'Letter Garden',page:'games/letter-garden/assets/page1-letters.png',base:'games/letter-garden/assets',key:'bfe_letterGarden',max:26},
    {name:'Reading Bridges',page:'games/reading-bridges/assets/page2_reading.jpg',base:'games/reading-bridges/assets',key:'bfe_readingBridges',max:18},
    {name:'Word Clean-Up',page:'games/word-cleanup/assets/page3_words.jpg',base:'games/word-cleanup/assets',key:'bfe_wordCleanup',max:15}
  ];
  pageInfo.forEach((info,i) => $(`page${i+1}Slot`).addEventListener('click', () => {
    const raw = get(info.key+'Best'), best = raw === null ? null : Number(raw);
    const trophy = get(info.key+'Trophy') || (best === null ? null : trophyFromScore(i+1,best));
    $('detailPageImage').src=info.page; $('detailPageImage').alt=`Page ${i+1}: ${info.name}`;
    $('pageDetailTitle').textContent=`Page ${i+1} Found!`; $('detailGameName').textContent=info.name;
    $('detailTrophy').hidden = !trophy; $('detailTrophy').src = trophy ? `${info.base}/trophy-${trophy}.png` : '';
    $('detailTrophyName').textContent = trophy ? `${trophyLabel(trophy)} Trophy` : '';
    $('detailScore').textContent = best === null ? 'Best score unavailable' : `🥕 ${best} / ${info.max}`;
    $('pageDetail').classList.remove('hidden'); $('closePageDetail').focus();
  }));
  $('closePageDetail').addEventListener('click', () => $('pageDetail').classList.add('hidden'));
  $('pageDetail').addEventListener('click', e => { if(e.target === $('pageDetail')) $('pageDetail').classList.add('hidden'); });
  document.addEventListener('keydown', e => { if(e.key==='Escape') $('pageDetail').classList.add('hidden'); });
  const stage = $('gameStage'), frame = $('gameFrame');
  let gameHistoryEntry = false;
  function closeGame(){
    if (stage.classList.contains('hidden')) return;
    stage.classList.add('hidden'); frame.src = 'about:blank';
    window.BunnyMusic?.suspend(false); refresh();
  }
  document.querySelectorAll('.game-card .play-btn').forEach(link => link.addEventListener('click', event => {
    if (link.closest('.game-card').classList.contains('locked')) { event.preventDefault(); return; }
    event.preventDefault();
    const target = new URL(link.href, location.href); target.searchParams.set('v','fullscreen-1');
    window.BunnyMusic?.suspend(true); frame.src = target.href; stage.classList.remove('hidden');
    try { history.pushState({bfeGame:true}, '', '#playing'); gameHistoryEntry = true; }
    catch (_) { gameHistoryEntry = false; }
  }));
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || event.data?.type !== 'bfe-return-to-games') return;
    if (event.origin !== location.origin && !(location.protocol === 'file:' && event.origin === 'null')) return;
    closeGame();
    if (gameHistoryEntry) { gameHistoryEntry = false; history.back(); }
  });
  window.addEventListener('popstate', event => {
    if (!event.state?.bfeGame) { gameHistoryEntry = false; closeGame(); }
  });
  $('closeSettings').onclick=()=>$('settingsPanel').classList.add('hidden');
  $('unlockAll').onclick=()=>{set('bfe_teacherUnlockAll','true');refresh();$('settingsPanel').classList.add('hidden')};
  $('resetProgress').onclick=()=>{
    ['bfe_startedStory','bfe_missionCelebrated','bfe_teacherUnlockAll','bfe_letterGardenComplete','bfe_page1Found','bfe_game2Unlocked','bfe_letterGardenBest','bfe_letterGardenTrophy','bfe_readingBridgesComplete','bfe_page2Found','bfe_game3Unlocked','bfe_readingBridgesBest','bfe_readingBridgesTrophy','bfe_wordCleanupComplete','bfe_page3Found','bfe_wordCleanupBest','bfe_wordCleanupTrophy','bfe_lostPages'].forEach(del);
    $('missionModal').classList.add('hidden'); shell.classList.add('hidden'); intro.classList.remove('hidden'); refresh(); $('settingsPanel').classList.add('hidden');
  };
  $('closeMission').onclick=()=>{set('bfe_missionCelebrated','true');$('missionModal').classList.add('hidden')};
  window.addEventListener('pageshow',refresh);
  refresh();
})();
