'use strict';
const lookupKey=key+'.lookups';
function recentLookups(){
 try{
  const list=JSON.parse(localStorage.getItem(lookupKey));
  if(Array.isArray(list))return list.filter(w=>typeof w==='string'&&(own(lexicon,w)||own(state.custom,w))).slice(0,60);
 }catch{}
 return [];
}
function rememberLookup(w){
 try{localStorage.setItem(lookupKey,JSON.stringify([w,...recentLookups().filter(x=>x!==w)].slice(0,60)))}catch{}
}
function lookupStar(w){
 const on=state.saved.includes(w);
 return btn('save',I('star',21,on?'currentColor':'none'),'lookupStar'+(on?' lit':''),w,on?'移出生词本':'加入生词本');
}
function lookupBar(value){
 return `<div class="lookupBar"><div class="lookupField">${I('search',18)}<input id="query" type="search" value="${esc(value||'')}" placeholder="输入要查询的英文或中文" aria-label="查词" autocomplete="off" enterkeyhint="search" autocapitalize="off" spellcheck="false">${icon('lookupClear','x','清空输入','','lookupClear',13)}${icon('lookupPaste','copy','粘贴查词','','lookupPaste',19)}</div>${btn('back','取消','lookupCancel')}</div>`;
}
function lookupPage(){
 return lookupBar(params.q)+'<div id="results">'+lookupResults()+'</div>';
}
function lookupResults(){
 const q=params.q?.trim(),recent=recentLookups();
 const list=q?listWords():recent.length?recent:bookWords().slice(0,15);
 const limit=params.limit||40;
 if(!list.length)return '<p class="lookupEmpty">本地词库中没有匹配的词</p>';
 return list.slice(0,limit).map(w=>`<div class="lookupRow">${btn('detail','<span>'+esc(wordSpelling(w))+'</span><small>'+esc(short(w).replace(/^a\. /,'adj. '))+'</small>','wordtext',w)}${lookupStar(w)}</div>`).join('')+
 (list.length>limit?btn('more','加载更多','link wide'):'')+(!q&&recent.length?btn('lookupForget','清空查词记录','link wide'):'');
}
const examBookIds=['cet4','cet6','ky','gk','zk','ielts','toefl','gre'];
function examData(w){
 const e=entry(w),ids=examBookIds.filter(id=>(lists[id]||[]).includes(w));
 const tagged=(e.b||[]).filter(id=>catalog[id]&&examBookIds.includes(id));
 const all=[...new Set([...ids,...tagged])];
 const records=(globalThis.examQuestionData?.[w]||[]);
 const cards=records.map((item,i)=>'<article class="examCard"><div class="examMeta"><b>'+esc(item.exam)+'</b><span>'+esc(item.period)+' · '+esc(item.type)+'</span></div><h3>题目</h3><p class="examQuestion">'+esc(item.question)+'</p><h3>答案</h3><p>'+esc(item.answer)+'</p>'+(item.source?'<a class="examLink" href="'+esc(item.source)+'" target="_blank" rel="noopener">查看出处与完整解析</a>':'')+(item.sourceName?'<small class="examSource">来源：'+esc(item.sourceName)+'</small>':'')+'</article>').join('');
 const links=[['cet4','四级真题'],['cet6','六级真题'],['ky','考研真题']].map(([id,label])=>'<a class="examLink" href="https://english-exam.lazynote.cn/'+(id==='ky'?'kaoyan':id)+'/words/'+encodeURIComponent(w)+'/" target="_blank" rel="noopener">打开'+label+'词条</a>').join('');
 if(!all.length&&!records.length)return '<p class="lookupEmpty">当前词条暂未标注考试词库。可先打开外部真题词条查询。</p>'+links;
 const rows=all.map(id=>'<div class="examRow"><b>'+esc(catalog[id]?.[1]||id)+'</b><span>'+esc(catalog[id]?.[2]||bookTitle(id)||id)+'</span></div>').join('');
 const bankCount=Number(globalThis.examBankMeta?.records||0);
 return '<div class="examIntro">这里显示词库收录的历年真题语境句'+(bankCount?'（当前索引 '+bankCount.toLocaleString()+' 条）':'')+'。答案是该词在句中的中文释义，完整试卷、选项、听力原文与官方解析可从出处打开。</div>'+cards+(rows?'<h3 class="examSectionTitle">词库覆盖</h3>'+rows:'')+'<div class="examLinks">'+links+'</div>';
}
function lookupDetail(){
 const w=params.w,e=entry(w),tab=params.section||'dict';
 const sections={dict:'词典',ex:'例句',fam:'派生',root:'词根',syn:'近义',exam:'真题',phr:'搭配'};
 const badge=labels[e.b?.[0]]||['cet4','cet6','ky'].filter(id=>bookWords(id).includes(w)).map(id=>labels[id])[0];
 const meaning=(state.custom[w]||e.c||'').replace(/^a\. /,'adj. ');
 let content;
 if(tab==='dict'){
  const senses=(e.e||'').split('\n').filter(Boolean);
  content=senses.map((s,i)=>'<p class="lookupSense"><b>'+String(i+1).padStart(2,'0')+'</b><span>'+esc(s)+'</span></p>').join('');
  if(!content)content=examples(w).slice(0,1).map((s,i)=>exampleCard(w,s,i)).join('')||'<p>'+esc(meaning)+'</p>';
  content+=Object.entries(e.f||{}).map(([k,v])=>btn('say',esc(forms[k]||k)+' · '+esc(v),'chip',v)).join('');
 }else if(tab==='ex')content=examples(w).map((s,i)=>exampleCard(w,s,i)).join('');
 else if(tab==='exam')content=examData(w);
 else content=memoryData(w,true)[tab];
 return lookupBar(w)+`<div class="lookupHead"><strong>${esc(wordSpelling(w))}</strong>${badge?'<small>'+esc(badge)+'</small>':''}${lookupStar(w)}</div>
 <div class="lookupAudio">${btn('say',accentName()+I('volume-2',13),'',w,'朗读单词')}${phon(w)}</div>
 <div class="lookupMeaning">${esc(meaning)}</div>
 <div class="lookupTabs">${Object.entries(sections).map(([k,t])=>btn('lookupTab',t,k===tab?'chosen':'',k)).join('')}</div>
 <div class="lookupBody">${content||'<p class="lookupEmpty">本地词库暂未收录该词的'+sections[tab]+'</p>'}</div>
 <p class="multiline">${esc(state.notes[w]||'')}</p>
 <div class="lookupTools">${btn('note',state.notes[w]?'修改笔记':'写笔记','',w)}${btn('addTo','加入单词本','',w)}${btn('master',state.cards[w]?.mastered?'重新学习':'标为熟词','',w)}</div>`;
}
function lookupEdit(value){
 if(page==='detail'&&params.lookup)back();
 const input=$('#query');
 input.value=value;
 input.dispatchEvent(new Event('input',{bubbles:true}));
 input.focus();
}
document.addEventListener('focusin',e=>{
 if(page==='detail'&&params.lookup&&e.target.id==='query')lookupEdit(params.w);
});
async function lookupPaste(){
 const input=$('#query');
 try{
  const value=await navigator.clipboard.readText();
  if(input.isConnected)lookupEdit(value.trim());
 }catch{if(input.isConnected){input.focus();toast('请长按搜索框粘贴')}}
}
