function revealBookmark() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  let parent = target.parentElement;
  let opened = false;
  while (parent) {
    if (parent instanceof HTMLDetailsElement && !parent.open) {
      parent.open = true;
      opened = true;
    }
    parent = parent.parentElement;
  }
  if (opened) target.scrollIntoView();
}

window.addEventListener('hashchange', revealBookmark);
revealBookmark();

const currentProject = document.querySelector('nav [aria-current="page"]');
if (currentProject) {
  const menu = currentProject.parentElement;
  if (menu.scrollWidth > menu.clientWidth) {
    menu.scrollLeft = currentProject.getBoundingClientRect().left - menu.getBoundingClientRect().left - 12;
  }
}

const [playLabel, pauseLabel] = document.documentElement.lang === 'en' ? ['Play', 'Pause'] : ['재생', '일시 정지'];
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
for (const video of document.querySelectorAll('video')) {
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'clip-toggle';
  toggle.setAttribute('aria-label', video.getAttribute('aria-label') + ' ' + playLabel);
  video.controls = false;
  const frame = document.createElement('div');
  frame.className = 'clip-frame';
  video.before(frame);
  frame.append(video, toggle);
  const update = () => {
    toggle.textContent = video.paused ? playLabel : pauseLabel;
    toggle.setAttribute('aria-label', video.getAttribute('aria-label') + ' ' + toggle.textContent);
  };
  let pausedByUser = false;
  toggle.addEventListener('click', () => {
    pausedByUser = !video.paused;
    if (pausedByUser) video.pause();
    else video.play().catch(update);
  });
  video.addEventListener('play', update);
  video.addEventListener('pause', update);
  update();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
      else if (!motionPreference.matches && !pausedByUser) video.play().catch(update);
    }, {threshold: 0.25}).observe(video);
  }
}

const scrollObserver = new ResizeObserver(entries => {
  for (const { target } of entries) {
    target.classList.toggle('has-overflow', target.clientWidth > 0 && target.scrollWidth > target.clientWidth + 1);
  }
});
for (const region of document.querySelectorAll('.uml-scroll, .table-scroll, nav div')) {
  scrollObserver.observe(region);
  if (region.closest('nav')) region.addEventListener('scroll', () => {
    region.classList.toggle('at-end', region.scrollLeft + region.clientWidth >= region.scrollWidth - 1);
  }, { passive: true });
}

// Korean and English versions of a page share one discussion, named after the file.
const pageName = location.pathname.split('/').pop().replace('.html', '');
if (currentProject && pageName) {
  const english = document.documentElement.lang === 'en';
  const comments = document.createElement('section');
  comments.id = 'comments';
  comments.innerHTML = `<header class="section-title"><h2>${english ? 'Comments' : '댓글'}</h2></header><p><a href="https://github.com/Winteradio/Winteradio.github.io/discussions">${english ? 'All comments' : '전체 댓글'} ↗</a></p>`;
  const widget = document.createElement('script');
  Object.assign(widget.dataset, {
    repo: 'Winteradio/Winteradio.github.io', repoId: 'R_kgDOTgcfJg',
    category: 'Announcements', categoryId: 'DIC_kwDOTgcfJs4DOO6z',
    mapping: 'specific', term: pageName, strict: '1',
    reactionsEnabled: '0', emitMetadata: '0', inputPosition: 'top',
    theme: 'light', lang: english ? 'en' : 'ko', loading: 'lazy'
  });
  widget.src = 'https://giscus.app/client.js';
  widget.crossOrigin = 'anonymous';
  widget.async = true;
  comments.append(widget);
  document.querySelector('main').append(comments);
}

fetch('https://winteradio.goatcounter.com/counter/TOTAL.json')
  .then(response => response.ok ? response.json() : Promise.reject(response.status))
  .then(({ count }) => {
    const visits = document.createElement('span');
    visits.textContent = `${document.documentElement.lang === 'en' ? 'Visits' : '방문'} ${count}`;
    document.querySelector('footer strong').after(visits);
  })
  .catch(() => {}); // Blocked or disabled counter: leave the footer as it is.
