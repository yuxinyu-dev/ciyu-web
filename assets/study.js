'use strict';
const studyTools = [
 ['phraseShelf','备考词组书','library','基础与进阶'],
 ['explore','派生词串记','layers','按词族练习','fam'],
 ['explore','近反义辨析','arrow-left-right','分义项查看','syn'],
 ['explore','词根词缀','lightbulb','拆分与构词','root'],
 ['explore','词组搭配','book-open','常见用法','phr'],
 ['search','双解词典','languages','中英文查询'],
 ['saved','我的笔记','pen-line','随词记录','notes'],
 ['notebooks','自建单词本','notebook-tabs','自由分组'],
 ['printBooks','导出 PDF','file-down','按词表打印'],
 ['scenes','风景与外观','cloud-sun','21 张风景'],
 ['identity','个人标识','badge-check','昵称与称号'],
 ['stats','智能复习','brain','七日安排']
];
function toolsPage(){
 return subbar('学习工具')+'<div class="studyGrid">'+studyTools.map(([a,name,ico,caption,v])=>
  btn(a,I(ico,22)+'<b>'+name+'</b><small>'+caption+'</small>','studyTool',v)
 ).join('')+'</div>';
}
function hasAid(w,k){
 const e=entry(w);
 if(k==='syn')return e.senses?.length||e.syn?.length||e.ant?.length;
 if(k==='root')return e.root||e.note;
 return e[k]?.length;
}
function explore(){
 const k=params.pane;
 return subbar(studyTools.find(t=>t[4]===k)[1])+
 '<div class="scope">'+[['book','在学词书'],['all','全部词典']].map(([v,t])=>btn('scope',t,params.scope===v?'active':'',v)).join('')+'</div>'+
 searchBox()+'<div class="panel result" id="results">'+results()+'</div>';
}
function exploreRow(w){
 const e=entry(w),k=params.pane;
 const hint=k==='fam'?e.fam.slice(0,4).join(' · '):k==='root'?(e.root||e.note):k==='phr'?e.phr[0]:
 (e.senses?.[0]?.gloss||short(w));
 return '<div class="wordrow">'+btn('associations','<div class="wordline"><b lang="en">'+esc(w)+'</b><span class="phon">'+phon(w)+'</span></div><p>'+esc(hint)+'</p>','wordtext',w)+bookmark(w)+'</div>';
}
function relationWords(w,k){
 const e=entry(w);
 const rel=k==='phr'?(e.phr||[]).map(line=>phraseParts(line)?.[0]).filter(Boolean):k==='fam'?e.fam:k==='syn'?(e.senses?.length?e.senses.flatMap(g=>[...(g.syn||[]),...(g.ant||[])]):[...(e.syn||[]),...(e.ant||[])]):[];
 return [...new Set(k==='phr'?rel:[w,...(rel||[])])].filter(x=>own(lexicon,x)||own(state.custom,x));
}
function trackDue(){
 const days=Array.from({length:7},(_,i)=>({key:dateKey(i),list:[]}));
 const all=plan(),now=Date.now();
 for(const w of all.seen){
  const c=state.cards[w];
  if(c.mastered)continue;
  const date=c.due<=now?days[0].key:dateKey(0,new Date(c.due));
  const item=days.find(d=>d.key===date);
  if(item)item.list.push(w);
 }
 return {days, due:all.due};
}
function forecast(){
 const {days,due}=trackDue(),max=Math.max(1,...days.map(d=>d.list.length));
 const bars=days.map(({key,list},i)=>btn('reviewDay','<b>'+list.length+'</b><i style="height:'+Math.max(3,66*list.length/max)+'px"></i><small>'+(i===0?'今天':i===1?'明天':Number(key.slice(5,7))+'/'+Number(key.slice(8)))+'</small>','',i)).join('');
 return '<section class="group forecast"><div class="row spread"><h3>未来七天</h3><small>FSRS · 在学词书</small></div>'+
 '<div class="bars">'+bars+'</div><p>今天含已到期和稍后到期的单词，点日期可查看词表。每次作答后，复习安排会相应调整。</p>'+
 (due.length?btn('study','复习已到期的 '+due.length+' 词','primary wide','due'):'')+'</section>';
}
function cardDue(w){
 const c=state.cards[w];
 if(!c)return '';
 const time=new Date(c.due);
 const msg=c.mastered?'已标记为熟词':c.due<=Date.now()?'现在可以复习':'下次复习　'+dateKey(0,time)+' '+time.toTimeString().slice(0,5);
 return '<div class="dueInfo">'+I('clock',15)+esc(msg)+'</div>';
}
function handleStudy(a,v){
 switch(a){
 case 'features':go('features');break;
 case 'explore':go('explore',{pane:v,scope:'book'});break;
 case 'scope':params.scope=v;params.limit=40;render();break;
 case 'associations':go('associations',{w:v,pane:params.pane});break;
 case 'relationList':collection(v+' · '+panes[params.pane],relationWords(v,params.pane));break;
 case 'phraseShelf':go('books',{cat:'词组'});break;
 case 'printBooks':show('选择要打印的词表',group(row('browse','在学词书','book-open',bookTitle(options.book),options.book),row('saved','生词本','bookmark',state.saved.length+' 词'),...state.notebooks.map((b,i)=>row('notebook',b.name,'notebook-tabs',b.words.length+' 词',i)))+'<p class="hint">进入词表后点「导出」，选择「保存为 PDF」。</p>');break;
 case 'reviewDay':{
  const d=trackDue().days[+v];
  if(d.list.length)collection(d.key+' · 待复习',d.list);
  else toast('这天暂无安排');
  break}
 case 'grade':close();advance(+v);break;
 default:return false;
 }
 return true;
}
function examplePattern(text){
 const escaped=text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 return new RegExp('(^|[^a-zA-ZéÉ])('+escaped+')(?=$|[^a-zA-ZéÉ])','ig');
}
function markedExample(text,form){
 const re=examplePattern(form);
 let end=0,html='';
 for(const m of text.matchAll(re)){
  html+=esc(text.slice(end,m.index)+m[1])+'<mark>'+esc(m[2])+'</mark>';
  end=m.index+m[0].length;
 }
 return html+esc(text.slice(end));
}
function clozeExample(w){
 return examples(w).find(([text,,,form])=>examplePattern(form||w).test(text));
}
function clozePrompt(w){
 const [en,cn,,form]=clozeExample(w);
 return '<h2>'+esc(en.replace(examplePattern(form||w),'$1______'))+'</h2><p>'+esc(cn)+'</p>'+
 (form&&form!==w?'<small>可填原形或句中的正确词形</small>':'');
}
