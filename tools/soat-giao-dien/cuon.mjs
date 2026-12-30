// Quét các màn của app: khung nào có thanh cuộn riêng, từ nào bị ngắt giữa chừng, trang nào tràn ngang, bảng nào phải xếp khối (muc 7),
// đoạn chữ nào xuống dòng trong khi bên cạnh còn trống từ 140px (phi).
// node tools/soat-giao-dien/cuon.mjs 1536x730 /viet/7 /ngu-phap/lw-k11b-grammatik (web chạy ở http://127.0.0.1:8001; CHROME: đường tới trình duyệt)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('@playwright/test');
const [,,co='1536x730',...ds]=process.argv; const [w,h]=co.split('x').map(Number);
const b=await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce',locale:'en-US',serviceWorkers:'block',hasTouch:w<800}); const p=await c.newPage();
const soat=()=>{const ra=[];for(const e of document.querySelectorAll('body *')){const s=getComputedStyle(e);const x=/auto|scroll/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+1,y=/auto|scroll/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+1;if((x||y)&&e.clientHeight>0&&e.tagName!=='TEXTAREA')ra.push((x?'X':'')+(y?'Y':'')+` ${e.scrollWidth-e.clientWidth},${e.scrollHeight-e.clientHeight} `+e.className.toString().slice(0,50))}
 const cat=[];const tw=document.createTreeWalker(document.querySelector('main')||document.body,4);let n;while(n=tw.nextNode()){const t=n.data;if(!t.trim()||!n.parentElement.checkVisibility()||n.parentElement.closest('.sr-only'))continue;for(const m of t.matchAll(/[\p{L}]{4,}/gu)){const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);const cs=[...r.getClientRects()].filter(q=>q.width>1);if(cs.length>1&&Math.abs(cs[0].top-cs.at(-1).top)>5)cat.push(m[0]+"<"+n.parentElement.tagName+"."+n.parentElement.closest("[class]").className.slice(0,60))}}
 return {ra,cat,phi,tran:document.documentElement.scrollWidth-innerWidth,muc:[...document.querySelectorAll('[data-khung-vua]')].filter(x=>x.clientWidth).map(x=>x.dataset.muc).join('')}};
for(const u of ds){await p.goto('http://127.0.0.1:8001/app'+u,{waitUntil:'networkidle'});await p.waitForTimeout(250);const r=await p.evaluate(soat);if(r.ra.length||r.phi.length||r.cat.length||r.tran>0||/7/.test(r.muc))console.log(u,JSON.stringify(r))}
await b.close();
