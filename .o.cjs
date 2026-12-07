
const fs = require('fs');
const s = fs.readFileSync('D:/Document/siyuan/data/themes/Rem Craft Dev/theme.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const re = /([^{}]*)\{([^{}]*)\}/g;
let m, n = 0;
while ((m = re.exec(s))) {
  if (!/item--focus/.test(m[1])) continue;
  if (!/outline/.test(m[2])) continue;
  n++;
  console.log('SEL:', m[1].trim().slice(0, 200));
  console.log('  BODY:', m[2].replace(/\s+/g,' ').slice(0, 200));
}
console.log('rules:', n);
