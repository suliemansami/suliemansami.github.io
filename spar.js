/* Spårning på samisulieman.se: varifrån besökare, leads och köp kommer, plus retargeting.
   Google, Meta och LinkedIn laddas först när besökaren har sagt ja (LEK 9 kap. 28 §).
   Ett tomt id betyder att den tjänsten är avstängd. Namn, mejl och formulärsvar skickas aldrig till annonstjänsterna. */
(function () {
  if (window.ssSpar) return;
  window.ssSpar = true;

  var ID = {
    ga4: 'G-GJZF600JXV',       /* Google Analytics, G-XXXXXXXXXX */
    ads: 'AW-16939172446',       /* Google Ads, AW-XXXXXXXXX */
    meta: '1490440309223735',      /* Meta-pixel, bara siffror */
    linkedin: '',  /* LinkedIn Insight Tag, partner-id */
    cloudflare: 'fe66849263c849caae2d2d14108e3617' /* besöksräknare utan kakor, fanns redan på fyra sidor */
  };
  /* Ett ja gäller bara de tjänster som var igång då. Kommer en ny till frågar vi igen. */
  var IGANG = ['ga4', 'ads', 'meta', 'linkedin'].filter(function (k) { return ID[k]; }).join(' ');
  var en = (document.documentElement.lang || 'sv').slice(0, 2) === 'en';
  var d = document;

  /* ---------- Hjälp ---------- */
  function las(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function skriv(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function glom(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function skript(src, attr) {
    var s = d.createElement('script');
    s.async = true;
    s.src = src;
    for (var k in attr || {}) s.setAttribute(k, attr[k]);
    d.head.appendChild(s);
  }
  function rent(v) {
    v = String(v || '').trim().toLowerCase();
    if (v.indexOf('@') > -1) return ''; /* aldrig en mejladress, även om någon lagt den i länken */
    return v.replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/[^a-z0-9._\/-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }

  /* ---------- Källan för det här besöket ---------- */
  var KANDA = [
    [/(^|\.)google\.[a-z.]+$/, 'google / sok'],
    [/(^|\.)bing\.com$/, 'bing / sok'],
    [/(^|\.)duckduckgo\.com$/, 'duckduckgo / sok'],
    [/(^|\.)ecosia\.org$/, 'ecosia / sok'],
    [/(^|\.)(chatgpt|openai)\.com$/, 'chatgpt / svar'],
    [/(^|\.)perplexity\.ai$/, 'perplexity / svar'],
    [/(^|\.)linkedin\.com$|^lnkd\.in$|^com\.linkedin\.android$/, 'linkedin / social'],
    [/(^|\.)facebook\.com$/, 'facebook / social'],
    [/(^|\.)instagram\.com$/, 'instagram / social'],
    [/(^|\.)threads\.(net|com)$/, 'threads / social'],
    [/(^|\.)tiktok\.com$/, 'tiktok / social'],
    [/^t\.co$|(^|\.)x\.com$|(^|\.)twitter\.com$/, 'x / social'],
    [/(^|\.)youtube\.com$|^youtu\.be$/, 'youtube / video'],
    [/(^|\.)vimeo\.com$/, 'vimeo / video'],
    [/(^|\.)samisulieman\.org$/, 'samisulieman.org / lank']
  ];
  function besok() {
    var q = new URLSearchParams(location.search);
    var utm = [rent(q.get('utm_source')), rent(q.get('utm_medium')), rent(q.get('utm_campaign'))];
    if (utm[0] || utm[1] || utm[2]) return { typ: 'extern', text: [utm[0] || 'okand', utm[1], utm[2]].filter(Boolean).join(' / ') };
    if (q.has('gclid') || q.has('gbraid') || q.has('wbraid')) return { typ: 'extern', text: 'google / annons' };
    if (q.has('li_fat_id')) return { typ: 'extern', text: 'linkedin / annons' };
    var host = '', stig = '';
    try { var r = new URL(d.referrer); host = r.hostname.replace(/^www\./, ''); stig = r.pathname; } catch (e) {}
    if (host === location.hostname.replace(/^www\./, '')) return { typ: 'intern', text: 'sajten ' + (rent(stig) || '/') };
    for (var i = 0; host && i < KANDA.length; i++) if (KANDA[i][0].test(host)) return { typ: 'extern', text: KANDA[i][1] };
    if (q.has('fbclid')) return { typ: 'extern', text: 'facebook / social' };
    if (!host || /(^|\.)stripe\.com$/.test(host)) return { typ: 'direkt', text: 'direkt' };
    return { typ: 'extern', text: rent(host) + ' / lank' };
  }
  var nu = besok();

  /* Första källan står kvar. Senaste byts bara av en ny extern källa, så att ett direktbesök inte suddar den. */
  function minns() {
    var m = las('ss_kalla');
    if (!m || !m.f) m = { f: nu.text, s: nu.text, p: rent(location.pathname) || '/' };
    else if (nu.typ === 'extern') m.s = nu.text;
    skriv('ss_kalla', m);
    return m;
  }

  /* ---------- Källan följer med till MailerLite och Stripe ---------- */
  function dolt(form, namn, varde) {
    var el = form.querySelector('input[name="' + namn + '"]');
    if (!el) {
      el = d.createElement('input');
      el.type = 'hidden';
      el.name = namn;
      form.appendChild(el);
    }
    el.value = varde || '';
    el.disabled = !varde; /* tomt fält skickas inte, så ett tidigare värde skrivs aldrig över */
  }
  function leadformular() {
    /* Frågesidan (#q) kompletterar ett lead som redan finns och räknas inte. */
    return [].filter.call(d.querySelectorAll('form[action*="assets.mailerlite.com"]'), function (f) { return f.id !== 'q'; });
  }
  function kopknappar() { return [].slice.call(d.querySelectorAll('a[href^="https://buy.stripe.com/"]')); }
  function fyll(m) {
    leadformular().forEach(function (f) {
      dolt(f, 'fields[kalla_senaste]', m ? m.s : nu.text);
      dolt(f, 'fields[kalla_forsta]', m && m.f);
      dolt(f, 'fields[forsta_sida]', m && m.p);
    });
    /* Stripe tar bara bokstäver, siffror, streck och understreck, högst 200 tecken. */
    var id = function (v) { return v.replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, 80); };
    var spar = location.pathname.indexOf('/investerarmagneten') === 0 ? 'kapital' : 'salj';
    var ref = spar + '__senaste-' + id(m ? m.s : nu.text) + (m ? '__forsta-' + id(m.f) : '');
    kopknappar().forEach(function (a) {
      var u = new URL(a.href);
      u.searchParams.set('client_reference_id', ref);
      a.href = u.toString();
    });
  }

  /* ---------- Tjänsterna, bara efter ja ---------- */
  var pa = { google: false, meta: false };
  function starta(val) {
    var g = [val.stat && ID.ga4, val.ann && ID.ads].filter(Boolean);
    if (g.length) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      var ann = val.ann ? 'granted' : 'denied';
      gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
      gtag('consent', 'update', { ad_storage: ann, ad_user_data: ann, ad_personalization: ann, analytics_storage: val.stat ? 'granted' : 'denied' });
      gtag('js', new Date());
      g.forEach(function (x) { gtag('config', x); });
      skript('https://www.googletagmanager.com/gtag/js?id=' + g[0]);
      pa.google = true;
    }
    if (val.ann && ID.meta) {
      var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      window._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      fbq('set', 'autoConfig', false, ID.meta); /* pixeln får inte läsa knappar och formulär på egen hand */
      fbq('init', ID.meta);
      fbq('track', 'PageView');
      skript('https://connect.facebook.net/en_US/fbevents.js');
      pa.meta = true;
    }
    if (val.ann && ID.linkedin) {
      window._linkedin_partner_id = ID.linkedin;
      window._linkedin_data_partner_ids = [ID.linkedin];
      window.lintrk = function (a, b) { window.lintrk.q.push([a, b]); };
      window.lintrk.q = [];
      skript('https://snap.licdn.com/li.lms-analytics/insight.min.js');
    }
  }
  function lead() {
    if (pa.google) gtag('event', 'generate_lead', { formular: rent(location.pathname) });
    if (pa.meta) fbq('track', 'Lead');
  }
  function kop() {
    if (pa.google) gtag('event', 'begin_checkout', { sida: rent(location.pathname) });
    if (pa.meta) fbq('track', 'InitiateCheckout');
  }
  function lyssna() {
    kopknappar().forEach(function (a) { a.addEventListener('click', kop); });
    /* Formulär som svarar på samma sida: räkna när tacktexten visas, inte när någon klickar. */
    var f = d.getElementById('f');
    if (f && window.MutationObserver) {
      var o = new MutationObserver(function () {
        if (!f.querySelector('.ok')) return;
        o.disconnect();
        lead();
      });
      o.observe(f, { childList: true, subtree: true });
    }
    /* Formulär med egen tacksida: räkna när besökaren kommer dit från formuläret. */
    var t = location.pathname.match(/^(\/.+\/)tack\/$/);
    if (t && nu.typ === 'intern' && nu.text === 'sajten ' + rent(t[1])) lead();
  }

  /* ---------- Frågan ---------- */
  function lista(a, och) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + och + a[a.length - 1]; }
  var tjanster = [];
  if (ID.ads) tjanster.push('Google');
  if (ID.meta) tjanster.push('Facebook', 'Instagram');
  if (ID.linkedin) tjanster.push('LinkedIn');
  var T = en ? {
    rubrik: 'Cookies',
    text: 'We use cookies for statistics' + (tjanster.length ? ' and ads' : '') + '.',
    valj: 'Choose yourself',
    mer: 'Read more in our ',
    lank: 'cookie policy',
    ja: 'Accept', nej: 'Decline', spara: 'Save my choices', stat: 'Statistics', ann: 'Ads', installning: 'Cookie settings', integritet: 'Privacy'
  } : {
    rubrik: 'Kakor',
    text: 'Vi använder kakor för statistik' + (tjanster.length ? ' och annonser' : '') + '.',
    valj: 'Välj själv',
    mer: 'Läs mer i vår ',
    lank: 'kakpolicy',
    ja: 'Acceptera', nej: 'Neka', spara: 'Spara mina val', stat: 'Statistik', ann: 'Annonser', installning: 'Kakinställningar', integritet: 'Integritet'
  };
  var CSS = '.ssr{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;box-sizing:border-box;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#1f1f1f;color:#fff;font:400 14px/1.4 Inter,system-ui,sans-serif;text-align:left}' +
    '.ssr .ssi{max-width:1120px;margin:0 auto;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;justify-content:space-between}' +
    '.ssr p{margin:0;flex:1 1 160px;color:inherit;font:inherit;max-width:none}.ssr a{color:inherit;text-decoration:underline}' +
    '.ssr .ssk{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px;align-items:center;flex:0 0 auto}' +
    '.ssr button{min-height:40px;padding:8px 16px;border:0;border-radius:8px;background:#fff;color:#1f1f1f;font:600 14px/1.2 Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}' +
    '.ssr button.ssl{display:inline;min-height:0;padding:0;margin:0;border-radius:0;background:none;color:#fff;font:inherit;text-decoration:underline}' +
    '.ssr button:focus-visible,.ssr input:focus-visible,.ssr a:focus-visible,.ssf button:focus-visible,.ssf a:focus-visible{outline:3px solid #c9a24a;outline-offset:2px}' +
    '.ssr .ssv{flex-basis:100%;display:flex;flex-wrap:wrap;gap:6px 24px;align-items:center;padding:4px 0 2px}.ssr label{display:flex;gap:10px;align-items:center;min-height:40px;margin:0;font:inherit;color:inherit}.ssr input{width:22px;height:22px;margin:0;accent-color:#fff}.ssr [hidden],.ssr button.ssl[hidden]{display:none}' +
    '.ssf{padding:18px 24px 22px;text-align:center;font:400 13px/1.5 Inter,system-ui,sans-serif;color:inherit;opacity:.75}.ssf a,.ssf button{color:inherit;background:none;border:0;padding:6px;margin:0;font:inherit;text-decoration:underline;cursor:pointer}' +
    '@media(max-width:480px){.ssr{padding:8px 12px calc(8px + env(safe-area-inset-bottom));font-size:13.5px}.ssr .ssi{gap:6px 12px}.ssr button{min-height:38px;padding:8px 7px;font-size:13px}.ssr .ssk{gap:6px}}' +
    '@media print{.ssr,.ssf{display:none}}';

  function el(tag, attr, text) {
    var e = d.createElement(tag);
    for (var k in attr || {}) e.setAttribute(k, attr[k]);
    if (text) e.textContent = text;
    return e;
  }
  var ruta;
  function stang() { if (ruta) { ruta.remove(); ruta = null; } }
  function valt(stat, ann) {
    var tidigare = las('ss_val');
    skriv('ss_val', { stat: stat, ann: ann, t: Date.now(), v: IGANG });
    stang();
    if (tidigare && ((tidigare.stat && !stat) || (tidigare.ann && !ann))) {
      stada(stat);
      location.reload(); /* laddade tjänster går inte att stänga av på annat sätt */
      return;
    }
    if (tidigare && (tidigare.stat || tidigare.ann)) { location.reload(); return; }
    anvand({ stat: stat, ann: ann });
  }
  /* Neka: inget sparas för gott. Listen göms under det här besöket och frågar igen nästa gång. */
  function neka() {
    var tidigare = las('ss_val');
    glom('ss_val');
    try { sessionStorage.setItem('ss_neka', '1'); } catch (e) {}
    stang();
    if (tidigare && (tidigare.stat || tidigare.ann)) { stada(false); location.reload(); }
  }
  function stada(statKvar) {
    if (!statKvar) glom('ss_kalla');
    d.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!(/^(_gcl|_fbp|_fbc|li_fat_id)/.test(n) || (!statKvar && /^_ga/.test(n)))) return;
      ['', ';domain=' + location.hostname, ';domain=.' + location.hostname].forEach(function (dom) {
        d.cookie = n + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/' + dom;
      });
    });
  }
  function fraga() {
    if (ruta) return;
    var nuval = las('ss_val') || {};
    ruta = el('section', { 'class': 'ssr', 'aria-label': T.rubrik });
    var inre = el('div', { 'class': 'ssi' });
    var p = el('p', {}, T.text + ' ');
    var hantera = el('button', { type: 'button', 'class': 'ssl' }, T.valj);
    p.appendChild(hantera);
    inre.appendChild(p);
    var k = el('div', { 'class': 'ssk' });
    function knapp(text, fn) { var b = el('button', { type: 'button' }, text); b.addEventListener('click', fn); k.appendChild(b); return b; }
    var v = el('div', { 'class': 'ssv', hidden: '' });
    var kryss = {};
    ['stat', 'ann'].forEach(function (nyckel) {
      if (nyckel === 'ann' && !tjanster.length) return;
      var l = el('label'), i = el('input', { type: 'checkbox' });
      i.checked = !!nuval[nyckel];
      kryss[nyckel] = i;
      l.appendChild(i);
      l.appendChild(el('span', {}, T[nyckel]));
      v.appendChild(l);
    });
    var spara = el('button', { type: 'button' }, T.spara);
    spara.addEventListener('click', function () { valt(kryss.stat.checked, !!(kryss.ann && kryss.ann.checked)); });
    v.appendChild(spara);
    var mer = el('span');
    mer.appendChild(d.createTextNode(T.mer));
    mer.appendChild(el('a', { href: '/integritet/' }, T.lank));
    mer.appendChild(d.createTextNode('.'));
    v.appendChild(mer);
    hantera.addEventListener('click', function () { v.hidden = false; hantera.hidden = true; kryss.stat.focus(); });
    knapp(T.ja, function () { valt(true, true); });
    knapp(T.nej, neka);
    inre.appendChild(k);
    inre.appendChild(v);
    ruta.appendChild(inre);
    d.body.appendChild(ruta);
  }
  function fot() {
    var r = el('div', { 'class': 'ssf' });
    r.appendChild(el('a', { href: '/integritet/' }, T.integritet));
    r.appendChild(d.createTextNode(' · '));
    var b = el('button', { type: 'button' }, T.installning);
    b.addEventListener('click', fraga);
    r.appendChild(b);
    (d.querySelector('footer') || d.querySelector('main') || d.body).appendChild(r);
  }

  /* ---------- Start ---------- */
  function anvand(val) {
    fyll(val.stat ? minns() : null);
    starta(val);
  }
  function borja() {
    d.head.appendChild(el('style', {}, CSS));
    fot();
    var val = las('ss_val');
    if (val && (val.stat || val.ann) && val.v !== IGANG) { val = null; glom('ss_val'); }
    anvand(val || { stat: false, ann: false });
    lyssna();
    var nekat = false;
    try { nekat = sessionStorage.getItem('ss_neka') === '1'; } catch (e) {}
    if (!val && !nekat) fraga();
    if (!d.querySelector('script[src*="cloudflareinsights"]')) {
      skript('https://static.cloudflareinsights.com/beacon.min.js', { 'data-cf-beacon': JSON.stringify({ token: ID.cloudflare }) });
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', borja); else borja();
})();
