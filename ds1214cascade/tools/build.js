// Concatenate src/* (sorted) into the single-file deliverable index.html.
'use strict';
const fs = require('fs');
const path = require('path');
const srcDir = path.join(__dirname, '..', 'src');
const out = path.join(__dirname, '..', 'index.html');
const files = fs.readdirSync(srcDir).filter(f => !f.startsWith('.')).sort();
let html = '';
for (const f of files) {
  html += fs.readFileSync(path.join(srcDir, f), 'utf8');
}
fs.writeFileSync(out, html);
console.log('built', out, (html.length / 1024).toFixed(1) + ' KB from', files.join(', '));
