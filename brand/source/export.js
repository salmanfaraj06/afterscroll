const fs=require('fs'),vm=require('vm');
const L=vm.runInNewContext(fs.readFileSync(__dirname+'/final.js','utf8')+'\n;({OFF})',{Math});
const r2=(s)=>s.replace(/-?\d+\.\d{3,}/g,(n)=>String(+(+n).toFixed(2)));
const MARK=L.OFF(120,32), SMALL=L.OFF(120,38,36,false,false);
const out=process.argv[2];
const doc=(body,bg,rx=0,label='Afterscroll')=>r2(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${label}">${bg?`<rect width="200" height="200"${rx?` rx="${rx}"`:''} fill="${bg}"/>`:''}${body}</svg>\n`);
const I='#141011',P='#f3efe6',T='#ff4a1c',Y='#ffd23f';
fs.writeFileSync(out+'/favicon.svg',doc(SMALL(I,Y,T),T,44));
fs.writeFileSync(out+'/brand/afterscroll-mark-ink.svg',doc(MARK(I,I,P),P));
fs.writeFileSync(out+'/brand/afterscroll-mark-paper.svg',doc(MARK(P,P,I),I));
fs.writeFileSync(out+'/brand/afterscroll-mark-2026.svg',doc(MARK(I,Y,T),T));
// inline body for the site (ring=currentColor, bow + gap from CSS vars)
fs.writeFileSync(__dirname+'/inline.txt',r2(MARK('currentColor','var(--mark-bow, currentColor)','var(--mark-gap, #f3efe6)')));
console.log('ok');
