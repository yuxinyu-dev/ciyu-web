'use strict';
const key = globalThis.ciyuCloud?.key || 'ciyu.study.1';
const titles = {cet4:'大学英语四级', cet6:'大学英语六级', ky:'考研英语', custom:'我的词单'};
const labels = {cet4:'四级', cet6:'六级', ky:'考研', custom:'自选'};
const defaults = {scene:0, name:'词屿旅人', badge:'探索者', avatar:'', daily:true, sceneDay:dateKey(), goal:100, book:'cet4', accent:'en-GB', rate:1, auto:true, theme:'light', order:'recommended', meaning:false, size:1, session:20, review:100, include:false, spell:false, listen:false, split:false, explain:true, aid:'phr', reminder:'off'};
const scheduler=FSRS.fsrs({learning_steps:['10m'],relearning_steps:['10m']});
const ratings=[FSRS.Rating.Again,FSRS.Rating.Hard,FSRS.Rating.Good,FSRS.Rating.Easy];
const oldIntervals=[0,1,2,4,7,15,30,60,120];
defaults.learnMode='all';
defaults.freeGoal=30;
defaults.reviewMode='group';
const goalSizes=[...Array.from({length:20},(_,i)=>(i+1)*5),120,140,160,180,200];
const sessionSizes=[5,10,15,20,30,40,50];
const reviewSizes=[10,15,20,30,40,50,100];
function initial(){
  return {version:1, settings:{...defaults}, cards:{}, days:{}, saved:[], mistakes:[], notes:{}, custom:{}, imports:{}, quotes:[], sentences:[], notebooks:[], reviewResume:null, resume:null};
}
function dateKey(delta=0, now=new Date()){
  const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+delta,12);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
const own=(obj,w)=>Object.prototype.hasOwnProperty.call(obj,w);
const validWord=w=>typeof w==='string' && /^[a-zé][a-zé.' -]{0,59}$/.test(w) && !own(Object.prototype,w);
const timestamp=n=>Number.isFinite(n)&&Math.abs(n)<=8.64e15;
const counter=n=>Number.isSafeInteger(n)&&n>=0;
function restoreMemory(memory){
  if(!memory||!counter(memory.state)||memory.state>FSRS.State.Relearning)return null;
  const {state,stability,difficulty,elapsed_days,scheduled_days,learning_steps,reps,lapses,last_review}=memory;
  if(state===FSRS.State.New){
    if(stability!==0||difficulty!==0||last_review!==null)return null;
  }else if(!timestamp(last_review)||!Number.isFinite(stability)||stability<FSRS.S_MIN||
    stability>FSRS.S_MAX||!Number.isFinite(difficulty)||difficulty<1||difficulty>10)return null;
  if(![elapsed_days,scheduled_days,learning_steps,reps,lapses].every(counter))return null;
  return {state,stability,difficulty,elapsed_days,scheduled_days,learning_steps,reps,lapses,last_review};
}
function restore(raw){
  const data=JSON.parse(raw), out=initial();
  if(!data || data.version!==1 || !data.days || !data.cards || !data.settings || !data.settings.book || !data.settings.goal || !Array.isArray(data.saved))throw Error('请选择词屿导出的备份文件');
  for(const [k,v] of Object.entries(defaults)){
    if(typeof data.settings[k]===typeof v)out.settings[k]=data.settings[k];
  }
  const s=out.settings;
  if(s.learnMode!=='daily')s.learnMode='all';
  if(!goalSizes.includes(s.freeGoal))s.freeGoal=defaults.freeGoal;
  if(s.reviewMode!=='continuous')s.reviewMode='group';
  // Older versions disabled daily rotation as a side effect of swiping.
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s.sceneDay)||!Number.isFinite(Date.parse(s.sceneDay))||!own(data.settings,'sceneDay')){
    s.sceneDay=dateKey();
    s.daily=true;
  }
  if(!(own(catalog,s.book)||(/^user[0-9]+$/.test(s.book)&&own(data.imports||{},s.book))) || !goalSizes.includes(s.goal)
    || !['en-US','en-GB'].includes(s.accent) || !['light','dark','auto'].includes(s.theme)
    || !['alphabet','recommended','mix','unitMix'].includes(s.order) || !sessionSizes.includes(s.session)
    || ![.6,.8,1,1.2,1.5].includes(s.rate) || ![1,1.15,1.3].includes(s.size))throw Error('备份设置无效');
  for(const k of ['notes','custom']){
    for(const [w,v] of Object.entries(data[k]||{}))if(validWord(w)&&typeof v==='string')out[k][w]=v.slice(0,1000);
  }
  const known=w=>validWord(w)&&(own(lexicon,w)||own(out.custom,w));
  for(const [id,b] of Object.entries(data.imports||{})){
    if(!/^user[0-9]+$/.test(id)||typeof b.title!=='string'||!Array.isArray(b.words))continue;
    const words=[...new Set(b.words.filter(known))];
    if(words.length)out.imports[id]={title:b.title.slice(0,60),words};
  }
  if(!own(catalog,s.book)&&!own(out.imports,s.book))throw Error('备份缺少所选词书');
  if(!['off','08','12','18','21'].includes(s.reminder))s.reminder='off';
  if(!['phr','syn','fam','root'].includes(s.aid))s.aid='phr';
  for(const k of ['saved','mistakes'])out[k]=[...new Set((data[k]||[]).filter(known))];
  out.quotes=(data.quotes||[]).filter(n=>Number.isInteger(n)&&n>=0&&n<7);
  for(const [w,c] of Object.entries(data.cards)){
    if(!known(w)||!c||!timestamp(c.due))continue;
    const card={due:c.due,mastered:!!c.mastered,created:String(c.created).slice(0,10)};
    const memory=restoreMemory(c.fsrs);
    if(memory)out.cards[w]={...card,fsrs:memory};
    else if(counter(c.level)&&c.level<oldIntervals.length)out.cards[w]={...card,level:c.level};
  }
  for(const [day,v] of Object.entries(data.days)){
    if(!/^\d{4}-\d\d-\d\d$/.test(day))continue;
    out.days[day]={learn:v.learn.filter(known), review:v.review.filter(known),
      seconds:+v.seconds||0,correct:+v.correct||0,total:+v.total||0};
    for(const [id,r] of Object.entries(v.rounds||{})){
      if(!(own(catalog,id)||own(out.imports,id))||!r||!counter(r.round)||r.round<2||
        !goalSizes.includes(r.target)||!counter(r.start)||r.start>v.learn.length)continue;
      const rounds=out.days[day].rounds??={};
      rounds[id]={round:r.round,target:r.target,start:v.learn.slice(0,r.start).filter(known).length};
    }
  }
  out.sentences=(data.sentences||[]).filter(v=>Array.isArray(v)&&(v.length===3||v.length===4)&&v.every(a=>typeof a==='string'));
  out.notebooks=(data.notebooks||[]).map(b=>({name:String(b.name).slice(0,30), words:b.words.filter(known)}));
  if(!Number.isInteger(s.scene)||s.scene<0||s.scene>20)s.scene=0;
  if(!reviewSizes.includes(s.review))s.review=100;
  for(const r of [data.resume,data.reviewResume]){
  if(r&&r.book===s.book&&Array.isArray(r.queue)&&r.queue.every(known)&&r.queue.length&&r.day===dateKey()){
    const list=Array.isArray(r.list)?r.list.filter(known):[];
    const words=new Set(list.length?list:r.queue);
    const saved={
      type:r.type==='due'?'due':'fresh',book:r.book,queue:r.queue,day:r.day,
      done:Number(r.done)||0,total:Number(r.total)||0,initial:Math.max(0,Number(r.initial)||0),list,
      again:Array.isArray(r.again)?r.again.filter(known):[],
      wrong:Array.isArray(r.wrong)?r.wrong.filter(known):[]
    };
    if(r.rounds&&typeof r.rounds==='object'&&!Array.isArray(r.rounds)){
      saved.rounds=Object.fromEntries(Object.entries(r.rounds).filter(([w,round])=>
        words.has(w)&&Number.isInteger(round)&&round>=0&&round<=2));
    }
    if(Array.isArray(r.missed))saved.missed=[...new Set(r.missed.filter(w=>words.has(w)))];
    if(typeof r.split==='boolean')saved.split=r.split;
    if(saved.type==='due'&&typeof restoreReview==='function'&&!restoreReview(saved,r,s,known))continue;
    if(saved.type==='due')out.reviewResume=saved;
    else out.resume=saved;
  }
  }
  return out;
}
function readLocal(){
  try{return restore(localStorage.getItem(key))}catch{return initial()}
}
const state=readLocal(), options=state.settings;
installBooks();
function save(){
  try{
    if(globalThis.ciyuCloud) return ciyuCloud.persist(state);
    localStorage.setItem(key,JSON.stringify(state));return true
  }
  catch{toast('存储空间不足，请先导出备份');return false}
}
const entry=w=>own(lexicon,w)?lexicon[w]:{c:state.custom[w]||''};
function dayLog(day=dateKey()){
  return state.days[day]??(state.days[day]={learn:[],review:[],seconds:0,total:0,correct:0});
}
const activeDay=d=>!!(d&&(d.learn.length+d.review.length+d.total));
function hash(w){
  let h=0;for(const c of w)h=Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0;
}
function bookWords(id=options.book){
  const list=id==='custom'?Object.keys(state.custom):state.imports[id]?.words||lists[id]||[];
  if(options.order==='unitMix'){
    const result=[];
    for(let i=0;i<list.length;i+=50)result.push(...list.slice(i,i+50).sort((a,b)=>hash(a)-hash(b)));
    return result;
  }
  if(options.order==='alphabet')return [...list].sort();
  if(options.order==='mix')return [...list].sort((a,b)=>hash(a)-hash(b));
  return list;
}
function plan(id=options.book){
  const book=bookWords(id);
  const all=options.include&&id===options.book?[...new Set([...state.saved,...book])]:book,today=dayLog(),cards=state.cards,now=Date.now();
  const seen=all.filter(w=>own(cards,w)), left=all.filter(w=>!own(cards,w));
  const due=seen.filter(w=>!cards[w].mastered&&cards[w].due<=now).sort((a,b)=>cards[a].due-cards[b].due);
  const active=today.rounds?.[id], round=active?.round??1, target=active?.target??options.goal;
  const todaySet=new Set(today.learn),todayWords=seen.filter(w=>todaySet.has(w));
  const logged=active&&new Set(today.learn.slice(active.start));
  const completed=active?todayWords.filter(w=>logged.has(w)):todayWords, learned=completed.length;
  const fresh=left.slice(0,Math.max(0,target-learned));
  return {all,bookTotal:book.length,seen,left,due,fresh,learned,completed,round,target,todayWords};
}
function setDailyGoal(n){
  if(!goalSizes.includes(n))return false;
  const active=dayLog().rounds?.[options.book];
  if(active)active.target=n;
  else options.goal=n;
  return true;
}
function beginNextRound(goal){
  if(!goalSizes.includes(goal))return false;
  const p=plan();
  if(p.fresh.length||!p.left.length)return false;
  const today=dayLog(), rounds=today.rounds??={};
  rounds[options.book]={round:p.round+1,target:goal,start:today.learn.length};
  options.learnMode='daily';
  state.resume=null;
  return true;
}
function learningPlan(p=plan()){
  const daily=options.learnMode==='daily';
  const seen=daily?p.completed:p.seen;
  const left=daily?p.fresh:p.left;
  const words=daily?[...left,...seen]:p.all;
  const taskDone=daily?p.learned:p.todayWords.length;
  const target=daily?p.target:options.freeGoal;
  const taskLeft=Math.min(left.length,Math.max(0,target-taskDone));
  return {daily,seen,left,words,total:words.length,done:seen.length,remaining:left.length,round:daily?p.round:1,target,
    taskDone,taskLeft,taskTotal:Math.min(target,taskDone+left.length),
    canExtend:daily&&!left.length&&p.left.length>0};
}
function previousMemory(prev,now){
  if(prev?.fsrs){
    return {...prev.fsrs,due:prev.due,last_review:prev.fsrs.last_review===null?
      null:Math.min(prev.fsrs.last_review,+now)};
  }
  const empty=FSRS.createEmptyCard(now);
  if(!prev)return empty;
  const interval=oldIntervals[prev.level];
  if(!interval){
    const estimate=prev.due-10*60000;
    const last=new Date(timestamp(estimate)?Math.min(estimate,+now):+now);
    return scheduler.next(FSRS.createEmptyCard(last),last,FSRS.Rating.Again).card;
  }
  // A legacy card records its interval and due date, with no review history.
  const last=new Date(prev.due);
  last.setDate(last.getDate()-interval);
  return {...empty,due:prev.due,state:FSRS.State.Review,stability:interval,
    difficulty:scheduler.init_difficulty(FSRS.Rating.Good),scheduled_days:interval,
    last_review:new Date(timestamp(+last)?Math.min(+last,+now):+now)};
}
function storedCard(memory,created,mastered,due=+memory.due){
  const {due:_,last_review,...values}=memory;
  return {due,mastered,created,fsrs:{...values,last_review:last_review==null?null:+last_review}};
}
function relearn(w){
  const prev=state.cards[w];
  if(!prev?.mastered)return;
  state.cards[w]=storedCard(FSRS.createEmptyCard(),prev.created,false);
}
function schedule(w,score){
  if(!Number.isInteger(score)||score<0||score>4)return;
  const prev=state.cards[w],now=new Date(),day=dateKey(0,now);
  const created=prev?.created||day;
  if(score===4){
    state.cards[w]=prev?{...prev,mastered:true}:storedCard(FSRS.createEmptyCard(now),created,true);
  }else{
    const next=scheduler.next(previousMemory(prev,now),now,ratings[score]).card;
    // Day-based reviews join the local day's queue at midnight. Short steps use the exact due time.
    const due=next.scheduled_days>0
      ? +new Date(now.getFullYear(),now.getMonth(),now.getDate()+next.scheduled_days)
      : +next.due;
    state.cards[w]=storedCard(next,created,false,due);
  }
  const today=dayLog(day),log=prev?today.review:today.learn;
  if(!log.includes(w)&&!today.learn.includes(w))log.push(w);
  if(score===0)markWrong(w);
  if(score>=2)state.mistakes=state.mistakes.filter(a=>a!==w);
}
function markWrong(w){if(!state.mistakes.includes(w))state.mistakes.unshift(w)}
function shuffle(list){
  const r=[...list];
  for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}
  return r;
}
function readList(raw){
  const valid={}, errors=[];
  for(const s of raw.replace(/^\uFEFF/,'').split(/\r?\n/)){
    if(!s.trim()||/^"?(?:word|英文|单词)"?[,，\t]"?(?:definition|meaning|中文|释义|translation)"?$/i.test(s.trim()))continue;
    const line=s.trim().replace(/^"|"$/g,'').replace(/"[,，]"/,'\t');
    const split=line.match(/^([a-zA-ZéÉ.' -]+?)\s*(?:[\t,，;；|]| +(?=[^\x00-\x7f]))\s*(.+)$/);
    const w=(split?split[1]:line).trim().toLowerCase(), def=split?split[2].trim():'';
    if(!validWord(w)||(!own(lexicon,w)&&!def&&!own(state.custom,w))){errors.push(line.slice(0,40));continue}
    valid[w]=(def||state.custom[w]||'').slice(0,500);
  }
  return {valid,errors};
}
