(() => {
  const $ = id => document.getElementById(id);
  const story = $('storyOverlay'), video = $('storyVideo'), play = $('storyPlay');
  const loading = $('storyLoading'), label = $('storyLoadingText');
  const track = $('storyLoadingTrack'), fill = $('storyLoadingFill'), retry = $('storyRetry');
  const source = 'assets/video/intro.mp4';
  let ready = false, preparing = null, objectUrl = null, requestNumber = 0;

  function alignPlayButton() {
    if (!video.videoWidth || !video.videoHeight) return;
    const box = video.getBoundingClientRect();
    const scale = Math.min(box.width / video.videoWidth, box.height / video.videoHeight);
    const width = video.videoWidth * scale, height = video.videoHeight * scale;
    play.style.left = `${box.left + (box.width - width) / 2 + width * .46}px`;
    play.style.top = `${box.top + (box.height - height) / 2 + height * .54}px`;
  }
  window.addEventListener('resize', alignPlayButton);
  video.addEventListener('loadedmetadata', alignPlayButton);

  function progress(received, total) {
    if (total > 0) {
      const percent = Math.min(100, Math.floor(received * 100 / total));
      track.classList.remove('indeterminate');
      track.setAttribute('aria-valuemin','0'); track.setAttribute('aria-valuemax','100');
      track.setAttribute('aria-valuenow', String(percent));
      fill.style.width = `${percent}%`; label.textContent = `Loading the adventure… ${percent}%`;
    } else {
      track.classList.add('indeterminate'); track.removeAttribute('aria-valuenow');
      label.textContent = 'Loading the adventure…';
    }
  }
  function waitForVideo(src) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => finish(false), 90000);
      function finish(ok) {
        clearTimeout(timeout);
        video.removeEventListener('loadeddata', onReady);
        video.removeEventListener('error', onError);
        ok ? resolve() : reject(new Error('Video could not be decoded'));
      }
      const onReady = () => finish(true), onError = () => finish(false);
      video.addEventListener('loadeddata', onReady);
      video.addEventListener('error', onError);
      video.src = src; video.load();
    });
  }
  function prepare() {
    if (ready) return Promise.resolve();
    if (preparing) return preparing;
    preparing = (async () => {
      if (location.protocol === 'file:') {
        await waitForVideo(source);
      } else {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 90000);
        try {
          const response = await fetch(source, {signal: controller.signal});
          if (!response.ok) throw new Error('Video download failed');
          const total = Number(response.headers.get('content-length')) || 0;
          let blob;
          if (response.body && response.body.getReader) {
            const reader = response.body.getReader(), chunks = []; let received = 0;
            for (;;) {
              const {done, value} = await reader.read();
              if (done) break;
              chunks.push(value); received += value.byteLength; progress(received, total);
            }
            if (total && received !== total) throw new Error('Incomplete video download');
            blob = new Blob(chunks, {type: 'video/mp4'});
          } else {
            blob = await response.blob(); progress(blob.size, total);
            if (total && blob.size !== total) throw new Error('Incomplete video download');
          }
          objectUrl = URL.createObjectURL(blob);
          await waitForVideo(objectUrl);
        } finally { clearTimeout(timeout); }
      }
      ready = true;
    })().catch(error => {
      if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
      throw error;
    }).finally(() => { preparing = null; });
    return preparing;
  }
  function showError() {
    loading.hidden = false; play.hidden = true; retry.hidden = false;
    track.hidden = true; label.textContent = 'The story could not load. Please try again.';
  }
  function playWithSound(token) {
    if (token !== requestNumber || story.classList.contains('hidden')) return;
    video.muted = false; play.hidden = true;
    const result = video.play();
    if (result?.catch) result.catch(error => {
      if (token !== requestNumber || story.classList.contains('hidden')) return;
      if (error?.name === 'NotAllowedError') {
        loading.hidden = true;
        alignPlayButton();
        play.hidden = false;
      } else showError();
    });
  }
  function showStory() {
    const token = ++requestNumber;
    story.classList.remove('hidden'); window.BunnyMusic?.suspend(true);
    video.pause(); try { video.currentTime = 0; } catch (_) {}
    play.hidden = true; retry.hidden = true; track.hidden = false;
    if (ready) { loading.hidden = true; playWithSound(token); return; }
    loading.hidden = false; progress(0,0);
    prepare().then(() => {
      if (token !== requestNumber || story.classList.contains('hidden')) return;
      loading.hidden = true; playWithSound(token);
    }).catch(() => {
      if (token === requestNumber && !story.classList.contains('hidden')) showError();
    });
  }
  function endStory() {
    requestNumber++; video.pause(); story.classList.add('hidden');
    try { localStorage.setItem('bfe_introVideoSeen','true'); } catch (_) {}
    window.BunnyMusic?.suspend(false);
  }
  play.addEventListener('click', () => playWithSound(requestNumber));
  retry.addEventListener('click', showStory);
  $('storySkip').addEventListener('click', endStory);
  $('replayStory').addEventListener('click', showStory);
  $('bookReplay').addEventListener('click', showStory);
  video.addEventListener('ended', endStory);
  window.addEventListener('pagehide', event => { if (!event.persisted && objectUrl) URL.revokeObjectURL(objectUrl); });
  let seen = false; try { seen = !!localStorage.getItem('bfe_introVideoSeen'); } catch (_) {}
  if (!seen && location.hash !== '#library') showStory();
})();
