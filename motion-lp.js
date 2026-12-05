/* Rörelse på landningssidor och undersidor på samisulieman.se, 2026-12-05. Se motion-lp.css. */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* 1. Sticky nav */
  var head = document.querySelector('header > .nav');
  if (head) {
    /* a: menyn ligger i en egen header, den är sticky i CSS, här byts bara glaset in */
    var h = head.parentNode;
    var onScrollA = function(){ h.classList.toggle('scrolled', window.scrollY > 24); };
    window.addEventListener('scroll', onScrollA, {passive:true});
    onScrollA();
  } else {
    /* b: menyn ligger i heron. Den fästs med en spacer så att sidan inte hoppar. */
    var nav = document.querySelector('nav.nav');
    if (nav) {
      var spacer = document.createElement('div');
      spacer.setAttribute('aria-hidden', 'true');
      nav.parentNode.insertBefore(spacer, nav);
      var limit = 0;
      var measure = function(){ if (!nav.classList.contains('fast')) limit = nav.offsetHeight; };
      var onScrollB = function(){
        var fast = window.scrollY > limit + 40;
        if (fast === nav.classList.contains('fast')) return;
        if (fast) { spacer.style.height = limit + 'px'; nav.classList.add('fast'); }
        else { nav.classList.remove('fast'); spacer.style.height = '0'; }
      };
      measure();
      window.addEventListener('resize', function(){ measure(); onScrollB(); }, {passive:true});
      window.addEventListener('scroll', onScrollB, {passive:true});
      onScrollB();
    }
  }

  if (reduce || !('IntersectionObserver' in window)) return;

  /* 2. Scroll reveal, en gång per element. Heron (.lead, header.hero) animeras aldrig. */
  var sel = [
    '.product .shots', '.what h2', '.rows li', '.close .diag', '.close .cta',
    'body > section h2', 'body > section .sub', '.steps > li', '.tier', '.proof > div', '.stats > div', '.statement',
    'main > h2', '.list a'
  ].join(',');
  var els = $(sel).filter(function(el){ return !el.closest('.lead, header.hero, .hero'); });
  document.documentElement.classList.add('mo');
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (!e.isIntersecting) return;
      var el = e.target;
      var sibs = Array.prototype.filter.call(el.parentElement.children, function(c){ return c.classList.contains('rv'); });
      el.style.transitionDelay = Math.min(sibs.indexOf(el), 6) * 90 + 'ms';
      el.classList.add('in');
      io.unobserve(el);
      /* Släpp reveal-klasserna när animationen är klar så att hover-effekterna fungerar */
      setTimeout(function(){ el.classList.remove('rv','in'); el.style.transitionDelay = ''; }, 1600);
    });
  }, {threshold:0.12, rootMargin:'0px 0px -40px 0px'});
  els.forEach(function(el){ el.classList.add('rv'); io.observe(el); });

  /* 4. Magnetisk knapp: bara huvudknapparna, aldrig formulärknappen, bara med mus */
  if (!(window.matchMedia && matchMedia('(pointer: fine)').matches)) return;
  var btns = $('.close .btn.gold, .thanks-actions .btn.gold, header.hero .btn:not(.ghost)');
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
