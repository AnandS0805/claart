"""Generates the static CLAART pages (shared header/footer + per-page content)."""
import re, hashlib, html, pathlib, json

OUT = pathlib.Path(__file__).parent / "site"
ADDRESS = "Panchratna Complex, 3-4, Silvassa - Vapi Rd, Char Rasta, Imran Nagar, Vapi, Gujarat 396191"
MAPQ = "CLAART, Panchratna Complex, Silvassa - Vapi Rd, Char Rasta, Vapi, Gujarat 396191"
MAP_EMBED = "https://maps.google.com/maps?q=" + MAPQ.replace(" ", "%20").replace(",", "%2C") + "&z=16&output=embed"
MAP_LINK = "https://www.google.com/maps/search/?api=1&query=" + MAPQ.replace(" ", "+").replace(",", "%2C")

ICON = {
 "arrow": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
 "arrowL": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"/></svg>',
 "plus": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>',
 "ig": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>',
 "wa": '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.86 9.86 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24a8.24 8.24 0 0 1 8.24 8.25c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23a7.47 7.47 0 0 1-1.38-1.72c-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29Z"/></svg>',
 "phone": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
 "pin": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
}

# ---------- collections (copy describes, never claims specs) ----------
CATS = [
 dict(slug="kitchens", name="Modular Kitchens", short="Kitchens", img="kitchen-ivory", hero="kitchen-ivory", mhero="kitchen-hero", mpos="50% 60%",
      lead="Kitchens planned around how you cook — where things are kept, how you move between hob, sink and storage, and how the room should feel when the work is done.",
      body="Every CLAART kitchen starts with your room and your routine. We plan the layout, cabinet arrangement, worktop, lighting and appliance positions with you, then manufacture the units ourselves and install them in your home.",
      gallery=[("kitchen-elevation","A full kitchen wall — tall appliance unit, wall cabinets, chimney and drawers"),
               ("kitchen-sage","Sage-toned cabinetry with warm under-cabinet lighting",True),
               ("detail-drawer","Wide drawer with an organised cutlery insert"),
               ("detail-gola","Recessed handle profile on a matte front",True),
               ("detail-stone-edge","Stone worktop edge meeting a dark cabinet front")]),
 dict(slug="wardrobes", name="Wardrobes", short="Wardrobes", img="wardrobe-walkin", hero="wardrobe-walkin",
      lead="Wardrobes and dressing rooms with interiors planned around what you own — not the other way round.",
      body="We look at your wall, your ceiling height and the way you dress, then plan shutters, hanging space, shelves, drawers and accessories to suit. Every wardrobe is made in our own workshop and fitted by our team.",
      gallery=[("wardrobe-open","Open wardrobe — hanging, shelving and drawers behind full-height shutters"),
               ("wardrobe-organiser","Pull-out organiser and jewellery drawer"),
               ("wardrobe-sliding","Full-height wardrobe in a bedroom setting")]),
 dict(slug="bedrooms", name="Bedrooms", short="Bedrooms", img="bedroom-hero", hero="bedroom-hero",
      lead="Bedrooms designed as one composition — headboard wall, bedside units, storage and light working together.",
      body="We treat the bedroom as a single piece of design: panelling, bedside units, wardrobes and lighting planned together, made by us and installed as one finished room.",
      gallery=[("bedroom-nightstand","Floating bedside unit with a soft-lit drawer"),
               ("wardrobe-sliding","Bedroom wardrobe alongside the bed")]),
 dict(slug="bathroom-fittings", name="Bathroom Fittings", short="Bath Fittings", img="bath-fittings", hero="bath-fittings", mhero="bath-shower", mpos="55% 50%",
      lead="Premium mixers, showers and bathroom fittings, chosen to suit the stone, light and finish of your bathroom.",
      body="Visit the showroom to see and compare bathroom fittings in person. We help you choose fittings and finishes that work with your vanity, tiles and layout.",
      gallery=[("bath-shower","Walk-in shower with rain shower and hand shower"),
               ("bathroom-dark","Dark stone bathroom with brass shower fittings")]),
 dict(slug="vanities", name="Vanities", short="Vanities", img="bathroom-vanity", hero="bathroom-vanity",
      lead="Bathroom vanities designed to the wall they sit on — storage, basin, mirror and light planned together.",
      body="Each vanity is planned around your bathroom: its width, what needs to be stored, and how the basin and mirror sit with the light. We manufacture and install it ourselves.",
      gallery=[("bathroom-dark","Floating charcoal vanity with a back-lit mirror"),
               ("bath-shower","A vanity counter beside a glass shower partition")]),
 dict(slug="chimneys", name="Chimneys", short="Chimneys", img="chimney-island", hero="chimney-island", mhero="chimney-hob", mpos="64% 50%",
      lead="Kitchen chimneys chosen and placed as part of the kitchen design — over the hob, on the wall or above an island.",
      body="We help you pick a chimney that suits your hob, your kitchen layout and the look of your cabinets, and plan its position as part of the overall kitchen design.",
      gallery=[("chimney-hob","Wall-mounted chimney above a built-in hob"),
               ("kitchen-elevation","Chimney centred between wall units in a full kitchen run")]),
 dict(slug="tv-units", name="TV Units", short="TV Units", img="tv-wall", hero="tv-wall",
      lead="TV walls and media units that bring storage, display and light into one calm composition.",
      body="We design TV units around your living room — screen size, viewing distance, storage and display — then make the units ourselves and install them.",
      gallery=[("living-tv-unit","Slatted panel TV wall with open display shelving"),
               ("tv-wall","Floating media unit with lit display niches")]),
]

WA_DEFAULT = "Hi CLAART, I would like to know more about your interiors."

def header(active=""):
    def nav(href, label, key):
        cur = ' aria-current="page"' if key == active else ""
        return f'<li><a href="{href}"{cur}>{label}</a></li>'
    home = "" if active == "home" else "index.html"
    sub = "".join(f'<li><a href="{c["slug"]}.html">{c["name"]}</a></li>' for c in CATS)
    return f'''<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header" role="banner">
  <div class="wrap">
    <a class="brand" href="index.html" aria-label="CLAART home"><img src="assets/logo/claart-logo-white.webp" alt="claart — heart to heart" width="700" height="467"></a>
    <nav aria-label="Main"><ul class="nav-main">
      {nav(home + "#collections", "Collections", "collections")}
      {nav(home + "#details", "Details", "details")}
      {nav(home + "#craft", "Craft", "craft")}
      {nav(home + "#showroom", "Showroom", "showroom")}
      {nav("stories.html", "Testimonials", "stories")}
      {nav("contact.html", "Contact", "contact")}
    </ul></nav>
    <div class="header-actions">
      <a class="btn-c" data-wa="{WA_DEFAULT}" href="#">{ICON["wa"]}<span class="lbl">WhatsApp</span></a>
      <button class="menu-toggle" type="button" data-bs-toggle="offcanvas" data-bs-target="#menu" aria-controls="menu" aria-label="Open menu"><span></span></button>
    </div>
  </div>
</header>
<div class="offcanvas offcanvas-end menu" tabindex="-1" id="menu" aria-label="Menu">
  <div class="offcanvas-header"><img src="assets/logo/claart-logo-white.webp" alt="claart — heart to heart" width="110" height="73" style="width:96px;height:auto"><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close menu"></button></div>
  <div class="offcanvas-body">
    <ul class="menu-list">
      <li><a href="{"#top" if active == "home" else "index.html"}"{' aria-current="page"' if active == "home" else ""}>Home <span aria-hidden="true">→</span></a></li>
      <li><a href="{home}#collections">Collections <span aria-hidden="true">→</span></a><ul class="menu-sub">{sub}</ul></li>
      <li><a href="{home}#details">Details <span aria-hidden="true">→</span></a></li>
      <li><a href="{home}#craft">Craft <span aria-hidden="true">→</span></a></li>
      <li><a href="{home}#showroom">Showroom <span aria-hidden="true">→</span></a></li>
      <li><a href="stories.html">Testimonials <span aria-hidden="true">→</span></a></li>
      <li><a href="contact.html">Contact <span aria-hidden="true">→</span></a></li>
    </ul>
    <div class="btn-row" style="margin-top:28px"><a class="btn-c btn-c--solid" data-wa="{WA_DEFAULT}" href="#">{ICON["wa"]} WhatsApp</a><a class="btn-c" data-tel href="#">{ICON["phone"]} Call</a></div>
  </div>
</div>'''

def footer():
    cols = "".join(f'<li><a href="{c["slug"]}.html">{c["name"]}</a></li>' for c in CATS)
    return f'''<footer class="site-footer" role="contentinfo">
  <canvas class="dust" aria-hidden="true" data-dust="40"></canvas>
  <div class="f-cta">
    <img class="f-cta__bg" src="assets/img/living-tv-unit.webp" srcset="assets/img/living-tv-unit-sm.webp 800w, assets/img/living-tv-unit.webp 1600w" sizes="100vw" alt="" loading="lazy" decoding="async" data-parallax="7">
    <div class="wrap f-cta__inner">
      <div>
        <p class="eyebrow">The CLAART showroom</p>
        <h2 data-reveal="lines">Come, sit down. Let's plan your home <em>heart to heart.</em></h2>
      </div>
      <div class="f-card" data-reveal="fade">
        <span class="f-card__k">Visit us in Vapi</span>
        <address>{ADDRESS}</address>
        <div class="btn-row"><a class="btn-c btn-c--gold" href="{MAP_LINK}" target="_blank" rel="noopener">{ICON["pin"]} Get directions</a><a class="btn-c" data-wa="{WA_DEFAULT}" href="#">{ICON["wa"]} WhatsApp</a></div>
      </div>
    </div>
  </div>
  <div class="wrap">
    <div class="f-brand"><img src="assets/logo/claart-logo-white.webp" alt="claart — heart to heart" width="700" height="467"></div>
    <div class="f-grid">
      <div><h3>Collections</h3><ul class="f-links f-links--2">{cols}</ul></div>
      <div><h3>Explore</h3><ul class="f-links"><li><a href="index.html#collections">Collections</a></li><li><a href="index.html#details">Details</a></li><li><a href="index.html#craft">Craft</a></li><li><a href="index.html#showroom">Showroom</a></li><li><a href="stories.html">Testimonials</a></li><li><a href="contact.html">Contact</a></li></ul></div>
      <div><h3>Talk to us</h3><a class="f-phone" data-tel href="#"></a><ul class="f-links f-links--sm"><li><a data-wa="{WA_DEFAULT}" href="#">Chat on WhatsApp</a></li><li><a href="contact.html">Send an enquiry</a></li><li><a href="{MAP_LINK}" target="_blank" rel="noopener">Get directions</a></li><li><a href="https://www.instagram.com/claartindia/" target="_blank" rel="noopener">Instagram @claartindia</a></li></ul></div>
      <div><h3>Our promise</h3><ul class="f-promise"><li>Designed with you</li><li>Made in-house</li><li>Installed by our own team</li></ul></div>
    </div>
    <div class="f-mark" aria-hidden="true"><span></span><span></span></div>
    <div class="footer-bottom"><span class="fb-copy"><img class="fb-logo" src="assets/logo/claart-logo-white.webp" alt="claart — heart to heart" width="700" height="467"><span class="fb-rights">&copy; <span data-year></span> All rights reserved</span></span><span class="fb-note">Modular kitchens &amp; interiors &middot; Vapi, Gujarat</span><button class="to-top" type="button" data-top aria-label="Back to top"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 20V4M6 10l6-6 6 6"/></svg></button></div>
  </div>
</footer>
<a class="wa-float" data-wa="{WA_DEFAULT}" href="#" aria-label="Chat with CLAART on WhatsApp">{ICON["wa"]}</a>
<nav class="m-bar" aria-label="Quick contact"><a data-tel href="#">{ICON["phone"]}<span>Call</span></a><a class="m-bar__wa" data-wa="{WA_DEFAULT}" href="#">{ICON["wa"]}<span>WhatsApp</span></a><a href="{MAP_LINK}" target="_blank" rel="noopener">{ICON["pin"]}<span>Visit</span></a></nav>'''

def ver(path):
    """Adds a content hash to our own CSS/JS so browsers never run a stale copy."""
    return f"{path}?v={hashlib.md5((OUT / path).read_bytes()).hexdigest()[:8]}"

# ---------- SEO ----------
# Set this to the live address (no trailing slash), e.g. "https://www.example.com", then run build.py again.
# While it is empty, canonical links, social preview images and sitemap.xml are skipped (they need a real address).
SITE_URL = ""
BIZ = dict(name="CLAART", tagline="heart to heart", phone="+919687700895",
           street="Panchratna Complex, 3-4, Silvassa - Vapi Rd, Char Rasta, Imran Nagar",
           city="Vapi", region="Gujarat", postal="396191")
KEYWORDS = {
    "home": "claart, modular kitchen Vapi, interior designers Vapi, home interiors Vapi, wardrobe design Vapi, bedroom interiors, TV unit design, bathroom vanity, kitchen chimney, Vapi Gujarat",
    "stories": "claart client reviews, modular kitchen reviews Vapi, interior designer testimonials Vapi, customer video reviews, home interior client stories Vapi",
    "contact": "claart showroom Vapi, interior designer contact Vapi, modular kitchen showroom Vapi, Char Rasta Vapi",
}

def absu(path):
    return f"{SITE_URL}/{path}" if SITE_URL else ""

def seo_head(title, desc, path, kind, og):
    d, t = html.escape(desc, quote=True), html.escape(title, quote=True)
    out = [
        '<meta name="robots" content="index, follow, max-image-preview:large">',
        f'<meta name="keywords" content="{html.escape(KEYWORDS.get(kind, KEYWORDS["home"]), quote=True)}">',
        '<meta name="author" content="CLAART">',
        '<meta name="geo.region" content="IN-GJ"><meta name="geo.placename" content="Vapi">',
        '<meta property="og:site_name" content="CLAART"><meta property="og:locale" content="en_IN">',
        f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{t}"><meta name="twitter:description" content="{d}">',
    ]
    if SITE_URL:
        url = SITE_URL + "/" if path == "index.html" else absu(path)
        out.append(f'<link rel="canonical" href="{url}"><meta property="og:url" content="{url}">')
        out.append(f'<meta property="og:image" content="{absu("assets/og/" + og + ".jpg")}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:image" content="{absu("assets/og/" + og + ".jpg")}">')
    biz = {
        "@context": "https://schema.org", "@type": "HomeAndConstructionBusiness", "name": BIZ["name"],
        "description": "Modular kitchens, wardrobes, bedrooms, vanities, chimneys, TV units and bathroom fittings, designed, manufactured and installed in Vapi.",
        "slogan": BIZ["tagline"], "telephone": BIZ["phone"],
        "address": {"@type": "PostalAddress", "streetAddress": BIZ["street"], "addressLocality": BIZ["city"],
                    "addressRegion": BIZ["region"], "postalCode": BIZ["postal"], "addressCountry": "IN"},
        "hasMap": MAP_LINK, "sameAs": ["https://www.instagram.com/claartindia/"],
    }
    if SITE_URL:
        biz["url"] = SITE_URL + "/"
        biz["logo"] = absu("assets/logo/claart-logo-white.png")
        biz["image"] = absu("assets/og/home.jpg")
    graph = [biz]
    if SITE_URL and kind == "product":
        graph.append({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE_URL + "/"},
            {"@type": "ListItem", "position": 2, "name": title.split(" in Vapi")[0], "item": absu(path)}]})
    for g in graph:
        out.append('<script type="application/ld+json">' + json.dumps(g, ensure_ascii=False) + '</script>')
    return "\n".join(out)

def brandify(markup):
    """Sets the visible word CLAART in the logo's thin lowercase letterforms (text nodes only)."""
    out, skip = [], None
    for part in re.split(r"(<[^>]+>)", markup):
        if part.startswith("<"):
            m = re.match(r"<(/?)(script|style|title|textarea|iframe)(?=[\s>/])", part, re.I)
            if m:
                skip = None if m.group(1) else m.group(2).lower()
            out.append(part)
        else:
            out.append(part if skip else part.replace("CLAART", '<span class="wm">claart</span>'))
    return "".join(out)

def page(title, desc, body, active="", scripts=(), extra_head="", preload="", path="index.html", kind="home", og="home"):
    sc = "\n".join(f'<script src="{ver(s)}" defer></script>' for s in scripts)
    return brandify(f'''<!doctype html>
<html lang="en-IN" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#15170f">
{seo_head(title, desc, path, kind, og)}
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:type" content="website">
<link rel="icon" type="image/png" href="assets/logo/favicon.png">
<link rel="apple-touch-icon" href="assets/logo/apple-touch-icon.png">
<link rel="preload" href="assets/fonts/cormorant-300-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/manrope-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
{preload}
<link rel="stylesheet" href="{ver("css/bootstrap.min.css")}">
<link rel="stylesheet" href="{ver("css/lenis.css")}">
<link rel="stylesheet" href="{ver("css/main.css")}">
{extra_head}
</head>
<body>
{header(active)}
<main id="main">
{body}
</main>
{footer()}
<script src="{ver("js/vendor/bootstrap.bundle.min.js")}" defer></script>
<script src="{ver("js/vendor/gsap.min.js")}" defer></script>
<script src="{ver("js/vendor/ScrollTrigger.min.js")}" defer></script>
<script src="{ver("js/vendor/SplitText.min.js")}" defer></script>
<script src="{ver("js/vendor/lenis.min.js")}" defer></script>
<script src="{ver("js/main.js")}" defer></script>
{sc}
</body>
</html>
''')

def fig(name, alt, cls="", reveal="clip", parallax=None, tag=True, portrait=False, sizes="(min-width: 992px) 50vw, 100vw", eager=False):
    par = f' data-parallax="{parallax}"' if parallax else ""
    rv = f' data-reveal="{reveal}"' if reveal else ""
    t = '' if tag else ""
    pc = " is-portrait" if portrait else ""
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<figure class="fig{pc} {cls}"{rv}><img src="assets/img/{name}.webp" '
            f'srcset="assets/img/{name}-sm.webp 800w, assets/img/{name}.webp 1600w" sizes="{sizes}" '
            f'alt="{html.escape(alt)}" {load} decoding="async"{par}>{t}</figure>')

# =====================================================================
# HOME
# =====================================================================
HOTSPOTS = [
 dict(id="chimney", x=50, y=33, title="Chimney", img="chimney-hob",
      text="A wall-mounted chimney sits centred over the hob, framed by the wall units on either side. Chimneys are chosen with you as part of the kitchen design."),
 dict(id="glass", x=76, y=24, title="Glass-front wall units", img=None,
      text="Fluted glass shutters with lit shelves turn everyday glassware and crockery into display, while softening the run of solid cabinets."),
 dict(id="tall", x=9, y=52, title="Tall appliance unit", img=None,
      text="The oven is built into a full-height unit so appliances sit flush with the cabinetry instead of standing apart from it."),
 dict(id="stone", x=40, y=47, title="Worktop & backsplash", img="detail-stone-edge",
      text="A continuous stone surface running from the worktop up the wall gives the kitchen one calm, unbroken backdrop."),
 dict(id="handle", x=40, y=79, title="Handle profile", img="detail-gola",
      text="A slim recessed profile replaces individual handles, so the drawer fronts read as one clean, uninterrupted surface."),
 dict(id="drawers", x=57, y=88, title="Deep drawers", img="detail-drawer",
      text="Wide drawers in place of shelves bring everything into view from above — no reaching into the back of a cupboard."),
]

def home():
    cards = []
    for i, c in enumerate(CATS, 1):
        cards.append(f'''<a class="h-card" href="{c["slug"]}.html">
        <figure class="fig" data-tilt="7"><img src="assets/img/{c["img"]}-sm.webp" srcset="assets/img/{c["img"]}-sm.webp 800w, assets/img/{c["img"]}.webp 1600w" sizes="(min-width: 992px) 40vw, 80vw" alt="{c["name"]} — illustrative visual" loading="lazy" decoding="async"></figure>
        <div class="h-card__meta"><div><span class="h-card__num">{i:02d}</span><h3 class="h-card__title">{c["name"]}</h3></div><span class="h-card__go">Explore →</span></div></a>''')
    cards = "\n".join(cards)

    spots = "\n".join(
        f'<button class="hotspot" type="button" style="left:{h["x"]}%;top:{h["y"]}%" data-spot="{i}" aria-pressed="false" aria-label="{h["title"]}">{ICON["plus"]}</button>'
        for i, h in enumerate(HOTSPOTS))
    chips = "\n".join(f'<button class="chip" type="button" data-spot="{i}" aria-pressed="false">{h["title"]}</button>' for i, h in enumerate(HOTSPOTS))
    spot_json = json.dumps(HOTSPOTS)

    body = f'''
<div class="preloader" aria-hidden="true"><div class="preloader__inner"><img class="preloader__logo" src="assets/logo/claart-logo-white.webp" alt="" width="700" height="467"><div class="preloader__bar"><i></i></div><span class="preloader__count">0%</span></div></div>

<section class="m-hero" id="m-top" aria-label="Introduction">
  <div class="m-hero__ambient" aria-hidden="true"><img class="m-hero__amb is-on" src="assets/img/amb-kitchens.webp" alt="" width="64" height="43"><img class="m-hero__amb" src="assets/img/amb-wardrobes.webp" alt="" width="64" height="43"><img class="m-hero__amb" src="assets/img/amb-bedrooms.webp" alt="" width="64" height="43"><img class="m-hero__amb" src="assets/img/amb-baths.webp" alt="" width="64" height="43"></div>
  <div class="m-hero__stage" aria-live="off">
    <div class="m-hero__frame"><img class="m-hero__img is-on" src="assets/img/kitchen-hero-sm.webp" alt="Modular kitchen with a marble-topped island and sage cabinetry" width="800" height="533" fetchpriority="high" decoding="async"><img class="m-hero__img" src="assets/img/wardrobe-walkin-sm.webp" alt="Walk-in wardrobe with glass-fronted shelving and an island" width="800" height="533" loading="lazy" decoding="async"><img class="m-hero__img" src="assets/img/bedroom-hero-sm.webp" alt="Bedroom with a fluted timber headboard wall and cove lighting" width="800" height="533" loading="lazy" decoding="async"><img class="m-hero__img" src="assets/img/bathroom-vanity-sm.webp" alt="Bathroom vanity with a back-lit mirror and brass fittings" width="800" height="533" loading="lazy" decoding="async"><span class="m-hero__sheen" aria-hidden="true"></span></div>
    <div class="m-hero__dots" aria-hidden="true"><i class="is-on"></i><i></i><i></i><i></i></div>
  </div>
  <div class="wrap m-hero__in">
    <h1 class="m-hero__title">Interiors, made <em>heart to heart.</em></h1>
    <p class="m-hero__lead">Modular kitchens, wardrobes, bedrooms, bath and living, designed, manufactured and installed by CLAART in Vapi.</p>
    <a class="btn-c btn-c--solid m-hero__cta" href="#collections">Explore collections {ICON["arrow"]}</a>
    <ul class="m-hero__trio">
      <li><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 32 28 12l4 4-20 20H8v-4Z"/><path d="m24 16 4 4M6 8h14M6 13h9"/></svg><span>Designed<br>with you</span></li>
      <li><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 34V18l9 5v-5l9 5v-5l12 7v9H5Z"/><path d="M28 18V7h5v14"/></svg><span>Made<br>in-house</span></li>
      <li><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 4 7 9v10c0 8 5.5 13.5 13 17 7.5-3.500 13-9 13-17V9L20 4Z"/><path d="m14 20 4.500 4.500L27 15.500"/></svg><span>Installed<br>by us</span></li>
    </ul>
  </div>
</section>

<section class="hero" id="top" aria-label="Introduction">
  <div class="hero__media">
    <img src="assets/img/kitchen-hero.webp" srcset="assets/img/kitchen-hero-sm.webp 800w, assets/img/kitchen-hero.webp 1600w" sizes="100vw" alt="Modular kitchen with a marble-topped island, lit open shelving and sage cabinetry" fetchpriority="high">
    <canvas aria-hidden="true"></canvas>
  </div>
  <div class="hero__glow" aria-hidden="true"></div>
  <div class="hero__shade"></div>
  <div class="hero__lights" aria-hidden="true"></div>
  <canvas class="dust" aria-hidden="true" data-dust="70"></canvas>
  
  <div class="hero__content"><div class="wrap">
    <h1 class="display hero__title" aria-label="Interior design and modular kitchens in Vapi, made heart to heart."><span class="hero__ln" aria-hidden="true"><span><span class="rot"><span class="rot__w">Interiors</span><span class="rot__w">Kitchens</span><span class="rot__w">Wardrobes</span><span class="rot__w">Bedrooms</span><span class="rot__w">Vanities</span></span>, made</span></span><span class="hero__ln" aria-hidden="true"><span><em class="shimmer">heart to heart.</em></span></span></h1>
    <div class="hero__side" data-reveal="fade">
      <p class="lead-text">Modular kitchens, wardrobes, bedrooms, bath and living — designed, manufactured and installed by CLAART in Vapi.</p>
      <div class="btn-row"><a class="btn-c btn-c--solid" href="#collections">Explore collections {ICON["arrow"]}</a><a class="btn-c" href="#showroom">Visit showroom</a></div>
    </div>
  </div></div>
  <div class="hero__scroll" aria-hidden="true"><span class="mouse"><i></i></span>Scroll</div>
</section>

<div class="marquee" aria-hidden="true"><div class="marquee__track"><span>Bespoke design</span><i>◆</i><span>Made in-house</span><i>◆</i><span>Installed by our team</span><i>◆</i><span>Häfele fittings</span><i>◆</i><span>Vapi showroom</span><i>◆</i><span>Bespoke design</span><i>◆</i><span>Made in-house</span><i>◆</i><span>Installed by our team</span><i>◆</i><span>Häfele fittings</span><i>◆</i><span>Vapi showroom</span><i>◆</i></div></div>

<section class="intro" id="story" aria-labelledby="intro-title">
  <div class="intro__pin">
    <div class="intro__media">
      <img src="assets/img/bedroom-hero.webp" srcset="assets/img/bedroom-hero-sm.webp 800w, assets/img/bedroom-hero.webp 1600w" sizes="100vw" alt="Bedroom with a fluted timber headboard wall, warm cove lighting and pendant lamps" loading="lazy" decoding="async">
      
    </div>
    <h2 class="intro__title" id="intro-title"><span class="intro__l1">Designed around</span> <span class="intro__l2">the way <em>you live.</em></span></h2>
    <div class="intro__over">
      <div class="wrap">
        <p class="eyebrow">CLAART</p>
        <p class="intro__lead">Every kitchen, wardrobe and room is planned with you — then <em>built by us</em> and fitted in your home.</p>
        <img class="intro__tag" src="assets/logo/claart-tagline-white.webp" alt="heart to heart" width="700" height="131">
      </div>
    </div>
  </div>
  <div class="wrap intro__about">
    <div class="intro__head">
      <p class="eyebrow">Why CLAART</p>
      <h3 class="h-lg" data-reveal="lines">One team, from the first drawing to the final fitting.</h3>
      <p class="lead-text" data-reveal="fade">No hand-offs between a designer, a factory and a fitter you have never met. The people who plan your room are the people who make it and install it.</p>
      <a class="link-arrow" href="#craft">See how we work <span>→</span></a>
    </div>
    <ul class="values">
      <li data-reveal="fade"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M8 32 28 12l4 4-20 20H8v-4Z"/><path d="m24 16 4 4M6 8h14M6 13h9"/></svg><b>01</b><h4>Designed with you</h4><p>Layouts, finishes and details planned around your room and the way you use it.</p></li>
      <li data-reveal="fade" data-delay=".08"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M5 34V18l9 5v-5l9 5v-5l12 7v9H5Z"/><path d="M28 18V7h5v14M9 29h4M17 29h4M25 29h4"/></svg><b>02</b><h4>Made in-house</h4><p>Your units are manufactured in our own set-up, to the drawings we made together.</p></li>
      <li data-reveal="fade" data-delay=".16"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M24 6a8 8 0 0 0-7 11L6 28l6 6 11-11a8 8 0 0 0 11-7l-5 3-4-1-1-4 3-5a8 8 0 0 0-3-3Z"/></svg><b>03</b><h4>Installed by our team</h4><p>Fitted in your home by the same people who made it — not a third-party crew.</p></li>
      <li data-reveal="fade" data-delay=".24"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><rect x="7" y="6" width="26" height="28" rx="1.5"/><path d="M7 14h26M14 21h12M14 27h7"/><circle cx="12" cy="10" r=".8" fill="currentColor"/></svg><b>04</b><h4>Häfele products</h4><p>Quality hardware and fittings from Häfele — ask us about them at the showroom.</p></li>
    </ul>
  </div>
</section>

<section class="walk" id="walkthrough" aria-labelledby="walk-title">
  <div class="walk__pin">
    <div class="walk__scene">
      <div class="walk__glow"></div>
      <div class="walk__floor"></div>
      <div class="walk__room">
        <figure class="walk__frame" style="--x:-27vw;--z:-500px;--r:24deg"><div class="fig"><img src="assets/img/kitchen-sage-sm.webp" alt="Sage modular kitchen — illustrative visual" loading="lazy" decoding="async"></div><figcaption class="walk__plate"><span>01</span><b>Kitchens</b></figcaption></figure>
        <figure class="walk__frame" style="--x:27vw;--z:-1300px;--r:-24deg"><div class="fig"><img src="assets/img/wardrobe-walkin-sm.webp" alt="Walk-in wardrobe — illustrative visual" loading="lazy" decoding="async"></div><figcaption class="walk__plate"><span>02</span><b>Wardrobes</b></figcaption></figure>
        <figure class="walk__frame" style="--x:-27vw;--z:-2100px;--r:24deg"><div class="fig"><img src="assets/img/bedroom-nightstand-sm.webp" alt="Bedroom suite — illustrative visual" loading="lazy" decoding="async"></div><figcaption class="walk__plate"><span>03</span><b>Bedrooms</b></figcaption></figure>
        <figure class="walk__frame" style="--x:27vw;--z:-2900px;--r:-24deg"><div class="fig"><img src="assets/img/bathroom-dark-sm.webp" alt="Bath and vanity — illustrative visual" loading="lazy" decoding="async"></div><figcaption class="walk__plate"><span>04</span><b>Bath &amp; Vanities</b></figcaption></figure>
        <figure class="walk__frame walk__frame--end" style="--x:0vw;--z:-3900px;--r:0deg"><div class="fig"><img src="assets/img/living-tv-unit-sm.webp" alt="Living room TV wall — illustrative visual" loading="lazy" decoding="async"></div><figcaption class="walk__plate"><span>05</span><b>Living</b></figcaption></figure>
      </div>
    </div>
    <div class="walk__door walk__door--l"></div><div class="walk__door walk__door--r"></div>
    <div class="walk__intro"><p class="eyebrow">Step inside</p><h2 class="h-xl" id="walk-title">Walk through a CLAART home.</h2><p class="lead-text">Scroll to open the doors.</p></div>
    <div class="walk__hud" aria-hidden="true"><span class="walk__label">Entrance</span><span class="walk__bar"><i></i></span><span class="walk__count">00 / 05</span></div>
  </div>
</section>

<section class="collections" id="collections" aria-labelledby="coll-title">
  <div class="collections__head wrap sec-head">
    <p class="eyebrow">Collections</p>
    <h2 class="h-xl" id="coll-title" data-reveal="lines">Seven ways into a CLAART home.</h2>
  </div>
  <div class="h-track">
    <div class="h-intro"><div><p class="eyebrow">Collections</p><h2 class="h-xl">Seven ways into a CLAART home.</h2></div><p class="lead-text">From the kitchen to the bath — each one planned, made and installed by the same team.</p></div>
    {cards}
  </div>
  <div class="h-progress" aria-hidden="true"><i></i></div>
</section>

<section class="section section--paper anatomy" id="details" aria-labelledby="det-title">
  <div class="wrap">
    <div class="sec-head sec-head--split">
      <div><p class="eyebrow">Anatomy of a kitchen</p><h2 class="h-xl" id="det-title" data-reveal="lines">Every detail, considered.</h2></div>
      <p class="lead-text" data-reveal="fade">Tap a point on the kitchen to see how each part is thought through.</p>
    </div>
    <div class="anatomy__grid">
      <div>
        <div class="anatomy__stage" data-reveal="clip" data-3d>
          <img src="assets/img/kitchen-elevation.webp" srcset="assets/img/kitchen-elevation-sm.webp 800w, assets/img/kitchen-elevation.webp 1600w" sizes="(min-width: 1200px) 62vw, 100vw" alt="Front view of a full sage-green modular kitchen wall" loading="lazy" decoding="async">
          
          {spots}
        </div>
        <div class="spot-chips" role="group" aria-label="Kitchen details">{chips}</div>
      </div>
      <aside class="spot-panel" aria-live="polite">
        <div class="spot-panel__media" id="spot-media"></div>
        <div class="spot-panel__body">
          <span class="spot-panel__count" id="spot-count">01 / 06</span>
          <h3 class="h-lg" id="spot-title"></h3>
          <p class="muted" id="spot-text" style="margin:0"></p>
          <div class="spot-panel__nav">
            <button class="icon-btn" type="button" id="spot-prev" aria-label="Previous detail">{ICON["arrowL"]}</button>
            <button class="icon-btn" type="button" id="spot-next" aria-label="Next detail">{ICON["arrow"]}</button>
          </div>
        </div>
      </aside>
    </div>
  </div>
  <script type="application/json" id="spot-data">{spot_json}</script>
</section>

<section class="section moods" aria-labelledby="mood-title">
  <div class="wrap moods__grid">
    <div>
      <p class="eyebrow">Colour moods</p>
      <h2 class="h-xl" id="mood-title" data-reveal="lines">Choose the feeling first.</h2>
      <div class="mood-list" role="group" aria-label="Colour moods">
        <button class="mood-btn" type="button" data-mood="0" aria-pressed="true"><span class="mood-swatch" style="background:linear-gradient(135deg,#7d8a6f 50%,#b9874f 50%)"></span><span><strong>Sage &amp; oak</strong><small>Muted green fronts, warm wood, soft light</small></span></button>
        <button class="mood-btn" type="button" data-mood="1" aria-pressed="false"><span class="mood-swatch" style="background:linear-gradient(135deg,#ece4d6 50%,#c4a26c 50%)"></span><span><strong>Ivory &amp; brass</strong><small>Light fronts, stone, brass accents</small></span></button>
        <button class="mood-btn" type="button" data-mood="2" aria-pressed="false"><span class="mood-swatch" style="background:linear-gradient(135deg,#561f31 50%,#c4a26c 50%)"></span><span><strong>Burgundy &amp; gold</strong><small>Deep wine fronts, gold trims, cream stone</small></span></button>
      </div>
      <p class="muted" style="font-size:.9rem;margin:0">Illustrative colour moods. Final finishes, colours and hardware are chosen with you at our showroom.</p>
    </div>
    <div class="mood-stage" data-reveal="clip" data-3d>
      <img class="is-active" src="assets/img/mood-sage.webp" alt="Sage green kitchen with oak shelving" decoding="async">
      <img src="assets/img/mood-ivory-brass.webp" alt="Ivory kitchen with brass details and stone worktop" decoding="async" fetchpriority="low">
      <img src="assets/img/mood-wine.webp" alt="Burgundy kitchen with gold trims and a cream stone worktop" decoding="async" fetchpriority="low">
      
    </div>
  </div>
</section>

<section class="wseq" id="wardrobes-story" aria-labelledby="wseq-title">
  <div class="wrap wseq__inner">
    <div class="wseq__copy">
      <p class="eyebrow">Wardrobes</p>
      <h2 class="h-xl" id="wseq-title">Open it up.</h2>
      <p class="lead-text" style="margin-top:16px">What you see, what is behind it, and what makes it easy to use every day.</p>
      <ol class="wseq__steps">
        <li class="is-active"><b>01</b><div><strong>Shutters</strong><span>The face of the wardrobe — it sets the tone of the room.</span></div></li>
        <li><b>02</b><div><strong>Interiors</strong><span>Hanging, shelves and drawers planned around what you own.</span></div></li>
        <li><b>03</b><div><strong>Accessories</strong><span>Pull-outs and organisers for ties, belts, watches and jewellery.</span></div></li>
      </ol>
      <p style="margin-top:22px"><a class="link-arrow" href="wardrobes.html">Explore wardrobes <span>→</span></a></p>
    </div>
    <div class="wseq__stage">
      <figure class="wseq__layer fig"><img src="assets/img/wardrobe-sliding.webp" alt="Full-height wardrobe shutters in a bedroom" loading="lazy" decoding="async"></figure>
      <figure class="wseq__layer fig"><img src="assets/img/wardrobe-open.webp" alt="Wardrobe with shutters open showing hanging space, shelves and drawers" loading="lazy" decoding="async"></figure>
      <figure class="wseq__layer fig"><img src="assets/img/wardrobe-organiser.webp" alt="Close-up of a wardrobe pull-out organiser and jewellery drawer" loading="lazy" decoding="async"></figure>
    </div>
  </div>
</section>

<section class="section section--ink2" aria-labelledby="rooms-title">
  <div class="wrap">
    <div class="sec-head sec-head--split">
      <div><p class="eyebrow">Bath &amp; living</p><h2 class="h-xl" id="rooms-title" data-reveal="lines">Beyond the kitchen.</h2></div>
      <p class="lead-text" data-reveal="fade">Bathroom fittings, vanities and TV walls — chosen and planned with the same care as everything else.</p>
    </div>
    <div class="mosaic">
      <a class="mosaic__a" href="bathroom-fittings.html">{fig("bath-shower","Walk-in shower with brass rain shower and hand shower", parallax=6, cls="fig--parallax")}<div class="mosaic__cap"><h3>Bathroom fittings</h3><span>Explore →</span></div></a>
      <a class="mosaic__b" href="vanities.html">{fig("bathroom-dark","Floating charcoal vanity with back-lit mirror", parallax=6, cls="fig--parallax")}<div class="mosaic__cap"><h3>Vanities</h3><span>Explore →</span></div></a>
      <a class="mosaic__c" href="tv-units.html">{fig("living-tv-unit","TV wall with slatted wood panel and display shelving", parallax=6, cls="fig--parallax")}<div class="mosaic__cap"><h3>TV units</h3><span>Explore →</span></div></a>
    </div>
  </div>
</section>

<section class="section section--paper" id="craft" aria-labelledby="craft-title">
  <div class="wrap craft__grid">
    <div>
      <p class="eyebrow">Craft</p>
      <h2 class="h-xl" id="craft-title" data-reveal="lines">Made by us. Fitted by us.</h2>
      <p class="lead-text" style="margin-top:20px" data-reveal="fade">CLAART designs, manufactures and installs. The same team stays with your project from the first drawing to the final fitting.</p>
      <ul class="facts">
        <li data-reveal="fade"><b>01</b><div><strong>Designed with you</strong><span class="muted">Layouts, finishes and details planned around your room.</span></div></li>
        <li data-reveal="fade"><b>02</b><div><strong>Manufactured in-house</strong><span class="muted">Units are made in our own manufacturing set-up.</span></div></li>
        <li data-reveal="fade"><b>03</b><div><strong>Installed by our team</strong><span class="muted">Fitted in your home by the people who made it.</span></div></li>
        <li data-reveal="fade"><b>04</b><div><strong>Häfele products</strong><span class="muted">We also supply Häfele products — ask us at the showroom.</span></div></li>
      </ul>
    </div>
    <div class="craft__pics">
      {fig("process-factory","Panel being cut on a CNC machine in a furniture workshop", parallax=6, cls="fig--parallax", sizes="(min-width: 992px) 25vw, 50vw")}
      {fig("process-install","Fitter adjusting a cabinet hinge during installation", parallax=6, cls="fig--parallax", sizes="(min-width: 992px) 25vw, 50vw")}
    </div>
  </div>
</section>

<section class="section materials" aria-labelledby="mat-title">
  <div class="wrap materials__grid">
    <figure class="fig materials__img" data-reveal="clip" data-tilt="5"><img src="assets/img/materials-flatlay.webp" srcset="assets/img/materials-flatlay-sm.webp 800w, assets/img/materials-flatlay.webp 1600w" sizes="(min-width: 992px) 50vw, 100vw" alt="Flat-lay of stone, wood and brass finish samples" loading="lazy" decoding="async"></figure>
    <div>
      <p class="eyebrow">Materials &amp; finishes</p>
      <h2 class="h-xl" id="mat-title" data-reveal="lines">Touch it before you choose it.</h2>
      <p class="lead-text" style="margin-top:20px" data-reveal="fade">Stone, timber, glass and brass — see and feel every finish at our showroom, and pick them with our designers in person.</p>
      <ul class="mat-list">
        <li data-reveal="fade"><span>Stone &amp; marble</span><i></i><em>Worktops, backsplashes, vanities</em></li>
        <li data-reveal="fade"><span>Timber &amp; veneer</span><i></i><em>Shutters, panels, TV walls</em></li>
        <li data-reveal="fade"><span>Fluted glass</span><i></i><em>Display units, wardrobe fronts</em></li>
        <li data-reveal="fade"><span>Brass &amp; steel</span><i></i><em>Profiles, fittings, accents</em></li>
      </ul>
    </div>
  </div>
</section>

<section class="consult" aria-labelledby="cons-title">
  <canvas class="dust" aria-hidden="true" data-dust="45"></canvas>
  <div class="wrap consult__inner">
    <p class="eyebrow">Private consultation</p>
    <h2 class="h-xl" id="cons-title" data-reveal="lines">Let us design your home, heart to heart.</h2>
    <p class="lead-text" data-reveal="fade">Book a one-to-one visit with our design team. Bring your plan, your photos, your ideas.</p>
    <div class="btn-row"><a class="btn-c btn-c--gold" data-wa="Hi CLAART, I would like to book a private design consultation." href="#">Book a consultation</a><a class="btn-c" href="contact.html">Send an enquiry</a></div>
  </div>
</section>

<section class="section process" aria-labelledby="proc-title">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow">How we work</p><h2 class="h-xl" id="proc-title" data-reveal="lines">From visit to fitting.</h2></div>
    <div style="position:relative"><span class="process__line" aria-hidden="true"><i></i></span>
    <ol class="process__list">
      <li data-reveal="fade"><b>01</b><h3>Visit</h3><p>Meet us at the showroom with your measurements, floor plan or photos.</p></li>
      <li data-reveal="fade" data-delay=".1"><b>02</b><h3>Design</h3><p>We plan the layout, finishes and details with you.</p></li>
      <li data-reveal="fade" data-delay=".2"><b>03</b><h3>Make</h3><p>Your units are manufactured in-house.</p></li>
      <li data-reveal="fade" data-delay=".3"><b>04</b><h3>Install</h3><p>Our team fits everything in your home.</p></li>
    </ol></div>
  </div>
</section>

<section class="section section--paper" id="showroom" aria-labelledby="show-title">
  <div class="wrap showroom__grid">
    <div>
      <p class="eyebrow">Showroom</p>
      <h2 class="h-xl" id="show-title" data-reveal="lines">Come and see it in person.</h2>
      <ul class="contact-lines">
        <li><span>Address</span><address>{ADDRESS}</address></li>
        <li><span>Phone</span><a data-tel href="#"></a></li>
        <li><span>WhatsApp</span><a data-wa="{WA_DEFAULT}" href="#">Chat with us</a></li>
      </ul>
      <div class="btn-row">
        <a class="btn-c btn-c--solid" href="{MAP_LINK}" target="_blank" rel="noopener">{ICON["pin"]} Get directions</a>
        <a class="btn-c" data-tel href="#">{ICON["phone"]} Call</a>
      </div>
    </div>
    <div class="map-frame">
      <div class="map-load"><a class="link-arrow" href="{MAP_LINK}" target="_blank" rel="noopener">Open in Google Maps <span>→</span></a></div>
      <iframe title="Map showing the CLAART showroom in Panchratna Complex, Vapi" src="{MAP_EMBED}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
    </div>
  </div>
</section>
'''
    return page("claart – heart to heart | Modular Kitchen & Interiors in Vapi",
                "CLAART designs, makes and installs modular kitchens, wardrobes, bedrooms, vanities and TV units in Vapi. Visit our showroom at Char Rasta or message us on WhatsApp.",
                body, active="home", path="index.html", kind="home", og="home", scripts=("js/depth.js", "js/home.js"),
                preload='<link rel="preload" as="image" href="assets/img/kitchen-hero.webp" imagesrcset="assets/img/kitchen-hero-sm.webp 800w, assets/img/kitchen-hero.webp 1600w" imagesizes="100vw">')

# =====================================================================
# PRODUCT PAGES
# =====================================================================
def product(i, c):
    items = []
    for j, g in enumerate(c["gallery"]):
        name, cap = g[0], g[1]
        portrait = len(g) > 2 and g[2]
        sizes = "100vw" if j == 0 else "(min-width: 768px) 50vw, 100vw"
        items.append(f'<button class="g-item" type="button" data-lb="{j}" data-src="assets/img/{name}.webp" data-cap="{html.escape(cap)}" aria-label="Open image: {html.escape(cap)}">'
                     f'{fig(name, cap, reveal="clip", portrait=portrait and j != 0, sizes=sizes)}<span class="cap">{html.escape(cap)}</span></button>')
    gal = "\n".join(items)
    others = [CATS[(i + k) % len(CATS)] for k in (1, 2, 3)]
    nxt = "\n".join(f'<a href="{o["slug"]}.html">{fig(o["img"], o["name"], reveal="clip", sizes="(min-width:768px) 33vw, 100vw")}<h3>{o["name"]} →</h3></a>' for o in others)
    wa = f"Hi CLAART, I am interested in {c['name']}. Please share more details."
    mh = (f'<picture><source media="(max-width:767px)" srcset="assets/img/{c["mhero"]}-sm.webp 800w, assets/img/{c["mhero"]}.webp 1600w" sizes="100vw">' if c.get("mhero") else "")
    mc = "</picture>" if c.get("mhero") else ""
    mp = f' style="--mp:{c["mpos"]}"' if c.get("mpos") else ""
    body = f'''
<section class="p-hero" aria-labelledby="p-title">
  <figure class="fig"{mp}>{mh}<img src="assets/img/{c["hero"]}.webp" srcset="assets/img/{c["hero"]}-sm.webp 800w, assets/img/{c["hero"]}.webp 1600w" sizes="100vw" alt="{c["name"]} — illustrative visual" fetchpriority="high" data-parallax="8">{mc}</figure>
  <div class="p-hero__shade"></div>
  
  <div class="p-hero__content"><div class="wrap">
    <ol class="crumbs"><li><a href="index.html">Home</a></li><li><a href="index.html#collections">Collections</a></li><li aria-current="page">{c["short"]}</li></ol>
    <p class="eyebrow">Collection {i+1:02d} / {len(CATS):02d}</p>
    <h1 class="display" id="p-title" data-reveal="lines" data-now>{c["name"]}</h1>
  </div></div>
</section>

<section class="section section--ink2">
  <div class="wrap p-intro">
    <h2 class="h-lg" data-reveal="lines">{c["lead"]}</h2>
    <div data-reveal="fade"><p class="lead-text">{c["body"]}</p>
      <div class="btn-row" style="margin-top:28px"><a class="btn-c btn-c--solid" data-wa="{html.escape(wa)}" href="#">{ICON["wa"]} Enquire on WhatsApp</a><a class="btn-c" data-tel href="#">{ICON["phone"]} Call</a></div>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="g-title">
  <div class="wrap">
    <div class="sec-head sec-head--split"><div><p class="eyebrow">Gallery</p><h2 class="h-xl" id="g-title" data-reveal="lines">A closer look.</h2></div><p class="lead-text" data-reveal="fade">Illustrative visuals. Tap any image to view it larger.</p></div>
    <div class="gallery">{gal}</div>
  </div>
</section>

<section class="section section--ink2" aria-labelledby="plan-title">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow">Before you visit</p><h2 class="h-xl" id="plan-title" data-reveal="lines">Bring these along.</h2></div>
    <ul class="plan-list">
      <li data-reveal="fade"><b>01</b><h3>Measurements</h3><p>Room or wall dimensions, even rough ones, help us start planning.</p></li>
      <li data-reveal="fade" data-delay=".1"><b>02</b><h3>Floor plan &amp; photos</h3><p>A plan of the space and a few photos of it as it is today.</p></li>
      <li data-reveal="fade" data-delay=".2"><b>03</b><h3>References</h3><p>Pictures of spaces you like — colours, materials or details.</p></li>
    </ul>
  </div>
</section>

<section class="section section--paper">
  <div class="wrap cta-band">
    <div><p class="eyebrow">Showroom · Vapi</p><h2 class="h-xl" data-reveal="lines">Let’s plan your {c["short"].lower()}.</h2><p class="lead-text" style="margin-top:14px">{ADDRESS}</p></div>
    <div class="btn-row"><a class="btn-c btn-c--solid" data-wa="{html.escape(wa)}" href="#">{ICON["wa"]} WhatsApp us</a><a class="btn-c" href="{MAP_LINK}" target="_blank" rel="noopener">{ICON["pin"]} Directions</a></div>
  </div>
</section>

<section class="section" aria-labelledby="more-title">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow">More collections</p><h2 class="h-lg" id="more-title">Keep exploring.</h2></div>
    <div class="next-coll">{nxt}</div>
  </div>
</section>

<div class="modal fade lightbox" id="lightbox" tabindex="-1" aria-label="Image viewer" aria-hidden="true">
  <div class="modal-dialog modal-xl modal-dialog-centered"><div class="modal-content">
    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close image viewer"></button>
    <div class="modal-body"><img id="lb-img" alt=""></div>
    <div class="lb-bar"><p class="lb-cap" id="lb-cap"></p><div class="btn-row"><button class="icon-btn" type="button" id="lb-prev" aria-label="Previous image">{ICON["arrowL"]}</button><button class="icon-btn" type="button" id="lb-next" aria-label="Next image">{ICON["arrow"]}</button></div></div>
  </div></div>
</div>
'''
    return page(f"{c['name']} in Vapi, Gujarat | CLAART",
                f"{c['name']} in Vapi by CLAART, designed, made and installed by one team. Visit our Char Rasta showroom or message us on WhatsApp for a design consultation.",
                body, active="collections", scripts=("js/product.js",), path=f"{c['slug']}.html", kind="product", og=c["slug"],
                preload=f'<link rel="preload" as="image" href="assets/img/{c["hero"]}.webp" imagesrcset="assets/img/{c["hero"]}-sm.webp 800w, assets/img/{c["hero"]}.webp 1600w" imagesizes="100vw">')

# =====================================================================
# CONTACT
# =====================================================================
def contact():
    chips = "".join(
        f'<label class="chip-opt"><input type="radio" name="interest" value="{c["name"]}" required><span>{c["name"]}</span></label>'
        for c in CATS)
    chips += '<label class="chip-opt"><input type="radio" name="interest" value="Complete home interiors" required><span>Complete home</span></label>'
    body = f'''
<section class="c-hero">
  <img class="c-hero__bg" src="assets/img/living-tv-unit.webp" alt="" decoding="async" data-parallax="7">
  <div class="c-hero__shade"></div>
  <div class="wrap c-hero__in">
    <p class="eyebrow">Contact</p>
    <h1 class="display" data-reveal="lines" data-now>Let’s talk about your <em>home.</em></h1>
    <p class="c-hero__lead">Call, message or walk into the showroom. Tell us a little about your space and we will take it from there.</p>
    <div class="c-acts">
      <a class="c-act" data-tel href="#"><i>{ICON["phone"]}</i><small>Call us</small><b></b><em>{ICON["arrow"]}</em></a>
      <a class="c-act" data-wa="{WA_DEFAULT}" href="#"><i>{ICON["wa"]}</i><small>WhatsApp</small><b>Chat with us</b><em>{ICON["arrow"]}</em></a>
      <a class="c-act" href="{MAP_LINK}" target="_blank" rel="noopener"><i>{ICON["pin"]}</i><small>Visit showroom</small><b>Get directions</b><em>{ICON["arrow"]}</em></a>
    </div>
  </div>
</section>
<section class="section section--paper c-main">
  <div class="wrap c-grid">
    <aside class="c-side">
      <div class="c-visit">
        <p class="eyebrow">The showroom</p>
        <address>{ADDRESS}</address>
        <a class="link-arrow" href="{MAP_LINK}" target="_blank" rel="noopener">Open in Google Maps <span>→</span></a>
      </div>
      <div class="map-frame c-map"><div class="map-load"><a class="link-arrow" href="{MAP_LINK}" target="_blank" rel="noopener">Open in Google Maps <span>→</span></a></div><iframe title="Map showing the CLAART showroom in Panchratna Complex, Vapi" src="{MAP_EMBED}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
    </aside>
    <div class="c-card">
      <div class="c-card__top">
        <h2 class="h-md">Tell us about your home</h2>
        <div class="form-prog" aria-hidden="true"><i></i></div>
        <p class="form-prog__t"><span id="prog-n">0</span> of 3 required details</p>
      </div>
      <form class="form-c row g-4" id="enquiry" novalidate>
        <div class="col-md-6 fld"><label class="form-label" for="f-name">Name *</label><input class="form-control" id="f-name" name="name" autocomplete="name" placeholder="Your full name" required minlength="2"><div class="invalid-feedback">Please enter your name.</div></div>
        <div class="col-md-6 fld"><label class="form-label" for="f-phone">Phone *</label><input class="form-control" id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="98765 43210" required pattern="(\\+91 ?|0)?[6-9][0-9]{{4}} ?[0-9]{{5}}"><div class="invalid-feedback">Please enter a valid 10-digit Indian mobile number.</div></div>
        <div class="col-md-6 fld"><label class="form-label" for="f-email">Email</label><input class="form-control" id="f-email" name="email" type="email" autocomplete="email" placeholder="Optional"><div class="invalid-feedback">Please enter a valid email address.</div></div>
        <div class="col-md-6 fld"><label class="form-label" for="f-city">City / area</label><input class="form-control" id="f-city" name="city" autocomplete="address-level2" placeholder="Vapi, Daman, Silvassa…"></div>
        <div class="col-12 fld"><span class="form-label" id="int-l">I’m interested in *</span><div class="chips" role="radiogroup" aria-labelledby="int-l">{chips}</div><div class="chips-err">Please choose what you’re interested in.</div></div>
        <div class="col-12 fld"><label class="form-label" for="f-msg">Message</label><textarea class="form-control" id="f-msg" name="message" rows="4" maxlength="1000" placeholder="Rooms, timeline, budget — whatever helps us prepare."></textarea><span class="count"><span id="msg-n">0</span>/1000</span></div>
        <div class="col-12 d-flex flex-wrap gap-3 align-items-center"><button class="btn-c btn-c--solid" type="submit">Check &amp; continue {ICON["arrow"]}</button><span class="form-note">* Required</span></div>
      </form>
      <div class="form-result" id="form-result" hidden tabindex="-1">
        <svg class="tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 14-16"/></svg>
        <h2 class="h-md" style="margin:0">Your details look good.</h2>
        <p style="margin:0">Online form submission is not connected yet, so <strong>nothing has been sent</strong>. Tap below to send the same details to us on WhatsApp, or call us.</p>
        <div class="btn-row"><a class="btn-c btn-c--solid" id="form-wa" data-wa="{WA_DEFAULT}" href="#" target="_blank" rel="noopener">{ICON["wa"]} Send on WhatsApp</a><a class="btn-c" data-tel href="#">{ICON["phone"]} Call</a><button class="btn-c" type="button" id="form-edit">Edit details</button></div>
      </div>
    </div>
  </div>
</section>
'''
    return page("Contact CLAART | Showroom, Call & WhatsApp in Vapi",
                "Visit the CLAART showroom at Panchratna Complex, Char Rasta, Vapi 396191. Call 096877 00895 or message us on WhatsApp to book a design consultation.",
                body, active="contact", scripts=("js/contact.js",), path="contact.html", kind="contact", og="home")

# =====================================================================
# CLIENT STORIES (video testimonials)
# =====================================================================
STORIES = [
    dict(id="family", short="Family residence", title="A family’s experience", tag="Client testimonial", dur="1:28", secs=88),
    dict(id="kitchen-tour", short="Kitchen guide", title="Inside a claart kitchen", tag="Product guide", dur="1:00", secs=60),
]
WALKS = [
    dict(id="living", title="Living room design", tag="Interior walkthrough", dur="0:37", secs=37),
    dict(id="kitchen", title="Modular kitchen design", tag="Kitchens", dur="0:49", secs=49),
    dict(id="room", title="Bedroom &amp; bath design", tag="Bedrooms", dur="0:28", secs=28),
    dict(id="wardrobe", title="Wardrobe &amp; lounge design", tag="Wardrobes", dur="0:30", secs=30),
]
INSTA = "https://www.instagram.com/claartindia/"

def stories():
    play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>'
    s0 = STORIES[0]
    items = "".join(f'''
        <li><button class="s-item{' is-on' if i == 0 else ''}" type="button" data-story data-src="assets/video/{s["id"]}.mp4" data-poster="assets/video/{s["id"]}.webp" data-prev="assets/video/{s["id"]}-hd.mp4" data-title="{s["title"]}" data-tag="{s["tag"]}" data-dur="{s["dur"]}" aria-label="Play: {s["title"]}">
          <img src="assets/video/{s["id"]}.webp" alt="" width="576" height="1024" loading="lazy" decoding="async">
          <span class="s-item__t"><small>0{i + 1} &middot; {s["tag"]}</small><b>{s["title"]}</b></span>
          <span class="s-item__s">{s["short"]}</span>
          <span class="s-item__d">{s["dur"]}</span>
        </button></li>''' for i, s in enumerate(STORIES))
    reels = "".join(f'''
        <li class="reel-li"><button class="reel" type="button" data-reel="{i}" data-src="assets/video/{w["id"]}.mp4" data-title="{w["title"]}" aria-label="Watch: {w["title"]}">
          <img src="assets/video/{w["id"]}.webp" alt="" width="576" height="1024" loading="lazy" decoding="async">
          <video class="reel__prev" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true" data-src="assets/video/{w["id"]}-hd.mp4"></video>
          <span class="reel__bar" aria-hidden="true"><i></i></span>
          <span class="reel__play">{play}</span>
          <span class="reel__d">{w["dur"]}</span>
          <span class="reel__t"><small>{w["tag"]}</small><b>{w["title"]}</b></span>
        </button></li>''' for i, w in enumerate(WALKS))
    body = f'''
<section class="c-hero s-hero">
  <img class="c-hero__bg" src="assets/img/living-tv-unit.webp" alt="" decoding="async" data-parallax="7">
  <div class="c-hero__shade"></div>
  <div class="wrap c-hero__in">
    <p class="eyebrow">Client testimonials</p>
    <h1 class="display" data-reveal="lines" data-now>In their words, <em>in their homes.</em></h1>
    <p class="c-hero__lead">Real families, filmed in the homes we designed, made and installed. Watch them tell it, then walk through the work yourself.</p>
    <ul class="s-trust"><li>Verified clients</li><li>Filmed on site</li><li>With consent</li></ul>
  </div>
</section>

<section class="section s-feature">
  <div class="wrap s-grid">
    <div class="s-stage" data-reveal="fade">
      <div class="s-ambient" aria-hidden="true"></div>
      <div class="s-player" data-player>
        <div class="s-seg" aria-hidden="true">{"".join('<i></i>' for _ in STORIES)}</div>
        <video class="s-prev" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true" data-src="assets/video/{s0["id"]}-hd.mp4" poster="assets/video/{s0["id"]}.webp"></video>
        <video class="s-video" playsinline preload="none" poster="assets/video/{s0["id"]}.webp" src="assets/video/{s0["id"]}.mp4" aria-label="{s0["title"]}"></video>
        <button class="s-play" type="button" aria-label="Play video">{play}<span>Watch testimonial</span></button>
      </div>
    </div>
    <div class="s-info">
      <p class="eyebrow">Client testimonials</p>
      <h2 class="h-lg" data-reveal="lines">Hear it, then <em>see it.</em></h2>
      <p class="lead-text s-lead">A client’s own words, and a guided look at how a claart kitchen works. Select one to watch with sound.</p>
      <div class="s-now" aria-live="polite">
        <span class="s-now__n"><b data-now-n>01</b><i>/ 0{len(STORIES)}</i></span>
        <h3 class="s-now__t" data-now-t>{s0["title"]}</h3>
        <p class="s-now__m"><span data-now-tag>{s0["tag"]}</span><span class="s-now__dot"></span><span data-now-dur>{s0["dur"]}</span></p>
        <div class="s-now__nav"><button class="icon-btn" type="button" data-prev aria-label="Previous story">{ICON["arrowL"]}</button><button class="icon-btn" type="button" data-next aria-label="Next story">{ICON["arrow"]}</button></div>
      </div>
      <ol class="s-list" style="--n:{len(STORIES)}">{items}
      </ol>
    </div>
  </div>
</section>

<section class="section section--paper s-walk">
  <div class="wrap">
    <div class="sec-head s-walk__head">
      <p class="eyebrow">Project walkthroughs</p>
      <h2 class="h-lg" data-reveal="lines">See the detail, <em>up close.</em></h2>
      <p class="lead-text s-walk__lead">Finished kitchens, bedrooms and wardrobes, filmed on site. Tap any card to watch.</p>
    </div>
    <ul class="reels" style="--n:{len(WALKS)}">{reels}
    </ul>
  </div>
</section>

<section class="s-insta">
  <div class="wrap s-insta__in">
    <div class="s-insta__txt">
      <p class="eyebrow">Follow our work</p>
      <h2 class="h-lg" data-reveal="lines">See more of our projects <em>on Instagram.</em></h2>
      <p class="lead-text">New installations, site visits and finished homes, posted every week. Visit our Instagram profile to see what we are building now.</p>
      <a class="s-insta__cta" href="{INSTA}" target="_blank" rel="noopener" aria-label="Visit CLAART on Instagram (opens in a new tab)"><i>{ICON["ig"]}</i><span>Visit our Instagram profile</span><b>@claartindia</b><em>{ICON["arrow"]}</em></a>
    </div>
    <a class="s-insta__fan" href="{INSTA}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">
      {"".join(f'<img src="assets/video/{w["id"]}.webp" alt="" width="576" height="1024" loading="lazy" decoding="async">' for w in WALKS[-3:])}
      <span class="s-insta__badge">{ICON["ig"]}</span>
    </a>
  </div>
</section>

<section class="section s-cta">
  <div class="wrap s-cta__in">
    <p class="eyebrow">Your home next</p>
    <h2 class="h-lg" data-reveal="lines">Let’s plan yours, <em>heart to heart.</em></h2>
    <p class="lead-text">Visit the showroom, see the finishes and talk it through with our team. No pressure, just a good conversation.</p>
    <div class="btn-row"><a class="btn-c btn-c--gold" data-wa="Hi CLAART, I watched the client stories and would like to book a design consultation." href="#">{ICON["wa"]} Book a consultation</a><a class="btn-c" href="contact.html">Send an enquiry</a></div>
  </div>
</section>

<div class="modal fade lightbox vlb" id="vmodal" tabindex="-1" aria-label="Video viewer" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered"><div class="modal-content">
    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close video"></button>
    <div class="modal-body"><video id="vm-video" playsinline controls preload="none"></video></div>
    <div class="lb-bar"><p class="lb-cap" id="vm-cap"></p><div class="btn-row"><button class="icon-btn" type="button" id="vm-prev" aria-label="Previous video">{ICON["arrowL"]}</button><button class="icon-btn" type="button" id="vm-next" aria-label="Next video">{ICON["arrow"]}</button></div></div>
  </div></div>
</div>
'''
    extra = ""
    if SITE_URL:
        vids = [{"@context": "https://schema.org", "@type": "VideoObject", "name": "CLAART client story: " + html.unescape(v["title"]),
                 "description": "A CLAART client talks about their home interiors in Vapi.", "thumbnailUrl": absu(f'assets/video/{v["id"]}.webp'),
                 "contentUrl": absu(f'assets/video/{v["id"]}.mp4'), "duration": f'PT{v["secs"]}S'} for v in STORIES + WALKS]
        extra = '<script type="application/ld+json">' + json.dumps(vids, ensure_ascii=False) + '</script>'
    return page("Client Testimonials & Video Reviews | CLAART Interiors, Vapi",
                "Watch real CLAART clients talk about their homes in Vapi. Video reviews and walkthroughs of modular kitchens, wardrobes and full-home interiors.",
                body, active="stories", scripts=("js/stories.js",), path="stories.html", kind="stories", og="home", extra_head=extra)

if __name__ == "__main__":
    (OUT / "index.html").write_text(home(), encoding="utf-8")
    for i, c in enumerate(CATS):
        (OUT / f'{c["slug"]}.html').write_text(product(i, c), encoding="utf-8")
    (OUT / "contact.html").write_text(contact(), encoding="utf-8")
    (OUT / "stories.html").write_text(stories(), encoding="utf-8")
    pages = ["index.html"] + [f'{c["slug"]}.html' for c in CATS] + ["stories.html", "contact.html"]
    (OUT / "robots.txt").write_text("User-agent: *\nAllow: /\n" + (f"Sitemap: {SITE_URL}/sitemap.xml\n" if SITE_URL else ""), encoding="utf-8")
    if SITE_URL:
        import datetime
        day = datetime.date.today().isoformat()
        rows = "".join(f"<url><loc>{SITE_URL + '/' if pg == 'index.html' else absu(pg)}</loc><lastmod>{day}</lastmod></url>" for pg in pages)
        (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + rows + "</urlset>", encoding="utf-8")
    print("built", len(CATS) + 3, "pages")
