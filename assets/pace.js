'use strict';

function openPace(kind){
 const titles={session:'学习节奏',review:'复习节奏',goal:'调整学习计划',next:'开启新一轮'};
 if(kind==='goal'||kind==='next'){
  show(titles[kind],`<section class="pace-sheet pace-goal-sheet">
   <div class="pace-plan">
    <div class="pace-daily">
     <h3 id="pace-daily-title">${kind==='next'?'第 '+(plan().round+1)+' 轮新词':plan().round>1?'本轮新词':'每日新学'}</h3>
     <div class="pace-wheel-frame">
      <div class="pace-wheel" role="spinbutton" tabindex="0" aria-labelledby="pace-daily-title" aria-valuemin="${goalSizes[0]}" aria-valuemax="${goalSizes.at(-1)}">
       ${goalSizes.map(n=>`<div class="pace-wheel-item" data-pace-goal="${n}" aria-hidden="true"><b>${n}</b> 词</div>`).join('')}
      </div>
     </div>
     <div class="pace-estimate" aria-live="polite" aria-atomic="true">
      <span>新学越多，复习量会越大哦</span><output class="pace-date"></output>
     </div>
    </div>
    ${kind==='goal'?'<label class="pace-free"><input type="checkbox">自由学，达标后可继续</label>':''}
   </div>
   <button type="button" class="pace-confirm">确认</button>
  </section>`,`pace-${kind}`);
  bindPaceGoal(kind);
 }else{
  openPaceSizes(kind,titles[kind]);
 }
}

function openPaceSizes(kind,title){
 const review=kind==='review', sizes=review?reviewSizes:sessionSizes;
 const current=review?options.review:options.session;
 const mode=options.reviewMode;
 const unit=review&&mode==='group'?'组':'小结';
 const modeButton=(value,name,description)=>`<button type="button" data-pace-mode="${value}" aria-pressed="${mode===value}"><b>${name}</b><span>${description}</span></button>`;
 show(title,`<section class="pace-sheet pace-${kind}-sheet">
  ${review?`<div class="pace-modes" role="group" aria-label="复习模式">
   ${modeButton('continuous','新模式','从头复习到尾，按小结回顾')}
   ${modeButton('group','旧模式','拆分任务，按组攻克')}
  </div>`:''}
  <div class="pace-sizes" role="group" aria-label="${title}词数">
   ${sizes.map(n=>`<button type="button" data-pace-size="${n}" aria-pressed="${n===current}"><span>${n} 词/${unit}</span>${I('check',22)}</button>`).join('')}
  </div>
 </section>`,`pace-${kind}`);
 const list=dialog.querySelector('.pace-sizes');
 const sheet=list.closest('.pace-sheet');
 const selected=list.querySelector('[aria-pressed="true"]');
 if(selected)list.scrollTop=Math.max(0,selected.offsetTop+selected.offsetHeight-list.clientHeight);
 sheet.addEventListener('click',e=>{
  const size=e.target.closest('[data-pace-size]');
  const tile=e.target.closest('[data-pace-mode]');
  if(size){
   if(review)applyPace(kind,Number(size.dataset.paceSize),options.reviewMode);
   else applyPace(kind,Number(size.dataset.paceSize));
  }
  if(!tile||tile.getAttribute('aria-pressed')==='true')return;
  const nextMode=tile.dataset.paceMode, nextUnit=nextMode==='group'?'组':'小结';
  applyPace(kind,options.review,nextMode,true);
  for(const button of sheet.querySelectorAll('[data-pace-mode]'))button.setAttribute('aria-pressed',button===tile);
  for(const button of list.children)button.firstElementChild.textContent=`${button.dataset.paceSize} 词/${nextUnit}`;
 });
}

function bindPaceGoal(kind){
 const sheet=dialog.querySelector('.pace-goal-sheet');
 const wheel=sheet.querySelector('.pace-wheel'), items=[...wheel.children];
 const day=sheet.querySelector('.pace-date'), free=sheet.querySelector('.pace-free input');
 const book=plan(), active=learningPlan(book);
 
 const value=kind==='next'?book.target:active.target;
 const rowHeight=items[0].offsetHeight;
 let index=goalSizes.reduce((nearest,n,i)=>Math.abs(n-value)<Math.abs(goalSizes[nearest]-value)?i:nearest,0);
 const endDate=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric'});
 const trimIndex=i=>Math.max(0,Math.min(items.length-1,i));
 const scrollIndex=()=>trimIndex(Math.round(wheel.scrollTop/rowHeight));
 if(free)free.checked=!active.daily;

 function update(){
  const size=goalSizes[index];
  for(const [i,item] of items.entries())item.dataset.distance=Math.min(3,Math.abs(i-index));
  wheel.setAttribute('aria-valuenow',size);
  wheel.setAttribute('aria-valuetext',`${size} 词`);
  const flexible=free?.checked;
  const done=kind==='next'?0:flexible?book.todayWords.length:book.learned;
  if(kind==='goal')sheet.querySelector('h3').textContent=flexible?'自由学 · 每日目标':book.round>1?'本轮新词':'每日新学';
  const today=Math.max(0,size-done);
  const extra=kind==='next'||(!flexible&&book.round>1);
  const offset=Math.max(0,Math.ceil((book.left.length-today)/(extra?options.goal:size)));
  const date=new Date(`${dateKey(offset)}T12:00:00`);
  sheet.querySelector('.pace-estimate span').textContent=flexible?'每天记录进度，达标后可继续学习':extra?'仅本轮有效，明天恢复每天 '+options.goal+' 词':'新学越多，复习量也会增加';
  day.textContent=book.left.length?`预计 ${endDate.format(date)} 学完`:'当前词书已学完';
 }

 function pick(i){
  index=trimIndex(i);
  wheel.scrollTop=index*rowHeight;
  update();
 }

 wheel.scrollTop=index*rowHeight;
 update();
 wheel.addEventListener('scroll',()=>{
  const next=scrollIndex();
  if(next===index)return;
  index=next;
  update();
 },{passive:true});
 wheel.addEventListener('click',e=>{
  const item=e.target.closest('[data-pace-goal]');
  if(item)pick(goalSizes.indexOf(Number(item.dataset.paceGoal)));
 });
 wheel.addEventListener('keydown',e=>{
  const steps={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:5,PageDown:-5};
  if(e.key==='Home')pick(0);
  else if(e.key==='End')pick(items.length-1);
  else if(own(steps,e.key))pick(index+steps[e.key]);
  else return;
  e.preventDefault();
 });
 free?.addEventListener('change',()=>{
  pick(goalSizes.indexOf(free.checked?options.freeGoal:book.target));
 });
 sheet.querySelector('.pace-confirm').addEventListener('click',()=>{
  applyPace(kind,goalSizes[scrollIndex()],free?.checked?'all':'daily');
 });
}
