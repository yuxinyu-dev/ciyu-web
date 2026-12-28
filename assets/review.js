'use strict';

// The current chapter uses the regular session checkpoint. Only the unvisited
// tail and earlier chapters' mistakes need extra space in the backup.
function reviewChapter(pending,missed=[],chapter=1,consolidating=false){
 if(!pending.length){
  if(!missed.length)return null;
  pending=missed;
  missed=[];
  consolidating=true;
 }
 const list=pending.slice(0,options.review),day=dateKey(),book=options.book;
 return {type:'due',day,book,list,queue:list,done:0,total:list.length,initial:0,wrong:[],again:[],
  missed:consolidating?list:[],rounds:consolidating?Object.fromEntries(list.map(w=>[w,1])):{},
  flow:{day,book,chapter,consolidating,pending:pending.slice(list.length),missed}};
}
function deferReview(s){
 return s.type==='due'&&!!s.flow&&!s.flow.consolidating;
}
function nextReviewChapter(s){
 const {pending,missed,chapter,consolidating}=s.flow;
 // Until the last answer, mistakes live in s.wrong so that undo works.
 return reviewChapter(pending,consolidating?[]:missed.concat(s.wrong),chapter+1,consolidating);
}
function checkpointReview(s){
 if(!s.flow)return;
 if(options.reviewMode!=='continuous'||s.flow.day!==dateKey()||s.flow.book!==options.book){
  state.reviewResume=null;
  return;
 }
 if(s.queue.length)state.reviewResume.flow=s.flow;
 else state.reviewResume=nextReviewChapter(s);
}
function restoreReview(saved,raw,settings,known){
 const f=raw.flow;
 if(settings.reviewMode!=='continuous')return !f;
 if(!f||!Number.isSafeInteger(f.chapter)||f.chapter<1||
    typeof f.consolidating!=='boolean'||!Array.isArray(f.pending)||!Array.isArray(f.missed))return false;
 const used=new Set([...saved.list,...saved.queue]);
 function unique(w){
  if(!known(w)||used.has(w))return false;
  used.add(w);return true;
 }
 saved.flow={book:saved.book,day:saved.day,chapter:f.chapter,consolidating:f.consolidating,
  pending:f.pending.filter(unique),missed:f.consolidating?[]:f.missed.filter(unique)};
 return true;
}
function reviewSession(due){
 const r=state.reviewResume,continuous=options.reviewMode==='continuous';
 if(r&&r.type==='due'&&r.book===options.book&&r.day===dateKey()&&!!r.flow===continuous){
  const allowed=new Set(due),queued=new Set(r.queue),again=new Set(r.again);
  // A failed listening question in a group may already have a future FSRS date.
  const eligible=w=>allowed.has(w)||(again.has(w)&&state.cards[w]&&!state.cards[w].mastered);
  const queue=r.queue.filter(eligible);
  const list=r.list.filter(w=>!queued.has(w)||eligible(w));
  const words=new Set(list);
  const wrong=r.wrong.filter(w=>words.has(w)&&!state.cards[w]?.mastered);
  const active={...r,queue,list,wrong,total:r.done+queue.length};
  if(r.flow)active.flow={...r.flow,pending:r.flow.pending.filter(w=>allowed.has(w)),
   missed:r.flow.missed.filter(w=>allowed.has(w))};
  if(queue.length)return active;
  if(active.flow){
   const next=nextReviewChapter(active);
   if(next)return next;
  }
 }
 return continuous?reviewChapter(due):null;
}
function reviewProgress(s){
 if(!s.flow)return {remaining:plan().due.length,missed:0};
 const {pending,missed,consolidating}=s.flow;
 // A word can be marked familiar from its detail page during the summary.
 const count=words=>words.reduce((n,w)=>n+(state.cards[w]?.mastered?0:1),0);
 const left=s.queue.length+count(pending);
 if(consolidating)return {remaining:left,missed:left};
 const deferred=count(missed)+count(s.wrong);
 return {remaining:left+deferred,missed:deferred};
}
