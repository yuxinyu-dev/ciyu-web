'use strict';
const ciyuCloud=globalThis.ciyuCloud=(()=>{
 const origin='https://ezejviisqbhjydzmhqph.supabase.co',apiKey='sb_publishable_TdB4EpFmk1xqk04H50cAgA_kkRrbirR';
 const guest='ciyu.study.1',authKey='ciyu.auth.v1',table='/rest/v1/ciyu_progress';
 function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 let auth=read(authKey),busy=false,ending=false,timer,message='',conflict=null,last;
 const uid=auth?.id,key=uid?guest+'.user.'+uid:guest;
 const meta=read(key)?._cloud||{revision:0,dirty:false,time:0};
 const encode=JSON.stringify;
 function current(){return !ending && read(authKey)?.id===uid}
 function write(value,next){
   localStorage.setItem(key,encode({...value,_cloud:next}));
   last=encode(value);Object.assign(meta,next);
 }
 function persist(value){
   if(!current())return false;
   const raw=encode(value);
   if(!uid){localStorage.setItem(key,raw);return true}
   if(raw===last)return true;
   write(value,{...meta,dirty:true});
   schedule();
   return true;
 }
 function schedule(){
   if(!timer&&!conflict)timer=setTimeout(()=>{timer=null;sync()},750);
 }
 function status(){
   if(!uid)return '游客模式';
   if(busy)return '同步中…';
   if(conflict)return '需合并进度';
   return message||(meta.dirty?'待同步':meta.time?'已同步':'等待同步');
 }
 const hint=t=>'<p class="hint" style="overflow-wrap:anywhere">'+esc(t)+'</p>';
 const button=(v,t,primary=false)=>btn('cloud',t,(primary?'primary':'neutral')+' wide',v);
 function panel(){
   if(!uid)return loginForm();
   show('账号与同步',hint(auth.email||auth.phone)+hint(status()+(meta.time?' · 上次成功 '+new Date(meta.time).toLocaleString():''))+
     (busy?'':(conflict?hint('另一台设备也更新过。合并会保留两边的词，重复日期的统计取较大值，设置和同名笔记以本机为准。')+button('combine','合并两份记录',true):button('sync','立即同步',true))+
     (message==='登录已过期'?button('reauth','重新登录'):'')+
     (hasGuest()?button('askMerge','合并本机游客记录'):'')+button('exit','退出登录')),'account');
 }
 function hasGuest(){
   const g=read(guest);
   return g && ['cards','saved','days','notebooks','notes','custom','imports','mistakes','sentences','quotes'].some(k=>Object.keys(g[k]||{}).length)||g?.resume||g?.reviewResume;
 }
 function loginForm(phoneMode=!!auth?.phone&&!auth?.email){
   const label=phoneMode?'手机号':'邮箱';
   show(uid?'重新登录':'登录词屿',hint('登录服务由 Supabase Auth 提供。邮箱注册需要完成验证，手机号注册需要短信服务。')+hint('登录后自动同步学习进度、词书、笔记和偏好。游客记录只在确认合并后上传。')+
     '<form id="cloudLogin"><input class="field" required type="'+(phoneMode?'tel':'email')+'" autocomplete="'+(phoneMode?'tel':'email')+'" aria-label="'+label+'" placeholder="'+(phoneMode?'手机号（中国大陆默认 +86）':'邮箱地址')+'" '+(uid?'readonly value="'+esc(auth.email||auth.phone)+'"':'')+'>'+
     '<input class="field" required type="password" autocomplete="current-password" aria-label="密码" placeholder="密码（注册至少 8 位）">'+
     '<p class="hint" role="status"></p><button type="submit" class="primary wide">登录</button>'+
     (uid?'':'<button type="submit" name="signup" class="neutral wide">用此'+label+'注册'+(phoneMode?'并发送短信':'')+'</button><button type="button" name="switchMode" class="neutral wide">改用'+(phoneMode?'邮箱':'手机号')+'登录</button>'+btn('close','继续以游客身份学习','neutral wide'))+'</form>','login');
   const form=$('#cloudLogin');
   if(!uid)form.elements.switchMode.onclick=()=>{if(!busy)loginForm(!phoneMode)};
   let pendingPhone;
   form.onsubmit=async e=>{
     e.preventDefault();
     const signup=e.submitter?.name==='signup',email=form.elements[0].value.trim(),password=form.elements[1].value;
     const notice=form.querySelector('[role=status]');
     let phone=email.replace(/[\s()-]/g,'');
     if(/^1\d{10}$/.test(phone))phone='+86'+phone;
     if(phoneMode&&!/^\+[1-9]\d{7,14}$/.test(phone)){notice.textContent='请输入完整手机号，海外号码请加国际区号';return}
     if(signup&&password.length<8){notice.textContent='请设置至少 8 位密码';return}
     if(busy)return;
     busy=true;notice.textContent=signup?'注册中…':'登录中…';
     try{
       const data=pendingPhone?
         await request('/auth/v1/verify',{phone:pendingPhone,token:form.elements.sms.value.trim(),type:'sms'}):
         await request('/auth/v1/'+(signup?'signup':'token?grant_type=password'),phoneMode?{phone,password}:{email,password});
       if(!form.isConnected||!dialog.open||!current())return;
       if(!data.access_token&&phoneMode){
         if(!signup)throw Error('手机验证未完成');
         pendingPhone=phone;
         form.elements[0].readOnly=true;
         form.elements[1].disabled=true;
         form.elements[1].value='';
         form.elements.signup.remove();
         notice.insertAdjacentHTML('beforebegin','<input class="field" name="sms" required inputmode="numeric" autocomplete="one-time-code" placeholder="短信验证码">');
         form.querySelector('[type=submit]').textContent='验证并登录';
         notice.textContent='请填写手机收到的验证码';
         return;
       }
       if(!data.access_token){notice.textContent='请查收验证邮件，验证后回到这里登录。已有账号可直接登录。';return}
       const id=data.user.id;
       if(uid&&id!==uid)throw Error('请使用原账号登录');
       const accountKey=guest+'.user.'+id;
       if(!localStorage.getItem(accountKey)){
         const remote=await pull(id,data.access_token);
         if(!form.isConnected||!dialog.open||!current())return;
         const value=remote?restore(encode(remote.payload)):initial();
         localStorage.setItem(accountKey,encode({...value,_cloud:{revision:remote?.revision||0,dirty:!remote,time:remote?Date.now():0}}));
       }
       setAuth(data);
       ending=true;location.reload();
     }catch(err){notice.textContent=err.message}
     finally{busy=false}
   };
 }
 function setAuth(data){
   const next={id:data.user.id,email:data.user.email,phone:data.user.phone?'+'+data.user.phone.replace(/^\+/, ''):'',token:data.access_token,refresh:data.refresh_token,expires:data.expires_at||Date.now()/1000+data.expires_in};
   if(uid&&next.id!==uid)throw Error('请使用原账号登录');
   localStorage.setItem(authKey,encode(next));auth=next;
 }
 async function request(path,body,token,method=body?'POST':'GET'){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
   try{
     const res=await fetch(origin+path,{method,headers:{apikey:apiKey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(path.startsWith('/rest/')&&body?{Prefer:'return=representation'}:{})},
       body:body?encode(body):undefined,cache:'no-store',redirect:'error',signal:controller.signal});
     const data=await res.json().catch(()=>null);
     if(!res.ok){
       if(res.status===409&&path===table)return [];
       if(res.status===429)throw Error('请求过于频繁，请稍后再试');
       if(body?.phone&&['phone_provider_disabled','sms_send_failed','provider_disabled'].includes(data?.error_code))throw Error('手机服务暂不可用，请改用邮箱登录');
       if(path.endsWith('/verify'))throw Error('验证码无效或已过期');
       if(body?.phone)throw Error('请检查手机号和密码，或改用邮箱登录。手机注册需开通短信服务。');
       if(path.includes('refresh_token')&&[400,401].includes(res.status))throw Error('登录已过期');
       if(path.includes('grant_type=password')&&res.status===400)throw Error('邮箱或密码错误，或邮箱尚未验证');
       if(path.endsWith('signup'))throw Error('注册失败。内测期间仅项目团队邮箱能收到验证邮件，请检查邮箱和密码。');
       if(res.status===401)throw Error('登录已过期');
       throw Error('云服务暂不可用');
     }
     return data;
   }catch(e){if(e.name==='AbortError'||e instanceof TypeError)throw Error('连接失败，联网后重试');throw e}
   finally{clearTimeout(timeout)}
 }
 const filter=id=>'?user_id=eq.'+encodeURIComponent(id);
 async function pull(id,token){
   const rows=await request(table+filter(id)+'&select=revision,payload',null,token);
   if(!Array.isArray(rows))throw Error('读取失败');
   return rows[0];
 }
 function merge(a,b){
   const result=JSON.parse(encode(a));
   const union=(x,y)=>[...new Set([...x,...y])];
   for(const k of ['notes','custom','imports'])result[k]={...b[k],...a[k]};
   for(const k of ['saved','mistakes','quotes'])result[k]=union(a[k],b[k]);
   result.sentences=union(a.sentences.map(encode),b.sentences.map(encode)).map(x=>JSON.parse(x));
   for(const book of b.notebooks){
     const old=result.notebooks.find(n=>n.name===book.name);
     if(old)old.words=union(old.words,book.words);else result.notebooks.push(book);
   }
   for(const [word,card] of Object.entries(b.cards)){
     const prev=a.cards[word];
     if(!prev||(card.fsrs?.last_review||0)>(prev.fsrs?.last_review||0))result.cards[word]=card;
   }
   for(const [day,log] of Object.entries(b.days)){
     const d=result.days[day];
     if(!d){result.days[day]=log;continue}
     d.learn=union(d.learn,log.learn);
     d.review=union(d.review,log.review).filter(w=>!d.learn.includes(w));
     for(const k of ['seconds','correct','total'])d[k]=Math.max(d[k],log[k]);
     if(log.rounds)d.rounds={...log.rounds,...d.rounds};
   }
   for(const k of ['resume','reviewResume'])if(!result[k]&&b[k]?.book===a.settings.book)result[k]=b[k];
   return restore(encode(result));
 }
 function replace(value,next){
   write(value,next);
   Object.assign(options,value.settings);Object.assign(state,value,{settings:options});
   installBooks();native?.remind(options.reminder);render();
 }
 async function sync(manual=false,watch=false){
   if(!uid||busy||!current()||conflict)return;
   clearTimeout(timer);timer=null;
   const before=status(),previousTime=meta.time;
   busy=true;message='';
   if(manual)panel();
   try{
     if(auth.expires<Date.now()/1000+90){
       const data=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:auth.refresh});
       if(!current())return;
       setAuth(data);
     }
     if(meta.dirty){
       const revision=meta.revision+1,raw=encode(state),payload=JSON.parse(raw);
       const rows=meta.revision?
         await request(table+filter(uid)+'&revision=eq.'+meta.revision,{revision,payload},auth.token,'PATCH'):
         await request(table,{user_id:uid,revision,payload},auth.token);
       if(!current())return;
       if(rows?.[0]?.revision===revision){
         write(state,{revision,dirty:raw!==encode(state),time:Date.now()});
         return;
       }
     }
     if(watch&&!manual&&!meta.dirty){
       const rows=await request(table+filter(uid)+'&select=revision',null,auth.token);
       if(!current()||meta.dirty)return;
       if(rows?.[0]?.revision===meta.revision)return;
       if(session||stack.some(x=>x.active)||!['home','profile','settings'].includes(page)||(dialog.open&&popup!=='account')){
         message='回到首页后更新';return;
       }
     }
     const remote=await pull(uid,auth.token);
     if(!current())return;
     if(!remote)throw Error('未找到云端记录，请重试');
     if(remote.revision!==meta.revision){
       const value=restore(encode(remote.payload));
       if(meta.dirty){conflict={value,revision:remote.revision};toast('云端有新记录，请在个人主页合并');return}
       if(session||stack.some(x=>x.active)||!['home','profile','settings'].includes(page)||(dialog.open&&popup!=='account')){
         message='回到首页后更新';return;
       }
       replace(value,{revision:remote.revision,dirty:false,time:Date.now()});
     }else if(!meta.dirty)write(state,{...meta,time:Date.now()});
   }catch(err){message=err.message}
   finally{
     busy=false;
     if(current()&&meta.dirty&&!message&&!conflict)schedule();
     if(current()&&(manual||before!==status()||previousTime!==meta.time||(popup==='account'&&!dialog.querySelector('[data-v=exit]')))){
       if(dialog.open&&popup==='account')panel();
       if(['profile','settings'].includes(page))render();
     }
   }
 }
 async function action(v){
   try{
     if(!v)return panel();
     if(busy||!uid||!current())return;
     if(v==='sync')return sync(true);
     if(v==='reauth')return loginForm();
     if(v==='askMerge')return show('合并游客记录',hint('确认这些游客记录属于你吗？合并到 '+(auth.email||auth.phone)+' 后清空本机游客记录。同日统计取较大值，同名笔记保留账号内容。')+button('merge','确认合并',true)+button('','取消'));
     if(v==='merge'||v==='combine'){
       const incoming=v==='merge'?restore(localStorage.getItem(guest)):conflict.value;
       const empty=!Object.keys(state.cards).length&&!state.saved.length&&!state.notebooks.length&&!Object.keys(state.notes).length&&!Object.keys(state.imports).length;
       const value=v==='merge'&&empty?merge(incoming,state):merge(state,incoming);
       replace(value,{...meta,dirty:true,revision:v==='combine'?conflict.revision:meta.revision});
       if(v==='merge')localStorage.removeItem(guest);else conflict=null;
       panel();return sync(true);
     }
     if(v==='exit')return show('退出登录',hint(meta.dirty?'尚有未同步记录。退出后保留在本机，下次登录同一账号可继续同步。':'退出后将返回本机游客模式。')+button('confirmExit','确认退出',true)+button('','取消'));
     if(v==='confirmExit'){
       ending=true;localStorage.removeItem(authKey);native?.remind('off');
       request('/auth/v1/logout?scope=local',{},auth.token).catch(()=>{});
       location.reload();
     }
   }catch{toast('操作未完成，请检查本机空间和记录')}
 }
 function boot(){
   last=encode(state);
   window.addEventListener('storage',e=>{if(e.key===authKey&&!current()){ending=true;location.reload()}});
   if(!uid)return;
   if(hasGuest())setTimeout(()=>{if(page==='home'&&!dialog.open)toast('个人主页 → 账号与同步 可合并游客记录')},500);
   native?.remind(options.reminder);
   const retry=()=>{if(!document.hidden)sync(false,true);else if(meta.dirty)sync()};
   window.addEventListener('online',retry);
   document.addEventListener('visibilitychange',retry);
   let ticks=0;
   setInterval(()=>{
     if(document.hidden||navigator.onLine===false||message==='登录已过期')return;
     if(message&&message!=='回到首页后更新'&&++ticks%8)return;
     retry();
   },4000);
   retry();
 }
 return {key,persist,boot,action,row:()=>row('cloud','账号与同步','badge-check',status())};
})();
