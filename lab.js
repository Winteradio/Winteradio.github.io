const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const visibility = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) entry.target.pause();
  }
});
for (const clip of document.querySelectorAll('video')) {
  visibility.observe(clip);
  const updateLoop = () => { clip.loop = !reducedMotion.matches; };
  updateLoop();
  reducedMotion.addEventListener('change', updateLoop);
  if (clip.closest('.story')) {
    clip.tabIndex = 0;
    const controls = () => {
      clip.controls = clip.matches(':hover, :focus-within') || !clip.paused;
    };
    controls();
    for (const event of ['mouseenter', 'mouseleave', 'focus', 'blur', 'play', 'pause']) {
      clip.addEventListener(event, controls);
    }
    clip.addEventListener('pointerdown', () => { clip.controls = true; });
  }
}
