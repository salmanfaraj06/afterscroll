const fs=require('fs'),vm=require('vm'),D=__dirname;
const L=vm.runInNewContext(fs.readFileSync(D+'/final.js','utf8')+'\n;({OFF})',{Math});
const r2=(s)=>s.replace(/-?\d+\.\d{3,}/g,(n)=>String(+(+n).toFixed(2)));
const MARK=(a,b,c)=>r2(L.OFF(120,32)(a,b,c)), SMALL=(a,b,c)=>r2(L.OFF(120,38,36,false,false)(a,b,c));
const I='#141011',P='#f3efe6',T='#ff4a1c',Y='#ffd23f',C='#2233ff';
const OUT='/Users/salmanfaraj/Documents/GitHub/InstaWrapped/afterscroll/brand/social-pack-2026/';
const man=[]; let n=0;
const svgDoc=(body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${body}</svg>\n`;
// transparent mark: ring and bow cut out with masks, so the gaps are truly empty
const tMark=(ring,bow,id='a',mk=MARK)=>`<defs><mask id="${id}r" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><rect width="200" height="200" fill="#000"/>${mk('#fff','#000','#000')}</mask><mask id="${id}b" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><rect width="200" height="200" fill="#000"/>${mk('#000','#fff','#000')}</mask></defs><rect width="200" height="200" fill="${ring}" mask="url(#${id}r)"/><rect width="200" height="200" fill="${bow}" mask="url(#${id}b)"/>`;
const css=`<style>@font-face{font-family:Arch;src:url(../archivo.woff2) format('woff2');font-weight:100 900;font-stretch:62% 125%}@font-face{font-family:Inst;src:url(../inst.woff2) format('woff2');font-weight:400 700}
*{box-sizing:border-box}body{margin:0;font-family:Inst,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.H{font-family:Arch;font-weight:900;font-stretch:64%;text-transform:uppercase;line-height:.86;letter-spacing:-.01em;margin:0}
.wm{font-family:Arch;font-weight:850;letter-spacing:-.065em;line-height:1;white-space:nowrap}
.k{font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin:0}
p{margin:0}</style>`;
const html=(w,h,bg,inner,t=false)=>`<!doctype html><html><head><meta charset="utf-8">${css}</head><body style="width:${w}px;height:${h}px;overflow:hidden;background:${t?'transparent':bg}">${inner}</body></html>`;
const add=(out,w,h,doc,t=false)=>{const f=`p${String(++n).padStart(2,'0')}.html`;fs.writeFileSync(D+'/pack/'+f,doc);man.push([f,w,h,OUT+out,t?'t':'']);};
const S=(body,px,extra='')=>`<svg viewBox="0 0 200 200" width="${px}" height="${px}" style="display:block;flex:none;${extra}">${body}</svg>`;
const wm=(px,col,dot)=>`<span class="wm" style="font-size:${px}px;color:${col}">afterscroll<span style="display:inline-block;width:${(px*.17).toFixed(1)}px;height:${(px*.17).toFixed(1)}px;border-radius:50%;background:${dot};margin-left:${(px*.03).toFixed(1)}px"></span></span>`;
const lock=(px,ring,bow,id)=>`<div style="display:flex;align-items:center;gap:${Math.round(px*.26)}px">${S(tMark(ring,bow,id),Math.round(px*1.3))}${wm(px,ring,bow===ring?T:bow)}</div>`;

// ---------- 01 logo ----------
fs.mkdirSync(OUT+'01-logo',{recursive:true});
const files={ 'mark-ink.svg':tMark(I,I,'i'), 'mark-paper.svg':tMark(P,P,'p'), 'mark-2026-ink-yolk.svg':tMark(I,Y,'y'), 'mark-2026-ink-tomato.svg':tMark(I,T,'t'),
 'mark-small-ink.svg':tMark(I,I,'s',SMALL), 'app-icon-2026.svg':`<rect width="200" height="200" fill="${T}"/>${MARK(I,Y,T)}`, 'app-icon-permanent.svg':`<rect width="200" height="200" fill="${P}"/>${MARK(I,I,P)}` };
for(const [f,b] of Object.entries(files)) fs.writeFileSync(OUT+'01-logo/'+f,svgDoc(b));
add('01-logo/mark-ink-2000.png',2000,2000,html(2000,2000,'',S(tMark(I,I,'i'),2000),true),true);
add('01-logo/mark-paper-2000.png',2000,2000,html(2000,2000,'',S(tMark(P,P,'p'),2000),true),true);
add('01-logo/mark-2026-2000.png',2000,2000,html(2000,2000,'',S(tMark(I,Y,'y'),2000),true),true);
const LK=(ring,bow,id)=>`<div style="padding:60px 80px;display:inline-block">${lock(220,ring,bow,id)}</div>`;
add('01-logo/lockup-ink.png',2000,520,html(2000,520,'',LK(I,I,'a'),true),true);
add('01-logo/lockup-paper.png',2000,520,html(2000,520,'',LK(P,P,'b'),true),true);
add('01-logo/lockup-2026-on-tomato.png',2000,520,html(2000,520,T,LK(I,Y,'c')));

// ---------- 02 profile ----------
add('02-profile-picture/profile-2026-1080.png',1080,1080,html(1080,1080,T,S(`<rect width="200" height="200" fill="${T}"/>${MARK(I,Y,T)}`,1080)));
add('02-profile-picture/profile-permanent-1080.png',1080,1080,html(1080,1080,P,S(`<rect width="200" height="200" fill="${P}"/>${MARK(I,I,P)}`,1080)));
add('02-profile-picture/profile-dark-1080.png',1080,1080,html(1080,1080,I,S(`<rect width="200" height="200" fill="${I}"/>${MARK(P,Y,I)}`,1080)));

// ---------- 03 highlights ----------
const G={
 'afterscroll':MARK(I,Y,T),
 'how':`<path d="M74 52 150 100 74 148Z" fill="${I}" stroke="${I}" stroke-width="22" stroke-linejoin="round"/>`,
 'cards':`<rect x="46" y="48" width="74" height="120" rx="14" fill="${I}" transform="rotate(-12 83 108)"/><rect x="86" y="36" width="74" height="120" rx="14" fill="${I}" stroke="${T}" stroke-width="12" paint-order="stroke" transform="rotate(8 123 96)"/>`,
 'types':`<path d="M58 54h62l36 46-36 46H58a14 14 0 0 1-14-14V68a14 14 0 0 1 14-14z" fill="${I}"/><circle cx="118" cy="100" r="12" fill="${T}"/>`,
 'privacy':`<path d="M74 96V76a26 26 0 0 1 52 0v20" fill="none" stroke="${I}" stroke-width="18"/><rect x="52" y="92" width="96" height="76" rx="16" fill="${I}"/><circle cx="100" cy="122" r="11" fill="${T}"/><rect x="95" y="126" width="10" height="22" rx="4" fill="${T}"/>`,
 'faq':`<text x="100" y="158" text-anchor="middle" font-family="Arch" font-weight="900" font-size="190" font-stretch="80%" fill="${I}">?</text>`,
};
let hi=0; for(const [k,g] of Object.entries(G)){ hi++;
 add(`03-story-highlights/${hi}-${k}.png`,1080,1920,html(1080,1920,T,`<div style="width:1080px;height:1920px;display:flex;align-items:center;justify-content:center">${S(g,k==='afterscroll'?720:560)}</div>`)); }

// ---------- 04 first post carousel (1080x1350) ----------
const foot=(fg,i,dot)=>`<div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:30px;color:${fg}"><div style="display:flex;align-items:center;gap:16px">${S(tMark(fg,dot,'f'+i,SMALL),54)}afterscroll.pages.dev</div><span>${i} / 5</span></div>`;
const slide=(bg,fg,inner,i,dot)=>html(1080,1350,bg,`<div style="width:1080px;height:1350px;background:${bg};color:${fg};padding:84px 84px 70px;display:flex;flex-direction:column"><div style="flex:1;display:flex;flex-direction:column;padding-bottom:64px">${inner}</div>${foot(fg,i,dot)}</div>`);
add('04-first-post/1-cover.png',1080,1350,slide(T,I,`
<div style="display:flex;flex-direction:column;gap:36px;flex:1">
${S(MARK(I,Y,T),230,'margin-left:-18px')}
<h1 class="H" style="font-size:172px">Your<br>Instagram<br>year, <span style="color:${Y}">wrapped.</span></h1>
<p style="font-size:42px;font-weight:600;line-height:1.25;max-width:820px">Free. Runs on your phone.<br>Nothing gets uploaded.</p>
<p class="k" style="font-size:28px;margin-top:auto">Swipe →</p></div>`,1,Y));
add('04-first-post/2-why.png',1080,1350,slide(P,I,`
<p class="k" style="font-size:30px;color:${T}">Spotify made yours.</p>
<h1 class="H" style="font-size:212px;margin-top:30px">Instagram<br>never did.</h1>
<p style="font-size:56px;line-height:1.25;margin-top:auto;max-width:900px">Instagram has no Wrapped built from what you actually did. Afterscroll makes one from the data export Instagram already lets you download.</p>`,2,T));
const items=['Your 2 a.m. hour','The chat that took over your inbox','How old you text','Your Instagram personality type','A poster of your whole year'];
add('04-first-post/3-inside.png',1080,1350,slide(C,'#fff',`
<p class="k" style="font-size:30px;color:${Y}">What you get</p>
<h1 class="H" style="font-size:176px;margin-top:30px">Up to <span style="color:${Y}">23</span><br>story cards</h1>
<div style="margin-top:auto;display:flex;flex-direction:column">${items.map((t)=>`<p style="font-size:50px;font-weight:600;padding:26px 0;border-top:3px solid #ffffff55">${t}</p>`).join('')}</div>`,3,Y));
const steps=[['Get your data','In Instagram: Settings and activity → Accounts Centre → Export your information. Pick JSON.'],['Drop the zip','Open afterscroll.pages.dev and drop the file Instagram sends you.'],['Watch your year','Tap through your story. Save any card straight to your own.']];
add('04-first-post/4-how.png',1080,1350,slide(P,I,`
<p class="k" style="font-size:30px;color:${T}">How it works</p>
<h1 class="H" style="font-size:176px;margin-top:30px">Three steps</h1>
<div style="margin-top:auto;display:flex;flex-direction:column;gap:52px">${steps.map(([h,t],k)=>`<div style="display:grid;grid-template-columns:120px 1fr;gap:24px;align-items:start"><span class="H" style="font-size:150px;color:${T}">${k+1}</span><div><p style="font-size:56px;font-weight:700">${h}</p><p style="font-size:40px;line-height:1.28;margin-top:10px">${t}</p></div></div>`).join('')}</div>`,4,T));
add('04-first-post/5-private.png',1080,1350,slide(I,P,`
<p class="k" style="font-size:30px;color:${Y}">Private by design</p>
<h1 class="H" style="font-size:170px;margin-top:30px">Your data<br>never leaves<br>your <span style="color:${Y}">phone.</span></h1>
<p style="font-size:48px;line-height:1.27;margin-top:auto;max-width:900px">Your export is read inside your browser. No upload, no account, no login. The code is open source.</p>
<div style="margin-top:52px;align-self:flex-start;display:inline-block;background:${Y};color:${I};font-weight:700;font-size:40px;padding:24px 38px;border-radius:999px">afterscroll.pages.dev · link in bio</div>
<p style="font-size:26px;opacity:.6;margin-top:32px">Independent. Not affiliated with Instagram or Meta.</p>`,5,Y));

// ---------- 05 launch story (1080x1920) ----------
add('05-story/launch-story.png',1080,1920,html(1080,1920,T,`<div style="width:1080px;height:1920px;background:${T};color:${I};padding:300px 90px 0;display:flex;flex-direction:column;gap:50px">
${S(MARK(I,Y,T),340,'margin-left:-26px')}
<h1 class="H" style="font-size:188px">Your<br>Instagram<br>year, <span style="color:${Y}">wrapped.</span></h1>
<p style="font-size:48px;font-weight:600;line-height:1.25">Free. Runs on your phone.<br>Nothing gets uploaded.</p>
<div style="display:inline-block;align-self:flex-start;background:${I};color:${P};font-weight:700;font-size:46px;padding:28px 44px;border-radius:999px">afterscroll.pages.dev</div></div>`));

// ---------- 06 banners ----------
const banner=(w,h,px,hs)=>html(w,h,P,`<div style="width:${w}px;height:${h}px;background:${P};display:flex;align-items:center;justify-content:flex-end;gap:${Math.round(w*.05)}px;padding:0 ${Math.round(w*.06)}px">
<h1 class="H" style="font-size:${hs}px;color:${I};text-align:right">Your Instagram year,<br><span style="color:${T}">wrapped.</span></h1>${S(`<rect width="200" height="200" fill="${T}" rx="46"/>${MARK(I,Y,T)}`,px)}</div>`);
add('06-banners/x-header-1500x500.png',1500,500,banner(1500,500,300,118));
add('06-banners/linkedin-banner-1584x396.png',1584,396,banner(1584,396,250,100));

fs.writeFileSync(D+'/pack/manifest.txt',man.map((m)=>m.join('|')).join('\n')+'\n');
console.log(man.length,'renders');
