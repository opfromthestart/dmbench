#!/usr/bin/env python3
"""Concatenate src/*.js (sorted by filename) into the shell -> ../index.html."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, 'src')

shell = open(os.path.join(SRC, 'shell.html')).read()
files = sorted(f for f in os.listdir(SRC) if f.endswith('.js'))
parts = []
for f in files:
    parts.append('// ===== %s =====\n' % f + open(os.path.join(SRC, f)).read())
js = '\n'.join(parts)
out = shell.replace('/*__GAME_JS__*/', js)
with open(os.path.join(ROOT, 'index.html'), 'w') as fh:
    fh.write(out)
print('built index.html: %.1f KB from %d files: %s' % (len(out) / 1024, len(files), ', '.join(files)))
