"""Make an exact offline copy of shankark.com.

Downloads every page, plus every stylesheet, script, font and image those pages use,
from the live site, keeping the original folder layout (wp-content/, wp-includes/).
Links are rewritten to relative paths, so the copy opens from disk or any static server.

Usage:  python -I _tools/mirror.py [output_dir]
"""
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request

SITE = "https://shankark.com"
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
PAGES = ["", "services", "media", "sebi-disclosures", "contact", "call",
         "privacy-policy", "testimonials", "status-report", "grievance-escalation"]
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36"}

HOST = r"(?:https?:)?//(?:www\.)?shankark\.com"
ASSET_RE = re.compile(HOST + r"/((?:wp-content|wp-includes)/[^\"'\s()<>\\,]+)")
ASSET_ESC_RE = re.compile(r"https?:\\/\\/(?:www\.)?shankark\.com\\/((?:wp-content|wp-includes)\\/[^\"'\s]*)")
PAGE_RE = re.compile(HOST + r"/(" + "|".join(p for p in PAGES if p) + r")?/?(?=[\"'#])")
CSS_URL_RE = re.compile(r"url\(\s*(['\"]?)([^'\")]+)\1\s*\)")
CSS_IMPORT_RE = re.compile(r"@import\s+(['\"])([^'\"]+)\1")

done = {}
failed = []


def fetch(url):
    # curl rather than urllib: it follows the system's proxy/DNS setup reliably on Windows
    # retries cover the intermittent DNS failures seen on this network; 404s fail at once
    for attempt in range(6):
        r = subprocess.run(["curl", "-sSfL", "--max-time", "60", "-A", UA["User-Agent"], url],
                           capture_output=True)
        if r.returncode == 0:
            return r.stdout
        if r.returncode == 22:
            break
        time.sleep(2 + attempt * 3)
    raise RuntimeError(r.stderr.decode(errors="replace").strip())


def local_path(path):
    """wp-content/a/b.css?ver=1 -> wp-content/a/b.css"""
    path = urllib.parse.unquote(path.split("?")[0].split("#")[0])
    return path


def save_asset(path):
    """Download SITE/path once; return local relative path (or None on failure)."""
    rel = local_path(path)
    if rel in done:
        return done[rel]
    done[rel] = rel
    url = SITE + "/" + path.replace("&#038;", "&").replace("&amp;", "&")
    dest = os.path.join(OUT, rel)
    if os.path.exists(dest) and not rel.endswith(".css"):
        return rel  # already downloaded on an earlier run
    try:
        data = fetch(url)
    except Exception as e:  # noqa: BLE001
        failed.append((url, str(e)))
        print("  FAIL", url, e)
        return rel
    dest = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if rel.endswith(".css"):
        data = process_css(data.decode("utf-8", "replace"), rel).encode("utf-8")
    with open(dest, "wb") as f:
        f.write(data)
    print("  got", rel)
    return rel


def rel_from(file_rel, target_rel):
    return os.path.relpath(target_rel, os.path.dirname(file_rel) or ".").replace("\\", "/")


def process_css(css, css_rel):
    base = SITE + "/" + css_rel

    def handle(u):
        if u.startswith("data:") or u.startswith("#"):
            return None
        absu = urllib.parse.urljoin(base, u)
        m = re.match(HOST + r"/(.*)$", absu)
        if not m:
            return None  # external (e.g. Google Fonts) stays as is
        target = save_asset(m.group(1))
        frag = "#" + u.split("#", 1)[1] if "#" in u else ""
        return rel_from(css_rel, target) + frag

    def url_sub(m):
        new = handle(m.group(2).strip())
        return m.group(0) if new is None else "url(" + m.group(1) + new + m.group(1) + ")"

    def imp_sub(m):
        new = handle(m.group(2).strip())
        return m.group(0) if new is None else "@import " + m.group(1) + new + m.group(1)

    css = CSS_IMPORT_RE.sub(imp_sub, css)
    return CSS_URL_RE.sub(url_sub, css)


STRIP = [
    re.compile(r"<script[^>]*stats\.wp\.com[^>]*>\s*</script>\s*", re.I),
    re.compile(r"<script[^>]*id=['\"]jetpack-stats-js-before['\"][^>]*>.*?</script>\s*", re.I | re.S),
    re.compile(r"<link[^>]+rel=['\"](?:https://api\.w\.org/|EditURI|shortlink|alternate|pingback|dns-prefetch)['\"][^>]*>\s*", re.I),
]


def process_page(slug):
    url = SITE + "/" + (slug + "/" if slug else "")
    print("PAGE", url)
    html = fetch(url).decode("utf-8", "replace")
    page_rel = (slug + "/" if slug else "") + "index.html"
    prefix = "../" if slug else ""

    for rx in STRIP:
        html = rx.sub("", html)

    html = ASSET_RE.sub(lambda m: prefix + save_asset(m.group(1)), html)
    html = ASSET_ESC_RE.sub(
        lambda m: (prefix + (save_asset(m.group(1).replace("\\/", "/")) if not m.group(1).endswith("\\/")
                             else m.group(1).replace("\\/", "/"))).replace("/", "\\/"),
        html)

    def page_sub(m):
        target = m.group(1)
        return prefix + (target + "/" if target else "") + "index.html"
    html = PAGE_RE.sub(page_sub, html)

    dest = os.path.join(OUT, page_rel)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "w", encoding="utf-8", newline="") as f:
        f.write(html)


if __name__ == "__main__":
    for p in PAGES:
        process_page(p)
    print("\nAssets:", len(done), " Failed:", len(failed))
    for u, e in failed:
        print("  ", u, e)
