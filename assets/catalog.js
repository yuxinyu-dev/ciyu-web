'use strict';
const examplePhrases=['in terms of 就……而言','as a result of 由于','take into account 考虑到','in response to 作为对……的回应','in contrast to 与……相比','in addition to 除……以外','at the expense of 以……为代价','in the long run 从长远来看','be associated with 与……有关','be subject to 受……影响','result in 导致','result from 起因于','be likely to 有可能','give rise to 引起','be aware of 意识到','take advantage of 利用','make sense of 理解','depend on 依靠','deal with 处理','cope with 应对','account for 解释，占比','carry out 执行','keep track of 追踪','in favor of 赞同','play a role in 在……中起作用','in spite of 尽管','in accordance with 按照','on behalf of 代表','in particular 尤其','in the absence of 在缺少……的情况下','on the basis of 根据','pay attention to 注意','with regard to 关于','in light of 鉴于','be exposed to 接触','be concerned about 关心','be capable of 能够','have access to 有机会使用','draw a conclusion 得出结论','to some extent 在一定程度上','make a difference 产生影响','put forward 提出','turn out 结果是','run out of 用完','set aside 留出','on average 平均而言','be responsible for 对……负责','regardless of 不管','cut down on 减少','keep up with 跟上'];
for(const item of examplePhrases){const [w,c]=item.split(/ (?=[\u3400-\u9fff])/);lexicon[w]={...lexicon[w],c}}

const vocabulary=(s)=>s.trim().split(/\s+/).filter(w=>Object.prototype.hasOwnProperty.call(lexicon,w));
lists.primary=vocabulary('hello goodbye morning evening night day week month year school teacher student class lesson book notebook pencil pen bag eraser ruler desk chair door window board paper black white red orange yellow green blue purple pink brown gray one two three four five six seven eight nine ten eleven twelve twenty thirty forty fifty hundred cat dog pig bird horse cow sheep rabbit fish chicken panda bear elephant monkey tiger lion duck mouse family father mother brother sister uncle aunt cousin boy girl baby child friend head nose ear arm mouth eye hand leg foot face body hair water juice milk bread tea rice egg fruit meat dinner lunch breakfast apple banana pear grape peach potato tomato cake candy car bus bike train plane road park shop hospital house bedroom garden kitchen room table bed ball game story song music play read walk run swim dance eat drink write look see hear speak say sing give help draw open close smile love like want good bad new old big small young tall short long high fast happy sad hot cold sunny rainy wind snow sun moon sky star river tree flower grass');
lists.primary=[...new Set(lists.primary)];
lists.phrases=examplePhrases.map(t=>t.split(/ (?=[\u3400-\u9fff])/)[0]);
const advancedPhrases=`be attributed to 归因于
in the wake of 紧随……之后
put up with 忍受
on the grounds that 理由是
by virtue of 凭借
bring about 引起
take precedence over 优先于
at odds with 与……不一致
in line with 符合
be inclined to 倾向于
as opposed to 与……相对
fall short of 未达到
come to terms with 接受并适应
in pursuit of 追求
in proportion to 与……成比例
be immune to 不受……影响
conform to 遵守
in conjunction with 与……一起
in the face of 面对
be committed to 致力于
be reluctant to 不愿
in the meantime 与此同时
in turn 反过来
compensate for 弥补
take for granted 认为理所当然
be derived from 源自
be confronted with 面临
in the context of 在……背景下
in retrospect 回顾起来
be consistent with 与……一致
come up with 想出
set out to 着手做
at the forefront of 在……前沿
contribute to 有助于
be vulnerable to 易受……伤害
pose a threat to 对……构成威胁
rule out 排除
in the event of 万一
prior to 在……之前
in essence 本质上
to date 迄今为止
by no means 绝非
be equivalent to 相当于
run counter to 与……背道而驰
give way to 让位于
go through 经历
in the interest of 为了……的利益
in excess of 超过
in comparison with 和……相比
be bound to 必定`;
lists.advanced=advancedPhrases.split('\n').map(line=>{const [w,c]=line.split(/ (?=[\u3400-\u9fff])/);lexicon[w]={...lexicon[w],c};return w});
// Keep the same key for a collocation in search, lessons, saved words and restored backups.
function phraseParts(text){
 const m=text.match(/^([a-zA-ZéÉ.'’-]+(?: [a-zA-ZéÉ.'’-]+)+)\s+([\u3400-\u9fff].*)$/);
 if(!m)return null;
 const key=m[1].toLowerCase().replace(/’/g,"'");
 return key.length<=60&&/^[a-zé]/.test(key)?[key,m[2]]:null;
}
function registerPhrases(){
 const known=new Set([...lists.phrases,...lists.advanced]);
 for(const entry of Object.values(lexicon)){
  for(const line of entry.phr||[]){
   const pair=phraseParts(line);
   if(!pair)continue;
   const [key,c]=pair;
   if(!lexicon[key])lexicon[key]={c};
   known.add(key);
  }
 }
 return [...known];
}
lists.collocations=registerPhrases();
const basics=new Set(lists.cet4),postgrad=new Set(lists.ky);
lists.cet6plus=lists.cet6.filter(w=>!basics.has(w));
lists.kyplus=lists.ky.filter(w=>!basics.has(w));
lists.college=lists.cet6.filter(w=>basics.has(w)&&postgrad.has(w));
const catalog={
 cet4:['大学','四级','大学英语四级','ECDICT · 四级标签词汇','基础词汇','orange'],
 cet6:['大学','六级','大学英语六级','ECDICT · 六级标签词汇','基础词汇','pine'],
 ky:['大学','考研','考研英语','ECDICT · 考研标签词汇','备考词汇','red'],
 cet6plus:['大学','六级','六级进阶词汇','剔除与四级重复的词汇','进阶词汇','purple'],
 kyplus:['大学','考研','考研进阶词汇','剔除与四级重复的词汇','进阶词汇','purple'],
 college:['大学','综合','四六级与考研共通词','同时带有三个考试标签的词','共通词汇','blue'],
 gk:['高中','高考','高中英语词汇','ECDICT · 高考标签词汇','高中英语','blue'],
 zk:['初中','中考','初中英语词汇','ECDICT · 中考标签词汇','初中英语','pine'],
 primary:['小学','小学','小学英语入门','自选 · 校园、家庭、自然与生活','日常生活','orange'],
 phrases:['词组','基础','备考常用词组','词屿自编 · 基础搭配与常用表达','常用词组','orange'],
 collocations:['词组','搭配','常用搭配与短语词典','取自词条中的搭配，含专业表达','词组搭配','pine'],
 advanced:['词组','进阶','六级与考研进阶词组','词屿自编 · 阅读与写作搭配','进阶词组','red'],
 ielts:['留学','雅思','雅思英语词汇','ECDICT · IELTS 标签词汇','IELTS','red'],
 toefl:['留学','托福','托福英语词汇','ECDICT · TOEFL 标签词汇','TOEFL','blue'],
 gre:['留学','GRE','GRE 词汇','ECDICT · GRE 标签词汇','备考词汇','purple'],
 custom:['我的','自选','我的词单','所有导入的单词与词组','个人词汇','blue']
};
const editionIndex={};
for(const item of editionBooks){
 const {id,title,category,words}=item;
 editionIndex[id]=item;
 lists[id]=words;
 const style=id.includes('Red')?'red':id.includes('Flash')?'purple':category==='六级'?'pine':category==='四级'?'orange':'blue';
 const intro=(id==='lhCET6'?'lhish':'maimemo')+' · 社区整理原序';
 catalog[id]=['大学',category,title,intro,id.includes('Red')?'红宝书':id.includes('Flash')?'词汇闪过':'备考词汇',style];
}
function wordSpelling(w,id=options.book){return editionIndex[id]?.capital[w]||w}
function installBooks(){
 for(const id of Object.keys(titles))if(!own(catalog,id))delete titles[id];
 for(const [id,meta] of Object.entries(catalog))titles[id]=meta[2];
 for(const [id,book] of Object.entries(state.imports))titles[id]=book.title;
}
const bookTitle=id=>titles[id]||'';
const sections=['我的','大学','高中','初中','小学','词组','留学'];
function books(){
 return subbar('词库',btn('import',I('plus',17)+'导入','link'))+
 `<label class="searchbox">${I('search')}<input type="search" id="bookSearch" spellcheck="false" placeholder="输入词书名称搜索" value="${esc(params.term)}"></label><div id="shelf">${shelf()}</div>`;
}
function shelf(){
 const cat=params.cat||'大学',query=(params.term||'').trim().toLowerCase().replace(/\s+/g,'');
 const tag=params.tag||'全部';
 const tags=cat==='大学'?['全部','四级','六级','考研','综合']:cat==='留学'?['全部','雅思','托福','GRE']:[];
 const ids=query?Object.keys(titles).filter(k=>[titles[k],...(catalog[k]||[]),k].join('').replace(/\s+/g,'').toLowerCase().includes(query)):
 cat==='我的'?[...new Set([options.book,...Object.keys(state.imports).reverse(),'custom'])]:
 Object.keys(catalog).filter(k=>catalog[k][0]===cat&&(tag==='全部'||catalog[k][1]===tag));
 if(!query&&cat==='大学'&&tag!=='全部'){
  const top=['lhCET6','mmRed','mmRedPlus','mmLiu','mmFlash','mmCET6Flash','mmCET4Flash'];
  ids.sort((a,b)=>(top.includes(a)?top.indexOf(a):99)-(top.includes(b)?top.indexOf(b):99));
 }
 const header=query?'':`<div class="catalogTabs">${sections.map(n=>btn('category',n,n===cat?'picked':'',n)).join('')}</div>
 ${tags.length?'<div class="catalogTags">'+tags.map(n=>btn('bookTag',n,n===tag?'picked':'',n)).join('')+'</div>':''}`;
 return header+`<div class="spines">${ids.map(k=>{
 const [,label,,intro,capt,tint]=catalog[k]||['我的','自选','','导入词书 · 支持原序学习','自建词书','pine'];
 const selected=k===options.book,words=lists[k]||bookWords(k);
 return `<div class="spine"><button class="miniCover ${tint}" data-act="browse" data-v="${k}"><strong>${label}</strong><span>${capt}</span><i></i></button>
 <div class="grow"><button data-act="browse" data-v="${k}" class="bookTitle">${esc(bookTitle(k))}</button>
 <p>${intro}</p><div class="row spread"><span>${words.length.toLocaleString('zh-CN')} 词</span>
 ${!words.length?btn('import','添加词表','pill'):selected?btn('study','在学 · 继续','pill','fresh'):btn('select','选用','pill',k)}</div></div></div>`
 }).join('')||empty('暂未收录这本词书','可以导入手上的词表，按原书顺序学习。')}</div>
 ${btn('import',I('plus',17)+'导入自己的词书','wide neutral')}
 <p class="hint">点击书名查看词表和学习顺序。词书之间共享学习进度。考试标签来自 ECDICT，供备考参考。</p>`;
}
function browseTools(k){
 const n=bookWords(k).length;
 const selected=k===options.book;
 return `<div class="toolsRow row spread">${sel('顺序','order',[['recommended','原序'],['mix','乱序'],['unitMix','组内乱序'],['alphabet','字母顺序']])}
 ${n>50?btn('units',params.unit===undefined?'全部单元':('第 '+(params.unit+1)+' 单元'),'unit'):''}
 ${n?(selected?btn('study','继续学习','pill','fresh'):btn('select','选用词书','pill',k)):btn('import','添加词表','pill')}</div>${editionIndex[k]?btn('origin','词表来源与收录说明 '+I('circle-help',14),'origin',k):''}`;
}
function unitWords(k,i){return bookWords(k).slice(i*50,i*50+50)}
function addImport(words){
 const title=$('#name')?.value.trim();
 const id=title?'user'+Date.now():'custom';
 const prior=state.custom,saved=state.saved;
 state.custom={...prior,...words};
 if(title)state.imports[id]={title,words:Object.keys(words)};
 if(page==='saved')state.saved=[...new Set([...saved,...Object.keys(words)])];
 if(!save()){delete state.imports[id];state.custom=prior;state.saved=saved;close();return toast('空间不足，未导入，请先备份')}
 installBooks();go('browse',{book:id});
}
function handleCatalog(a,v){
 if(a==='origin'){
 const book=editionIndex[v];
 show(book.title,`<p>原文件有 ${book.raw} 行，统一空格和大小写后保留第一次出现的词，共 ${book.words.length} 词。</p><p class="hint">沿用社区文件顺序。分组按每 50 词自动划分，可能与纸质书不同。释义由词屿另配。仅供个人学习。</p><p class="hint originSource">${esc(decodeURI(book.source))}</p>`);
 }
 else if(a==='category'){params.cat=v;params.tag='全部';render()}
 else if(a==='bookTag'){params.tag=v;render()}
 else if(a==='units'){
 const words=bookWords(params.book);
 show('词表分组',`<p class="hint">按当前顺序每 50 词分一组，选择后可单独练习该组。</p>${btn('unit','全部单元','wide neutral','all')}${group(...Array.from({length:Math.ceil(words.length/50)},(_,i)=>row('unit','第 '+(i+1)+' 单元','',(i*50+1)+' – '+Math.min(i*50+50,words.length),i)))}`)
 }
 else if(a==='unit'){close();params.unit=v==='all'?undefined:+v;params.limit=40;params.q='';params.filter='all';render();window.scrollTo(0,0)}
 else return false;
 return true;
}

