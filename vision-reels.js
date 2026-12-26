(() => {
  const panels = Array.from(document.querySelectorAll('details.vision-reel'));
  const videos = panels.map(panel => panel.querySelector('video'));
  panels.forEach((panel, index) => {
    const video = videos[index];
    panel.addEventListener('toggle', () => {
      if (panel.open) {
        if (!video.poster && video.dataset.poster) video.poster = video.dataset.poster;
      } else {
        video.pause();
      }
    });
    video.addEventListener('play', () => {
      videos.forEach(other => { if (other !== video && !other.paused) other.pause(); });
    });
  });
  function followLink() {
    let target = document.getElementById(location.hash.slice(1));
    if (target?.matches('div#video-explainer, div#video-candidates')) target = target.querySelector('details');
    if (!target?.matches('details')) return;
    for (let node = target; node; node = node.parentElement?.closest('details')) node.open = true;
    requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
  }
  document.querySelectorAll('.vr-collection').forEach(collection => {
    collection.addEventListener('toggle', () => {
      if (!collection.open) collection.querySelectorAll('video').forEach(video => video.pause());
    });
  });
  window.addEventListener('hashchange', followLink);
  followLink();

  const prefix = 'ai-concepts.video-vote.';
  const groups = [...document.querySelectorAll('[data-video-id]')];
  const cards = [...document.querySelectorAll('.video-card')];
  const filter = document.getElementById('video-filter');
  const kind = document.getElementById('video-kind');
  const search = document.getElementById('video-search');
  const selectedSeries = new URLSearchParams(location.search).get('series');
  if (kind && ['34-55', '58-67', '68-70', '71-75'].includes(selectedSeries)) {
    kind.value = selectedSeries;
  }
  function read(id) {
    try { return localStorage.getItem(prefix + id) || ''; }
    catch { return ''; }
  }
  function update() {
    for (const group of groups) {
      const value = read(group.dataset.videoId);
      group.querySelectorAll('button').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.vote === value));
      });
    }
    if (!filter) return;
    const term = search.value.trim().toLocaleLowerCase();
    let visible = 0;
    for (const card of cards) {
      const vote = read(card.querySelector('[data-video-id]').dataset.videoId);
      const text = ['small', 'h2', 'p'].map(selector => card.querySelector(selector).textContent).join(' ');
      const inGroup = !kind?.value || card.dataset.kind === kind.value || card.dataset.series === kind.value;
      card.hidden = !inGroup ||
        !text.toLocaleLowerCase().includes(term) ||
        Boolean(filter.value && filter.value !== (vote || 'unrated'));
      if (!card.hidden) visible++;
    }
    document.getElementById('video-count').textContent = visible ? '영상 ' + visible + '개' : '조건에 맞는 영상이 없습니다.';
  }
  for (const group of groups) {
    group.addEventListener('click', event => {
      const button = event.target.closest('button[data-vote]');
      if (!button) return;
      const id = group.dataset.videoId;
      const undo = read(id) === button.dataset.vote;
      const status = group.querySelector('[role="status"]');
      try {
        if (undo) localStorage.removeItem(prefix + id);
        else localStorage.setItem(prefix + id, button.dataset.vote);
        status.textContent = undo ? '평가를 취소했습니다.' : '이 브라우저에 저장했습니다.';
      } catch {
        status.textContent = '브라우저 저장 공간을 사용할 수 없습니다.';
      }
      update();
    });
  }
  filter?.addEventListener('change', update);
  kind?.addEventListener('change', () => {
    const url = new URL(location.href);
    if (['34-55', '58-67', '68-70', '71-75'].includes(kind.value)) url.searchParams.set('series', kind.value);
    else url.searchParams.delete('series');
    history.replaceState(null, '', url);
    update();
  });
  search?.addEventListener('input', update);
  window.addEventListener('storage', event => {
    if (event.key === null || event.key.startsWith(prefix)) update();
  });
  window.addEventListener('pageshow', update);
  document.getElementById('video-export')?.addEventListener('click', () => {
    const ratings = [];
    for (const card of cards) {
      const id = card.querySelector('[data-video-id]').dataset.videoId;
      const vote = read(id);
      if (vote) ratings.push({file: id, topic: card.querySelector('small').textContent,
        title: card.querySelector('h2').textContent, method: card.querySelector('p').textContent,
        url: card.querySelector('a').href, vote});
    }
    const blob = new Blob([JSON.stringify({ratings}, null, 2)], {type: 'application/json'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'ai-concepts-video-ratings.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  update();
})();
