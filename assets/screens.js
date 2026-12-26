// Lays the moving screen over each still picture. With animations turned off, the pictures stay.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.stage figure[data-live]').forEach(fig => {
    const box = document.createElement('span'), view = document.createElement('iframe');
    box.className = 'live-screen'; box.setAttribute('aria-hidden', 'true');
    view.src = 'assets/live.html?v=1&s=' + fig.dataset.live;
    view.loading = 'lazy'; view.tabIndex = -1; view.title = '';
    view.onload = () => setTimeout(() => fig.classList.add('on'), 150);
    box.append(view); fig.append(box);
    const fit = () => { view.style.transform = 'scale(' + box.getBoundingClientRect().width / 393 + ')'; };
    new ResizeObserver(fit).observe(box);
  });
})();
