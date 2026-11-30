(function(){
'use strict';
var cv=document.getElementById('c'),ctx=cv.getContext('2d');
var W=800,H=400,GY=330; // logical size, ground line
var dpr=1,scale=1,offX=0,offY=0;
function resize(){
  var w=window.innerWidth,h=window.innerHeight;dpr=window.devicePixelRatio||1;
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  scale=Math.min(cv.width/W,cv.height/H);
  offX=(cv.width-W*scale)/2;offY=(cv.height-H*scale)/2;
}
window.addEventListener('resize',resize);resize();

// ---------- save ----------
var S={hi:0,coins:0,own:[1,0,0,0,0,0],sel:0,runs:0};
try{var t=JSON.parse(localStorage.getItem('jari_save')||'null');if(t){for(var k in t)S[k]=t[k];}}catch(e){}
function save(){try{localStorage.setItem('jari_save',JSON.stringify(S));}catch(e){}}

// ---------- skins ----------
var SKINS=[
 {n:'برتقالي',c:'#ff8a3d',d:'#d9601a',p:0},
 {n:'أزرق',c:'#3da5ff',d:'#1b72c9',p:30},
 {n:'أخضر',c:'#4ddc7a',d:'#23a24d',p:60},
 {n:'بنفسجي',c:'#a46bff',d:'#6f35cf',p:100},
 {n:'وردي',c:'#ff6bb5',d:'#cc3a85',p:150},
 {n:'ذهبي',c:'#ffd23d',d:'#d9a300',p:250}
];

// ---------- themes ----------
var THEMES=[
 {n:'نهار',top:'#5cc8ff',bot:'#c8f0ff',hill:'#7ddc8a',hill2:'#4cbf6d',ground:'#e9c87a',gdark:'#c9a456',cloud:'#ffffff',sun:1},
 {n:'غروب',top:'#ff7a59',bot:'#ffd27a',hill:'#c86bb0',hill2:'#8f4a9c',ground:'#e0a15a',gdark:'#b9783a',cloud:'#ffe3c8',sun:2},
 {n:'ليل',top:'#0b1030',bot:'#2b2f7a',hill:'#2d3a8c',hill2:'#1d2766',ground:'#4a4f9c',gdark:'#2f3370',cloud:'#5560b0',sun:3},
 {n:'حلوى',top:'#ffa6e0',bot:'#fff0a8',hill:'#8be8d0',hill2:'#58c9b0',ground:'#ffc2e8',gdark:'#e58fc9',cloud:'#ffffff',sun:1}
];
function mix(a,b,t){var pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16);
 var r=Math.round(((pa>>16)&255)*(1-t)+((pb>>16)&255)*t),g=Math.round(((pa>>8)&255)*(1-t)+((pb>>8)&255)*t),bl=Math.round((pa&255)*(1-t)+(pb&255)*t);
 return 'rgb('+r+','+g+','+bl+')';}
function rgb2hex(s){var m=s.match(/\d+/g);return '#'+((1<<24)+(+m[0]<<16)+(+m[1]<<8)+(+m[2])).toString(16).slice(1);}
function themeMix(key,ta,tb,t){return rgb2hex(mix(ta[key],tb[key],t));}

// ---------- audio ----------
var AC=null;
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();}
function beep(f,d,type,vol,slide){if(!AC)return;try{var o=AC.createOscillator(),g=AC.createGain();o.type=type||'square';o.frequency.value=f;
 if(slide)o.frequency.linearRampToValueAtTime(slide,AC.currentTime+d);
 g.gain.value=vol||0.06;g.gain.exponentialRampToValueAtTime(0.0001,AC.currentTime+d);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}
var sJump=function(){beep(380,0.14,'square',0.05,700);},sCoin=function(){beep(880,0.08,'triangle',0.06,1300);},
 sHit=function(){beep(200,0.35,'sawtooth',0.07,60);},sPow=function(){beep(520,0.25,'triangle',0.07,1200);},
 sMile=function(){beep(660,0.1,'square',0.05);setTimeout(function(){beep(990,0.15,'square',0.05);},110);};

// ---------- state ----------
var state='menu'; // menu, play, over, pause
var P,obs,coins,pows,parts,clouds,stars,speed,dist,score,tStart,themeIdx,themeT,themeFrom,spawnIn,coinGet,flash,shake,best,newBest,time,fx;
var keys={},duckHeld=false,jumpHeld=false;
function init(){
 P={x:110,y:GY,vy:0,w:44,h:48,ground:true,duck:false,shield:false,jumps:0,anim:0,dead:false};
 obs=[];coins=[];pows=[];parts=[];
 speed=330;dist=0;score=0;themeIdx=0;themeFrom=0;themeT=1;spawnIn=600;coinGet=0;flash=0;shake=0;newBest=false;
 fx={magnet:0,slow:0,dbl:0};
 stars=[];for(var i=0;i<60;i++)stars.push({x:Math.random()*W,y:Math.random()*200,r:Math.random()*1.6+0.4,t:Math.random()*6});
 if(!clouds){clouds=[];for(var j=0;j<6;j++)clouds.push({x:Math.random()*W,y:30+Math.random()*120,s:0.6+Math.random()*0.8});}
}
init();time=0;

// ---------- input ----------
function jump(){
 audio();
 if(state==='menu'){return;}
 if(state==='over'){return;}
 if(state!=='play')return;
 if(P.ground){P.vy=-780;P.ground=false;P.jumps=1;sJump();puff(P.x+10,GY,6,'#ffffff');}
 else if(P.jumps<2){P.vy=-700;P.jumps=2;sJump();puff(P.x+20,P.y,8,SKINS[S.sel].c);}
}
function startGame(){audio();init();state='play';S.runs++;}
var menuBtns=[]; // set on draw
function tapAt(x,y){
 audio();
 if(state==='menu'){
  for(var i=0;i<menuBtns.length;i++){var b=menuBtns[i];if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){b.f();return;}}
  startGame();return;
 }
 if(state==='over'){if(time-tOver>0.5){state='menu';init();}return;}
 if(state==='pause'){state='play';return;}
 if(x>W*0.78&&y>H*0.45){return;}
 if(x>W-70&&y<60){state='pause';return;}
 jump();
}
function toLogical(e){var r=cv.getBoundingClientRect();var px=(e.clientX-r.left)*dpr,py=(e.clientY-r.top)*dpr;return {x:(px-offX)/scale,y:(py-offY)/scale};}
var ptrs={};
cv.addEventListener('pointerdown',function(e){e.preventDefault();var p=toLogical(e);ptrs[e.pointerId]=p;
 if(state==='play'&&p.x>W*0.78&&p.y>H*0.45){duckHeld=true;audio();return;}
 tapAt(p.x,p.y);},{passive:false});
function pend(e){var p=ptrs[e.pointerId];delete ptrs[e.pointerId];if(p&&p.x>W*0.78&&p.y>H*0.45)duckHeld=false;}
cv.addEventListener('pointerup',pend);cv.addEventListener('pointercancel',pend);
window.addEventListener('keydown',function(e){
 var k=e.code;
 if(k==='Space'||k==='ArrowUp'||k==='KeyW'){e.preventDefault();if(state==='menu')startGame();else if(state==='over'){if(time-tOver>0.5){state='menu';init();}}else if(state==='pause')state='play';else jump();}
 if(k==='ArrowDown'||k==='KeyS'){keys.down=true;}
 if(k==='KeyP'||k==='Escape'){if(state==='play')state='pause';else if(state==='pause')state='play';}
});
window.addEventListener('keyup',function(e){if(e.code==='ArrowDown'||e.code==='KeyS')keys.down=false;});
document.addEventListener('visibilitychange',function(){if(document.hidden&&state==='play')state='pause';});

// ---------- helpers ----------
var tOver=0;
function puff(x,y,n,c){for(var i=0;i<n;i++)parts.push({x:x,y:y,vx:(Math.random()-0.5)*160,vy:-Math.random()*140,l:0.5+Math.random()*0.3,m:0.8,c:c,r:2+Math.random()*3});}
function rnd(a,b){return a+Math.random()*(b-a);}
function pick(a){return a[Math.floor(Math.random()*a.length)];}

// ---------- spawning ----------
var CACT=['#2fbf5a','#ff5fa2','#a46bff','#ff9a3d','#3da5ff'];
function spawn(){
 var x=W+60,r=Math.random(),difficulty=Math.min(1,dist/9000);
 if(r<0.28+0.2*difficulty&&dist>1500){ // bird
  var lv=pick([GY-30,GY-30,GY-70]);
  obs.push({t:'bird',x:x,y:lv,w:46,h:28,c:pick(['#ff5757','#ffb02e','#37d6c9']),f:0});
  if(Math.random()<0.5)for(var i=0;i<3;i++)coins.push({x:x+90+i*36,y:lv-40-Math.abs(i-1)*(-14),r:9,a:0});
 }else{
  var kind=pick(['s','m','l','g']),c=pick(CACT);
  var w=kind==='s'?26:kind==='m'?34:kind==='l'?40:80,h=kind==='s'?40:kind==='m'?58:kind==='l'?76:52;
  obs.push({t:'cactus',k:kind,x:x,y:GY,w:w,h:h,c:c});
  if(Math.random()<0.7){var n=4+Math.floor(Math.random()*3);for(var j=0;j<n;j++){var a=j/(n-1);coins.push({x:x-30+a*(w+100),y:GY-h-30-Math.sin(a*Math.PI)*60,r:9,a:j});}}
 }
 if(Math.random()<0.12&&dist>800){var kinds=['shield','magnet','slow','dbl'];pows.push({t:pick(kinds),x:x+260,y:GY-rnd(60,140),r:15,a:0});}
 spawnIn=rnd(380,640)*(0.75+speed/1100)+(speed*0.28);
}

// ---------- update ----------
function update(dt){
 time+=dt;
 var slow=fx.slow>0?0.6:1;
 var ds=dt*slow;
 speed=Math.min(820,330+dist*0.045);
 dist+=speed*ds;
 score=Math.floor(dist/10)*(fx.dbl>0?1:1)+bonus;
 // theme
 var ti=Math.floor(dist/10/600)%THEMES.length;
 if(ti!==themeIdx){themeFrom=themeIdx;themeIdx=ti;themeT=0;sMile();flash=0.4;}
 if(themeT<1)themeT=Math.min(1,themeT+dt/3);
 // timers
 for(var k in fx)if(fx[k]>0)fx[k]=Math.max(0,fx[k]-dt);
 // player
 P.duck=(duckHeld||keys.down)&&P.ground;
 if(!P.ground&&(duckHeld||keys.down))P.vy+=2600*dt;
 P.vy+=2300*ds*(slow<1?1:1)*1.0;
 P.y+=P.vy*ds;
 if(P.y>=GY){if(!P.ground)puff(P.x+20,GY,5,'#ffffff');P.y=GY;P.vy=0;P.ground=true;P.jumps=0;}
 P.anim+=dt*speed/38;
 // spawn
 spawnIn-=speed*ds;if(spawnIn<=0)spawn();
 // move obstacles
 var hbx=P.x+6,hbw=P.w-12,hbh=P.duck?26:P.h-6,hby=P.y-hbh;
 for(var i=obs.length-1;i>=0;i--){var o=obs[i];o.x-=speed*ds;if(o.t==='bird')o.f+=dt*10;
  if(o.x<-120){obs.splice(i,1);continue;}
  var ox=o.x+3,ow=o.w-6,oy=o.y-o.h+4,oh=o.h-8;
  if(o.t==='bird'){oy=o.y-o.h/2-8;oh=o.h-10;}
  if(!P.dead&&hbx<ox+ow&&hbx+hbw>ox&&hby<oy+oh&&hby+hbh>oy){
   if(P.shield){P.shield=false;obs.splice(i,1);sHit();shake=0.3;puff(o.x+o.w/2,o.y-20,14,'#7fe0ff');flash=0.25;}
   else{die();}
  }
 }
 // coins
 var mag=fx.magnet>0;
 for(var j=coins.length-1;j>=0;j--){var c=coins[j];c.x-=speed*ds;c.a+=dt*8;
  if(mag){var dx=P.x+22-c.x,dy=P.y-24-c.y,dd=Math.sqrt(dx*dx+dy*dy);if(dd<220){c.x+=dx/dd*520*dt;c.y+=dy/dd*520*dt;}}
  if(Math.abs(c.x-(P.x+22))<c.r+20&&Math.abs(c.y-(P.y-24))<c.r+26){coins.splice(j,1);S.coins++;coinGet++;bonus+=fx.dbl>0?2:1;sCoin();puff(c.x,c.y,4,'#ffd23d');continue;}
  if(c.x<-30)coins.splice(j,1);}
 // powerups
 for(var q=pows.length-1;q>=0;q--){var p=pows[q];p.x-=speed*ds;p.a+=dt*4;
  if(Math.abs(p.x-(P.x+22))<p.r+20&&Math.abs(p.y-(P.y-24))<p.r+26){pows.splice(q,1);sPow();puff(p.x,p.y,12,'#ffffff');
   if(p.t==='shield')P.shield=true;else if(p.t==='magnet')fx.magnet=9;else if(p.t==='slow')fx.slow=6;else if(p.t==='dbl')fx.dbl=10;continue;}
  if(p.x<-30)pows.splice(q,1);}
 // particles
 for(var z=parts.length-1;z>=0;z--){var a=parts[z];a.l-=dt;if(a.l<=0){parts.splice(z,1);continue;}a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=300*dt;}
 // clouds
 for(var cc=0;cc<clouds.length;cc++){clouds[cc].x-=speed*ds*0.1*clouds[cc].s;if(clouds[cc].x<-100){clouds[cc].x=W+60;clouds[cc].y=30+Math.random()*120;}}
 if(flash>0)flash-=dt;if(shake>0)shake-=dt;
}
var bonus=0;
function die(){
 P.dead=true;sHit();shake=0.45;puff(P.x+22,P.y-20,22,SKINS[S.sel].c);
 state='over';tOver=time;
 if(score>S.hi){S.hi=score;newBest=true;}
 save();
}

// ---------- drawing ----------
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function drawBG(){
 var a=THEMES[themeFrom],b=THEMES[themeIdx],t=themeT;
 var g=ctx.createLinearGradient(0,0,0,GY);g.addColorStop(0,themeMix('top',a,b,t));g.addColorStop(1,themeMix('bot',a,b,t));
 ctx.fillStyle=g;ctx.fillRect(0,-200,W,GY+200);
 var night=(themeIdx===2?t:(themeFrom===2?1-t:0));
 if(night>0){ctx.globalAlpha=night;for(var i=0;i<stars.length;i++){var s=stars[i];ctx.fillStyle='#fff';var tw=0.6+0.4*Math.sin(time*2+s.t);ctx.globalAlpha=night*tw;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.3);ctx.fill();}ctx.globalAlpha=1;}
 // sun / moon
 var sunType=THEMES[themeIdx].sun;
 var sx=620,sy=70;
 if(sunType===3){ctx.fillStyle='#fffbe0';ctx.beginPath();ctx.arc(sx,sy,28,0,6.3);ctx.fill();ctx.fillStyle=themeMix('top',a,b,t);ctx.beginPath();ctx.arc(sx+12,sy-6,24,0,6.3);ctx.fill();}
 else{ctx.fillStyle=sunType===2?'#ff5a3d':'#ffe14d';ctx.beginPath();ctx.arc(sx,sy+(sunType===2?60:0),sunType===2?40:30,0,6.3);ctx.fill();}
 // clouds
 ctx.fillStyle=themeMix('cloud',a,b,t);ctx.globalAlpha=0.85;
 for(var c=0;c<clouds.length;c++){var cl=clouds[c];ctx.beginPath();ctx.arc(cl.x,cl.y,16*cl.s,0,6.3);ctx.arc(cl.x+16*cl.s,cl.y-6*cl.s,20*cl.s,0,6.3);ctx.arc(cl.x+38*cl.s,cl.y,15*cl.s,0,6.3);ctx.fill();}
 ctx.globalAlpha=1;
 // hills parallax
 function hills(col,off,amp,par,base){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(0,GY);for(var x=0;x<=W;x+=10){var xx=x+dist*par;ctx.lineTo(x,base-amp*(0.5+0.5*Math.sin(xx*0.012+off))-amp*0.4*Math.sin(xx*0.031+off*2));}ctx.lineTo(W,GY);ctx.closePath();ctx.fill();}
 hills(themeMix('hill2',a,b,t),1,50,0.12,GY-30);
 hills(themeMix('hill',a,b,t),3,36,0.25,GY-8);
 // ground
 ctx.fillStyle=themeMix('ground',a,b,t);ctx.fillRect(0,GY,W,H-GY);
 ctx.fillStyle=themeMix('gdark',a,b,t);ctx.fillRect(0,GY,W,5);
 var off=(dist*1)%60;
 for(var x=-off;x<W;x+=60){ctx.fillRect(x+10,GY+18,18,4);ctx.fillRect(x+36,GY+34,26,4);}
}
function drawCactus(o){
 var x=o.x,y=o.y,c=o.c;ctx.fillStyle=c;
 function one(cx,w,h){rr(cx-w/2,y-h,w,h,w/2);ctx.fill();
  if(h>46){rr(cx-w/2-12,y-h*0.62,12,8,4);ctx.fill();rr(cx-w/2-12,y-h*0.62-16,8,24,4);ctx.fill();
   rr(cx+w/2,y-h*0.5,12,8,4);ctx.fill();rr(cx+w/2+4,y-h*0.5-18,8,26,4);ctx.fill();}
  ctx.fillStyle='rgba(255,255,255,0.35)';ctx.fillRect(cx-w/4,y-h+6,3,h*0.6);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx,y-h+4,4,0,6.3);ctx.fill();ctx.fillStyle=c;}
 if(o.k==='g'){one(x+14,24,o.h);one(x+40,28,o.h*0.8);one(x+66,22,o.h*0.9);}
 else one(x+o.w/2,o.w*0.7,o.h);
}
function drawBird(o){
 var x=o.x,y=o.y-o.h/2-8,fl=Math.sin(o.f)*14;
 ctx.fillStyle=o.c;ctx.beginPath();ctx.ellipse(x+23,y+14,18,11,0,0,6.3);ctx.fill();
 ctx.beginPath();ctx.arc(x+8,y+9,9,0,6.3);ctx.fill();
 ctx.fillStyle='#ffc23d';ctx.beginPath();ctx.moveTo(x-1,y+9);ctx.lineTo(x-12,y+12);ctx.lineTo(x-1,y+15);ctx.fill();
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+7,y+7,3.2,0,6.3);ctx.fill();ctx.fillStyle='#222';ctx.beginPath();ctx.arc(x+6,y+7,1.6,0,6.3);ctx.fill();
 ctx.fillStyle=o.c;ctx.beginPath();ctx.moveTo(x+18,y+10);ctx.lineTo(x+34,y+10);ctx.lineTo(x+26,y+10-fl-6);ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(255,255,255,0.4)';ctx.beginPath();ctx.moveTo(x+22,y+10);ctx.lineTo(x+30,y+10);ctx.lineTo(x+26,y+10-fl-3);ctx.closePath();ctx.fill();
}
function drawPlayer(x,y,sk,duck,anim,dead,air){
 var c=sk.c,d=sk.d;
 ctx.save();ctx.translate(x,y);
 if(duck)ctx.scale(1.15,0.62);
 var bob=air?0:Math.abs(Math.sin(anim))*3;
 // tail
 ctx.strokeStyle=d;ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(4,-24);ctx.quadraticCurveTo(-14,-30-Math.sin(anim)*5,-8,-46);ctx.stroke();
 // legs
 var l1=air?4:Math.sin(anim)*7,l2=air?-4:-Math.sin(anim)*7;
 ctx.fillStyle=d;rr(10+l1,-12,9,12,4);ctx.fill();rr(26+l2,-12,9,12,4);ctx.fill();
 // body
 ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(23,-28-bob,22,21,0,0,6.3);ctx.fill();
 // belly
 ctx.fillStyle='rgba(255,255,255,0.35)';ctx.beginPath();ctx.ellipse(27,-22-bob,12,11,0,0,6.3);ctx.fill();
 // ears
 ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(10,-44-bob);ctx.lineTo(14,-60-bob);ctx.lineTo(24,-47-bob);ctx.fill();
 ctx.beginPath();ctx.moveTo(26,-47-bob);ctx.lineTo(36,-60-bob);ctx.lineTo(38,-42-bob);ctx.fill();
 ctx.fillStyle='#ffb3c8';ctx.beginPath();ctx.moveTo(15,-47-bob);ctx.lineTo(16,-56-bob);ctx.lineTo(21,-48-bob);ctx.fill();
 // eyes
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(30,-33-bob,6.5,0,6.3);ctx.fill();ctx.beginPath();ctx.arc(17,-33-bob,5.5,0,6.3);ctx.fill();
 ctx.fillStyle='#1b1340';
 if(dead){ctx.font='bold 11px sans-serif';ctx.fillText('x',27,-29-bob);ctx.fillText('x',14,-29-bob);}
 else{ctx.beginPath();ctx.arc(32,-33-bob,3,0,6.3);ctx.fill();ctx.beginPath();ctx.arc(19,-33-bob,2.6,0,6.3);ctx.fill();}
 // mouth
 ctx.strokeStyle='#1b1340';ctx.lineWidth=2;ctx.beginPath();ctx.arc(26,-24-bob,5,0.1,Math.PI-0.1);ctx.stroke();
 // cheek
 ctx.fillStyle='rgba(255,90,140,0.45)';ctx.beginPath();ctx.arc(37,-25-bob,3.5,0,6.3);ctx.fill();
 ctx.restore();
}
function drawCoin(c){var w=Math.abs(Math.cos(c.a));ctx.fillStyle='#ffd23d';ctx.beginPath();ctx.ellipse(c.x,c.y,c.r*(0.25+0.75*w),c.r,0,0,6.3);ctx.fill();ctx.strokeStyle='#d9a300';ctx.lineWidth=2;ctx.stroke();
 if(w>0.5){ctx.fillStyle='#fff3a0';ctx.fillRect(c.x-1.5,c.y-c.r*0.5,3,c.r);}}
function drawPow(p){
 var y=p.y+Math.sin(p.a)*5,col={shield:'#4dc8ff',magnet:'#ff4d6d',slow:'#9b6bff',dbl:'#ffb02e'}[p.t];
 ctx.fillStyle='rgba(255,255,255,0.35)';ctx.beginPath();ctx.arc(p.x,y,p.r+7+Math.sin(p.a*2)*2,0,6.3);ctx.fill();
 ctx.fillStyle=col;ctx.beginPath();ctx.arc(p.x,y,p.r,0,6.3);ctx.fill();
 icon(p.t,p.x,y,1);
}
function icon(t,x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.strokeStyle='#fff';ctx.fillStyle='#fff';ctx.lineWidth=3;ctx.lineCap='round';
 if(t==='shield'){ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(8,-5);ctx.lineTo(6,4);ctx.lineTo(0,10);ctx.lineTo(-6,4);ctx.lineTo(-8,-5);ctx.closePath();ctx.fill();}
 else if(t==='magnet'){ctx.beginPath();ctx.arc(0,0,7,Math.PI,0,false);ctx.stroke();ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(-7,8);ctx.moveTo(7,0);ctx.lineTo(7,8);ctx.stroke();}
 else if(t==='slow'){ctx.beginPath();ctx.arc(0,0,8,0,6.3);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(0,0);ctx.lineTo(5,3);ctx.stroke();}
 else{ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('x2',0,1);}
 ctx.restore();}
function text(s,x,y,size,col,align,stroke){ctx.font='bold '+size+'px sans-serif';ctx.textAlign=align||'center';ctx.textBaseline='middle';ctx.direction='rtl';
 if(stroke){ctx.lineWidth=4;ctx.strokeStyle=stroke;ctx.strokeText(s,x,y);}ctx.fillStyle=col;ctx.fillText(s,x,y);}
function hud(){
 text('النقاط '+score,W-16,24,22,'#fff','right','rgba(0,0,0,0.35)');
 text('الأفضل '+S.hi,W-16,50,15,'#fff','right','rgba(0,0,0,0.3)');
 // coin count
 ctx.fillStyle='#ffd23d';ctx.beginPath();ctx.arc(24,24,10,0,6.3);ctx.fill();ctx.strokeStyle='#d9a300';ctx.lineWidth=2;ctx.stroke();
 text(String(S.coins),42,25,20,'#fff','left','rgba(0,0,0,0.35)');
 // active powerups
 var px=24,py=58;
 var cols={shield:'#4dc8ff',magnet:'#ff4d6d',slow:'#9b6bff',dbl:'#ffb02e'};
 function badge(t,frac){ctx.fillStyle=cols[t];ctx.beginPath();ctx.arc(px,py,13,0,6.3);ctx.fill();icon(t,px,py,0.85);
  if(frac<1){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(px,py,17,-Math.PI/2,-Math.PI/2+6.28*frac);ctx.stroke();}px+=40;}
 if(P.shield)badge('shield',1);
 if(fx.magnet>0)badge('magnet',fx.magnet/9);if(fx.slow>0)badge('slow',fx.slow/6);if(fx.dbl>0)badge('dbl',fx.dbl/10);
 // pause btn
 ctx.fillStyle='rgba(0,0,0,0.3)';rr(W-52,62,36,30,8);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(W-42,69,6,16);ctx.fillRect(W-30,69,6,16);
 // duck button
 if(state==='play'){var dk=duckHeld||keys.down;ctx.globalAlpha=dk?0.55:0.28;ctx.fillStyle='#000';ctx.beginPath();ctx.arc(W-56,H-70,32,0,6.3);ctx.fill();ctx.globalAlpha=0.95;ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(W-70,H-80);ctx.lineTo(W-42,H-80);ctx.lineTo(W-56,H-58);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
  if(time<7){text('اضغط لتقفز (مرتين = قفزة مزدوجة)',W/2,H-18,15,'#fff','center','rgba(0,0,0,0.45)');text('انحنِ',W-56,H-112,14,'#fff','center','rgba(0,0,0,0.45)');}}
}
function drawMenu(){
 drawBG();
 // title
 text('جري ملوّن',W/2,70,54,'#fff','center','rgba(60,20,120,0.55)');
 text('اركض، اقفز، اجمع العملات!',W/2,112,19,'#fff','center','rgba(0,0,0,0.35)');
 drawPlayer(W/2-22,GY,SKINS[S.sel],false,time*8,false,false);
 // skin chooser
 menuBtns=[];
 var n=SKINS.length,gap=60,x0=W/2-(n-1)*gap/2,y=GY+38;
 for(var i=0;i<n;i++){(function(i){var cx=x0+i*gap;
  ctx.fillStyle=SKINS[i].c;ctx.beginPath();ctx.arc(cx,y,16,0,6.3);ctx.fill();
  ctx.lineWidth=i===S.sel?5:2;ctx.strokeStyle=i===S.sel?'#fff':'rgba(0,0,0,0.3)';ctx.stroke();
  if(!S.own[i]){ctx.fillStyle='rgba(0,0,0,0.55)';ctx.beginPath();ctx.arc(cx,y,16,0,6.3);ctx.fill();text(String(SKINS[i].p),cx,y,13,'#ffd23d');}
  menuBtns.push({x:cx-24,y:y-24,w:48,h:48,f:function(){
   if(S.own[i]){S.sel=i;save();}else if(S.coins>=SKINS[i].p){S.coins-=SKINS[i].p;S.own[i]=1;S.sel=i;save();sPow();}else{beep(150,0.2,'square',0.05);} }});
 })(i);}
 text('اضغط في أي مكان لتبدأ',W/2,160,24,'#fff','center','rgba(0,0,0,0.45)');
 ctx.fillStyle='#ffd23d';ctx.beginPath();ctx.arc(W/2-34,20,10,0,6.3);ctx.fill();text(String(S.coins),W/2-14,21,20,'#fff','left','rgba(0,0,0,0.4)');
 text('الأفضل '+S.hi,W/2+60,21,18,'#fff','center','rgba(0,0,0,0.4)');
 text('العملات تفتح ألوانًا جديدة (اضغط اللون لاختياره)',W/2,190,14,'#fff','center','rgba(0,0,0,0.4)');
}
function drawWorld(){
 drawBG();
 for(var i=0;i<coins.length;i++)drawCoin(coins[i]);
 for(var j=0;j<pows.length;j++)drawPow(pows[j]);
 for(var k=0;k<obs.length;k++){if(obs[k].t==='bird')drawBird(obs[k]);else drawCactus(obs[k]);}
 // shadow
 ctx.fillStyle='rgba(0,0,0,0.18)';var sh=Math.max(0.3,1-(GY-P.y)/200);ctx.beginPath();ctx.ellipse(P.x+22,GY+6,22*sh,5*sh,0,0,6.3);ctx.fill();
 drawPlayer(P.x,P.y,SKINS[S.sel],P.duck,P.anim,P.dead,!P.ground);
 if(P.shield){ctx.strokeStyle='rgba(120,220,255,0.9)';ctx.fillStyle='rgba(120,220,255,0.2)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(P.x+22,P.y-26,40+Math.sin(time*6)*2,0,6.3);ctx.fill();ctx.stroke();}
 for(var z=0;z<parts.length;z++){var a=parts[z];ctx.globalAlpha=Math.max(0,a.l/a.m);ctx.fillStyle=a.c;ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,6.3);ctx.fill();}
 ctx.globalAlpha=1;
 if(fx.slow>0){ctx.fillStyle='rgba(155,107,255,0.12)';ctx.fillRect(0,0,W,H);}
 if(flash>0){ctx.fillStyle='rgba(255,255,255,'+Math.min(0.5,flash)+')';ctx.fillRect(0,0,W,H);}
 // theme name
 if(themeT<1&&state==='play'){ctx.globalAlpha=1-themeT;text('مرحلة: '+THEMES[themeIdx].n,W/2,70,30,'#fff','center','rgba(0,0,0,0.4)');ctx.globalAlpha=1;}
}
function drawOver(){
 ctx.fillStyle='rgba(20,10,60,0.55)';ctx.fillRect(0,0,W,H);
 text('انتهت الجولة',W/2,100,44,'#fff','center','rgba(0,0,0,0.5)');
 text('النقاط: '+score,W/2,160,30,'#ffd23d','center','rgba(0,0,0,0.5)');
 text(newBest?'رقم قياسي جديد!':'الأفضل: '+S.hi,W/2,200,22,newBest?'#7dffb0':'#fff','center','rgba(0,0,0,0.5)');
 text('عملات هذه الجولة: '+coinGet,W/2,235,19,'#fff','center','rgba(0,0,0,0.5)');
 if(time-tOver>0.5)text('اضغط للعودة',W/2,300,24,'#fff','center','rgba(0,0,0,0.5)');
}
function drawPause(){ctx.fillStyle='rgba(20,10,60,0.55)';ctx.fillRect(0,0,W,H);text('متوقف مؤقتًا',W/2,170,42,'#fff','center','rgba(0,0,0,0.5)');text('اضغط للمتابعة',W/2,230,22,'#fff','center','rgba(0,0,0,0.5)');}

// ---------- loop ----------
var last=0;
function frame(ts){
 var dt=Math.min(0.033,(ts-last)/1000||0.016);last=ts;
 if(state==='play'){update(dt);}
 else{time+=dt;if(state==='over'){for(var z=parts.length-1;z>=0;z--){var a=parts[z];a.l-=dt;if(a.l<=0){parts.splice(z,1);continue;}a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=300*dt;}}}
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1b1340';ctx.fillRect(0,0,cv.width,cv.height);
 ctx.setTransform(scale,0,0,scale,offX,offY);
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
 if(shake>0)ctx.translate((Math.random()-0.5)*8*shake*2,(Math.random()-0.5)*8*shake*2);
 if(state==='menu')drawMenu();
 else{drawWorld();hud();if(state==='over')drawOver();if(state==='pause')drawPause();}
 ctx.restore();
 requestAnimationFrame(frame);
}
// reset bonus on start
var _init=init;init=function(){_init();bonus=0;};
requestAnimationFrame(frame);
})();
