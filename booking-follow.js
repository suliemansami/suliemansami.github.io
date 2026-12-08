(() => {
  const opening = document.querySelector('[data-booking-opening]');
  const header = document.querySelector('header');
  const nav = header?.querySelector('.site-nav, .nav ul');
  if (!opening?.hash || !nav) return;

  const contact = document.getElementById(opening.hash.slice(1));
  if (!contact) return;

  const following = nav.querySelector('[data-booking-existing]') || document.createElement('a');
  if (following.hasAttribute('data-booking-existing')) following.removeAttribute('style');
  following.href = opening.hash;
  following.textContent = opening.textContent.trim();
  const signature = opening.querySelector('.booking-signature');
  if (signature) following.append(signature.cloneNode(true));
  following.setAttribute('data-booking-follow', '');
  following.hidden = true;

  let slot;
  if (nav.tagName === 'UL') {
    slot = document.createElement('li');
    slot.setAttribute('data-booking-slot', '');
    slot.hidden = true;
    nav.append(slot);
  }

  const desktop = window.matchMedia('(min-width: 1100px)');
  const focusContact = () => {
    const heading = contact.querySelector('h2') || contact;
    if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };

  let frame = 0;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function update() {
    frame = 0;
    const mobile = !desktop.matches;
    const viewport = window.visualViewport;
    const viewHeight = viewport?.height || window.innerHeight;
    const headerBottom = Math.max(0, header.getBoundingClientRect().bottom);
    const openingPassed = opening.getBoundingClientRect().bottom <= headerBottom;
    const contactReached = contact.getBoundingClientRect().top < viewHeight;
    const focus = document.activeElement;
    // Keep a keyboard-focused page control clear of the mobile overlay.
    const focusRect = focus && focus !== document.body && focus !== following
      && focus.matches(':focus-visible') ? focus.getBoundingClientRect() : null;
    const coversFocus = focusRect && focusRect.bottom > viewHeight - 76 && focusRect.top < viewHeight;
    const visible = openingPassed && !contactReached
      && (!mobile || (!coversFocus && viewHeight >= 320 && (viewport?.scale || 1) <= 1.01));

    const parent = mobile ? document.body : slot || nav;
    const wasFocused = focus === following;
    if (following.parentElement !== parent) parent.append(following);
    following.hidden = !visible;
    if (slot) slot.hidden = mobile || !visible;
    document.documentElement.classList.toggle('booking-follow-mobile', mobile && visible);
    if (wasFocused && contactReached) focusContact();
    else if (wasFocused && visible && document.activeElement !== following) following.focus({ preventScroll: true });
  }

  following.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Preserve native fragment navigation, then move focus to the destination.
    requestAnimationFrame(focusContact);
  });

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule, { once: true });
  window.addEventListener('pageshow', schedule);
  document.addEventListener('focusin', schedule);
  document.addEventListener('focusout', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  document.fonts?.ready.then(schedule);
  update();
})();
