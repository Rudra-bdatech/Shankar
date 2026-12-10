/**
 * Funnel helpers (browser only): attribution ("ad clicks win"), dataLayer events, Meta Pixel / GTM loader,
 * in-app browser detection, vCard download and WhatsApp links. Call these from effects and event handlers,
 * never during render, so prerendering stays safe.
 */
import { FUNNEL as F } from "./config.js";

// ------------------------------------------------------------------ Attribution

const STORAGE_KEY = "sk_attribution";
const AD_ATTRIBUTION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
const CLICK_ID_KEYS = ["fbclid", "gclid", "wbraid", "gbraid"];
const PAID_MEDIUM =
  /^(cpc|ppc|cpm|cpv|cpa|paid|paid[_-]?social|paidsocial|paid[_-]?search|display|ads?|banner|retargeting|remarketing)$/i;

function safeGet() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function safeSet(v) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
  } catch {
    /* storage blocked — ignore */
  }
}
function readCookie(name) {
  const m = document.cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : undefined;
}
function pick(search, keys) {
  const out = {};
  for (const k of keys) {
    const v = (search.get(k) || "").trim();
    if (v) out[k] = v.slice(0, 500);
  }
  return out;
}
const isPaidVisit = (p) => CLICK_ID_KEYS.some((k) => p[k]) || (!!p.utm_medium && PAID_MEDIUM.test(p.utm_medium));

/** Capture attribution from the current URL + cookies. Safe to call on every page load. */
export function captureAttribution() {
  const url = new URL(window.location.href);
  const fromUrl = pick(url.searchParams, [...UTM_KEYS, ...CLICK_ID_KEYS]);
  const now = Date.now();
  const saved = safeGet();

  const cookies = {};
  const fbp = readCookie("_fbp");
  const fbc = readCookie("_fbc") || (fromUrl.fbclid ? `fb.1.${now}.${fromUrl.fbclid}` : undefined);
  if (fbp) cookies._fbp = fbp;
  if (fbc) cookies._fbc = fbc;

  const hasUrlParams = Object.keys(fromUrl).length > 0;
  const adStillValid = !!saved?.adTs && now - saved.adTs < AD_ATTRIBUTION_DAYS * DAY_MS;
  let next;
  if (isPaidVisit(fromUrl)) {
    next = { params: { ...fromUrl, ...cookies }, adTs: now, updatedTs: now, landingPage: url.pathname };
  } else if (hasUrlParams && !adStillValid) {
    next = { params: { ...fromUrl, ...cookies }, updatedTs: now, landingPage: url.pathname };
  } else if (saved) {
    next = { ...saved, params: { ...saved.params, ...cookies } };
  } else if (Object.keys(cookies).length) {
    next = { params: cookies, updatedTs: now };
  } else {
    return;
  }
  safeSet(next);
}

export const getAttribution = () => safeGet()?.params || {};

/** Append every saved attribution param to a URL (existing params on the URL are kept). */
export function withAttribution(baseUrl) {
  try {
    const url = new URL(baseUrl, window.location.href);
    for (const [k, v] of Object.entries(getAttribution())) {
      if (v && !url.searchParams.has(k)) url.searchParams.set(k, v);
    }
    return url.toString();
  } catch {
    return baseUrl;
  }
}

// ------------------------------------------------------------------ Tracking

export function trackEvent(event, data) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...(data || {}) });
}

function injectScript(id, src) {
  if (document.getElementById(id)) return;
  const s = document.createElement("script");
  s.id = id;
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

/** Load Meta Pixel and GTM / GA4, but only for IDs that are set in the config. Idempotent. */
export function loadFunnelTracking() {
  const pixelId = (F.META_PIXEL_ID || "").trim();
  if (pixelId && !window.fbq) {
    const fbq = function (...args) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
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

  const tagId = (F.GOOGLE_TAG_ID || "").trim();
  if (tagId && !document.getElementById("google-tag")) {
    window.dataLayer = window.dataLayer || [];
    if (tagId.startsWith("GTM-")) {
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

/** Runs once per funnel page load, like the funnel's root layout. */
export function initFunnelPage() {
  captureAttribution();
  loadFunnelTracking();
}

// ------------------------------------------------------------ In-app browsers

export function detectInAppBrowser() {
  const ua = navigator.userAgent || "";
  const os = /android/i.test(ua) ? "android" : /iphone|ipad|ipod/i.test(ua) ? "ios" : "other";
  if (/Instagram/i.test(ua)) return { name: "Instagram", os };
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i.test(ua)) return { name: "Facebook", os };
  if (/WhatsApp/i.test(ua)) return { name: "WhatsApp", os };
  if (/Snapchat/i.test(ua)) return { name: "Snapchat", os };
  if (/Telegram/i.test(ua) || window.TelegramWebview || window.TelegramWebviewProxy) return { name: "Telegram", os };
  return null;
}

export function externalBrowserUrl(app, href) {
  if (app.os === "android") {
    const url = new URL(href);
    const scheme = url.protocol.replace(":", "");
    return (
      `intent://${url.host}${url.pathname}${url.search}${url.hash}` +
      `#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`
    );
  }
  if (app.os === "ios" && app.name === "Instagram") return "instagram://extbrowser/?url=" + encodeURIComponent(href);
  return null;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const input = document.createElement("input");
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    input.remove();
  }
}

// -------------------------------------------------------------------- vCard

const vcardEscape = (v) => v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

export function downloadTeamVCard() {
  const lines = [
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
  const blob = new Blob([lines.join("\r\n")], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = F.TEAM_ORGANISATION.replace(/\s+/g, "-") + ".vcf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const whatsappUrl = () =>
  `https://wa.me/${F.WHATSAPP_NUMBER.replace(/\D/g, "")}?text=${encodeURIComponent(F.WHATSAPP_MESSAGE)}`;

/** "+919876543210" -> "+91 98765 43210" style display (best-effort). */
export function formatPhone(phone) {
  const m = phone.match(/^\+91(\d{5})(\d{5})$/);
  return m ? `+91 ${m[1]} ${m[2]}` : phone;
}
