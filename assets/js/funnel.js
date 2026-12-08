// Shankar K Training Funnel — Attribution, Tracking, vCard & WhatsApp Utilities
(function () {
  const ATTR_KEY = 'shankar_funnel_attribution';
  const ATTR_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const ATTR_PARAMS = [
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
    'fbclid', 'gclid', 'gbraid', 'wbraid', 'ttclid'
  ];

  function captureAttribution() {
    try {
      const params = new URLSearchParams(window.location.search);
      const found = {};
      let hasNew = false;
      ATTR_PARAMS.forEach((k) => {
        const v = params.get(k);
        if (v) {
          found[k] = v;
          hasNew = true;
        }
      });
      if (hasNew) {
        found._ts = Date.now();
        localStorage.setItem(ATTR_KEY, JSON.stringify(found));
      }
    } catch (_) {}
  }

  function getAttribution() {
    try {
      const raw = localStorage.getItem(ATTR_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (parsed._ts && Date.now() - parsed._ts > ATTR_TTL_MS) {
        localStorage.removeItem(ATTR_KEY);
        return {};
      }
      return parsed;
    } catch (_) {
      return {};
    }
  }

  function withAttribution(baseUrl) {
    const attr = getAttribution();
    const url = new URL(baseUrl, window.location.origin);
    ATTR_PARAMS.forEach((k) => {
      if (attr[k] && !url.searchParams.has(k)) {
        url.searchParams.set(k, attr[k]);
      }
    });
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : url.href;
  }

  function trackEvent(name, data) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...(data || {}) });
  }

  function downloadTeamVCard() {
    const vcard = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'FN:Shankar K (SEBI RIA)',
      'ORG:Shankar K - SEBI Registered Investment Adviser',
      'TEL;TYPE=WORK,VOICE:+919137390893',
      'EMAIL;TYPE=WORK:contact@shankark.com',
      'URL:https://shankark.com',
      'END:VCARD'
    ].join('\r\n');
    const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Shankar-K-RIA.vcf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    trackEvent('vcard_download');
  }

  captureAttribution();
  window.ShankarFunnel = {
    getAttribution,
    withAttribution,
    trackEvent,
    downloadTeamVCard
  };
})();
