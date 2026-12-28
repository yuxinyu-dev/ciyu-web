'use strict';

function reviewChoices(w){
 const choices=questionChoices(w);
 const neighbor={counsel:'council',council:'counsel',accord:'record',affect:'effect',effect:'affect',adapt:'adopt',adopt:'adapt'}[w];
 if(neighbor&&own(lexicon,neighbor)&&!choices.includes(neighbor)&&short(w)!==short(neighbor)){
  const i=choices.findIndex(x=>x!==w);
  if(i>=0)choices[i]=neighbor;
 }
 return choices;
}

function reviewSentence(text,form){
 const re=examplePattern(form);
 const tokens=str=>str.split(/([a-zA-ZéÉ]+(?:['’-][a-zA-ZéÉ]+)*)/).map((t,i)=>{
  if(!(i%2))return esc(t);
  const key=t.toLowerCase();
  const base=[key,key.replace(/ies$/,'y'),key.replace(/s$/,''),key.replace(/(ed|ing|es)$/,''),key.replace(/(d|ing)$/,'')+(key.endsWith('ing')?'e':'')].find(x=>own(lexicon,x)||own(state.custom,x));
  return base?btn('reviewLookup',esc(t),'lookupToken',base):esc(t);
 }).join('');
 let end=0,html='';
 for(const m of text.matchAll(re)){
  html+=tokens(text.slice(end,m.index)+m[1])+'<mark>'+esc(m[2])+'</mark>';
  end=m.index+m[0].length;
 }
 return html+tokens(text.slice(end));
}

function reviewScreen(w,s){
 const header=lessonHeader(w,s),sentence=examples(w),i=s.example;
 const wrap=body=>'<div class="immersion reviewStudy '+(s.flipped?'answers':'')+'">'+header+body+'</div>';
 const hide=s.reviewPrompt==='reverse'&&!s.flipped;
 const meaning='<div class="gloss reviewGloss">'+esc(state.custom[w]||entry(w).c)+'</div>';
 if(hide)return wrap('<div class="maskedWord" aria-label="请回想英文单词"><i></i><i></i></div>'+meaning+
  '<p class="reverseHint">一眼就能想起，选「认识」<br>想了一会儿才记起，选「模糊」</p>'+
  '<div class="lessonFoot">'+btn('recall','认识','lineGreen',1)+btn('recall','模糊','lineAmber','fuzzy')+btn('recall','不认识','lineRed',0)+'</div>');
 const head='<div class="headword"><h1 class="'+(w.length>13?'long':'')+'">'+toggleWord(w,s)+(s.recall===true&&s.reviewGrade!==1?I('circle-check',18):'')+'</h1>'+
  btn('say','<span>'+accentName()+' '+I('volume-2',13)+'</span>'+phon(w),'sound',w,'朗读单词')+'</div>';
 if(!s.flipped){
  const buttons=s.opts.map(x=>{
   const revealed=s.revealed.has(x);
   const label=(revealed?'<b>'+esc(wordSpelling(x))+'</b>':'')+compactSense(short(x));
   return btn('lessonChoice',label,'pick'+(revealed?(x===w?' match':' mismatch'):''),x);
  }).join('');
  const compare=s.answer&&!s.answer.ok&&s.revealed.has(w);
  return wrap(head+'<div class="choices">'+buttons+'</div><div class="lessonFoot">'+
   (compare?btn('reviewCompare','错选辨析','lineAmber'):'')+btn('flip',s.answer?'继续':'看答案',s.answer?'lineGreen':'lineRed')+'</div>');
 }
 const grade=s.reviewGrade??(s.recall===false?0:2);
 const next=btn('rate',s.queue.length===1&&stage(s)===2&&grade>0?'完成本组':'下一词','lineGreen',grade);
 if(s.cardOpen&&sentence.length){
  const [en,cn,src,form]=sentence[i];
  const saved=state.sentences.some(x=>x[0]===en);
  return '<div class="immersion reviewStudy"><article class="contextDeck"><div class="contextTop"><div class="row spread"><small>'+esc(src?.startsWith('#')?'Tatoeba · CC BY 2.0 FR '+src:src||'词屿 · 自编例句')+'</small>'+icon('say','volume-2','朗读例句',en)+'</div>'+
    '<div class="contextText">'+reviewSentence(en,form||w)+'</div><p>'+esc(cn)+'</p><div class="row spread">'+icon('starEx','star',saved?'移出句库':'加入句库',w+'|'+i,saved?'on':'')+'<span>'+(i+1)+' / '+sentence.length+'</span></div></div>'+
    '<div class="contextMeaning">'+btn('detail',esc(wordSpelling(w))+' '+I('chevron-right',16),'',w)+meaning+'</div></article>'+
    (sentence.length>1?'<div class="deckNav">'+icon('reviewPage','chevron-left','上一例句',-1)+'语境例句'+icon('reviewPage','chevron-right','下一例句',1)+'</div>':'')+
    '<div class="lessonFoot">'+next+btn('closeCard','收起卡片','lineRed')+'</div></div>';
 }
 const ex=sentence.length?'<div class="glassEx">'+exampleCard(w,sentence[i],i,true)+btn('openCard','展开卡片 '+I('layers',15),'openContext')+'</div>':'';
 const clarify=s.answer&&!s.answer.ok&&options.explain?'<p class="misread">你选了 '+btn('reviewCompare',esc(s.answer.value)+' · 错选辨析')+'</p>':'';
 const panel=panePanel(w,s,'card')||'<div class="plainAid">'+btn('detail','查看更多释义 '+I('chevron-right',16),'',w)+'</div>';
 return wrap(head+meaning+clarify+ex+panel+'<div class="lessonFoot">'+next+(s.recall===true?btn('rate','记错了','lineRed',0):'')+'</div>');
}

function closeReviewCard(){
 stopSound();session.cardOpen=false;render();window.scrollTo(0,0);
}
function handleReviewCard(a,v){
 const s=session;
 if(page!=='session'||s?.type!=='due'||s.mode!=='learn')return false;
 const w=s.queue[0];
 const reveal=grade=>{
  s.reviewGrade=grade;s.flipped=true;render();window.scrollTo(0,0);
  if(options.auto)speak(w);
 };
 switch(a){
 case 'recall':
  if(s.reviewPrompt!=='reverse')return false;
  s.recall=v!=='0';reveal(v==='fuzzy'?1:v==='1'?2:0);break;
 case 'lessonChoice':
  if(s.reviewPrompt!=='choice')return false;
  if(!s.answer)s.answer={ok:v===w,value:v};
  s.revealed.add(v);
  if(s.answer.ok||!options.explain)reveal(s.answer.ok?2:0);
  else {render();if(options.auto)speak(v)}
  break;
 case 'flip':
  if(s.reviewPrompt!=='choice')return false;
  if(!s.answer)s.recall=false;
  reveal(0);break;
 case 'reviewCompare':{
  const wrong=s.answer.value;
  show('错选辨析',[w,wrong].map(x=>'<section class="compareEntry"><div class="row spread">'+btn('detail',esc(wordSpelling(x))+' '+I('chevron-right',15),'',x)+icon('say','volume-2','朗读 '+x,x)+'</div><p>'+esc(entry(x).c)+'</p><small>'+esc(examples(x)[0]?.[0])+'</small></section>').join(''));break}
 case 'reviewLookup':
  show(wordSpelling(v),'<div class="row">'+phon(v)+icon('say','volume-2','朗读 '+v,v)+bookmark(v)+'</div><p class="reviewGloss">'+esc(entry(v).c)+'</p>'+btn('detail','查看详细释义','wide neutral',v));
  if(options.auto)speak(v);break;
 case 'openCard':s.cardOpen=true;render();window.scrollTo(0,0);if(options.auto)speak(examples(w)[s.example][0]);break;
 case 'closeCard':closeReviewCard();break;
 case 'reviewPage':{
  const all=examples(w);s.example=(s.example+all.length+Number(v))%all.length;
  render();if(options.auto)speak(all[s.example][0]);break}
 case 'split':if(!s.flipped&&s.reviewPrompt==='reverse'){toast('回想后再查看拼写');break}return false;
 default:return false;
 }
 return true;
}
