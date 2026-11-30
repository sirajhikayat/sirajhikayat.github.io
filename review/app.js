(function(){
'use strict';
var $app=document.getElementById('app');
var KEY='review.v1';
var store=(function(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}})();
function save(){try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
var stack=[];
function go(fn){stack.push(fn);if(stack.length>1)history.pushState({},'');fn()}
function back(){if(stack.length>1){stack.pop();stack[stack.length-1]()}}
window.addEventListener('popstate',function(){if(stack.length>1)back()});
function page(title,body,hasBack){
  $app.innerHTML='<header>'+(hasBack?'<button class="back" id="bk" aria-label="رجوع">›</button>':'')+'<h1>'+esc(title)+'</h1></header>'+body;
  var b=document.getElementById('bk');if(b)b.onclick=function(){history.back()};window.scrollTo(0,0);
}
function packFor(st,gr,sub){return (window.PACKS||[]).filter(function(p){return p.stage===st&&p.grade===gr&&p.subject===sub})[0]}
function stageHome(){
  var h='<p class="note">اختر المرحلة والصف والمادة. المحتوى المتاح الآن محدود، وسيُضاف تباعا.</p>';
  STRUCTURE.forEach(function(s,i){
    var n=(window.PACKS||[]).filter(function(p){return p.stage===s.id}).length;
    h+='<button class="item" data-i="'+i+'"><span>'+esc(s.title)+'</span><span class="tag'+(n?' on':'')+'">'+(n?'متاح':'قريبا')+'</span></button>';
  });
  h+='<div class="warn">الأسئلة تدريبية مكتوبة أصلا، وليست امتحانا رسميا ولا نصا من كتاب الوزارة. راجع كتاب المدرسة دائما.</div>';
  page('مراجعة المدرسة',h,false);
  [].forEach.call($app.querySelectorAll('.item'),function(b){b.onclick=function(){go(function(){gradeList(STRUCTURE[+b.dataset.i])})}});
}
function gradeList(s,root){
  var h='';
  s.grades.forEach(function(g){
    var n=(window.PACKS||[]).filter(function(p){return p.stage===s.id&&p.grade===g}).length;
    h+='<button class="item" data-g="'+g+'"><span>الصف '+GRADE_NAMES[g]+'</span><span class="tag'+(n?' on':'')+'">'+(n?'متاح':'قريبا')+'</span></button>';
  });
  if(root)h='<p class="note">اختر الصف ثم المادة. المتاح الآن: العلوم للصف الثالث الإعدادي (الفصل الأول، الوحدات 1-3). باقي المواد والصفوف تُضاف تباعا.</p>'+h+'<div class="warn">الأسئلة تدريبية مكتوبة أصلا، وليست امتحانا رسميا ولا نصا من كتاب الوزارة. راجع كتاب المدرسة دائما.</div>';
  page(root?'مراجعة الإعدادية':s.title,h,!root);
  [].forEach.call($app.querySelectorAll('.item'),function(b){b.onclick=function(){go(function(){subjectList(s,+b.dataset.g)})}});
}
function subjectList(s,g){
  var h='';
  s.subjects.forEach(function(x){
    var p=packFor(s.id,g,x[0]);
    h+='<button class="item'+(p?'':' off')+'" data-s="'+x[0]+'"><span>'+esc(x[1])+'</span><span class="tag'+(p?' on':'')+'">'+(p?'متاح':'قريبا')+'</span></button>';
  });
  page('الصف '+GRADE_NAMES[g]+' - '+s.title.replace('المرحلة ',''),h,true);
  [].forEach.call($app.querySelectorAll('.item'),function(b){b.onclick=function(){
    var p=packFor(s.id,g,b.dataset.s);
    if(!p){toast();return}go(function(){packHome(p)})}});
}
function toast(){var d=document.createElement('div');d.className='warn';d.textContent='هذه المادة لم تُضف بعد.';$app.insertBefore(d,$app.children[1]);setTimeout(function(){d.remove()},1800)}
function best(pid,uid){var b=(store.best||{})[pid+':'+uid];return b==null?null:b}
function packHome(p){
  var h='<div class="warn"><b>المصدر:</b> '+esc(p.source.name)+'<br>'+esc(p.source.note)+'</div>';
  p.units.forEach(function(u){
    var b=best(p.id,u.id);
    h+='<button class="item" data-u="'+u.id+'"><span>الوحدة '+u.id+': '+esc(u.title)+'<small>'+u.questions.length+' سؤالا'+(b!=null?' | أفضل نتيجة: '+b+'%':'')+'</small></span><span class="tag"'+(u.unverified?' style="background:#fff3d6;color:#7a4b00">غير موثق من الكتاب':'>اختبار')+'</span></button>';
  });
  var all=0;p.units.forEach(function(u){all+=u.questions.length});
  h+='<button class="item" data-u="all"><span>كل الوحدات معا<small>'+all+' سؤالا'+(best(p.id,'all')!=null?' | أفضل نتيجة: '+best(p.id,'all')+'%':'')+'</small></span><span class="tag">اختبار</span></button>';
  var wr=(store.wrong||{})[p.id]||[];
  h+='<button class="btn sec" id="wr">أسئلتي الخاطئة ('+wr.length+')</button><button class="btn sec" id="cards">بطاقات المراجعة (أسئلة مقالية)</button>';
  page(p.title,h,true);
  [].forEach.call($app.querySelectorAll('.item'),function(b){b.onclick=function(){
    var uid=b.dataset.u,pool=[];
    p.units.forEach(function(u){if(uid==='all'||String(u.id)===uid)u.questions.forEach(function(q,i){pool.push({q:q,k:u.id+'-'+i,u:u.id})})});
    go(function(){startQuiz(p,uid,shuffle(pool).slice(0,10))})}});
  document.getElementById('cards').onclick=function(){go(function(){cardsView(p)})};
  document.getElementById('wr').onclick=function(){
    var pool=[];p.units.forEach(function(u){u.questions.forEach(function(q,i){if(wr.indexOf(u.id+'-'+i)>-1)pool.push({q:q,k:u.id+'-'+i,u:u.id})})});
    if(!pool.length){toast();return}go(function(){startQuiz(p,'wrong',shuffle(pool).slice(0,10))})};
}
function startQuiz(p,uid,items){
  var i=0,score=0,wrongNow=[];
  function show(){
    var it=items[i],q=it.q;
    var opts=q.fixed?[q.a].concat(q.w):shuffle([q.a].concat(q.w));
    if(q.fixed)opts=['صح','خطأ'];
    var h='<div class="note">السؤال '+(i+1)+' من '+items.length+'</div><div class="bar"><i style="width:'+(i/items.length*100)+'%"></i></div><div class="q">'+esc(q.q)+'</div><div id="opts"></div><div id="fb"></div>';
    page(uid==='wrong'?'أسئلتي الخاطئة':'اختبار سريع',h,true);
    var box=document.getElementById('opts'),done=false;
    opts.forEach(function(o){
      var b=document.createElement('button');b.className='opt';b.textContent=o;
      b.onclick=function(){
        if(done)return;done=true;var ok=o===q.a;
        [].forEach.call(box.children,function(x){if(x.textContent===q.a)x.classList.add('right')});
        if(!ok){b.classList.add('wrong');wrongNow.push(it.k)}else score++;
        var fb=document.getElementById('fb');
        fb.innerHTML='<div class="fb">'+(ok?'إجابة صحيحة':'الإجابة الصحيحة: '+esc(q.a))+(q.e?'<br>'+esc(q.e):'')+'</div><button class="btn" id="nx">'+(i+1<items.length?'التالي':'عرض النتيجة')+'</button>';
        document.getElementById('nx').onclick=function(){i++;if(i<items.length)show();else finish()};
      };box.appendChild(b)});
  }
  function finish(){
    var pct=Math.round(score/items.length*100);
    store.best=store.best||{};
    if(uid!=='wrong'&&(store.best[p.id+':'+uid]==null||pct>store.best[p.id+':'+uid]))store.best[p.id+':'+uid]=pct;
    store.wrong=store.wrong||{};var w=store.wrong[p.id]||[];
    items.forEach(function(it){var ix=w.indexOf(it.k);if(wrongNow.indexOf(it.k)>-1){if(ix<0)w.push(it.k)}else if(ix>-1)w.splice(ix,1)});
    store.wrong[p.id]=w;save();
    var stars=pct>=90?3:pct>=70?2:pct>=40?1:0;
    var msg=pct>=90?'ممتاز':pct>=70?'جيد جدا':pct>=40?'جيد، كرر المحاولة':'راجع الدرس ثم أعد المحاولة';
    var h='<div class="big">'+(pct>=70?'🎉':'📘')+'</div><div class="score">'+score+' / '+items.length+' ('+pct+'%)</div><div class="stars">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</div><p class="note" style="text-align:center">'+msg+'</p>'+
    '<button class="btn" id="again">اختبار جديد</button><button class="btn sec" id="home">رجوع للوحدات</button>';
    page('النتيجة',h,false);
    document.getElementById('again').onclick=function(){stack.pop();var pool=[];p.units.forEach(function(u){if(uid==='all'||String(u.id)===uid||uid==='wrong')u.questions.forEach(function(q,i){pool.push({q:q,k:u.id+'-'+i,u:u.id})})});
      if(uid==='wrong'){var ww=store.wrong[p.id]||[];pool=pool.filter(function(x){return ww.indexOf(x.k)>-1})}
      if(!pool.length){back();return}go(function(){startQuiz(p,uid,shuffle(pool).slice(0,10))})};
    document.getElementById('home').onclick=function(){stack.pop();back()};
  }
  show();
}
function cardsView(p){
  var cards=[];p.units.forEach(function(u){u.cards.forEach(function(c){cards.push({u:u.id,c:c})})});cards=shuffle(cards);
  var i=0,shown=false;
  function show(){
    var c=cards[i];
    page('بطاقات المراجعة','<div class="note">بطاقة '+(i+1)+' من '+cards.length+' | الوحدة '+c.u+'</div><div class="card flip" id="f">'+esc(shown?c.c.a:c.c.q)+'</div><p class="note" style="text-align:center">'+(shown?'هذه إجابة مقترحة، قارنها بإجابتك وبكتابك.':'فكر في إجابتك ثم اضغط على البطاقة')+'</p><div class="row"><button class="btn sec" id="pv">السابقة</button><button class="btn" id="nx">التالية</button></div>',true);
    document.getElementById('f').onclick=function(){shown=!shown;show()};
    document.getElementById('nx').onclick=function(){i=(i+1)%cards.length;shown=false;show()};
    document.getElementById('pv').onclick=function(){i=(i-1+cards.length)%cards.length;shown=false;show()};
  }
  show();
}
go(function(){gradeList(STRUCTURE[0],true)});
history.pushState({},'');
})();
