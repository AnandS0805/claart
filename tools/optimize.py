"""CLAART — shrink the site's CSS and JS. Run: python tools/optimize.py   (then: python build.py)

Readable sources live in _src/ . This script writes the smaller files that the website actually loads:
  * css/bootstrap.min.css  = Bootstrap with every rule the pages never use removed (PurgeCSS)
  * css/main.css, css/lenis.css, js/*.js (our own scripts) = minified (esbuild)
Always edit the files in _src/, never the output in site/.  Needs Node.js (uses npx).
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "_src")
SITE = os.path.join(ROOT, "site")
NPX = "npx.cmd" if os.name == "nt" else "npx"


def run(args):
    r = subprocess.run([NPX, "--yes"] + args, capture_output=True, text=True, cwd=ROOT)
    if r.returncode:
        sys.exit((r.stderr or r.stdout)[:600])
    return r.stdout


def size(p):
    return os.path.getsize(p)


# 1) Bootstrap: keep only what the pages (and the scripts that add classes later) can use
# (PurgeCSS writes its result under <output>/<path of the css file>, so we use relative paths and copy it out)
CONFIG = """module.exports = {
  content: ["site/*.html", "_src/js/*.js", "site/js/vendor/bootstrap.bundle.min.js"],
  css: ["_src/css/bootstrap.min.css"],
  output: "_purged/",
  safelist: { standard: ['show', 'showing', 'hiding', 'fade', 'collapsing', 'modal-open', 'html', 'body'],
              greedy: [/modal/, /offcanvas/, /backdrop/, /btn-close/, /collapse/, /fade/, /visually-hidden/, /focus-ring/] },
  variables: false, keyframes: false, fontFace: false
};
"""
cfgpath = os.path.join(ROOT, "_purgecss.config.cjs")
purged_dir = os.path.join(ROOT, "_purged")
os.makedirs(os.path.join(purged_dir, "_src", "css"), exist_ok=True)
with open(cfgpath, "w") as f:
    f.write(CONFIG)
try:
    run(["purgecss@6.0.0", "--config", cfgpath])
    bs = os.path.join(SITE, "css", "bootstrap.min.css")
    shutil.copyfile(os.path.join(purged_dir, "_src", "css", "bootstrap.min.css"), bs)
finally:
    os.remove(cfgpath)
    shutil.rmtree(purged_dir, ignore_errors=True)
print("bootstrap.min.css", size(os.path.join(SRC, "css", "bootstrap.min.css")) // 1024, "KB ->", size(bs) // 1024, "KB")

# 2) our own CSS and JS: minify
for rel, kind in [("css/main.css", "css"), ("css/lenis.css", "css")] + [("js/" + n, "js") for n in sorted(os.listdir(os.path.join(SRC, "js")))]:
    src = os.path.join(SRC, rel)
    out = os.path.join(SITE, rel)
    run(["esbuild@0.28.2", src, "--minify", "--legal-comments=none", "--outfile=" + out] + (["--target=es2018"] if kind == "js" else []))
    print(rel, size(src) // 1024, "KB ->", size(out) // 1024, "KB")
