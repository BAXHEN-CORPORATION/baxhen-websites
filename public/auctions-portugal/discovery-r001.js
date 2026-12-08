/* First-party event counts. No visitor IDs, cookies or complete referring URLs. */
(() => {
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
  const key = 'baxhen:leiloes:source:v1';
  const sources = ['chatgpt', 'google', 'bing', 'other_search', 'referral', 'direct'];
  const hostname = value => { try { return new URL(value).hostname.toLowerCase(); } catch { return ''; } };
  const category = host => {
    if (host === 'chatgpt.com' || host.endsWith('.chatgpt.com') || host === 'chat.openai.com') return 'chatgpt';
    if (/^(www\.)?google\.[a-z.]+$/.test(host)) return 'google';
    if (host === 'bing.com' || host.endsWith('.bing.com')) return 'bing';
    if (['www.perplexity.ai','perplexity.ai','duckduckgo.com','search.yahoo.com'].includes(host)) return 'other_search';
    return null;
  };
  const incoming = new URL(location.href).searchParams.get('utm_source')?.toLowerCase() || '';
  const tagged = ['chatgpt','chatgpt.com','chat.openai.com'].includes(incoming) ? 'chatgpt' : null;
  const refer = hostname(document.referrer);
  const external = refer && !['www.baxhen.com','baxhen.com','websites.baxhen.com',location.hostname].includes(refer);
  let stored;
  try { stored = sessionStorage.getItem(key); } catch { /* Storage can be disabled. */ }
  const source = tagged || (external ? category(refer) || 'referral' : null) || (sources.includes(stored) ? stored : 'direct');
  try { sessionStorage.setItem(key, source); } catch { /* Events still work without storage. */ }
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  const path = canonical ? new URL(canonical).pathname : location.pathname;
  const record = action => {
    const body = JSON.stringify({ action, path, source });
    fetch('/auctions-portugal/events', { method:'POST', headers:{'Content-Type':'application/json'}, body, keepalive:true, credentials:'omit' }).catch(() => {});
  };
  record('page_view');
  document.addEventListener('click', event => {
    const anchor = event.target.closest?.('a[href]');
    if (!anchor) return;
    const target = new URL(anchor.href, location.href);
    if (target.origin !== location.origin) return;
    if (target.pathname === '/auctions-portugal/buy') record('checkout_click');
    else if (target.pathname.endsWith('/assets/sample-auctions-in-portugal.pdf')) record('sample_open');
    else if (target.pathname === '/auctions-portugal/e-leiloes-guide' && target.pathname !== path) record('guide_click');
  });
})();
