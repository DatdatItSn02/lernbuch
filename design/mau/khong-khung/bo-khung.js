window.__tran=(o)=>{
 const root=document.querySelector('#app')||document.body, D=document;
 const st=D.createElement('style');st.textContent=`
 *{box-shadow:none!important;text-shadow:none}
 #app header,#app nav{backdrop-filter:none!important}
 ::placeholder{color:var(--color-ink-3)}
 `;D.head.append(st);
 const lum=c=>{const k=D.createElement('canvas');k.width=k.height=1;const x=k.getContext('2d');x.fillStyle='#000';x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return [d[0],d[1],d[2]].map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)};
 const cs=getComputedStyle(D.documentElement),ink=cs.getPropertyValue('--color-ink').trim();
 const toi=lum(ink)>.5, nhan=toi?'#f4b06a':'#a04c00';
 const nen=getComputedStyle(D.body).backgroundColor;const Ln=lum(nen);
 const tp=c=>{const m=c.match(/\/\s*([\d.]+)\)/)||c.match(/rgba\([^)]*,\s*([\d.]+)\)/);return c==='transparent'||(m&&+m[1]<.03)};
 // nút việc chính của màn: giữ
 const giu=e=>e.closest('[class*="bg-nhan "][class*="px-"],[class*="bg-nhan"][class*="min-h-1"]')&&(e.closest('a,button'))&&/(^|\s)bg-nhan(\s|$)/.test(e.closest('a,button').className);
 const anh=e=>/^(IMG|PICTURE|VIDEO|CANVAS)$/.test(e.tagName)||e instanceof SVGElement;
 const tren=[];const all=[...root.querySelectorAll('*')].filter(e=>!anh(e)&&e.checkVisibility());
 const chuA=new Set(); // chữ nằm trên ảnh
 const imgs=[...root.querySelectorAll('img')].filter(i=>i.checkVisibility()&&i.width>60).map(i=>i.getBoundingClientRect());
 const trenAnh=e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return imgs.some(b=>x>b.left&&x<b.right&&y>b.top&&y<b.bottom)};
 for(const e of all){const s=getComputedStyle(e),r=e.getBoundingClientRect();
  if(giu(e))continue; const chu=e.textContent.trim().length>0||e.querySelector('svg,input,textarea');
  const v=['Top','Right','Bottom','Left'].map(k=>parseFloat(s['border'+k+'Width'])>0&&!tp(s['border'+k+'Color']));
  const n=v.filter(Boolean).length, coNen=!tp(s.backgroundColor)||(s.backgroundImage!=='none'&&!/url/.test(s.backgroundImage));
  if(e.matches('input:not([type=radio]):not([type=checkbox]),textarea,select')){e.style.cssText+=';background:transparent!important;border-radius:0!important;border-width:0 0 1.5px!important;border-style:solid;border-color:var(--color-line-strong)!important;'+(parseFloat(s.paddingLeft)>24?'':'padding-left:0!important');continue}
  if(e.closest('[data-logo]')||e.closest('[role=switch]')||e.closest('label')?.querySelector('[role=switch]')||(e.textContent.trim()==='L.'))continue;
  if(!chu){ if(/^T[HD]$/.test(e.tagName)||(s.position==='absolute'&&r.height>24&&!trenAnh(e))){e.style.setProperty('background','transparent','important');e.style.setProperty('border-color','transparent','important');continue}  if(coNen&&r.height<=14){if(!toi&&lum(s.backgroundColor)>.92&&!e.closest('button,label'))e.style.setProperty('background',tp(s.backgroundColor)||/\/ 0?\.\d/.test(s.backgroundColor)?'var(--color-line)':'var(--color-ink)','important');continue} if(n>=3&&r.height>16)e.style.setProperty('border-color','transparent','important'); continue }
  const chon=e.matches('[aria-current]:not([aria-current=false]),[aria-pressed=true],[aria-selected=true],[aria-checked=true],[data-buoc=dang]')||(e.tagName==='LABEL'&&e.querySelector(':checked'));
  if(n>=2){e.style.setProperty('border-color','transparent','important')} else if(n===1&&v[3])e.style.setProperty('border-color','transparent','important');
  const tam=s.position==='fixed'||s.position==='sticky';
  if(coNen){const L=lum(s.backgroundColor);e.dataset.bo=Math.abs(L-Ln)>.35?'nguoc':'nhat';e.style.setProperty('background',tam?nen:'transparent','important')}
  if((coNen||n>=2)&&!tam){e.style.setProperty('border-radius','0','important');
    if(r.width>220&&r.width<innerWidth-4&&!e.querySelector('table')&&s.display!=='inline'&&!e.classList.contains('lb-ngang')){const p=parseFloat(s.paddingLeft);const cha=e.parentElement;if(p>0&&p<=32&&!(cha&&[...cha.children].some(c=>c!==e&&(c.matches('img,picture')||c.querySelector('img'))))){e.style.setProperty('padding-left','0','important');e.style.setProperty('padding-right','0','important')}}
    else if(r.width<=220&&r.height<=34&&e.tagName==='SPAN'){e.style.setProperty('padding-left','0','important');e.style.setProperty('padding-right','0','important')}}
  if(chon&&!trenAnh(e)){e.dataset.chon=1}
  if(e.tagName==='MARK'||/bg-(gp|to)-/.test(e.className?.toString?.()||'')&&s.display==='inline'){e.style.setProperty('color',nhan,'important');e.style.fontWeight=800}
 }
 // chữ: sửa màu nào chìm vào nền sau khi bỏ khung
 for(const e of all){ if(giu(e)||trenAnh(e))continue; const co=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||e.querySelector(':scope>svg'); if(!co)continue;
  const L=lum(getComputedStyle(e).color);const k=(Math.max(L,Ln)+.05)/(Math.min(L,Ln)+.05); if(k<4.3)e.style.setProperty('color',e.closest('[data-bo=nguoc]')||k<2?'var(--color-ink)':'var(--color-ink-2)','important')}
 for(const e of root.querySelectorAll('[data-chon]')){for(const x of [e,...e.querySelectorAll('*')]){if(anh(x)&&!(x.tagName==='svg'))continue;if(giu(x))continue;x.style.setProperty('color',nhan,'important')}e.style.fontWeight=800}
 if(o?.sau)o.sau({nhan,nen});
};
