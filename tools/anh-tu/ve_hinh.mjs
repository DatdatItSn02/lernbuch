// Vẽ hình 640×480 cho các thẻ mà ảnh chụp không nói rõ nghĩa (số, giờ, thứ, hướng, giới từ chỉ chỗ, phân số), bằng font của app.
// node tools/anh-tu/ve_hinh.mjs <thư mục ra> : đọc ve-hinh.json (card_key, de, ve), ghi ve-….jpg và the.json (card_key → tên hình).
// Chrome: biến CR trỏ tới file chrome, hoặc trình duyệt của Playwright. Chép hình vào database/data/anh-tu/ rồi thêm mục vào anh-tu.json.
import { chromium } from '@playwright/test'; import fs from 'node:fs';
const goc = new URL('../../', import.meta.url); const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const muc = JSON.parse(fs.readFileSync(new URL('tools/anh-tu/ve-hinh.json', goc)));
const font = (w) => fs.readFileSync(new URL(`node_modules/@fontsource/wix-madefor-display/files/wix-madefor-display-latin-${w}-normal.woff2`, goc)).toString('base64');
const css = [700, 800].map((w) => `@font-face{font-family:App;font-weight:${w};src:url(data:font/woff2;base64,${font(w)})}`).join('');
const N='#F6EFE4', M='#1B2130', C='#E9803A', X='#2C6E63', V='#D9CCB8', T='#FFFDF9', D='#C8452F';
const W=640,H=480;
const chu=(x,y,s,t,o={})=>`<text x="${x}" y="${y}" font-size="${s}" text-anchor="${o.a??'middle'}" dominant-baseline="central" font-weight="${o.w??800}" fill="${o.f??M}" ${o.x??''}>${String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text>`;
const hinh=(x,y,w,h,f,o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
const tron=(x,y,r,f,o='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
const duong=(d,o={})=>`<path d="${d}" fill="${o.f??'none'}" stroke="${o.s??M}" stroke-width="${o.w??14}" stroke-linecap="${o.c??'round'}" stroke-linejoin="round" ${o.d?`stroke-dasharray="${o.d}"`:''}/>`;
const mui=(x1,y1,x2,y2,m=C,w=20,k=44)=>{const a=Math.atan2(y2-y1,x2-x1),p=(g)=>`${x2-k*Math.cos(a+g)},${y2-k*Math.sin(a+g)}`;return duong(`M${x1},${y1}L${x2},${y2}M${p(.65)}L${x2},${y2}L${p(-.65)}`,{s:m,w});};
const o10=(n,x,y,c=44,g=8)=>{let s='';for(let i=0;i<10;i++){const cx=x+(i%5)*(c+g),cy=y+Math.floor(i/5)*(c+g);s+=hinh(cx,cy,c,c,i<n?C:T,`rx="6" stroke="${i<n?C:V}" stroke-width="3"`);}return s;};
const so=(n)=>{n=+String(n).replace(/\D/g,"");const t=n>=10000?n.toLocaleString('de-DE'):String(n);
 if(n<=10){return chu(320,170,230,t)+o10(n,194,322);}
 if(n<=20){return chu(320,165,220,t)+o10(10,46,322)+o10(n-10,342,322);}
 return chu(320,235,t.length<3?300:t.length<4?230:t.length<7?150:110,t);};
const thu=(n)=>{const k=['Mo','Di','Mi','Do','Fr','Sa','So'];let s='';const w=76,g=8,x0=320-(7*w+6*g)/2;k.forEach((d,i)=>{const on=i===n-1,x=x0+i*(w+g);s+=hinh(x,on?120:165,w,on?240:150,on?C:T,`rx="8" stroke="${on?C:V}" stroke-width="3"`)+chu(x+w/2,on?240:240,on?44:30,d,{f:on?T:i>4?D:M});});return s;};
const ngay=(n)=>{const c=5,w=100,g=12,x0=320-(c*w+(c-1)*g)/2;let s='';const lech=Math.abs(n)>2?n+Math.sign(-n)*2:0;for(let i=0;i<c;i++){const d=i-2+(n<-2?-1:0),nay=d===0,on=d===n,x=x0+i*(w+g);s+=hinh(x,170,w,130,on?C:T,`rx="8" stroke="${nay&&!on?M:on?C:V}" stroke-width="${nay&&!on?5:3}"`)+hinh(x,170,w,26,on?'#C9672A':nay?M:V,'rx="8"')+chu(x+w/2,252,50,14+d,{f:on?T:M});}
 const xn=x0+(2+(n<-2?1:0))*(w+g)+w/2,xd=x0+(n+2+(n<-2?1:0))*(w+g)+w/2;
 if(n!==0)s+=duong(`M${xn},345Q${(xn+xd)/2},420 ${xd+(n<0?6:-6)},348`,{s:C,w:10})+duong(`M${xd-18},366L${xd},342L${xd+20},362`,{s:C,w:10});else s+=duong(`M${xd-18},362L${xd},336L${xd+18},362`,{s:C,w:10});return s;};
const luoi=(to,o={})=>{let s=hinh(130,70,380,340,T,`rx="12" stroke="${V}" stroke-width="4"`)+hinh(130,70,380,56,M,'rx="12"')+hinh(130,104,380,22,M);for(let i=0;i<35;i++){const r=Math.floor(i/7),c=i%7,x=152+c*49,y=142+r*52,m=to(r,c,i);s+=hinh(x,y,42,42,m??N,'rx="5"');if(o.so&&i>=1&&i<32)s+=chu(x+21,y+22,20,i,{w:700,f:m?T:M});}return s;};
const tuan=(n)=>{if(n===0)return luoi((r)=>r===2?C:null);const nay=2,d=nay+n;return luoi((r)=>r===d?C:r===nay?M:null)+duong(`M534,${163+nay*52}Q590,${163+(nay+d)*26} 534,${163+d*52}`,{s:C,w:9})+duong(`M556,${163+d*52-(n>0?22:-22)*0.4-10}L532,${163+d*52}L558,${163+d*52+10}`,{s:C,w:9});};
const dongho=(h,m)=>{let s=tron(320,240,196,T,`stroke="${M}" stroke-width="14"`);for(let i=1;i<=12;i++){const a=i*Math.PI/6;s+=chu(320+154*Math.sin(a),240-154*Math.cos(a),38,i,{w:700});}
 const am=m*Math.PI/30,ah=((h%12)+m/60)*Math.PI/6;const kim=(a,l,w,f)=>duong(`M320,240L${320+l*Math.sin(a)},${240-l*Math.cos(a)}`,{s:f,w});return s+kim(ah,82,20,M)+kim(am,122,11,C)+tron(320,240,15,M);};
const gio=(v,de)=>{const [h,m]=v.split(':').map(Number);const so24=h>=13||h===0;const s=dongho(h,m);return so24||/dreißig\.|abends/.test(de)?`<g transform="translate(-40,0) scale(.82) translate(-10,52)">${s}</g>`+chu(548,240,56,`${h===5?17:h}:${String(m).padStart(2,'0')}`)+(h>=18||h===0||h===5&&0?`<path d="M560,120a34,34 0 1 1 -34,-40a28,28 0 0 0 34,40z" fill="${C}"/>`:''):s;};
const phan=(a,b)=>{if(b>12)return `${chu(320,150,150,a)}${hinh(200,235,240,12,M)}${chu(320,335,150,b)}`;let s='';const R=150,cx=215,cy=240;for(let i=0;i<b;i++){const p=(k)=>{const g=2*Math.PI*k/b;return `${cx+R*Math.sin(g)},${cy-R*Math.cos(g)}`;};s+=`<path d="M${cx},${cy}L${p(i)}A${R},${R} 0 ${b<2?1:0} 1 ${p(i+1)}Z" fill="${i<a?C:T}" stroke="${M}" stroke-width="6" stroke-linejoin="round"/>`;}return s+chu(490,170,120,a)+hinh(430,236,120,10,M)+chu(490,312,120,b);};
const thutu=(n,de)=>{if(n>10||(n<0?0:0))return chu(320,235,n<100?230:n<1000?190:n<100000?140:90,n.toLocaleString('de-DE')+'.');
 const k=n<0||n===0?6:Math.max(6,n),w=Math.min(80,(560-(k-1)*8)/k),x0=320-(k*w+(k-1)*8)/2;let s='';for(let i=1;i<=k;i++){const on=n===0?i<=3:n<0?i===k+1+n:i===n,x=x0+(i-1)*(w+8);s+=tron(x+w/2,300,w*.24,on?C:V)+`<path d="M${x+w*.12},${390}q0,-${w*.62} ${w*.38},-${w*.62}q${w*.38},0 ${w*.38},${w*.62}z" fill="${on?C:V}"/>`;}
 return (n>0?chu(320,140,170,n+'.'):n===0?chu(320,140,120,'1. 2. 3.',{x:'word-spacing="20"'}):duong(`M${x0+(k+n)*(w+8)+w/2},130v100m-26,-28l26,28l26,-28`,{s:C,w:14}))+s;};
const hop=(x,y,s=150)=>hinh(x,y,s,s,T,`stroke="${M}" stroke-width="9" rx="6"`);const banh=(x,y,r=34)=>tron(x,y,r,C);
const gioitu={in:()=>hop(225,150,190)+banh(320,270,46),an:()=>hinh(380,60,22,360,M)+banh(334,240,46),auf:()=>hop(225,230,190)+banh(320,180,46),neben:()=>hop(170,170,180)+banh(420,304,46),hinter:()=>banh(420,215,52)+hop(230,170,190),zwischen:()=>hop(70,170,160)+hop(410,170,160)+banh(320,284,46),über:()=>hop(235,270,170)+banh(320,130,44)+duong('M320,186v62',{s:V,w:7,d:'2 16'}),unter:()=>duong('M150,190H490M190,190V390M450,190V390',{w:18})+banh(320,340,46),gegenüber:()=>hop(70,170,150)+hop(420,170,150)+mui(260,215,380,215,C,12,26)+mui(380,280,260,280,C,12,26),entlang:()=>hinh(60,280,520,24,M,'rx="4"')+banh(130,225,36)+mui(200,225,520,225,C,14,34),durch:()=>hinh(300,50,40,120,M)+hinh(300,310,40,120,M)+mui(120,240,520,240,C,18,42),vorn:()=>[0,1,2,3].map(i=>tron(150+i*115,240,46,i===3?C:V)).join('')+mui(500,360,560,360,M,10,22)+duong('M100,360H555',{w:10}),hinten:()=>[0,1,2,3].map(i=>tron(150+i*115,240,46,i===0?C:V)).join('')+mui(500,360,560,360,M,10,22)+duong('M100,360H555',{w:10})};
const nha=(x,y)=>`<path d="M${x-70},${y}L${x},${y-66}L${x+70},${y}V${y+90}H${x-70}Z" fill="${T}" stroke="${M}" stroke-width="9" stroke-linejoin="round"/>`+hinh(x-18,y+36,36,54,M);
const dich=(x,y)=>tron(x,y,30,C)+tron(x,y,12,T);
const huong={oben:()=>[0,1,2].map(i=>hinh(190,80+i*112,260,96,i===0?C:T,`rx="6" stroke="${i===0?C:M}" stroke-width="7"`)).join(''),unten:()=>[0,1,2].map(i=>hinh(190,80+i*112,260,96,i===2?C:T,`rx="6" stroke="${i===2?C:M}" stroke-width="7"`)).join(''),geradeaus:()=>mui(320,410,320,80,C,34,84),links:()=>mui(520,240,120,240,C,34,84),rechts:()=>mui(120,240,520,240,C,34,84),abbiegen:()=>duong('M240,410V230Q240,170 300,170H440',{s:C,w:34})+duong('M400,95L478,170L400,245',{s:C,w:34}),zurück:()=>duong('M430,400V220a100,100 0 0 0 -200,0V380',{s:C,w:34})+duong('M160,310L230,390L300,310',{s:C,w:34}),hinzurück:()=>mui(130,180,510,180,C,24,56)+mui(510,310,130,310,M,24,56),hierhin:()=>dich(320,330)+mui(320,70,320,262,C,24,56),dahin:()=>tron(140,330,24,M)+dich(500,190)+mui(180,315,440,212,C,20,46),dorthin:()=>tron(100,370,24,M)+dich(550,110)+duong('M135,350Q330,330 500,140',{s:C,w:16,d:'2 30'}),rein:()=>nha(410,220)+mui(100,300,345,300,C,24,54),raus:()=>nha(230,220)+mui(270,295,540,295,C,24,54),rauf:()=>duong('M110,400H230V310H340V220H450V130H560',{w:16})+mui(150,300,390,90,C,20,46),runter:()=>duong('M90,130H200V220H310V310H420V400H540',{w:16})+mui(260,90,500,290,C,20,46),rüber:()=>hinh(230,60,180,360,M)+[0,1,2,3].map(i=>hinh(310,80+i*90,20,52,T)).join('')+tron(110,240,26,C)+mui(160,240,540,240,C,20,50)};
const cham=(n,x,y,c,f)=>{let s='';for(let i=0;i<n;i++)s+=tron(x+(i%c)*46,y+Math.floor(i/c)*46,18,f);return s;};
const cot=(h,x,f)=>hinh(x,400-h,120,h,f,'rx="6"');
const sosanh={mehr:()=>cham(4,130,200,2,V)+cham(12,350,150,4,C),weniger:()=>cham(12,100,150,4,V)+cham(4,420,200,2,C),als:()=>cot(300,170,C)+cot(170,350,V)+chu(320,60,60,'>'),wie:()=>cot(230,170,C)+cot(230,350,C)+chu(320,90,80,'='),viel:()=>cham(20,100,110,4,C)+cham(2,430,250,2,C)+hinh(316,90,8,310,V),wenig:()=>cham(2,297,240,2,C),einige:()=>Array.from({length:15},(_,i)=>tron(180+(i%5)*70,150+Math.floor(i/5)*80,26,[1,7,8,13].includes(i)?C:V)).join(''),beide:()=>tron(230,240,80,C)+tron(410,240,80,C),alle:()=>Array.from({length:15},(_,i)=>tron(180+(i%5)*70,150+Math.floor(i/5)*80,26,C)).join(''),jeder:()=>Array.from({length:4},(_,i)=>tron(140+i*120,190,40,C)+duong(`M${116+i*120},320l18,20l34,-42`,{s:X,w:12})).join('')};
const ve=(q,de)=>{const [a,...r]=q.slice(1).split(' ');const v=r.join(' ');switch(a){
 case'n':return so(v);case'wd':return thu(+v);case'day':return ngay(+v);case'week':return tuan(+v);
 case'month':return luoi((r,c,i)=>i>=1&&i<32?C:null);case'year':return chu(150,240,72,'2026',{f:'#9A8E7C'})+mui(250,240,360,240,C,16,38)+chu(490,240,96,'2027');
 case'weeks':return luoi((r)=>+v===2?(r===1||r===2?C:null):(r%2===0?C:null));
 case't':return gio(v,de);case'frac':return phan(...v.split('/').map(Number));case'ord':return thutu(+v,de);
 case'txt':return chu(320,240,v.length<3?290:v.length<6?170:v.length<8?120:92,v);
 case'prep':return gioitu[v]();case'dir':return huong[v]();case'cmp':return sosanh[v]();
 case'freq':return Array.from({length:7},(_,i)=>hinh(60+i*76,180,64,120,i<+v?C:T,`rx="8" stroke="${i<+v?C:V}" stroke-width="4"`)+(i<+v?duong(`M${76+i*76},242l12,14l22,-30`,{s:T,w:9}):'')).join('');
 case'seq':return Array.from({length:5},(_,i)=>(i<4?hinh(110+i*105,236,105,8,V):'')).join('')+Array.from({length:5},(_,i)=>tron(110+i*105,240,i===v-1?52:32,i===v-1?C:V)+chu(110+i*105,241,i===v-1?52:30,i+1,{f:i===v-1?T:M})).join('');
 case'range':return hinh(90,236,460,10,V)+hinh(190,230,260,22,C)+tron(190,241,24,C)+tron(450,241,24,C)+chu(190,150,64,'8')+chu(450,150,64,'17')+mui(230,330,410,330,M,10,26);
 case'compass':return tron(320,240,190,T,`stroke="${M}" stroke-width="10"`)+['N','O','S','W'].map((k,i)=>chu(320+148*Math.sin(i*Math.PI/2),240-148*Math.cos(i*Math.PI/2),k===v?62:40,k,{f:k===v?C:M})).join('')+`<path d="M296,240L320,346L344,240Z" fill="${C}"/><path d="M296,240L320,134L344,240Z" fill="${V}"/>`;
 case'deadline':return luoi((r,c,i)=>i<18&&i>=8?V:i===18?C:null)+duong('M372,92V390',{s:0?C:'none',w:0});
 case'cal':return luoi((r,c,i)=>i===17?C:null,{so:1});
 case'hop':return hinh(70,150,220,150,T,`rx="10" stroke="${X}" stroke-width="9"`)+duong('M130,226l34,38l66,-78',{s:X,w:20})+hinh(350,150,220,150,T,`rx="10" stroke="${D}" stroke-width="9"`)+duong('M415,180l90,90m0,-90l-90,90',{s:D,w:20});
 case'und':return tron(170,240,80,C)+tron(470,240,80,X)+chu(320,238,130,'+');
 case'der':return chu(150,240,88,'der',{f:'#1F5FA8'})+chu(320,240,88,'die',{f:'#B0306A'})+chu(490,240,88,'das',{f:'#1F7A4D'});
 }throw new Error(q);};
const b = await chromium.launch(process.env.CR ? { executablePath: process.env.CR } : {}); const p = await b.newPage({ viewport: { width: W, height: H } });
const ra = {}; const co = new Map();
for (const { card_key, de, ve: q } of muc) {
    const s = ve(q, de); let ten = co.get(s);
    if (!ten) {
        ten = 've-' + q.slice(1).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/-(?=\d)/g, 'tru').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        while ([...co.values()].includes(ten)) ten += 'x';
        co.set(s, ten);
        await p.setContent(`<style>${css} body{margin:0}text{font-family:App}</style><svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="${N}"/>${s}</svg>`);
        await p.evaluate(() => document.fonts.ready);
        await p.screenshot({ path: `${out}/${ten}.jpg`, type: 'jpeg', quality: 88 });
    }
    ra[card_key] = ten;
}
fs.writeFileSync(out + '/the.json', JSON.stringify(ra)); console.log(co.size, 'hình', Object.keys(ra).length, 'thẻ'); await b.close();
