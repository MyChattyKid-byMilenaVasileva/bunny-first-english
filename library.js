(() => {
  const $ = id => document.getElementById(id);
  const get = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const set = (key,val) => { try { localStorage.setItem(key,val); } catch (_) {} };
  const del = key => { try { localStorage.removeItem(key); } catch (_) {} };

  const intro = $('introScreen');
  const shell = $('libraryShell');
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
  function maybeShowMission(page1,page2,page3){
    if(page1&&page2&&page3&&get('bfe_missionCelebrated')!=='true') $('missionModal').classList.remove('hidden');
  }
  function refresh(){
    const all = teacherUnlocked();
    const page1 = get('bfe_letterGardenComplete') === 'true' || get('bfe_page1Found') === 'true';
    const page2 = get('bfe_readingBridgesComplete') === 'true' || get('bfe_page2Found') === 'true';
    const page3 = get('bfe_wordCleanupComplete') === 'true' || get('bfe_page3Found') === 'true';
    const game2 = all || page1 || get('bfe_game2Unlocked') === 'true';
    const game3 = all || page2 || get('bfe_game3Unlocked') === 'true';
    $('card2').classList.toggle('locked', !game2); $('card3').classList.toggle('locked', !game3);
    $('card2').querySelector('.lock-badge').style.display = game2 ? 'none' : '';
    $('card3').querySelector('.lock-badge').style.display = game3 ? 'none' : '';
    $('page1Slot').classList.toggle('found', page1); $('page2Slot').classList.toggle('found', page2); $('page3Slot').classList.toggle('found', page3);
    $('pageCount').textContent = `${[page1,page2,page3].filter(Boolean).length} / 3`;
    setAchievement(1,page1,Number(get('bfe_letterGardenBest')||0),26,get('bfe_letterGardenTrophy'),'games/letter-garden/assets');
    setAchievement(2,page2,Number(get('bfe_readingBridgesBest')||0),18,get('bfe_readingBridgesTrophy'),'games/reading-bridges/assets');
    setAchievement(3,page3,Number(get('bfe_wordCleanupBest')||0),15,get('bfe_wordCleanupTrophy'),'games/word-cleanup/assets');
    maybeShowMission(page1,page2,page3);
  }
  $('settingsBtn').onclick=()=>$('settingsPanel').classList.toggle('hidden');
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
