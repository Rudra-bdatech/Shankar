/**
 * Shared funnel code for /free-training and /thank-you-call.
 * Plain-JS port of the BDA training funnel's lib/ and shared components:
 *  - attribution.ts   (UTM / click-ID capture, "ad clicks win")
 *  - funnel-tracking  (dataLayer events, Meta Pixel / GTM loader, in-app browsers, vCard, WhatsApp)
 *  - FunnelSteps, InAppBrowserNotice, TrustedBy, FunnelTestimonials, FunnelFaq, floating WhatsApp
 */
(function () {
  "use strict";
  var F = window.FUNNEL;
  var ICONS = window.FUNNEL_ICONS || {};

  // ------------------------------------------------------------------ DOM helpers

  /** Lucide icon as an SVG string. */
  function icon(name, cls, extra) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
      ((extra && extra.strokeWidth) || 2) +
      '" stroke-linecap="round" stroke-linejoin="round" class="sk-icon ' +
      (cls || "") +
      '" aria-hidden="true">' +
      (ICONS[name] || "") +
      "</svg>"
    );
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function el(html) {
    var t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  // ------------------------------------------------------------------ Attribution

  var STORAGE_KEY = "sk_attribution";
  var AD_ATTRIBUTION_DAYS = 30;
  var DAY_MS = 24 * 60 * 60 * 1000;
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
  var CLICK_ID_KEYS = ["fbclid", "gclid", "wbraid", "gbraid"];
  var PAID_MEDIUM =
    /^(cpc|ppc|cpm|cpv|cpa|paid|paid[_-]?social|paidsocial|paid[_-]?search|display|ads?|banner|retargeting|remarketing)$/i;

  function safeGet() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }
  function safeSet(v) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
    } catch (e) {
      /* storage blocked — ignore */
    }
  }
  function readCookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : undefined;
  }
  function pick(search, keys) {
    var out = {};
    keys.forEach(function (k) {
      var v = (search.get(k) || "").trim();
      if (v) out[k] = v.slice(0, 500);
    });
    return out;
  }
  function isPaidVisit(p) {
    if (CLICK_ID_KEYS.some(function (k) { return p[k]; })) return true;
    return !!p.utm_medium && PAID_MEDIUM.test(p.utm_medium);
  }

  /** Capture attribution from the current URL + cookies. Safe to call on every page load. */
  function captureAttribution() {
    var url = new URL(window.location.href);
    var fromUrl = pick(url.searchParams, UTM_KEYS.concat(CLICK_ID_KEYS));
    var now = Date.now();
    var saved = safeGet();

    var cookies = {};
    var fbp = readCookie("_fbp");
    var fbc = readCookie("_fbc") || (fromUrl.fbclid ? "fb.1." + now + "." + fromUrl.fbclid : undefined);
    if (fbp) cookies._fbp = fbp;
    if (fbc) cookies._fbc = fbc;

    var hasUrlParams = Object.keys(fromUrl).length > 0;
    var adStillValid = !!(saved && saved.adTs) && now - saved.adTs < AD_ATTRIBUTION_DAYS * DAY_MS;
    var next;

    if (isPaidVisit(fromUrl)) {
      next = { params: Object.assign({}, fromUrl, cookies), adTs: now, updatedTs: now, landingPage: url.pathname };
    } else if (hasUrlParams && !adStillValid) {
      next = { params: Object.assign({}, fromUrl, cookies), updatedTs: now, landingPage: url.pathname };
    } else if (saved) {
      next = Object.assign({}, saved, { params: Object.assign({}, saved.params, cookies) });
    } else if (Object.keys(cookies).length) {
      next = { params: cookies, updatedTs: now };
    } else {
      return;
    }
    safeSet(next);
  }

  function getAttribution() {
    var s = safeGet();
    return (s && s.params) || {};
  }

  /** Append every saved attribution param to a URL (existing params on the URL are kept). */
  function withAttribution(baseUrl) {
    try {
      var url = new URL(baseUrl, window.location.href);
      var attr = getAttribution();
      Object.keys(attr).forEach(function (k) {
        if (attr[k] && !url.searchParams.has(k)) url.searchParams.set(k, attr[k]);
      });
      return url.toString();
    } catch (e) {
      return baseUrl;
    }
  }

  // ------------------------------------------------------------------ Tracking

  function trackEvent(event, data) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: event }, data || {}));
  }

  function injectScript(id, src) {
    if (document.getElementById(id)) return;
    var s = document.createElement("script");
    s.id = id;
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  /** Load Meta Pixel and GTM / GA4, but only for IDs that are set in the config. Idempotent. */
  function loadFunnelTracking() {
    var pixelId = (F.META_PIXEL_ID || "").trim();
    if (pixelId && !window.fbq) {
      var fbq = function () {
        if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
        else fbq.queue.push(arguments);
      };
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = "2.0";
      fbq.queue = [];
      window.fbq = fbq;
      window._fbq = fbq;
      injectScript("meta-pixel", "https://connect.facebook.net/en_US/fbevents.js");
      fbq("init", pixelId);
      fbq("track", "PageView");
    }

    var tagId = (F.GOOGLE_TAG_ID || "").trim();
    if (tagId && !document.getElementById("google-tag")) {
      window.dataLayer = window.dataLayer || [];
      if (tagId.indexOf("GTM-") === 0) {
        window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
        injectScript("google-tag", "https://www.googletagmanager.com/gtm.js?id=" + tagId);
      } else {
        injectScript("google-tag", "https://www.googletagmanager.com/gtag/js?id=" + tagId);
        window.gtag = function () {
          window.dataLayer.push(arguments);
        };
        window.gtag("js", new Date());
        window.gtag("config", tagId);
      }
    }
  }

  // ------------------------------------------------------------ In-app browsers

  function detectInAppBrowser() {
    var ua = navigator.userAgent || "";
    var os = /android/i.test(ua) ? "android" : /iphone|ipad|ipod/i.test(ua) ? "ios" : "other";
    if (/Instagram/i.test(ua)) return { name: "Instagram", os: os };
    if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i.test(ua)) return { name: "Facebook", os: os };
    if (/WhatsApp/i.test(ua)) return { name: "WhatsApp", os: os };
    if (/Snapchat/i.test(ua)) return { name: "Snapchat", os: os };
    if (/Telegram/i.test(ua) || window.TelegramWebview || window.TelegramWebviewProxy) {
      return { name: "Telegram", os: os };
    }
    return null;
  }

  function externalBrowserUrl(app, href) {
    if (app.os === "android") {
      var url = new URL(href);
      var scheme = url.protocol.replace(":", "");
      return (
        "intent://" + url.host + url.pathname + url.search + url.hash +
        "#Intent;scheme=" + scheme + ";package=com.android.chrome;S.browser_fallback_url=" +
        encodeURIComponent(href) + ";end"
      );
    }
    if (app.os === "ios" && app.name === "Instagram") {
      return "instagram://extbrowser/?url=" + encodeURIComponent(href);
    }
    return null;
  }

  var DISMISS_KEY = "sk_inapp_notice_dismissed";

  /** Shown only inside Instagram / Facebook / WhatsApp / Telegram / Snapchat webviews. */
  function mountInAppNotice(container) {
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY)) return;
    } catch (e) {
      /* ignore */
    }
    var app = detectInAppBrowser();
    if (!app || !container) return;
    var href = window.location.href;
    var openUrl = externalBrowserUrl(app, href);

    var box = el(
      '<div class="sk-inapp">' +
        '<button type="button" class="sk-inapp-close" aria-label="Dismiss">' + icon("x") + "</button>" +
        '<div class="sk-inapp-row">' + icon("volume-x", "sk-inapp-icon") +
        "<div>" +
        '<p class="sk-inapp-title">No sound? Open this page in your browser</p>' +
        '<p class="sk-inapp-text">' + esc(app.name) +
        "'s built-in browser can block video sound and save your progress unreliably." +
        (openUrl ? "" : " Tap ⋯ or the share icon and choose “Open in browser”, or copy the link.") +
        "</p>" +
        '<div class="sk-inapp-actions">' +
        (openUrl
          ? '<a class="sk-inapp-open" href="' + esc(openUrl) + '">' + icon("external-link") +
            (app.os === "android" ? "Open in Chrome" : "Open in browser") + "</a>"
          : "") +
        '<button type="button" class="sk-inapp-copy">' + icon("copy") + "<span>Copy link</span></button>" +
        "</div></div></div></div>"
    );
    box.querySelector(".sk-inapp-close").addEventListener("click", function () {
      try {
        window.sessionStorage.setItem(DISMISS_KEY, "1");
      } catch (e) {
        /* ignore */
      }
      box.remove();
    });
    box.querySelector(".sk-inapp-copy").addEventListener("click", function () {
      var label = this.querySelector("span");
      var done = function () {
        label.textContent = "Link copied";
        setTimeout(function () { label.textContent = "Copy link"; }, 2500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(href).then(done, function () { fallbackCopy(href); done(); });
      } else {
        fallbackCopy(href);
        done();
      }
    });
    container.appendChild(box);
  }

  function fallbackCopy(text) {
    var input = document.createElement("input");
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    input.remove();
  }

  // -------------------------------------------------------------------- vCard

  function vcardEscape(v) {
    return v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  }

  function downloadTeamVCard() {
    var lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "FN:" + vcardEscape(F.TEAM_DISPLAY_NAME),
      "N:;" + vcardEscape(F.TEAM_DISPLAY_NAME) + ";;;",
      "ORG:" + vcardEscape(F.TEAM_ORGANISATION),
      "TEL;TYPE=CELL,VOICE:" + F.TEAM_PHONE,
      F.TEAM_EMAIL ? "EMAIL;TYPE=WORK:" + F.TEAM_EMAIL : "",
      F.TEAM_WEBSITE ? "URL:" + F.TEAM_WEBSITE : "",
      "END:VCARD",
    ].filter(Boolean);
    var blob = new Blob([lines.join("\r\n")], { type: "text/vcard;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = F.TEAM_ORGANISATION.replace(/\s+/g, "-") + ".vcf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function whatsappUrl() {
    return "https://wa.me/" + F.WHATSAPP_NUMBER.replace(/\D/g, "") + "?text=" + encodeURIComponent(F.WHATSAPP_MESSAGE);
  }

  /** "+919876543210" -> "+91 98765 43210" style display (best-effort). */
  function formatPhone(phone) {
    var m = phone.match(/^\+91(\d{5})(\d{5})$/);
    return m ? "+91 " + m[1] + " " + m[2] : phone;
  }

  // ------------------------------------------------------------ Shared sections

  /** Progress row: [icon] Label — [icon] Label — [icon] Label. states: done | active | locked. */
  function renderSteps(container, steps) {
    if (!container) return;
    container.innerHTML = steps
      .map(function (s, i) {
        var badge =
          s.state === "done" ? icon("check", "", { strokeWidth: 2.5 }) : s.state === "locked" ? icon("lock") : String(i + 1);
        var connector =
          i < steps.length - 1
            ? '<span class="sk-step-line" aria-hidden="true"><span class="' + (s.state === "done" ? "is-full" : "") + '"></span></span>'
            : "";
        return (
          '<li class="sk-step">' +
          '<div class="sk-step-item"' + (s.state === "active" ? ' aria-current="step"' : "") + ">" +
          '<span class="sk-step-badge is-' + s.state + '">' + badge + "</span>" +
          '<span class="sk-step-label is-' + s.state + '">' + esc(s.label) + "</span>" +
          "</div>" + connector + "</li>"
        );
      })
      .join("");
  }

  /** Logos scrolling right-to-left in an endless loop; pauses on hover. */
  function renderTrustedBy(container) {
    var logos = F.TRUSTED_BY || [];
    if (!container || !logos.length) return;
    // Repeat a short list so one half of the strip is always wider than the screen.
    var set = [];
    while (set.length < 10) set = set.concat(logos);
    var items = set.concat(set)
      .map(function (c, i) {
        var copy = i >= logos.length;
        return (
          '<li' + (copy ? ' aria-hidden="true" class="is-copy"' : "") + '><div class="sk-logo-card">' +
          '<img src="' + esc(c.logo) + '" alt="' + (copy ? "" : esc(c.name)) + '" width="200" height="100" decoding="async"></div></li>'
        );
      })
      .join("");
    container.innerHTML =
      '<div class="sk-trusted-inner"><p class="sk-trusted-title">' + esc(F.TRUSTED_BY_TITLE || "Trusted by") + "</p>" +
      '<div class="sk-marquee"><ul class="sk-marquee-track">' + items + "</ul></div></div>";
  }

  function renderTestimonials(container, title) {
    if (!container) return;
    var list = F.TESTIMONIALS || [];
    var body;
    if (list.length) {
      var star = icon("star", "sk-star");
      body =
        '<div class="sk-testimonials">' +
        list
          .map(function (t) {
            var initials = t.name.split(" ").map(function (w) { return w[0]; }).join("").slice(0, 2);
            return (
              '<figure class="sk-tcard"><div class="sk-tcard-top"><div class="sk-stars" aria-label="5 out of 5">' +
              star + star + star + star + star + "</div>" + icon("quote", "sk-quote") + "</div>" +
              (t.result ? '<p class="sk-tcard-result">' + esc(t.result) + "</p>" : "") +
              '<blockquote class="sk-tcard-quote">“' + esc(t.quote) + "”</blockquote>" +
              '<figcaption class="sk-tcard-by"><span class="sk-avatar">' + esc(initials) + "</span><span>" +
              '<span class="sk-tcard-name">' + esc(t.name) + '</span><span class="sk-tcard-role">' + esc(t.role) +
              "</span></span></figcaption></figure>"
            );
          })
          .join("") +
        "</div>";
    } else if (F.TESTIMONIALS_EMBED_URL) {
      body =
        '<iframe class="sk-testimonial-embed" src="' + esc(F.TESTIMONIALS_EMBED_URL) +
        '" title="Client testimonials" loading="lazy"></iframe>';
    } else {
      return;
    }
    container.innerHTML = '<div class="sk-wrap-5xl"><h2 class="sk-h2">' + esc(title) + "</h2>" + body + "</div>";
  }

  /** Single-open, collapsible accordion; first item open by default. */
  function renderFaq(container) {
    var faq = F.FAQ || [];
    if (!container || !faq.length) return;
    container.innerHTML =
      '<div class="sk-wrap-3xl"><h2 class="sk-h2">Questions before the call</h2><div class="sk-faq">' +
      faq
        .map(function (f, i) {
          var open = i === 0;
          return (
            '<div class="sk-faq-item' + (open ? " is-open" : "") + '">' +
            '<h3 class="sk-faq-h"><button type="button" class="sk-faq-trigger" aria-expanded="' + open +
            '" aria-controls="faq-panel-' + i + '" id="faq-trigger-' + i + '">' +
            "<span>" + esc(f.q) + "</span>" + icon("chevron-down", "sk-faq-chevron") + "</button></h3>" +
            '<div class="sk-faq-panel" id="faq-panel-' + i + '" role="region" aria-labelledby="faq-trigger-' + i + '"' +
            (open ? "" : " hidden") + '><div class="sk-faq-body">' + esc(f.a) + "</div></div></div>"
          );
        })
        .join("") +
      "</div></div>";

    container.addEventListener("click", function (e) {
      var btn = e.target.closest(".sk-faq-trigger");
      if (!btn) return;
      var item = btn.closest(".sk-faq-item");
      var wasOpen = item.classList.contains("is-open");
      container.querySelectorAll(".sk-faq-item").forEach(function (it) {
        it.classList.remove("is-open");
        it.querySelector(".sk-faq-trigger").setAttribute("aria-expanded", "false");
        it.querySelector(".sk-faq-panel").hidden = true;
      });
      if (!wasOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
        item.querySelector(".sk-faq-panel").hidden = false;
      }
    });
  }

  function mountWhatsAppButton() {
    if (!F.WHATSAPP_NUMBER) return;
    document.body.appendChild(
      el(
        '<a class="sk-wa-float" href="https://wa.me/' + esc(F.WHATSAPP_NUMBER) +
          '" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">' +
          '<svg width="46" height="46" viewBox="0 0 39 39" fill="none" aria-hidden="true">' +
          '<circle cx="19.4395" cy="19.4395" r="19.4395" fill="#25D366"/>' +
          '<path d="M12.9821 10.1115C12.7029 10.7767 11.5862 11.442 10.7486 11.575C10.1902 11.7081 9.35269 11.8411 6.84003 10.7767C3.48981 9.44628 1.39593 6.25317 1.25634 6.12012C1.11674 5.85403 2.13001e-06 4.39053 2.13001e-06 2.92702C2.13001e-06 1.46351 0.83755 0.665231 1.11673 0.399139C1.39592 0.133046 1.8147 1.01506e-06 2.23348 1.01506e-06C2.37307 1.01506e-06 2.51267 1.01506e-06 2.65226 1.01506e-06C2.93144 1.01506e-06 3.21063 -2.02219e-06 3.35022 0.532183C3.62941 1.19741 4.32736 2.66092 4.32736 2.79397C4.46696 2.92702 4.46696 3.19311 4.32736 3.32616C4.18777 3.59225 4.18777 3.59224 3.90858 3.85834C3.76899 3.99138 3.6294 4.12443 3.48981 4.39052C3.35022 4.52357 3.21063 4.78966 3.35022 5.05576C3.48981 5.32185 4.18777 6.38622 5.16491 7.18449C6.42125 8.24886 7.39839 8.51496 7.81717 8.78105C8.09636 8.91409 8.37554 8.9141 8.65472 8.648C8.93391 8.38191 9.21309 7.98277 9.49228 7.58363C9.77146 7.31754 10.0507 7.1845 10.3298 7.31754C10.609 7.45059 12.2841 8.11582 12.5633 8.38191C12.8425 8.51496 13.1217 8.648 13.1217 8.78105C13.1217 8.78105 13.1217 9.44628 12.9821 10.1115Z" transform="translate(12.9597 12.9597)" fill="#FAFAFA"/>' +
          '<path d="M0.196998 23.295L0.131434 23.4862L0.323216 23.4223L5.52771 21.6875C7.4273 22.8471 9.47325 23.4274 11.6637 23.4274C18.134 23.4274 23.4274 18.134 23.4274 11.6637C23.4274 5.19344 18.134 -0.1 11.6637 -0.1C5.19344 -0.1 -0.1 5.19344 -0.1 11.6637C-0.1 13.9996 0.624492 16.3352 1.93021 18.2398L0.196998 23.295ZM5.87658 19.8847L5.84025 19.8665L5.80154 19.8788L2.78138 20.8398L3.73978 17.9646L3.75932 17.906L3.71562 17.8623L3.43104 17.5777C2.27704 15.8437 1.55796 13.8245 1.55796 11.6637C1.55796 6.03288 6.03288 1.55796 11.6637 1.55796C17.2945 1.55796 21.7695 6.03288 21.7695 11.6637C21.7695 17.2945 17.2945 21.7695 11.6637 21.7695C9.64222 21.7695 7.76778 21.1921 6.18227 20.039L6.17557 20.0342L6.16817 20.0305L5.87658 19.8847Z" transform="translate(7.7758 7.77582)" fill="white" stroke="white" stroke-width="0.2"/>' +
          "</svg></a>"
      )
    );
  }

  // Runs on every funnel page load, like the funnel's root layout + FunnelLayout.
  captureAttribution();
  loadFunnelTracking();
  mountWhatsAppButton();

  window.SKFunnel = {
    icon: icon,
    esc: esc,
    el: el,
    getAttribution: getAttribution,
    withAttribution: withAttribution,
    trackEvent: trackEvent,
    downloadTeamVCard: downloadTeamVCard,
    whatsappUrl: whatsappUrl,
    formatPhone: formatPhone,
    mountInAppNotice: mountInAppNotice,
    renderSteps: renderSteps,
    renderTrustedBy: renderTrustedBy,
    renderTestimonials: renderTestimonials,
    renderFaq: renderFaq,
  };
})();
