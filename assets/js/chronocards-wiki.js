/* Isolated Chrono Cards library. No changes to the shared Wiki or game state. */
(() => {
  'use strict';
  const TYPES = {Hero:'英雄',Army:'军队',Location:'地点',Action:'行动',Equipment:'装备'};
  const EDITIONS = {Regular:'普通',Shiny:'闪卡',Rare:'稀有',Epic:'史诗'};
  const lang = () => document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  const say = (en,zh) => lang() === 'zh' ? zh : en;
  const node = (tag,cls,text) => { const n=document.createElement(tag); if(cls)n.className=cls; if(text!==undefined)n.textContent=text; return n; };
  document.querySelectorAll('[data-chrono-browser]').forEach(async browser => {
    const kind=browser.dataset.chronoBrowser;
    const search=browser.querySelector('[data-chrono-search]');
    const filters=[...browser.querySelectorAll('[data-chrono-filter]')];
    const results=browser.querySelector('[data-chrono-results]');
    const count=browser.querySelector('[data-chrono-count]');
    const pagination=browser.querySelector('[data-chrono-pagination]');
    const pageSize=kind==='cards'?36:30;
    let currentPage=1, records=[], loaded=false, failed=false, timer;
    const params=new URLSearchParams(location.search);
    if(kind==='cards')filters.forEach(control=>{
      const value=params.get(control.dataset.chronoFilter);
      if(control.type==='checkbox')control.checked=value==='1';
      else if([...control.options].some(o=>o.value===value))control.value=value;
    });
    if(params.has('q'))search.value=params.get('q');
    const directoryRoot=new URL(browser.dataset.chronoRoot,location.href);
    const siteRoot=new URL(browser.dataset.chronoSite,location.href);
    function render(){
      if(!loaded){if(failed)count.textContent=say('The local index could not load. Reload the page or use the static directory.','本地图鉴暂时未能加载。请刷新页面，或使用下方目录。');return;}
      const l=lang(), q=search.value.trim().toLocaleLowerCase();
      const chosen=Object.fromEntries(filters.map(c=>[c.dataset.chronoFilter,c.type==='checkbox'?c.checked:c.value]));
      const found=records.filter(r=>{
        if(kind==='cards'){
          if(chosen.type&&r.type!==chosen.type)return false;
          if(chosen.soul&&r.soul!==chosen.soul)return false;
          if(chosen.edition&&r.edition!==chosen.edition)return false;
          if(chosen.signature&&!r.signature)return false;
          if(chosen.restricted&&!r.restricted)return false;
          if(chosen.exclusive&&!r.exclusive)return false;
          return !q||[r.name.en,r.name.zh,r.rules.en,r.rules.zh,r.tags.en,r.tags.zh,r.type,TYPES[r.type]].join(' ').toLocaleLowerCase().includes(q);
        }
        return (!chosen.tier||String(r.tier)===chosen.tier)&&(!q||[r.name,r.access.en,r.access.zh,r.theme.en,r.theme.zh].join(' ').toLocaleLowerCase().includes(q));
      });
      const totalPages=Math.max(1,Math.ceil(found.length/pageSize));currentPage=Math.min(currentPage,totalPages);
      const start=(currentPage-1)*pageSize, shown=found.slice(start,start+pageSize);
      count.textContent=kind==='cards' ? say(`${found.length.toLocaleString()} cards · A–Z by English name · Showing ${found.length?start+1:0}–${start+shown.length}`,`${found.length.toLocaleString()} 张卡牌 · 按英文名 A–Z · 当前 ${found.length?start+1:0}–${start+shown.length}`):say(`${found.length} opponents · Difficulty, then A–Z · Showing ${found.length?start+1:0}–${start+shown.length}`,`${found.length} 名对手 · 先按难度，再按字母 · 当前 ${found.length?start+1:0}–${start+shown.length}`);
      results.replaceChildren();
      if(!shown.length)results.append(node('p','chrono-empty',say('No matches. Try a shorter name or clear some filters.','没有找到结果。试试缩短名称，或清除部分筛选。')));
      shown.forEach(r=>{
        const a=node('a','chrono-result-card');a.href=new URL(r.href,directoryRoot).href;
        const art=node('div','chrono-result-art'),image=node('img');image.src=new URL(r.art,siteRoot).href;image.alt=kind==='cards'?r.name[l]:r.name;image.loading='lazy';image.decoding='async';art.append(image);a.append(art);
        const copy=node('div','chrono-result-copy');
        if(kind==='cards'){
          copy.append(node('span','chrono-result-type',(l==='zh'?TYPES[r.type]:r.type)+' · '+(l==='zh'?EDITIONS[r.edition]:r.edition)+(r.signature?say(' · Signature',' · 专属'):'')+(r.restricted?say(' · Restricted',' · 限用'):'')));
          copy.append(node('h3','',r.name[l]));
          if(l==='zh'&&r.name.en!==r.name.zh)copy.append(node('p','chrono-result-alias',r.name.en));
          copy.append(node('p','',r.summary[l]));
          if(r.rules[l])copy.append(node('p','chrono-result-rule',r.rules[l]));
          copy.append(node('span','chrono-result-open',say('View card →','查看卡牌 →')));
        }else{
          copy.append(node('span','chrono-result-type',say('Tier ','难度 ')+r.tier+' / 10'));
          copy.append(node('h3','',r.name));copy.append(node('p','',r.theme[l]));copy.append(node('p','chrono-result-rule',r.access[l]));copy.append(node('span','chrono-result-open',say('View deck & rewards →','查看牌组与奖励 →')));
        }
        a.append(copy);results.append(a);
      });
      pagination.replaceChildren();
      if(found.length>pageSize){
        const previous=node('button','',say('← Previous','← 上一页'));previous.type='button';previous.disabled=currentPage===1;
        const next=node('button','',say('Next →','下一页 →'));next.type='button';next.disabled=currentPage===totalPages;
        const move=delta=>{currentPage+=delta;render();browser.scrollIntoView({block:'start',behavior:'instant'});pagination.querySelector(delta>0?'button:last-child':'button:first-child')?.focus({preventScroll:true});};
        previous.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
        pagination.append(previous,node('span','',say(`Page ${currentPage} of ${totalPages}`,`第 ${currentPage} / ${totalPages} 页`)),next);
      }
    }
    search.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{currentPage=1;render();},120);});
    filters.forEach(c=>c.addEventListener('change',()=>{currentPage=1;render();}));
    browser.querySelector('[data-chrono-reset]').addEventListener('click',()=>{search.value='';filters.forEach(c=>{if(c.type==='checkbox')c.checked=false;else c.value='';});currentPage=1;render();search.focus({preventScroll:true});});
    new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(render,0);}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    try{
      const response=await fetch(browser.dataset.chronoData,{credentials:'same-origin'});
      if(!response.ok)throw new Error('Index unavailable');
      const data=await response.json();records=data[kind];loaded=true;render();
    }catch(_){failed=true;render();}
  });
})();
