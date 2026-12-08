"""Build /free-training/ and /thank-you-call/ on the real shankark.com page shell.

The shell (head, header, footer, theme CSS/JS) is taken unchanged from a mirrored page
(status-report/index.html). Only the page's own content block is replaced with a mount point
for the funnel scripts in assets/funnel/. Re-run after mirror.py refreshes the site:

    python -I _tools/build_funnel_pages.py
"""
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SHELL = os.path.join(ROOT, "status-report", "index.html")

PAGES = {
    "free-training": {
        "title": "Free Training - Shankar K",
        "description": "Watch Shankar K's free training, then book a free strategy call about your financial plan.",
        "robots": "index, follow",
        "mount": "sk-free-training",
        "scripts": ["https://player.vimeo.com/api/player.js", "../assets/funnel/free-training.js"],
    },
    "thank-you-call": {
        "title": "Your Call Is Confirmed - Shankar K",
        "description": "Your strategy call with Shankar K is confirmed.",
        "robots": "noindex, nofollow",
        "mount": "sk-thank-you",
        "scripts": ["../assets/funnel/thank-you.js"],
    },
}


def sub_once(pattern, repl, text, flags=0):
    new, n = re.subn(pattern, repl, text, count=1, flags=flags)
    if n != 1:
        sys.exit(f"Shell changed: pattern not found: {pattern[:70]}")
    return new


def build(slug, cfg, shell):
    html = shell
    t = cfg["title"]
    html = sub_once(r"<title>.*?</title>", f"<title>{t}</title>", html)
    html = sub_once(r"<meta name='robots' content='[^']*' />", f"<meta name='robots' content='{cfg['robots']}' />", html)
    html = sub_once(r'<meta property="og:title" content="[^"]*" />', f'<meta property="og:title" content="{t}" />', html)
    html = html.replace("../status-report/index.html", f"../{slug}/index.html")
    # Page-specific bits of the shell: its Yoast schema and its own Elementor CSS.
    html = sub_once(r'<script type="application/ld\+json" class="yoast-schema-graph">.*?</script>\s*', "", html, re.S)
    html = sub_once(r"<link rel='stylesheet' id='elementor-post-1246-css'[^>]*>\s*", "", html)
    html = sub_once(
        r"(<title>)",
        f'<meta name="description" content="{cfg["description"]}" />\n\t\\1',
        html,
    )
    html = sub_once(r"</head>", '<link rel="stylesheet" id="sk-funnel-css" href="../assets/funnel/funnel.css" media="all" />\n</head>', html)
    html = html.replace("page-id-1246", f"page-{slug}")

    # Replace the page's content area (between the header and the site footer).
    content = (
        '<div id="content" class="site-content">\n'
        f'\t\t<main id="main" class="site-main sk-funnel"><div id="{cfg["mount"]}"></div></main>\n'
        "\t</div><!-- #content -->"
    )
    html = sub_once(r'<div id="content" class="site-content">.*?</div><!-- #content -->', content.replace("\\", r"\\"), html, re.S)

    scripts = ["../assets/funnel/config.js", "../assets/funnel/icons.js", "../assets/funnel/core.js"]
    scripts[0:0] = [s for s in cfg["scripts"] if s.startswith("http")]
    scripts += [s for s in cfg["scripts"] if not s.startswith("http")]
    tags = "".join(f'<script src="{s}"></script>\n' for s in scripts)
    html = sub_once(r"</body>", tags + "</body>", html)

    out = os.path.join(ROOT, slug, "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8", newline="") as f:
        f.write(html)
    print("wrote", os.path.relpath(out, ROOT))


MENU_SLUG = "free-training"
MENU_LABEL = "Free Training"
# The "Contact" item, in both the desktop and the mobile menu; the new item goes in front of it.
CONTACT_LI = re.compile(r'<li(?: id="menu-item-638")? class="menu-item[^"]*menu-item-638"><a href="(\.\./|)contact/index\.html"')


def add_menu_item(path):
    """Add "Free Training" before "Contact" in a page's menus. Safe to run more than once."""
    with open(path, encoding="utf-8") as f:
        html = f.read()
    if f'>{MENU_LABEL}</a></li>' in html:
        return False

    def insert(m):
        prefix = m.group(1)
        item = (
            f'<li class="menu-item menu-item-type-custom menu-item-object-custom menu-item-sk-free-training">'
            f'<a href="{prefix}{MENU_SLUG}/index.html" class="menu-link">{MENU_LABEL}</a></li>\n'
        )
        return item + m.group(0)

    html, n = CONTACT_LI.subn(insert, html)
    if not n:
        return False
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(html)
    return True


# Links written as "/call", "/Call" or "/service" rely on WordPress redirects on the live site.
# A static host has no such redirects, so point them straight at the page files.
ROOT_LINKS = {"call": "call", "service": "services", "services": "services"}
ROOT_LINK_RE = re.compile(r'href="/([A-Za-z-]+)/?"')


def fix_root_links(path, prefix):
    with open(path, encoding="utf-8") as f:
        html = f.read()

    def repl(m):
        target = ROOT_LINKS.get(m.group(1).lower())
        return f'href="{prefix}{target}/index.html"' if target else m.group(0)

    new = ROOT_LINK_RE.sub(repl, html)
    if new != html:
        with open(path, "w", encoding="utf-8", newline="") as f:
            f.write(new)
        return True
    return False


def mark_current(slug):
    """Highlight the page's own menu item, the way WordPress marks the current page."""
    path = os.path.join(ROOT, slug, "index.html")
    with open(path, encoding="utf-8") as f:
        html = f.read()
    html = html.replace(
        f'menu-item-sk-{slug}"><a href="../{slug}/index.html" class="menu-link">',
        f'menu-item-sk-{slug} current-menu-item current_page_item"><a href="../{slug}/index.html" aria-current="page" class="menu-link">',
    )
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(html)


if __name__ == "__main__":
    # 1. Menu item on every mirrored page (the funnel pages get it from the shell).
    for name in sorted(os.listdir(ROOT)):
        page = os.path.join(ROOT, name, "index.html") if name not in PAGES else None
        if name.startswith(("_", ".")) or not page or not os.path.isfile(page):
            continue
        if add_menu_item(page):
            print("menu:", name)
    if add_menu_item(os.path.join(ROOT, "index.html")):
        print("menu: home")

    # 2. Funnel pages on the (now updated) shell.
    with open(SHELL, encoding="utf-8") as f:
        shell = f.read()
    for slug, cfg in PAGES.items():
        build(slug, cfg, shell)
    mark_current(MENU_SLUG)

    # 3. Root-relative links ("/call") -> relative file links, on every page.
    for name in [""] + sorted(os.listdir(ROOT)):
        page = os.path.join(ROOT, name, "index.html")
        if name.startswith(("_", ".")) or not os.path.isfile(page):
            continue
        if fix_root_links(page, "../" if name else ""):
            print("links:", name or "home")
