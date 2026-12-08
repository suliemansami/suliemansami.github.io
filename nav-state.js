/* Current navigation state: functional even with reduced motion enabled. */
(function () {
  var nav = document.querySelector('.site-nav, .nav ul');
  if (!nav) return;
  var normalize = function (path) { return path.replace(/index\.html$/, '').replace(/\/$/, '') || '/'; };
  var here = normalize(location.pathname);
  var links = Array.from(nav.querySelectorAll('a[href]')).filter(function (link) {
    return !link.classList.contains('lang') && !link.hasAttribute('hreflang');
  });
  var sections = [];
  var pageLink = null;
  links.forEach(function (link) {
    var url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    var path = normalize(url.pathname);
    if (path === here && url.hash) {
      var target;
      try { target = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch (_) {}
      if (target) sections.push({link: link, target: target});
    } else if (!url.hash && path !== '/' && (here === path || here.startsWith(path + '/'))) {
      if (!pageLink || path.length > normalize(new URL(pageLink.href).pathname).length) pageLink = link;
    }
  });
  function mark(link, type) {
    links.forEach(function (item) {
      if (item === link) item.setAttribute('aria-current', type);
      else item.removeAttribute('aria-current');
    });
  }
  if (!sections.length) {
    if (pageLink) mark(pageLink, 'page');
    return;
  }
  var pending = false;
  function update() {
    pending = false;
    var header = nav.closest('header, nav.nav');
    var bottom = header ? header.getBoundingClientRect().bottom : 0;
    var line = Math.max(0, Math.min(bottom, 180)) + Math.min(innerHeight * 0.22, 160);
    var ordered = sections.slice().sort(function (a, b) {
      return a.target.getBoundingClientRect().top - b.target.getBoundingClientRect().top;
    });
    var active = ordered[0];
    ordered.forEach(function (item) { if (item.target.getBoundingClientRect().top <= line) active = item; });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) active = ordered[ordered.length - 1];
    mark(active.link, 'location');
  }
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(update); } }
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule, {passive: true});
  addEventListener('hashchange', schedule);
  addEventListener('scrollend', schedule);
  addEventListener('load', schedule);
  // Sticky header resizing and reveal/layout changes can finish after scroll.
  if ('ResizeObserver' in window) {
    var resize = new ResizeObserver(schedule);
    resize.observe(nav);
    sections.forEach(function (item) { resize.observe(item.target); });
  }
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(schedule, {rootMargin: '-20% 0px -65% 0px'});
    sections.forEach(function (item) { observer.observe(item.target); });
  }
  if (document.fonts) document.fonts.ready.then(schedule);
  update();
})();
