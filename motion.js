/* Rörelse på samisulieman.se, 2026-12-04. Se motion.css. */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Sticky nav: glas och mindre höjd när man scrollat */
  var header = document.querySelector('header');
  if (header) {
    var onScroll = function(){ header.classList.toggle('scrolled', window.scrollY > 24); };
    window.addEventListener('scroll', onScroll, {passive:true});
    onScroll();
  }

  if (reduce || !('IntersectionObserver' in window)) return;

  /* 2. Scroll reveal, spelas en gång per element */
  var sel = 'main section:not(.hero) h2, .proof > div, .diag, .card, .case, .steps > div, .reads a, .contact > div';
  /* Heron animeras inte: porträttet är sidans LCP och ska synas direkt för Google */
  var els = Array.prototype.slice.call(document.querySelectorAll(sel));
  document.documentElement.classList.add('mo');
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (!e.isIntersecting) return;
      var el = e.target;
      var sibs = Array.prototype.filter.call(el.parentElement.children, function(c){ return c.classList.contains('rv'); });
      el.style.transitionDelay = Math.min(sibs.indexOf(el), 6) * 90 + 'ms';
      el.classList.add('in');
      io.unobserve(el);
      /* Släpp reveal-klasserna när animationen är klar så hover-effekterna fungerar */
      setTimeout(function(){ el.classList.remove('rv','in'); el.style.transitionDelay = ''; }, 1600);
    });
  }, {threshold:0.12, rootMargin:'0px 0px -40px 0px'});
  els.forEach(function(el){ el.classList.add('rv'); io.observe(el); });

  /* 4. Magnetisk knapp: bara huvudknapparna, bara med mus */
  if (!(window.matchMedia && matchMedia('(pointer: fine)').matches)) return;
  var btns = Array.prototype.slice.call(document.querySelectorAll('.hero .btn:not(.ghost), #kontakt .btn:not(.ghost)'));
  btns.forEach(function(b){ b.classList.add('mag'); });
  if (!btns.length) return;
  var R = 100;
  window.addEventListener('mousemove', function(ev){
    btns.forEach(function(b){
      var k = b.getBoundingClientRect();
      var dx = ev.clientX - (k.left + k.width/2), dy = ev.clientY - (k.top + k.height/2);
      var near = Math.abs(dx) < k.width/2 + R && Math.abs(dy) < k.height/2 + R;
      if (near) {
        b.style.transition = 'transform .2s cubic-bezier(.2,.7,.2,1),box-shadow .3s,background-color .25s,color .25s';
        b.style.transform = 'translate(' + (dx*0.22).toFixed(1) + 'px,' + (dy*0.32).toFixed(1) + 'px)';
      } else if (b.style.transform) {
        b.style.transition = 'transform .6s cubic-bezier(.2,1.4,.4,1),box-shadow .3s,background-color .25s,color .25s';
        b.style.transform = '';
      }
    });
  }, {passive:true});
})();
