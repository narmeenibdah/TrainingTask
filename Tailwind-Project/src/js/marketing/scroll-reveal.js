if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      entry.target.animate(
        [{ opacity: 0.78, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 420, easing: 'ease-out' },
      );
    }
  }, { threshold: 0.12 });
  for (const heading of document.querySelectorAll('main .section-title')) reveal.observe(heading);
}
