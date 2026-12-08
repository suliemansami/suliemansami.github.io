/* Current navigation state: functional even with reduced motion enabled. */
(function () {
  var nav = document.querySelector('.site-nav, .nav ul');
  if (!nav) return;
  var toggle = document.querySelector('[data-menu-toggle]');
  if (toggle && nav.hasAttribute('data-mobile-menu')) {
    var menuHeader = toggle.closest('header');
    var mobile = matchMedia('(max-width: 760px)');
    function menuOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }
    function setMenu(open) { toggle.setAttribute('aria-expanded', String(open)); }
    toggle.addEventListener('click', function () { setMenu(!menuOpen()); });
    menuHeader.classList.add('mobile-nav-ready');
    document.addEventListener('click', function (event) {
      if (menuOpen() && !menuHeader.contains(event.target)) setMenu(false);
    });
    menuHeader.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !menuOpen()) return;
      event.preventDefault();
      setMenu(false);
      toggle.focus();
    });
    nav.addEventListener('click', function (event) {
      var link = event.target.closest('a[href]');
      if (!link || !menuOpen() || !mobile.matches || event.button || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.altKey) return;
      setMenu(false);
      if (!link.getAttribute('href').startsWith('#')) return;
      var section = document.getElementById(link.hash.slice(1));
      var destination = section && (section.querySelector('h2') || section);
      if (!destination) return;
      if (!destination.hasAttribute('tabindex')) destination.tabIndex = -1;
      requestAnimationFrame(function () { destination.focus({preventScroll: true}); });
    });
    mobile.addEventListener('change', function () {
      if (mobile.matches && nav.contains(document.activeElement)) toggle.focus();
      setMenu(false);
    });
  }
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
    var active = null;
    ordered.forEach(function (item) { if (item.target.getBoundingClientRect().top <= line) active = item; });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) active = ordered[ordered.length - 1];
    mark(active ? active.link : null, 'location');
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
