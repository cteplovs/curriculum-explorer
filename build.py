#!/usr/bin/env python3
"""Build/extract curriculum explorer HTML files.

    python build.py           — build all    (src/ → *.html)
    python build.py extract   — extract all  (*.html → src/)
    python build.py da        — build da_curriculum_explorer.html only
    python build.py umsi      — build umsi_curriculum_explorer.html only
"""

import re, sys
from pathlib import Path

ROOT = Path(__file__).parent
SRC  = ROOT / 'src'

TARGETS = {
    'da':   ROOT / 'da_curriculum_explorer.html',
    'umsi': ROOT / 'umsi_curriculum_explorer.html',
}


def build_one(name):
    src  = SRC / name
    html = (src / 'index.html').read_text()
    css  = (src / 'styles.css').read_text().strip()
    # data and app are stored without stripping so their boundary whitespace
    # is preserved exactly — just concatenate them directly.
    data = (src / 'data.js').read_text()
    app  = (src / 'app.js').read_text()

    html = html.replace(
        '<link rel="stylesheet" href="styles.css">',
        f'<style>\n{css}\n</style>',
    )
    combined = f'<script>\n{data}{app}\n</script>'
    html = re.sub(
        r'<script src="data\.js"></script>\s*\n\s*<script src="app\.js"></script>',
        lambda _: combined,
        html,
    )
    TARGETS[name].write_text(html)
    print(f'Built {TARGETS[name].name}')


def extract_one(name):
    src = SRC / name
    src.mkdir(parents=True, exist_ok=True)
    html = TARGETS[name].read_text()

    # ── CSS ──
    m = re.search(r'<style>(.*?)</style>', html, re.DOTALL)
    if not m:
        raise ValueError(f'No <style> block found in {TARGETS[name]}')
    css = m.group(1).strip()
    (src / 'styles.css').write_text(css + '\n')

    # ── Script: split data from app at the first `let activeFilter` ──
    m = re.search(r'<script>(.*?)</script>', html, re.DOTALL)
    if not m:
        raise ValueError(f'No <script> block found in {TARGETS[name]}')
    script = m.group(1).strip()
    split_marker = 'let activeFilter'
    idx = script.index(split_marker)
    # Preserve exact whitespace at the boundary so round-trip is lossless.
    (src / 'data.js').write_text(script[:idx])
    (src / 'app.js').write_text(script[idx:])

    # ── Shell HTML: replace inline blocks with file references ──
    shell = re.sub(
        r'<style>.*?</style>',
        '<link rel="stylesheet" href="styles.css">',
        html, flags=re.DOTALL,
    )
    shell = re.sub(
        r'<script>.*?</script>',
        '<script src="data.js"></script>\n<script src="app.js"></script>',
        shell, flags=re.DOTALL,
    )
    (src / 'index.html').write_text(shell)
    print(f'Extracted {TARGETS[name].name} → src/{name}/')


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'build'
    names = list(TARGETS)
    if cmd == 'extract':
        for n in names:
            extract_one(n)
    elif cmd in TARGETS:
        build_one(cmd)
    else:
        for n in names:
            build_one(n)


if __name__ == '__main__':
    main()
