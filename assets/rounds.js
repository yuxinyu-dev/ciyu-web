'use strict';
function stage(s){return s.rounds[s.queue[0]]??(s.type==='fresh'?0:2)}
function splitEnabled(model){
 return model.split??(model===session&&model.flipped&&options.split);
}
function toggleWord(w,model){
 const e=entry(w),word=wordSpelling(w);
 if(!e.split?.includes('·')||e.split.split('·').join('').toLowerCase()!==word.toLowerCase())return esc(word);
 const on=!!splitEnabled(model);
 let i=0;
 const html=on?e.split.split('·').map((part,j)=>{
  const str=esc(word.slice(i,i+part.length));i+=part.length;
  return j===e.stress?'<span class="stressed">'+str+'</span>':str;
 }).join('<span class="syllableDot">·</span>'):esc(word);
 return '<button type="button" class="wordToggle" lang="en" aria-pressed="'+on+'" aria-label="'+esc(word)+(on?'，恢复完整拼写':'，按音节拆分')+'" data-act="split" data-v="'+esc(w)+'">'+html+'</button>';
}
function switchSplit(w,model){
 const el=$('.headword .wordToggle');
 if(!el)return toast(entry(w).split===w?'单音节，保持完整拼写':'这个词暂无可靠的分音标注');
 model.split=!splitEnabled(model);
 const focused=document.activeElement===el;
 el.outerHTML=toggleWord(w,model);
 if(focused) $('.headword .wordToggle').focus({preventScroll:true});
 if(model===session&&session.type)checkpoint(session);
}
function checkpoint(s){
 if(s.demo)return;
 const key=s.type==='due'?'reviewResume':'resume';
 state[key]=s.queue.length?{day:dateKey(),type:s.type,book:options.book,queue:[...s.queue],done:s.done,total:s.total,again:[...s.again],
  wrong:[...s.wrong],list:s.list,initial:s.initial,rounds:{...s.rounds},missed:[...s.missed],split:s.split}:null;
 if(s.type==='due')checkpointReview(s);
 save();
}
function commitRound(s,w,score){
 const step=stage(s);
 capture(s,w);
 if((s.answer?.ok===false||s.recall===false)&&score!==4)score=0;
 if(!s.demo&&(s.answer||s.recall!=null)){
  const log=dayLog();log.total++;
  if(score>0&&score!==4)log.correct++;
 }
 s.queue.shift();
 if(score===0){
  if(!s.wrong.includes(w))s.wrong.push(w);
  s.missed.add(w);if(!s.demo)markWrong(w);
  if(deferReview(s)){s.done++;return}
  s.rounds[w]=Math.max(0,step-1);
 }else if(score!==4&&step<2){
  s.rounds[w]=step+1;
 }else{
  // Only a completed word gets a long-term memory update.
  if(!s.demo)schedule(w,score===4?4:s.missed.has(w)?1:score);
  s.done++;
  return;
 }
 const gap=score===0?2:step===0?3:5;
 s.queue.splice(Math.min(gap,s.queue.length),0,w);
}
function recallCard(w,s){
 const second=stage(s)===1;
 const example=examples(w)[0],phrase=entry(w).phr?.[0];
 const context=example?markedExample(example[0],example[3]||w)+icon('say','volume-2','朗读例句',example[0]):
  phrase?esc(phrase.split(/[\u3400-\u9fff]/)[0]):'在脑中用这个词造个句子，再回想它的意思。';
 const hint=example?.[1]||phrase||entry(w).e?.split('\n')[0]||short(w);
 return '<div class="recallBody">'+(second?
  '<div class="recallExample">'+context+(s.hint?'<p>'+esc(hint)+'</p>':'')+'</div>'+
  (s.hint?'':btn('contextHint',I('lightbulb',20)+' 提示一下','revealHint')):
  '<p class="recallHint">最后一关，试着不看提示说出词义。</p>')+
  '</div><div class="lessonFoot">'+btn('recall','认识','lineGreen',1)+btn('recall','不认识','lineRed',0)+'</div>';
}
function choiceRound(w,s){
 const comparing=!!s.answer;
 const text=comparing?'点其他选项，看看容易混淆的词。':'先回想词义，再选择答案。';
 const buttons=s.opts.map(x=>{
  const revealed=s.revealed.has(x);
  const cls=revealed?(x===w?' match':' mismatch'):'';
  return btn('lessonChoice',(revealed?'<b>'+esc(x)+'</b>':'')+compactSense(short(x)),'pick'+cls,x);
 }).join('');
 return '<p class="guide">'+text+'</p><div class="choices">'+buttons+'</div><div class="lessonFoot">'+
  btn('flip',comparing?'继续':'看答案',comparing?'lineGreen':'lineRed')+'</div>';
}
function chooseMeaning(s,v){
 const w=s.queue[0];
 if(!s.answer)s.answer={ok:w===v,value:v};
 s.revealed.add(v);
 if(s.answer.ok||!options.explain)s.flipped=true;
 render();
 if(options.auto)speak(s.flipped?w:v);
 if(s.flipped)window.scrollTo(0,0);
}
