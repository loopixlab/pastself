'use strict';
// GA4: load the Google tag only after this player permits analytics.
(() => {
  const ID = 'G-EMTFJBS855';
  const KEY = 'pastself_analytics_consent';
  const isProduction = location.protocol === 'https:' &&
    location.hostname === 'tetsutaroc-sys.github.io' &&
    location.pathname.startsWith('/pastself/');
  const notice = document.getElementById('analyticsNotice');
  const allow = document.getElementById('analyticsAllow');
  const deny = document.getElementById('analyticsDeny');
  const settings = document.getElementById('analyticsSettings');
  let choice = null, loaded = false;
  try { choice = localStorage.getItem(KEY); } catch {}
  const disabledKey = 'ga-disable-' + ID;
  window[disabledKey] = true;
  const show = () => {
    notice.classList.remove('hidden');
    allow.setAttribute('aria-pressed', String(choice === 'granted'));
    deny.setAttribute('aria-pressed', String(choice === 'denied'));
  };
  const hide = () => notice.classList.add('hidden');

  function enable() {
    if (!isProduction || loaded) return;
    loaded = true;
    window[disabledKey] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag('consent','default',{
      analytics_storage:'granted', ad_storage:'denied',
      ad_user_data:'denied', ad_personalization:'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', ID, {
      allow_google_signals:false, allow_ad_personalization_signals:false,
      cookie_prefix:'pastself', cookie_path:'/pastself/',
      send_page_view:true
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    script.onerror = () => { window[disabledKey] = true; };
    document.head.appendChild(script);
  }

  function save(next){
    const wasGranted = choice === 'granted';
    choice = next;
    try { localStorage.setItem(KEY, next); } catch {}
    hide();
    if (next === 'granted') {
      if (loaded) {
        // Reload to reinitialize consent after a previous revocation.
        location.reload();
      } else enable();
    } else {
      window[disabledKey] = true;
      if (wasGranted && loaded) {
        // Only remove cookies with this game's dedicated prefix.
        for (const item of document.cookie.split(';')) {
          const name = item.split('=')[0].trim();
          if (name.startsWith('pastself_')) {
            document.cookie = name+'=; Max-Age=0; path=/pastself/';
            document.cookie = name+'=; Max-Age=0; path=/pastself/; domain=tetsutaroc-sys.github.io';
          }
        }
        location.reload();
      }
    }
  }
  window.pastAnalytics = {
    event(name, params = {}) {
      if (!isProduction || choice !== 'granted' || !loaded ||
          window[disabledKey] || typeof window.gtag !== 'function') return;
      window.gtag('event', name, {game_name:'pastself', ...params, send_to: ID});
    }
  };
  allow.addEventListener('click',()=>{ if(choice==='granted' && loaded) hide(); else save('granted'); });
  deny.addEventListener('click',()=>save('denied'));
  settings.addEventListener('click',()=>notice.classList.contains('hidden') ? show() : hide());
  if (choice === 'granted') enable();
  else if (choice !== 'denied' && isProduction) show();
})();
