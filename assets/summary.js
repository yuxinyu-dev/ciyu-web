'use strict';
/* Kept independent from the practice-mode finish screen. */
function summaryDue(w, now=Date.now()){
 const card=state.cards[w];
 if(card?.mastered)return {key:'mastered',label:'已标为熟词',order:Infinity,time:'不再安排复习'};
 const due=card?.due;
 if(!Number.isFinite(due)||!Number.isFinite(new Date(due).getTime()))return {key:'none',label:'暂无复习安排',order:Infinity,time:'暂无安排'};
 const date=new Date(due),key=dateKey(0,date),today=dateKey(),tomorrow=dateKey(1);
 const label=due<=now?'待复习':key===today?'今天复习':key===tomorrow?'明天复习':`${date.getFullYear()} 年 ${date.getMonth()+1} 月 ${date.getDate()} 日复习`;
 const time=String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0');
 return {key:due<=now?'overdue':key,label,order:due<=now?0:due,time:(due<=now?`${date.getMonth()+1}/${date.getDate()} `:'')+time};
}
function summaryToggle(action,label,on){
 return btn(action,`${esc(label)}<span class="summarySwitch" aria-hidden="true"><i></i></span>`, 'summaryToggle '+(on?'isOn':''),'',label+(on?'：已显示':'：已隐藏')).replace('<button ',`<button aria-pressed="${on}" `);
}
function nextStudyAction(p,cls){
 if(p.canExtend)return btn('newRound','开启新一轮',cls);
 if(!p.remaining)return btn('planList','查看词表',cls);
 return btn('study','继续下一组',cls,'fresh');
}
function lessonSummary(s){
 const words=[...new Set(s.list||[])],log=dayLog(),p=learningPlan();
 const review=s.type==='due',progress=review?reviewProgress(s):null;
 const title=s.flow?(s.flow.consolidating?'错词巩固':'第 '+s.flow.chapter+' 小结'):'本组小结';
 const newWordStatus=!p.daily&&p.remaining?(p.taskLeft?'今日还差 '+p.taskLeft+' 词':'今日已达标，可继续学习'):p.remaining?`${p.daily?'本轮':'全部词汇中'}还剩 ${p.remaining} 词待学`:
  p.canExtend?(p.round===1?'今日任务已完成':'第 '+p.round+' 轮已完成'):'全部词汇已学完';
 const status=review?(progress.remaining?`本次还剩 ${progress.remaining} 词`+(progress.missed?`，含 ${progress.missed} 个待巩固词`:''):'本次复习已完成'):newWordStatus;
 const next=review?(progress.remaining?btn('study',progress.missed===progress.remaining?'继续巩固错词':s.flow?'继续下一小结':'继续下一组','summaryPrimary','due'):''):nextStudyAction(p,'summaryPrimary');
 const showMeaning=params.summaryMeaning!==false,showSplit=!!params.summarySplit;
 const groups=new Map(),now=Date.now();
 for(const w of words){
  const due=summaryDue(w,now);
  if(!groups.has(due.key))groups.set(due.key,{...due,words:[]});
  groups.get(due.key).words.push({w,due});
 }
 const sections=[...groups.values()].sort((a,b)=>a.order-b.order).map(group=>`<section class="summaryGroup"><div class="summaryGroupTitle"><h2>${esc(group.label)}</h2><span>${group.words.length} 词</span></div><div class="summaryWords">${group.words.map(({w,due})=>{
  const e=entry(w),spelling=showSplit&&e.split?e.split:wordSpelling(w);
  return btn('detail',`<span class="summaryWordMain"><b lang="en">${esc(spelling)}</b>${showMeaning?`<span>${esc(short(w))}</span>`:''}</span><span class="summaryDue">${esc(due.time)} ${I('chevron-right',15)}</span>`,'summaryWord',w,'查看 '+w+' 的详情');
 }).join('')}</div></section>`).join('');
 return subbar(title)+`<div class="summaryPage">
 <div class="summaryHero"><div class="summaryHeroMark">${I('check',22)}</div><p class="summaryEyebrow">一组完成</p><h1>${s.type==='due'?'回顾了':'又认识了'} <strong>${words.length}</strong> 个词</h1><p>${s.type==='due'?'每一次回顾，都让记忆更清晰。':'一步一步，词汇在慢慢生长。'}</p>
 <div class="summaryStats"><div>${review?`<b>${log.review.length}</b><span>今日复习</span>`:`<b>${p.taskDone}<small> / ${p.taskTotal}</small></b><span>${p.round>1?'本轮新学':'今日新学'}</span>`}</div><div><b>${esc(formatTime(log.seconds))}</b><span>今日学习时长</span></div><div><b>${s.wrong.length}</b><span>本组错词</span></div></div>
 <div class="summaryGoal">${status}</div></div>
 ${next?`<div class="summaryActions summaryContinue">${next}</div>`:''}
 <div class="summaryListHead"><div><h2>下次复习</h2><p>按照记忆进度，为每个词安排时间</p></div></div>
 <div class="summaryControls">${summaryToggle('summaryMeaning','中文',showMeaning)}${summaryToggle('summarySplit','音节',showSplit)}</div>
 ${sections||'<p class="summaryEmpty">本组暂无单词</p>'}
 <div class="summaryActions">${s.wrong.length&&!deferReview(s)?btn('redo','再练错词','summarySecondary'):''}${btn('spellAgain','拼写这一组','summarySecondary')}${btn('home','回到首页','summaryHome')}</div>
 </div>`;
}
function handleSummary(a,v){
 if(a==='summaryMeaning')params.summaryMeaning=params.summaryMeaning===false;
 else if(a==='summarySplit')params.summarySplit=!params.summarySplit;
 else return false;
 render();return true;
}
