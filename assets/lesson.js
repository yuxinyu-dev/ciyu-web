'use strict';
const panes={fam:'派生',root:'词根',phr:'词组搭配',syn:'近义'};
const accentName=()=>options.accent==='en-GB'?'英':'美';
function relatedRows(w){
 const words=[...(entry(w).fam||[])];words.splice(Math.min(2,words.length),0,w);
 if(words.length===1)return '';
 return words.map(a=>`<div class="family ${a===w?'current':''}">${btn(a===w?'say':'detail',`<b>${esc(a)}</b> <span>${esc(short(a))}</span>`,'',a)}<small>${(entry(a).b||[]).map(k=>labels[k]).join(' · ')}</small></div>`).join('');
}
function synonymGroups(w){
 const e=entry(w);
 const list=e.senses?.length?e.senses:(e.syn?.length||e.ant?.length?[{gloss:short(w),syn:e.syn,ant:e.ant}]:[]);
 const links=words=>(words||[]).map(a=>btn('detail',esc(a),'nearlink',a)).join(' <i>/</i> ');
 return list.map(s=>`<section class="sense"><small>${esc(s.gloss)}</small>${links(s.syn)}${s.ant?.length?'<p><span>反义</span> '+links(s.ant)+'</p>':''}</section>`).join('');
}
function memoryData(w,full){
 const e=entry(w);
 const phr=(e.phr||[]).map(text=>{
 const pair=full&&phraseParts(text);
 if(pair)return '<div class="studyPhrase">'+btn('detail','<b>'+esc(pair[0])+'</b> '+esc(pair[1]),'',pair[0])+icon('say','volume-2','朗读搭配',pair[0],'',17)+'</div>';
 const match=text.match(/^([a-zA-Z….'’ \-]+?)\s+(?=[\u3400-\u9fff])/);
 const phrase=match?match[1]:text;
 return `<div class="phrase">${btn('say',esc(phrase),'',phrase)} ${esc(text.slice(phrase.length))}</div>`;
 }).join('');
 const root=[...new Set([e.root,e.note].filter(Boolean))].map(t=>'<p>'+esc(t)+'</p>').join('');
 return {fam:relatedRows(w),syn:synonymGroups(w),root,phr};
}
function panePanel(w,model,context){
 const data=memoryData(w,context==='full'),keys=Object.keys(panes).filter(k=>data[k]);
 if(!keys.length)return '';
 const k=keys.includes(model.pane)?model.pane:(keys.includes(options.aid)?options.aid:keys[0]);
 model.pane=k;
 const full=context==='full';
 return `<div class="memory ${full?'expanded':''}">
 <div class="inside"><div class="paneText">${data[k]}</div>
 ${!full?btn('expandPane','查看全部'+({fam:'派生词',syn:'近义词',root:'词根助记',phr:'词组搭配'}[k])+I('chevron-right',14),'showAll',w):''}</div>
 <div class="paneBar">${keys.map(key=>btn('pane',panes[key],k===key?'chosen':'',key)).join('')}
 <div class="paneTools">${icon('note','pen-line','写笔记',w,'',17)}${icon('detail','book-open','双解词典',w,'',17)}</div></div>
 </div>`;
}
function readPane(){
 const w=params.w;
 const links=relationWords(w,params.pane);
 return subbar(w,bookmark(w))+panePanel(w,params,'full')+
 (links.length>(params.pane==='phr'?0:1)?btn('relationList','查看并练习这组词 · '+links.length+' 词','wide neutral',w):'')+
 `<div class="libraryFoot">${btn('addTo',I('plus',16)+'加入单词本','soft',w)}
 ${btn('detail','查看词典'+I('chevron-right',15),'link',w)}</div>`;
}
function lessonHeader(w,s){
 const progress=s.done+Number(s.type==='due'&&s.flipped&&s.recall===true&&stage(s)===2),max=s.list.length;
 const on=state.saved.includes(w);
 return `<div class="lessonBar">${icon('back','chevron-left','退出学习')}<span>${s.demo?'试练 ':''}${progress} / ${max}</span>${s.type==='due'?'':'<span class="roundName">'+['初识','语境','回忆'][stage(s)]+'</span>'}
 ${s.undo?icon('undo','undo-2','撤销上一词'):'<span class="disabled">'+I('undo-2')+'</span>'}
 ${btn('save',I('star',20,on?'currentColor':'none'),'icon '+(on?'on':''),w,on?'移出生词本':'加入生词本')}
 ${btn('split','abc','under','','切换单词拆分')}${btn('rate','熟','under',4,'标为熟词')}
 ${icon('wordMenu','ellipsis','更多',w)}</div>`;
}
function questionChoices(w){
 const e=entry(w);
 const pos=short(w).match(/^[a-z]+\./)?.[0],family=new Set([w,...e.syn||[],...e.fam||[]]);
 const pool=shuffle(lists[options.book]||lists.cet4);
 const choices=[w], meanings=new Set([short(w)]);
 const glosses=x=>short(x).split(/[；;、，,。\s]+/).filter(g=>/^[一-龥]{2,}$/.test(g));
 const correct=new Set(glosses(w));
 function add(x){
 if(!x||family.has(x)||meanings.has(short(x))||!short(x)||short(x).length>62||glosses(x).some(g=>correct.has(g)))return;
 choices.push(x);meanings.add(short(x));
 }
 // One spelling neighbour makes the comparison useful without giving away the answer.
 if(w.length>=4){
  const close=pool.find(x=>x.length===w.length+1&&(x.startsWith(w)||x.endsWith(w))&&!family.has(x));
  if(close)add(close);
 }
 for(const x of pool){
 if((!pos||short(x).startsWith(pos))&&Math.abs(x.length-w.length)<4)add(x);
 if(choices.length===4)break;
 }
 if(choices.length<4)for(const x of shuffle(lists.cet4)){add(x);if(choices.length===4)break}
 return shuffle(choices);
}
function compactSense(t){
 const m=t.match(/^([a-z]+\.)\s*(.+)/i);
 return m?`<small>${esc(m[1])}</small>${esc(m[2])}`:esc(t);
}
function immersion(w,s){
 const e=entry(w),visible=s.flipped;
 const dots='<span class="roundDots" aria-label="第 '+(stage(s)+1)+' 关">'+[0,1,2].map(i=>'<i class="'+(i<stage(s)?'done':i===stage(s)?'current':'')+'"></i>').join('')+'</span>';
 const head=`<div class="headword"><h1 class="${w.length>13?'long':''}">${toggleWord(w,s)}${visible&&stage(s)===2&&s.recall?I('circle-check',18):dots}</h1>
 ${btn('say','<span>'+accentName()+' '+I('volume-2',13)+'</span>'+phon(w),'sound',w,'朗读单词')}
 </div>`;
 const progress=lessonHeader(w,s);
 if(!visible)return `<div class="immersion">${progress}${head}${stage(s)===0?choiceRound(w,s):recallCard(w,s)}</div>`;
 const sentence=examples(w),idx=s.example||0;
 const incorrect=s.answer&&!s.answer.ok;
 const missed=incorrect||s.recall===false;
 const ex=sentence.length?`<div class="glassEx">${exampleCard(w,sentence[idx],idx)}${sentence.length>1?btn('another','换一句　'+(idx+1)+' / '+sentence.length,'another'):''}</div>`:'';
 const clarify=incorrect&&options.explain?`<p class="misread">你选的是 ${btn('detail',esc(s.answer.value),'',s.answer.value)} · ${esc(short(s.answer.value))}</p>`:'';
 const panel=panePanel(w,s,'card');
 return `<div class="immersion answers">${progress}${head}<div class="gloss">${esc(short(w))}</div>${clarify}
 ${ex}${panel||`<div class="plainAid">${esc(e.e||state.notes[w]||'')}<div>${btn('note',I('pen-line',17)+'写笔记','',w)} ${btn('detail',I('book-open',17)+'查看词典','',w)}</div></div>`}
 <div class="lessonFoot">${btn('rate',missed?'稍后再练':s.queue.length===1&&stage(s)===2?'完成本组':'下一词','lineGreen',missed?0:2)}${missed?'':btn('rate','记错了','lineRed',0)}</div></div>`;
}
function capture(s,w){
 const log=dayLog();
 s.undo={w,day:dateKey(),card:state.cards[w],learn:[...log.learn],review:[...log.review],correct:log.correct,attempts:log.total,
  rounds:{...s.rounds},missed:new Set(s.missed),split:s.split,mistakes:[...state.mistakes],queue:[...s.queue],wrong:[...s.wrong],again:new Set(s.again),total:s.total,done:s.done};
}
function handleLesson(a,v){
 const s=session,model=page==='session'?s:params;
 switch(a){
 case 'lessonChoice':chooseMeaning(s,v);break;
 case 'contextHint':s.hint=true;render();break;
 case 'recall':s.recall=v==='1';s.flipped=true;render();window.scrollTo(0,0);if(options.auto)speak(s.queue[0]);break;
 case 'undo':{
 const u=s.undo;if(!u)break;
 if(u.card)state.cards[u.w]=u.card;else delete state.cards[u.w];
 Object.assign(dayLog(u.day),{learn:u.learn,review:u.review,correct:u.correct,total:u.attempts});state.mistakes=u.mistakes;
 Object.assign(s,{rounds:u.rounds,missed:u.missed,queue:u.queue,wrong:u.wrong,again:u.again,done:u.done,total:u.total,undo:null});prepare();s.split=u.split;checkpoint(s);render();break}
 case 'split':switchSplit(v||s.queue[0],model);break;
 case 'another':s.example=((s.example||0)+1)%examples(s.queue[0]).length;render();break;
 case 'expandPane':go('associations',{w:v,pane:model.pane});break;
 case 'pane':model.pane=v;render();break;
 case 'wordMenu':{
 const grades=s.flipped&&stage(s)===2&&s.recall===true?'<p class="hint">这次记得怎么样？选择后进入下一词。FSRS 会根据评分安排复习。</p><div class="gradeChoices">'+['忘记','困难','记得','轻松'].map((label,i)=>btn('grade',label,'',i)).join('')+'</div>':'';
 show(v,group(row('detail','查看词典','book-open','',v),row('note','写笔记','pen-line','',v),row('addTo','加入单词本','plus','',v),row('prefs','学习偏好','sliders-horizontal'))+grades);break}
 default:return false;
 }
 return true;
}
