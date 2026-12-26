(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !('IntersectionObserver' in window)) return;

  const blocks = document.querySelectorAll([
    'main [data-case-media]',
    'main figure:has(img, video)',
    'main .media:not(figure .media)',
    'main .problem-phone',
    'main .research-avatars',
    'main .case-showreel',
    'main .image-preview',
    'main .rzd-showcase__card',
    'main .test-respondents',
    'main .benchmark-logos',
    'main .benchmark-board',
    'main .cmp-frame',
  ].join(', '));

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      if (motion.matches || !entry.target.animate) return;
      entry.target.animate(
        [{opacity: 0, translate: '0 24px'}, {opacity: 1, translate: '0 0'}],
        {duration: 600, easing: 'cubic-bezier(.22, 1, .36, 1)'}
      );
    });
  });

  blocks.forEach(block => {
    if (!block.querySelector('video') && block.getBoundingClientRect().top >= innerHeight) observer.observe(block);
  });
})();
