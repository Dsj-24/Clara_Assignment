const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');
const fs = require('fs');

async function f() {
  const d = new Uint8Array(fs.readFileSync('Clara AI - Assignment.pdf'));
  const doc = await pdfjsLib.getDocument({ data: d }).promise;
  const links = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i);
    const a = await p.getAnnotations();
    a.forEach(an => { if (an.url) links.push(an.url); });
  }
  fs.writeFileSync('links.txt', links.join('\n'), 'utf8');
  console.log('Done: ' + links.length + ' links saved');
}
f();
