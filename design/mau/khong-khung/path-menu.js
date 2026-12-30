window.__truoc=(m,ten)=>{const D=document,q=(s,r=D)=>r.querySelector(s),qa=(s,r=D)=>[...r.querySelectorAll(s)];
 const st=D.createElement('style');D.head.append(st);
 const xuong='<svg class="mui" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
 const ch=q('[data-chuong]');
 if(ch){const nhom=qa('[data-nhom]',ch);const luoi=nhom[0].parentElement.parentElement;luoi.setAttribute('style','display:block;max-width:46rem;margin-inline:auto;padding-top:.75rem'+(innerWidth<700?'':';padding-inline:0')+'');
  const dau=ch.firstElementChild;const gr=q('#ch-np',ch)?.closest('section');const hang=gr?.parentElement;
  if(hang){hang.style.cssText='display:grid;grid-template-columns:'+(innerWidth<700?'6.5rem':'13rem')+' minmax(0,1fr);max-width:46rem;margin-inline:auto';const lui=dau.querySelector('a');lui.style.marginLeft=innerWidth<700?'':`max(0px,calc((100% - 46rem)/2 - 6px))`;
   const so=gr.querySelectorAll('li').length;gr.remove();const x=D.createElement('section');x.innerHTML=`<h2 class="lb-nhom">${gr.querySelector('svg').outerHTML}<span>Grammar</span><i>${so} points</i>${xuong}</h2>`;luoi.prepend(x)}
  nhom.forEach((s,i)=>{const h=q('h2',s),xong=i===0,mo=i===1,n=qa('li',s).length;h.classList.add('lb-nhom');h.insertAdjacentHTML('beforeend',`<i>${xong?n+'/'+n:'0/'+n}</i>${xuong}`);if(mo)h.classList.add('mo');else q('ul',s).style.display='none'});
  qa('.grid.gap-6',luoi).forEach(e=>e.style.gap='0');
  qa('[aria-current=step] .flex-wrap',ch).forEach(e=>{e.style.columnGap='1.25rem'});
  st.textContent+=`.lb-nhom{display:flex;align-items:center;gap:.75rem;min-height:3.5rem;border-top:1px solid var(--color-line);font-size:17px;font-weight:700}.lb-nhom i{font-style:normal;margin-left:auto;font-size:14px;font-weight:600;color:var(--color-ink-2)}.lb-nhom .mui{color:var(--color-ink-2)}.lb-nhom.mo .mui{transform:rotate(180deg)}[data-nhom] ul{gap:0!important;margin:0 0 .75rem!important;padding-left:${innerWidth<700?'0':'2.5rem'}}`;
 }
 const lt=q('[data-lo-trinh]');
 if(lt){qa('ol',lt).forEach(o=>o.style.display='block');qa('header,summary,li',lt).forEach(o=>{o.style.setProperty('padding-left','0','important');o.style.setProperty('padding-right','0','important')});if(innerWidth>700){const d=lt.firstElementChild;[...d.children].forEach(e=>{e.style.maxWidth='46rem';e.style.marginInline='auto';e.style.paddingInline='0'});d.nextElementSibling.style.cssText='max-width:46rem;margin-inline:auto;padding-inline:0'}}
 if(ch&&innerWidth>700)qa(':scope>nav',ch).forEach(e=>e.style.cssText='max-width:46rem;margin-inline:auto;padding-inline:0');
 qa('main *').forEach(e=>{if(parseFloat(getComputedStyle(e).marginLeft)<=-14&&e.previousElementSibling?.querySelector?.('img'))e.style.marginLeft='1.75rem';if(parseFloat(getComputedStyle(e).marginTop)<=-14&&e.previousElementSibling?.querySelector?.('img'))e.style.marginTop='.75rem';});
 if(ten.startsWith('31'))qa('nav a').forEach(a=>{const v=qa('svg',a);if(v.length>1)v.at(-1).remove()});
 const cot=q('[data-cot-buoc]');
 if(cot){const khung=cot.closest('.lb-co-cot');const ba='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',nx='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const kieu=m==='menu=nho'?'nho':m==='menu=an'?'an':'mo';const w={mo:'13rem',nho:'5rem',an:'0rem'}[kieu];
  khung.style.setProperty('--cot',w);
  if(kieu==='an'){cot.style.display='none';khung.style.gridTemplateColumns='minmax(0,1fr)';khung.insertAdjacentHTML('beforeend',`<div class="nutm">${ba}${nx}</div>`)}
  else{cot.firstElementChild.remove();const ul=q('ol,ul',cot),than=cot.firstElementChild;cot.insertAdjacentHTML('afterbegin',`<div class="dau">${ba}${kieu==='mo'?nx:''}</div>`);than.style.padding=kieu==='mo'?'0 .75rem':'0 .25rem';
   if(kieu==='nho'){qa(':scope>p,:scope>div',than).forEach(e=>{if(!e.contains(ul))e.style.display='none'});
     qa('ol ol,ul ul,ol ul,ul ol',than).forEach(e=>e.remove());
     qa('a,button',than).forEach(e=>{e.style.cssText='display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.6rem 0;font-size:12px;line-height:1.2;text-align:center;width:100%'})}
   else qa('a,button',than).forEach(e=>{e.style.minHeight='2.6rem'})}
  st.textContent+=`.dau{display:flex;gap:1rem;align-items:center;height:3.75rem;padding:0 ${kieu==='nho'?'1.8rem':'1.35rem'}}.nutm{position:fixed;top:1.1rem;left:1.35rem;display:flex;gap:1rem;z-index:9}`;
 }
 if(ten.startsWith('31')||ten.startsWith('32')){}
};
window.__sau=(m,ten,{nhan,nen})=>{const D=document;
 const cot=D.querySelector('[data-cot-buoc]');if(cot){cot.style.setProperty('border-right','1px solid var(--color-line)','important')}
};
