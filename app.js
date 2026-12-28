'use strict';
const $=s=>document.querySelector(s), app=$('#app'), dialog=$('#dialog');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I=(name,size=20,fill='none')=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]||''}</svg>`;
const btn=(a,label,cls='',v='',title='')=>`<button type="button" class="${cls}" data-act="${a}" data-v="${esc(v)}" ${title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':''}>${label}</button>`;
const icon=(a,name,title,v='',cls='',size=21)=>btn(a,I(name,size),'icon '+cls,v,title);
const meter=(n,max)=>`<div class="meter"><i style="width:${max?Math.min(100,n*100/max):0}%"></i></div>`;
const modes={spell:'单词拼写',listen:'听音辨义',quiz:'词义测试',player:'随身听',dictate:'听写练习',cloze:'例句填空'};
const quotes=[
 ['Small steps can take you a long way.','积跬步，至千里。'],
 ['Every new word opens a little window on the world.','每个新单词，都为你打开一扇看世界的小窗。'],
 ['The best way to learn is to stay curious.','保持好奇，是最好的学习方法。'],
 ['Let the sea breeze carry your worries away.','让海风带走你的烦恼。'],
 ['A little progress each day adds up.','每天进步一点点，日积月累终有所成。'],
 ['A calm sea never made a skilled sailor.','平静的大海造就不了出色的水手。'],
 ['The journey begins with a single step.','千里之行，始于足下。']
];
let page='home', stack=[], params={}, session=null, popup='', timer, toastTimer, dialogContext, playId=0, playerTimer;
let quoteIndex=new Date().getDay();
const native=window.Ciyu;
window.ciyuInsets=values=>['left','top','right','bottom'].forEach((edge,i)=>{
 document.documentElement.style.setProperty('--safe-'+edge,Math.ceil(values[i])+'px');
});
if(native?.safeArea)window.ciyuInsets(JSON.parse(native.safeArea()));
const dark=matchMedia('(prefers-color-scheme: dark)');
function theme(){
 const night=options.theme==='dark'||(options.theme==='auto'&&dark.matches);
 document.documentElement.dataset.theme=night?'dark':'light';
 document.documentElement.style.setProperty('--zoom',options.size);
 document.documentElement.style.setProperty('--scene-hue',sceneHues[sceneIndex()]);
 $('meta[name=theme-color]').content=night?'#152420':'#f7f9f6';
 const homePage=page==='home';
 native?.bars(homePage?!!scenes[sceneIndex()][2]:night,homePage,page==='session'&&session?.mode==='learn');
}
dark.addEventListener?.('change',theme);
function toast(msg){
 clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').classList.add('show');
 toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2400);
}
function show(title,body,type='',context=null){
 popup=type;dialogContext=context;
 dialog.innerHTML=`<div class="modal"><div class="row spread"><h2>${esc(title)}</h2>${icon('close','x','关闭')}</div>${body}</div>`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function close(){dialog.close();popup=''}
dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
function go(next,p={},replace=false){
 if(page==='session'&&session?.mode==='player')session.playing=false;
 close();stopSound();
 if(!replace)stack.push({page,params,y:window.scrollY,active:page==='session'||page==='finish'?session:null});
 page=next;params=p;render();window.scrollTo(0,0);
}
function tab(k){stack=[];session=null;go(k,{},true)}
function back(){
 if(dialog.open){close();return true}
 if(page==='session'&&session?.cardOpen){closeReviewCard();return true}
 if(!stack.length&&page==='home')return false;
 stopSound();
 if(page==='session'||page==='finish')session=null;
 const prev=stack.pop()||{page:'home',params:{},y:0};
 page=prev.page;params=prev.params;if(prev.active)session=prev.active;render();window.scrollTo(0,prev.y);return true;
}
window.ciyuBack=back;
function subbar(title,tail=''){
 return `<div class="subbar">${icon('back','chevron-left','返回')}<h2>${esc(title)}</h2><div class="row">${tail}</div></div>`;
}
const formatTime=n=>n<60?Math.floor(n)+' 秒':Math.floor(n/60)+' 分钟';
function daily(){
 const q=quotes[quoteIndex],star=state.quotes.includes(quoteIndex);
 return `<section class="panel sentence"><div class="row spread"><h2>每日一句</h2><div class="row">
 ${icon('quoteSpeak','volume-2','朗读例句','','',19)}${icon('quoteStar','heart',star?'取消收藏':'收藏句子','',star?'on':'',19)}${icon('nextQuote','refresh-cw','换一句','','',17)}
 </div></div><p lang="en">${q[0]}</p><div class="muted">${q[1]}</div></section>`
}
function cover(k){
 const code=catalog[k]?.[1]||'自选';
 return `<div class="cover ${k}"><strong>${esc(code)}</strong><span>${esc(catalog[k]?.[4]||"词 屿")}</span></div>`;
}
function optionsRow(k,items){
 return `<div class="pills">${items.map(([v,n])=>btn('filter',n,(params[k]??items[0][0])===v?'active':'',v)).join('')}</div>`;
}
function searchBox(){
 return `<label class="searchbox">${I('search',20)}<input type="search" id="query" value="${esc(params.q||'')}" placeholder="搜索英文或中文释义" autocomplete="off" spellcheck="false"></label>`
}
function empty(title,note=''){
 return `<div class="empty">${I('book-open',32)}<h3>${title}</h3><p>${note}</p></div>`;
}
function bookmark(w){
 const saved=state.saved.includes(w);
 return btn('save',I('bookmark',21,saved?'currentColor':'none'),'icon '+(saved?'on':''),w,saved?'移出生词本':'加入生词本');
}
const short=w=>(state.custom[w]||entry(w).c||'').split('\n')[0];
const phon=w=>entry(w).p?'/'+esc(entry(w).p)+'/':'';
function wordRow(w){
 const due=page==='reviewList'?summaryDue(w):null;
 const when=due?'<small class="reviewWhen">'+esc(due.key==='mastered'?'熟词 · 不再安排复习':due.key==='overdue'?'现在可复习':'下次复习 · '+dateKey(0,new Date(state.cards[w].due))+' '+due.time)+'</small>':'';
 return `<div class="wordrow">${icon('say','volume-2','朗读 '+w,w,'speak',18)}
 ${btn('detail',`<div class="wordline"><b lang="en">${esc(wordSpelling(w,params.book))}</b>${page==='planList'&&own(state.cards,w)?'<small class="learnedTag">已学</small>':''}<span class="phon">${phon(w)}</span></div><p>${esc(short(w))}</p>${when}`,'wordtext',w)}${bookmark(w)}</div>`;
}
function reviewQueue(p){
 const due=reviewSession(p.due);
 return due?[...new Set([...due.queue,...(due.flow?.pending||[]),...(due.flow?.missed||[]),...p.due])]:p.due;
}
function reviewLists(p=plan()){
 const seen=new Set(p.seen),today=dayLog();
 return {due:reviewQueue(p),learn:today.learn.filter(w=>seen.has(w)),review:today.review.filter(w=>seen.has(w)),
  all:p.seen.slice().sort((a,b)=>Number(state.cards[a].mastered)-Number(state.cards[b].mastered)||state.cards[a].due-state.cards[b].due)};
}
function reviewList(){
 const lists=reviewLists(),n=lists.due.length;
 const pace=options.reviewMode==='continuous'?'连续复习 · '+options.review+' 词/小结':'分组复习 · '+options.review+' 词/组';
 const action=n?btn('study','开始复习','primary wide','due'):!lists.all.length?btn('study','学习新词','primary wide','fresh'):'';
 const note=n?'按记忆进度安排，先复习已到期的词。':lists.all.length?'现在没有到期词。可先练习已学词，不改变复习日期。':'学完新词后，这里会显示每个词的复习时间。';
 return subbar('复习词表',btn('stats','七日安排','link'))+
 `<section class="group reviewOverview"><span>${esc(bookTitle(options.book))}</span>
 <div class="row spread"><h2>待复习 ${n} 词</h2>${btn('pace',pace+I('chevron-down',14),'link','review')}</div>
 <p>${note}</p>${action}${!n?btn('reviewDemo','试练 5 个示例词 · 不计进度','neutral wide'):''}</section>`+searchBox()+
 optionsRow('filter',[['due','待复习'],['learn','今日新学'],['review','今日已复习'],['all','全部已学']])+
 `<div class="panel result" id="results">${results(lists[params.filter])}</div>`;
}
function openReviewList(){
 const lists=reviewLists();
 go('reviewList',{filter:lists.due.length?'due':lists.learn.length?'learn':'all',title:'复习词表'});
}
function planList(){
 const p=learningPlan();
 return subbar(p.daily?(p.round>1?'第 '+p.round+' 轮词表':'今日词表'):'全部词汇',p.canExtend?btn('newRound','开启新一轮','link'):btn('study','开始学习','link','fresh'))+
 `<div class="planHeading">${esc(bookTitle(options.book))} · 已学 ${p.done} / ${p.total} 词</div>`+
 searchBox()+optionsRow('filter',[['all','全部'],['fresh','待学 '+p.remaining],['seen','已学 '+p.done]])+
 `<div class="panel result" id="results">${results()}</div>`;
}
function listPage(){
 const isSaved=page==='saved',search=page==='search';
 return `${isSaved?`<div class="pagetitle"><h1>生词本</h1>${btn('import',I('plus',17)+'添加','soft')}</div>`:subbar(search?'查单词':params.title||bookTitle(params.book),params.notebook!=null?icon('editNotebook','ellipsis','管理单词本'):'')}
 ${page==='browse'?browseTools(params.book):''}${searchBox()}${isSaved?optionsRow('filter',[['saved','已收藏'],['mistakes','错词'],['notes','笔记'],['quotes','句子']]):search||page==='collection'?'':optionsRow('filter',[['all','全部'],['fresh','未学'],['seen','已学'],['mastered','熟词']])}
 <div class="panel result" id="results">${results()}</div>`;
}
function listWords(source){
 let list=source;
 if(page==='reviewList'&&!list)list=reviewLists()[params.filter];
 if(page==='planList'){
  const p=learningPlan();
  list=params.filter==='fresh'?p.left:params.filter==='seen'?p.seen:p.words;
 }
 if(page==='collection')list=params.words;
 if(page==='explore')list=(params.scope==='book'?bookWords():Object.keys(lexicon)).filter(w=>hasAid(w,params.pane));
 if(page==='search')list=Object.keys(lexicon).concat(Object.keys(state.custom).filter(w=>!own(lexicon,w)));
 if(page==='saved')list=params.filter==='notes'?Object.keys(state.notes):state[params.filter||'saved'];
 if(page==='browse'){
 list=(params.unit!==undefined?unitWords(params.book,params.unit):bookWords(params.book)).filter(w=>params.filter==='fresh'?!state.cards[w]:params.filter==='seen'?!!state.cards[w]:params.filter==='mastered'?state.cards[w]?.mastered:true);
 }
 const q=(params.q||'').trim().toLowerCase();
 if(!q)return list;
 if(page==='saved'&&params.filter==='quotes')return list.filter(i=>quotes[i].join('').toLowerCase().includes(q));
 const chinese=/[\u3400-\u9fff]/.test(q);
 return list.filter(w=>chinese?(entry(w).c+state.custom[w]).includes(q):w.includes(q))
 .sort((a,b)=>Number(b===q)-Number(a===q)||Number(b.startsWith(q))-Number(a.startsWith(q))||a.length-b.length);
}
function results(source){
 if(page==='search')return lookupResults();
 const list=listWords(source), n=list.length;
 if(!n&&page==='reviewList'&&!params.q?.trim())return empty({due:'暂无到期词汇',learn:'今天还没有学新词',review:'今天还没有复习记录',all:'还没有已学词汇'}[params.filter]);
 if(!n&&page==='planList'&&!params.q?.trim())return empty(params.filter==='seen'?'还没有已学词汇':'没有待学的新词',params.filter==='seen'?'完成学习后，单词会出现在这里。':'可以查看已学词汇，或回首页复习。');
 if(!n)return empty('这里还没有内容',params.q?'换个关键词，或在词书里导入自定义单词。':page==='browse'?'修改筛选条件或先添加单词。':'收藏单词、记录错词或添加笔记后，就能在这里找到它们。');
 if(params.filter==='quotes')return list.map(i=>`<div class="block"><h3>${quotes[i][0]}</h3><p>${quotes[i][1]}</p>${icon('say','volume-2','播放',quotes[i][0])}${icon('unquote','heart','取消收藏',i,'on')}</div>`).join('');
 const limit=params.limit||40;
 return `<div class="row spread counts">共 ${n} 词<div class="row">${page!=='search'?btn('exportList','导出','link')+btn('practiceList','开始练习','link'):''}</div></div>${list.slice(0,limit).map(page==='explore'?exploreRow:wordRow).join('')}${limit<n?btn('more','加载更多','wide neutral'):''}`;
}
const scenes=Array.from({length:31},(_,i)=>[i,'壁纸 '+String(i+1).padStart(2,'0'),[3,9,10,17,21,22,26,27,28].includes(i)?1:0]);
// Count calendar days, independent of daylight saving and the time of launch.
const sceneHues=[183,19,253,350,174,200,153,210,206,340,166,198,100,34,22,193,217,171,231,189,36,168,205,278,342,27,190,225,146,315,85];
function sceneIndex(day=dateKey()){
 const offset=options.daily?(Date.parse(day)-Date.parse(options.sceneDay))/86400000:0;
 return ((options.scene+offset)%scenes.length+scenes.length)%scenes.length;
}
let calendarDay=dateKey();
function refreshDay(){
 const day=dateKey();
 if(day===calendarDay)return;
 calendarDay=day;
 quoteIndex=new Date().getDay();
 if(page==='home'||page==='center'||page==='scenes'||page==='planList'||page==='reviewList')render();
 else theme();
}
function scheduleMidnight(){
 const next=new Date();
 next.setHours(24,0,0,50);
 setTimeout(()=>{refreshDay();scheduleMidnight()},Math.max(100,next.getTime()-Date.now()));
}
scheduleMidnight();
window.addEventListener('pageshow',refreshDay);
window.addEventListener('focus',refreshDay);

function sceneURL(i){return 'assets/wallpapers/wallpaper-'+String(scenes[i][0]+1).padStart(2,'0')+'.jpg'}
// Keep the caption separate from learning progress and the gallery's photo titles.
const captionKey=key+'.caption';
let captionState;
try{captionState=JSON.parse(localStorage.getItem(captionKey))}catch{}
function sceneCaption(i){
 const day=options.daily?dateKey():'';
 const recent=Array.isArray(captionState?.recent)?captionState.recent.slice(0,3):[];
 const usable=w=>typeof w==='string'&&/^[a-z]{4,9}$/.test(w)&&!!short(w);
 if(captionState?.scene===i&&captionState.day===day&&captionState.book===options.book&&usable(recent[0]))return recent[0];
 const pool=bookWords().filter(usable);
 let choices=pool.filter(w=>!recent.includes(w));
 if(!choices.length)choices=pool.filter(w=>w!==recent[0]);
 if(!choices.length)choices=lists.cet4.filter(w=>usable(w)&&!recent.includes(w));
 const word=choices[Math.floor(Math.random()*choices.length)];
 captionState={scene:i,day,book:options.book,recent:[word,...recent.slice(0,2)]};
 try{localStorage.setItem(captionKey,JSON.stringify(captionState))}catch{}
 return word;
}
function avatarURL(){return options.avatar||'assets/bird.svg'}
function homeSearch(){
 return `<label class="homeSearch">${I('search',19)}<input id="homeQuery" type="search" placeholder="搜索英文或中文释义" aria-label="搜索英文或中文释义" autocomplete="off" spellcheck="false"><button id="homeSearchSubmit" type="button">查词</button></label>`;
}
function submitHomeSearch(){
 const value=$('#homeQuery')?.value.trim();
 if(!value)return;
 openDictionary();
 lookupEdit(value);
}
function home(){
 const i=sceneIndex(),white=scenes[i][2],p=plan();
 const due=reviewQueue(p);
 return `<section class="scenic ${white?'whiteink':''}" style="background-image:url(${sceneURL(i)})"><div class="landing">
 ${btn('profile','<img alt="" src="'+esc(avatarURL())+'">','avatar','','个人主页')}
 ${homeSearch()}
 <div class="homeTasks">
 <div class="pair">${btn('study','Learn<em>'+p.bookTotal+'</em>','glass','fresh','学习新词，词书共 '+p.bookTotal+' 词')}${btn('study','Review<em>'+due.length+'</em>','glass','due','复习单词，共 '+due.length+' 词')}</div></div>
 <div class="dock">${icon('center','graduation-cap','学习中心','','',27)}${icon('content','layers','我的内容','','',25)}${icon('scenes','settings','外观与沉浸场景','','',25)}</div>
 </div></section>`;
}
function openDictionary(){
 go('search');
 $('#query').focus({preventScroll:true});
}
let gesture;
document.addEventListener('touchstart',e=>{
 gesture=e.touches.length===1&&!dialog.open?{start:e.touches[0],page}:null;
},{passive:true});
document.addEventListener('touchcancel',()=>{gesture=null},{passive:true});
document.addEventListener('touchend',e=>{
 const touch=gesture?.page===page?gesture.start:null;
 gesture=null;
 if(touch&&!dialog.open&&page==='session'&&session?.cardOpen){
  const dx=e.changedTouches[0].clientX-touch.clientX;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-touch.clientY)){
   if(dx>0)closeReviewCard();else handleReviewCard('reviewPage','1');
  }
  return;
 }
 if(!touch||dialog.open||page!=='home'||e.touches.length)return;
 const dx=e.changedTouches[0].clientX-touch.clientX;
 const down=e.changedTouches[0].clientY-touch.clientY;
 if(down>=54&&down>Math.abs(dx)*1.25){
  if(e.cancelable)e.preventDefault();
  openDictionary();
 }else if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(down)){
  if(e.cancelable)e.preventDefault();
  switchScene(sceneIndex()+(dx<0?1:-1));
 }
},{passive:false});
function switchScene(i){options.scene=(i+scenes.length)%scenes.length;options.sceneDay=dateKey();save();if(page==='home')render();else tab('home')}
function render(){
 document.body.classList.toggle('lookup',page==='search'||(page==='detail'&&!!params.lookup));
 theme();
 document.body.dataset.page=page;
 document.body.classList.toggle('learning',page==='session'&&session?.mode==='learn');
 if(page==='home'){app.innerHTML=home();return}
 drawPage();
}
const group=(...rows)=>`<section class="group">${rows.join('')}</section>`;
const row=(a,t,ico='',n='',v='')=>btn(a,`${ico?'<i>'+I(ico,21)+'</i>':''}${esc(t)}<small>${esc(n)}</small>${I('chevron-right',17)}`,'setting',v);
const sel=(t,k,arr)=>`<label class="setting">${t}<select data-setting="${k}">${arr.map(a=>{const [v,l]=Array.isArray(a)?a:[a,a];return `<option value="${v}" ${options[k]===v?'selected':''}>${l}</option>`}).join('')}</select></label>`;
const check=(k,t,desc='')=>`<label class="setting"><div>${t}${desc?'<small>'+desc+'</small>':''}</div><input type="checkbox" data-setting="${k}" ${options[k]?'checked':''}></label>`;
function applyPace(kind,n,mode,keepOpen=false){
 if(kind==='next'){
  close();
  if(!beginNextRound(n)){render();return toast('计划已更新，请查看当前待学词数')}
  save();tab('home');return startStudy('fresh');
 }
 if(kind==='goal'){
  if(mode==='daily'&&!setDailyGoal(n))return;
  if(mode==='all'&&goalSizes.includes(n))options.freeGoal=n;
  options.learnMode=mode;
 }else if(kind==='session'){
  options.session=n;
 }else if(kind==='review'){
  if(options.reviewMode!==mode||options.review!==n)state.reviewResume=null;
  options.reviewMode=mode;options.review=n;
 }
 save();if(!keepOpen)close();render();
}
function center(){
 const prefs=page==='prefs',p=plan(),log=dayLog(),scope=learningPlan(p);
 const goalLabel=scope.daily?(scope.round>1?'第 '+scope.round+' 轮 ':'每日新学 ')+scope.target+' 词':'自由学 · 每天 '+scope.target+' 词';
 const toggle=(mode,label)=>`<button data-act="learnMode" data-v="${mode}" aria-pressed="${options.learnMode===mode}">${label}</button>`;
 const head=`<div class="subbar">${icon('back','chevron-down','返回')}<div class="seg">${btn('panel','我的学习',prefs?'':'selected','center')}${btn('panel','学习偏好',prefs?'selected':'','prefs')}</div>${icon('search','search','查单词')}</div>`;
 if(prefs)return head+
 group(sel('学习提醒','reminder',[['off','关闭'],['08','每天 08:00'],['12','每天 12:00'],['18','每天 18:00'],['21','每天 21:00']]))+
 group(sel('单词发音类型','accent',[['en-GB','英式'],['en-US','美式']]),check('auto','自动发音'),sel('朗读速度','rate',[.6,.8,1,1.2,1.5].map(n=>[n,n+' ×'])),native?.packStatus?row('voicePack','离线发音包','volume-2','按词书下载'):'')+
 group(check('spell','拼写','每小结结束后练习拼写'),row('goal','学习计划','',goalLabel))+
 group(row('pace','学习节奏','',options.session+' 词/小结','session'),row('pace','复习节奏','',options.reviewMode==='continuous'?'新模式 · '+options.review+' 词/小结':'旧模式 · '+options.review+' 词/组','review'))+
 group(check('listen','听音选义题型','复习时先听发音选择释义'),sel('助记顺序','aid',[['phr','词组搭配优先'],['syn','近义词优先'],['fam','派生词优先'],['root','词根优先']]),check('split','拆分助记','看答案时自动分音，随时可点单词切换'),check('explain','混淆项辨析','显示错误选项对应的英文单词'))+
 group(sel('学习顺序','order',[['recommended','推荐顺序'],['mix','乱序'],['unitMix','组内乱序'],['alphabet','字母顺序']]),row('scenes','外观与沉浸场景'),row('settings','更多设置'));
 const metrics=[['list','今日学习 & 复习',log.learn.length+log.review.length,'词'],['chart-column','累计学习',Object.keys(state.cards).length,'词'],['clock','今日时长',Math.floor(log.seconds/60),'分钟'],['timer','累计时长',Math.floor(Object.values(state.days).reduce((s,l)=>s+l.seconds,0)/60),'分钟']];
 return head+`<div class="label row spread">计划${btn('books','换本词书','pill')}</div>
 <section class="group plan"><div class="row covers">${btn('browse',cover(options.book),'',options.book)}<div>配套备考词组${btn('phrases',I('plus',24),'addbook','','查看词组书')}</div>${icon('books','ellipsis','词书管理')}</div>
 ${check('include','生词本 '+state.saved.length)}${meter(p.seen.length,p.all.length)}<div class="row spread muted"><span>已学习 ${p.seen.length}/${p.all.length}</span>待学 ${p.left.length} 词</div>
 <div class="row spread adjust"><div class="planSwitch">${toggle('all','自由学')}${toggle('daily','每日任务')}</div>
 ${btn('goal',(scope.round>1?'本轮 ':'每天 ')+scope.target+' 词 '+I('chevron-down',14),'link')}</div>
 <div class="row spread taskProgress"><strong>${scope.round>1?'第 '+scope.round+' 轮已学':'今日新学'} ${scope.taskDone} / ${scope.taskTotal}</strong>
 <span>${scope.taskLeft?'待学 '+scope.taskLeft+' 词':!p.left.length?'全部学完':'已达标'}</span></div>
 ${meter(scope.taskDone,scope.taskTotal)}
 ${!scope.daily?'<p class="freeHint">达标后仍可继续学习，明天重新计数。</p>':''}
 <div class="row spread planLinks">${btn('planList','查看词表 '+I('chevron-right',14),'link')}${btn('reviewList','复习词表 '+I('chevron-right',14),'link')}</div>
 ${scope.canExtend?btn('newRound','开启新一轮','primary wide'):''}</section>
 <div class="label row spread">统计${btn('stats','学习记录','pill')}</div>
 <section class="group overview"><h3>概览</h3><div class="metrics">${metrics.map(([i,t,n,u])=>`<div>${I(i,16)} ${t}<p><b>${n}</b> ${u}</p></div>`).join('')}</div></section>
 ${group(row('features','学习工具','layers'),row('allModes','专项练习','headphones'),row('search','查单词','search'),row('content','我的内容','layers'))}${daily()}`;
}
const recent=()=>[...new Set(Array.from({length:7},(_,i)=>state.days[dateKey(-i)]).filter(Boolean).flatMap(d=>d.learn.concat(d.review)))];
function content(){
 const p=plan(),r=recent();
 const tile=(color,title,ico,items)=>`<div class="tile ${color}"><h3>${I(ico)} ${title}</h3><div class="row">${items.map(([k,t,n])=>btn('quick',`${t}<small>${n} 词</small>${I('circle-play',21)}`,'',k)).join('')}</div></div>`;
 return subbar('我的内容',icon('search','search','查单词'))+
 `<div class="ribbon">${tile('peach','随身听','headphones',[['recap','回顾',r.length],['preview','预习',Math.min(200,p.left.length)]])}${tile('blue','听写','pen-line',[['today','随堂测',dayLog().learn.length],['listen','听音辨义',p.all.length]])}${tile('violet','巩固','book-open',[['spell','单词拼写',p.all.length],['quiz','词义测试',p.all.length]])}</div>`+
 group(row('browse','在学词书','book-text',bookWords().length+' 词',options.book))+
 group(row('history','近日已学','calendar-check',r.length+' 词','recent'),row('history','全部已学','circle-check',Object.keys(state.cards).length+' 词','all'))+
 group(row('notebooks','单词本','notebook-tabs',state.notebooks.length+1+' 本'),row('sentences','句库','quote',state.sentences.length+state.quotes.length+' 句'),row('saved','笔记','pen-line',Object.keys(state.notes).length+' 条','notes'))+
 group(row('saved','错词本','history',state.mistakes.length+' 词','mistakes'),row('phrases','备考词组书','library'),row('allModes','全部练习','headphones'));
}
function profile(){
 return subbar('')+`<div class="profile"><img src="${esc(avatarURL())}" alt=""><h2>${esc(options.name)}</h2>${btn('identity',I('badge-check',16)+esc(options.badge)+I('chevron-right',15),'pill')}</div>
 <div class="duo">${btn('stats','已学单词<b>'+Object.keys(state.cards).length+'</b>','group')}${btn('features','学习工具<b>无限使用 '+I('chevron-right',17)+'</b>','group')}</div>`+
 group(ciyuCloud.row(),row('scenes','外观 & 沉浸场景','sun'),row('prefs','学习偏好','sliders-horizontal'),row('settings','更多设置','settings'));
}
function sceneGallery(){
 return subbar('外观与沉浸场景')+group(check('daily','每天自动换图','午夜更换风景和学习配色，左右滑动也会换图'),sel('外观','theme',[['light','浅色'],['dark','深色'],['auto','跟随系统']]),sel('释义字号','size',[[1,'标准'],[1.15,'大'],[1.3,'特大']]))+
 `<div class="gallery">${scenes.map(([,w],i)=>btn('scene',`<img alt="" loading="lazy" src="${sceneURL(i)}"><b>${w}</b>${i===sceneIndex()?I('check'):''}`,'',i)).join('')}</div>`;
}
function mySettings(){
 return subbar('更多设置')+group(row('profile','个人主页','house'),row('identity','昵称与身份标识','badge-check'),row('prefs','学习偏好','settings'),row('scenes','外观与沉浸场景','sun'))+
 group(row('backup','导出完整备份','download'),row('restore','恢复备份','upload'),row('import','导入词表','book-copy'),row('notebooks','导出单词本 PDF','file-text'))+
 group(ciyuCloud.row(),row('about','关于词屿与数据来源','info'))+'<p class="hint">游客记录只保存在本机。卸载前请确认已同步或导出备份。</p>';
}
function pickAvatar(){
 const input=$('#avatarFile');
 if(input){input.value='';input.click()}
}
$('#avatarFile')?.addEventListener('change',async e=>{
 const file=e.target.files?.[0];
 if(!file)return;
 if(!file.type.startsWith('image/'))return toast('请选择图片文件');
 if(file.size>4000000)return toast('头像图片请控制在 4 MB 以内');
 try{
  const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});
  options.avatar=String(data);save();close();render();toast('头像已更换');
 }catch{toast('头像读取失败')}
});
function stats(){
 return subbar('学习记录')+forecast()+group(...Object.keys(state.days).sort().reverse().slice(0,365).map(k=>{
 const d=state.days[k];return `<div class="block"><h3>${k}　${formatTime(d.seconds)}</h3><p>新学 ${d.learn.length} · 复习 ${d.review.length} · 练习答对 ${d.correct} / ${d.total}</p></div>`}));
}
function notebooks(){
 return subbar('单词本',icon('newBook','plus','新建单词本'))+group(row('saved','生词本','bookmark',state.saved.length+' 词'),row('browse','导入的词单','file-text',bookWords('custom').length+' 词','custom'))+
 group(...state.notebooks.map((b,i)=>row('notebook',b.name,'book-marked',b.words.length+' 词',i)))+
 btn('newBook',I('plus',18)+'新建单词本','primary wide')+'<p class="hint">在单词详情中点「加入单词本」添加。打开词表后，点「导出」保存为 PDF 或文本。</p>';
}
function sentences(){
 return subbar('句库')+daily()+group(...[...state.sentences,...state.quotes.map(i=>[...quotes[i],''])].map(([en,cn,src],i)=>
 `<div class="block"><h3>${esc(en)}</h3><p>${esc(cn)}</p><small>${esc(src)}</small><div>${icon('say','volume-2','播放',en)}${icon('removeSentence','trash-2','移除',i)}</div></div>`));
}
const forms={s:'复数',p:'过去式',d:'过去分词',i:'现在分词',3:'第三人称单数',r:'比较级',t:'最高级'};
const block=(t,html)=>html?`<section class="block"><h3>${t}</h3>${html}</section>`:'';
function examples(w){
 const e=entry(w);return [...(e.ex||[]),...(e.eg||[]).map(t=>[t,'','WordNet 3.0'])];
}
function exampleCard(w,[en,cn,src,form],i,interactive=false){
 const on=state.sentences.some(s=>s[0]===en);
 return `<div class="example"><div class="row spread"><span>${interactive?reviewSentence(en,form||w):markedExample(en,form||w)}</span>${icon('say','volume-2','朗读例句',en)}</div>
 ${cn?'<p>'+esc(cn)+'</p>':''}<div class="row spread"><small>${src?src.startsWith('#')?'Tatoeba · CC BY 2.0 FR '+esc(src):esc(src):'词屿 · 自编例句'}</small>${icon('starEx','heart',on?'移出句库':'加入句库',w+'|'+i,on?'on':'',17)}</div></div>`;
}
function details(w){
 const e=entry(w),note=state.notes[w]||'';
 return `<div class="definitions"><div class="meaning">${esc(state.custom[w]||e.c)}</div>
 ${e.b?.map(k=>'<span class="badge">'+labels[k]+'</span>').join('')||''}
 ${panePanel(w,params,'detail')}
 ${block('语境例句',examples(w).map((s,i)=>exampleCard(w,s,i)).join(''))}

 ${block('特殊变形',Object.entries(e.f||{}).map(([k,v])=>`<div class="row spread inflect">${forms[k]}${btn('say',esc(v)+I('volume-2',15),'',v)}</div>`).join(''))}
 ${e.e?block('英英释义','<p class="multiline">'+esc(e.e)+'</p>'):''}
 ${block('我的笔记',`<p class="multiline">${esc(note)}</p>${btn('note',note?'修改笔记':'写笔记','link',w)}`)}
 ${btn('addTo',I('plus',17)+'加入单词本','neutral wide',w)}</div>`;
}
function headWord(w){
 return `<div class="headword"><h1>${toggleWord(w,page==='session'?session:params)}</h1>${btn('say',phon(w)+' '+I('volume-2',18),'sound',w,'朗读单词')}</div>`;
}
function detail(){
 const w=params.w;
 return subbar('单词详情',icon('note','pen-line','写笔记',w)+bookmark(w))+group(headWord(w),details(w),cardDue(w),btn('master',state.cards[w]?.mastered?'重新学习':'标为熟词','link',w));
}
function stopSound(){clearTimeout(playerTimer);clearTimeout(timer);playId++;if(native)native.stop();else window.speechSynthesis?.cancel()}
function spokenText(text){
 text=({'apt.':'apartment',km:'kilometer',celcius:'Celsius',jewelery:'jewelry'})[text]||text;
 return text.replace(/\bsth\./gi,'something').replace(/\bsb\./gi,'somebody');
}
let voicePoll;
function voicePack(){
 clearTimeout(voicePoll);
 const {running,total,done,failed}=JSON.parse(native.packStatus());
 const list=bookWords(),accent=options.accent==='en-GB'?'英式':'美式';
 const status=total?'<p class="hint">'+(running?'下载中':done<total?'已暂停':'上次任务')+' · 已保存 '+(done-failed)+' / '+total+'，失败 '+failed+'</p>':'';
 const blocks=Array.from({length:Math.ceil(list.length/200)},(_,i)=>row('voiceStart','第 '+(200*i+1)+' – '+Math.min(200*i+200,list.length)+' 词','download','',i));
 show('离线发音包',status+(running?btn('voiceStop','暂停下载','neutral wide'):
 '<p class="hint">'+esc(bookTitle(options.book))+' · '+accent+'。首次播放或下载时会将朗读文本和口音发送给有道，音频保存在本机。重复下载会跳过已保存的词。建议使用 Wi-Fi。</p>'+
 (blocks.length?group(...blocks):'<p>当前词书为空</p>')),'voicePack');
 if(running)voicePoll=setTimeout(()=>{if(dialog.open&&popup==='voicePack')voicePack()},850);
}
function speak(text,done){
 stopSound();const id=playId;
 text=spokenText(text);
 const finish=()=>{if(playId===id){clearTimeout(timer);if(done)done()}};
 const fail=()=>{if(playId===id){if(session)session.playing=false;toast(native?'暂时无法播放，请联网重试或下载离线发音包':'浏览器暂时无法朗读英语');if(page==='session'&&session?.mode==='player')render()}};
 if(native){window.spoken=(n,ok)=>{if(n===id)ok?finish():fail()};native.say(text,options.accent,options.rate,id)}
 else if(window.speechSynthesis){
 const u=new SpeechSynthesisUtterance(text);u.lang=options.accent;u.rate=options.rate;
 u.voice=speechSynthesis.getVoices().find(v=>v.lang.replace('_','-')===options.accent)||null;
 u.onend=finish;u.onerror=fail;speechSynthesis.speak(u);
 }else fail();
}
function studyResume(type,pending){
 if(type==='due')return reviewSession(pending);
 const r=state.resume;
 if(!r||r.book!==options.book||r.type!==type||r.day!==dateKey())return null;
 const allowed=new Set(pending),queue=r.queue.filter(w=>allowed.has(w));
 if(!queue.length)return null;
 if(queue.length===r.queue.length)return r;
 const list=r.list.filter(w=>queue.includes(w)||!r.queue.includes(w));
 return {...r,queue,list,total:list.length,wrong:r.wrong.filter(w=>list.includes(w))};
}
function startStudy(type){
 const p=plan(),review=type==='due',scope=learningPlan(p),pending=review?p.due:scope.left;
 const resume=studyResume(type,pending);
 const words=resume?resume.queue.slice():pending.slice(0,review?options.review:Math.min(options.session,scope.taskLeft||options.session));
 if(!words.length){
 if(!review&&p.left.length)return show('第 '+p.round+' 轮已完成',`<p>本轮已学 ${p.learned} 词，还有 ${p.left.length} 个新词可学。</p>${btn('newRound','开启新一轮','primary wide')}${btn('learnMode','切换到全部词汇','neutral wide','all')}${btn('home','回到首页','wide link')}`);
 if(!p.all.length)return show('当前词书为空',btn('books','选择词书','primary wide'));
 return show(review?'暂时没有到期复习':'这本词书已经学完',`<p>${p.seen.length?'可以提前巩固已经学过的词。':'先从 Learn 学习新词，系统会根据记忆情况安排复习。'}</p>${p.seen.length?btn('quick','巩固已学','primary wide','seen'):btn('study','学习新词','primary wide','fresh')}`);
 }
 start(review&&options.listen?'listen':'learn',words,type,resume);
}
function start(mode,words,type='',resume=null,demo=false){
 let list=[...new Set(words)];
 if(mode==='cloze'){
  const candidates=[];
  for(const w of list){
   if(clozeExample(w))candidates.push(w);
   if(candidates.length>=options.session)break;
  }
  list=candidates;
 }
 if(!list.length){close();return toast('这组还没有可练习的词，请换一组')}
 if(!type&&mode!=='player')list=list.slice(0,options.session);
 session={mode,type,demo,initial:type==='fresh'?plan().learned:0,list,queue:[...list],total:list.length,done:0,wrong:[],again:new Set(),playing:false};
 if(resume?.list?.length)Object.assign(session,{list:resume.list.slice(),again:new Set(resume.again),wrong:resume.wrong.slice(),total:resume.total,done:resume.done,initial:resume.initial});
 session.rounds={...resume?.rounds};session.missed=new Set(resume?.missed||resume?.wrong||[]);
 if(mode==='learn')session.done=session.list.filter(w=>!session.queue.includes(w)).length;
 session.split=resume?.split;
 if(type==='due')session.flow=resume?.flow;
 prepare(true);
}
function prepare(entering=false){
 const s=session,w=s.queue[0];stopSound();
 if(!w){
 if(s.type)checkpoint(s);
 save();
 if(options.spell&&s.mode==='learn'&&s.type==='fresh'){
   start('spell',s.list);session.afterStudy=true;return;
 }
 go('finish',{},true);return;
 }
 s.flipped=false;s.answer=null;s.hint=false;s.opts=[];s.pane=null;if(!entering)s.split=undefined;s.example=0;s.recall=null;s.revealed=new Set();
 s.cardOpen=false;s.reviewGrade=null;s.reviewPrompt=null;
 if(s.mode==='learn'&&s.type==='due'&&stage(s)===2){
  s.reviewPrompt=s.list.indexOf(w)%5===0?'reverse':'choice';
  if(s.reviewPrompt==='choice')s.opts=reviewChoices(w);
 }else if((s.mode==='learn'&&stage(s)===0)||['quiz','listen'].includes(s.mode))s.opts=questionChoices(w);
 if(s.type)checkpoint(s);
 if(entering)go('session',{},page==='finish'||page==='session');
 else {render();window.scrollTo(0,0)}
 if(s.mode==='player'){s.playing=true;playNow();render()}
 else if(['listen','dictate'].includes(s.mode)||options.auto&&s.reviewPrompt!=='reverse'&&['learn','quiz'].includes(s.mode))speak(w);
 $('#answer')?.focus();
}
function advance(score){
 const s=session,w=s.queue[0];
 if(s.mode==='learn'){
  commitRound(s,w,score);prepare();return;
 }
 s.queue.shift();
 if(s.type&&!(score===0&&deferReview(s)))schedule(w,s.flow?.consolidating&&score===2?1:score);
 if(score===0){
 if(!s.wrong.includes(w))s.wrong.push(w);
 if(s.type&&!deferReview(s)&&!s.again.has(w)){s.again.add(w);s.queue.splice(Math.min(3,s.queue.length),0,w);s.total++}
 }
 s.done++;prepare();
}
function answer(value){
 const s=session,w=s.queue[0];if(s.answer)return;
 const submitted=value.trim().toLowerCase();
 const ok=submitted===w||(s.mode==='cloze'&&submitted===clozeExample(w)[3]?.toLowerCase());
 s.answer={value,ok};dayLog().total++;if(ok){dayLog().correct++;state.mistakes=state.mistakes.filter(a=>a!==w)}else markWrong(w);
 save();render();if(options.auto)speak(w);
}
function playNow(){
 const s=session;if(!s.playing)return;
 speak(s.queue[0],()=>{playerTimer=setTimeout(()=>{if(s.playing&&session===s)playerStep(1)},1900)});
}
function playerStep(d){
 const s=session;stopSound();s.done=(s.done+d+s.list.length)%s.list.length;s.queue=[s.list[s.done]];render();playNow();
}
function sessionPage(){
 const s=session,w=s.queue[0],m=s.mode;
 const title=(s.type?(s.type==='due'?'复习':'学习'):modes[m])+'  '+(s.done+1)+' / '+s.total;
 const top=subbar(title,bookmark(w))+meter(s.done,s.total);
 if(m==='player')return top+`<div class="study">${headWord(w)}<p>${esc(short(w))}</p>
 <div class="row player">${icon('prev','skip-back','上一词')}${icon('play',s.playing?'pause':'play',s.playing?'暂停':'播放','','speak',32)}${icon('next','skip-forward','下一词')}</div></div>`;
 if(m==='learn')return s.type==='due'&&(s.reviewPrompt||s.flipped)?reviewScreen(w,s):immersion(w,s);
 const a=s.answer,choice=m==='quiz'||m==='listen';
 let prompt=m==='quiz'?headWord(w):m==='spell'?`<h2>${esc(short(w))}</h2>`:m==='cloze'?clozePrompt(w):icon('say','volume-2','再听一遍',w,'listen',42);
 const inputs=choice?s.opts.map(x=>btn('answer',esc(short(x))+(a&&options.explain?' · '+esc(x):''),'choice '+(a?x===w?'good':x===a.value?'bad':'':''),x)).join(''):a?'':`<input id="answer" autocapitalize="none" autocomplete="off" spellcheck="false" autocorrect="off" class="field" placeholder="输入英文，回车确认">
 <div class="row spread">${btn('hint',s.hint?esc(w[0])+' · '+w.length+' 个字符':'提示','link')}${btn('answer','不知道','link','?')}${btn('submit','确认','primary')}</div>`;
 return top+`<div class="practice">${prompt}${inputs}${a?`<section class="feedback"><b>${a.ok?'回答正确':'再记一次'}　${esc(w)}</b>${icon('say','volume-2','朗读答案',w)}<p>${esc(short(w))}</p>${btn('detail','查看详情','link',w)}</section>${btn('continue','下一词','primary wide')}`:''}</div>`;
}
function finish(){
 const s=session;
 if(s.demo)return subbar('复习试练')+`<div class="study">${I('circle-check',48)}<h1>试练完成</h1><p>这次试练不计入学习进度和复习安排。</p>${btn('repeatReview','再试一次','primary wide')}${btn('back','返回复习词表','wide link')}</div>`;
 if(s.type)return lessonSummary(s);
 return subbar('本组完成')+`<div class="study">${I('circle-check',50)}<h1>完成 ${s.list.length} 词</h1><p>需要巩固 ${s.wrong.length} 词</p>
 ${s.wrong.length?btn('redo','再练错词','neutral wide'):''}${btn('spellAgain','拼写这一组',options.spell?'primary wide':'neutral wide')}${s.afterStudy?nextStudyAction(learningPlan(),'primary wide'):''}${btn('home','回到首页','link')}</div>`;
}
function drawPage(){
 const pages={planList,reviewList,features:toolsPage,explore,associations:readPane,center,prefs:center,content,profile,scenes:sceneGallery,settings:mySettings,stats,notebooks,sentences,books,saved:listPage,browse:listPage,collection:listPage,search:lookupPage,detail:params.lookup?lookupDetail:detail,session:sessionPage,finish};
 app.innerHTML=`<div class="shell"><main>${page==='saved'?subbar('',icon('search','search','查单词')):''}${pages[page]()}</main></div>`;
}
function collection(title,words){go('collection',{title,words})}
function openMode(mode,list){
 if(list)return start(mode,list);
 const p=plan();
 const choices=[['本节预习',p.left],['近日已学',recent()],['全部已学',p.seen],['生词本',state.saved],['错词本',state.mistakes],['当前词书',p.all]];
 show(modes[mode],group(...choices.map(([title,arr],i)=>row('source',title,'',arr.length+' 词',i))),'sources',{choices,mode});
}
function listInput(name=''){return `<input class="field" id="name" maxlength="30" placeholder="名称" value="${esc(name)}">`}
function download(name,text){
 if(native){native.write(name,text);return}
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
function exportWords(pdf){
 const words=listWords(),name=params.title||bookTitle(params.book)||'词屿单词本';
 close();
 if(!pdf)return download('词屿词表.txt',words.map(w=>w+'\t'+short(w)).join('\n'));
 const div=document.createElement('div');div.id='printing';
 div.innerHTML='<h1>'+esc(name)+'</h1>'+words.map(w=>`<article><strong>${esc(w)}</strong>　${phon(w)}<p>${esc(short(w))}</p>${state.notes[w]?'<p>笔记　'+esc(state.notes[w])+'</p>':''}</article>`).join('');
 $('#printing')?.remove();document.body.appendChild(div);
 if(native){document.body.classList.add('printing');setTimeout(()=>native.printPDF(),300)}
 else window.print();
}
window.afterPrint=()=>{document.body.classList.remove('printing');$('#printing')?.remove()};
window.onafterprint=window.afterPrint;
let inputType='import';
function importText(raw,filename=''){
 if(inputType==='backup'){
 try{const data=restore(raw);show('确认恢复备份？',`<p>将用备份的 ${Object.keys(data.cards).length} 条学习记录及个人设置覆盖本机数据。</p>${btn('confirmRestore','确认恢复','primary wide')}`,'restore',data)}
 catch{close();toast('文件无效，请选择词屿 JSON 备份')}
 return;
 }
 const {valid,errors}=readList(raw);
 show('导入词表',`<p>识别到 ${Object.keys(valid).length} 个单词或词组。</p>${errors.length?'<p class="hint">未识别 '+errors.length+' 行，请补充中文释义。<br>'+errors.slice(0,3).map(esc).join('<br>')+'</p>':''}${Object.keys(valid).length?'<label>词书名称'+listInput(filename.replace(/\.[^.]*$/,''))+'</label><p class="hint">填写名称可单独成书，留空则追加到「我的词单」。</p>'+btn('confirmImport','导入并查看','primary wide'):btn('import','重新输入','neutral wide')}`,'imported',valid);
}
function pickFile(type){inputType=type;$('#file').value='';$('#file').click()}
$('#file').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>8000000){close();return toast('文件较大，请分批导入')}try{
 const text=file.text?await file.text():await new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(reader.result);
  reader.onerror=reader.onabort=reject;reader.readAsText(file);
 });
 importText(text,file.name);
 }catch{close();toast('文件读取失败，请确认文件可访问后重试')}};
function act(a,v,b){
 if(a==='voicePack')return voicePack();
 if(a==='voiceStop'){native.cancelPack();return voicePack()}
 if(a==='voiceStart'){
   const words=bookWords().slice(200*Number(v),200*Number(v)+200).map(spokenText);
   native.pack(JSON.stringify(words),options.accent);return voicePack();
 }
 if(a==='cloud')return ciyuCloud.action(v);
 const s=session,z=dialogContext;
 if(handleCatalog(a,v)||handleReviewCard(a,v)||handleLesson(a,v)||handleStudy(a,v)||handleSummary(a,v))return;
 switch(a){
 case 'home':return tab('home');
 case 'learnMode':options.learnMode=v;save();if(page==='center')return render();return tab('home');
 case 'planList':return go('planList');
 case 'reviewList':return openReviewList();
 case 'reviewDemo':return start('learn',['retain','float','counsel','devil','accord'],'due',null,true);
 case 'repeatReview':return start('learn',s.list,'due',null,true);
 case 'mixedReview':return start('learn',z.slice(0,options.review),'due',null,true);
 case 'back':return back();
 case 'close':return close();
 case 'settings':case 'profile':case 'scenes':case 'books':case 'prefs':case 'center':case 'content':case 'notebooks':case 'stats':case 'sentences':return go(a);
 case 'tab':return go(v);
 case 'panel':return go(v,{},true);
 case 'saved':return go('saved',{filter:v||'saved'});
 case 'scene':return switchScene(+v);
 case 'sceneWord':return go('detail',{w:v});
 case 'identity':return show('个人资料',`<div class="avatarEditor"><img src="${esc(avatarURL())}" alt="当前头像">${btn('avatarPick','更换头像','neutral wide')}</div>`+listInput(options.name)+'<p>身份标识</p>'+sel('称号','badge',['探索者','四级备考中','六级备考中','考研人','终身学习者'])+btn('setName','保存','primary wide'));
 case 'avatarPick':return pickAvatar();
 case 'setName':options.name=$('#name').value.trim()||'词屿旅人';break;
 case 'goal':return openPace('goal');
 case 'pace':return openPace(v);
 case 'newRound':return openPace('next');
 case 'search':return openDictionary();
 case 'browse':return go('browse',{book:v});
 case 'select':if(v!==options.book){options.book=v;state.resume=state.reviewResume=null}save();return tab('home');
 case 'phrases':return collection('备考常用词组',examplePhrases.map(t=>t.split(/ (?=[\u3400-\u9fff])/)[0]));
 case 'history':return collection(v==='recent'?'近日已学':'全部已学',v==='recent'?recent():Object.keys(state.cards));
 case 'filter':params.filter=v;params.limit=40;return render();
 case 'more':params.limit=(params.limit||40)+40;$('#results').innerHTML=results();return;
 case 'lookupForget':localStorage.removeItem(lookupKey);render();return;
 case 'lookupPaste':return lookupPaste();
 case 'lookupClear':return lookupEdit('');
 case 'lookupTab':params.section=v;render();return;
 case 'detail':if(page==='search'){rememberLookup(v);go('detail',{w:v,lookup:true});if(options.auto)speak(v);return}
 if(page==='session'&&s.mode==='player')s.playing=false;go('detail',{w:v});if(options.auto)speak(v);return;
 case 'say':return speak(v);
 case 'save':{
 const on=state.saved.includes(v);
 if(on)state.saved=state.saved.filter(x=>x!==v);else state.saved.unshift(v);
 save();if(page==='saved'||page==='session')render();else b.outerHTML=b.classList.contains('lookupStar')?lookupStar(v):bookmark(v);return toast(on?'已移出生词本':'已加入生词本')}
 case 'note':return show('笔记 · '+v,`<textarea class="field" id="note" maxlength="1000" placeholder="写下搭配、例句或记忆方法">${esc(state.notes[v])}</textarea>${btn('noteSave','保存笔记','primary wide',v)}`);
 case 'noteSave':if($('#note').value.trim())state.notes[v]=$('#note').value.trim();else delete state.notes[v];break;
 case 'master':if(state.cards[v]?.mastered)relearn(v);else schedule(v,4);break;
 case 'starEx':{const [w,k]=v.split('|'),ex=examples(w)[k],i=state.sentences.findIndex(t=>t[0]===ex[0]);if(i<0)state.sentences.push(ex);else state.sentences.splice(i,1);toast(i<0?'已加入句库':'已移出句库');break}
 case 'removeSentence':if(+v<state.sentences.length)state.sentences.splice(+v,1);else state.quotes.splice(+v-state.sentences.length,1);break;
 case 'quoteSpeak':return speak(quotes[quoteIndex][0]);
 case 'nextQuote':quoteIndex=(quoteIndex+1)%quotes.length;break;
 case 'unquote':case 'quoteStar':{const n=a==='unquote'?+v:quoteIndex;state.quotes=state.quotes.includes(n)?state.quotes.filter(i=>i!==n):[n,...state.quotes];break}
 case 'editNotebook':return show('管理单词本',listInput(params.title)+btn('renameBook','保存名称','primary wide')+btn('deletePrompt','删除单词本','neutral wide'));
 case 'renameBook':{const n=$('#name').value.trim();if(!n)return;state.notebooks[params.notebook].name=params.title=n;break}
 case 'deletePrompt':return show('确定删除单词本？','<p>仅删除此单词本，学习进度、收藏和笔记将保留。</p>'+btn('deleteBook','确认删除','wide primary')+btn('close','取消','wide neutral'));
 case 'deleteBook':state.notebooks.splice(params.notebook,1);close();save();return back();
 case 'newBook':return show('新建单词本',listInput()+btn('createBook','创建','primary wide',v));
 case 'createBook':{const name=$('#name').value.trim();if(!name){$('#name').focus();return}state.notebooks.push({name,words:v?[v]:[]});toast('单词本已创建');break}
 case 'notebook':return go('collection',{title:state.notebooks[v].name,words:state.notebooks[v].words,notebook:+v});
 case 'addTo':return show('加入单词本',group(...state.notebooks.map((book,i)=>row('toggleBook',book.name,'book-open',book.words.includes(v)?'已加入':'',i)),row('newBook','新建单词本','plus','',v)),'add',v);
 case 'toggleBook':{const arr=state.notebooks[v].words,i=arr.indexOf(z);if(i<0)arr.push(z);else arr.splice(i,1);toast(i<0?'已加入单词本':'已从单词本移除');break}
 case 'study':if(page==='session')return;if(page==='home'&&v==='due'&&!reviewQueue(plan()).length)return openReviewList();return startStudy(v==='due'?'due':'fresh');
 case 'quick':{const p=plan();if(v==='recap'||v==='preview')return start('player',v==='recap'?recent():p.left.slice(0,200));if(v==='today')return start('dictate',dayLog().learn);if(v==='seen')return start('quiz',shuffle(p.seen));return openMode(v)}
 case 'allModes':case 'practiceList':return show('选择练习',group(page==='reviewList'?row('mixedReview','混合复习','brain','不计进度'):'',...Object.entries(modes).map(([k,n])=>row('mode',n,'','',k))),'modes',a==='practiceList'?listWords():null);
 case 'mode':return openMode(v,z);
 case 'source':return start(z.mode,(+v===0||z.mode==='player')?z.choices[v][1]:shuffle(z.choices[v][1]));
 case 'flip':s.flipped=true;if(options.auto)speak(s.queue[0]);window.scrollTo(0,0);return render();
 case 'rate':return advance(+v);
 case 'answer':return answer(v);
 case 'submit':if($('#answer').value.trim())answer($('#answer').value);return;
 case 'hint':s.hint=true;b.textContent=s.queue[0][0]+' · '+s.queue[0].length+' 个字符';return;
 case 'continue':return advance(s.answer.ok?2:0);
 case 'redo':return start('quiz',s.wrong);
 case 'spellAgain':return start('spell',s.list);
 case 'prev':case 'next':return playerStep(a==='next'?1:-1);
 case 'play':s.playing=!s.playing;if(s.playing)playNow();else stopSound();return render();
 case 'exportList':return show('导出词表',group(row('pdf','保存为 PDF','file-text'),row('txt','导出为 TXT','download'))+'<p class="hint">PDF 请在打印页面选择「另存为 PDF」。</p>');
 case 'pdf':case 'txt':return exportWords(a==='pdf');
 case 'backup':return download('ciyu-'+dateKey()+'.json',JSON.stringify(state));
 case 'restore':return pickFile('backup');
 case 'confirmRestore':{
 try{if(!ciyuCloud.persist(z))return}catch{close();return toast('存储空间不足，未恢复')}
 Object.assign(options,z.settings);Object.assign(state,z,{settings:options});installBooks();
 native?.remind(options.reminder);tab('home');return toast('备份已恢复')}
 case 'import':return show('导入词表',`<p class="hint">每行一个单词，或用逗号、制表符分隔英文与中文。支持 TXT、CSV、TSV。</p><textarea id="raw" class="field" placeholder="breeze&#10;take part in,参加"></textarea>${btn('parse','识别词表','primary wide')}${btn('pick','从文件导入','neutral wide')}`);
 case 'parse':inputType='import';return importText($('#raw').value);
 case 'pick':return pickFile('import');
 case 'confirmImport':return addImport(z);
 case 'about':return show('词屿 1.2','<p>本地学习工具 · 无需登录</p><p class="hint">词表包括 lhish/English-Vocabulary 和 maimemo-export 公开整理版，仅限个人学习，禁止商用。英汉词典与考试标签来自 ECDICT（MIT），英文词义及词汇关系来自 Princeton WordNet 3.0。双语例句来自 Tatoeba（经 ManyThings，CC BY 2.0 FR）及自编内容。例句、词组和拆分供参考。拼读分组参考 CMUdict 和 Moby Hyphenator II。部分音标参考 CMUdict 转写，可能与朗读口音不同。复习使用 ts-fsrs 5.4.2（FSRS-6）。图片来自 Unsplash、Pexels，图标来自 Lucide。</p>'+btn('licenses','查看许可','neutral wide'));
 case 'licenses':return show('许可与来源','<pre class="multiline">'+esc(window.licensesText)+'</pre>');
 default:return;
 }
 close();save();render();
}
document.addEventListener('click',e=>{if(e.target.closest('#homeSearchSubmit')){submitHomeSearch();return}const b=e.target.closest('[data-act]');if(b)act(b.dataset.act,b.dataset.v,b)});
document.addEventListener('change',e=>{
 const k=e.target.dataset.setting;if(!k)return;
 if(k==='daily'){
  options.scene=sceneIndex();options.sceneDay=dateKey();
  if(captionState?.scene===options.scene){
   captionState.day=e.target.checked?options.sceneDay:'';
   try{localStorage.setItem(captionKey,JSON.stringify(captionState))}catch{}
  }
 }
 options[k]=e.target.type==='checkbox'?e.target.checked:typeof defaults[k]==='number'?+e.target.value:e.target.value;
 if(k==='reminder'){if(native)native.remind(options.reminder);else toast('定时提醒仅在安卓安装包中可用')}
 save();render();
});
document.addEventListener('input',e=>{if(e.target.id==='bookSearch'){params.term=e.target.value;$('#shelf').innerHTML=shelf()}else if(e.target.id==='query'){params.limit=40;params.q=e.target.value;if(page==='search')window.scrollTo(0,0);$('#results').innerHTML=results()}});
document.addEventListener('focusin',e=>{if(page==='home'&&e.target.id==='homeQuery'){const value=e.target.value;openDictionary();if(value)lookupEdit(value)}});
document.addEventListener('keydown',e=>{
 if(dialog.open||e.isComposing)return;
 if(page==='home'&&e.key==='Enter'&&e.target.id==='homeQuery'){e.preventDefault();submitHomeSearch();return}
 if(page==='search'&&e.key==='Enter'&&e.target.id==='query'){e.preventDefault();$('#results .wordtext')?.click();return}
 if(e.key==='Escape')back();
 if(page==='home'&&['ArrowRight','ArrowLeft'].includes(e.key))switchScene(sceneIndex()+(e.key==='ArrowLeft'?-1:1));
 if(page==='session'&&e.key==='Enter'&&!e.repeat&&!e.target.closest('button')){e.preventDefault();if(session.mode==='learn'){if(!session.flipped&&stage(session)>0)return;act(session.flipped?'rate':'flip',String(session.reviewGrade??2));return}if(session.answer)act('continue');else if($('#answer'))act('submit')}
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stopSound();if(session)session.playing=false;save()}
 else {refreshDay();if(page==='home'||session?.mode==='player')render()}
});
setInterval(()=>{if(!document.hidden)refreshDay();if(!document.hidden&&page==='session'&&!session.demo){dayLog().seconds++;if(dayLog().seconds%10===0)save()}},1000);
window.onReminderDenied=()=>{options.reminder='off';save();render()};
window.addEventListener('pagehide',save);
ciyuCloud.boot();
// Anchor the rotation even when the user only opens the home screen.
try{if(localStorage.getItem(key)===null)save()}catch{}
render();
if(location.hash==='#review-demo'){openReviewList();act('reviewDemo')}
