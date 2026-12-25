/* Train Fever — Wisely Arcade. Original 3D railway tycoon.
   Lesson: A network grows value — every new connection makes all routes stronger.
   Save: wa_train_save (device only). Quality: wa_train_quality. */
(function(){
'use strict';
/* ---------- pure economy (also exported for node sim) ---------- */
var TOWNS=[
 {n:'Meadow Village',x:-78,z:34,k:'village',pop:1},
 {n:'Farm Town',x:-48,z:6,k:'farm',pop:1.4},
 {n:'River Port',x:-18,z:-16,k:'port',pop:2},
 {n:'Hill Town',x:10,z:12,k:'hill',pop:2.6},
 {n:'Factory City',x:36,z:-10,k:'factory',pop:4},
 {n:'Lake Resort',x:58,z:18,k:'resort',pop:5},
 {n:'Mountain Pass',x:80,z:-16,k:'mountain',pop:6},
 {n:'Capital City',x:108,z:10,k:'capital',pop:9}];
var ROUTE_BASE=[5,12,28,60,130,280,600];
var UNLOCK=[0,2200,14000,75000,380000,1900000,9500000];
var TRAINS=[
 {n:'Steam',icon:'🚂',cost:450,power:1,speed:1,color:0x2e7d46},
 {n:'Diesel',icon:'🛤️',cost:6500,power:3,speed:1.35,color:0xc94f36},
 {n:'Electric',icon:'⚡',cost:52000,power:9,speed:1.8,color:0x2f6fb2},
 {n:'Bullet',icon:'🚄',cost:420000,power:27,speed:2.6,color:0xe8edf2},
 {n:'Maglev',icon:'🧲',cost:3200000,power:80,speed:3.6,color:0x7a4fb5}];
var CHAIN=[null,null,'Farm goods → Port ships +50%',null,'Factory goods → Port +50%','Resort guests from Capital +50%',null,'Capital hub: all routes +25%'];
function defaultState(){return{v:1,cash:180,day:1,t:0.3,rep:10,prestige:0,quest:0,sound:true,
 unlocked:[true,false,false,false,false,false,false],
 routes:ROUTE_BASE.map(function(_,i){return{trains:i===0?[0]:[],wagons:2,platform:0,workers:0,manager:false,price:1,express:false};}),
 stats:{earned:0,trainsBought:1,entered:0,prestiges:0},last:Date.now()};}
function networkBonus(s){var u=s.unlocked.filter(Boolean).length;return 1+0.15*Math.max(0,u-1);}
function chainBonus(s,i){
 if(i===2&&s.unlocked[1])return 1.5;
 if(i===4&&s.unlocked[2])return 1.5;
 if(i===5&&s.unlocked[6])return 1.5;
 return 1;}
function routeRate(s,i){
 if(!s.unlocked[i])return 0;var r=s.routes[i];if(!r.trains.length)return 0;
 var power=r.trains.reduce(function(a,t){return a+TRAINS[t].power;},0);
 var priceF=[0.8,1,1.35][r.price],repF=0.7+Math.min(60,s.rep)/100;
 var hub=s.unlocked[6]?1.25:1;
 return ROUTE_BASE[i]*power*(0.55+0.22*r.wagons)*Math.pow(2,r.platform)*
  (1+0.18*r.workers)*(r.manager?1.6:1)*priceF*(r.express?1.45:1)*
  networkBonus(s)*chainBonus(s,i)*hub*repF*(1+0.25*s.prestige);}
function totalRate(s){var a=0;for(var i=0;i<7;i++)a+=routeRate(s,i);return a;}
function costScale(s){return 1+0.35*s.prestige;}
function wagonCost(s,i){return Math.round(220*Math.pow(2.6,i)*Math.pow(2.3,s.routes[i].wagons-2)*costScale(s));}
function platformCost(s,i){return Math.round(2600*Math.pow(3.8,i)*Math.pow(3.2,s.routes[i].platform)*costScale(s));}
function workerCost(s,i){return Math.round(520*Math.pow(3.1,i)*Math.pow(2.5,s.routes[i].workers)*costScale(s));}
function managerCost(s,i){return Math.round(7500*Math.pow(4,i)*costScale(s));}
function trainCost(s,i,t){return Math.round(TRAINS[t].cost*Math.pow(2.7,s.routes[i].trains.length)*costScale(s));}
function unlockCost(s,i){return Math.round(UNLOCK[i]*costScale(s));}
function fmt(n){if(n<1000)return '$'+Math.floor(n);var u=['K','M','B','T','Q'];var v=n,i=-1;
 while(v>=1000&&i<u.length-1){v/=1000;i++;}return '$'+(v>=100?v.toFixed(0):v.toFixed(1))+u[i];}
/* greedy sim: seconds to unlock all + maglev on every route (cap 4h) */
function simulate(prestige){
 var s=defaultState();s.prestige=prestige||0;var t=0;
 function done(){return s.unlocked.every(Boolean)&&s.routes.every(function(r){return r.trains.indexOf(4)>=0;});}
 while(t<14400&&!done()){
  var rate=totalRate(s);if(rate<=0)rate=1;
  var opts=[];
  for(var i=0;i<7;i++){if(!s.unlocked[i]){if(i===0||s.unlocked[i-1])opts.push({c:unlockCost(s,i),f:(function(i){return function(){s.unlocked[i]=true;if(!s.routes[i].trains.length)s.routes[i].trains=[0];};})(i)});continue;}
   var r=s.routes[i],before=routeRate(s,i);
   (function(i,r,before){
    for(var tt=0;tt<5;tt++)(function(tt){var full=r.trains.length>=4;
     if(full&&tt<=Math.min.apply(null,r.trains))return;
     opts.push({c:trainCost(s,i,tt),d:0,
      f:function(){if(full)r.trains[r.trains.indexOf(Math.min.apply(null,r.trains))]=tt;else r.trains.push(tt);},
      probe:function(){var old=r.trains.slice();
       if(full)r.trains[r.trains.indexOf(Math.min.apply(null,r.trains))]=tt;else r.trains.push(tt);
       var d=routeRate(s,i)-before;r.trains=old;return d;}});})(tt);
    if(r.wagons<8)opts.push({c:wagonCost(s,i),f:function(){r.wagons++;},probe:function(){r.wagons++;var d=routeRate(s,i)-before;r.wagons--;return d;}});
    if(r.platform<3)opts.push({c:platformCost(s,i),f:function(){r.platform++;},probe:function(){r.platform++;var d=routeRate(s,i)-before;r.platform--;return d;}});
    if(r.workers<5)opts.push({c:workerCost(s,i),f:function(){r.workers++;},probe:function(){r.workers++;var d=routeRate(s,i)-before;r.workers--;return d;}});
    if(!r.manager)opts.push({c:managerCost(s,i),f:function(){r.manager=true;},probe:function(){r.manager=true;var d=routeRate(s,i)-before;r.manager=false;return d;}});
    if(!r.express)opts.push({c:Math.round(6000*Math.pow(3.6,i)),f:function(){r.express=true;},probe:function(){r.express=true;var d=routeRate(s,i)-before;r.express=false;return d;}});
   })(i,r,before);}
  opts.forEach(function(o){o.roi=o.probe?o.probe()/o.c:0.002;});
  opts.sort(function(a,b){return b.roi-a.roi;});
  var best=opts[0];if(!best)break;
  var wait=Math.max(0,(best.c-s.cash)/rate);t+=wait;s.cash+=rate*wait-best.c;best.f();
 }
 return{seconds:Math.round(t),minutes:+(t/60).toFixed(1),finalRate:Math.round(totalRate(s)),done:done()};}
if(typeof module!=='undefined'&&module.exports){module.exports={TOWNS:TOWNS,TRAINS:TRAINS,defaultState:defaultState,routeRate:routeRate,totalRate:totalRate,simulate:simulate,fmt:fmt};return;}
if(typeof THREE==='undefined')return;

/* ---------- DOM / HUD ---------- */
var root=document.getElementById('train-root')||document.getElementById('biz-root');
if(!root)return;
var css=''+
'.tf-wrap{position:relative;border-radius:22px;overflow:hidden;background:#9fd0f0;box-shadow:0 18px 44px rgba(20,40,60,.28);font-family:Nunito,system-ui,sans-serif}'+
'.tf-wrap canvas{display:block;width:100%;touch-action:none}'+
'.tf-top{position:absolute;top:10px;left:10px;right:10px;display:flex;gap:8px;flex-wrap:wrap;pointer-events:none;z-index:5}'+
'.tf-card{background:#fffdf6;border:1px solid #e8dcc0;border-radius:12px;box-shadow:0 4px 14px #0003;padding:6px 12px;font-weight:800;color:#2b2117;font-size:15px}'+
'.tf-card small{display:block;font-size:11px;color:#8a7a5f;font-weight:700}'+
'.tf-cash{color:#1d7a3a;font-size:20px}'+
'.tf-btns{position:absolute;top:64px;right:10px;display:flex;gap:6px;z-index:6;flex-wrap:wrap;justify-content:flex-end;max-width:54%}'+
'.tf-btn{font:800 14px Nunito,system-ui,sans-serif;background:#fff3d6;border:1px solid #e0c88f;border-bottom-width:3px;border-radius:10px;padding:9px 13px;min-height:44px;cursor:pointer;color:#4a3512}'+
'.tf-goal{position:absolute;top:64px;left:10px;max-width:min(340px,62vw);background:#fffdf6;border:1px solid #e8dcc0;border-radius:12px;padding:8px 12px;font-weight:800;color:#2b2117;z-index:5;box-shadow:0 4px 14px #0003;font-size:14px}'+
'.tf-goal small{display:block;color:#c2541e;font-weight:800}'+
'.tf-prompt{position:absolute;left:50%;bottom:96px;transform:translateX(-50%);z-index:7;background:#2f7d3a;color:#fff;border:0;border-bottom:4px solid #1d5526;border-radius:14px;padding:13px 22px;font:900 16px Nunito,system-ui,sans-serif;min-height:48px;cursor:pointer;box-shadow:0 8px 22px #0005;display:none}'+
'.tf-panel{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);width:min(560px,94%);max-height:62%;overflow:auto;background:#fffdf6;border-radius:16px;border:1px solid #e8dcc0;box-shadow:0 14px 40px #0006;padding:14px;z-index:9;display:none;color:#2b2117}'+
'.tf-panel h3{margin:0 0 4px;font-size:19px}.tf-panel p{margin:4px 0 10px;font-size:14px}'+
'.tf-panel .row{display:flex;flex-wrap:wrap;gap:7px}.tf-panel button{font:800 13.5px Nunito,system-ui,sans-serif;background:#eaf4e6;border:1px solid #b9d6ae;border-bottom-width:3px;border-radius:10px;padding:9px 11px;min-height:44px;cursor:pointer;color:#24401c}'+
'.tf-panel button:disabled{opacity:.45;cursor:default}.tf-panel button.warn{background:#fde8e0;border-color:#eec0ae;color:#7a3418}'+
'.tf-toast{position:absolute;left:50%;top:118px;transform:translateX(-50%);background:#233;color:#fff;border-radius:12px;padding:10px 16px;font-weight:800;z-index:10;display:none;max-width:90%;text-align:center;box-shadow:0 8px 24px #0006}'+
'.tf-start{position:absolute;inset:0;background:linear-gradient(180deg,#0003,#0009);display:flex;align-items:center;justify-content:center;z-index:11}'+
'.tf-start .box{background:#fffdf6;border-radius:20px;padding:24px;max-width:min(460px,92%);text-align:center;color:#2b2117;box-shadow:0 20px 60px #0008}'+
'.tf-start h2{margin:0 0 6px;font-size:30px}.tf-start button{font:900 17px Nunito,system-ui,sans-serif;background:#2f7d3a;color:#fff;border:0;border-bottom:4px solid #1d5526;border-radius:14px;padding:14px 26px;min-height:52px;cursor:pointer;margin:5px}'+
'.tf-start button.ghost{background:#fff3d6;color:#4a3512;border:1px solid #e0c88f;border-bottom-width:3px}'+
'.tf-joy{position:absolute;left:16px;bottom:16px;width:124px;height:124px;border-radius:50%;background:#ffffff33;border:2px solid #ffffff88;z-index:6;display:none;touch-action:none}'+
'.tf-joy i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px;border-radius:50%;background:#ffffffcc;display:block}'+
'@media(max-width:640px){.tf-goal{top:150px;font-size:12.5px;max-width:56vw}.tf-btns{top:150px;max-width:40vw;flex-direction:column;align-items:flex-end}.tf-cash{font-size:17px}.tf-card{font-size:13px;padding:5px 9px}}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
root.innerHTML='<div class="tf-wrap" id="tf-wrap">'+
 '<div class="tf-top"><div class="tf-card tf-cash" id="tf-cash">$0</div>'+
 '<div class="tf-card"><span id="tf-day">Day 1</span><small id="tf-net">1 route</small></div>'+
 '<div class="tf-card">⭐ <span id="tf-rep">10</span><small>reputation</small></div>'+
 '<div class="tf-card" id="tf-rate">$0/s<small>network income</small></div></div>'+
 '<div class="tf-goal" id="tf-goal"></div>'+
 '<div class="tf-btns"><button class="tf-btn" id="tf-travel">🧭 Travel</button>'+
 '<button class="tf-btn" id="tf-full">⛶ Fullscreen</button>'+
 '<button class="tf-btn" id="tf-follow">🎥 Follow train</button>'+
 '<button class="tf-btn" id="tf-share">📸 Share empire</button>'+
 '<button class="tf-btn" id="tf-sound">🔊 Sound</button>'+
 '<button class="tf-btn" id="tf-help">? Help</button></div>'+
 '<button class="tf-prompt" id="tf-prompt"></button>'+
 '<div class="tf-panel" id="tf-panel"></div><div class="tf-toast" id="tf-toast"></div>'+
 '<div class="tf-joy" id="tf-joy"><i></i></div>'+
 '<div class="tf-start" id="tf-start"><div class="box"><h2>🚂 Train Fever</h2>'+
 '<p>One small station. One steam train. Grow a railway network across 8 towns — every new connection makes <strong>all</strong> your routes stronger.</p>'+
 '<p style="font-size:13.5px">WASD / joystick to walk · E to enter stations · progress saves on this device</p>'+
 '<button id="tf-play">▶ Play</button><button class="ghost" id="tf-new">New network</button></div></div></div>';
var $=function(id){return document.getElementById(id);};
var wrap=$('tf-wrap');

/* ---------- state ---------- */
var S=defaultState();
try{var raw=localStorage.getItem('wa_train_save');if(raw){var p=JSON.parse(raw);
 if(p&&p.routes&&p.routes.length===7){S=Object.assign(defaultState(),p);}}}catch(e){}
var offlineGain=0;
(function(){var away=(Date.now()-(S.last||Date.now()))/1000;
 if(away>300){offlineGain=Math.min(away,8*3600)*0.5*totalRate(S);S.cash+=offlineGain;}})();
function save(){S.last=Date.now();try{localStorage.setItem('wa_train_save',JSON.stringify(S));}catch(e){}}
setInterval(save,5000);addEventListener('beforeunload',save);
document.addEventListener('visibilitychange',function(){if(document.hidden)save();});

/* quality tiers (Business Fever pattern) */
var MOBILE=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)||Math.min(innerWidth,innerHeight)<520;
var Q='high';try{var q=localStorage.getItem('wa_train_quality');
 if(q)Q=q;else if(MOBILE)Q=((navigator.hardwareConcurrency||4)<=2||(navigator.deviceMemory||4)<=2)?'low':'medium';}catch(e){}
var SHADOWS=Q==='high'&&!MOBILE;
var DETAIL=Q==='high'?1:Q==='medium'?0.6:0.35;

/* ---------- three setup ---------- */
var renderer=new THREE.WebGLRenderer({antialias:Q!=='low',powerPreference:Q==='low'?'low-power':'high-performance'});
function pixelCap(){return Q==='high'?2.0:Q==='medium'?1.5:1;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,pixelCap()));
if(SHADOWS){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;}
if(THREE.ACESFilmicToneMapping!==undefined){renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;}
if(THREE.SRGBColorSpace!==undefined)renderer.outputColorSpace=THREE.SRGBColorSpace;
wrap.insertBefore(renderer.domElement,wrap.firstChild);
var scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcfe8f7,190,540);
var camera=new THREE.PerspectiveCamera(52,1.6,0.1,900);
var hemi=new THREE.HemisphereLight(0xd8efff,0x6a8f5a,1.08);scene.add(hemi);
var sun=new THREE.DirectionalLight(0xfff2d8,2.05);sun.position.set(60,90,40);scene.add(sun);scene.add(sun.target);
if(SHADOWS){sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 sun.shadow.camera.left=-46;sun.shadow.camera.right=46;sun.shadow.camera.top=46;sun.shadow.camera.bottom=-46;
 sun.shadow.camera.near=5;sun.shadow.camera.far=260;sun.shadow.bias=-0.0006;}
var world=new THREE.Group();scene.add(world);
var interior=new THREE.Group();interior.visible=false;scene.add(interior);

/* helpers */
var MATS={};
function mat(c,rough){var k=c+'_'+(rough||0.85);if(!MATS[k])MATS[k]=new THREE.MeshStandardMaterial({color:c,roughness:rough||0.85,metalness:0.05});return MATS[k];}
function box(w,h,d,c,x,y,z,parent){var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));
 m.position.set(x||0,y||0,z||0);if(SHADOWS){m.castShadow=true;m.receiveShadow=true;}(parent||world).add(m);return m;}
function cyl(rt,rb,h,c,x,y,z,parent,seg){var m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||14),mat(c));
 m.position.set(x||0,y||0,z||0);if(SHADOWS){m.castShadow=true;m.receiveShadow=true;}(parent||world).add(m);return m;}
function cone(r,h,c,x,y,z,parent,seg){var m=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg||10),mat(c));
 m.position.set(x||0,y||0,z||0);if(SHADOWS)m.castShadow=true;(parent||world).add(m);return m;}
function canvasTex(w,h,draw,rep){var cv=document.createElement('canvas');cv.width=w;cv.height=h;
 draw(cv.getContext('2d'),w,h);var t=new THREE.CanvasTexture(cv);
 if(THREE.SRGBColorSpace!==undefined)t.colorSpace=THREE.SRGBColorSpace;
 if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);}t.anisotropy=Q==='high'?16:Q==='medium'?8:2;return t;}
function signSprite(text,sub,bg){var t=canvasTex(768,240,function(g){
 g.fillStyle=bg||'#10243e';g.beginPath();g.roundRect(8,8,752,224,34);g.fill();
 g.strokeStyle='#ffffff';g.lineWidth=12;g.stroke();
 g.strokeStyle='#ffd54f';g.lineWidth=4;g.beginPath();g.roundRect(24,24,720,192,24);g.stroke();
 g.fillStyle='#fff';g.textAlign='center';g.font='900 76px Nunito,system-ui,sans-serif';
 g.fillText(text,384,sub?108:148,700);
 if(sub){g.fillStyle='#ffd54f';g.font='800 52px Nunito,system-ui,sans-serif';g.fillText(sub,384,188,680);}});
 var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true}));
 sp.scale.set(11,3.44,1);return sp;}
function rand(seed){var x=seed;return function(){x=(x*16807)%2147483647;return x/2147483647;};}

/* ---------- world: ground, river, mountains, sky ---------- */
var grassTex=canvasTex(1024,1024,function(g,w,h){g.fillStyle='#69a84f';g.fillRect(0,0,w,h);
 var r=rand(77);for(var i=0;i<9000;i++){g.fillStyle=['#5d9c44','#76b45a','#84c268','#679f4b'][i%4];
  g.fillRect(r()*w,r()*h,2+r()*7,2+r()*4);}
 for(var j=0;j<26;j++){g.fillStyle='rgba(190,170,90,.16)';g.beginPath();
  g.ellipse(r()*w,r()*h,26+r()*60,14+r()*30,r()*3,0,7);g.fill();}},46);
var ground=new THREE.Mesh(new THREE.PlaneGeometry(360,220),
 new THREE.MeshStandardMaterial({map:grassTex,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.set(15,-0.02,4);ground.receiveShadow=true;world.add(ground);
/* farm fields */
var fieldCols=[0xd9b95c,0x8fbf5a,0xb5d977,0xc98f4e,0x7fb069];
(function(){var r=rand(31);for(var i=0;i<Math.round(34*DETAIL)+8;i++){
 var x=-105+r()*250,z=-62+r()*128;
 if(TOWNS.some(function(t){return Math.hypot(t.x-x,t.z-z)<17;}))continue;
 var f=box(10+r()*16,0.12,7+r()*10,fieldCols[i%5],x,0.03,z);f.rotation.y=(r()-0.5)*0.5;}})();
/* river (between Farm Town and River Port) + lake */
var waterMat=new THREE.MeshStandardMaterial({color:0x3d8fc4,roughness:0.18,metalness:0.35,transparent:true,opacity:0.92});
var river=new THREE.Mesh(new THREE.PlaneGeometry(15,190),waterMat);
river.rotation.x=-Math.PI/2;river.rotation.z=0.22;river.position.set(-33,0.04,-4);world.add(river);
var lake=new THREE.Mesh(new THREE.CircleGeometry(15,28),waterMat);
lake.rotation.x=-Math.PI/2;lake.position.set(58,0.04,40);world.add(lake);
/* mountains + snow + tunnel hill */
(function(){var r=rand(9);
 for(var i=0;i<16;i++){var x=52+i*6.5+r()*4,z=-52-r()*22,h=20+r()*22;
  cone(13+r()*8,h,0x6d7c8c,x,h/2,z,world,7);cone(4.5,h*0.34,0xf4f8fb,x,h*0.84,z,world,7);}
 for(var j=0;j<10;j++){var x2=-110+j*26+r()*8,h2=13+r()*13;
  cone(12+r()*7,h2,0x7b8b99,x2,h2/2,-78-r()*14,world,7);cone(4,h2*0.32,0xf4f8fb,x2,h2*0.85,-78,world,7);}
})();
/* sky dome, sun disc, moon, stars, clouds */
var skyMat=new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,color:0x9fd0f0});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(420,20,14),skyMat));
var sunDisc=new THREE.Mesh(new THREE.CircleGeometry(15,24),new THREE.MeshBasicMaterial({color:0xffe9a8,fog:false,transparent:true}));
scene.add(sunDisc);
var moon=new THREE.Mesh(new THREE.CircleGeometry(9,24),new THREE.MeshBasicMaterial({color:0xf2f5ff,fog:false,transparent:true,opacity:0}));
scene.add(moon);
var starGeo=new THREE.BufferGeometry();(function(){var pts=[],r=rand(5);
 for(var i=0;i<420;i++){var a=r()*Math.PI*2,e=0.18+r()*1.3;
  pts.push(Math.cos(a)*Math.cos(e)*390,Math.sin(e)*390,Math.sin(a)*Math.cos(e)*390);}
 starGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));})();
var starMat=new THREE.PointsMaterial({color:0xffffff,size:1.7,fog:false,transparent:true,opacity:0});
scene.add(new THREE.Points(starGeo,starMat));
var clouds=[];
(function(){var cm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:0.92});
 var r=rand(21),n=Math.round(14*DETAIL)+4;
 for(var i=0;i<n;i++){var g=new THREE.Group();
  for(var j=0;j<4;j++){var s=new THREE.Mesh(new THREE.SphereGeometry(3.4+r()*3,10,8),cm);
   s.scale.y=0.45;s.position.set(j*4.4-6,r()*1.4,r()*3);g.add(s);}
  g.position.set(-120+r()*280,42+r()*18,-80+r()*130);world.add(g);clouds.push(g);}})();
/* trees (instanced-ish groups, detail scaled) */
var lampGlows=[];
(function(){var r=rand(43),n=Math.round(150*DETAIL)+30;
 var trunkG=new THREE.CylinderGeometry(0.22,0.34,1.8,7),leafG=new THREE.ConeGeometry(1.7,4.4,8),
     ballG=new THREE.SphereGeometry(1.9,9,7);
 var trunks=new THREE.InstancedMesh(trunkG,mat(0x7a5230),n),
     pines=new THREE.InstancedMesh(leafG,mat(0x2f6b3a),n),
     balls=new THREE.InstancedMesh(ballG,mat(0x4d9448),n);
 var d=new THREE.Object3D(),pi=0,bi=0,placed=0,guard=0;
 while(placed<n&&guard++<n*14){var x=-112+r()*262,z=-66+r()*138;
  if(TOWNS.some(function(t){return Math.hypot(t.x-x,t.z-z)<13;}))continue;
  if(Math.abs(x+33)<9)continue;
  var s=0.8+r()*0.9;d.position.set(x,0.9*s,z);d.scale.setScalar(s);d.rotation.y=r()*6;d.updateMatrix();
  trunks.setMatrixAt(placed,d.matrix);
  d.position.y=(1.8+2.1)*s;d.updateMatrix();
  if(r()<0.55)pines.setMatrixAt(pi++,d.matrix);else{d.position.y=3.4*s;d.updateMatrix();balls.setMatrixAt(bi++,d.matrix);}
  placed++;}
 trunks.count=placed;pines.count=pi;balls.count=bi;
 if(SHADOWS){pines.castShadow=balls.castShadow=true;}
 world.add(trunks);world.add(pines);world.add(balls);})();

/* sharp ballast + sleeper textures (v2 clarity) */
var ballastTex=canvasTex(512,512,function(g,w,h){g.fillStyle='#8f8a80';g.fillRect(0,0,w,h);
 var r=rand(123);for(var i=0;i<5200;i++){g.fillStyle=['#6f6a60','#a8a296','#7d786d','#bcb6a8','#5d594f'][i%5];
  g.beginPath();g.ellipse(r()*w,r()*h,3+r()*8,2+r()*5,r()*3,0,7);g.fill();}},3);
var sleeperTex=canvasTex(256,128,function(g,w,h){g.fillStyle='#6b4a2f';g.fillRect(0,0,w,h);
 var r=rand(55);for(var i=0;i<130;i++){g.strokeStyle=i%2?'rgba(46,28,14,.55)':'rgba(146,104,62,.6)';
  g.lineWidth=1+r()*2;g.beginPath();var y=r()*h;g.moveTo(0,y);g.lineTo(w,y+(r()-0.5)*10);g.stroke();}},1);
var ballastMat=new THREE.MeshStandardMaterial({map:ballastTex,roughness:1});
var sleeperMat=new THREE.MeshStandardMaterial({map:sleeperTex,roughness:0.95});
/* ---------- tracks ---------- */
var curves=[];
function routeCurve(i){var a=TOWNS[i],b=TOWNS[i+1];
 var mx=(a.x+b.x)/2,mz=(a.z+b.z)/2+((i%2)?9:-9);
 return new THREE.CatmullRomCurve3([
  new THREE.Vector3(a.x,0.55,a.z),new THREE.Vector3((a.x+mx)/2,0.55,(a.z+mz)/2),
  new THREE.Vector3(mx,0.55,mz),new THREE.Vector3((b.x+mx)/2,0.55,(b.z+mz)/2),
  new THREE.Vector3(b.x,0.55,b.z)]);}
var trackGroups=[];
for(var ri=0;ri<7;ri++)(function(i){
 var curve=routeCurve(i);curves.push(curve);
 var g=new THREE.Group();world.add(g);trackGroups.push(g);
 var len=curve.getLength(),steps=Math.floor(len/1.7);
 var slp=new THREE.InstancedMesh(new THREE.BoxGeometry(2.5,0.16,0.62),sleeperMat,steps);
 var bal=new THREE.InstancedMesh(new THREE.BoxGeometry(3.6,0.22,1.9),ballastMat,Math.ceil(steps/2));
 var d=new THREE.Object3D(),p=new THREE.Vector3(),tan=new THREE.Vector3();
 for(var k=0;k<steps;k++){var u=k/(steps-1);curve.getPointAt(u,p);curve.getTangentAt(u,tan);
  d.position.set(p.x,0.28,p.z);d.rotation.set(0,Math.atan2(tan.x,tan.z),0);d.updateMatrix();
  slp.setMatrixAt(k,d.matrix);
  if(k%2===0){d.position.y=0.1;d.updateMatrix();bal.setMatrixAt(k/2,d.matrix);}}
 bal.count=Math.ceil(steps/2);g.add(slp);g.add(bal);
 [-0.78,0.78].forEach(function(off){
  var pts=[];for(var k2=0;k2<=40;k2++){var u2=k2/40;curve.getPointAt(u2,p);curve.getTangentAt(u2,tan);
   pts.push(new THREE.Vector3(p.x-tan.z*off,0.48,p.z+tan.x*off));}
  var rail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),64,0.09,5),
   new THREE.MeshStandardMaterial({color:0xb9c2cc,roughness:0.32,metalness:0.85}));
  g.add(rail);});
 /* signals */
 [0.3,0.7].forEach(function(u){curve.getPointAt(u,p);curve.getTangentAt(u,tan);
  var sx=p.x-tan.z*2.6,sz=p.z+tan.x*2.6;
  cyl(0.09,0.09,3.1,0x444c55,sx,1.55,sz,g,6);
  box(0.55,1.05,0.4,0x22282e,sx,3.35,sz,g);
  var lamp=new THREE.Mesh(new THREE.SphereGeometry(0.17,8,8),
   new THREE.MeshBasicMaterial({color:0x37e06a}));
  lamp.position.set(sx,3.6,sz);g.add(lamp);
  var lamp2=new THREE.Mesh(new THREE.SphereGeometry(0.17,8,8),
   new THREE.MeshBasicMaterial({color:0x551111}));
  lamp2.position.set(sx,3.12,sz);g.add(lamp2);});
})(ri);
/* bridge over river (route 1) + tunnel (route 5) */
(function(){var c=curves[1],p=new THREE.Vector3(),tan=new THREE.Vector3();
 for(var k=0;k<7;k++){var u=0.34+k*0.055;c.getPointAt(u,p);c.getTangentAt(u,tan);
  var pier=box(1.1,2.6,3.4,0x8d9299,p.x,-0.7,p.z);pier.rotation.y=Math.atan2(tan.x,tan.z);}
 var deckPts=[];for(var k2=0;k2<=16;k2++){c.getPointAt(0.3+k2*0.025,p);deckPts.push(p.clone());}
 [-2,2].forEach(function(off){var pts=deckPts.map(function(q){return new THREE.Vector3(q.x,1.25,q.z+off);});
  world.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,0.11,5),mat(0xa33b2e)));});
 var c5=curves[5];c5.getPointAt(0.52,p);c5.getTangentAt(0.52,tan);
 var hill=cone(15,17,0x5f7d5a,p.x,8.5,p.z,world,9);
 cone(5,5.6,0xf4f8fb,p.x,15.4,p.z,world,9);
 [-0.14,0.14].forEach(function(du){var q=new THREE.Vector3(),t2=new THREE.Vector3();
  c5.getPointAt(0.52+du,q);c5.getTangentAt(0.52+du,t2);
  var arch=new THREE.Mesh(new THREE.TorusGeometry(3.1,0.55,8,14,Math.PI),mat(0x8d9299));
  arch.position.set(q.x,0.4,q.z);arch.rotation.y=Math.atan2(t2.x,t2.z);world.add(arch);
  var dark=new THREE.Mesh(new THREE.CircleGeometry(3,16),new THREE.MeshBasicMaterial({color:0x0c0f12}));
  dark.position.set(q.x-t2.x*0.4,2.2,q.z-t2.z*0.4);dark.rotation.y=Math.atan2(t2.x,t2.z);world.add(dark);});
})();

/* ---------- towns & stations ---------- */
var roofCols=[0xa33b2e,0x7a4a2b,0x3e6b8f,0x8f3e5a,0x51606e];
var wallCols=[0xf3e3c2,0xe8d8b8,0xdce8f0,0xf0dcd2,0xe4ecd8];
var windowMat=new THREE.MeshStandardMaterial({color:0x9fc6dd,roughness:0.25,metalness:0.3,emissive:0x000000});
function building(x,z,w,h,d,seed,parent){var r=rand(seed);
 var b=box(w,h,d,wallCols[seed%5],x,h/2,z,parent);
 var roof=cone(Math.max(w,d)*0.78,h*0.42,roofCols[seed%5],x,h+h*0.21,z,parent,4);
 roof.rotation.y=Math.PI/4;roof.scale.set(w/Math.max(w,d),1,d/Math.max(w,d));
 var rows=Math.max(1,Math.floor(h/2.4)),cols=Math.max(1,Math.floor(w/2.2));
 for(var i=0;i<rows;i++)for(var j=0;j<cols;j++){
  var win=new THREE.Mesh(new THREE.BoxGeometry(0.85,1.05,0.08),windowMat);
  win.position.set(x-w/2+ (j+0.5)*(w/cols),1.5+i*2.3,z+d/2+0.05);(parent||world).add(win);}
 box(1.1,2,0.12,0x5a3d24,x,1,z+d/2+0.06,parent);
 return b;}
var stationDoors=[];
var cullables=[];
TOWNS.forEach(function(t,ti){
 var tg=new THREE.Group();world.add(tg);cullables.push({obj:tg,x:t.x,z:t.z,r:95});
 var r=rand(100+ti*17),big=t.k==='capital'?16:t.k==='factory'?12:8;
 var nb=Math.round((5+big)*DETAIL)+3;
 for(var i=0;i<nb;i++){var a=r()*Math.PI*2,dist=15+r()*17;
  var x=t.x+Math.cos(a)*dist,z=t.z+Math.sin(a)*dist+8;
  if(Math.abs(z-t.z)<8)continue;
  building(x,z,3.4+r()*3.4,(t.k==='capital'?7:3.6)+r()*(t.k==='capital'?11:4.5),3.4+r()*3,ti*31+i,tg);}
 if(t.k==='port'){box(14,0.5,5,0x8a6a44,t.x-4,0.25,t.z-13,tg);
  cyl(0.3,0.3,11,0xc2541e,t.x-8,5.5,t.z-13,tg,8);
  var arm=box(10,0.45,0.45,0xc2541e,t.x-4,10.6,t.z-13,tg);arm.rotation.z=0.06;
  var ship=box(13,2.2,4,0x35506e,t.x-6,0.8,t.z-20,tg);box(3,2.6,3,0xf0f0ea,t.x-10,2.9,t.z-20,tg);
  cyl(0.5,0.5,3.4,0xc2541e,t.x-11,4,t.z-20,tg,8);}
 if(t.k==='factory'){for(var f=0;f<3;f++){cyl(0.9,1.2,13,0x9a5a48,t.x-9+f*5,6.5,t.z-13,tg,10);}}
 if(t.k==='resort'){for(var u2=0;u2<5;u2++){cyl(0.08,0.08,2.4,0xffffff,t.x-8+u2*4,1.2,t.z+24,tg,6);
  cone(1.7,0.8,[0xe86a5a,0x4fa3c9,0xf2c14e][u2%3],t.x-8+u2*4,2.6,t.z+24,tg,9);}}
 /* station: platform, building, canopy, clock, sign, lamps, benches, people */
 var sx=t.x,sz=t.z+4.6;
 box(17,0.55,4.6,0xb9b2a4,sx,0.28,sz,tg);                       /* platform */
 box(17,0.14,0.5,0xf2c14e,sx,0.6,sz-2.05,tg);                  /* safety line */
 building(sx,sz+5.4,9,4.6,4.6,ti*7+3,tg);
 var canopy=box(15,0.28,4.4,0x2f5d8f,sx,4.5,sz+0.6,tg);canopy.rotation.x=0.1;
 for(var px=-6;px<=6;px+=4)cyl(0.13,0.13,4,0x44505c,sx+px,2.4,sz-1.2,tg,7);
 var clockFace=cyl(0.85,0.85,0.16,0xffffff,sx,5.6,sz+3,tg,20);clockFace.rotation.x=Math.PI/2;
 var hand1=box(0.09,0.62,0.05,0x222222,sx,5.85,sz+3.12,tg);
 var hand2=box(0.09,0.45,0.05,0x222222,sx+0.18,5.6,sz+3.12,tg);hand2.rotation.z=-1.2;
 var sign=signSprite(t.n,ti===0?'★ YOUR STATION':'');sign.position.set(sx,8.8,sz+2);tg.add(sign);
 for(var bx=-5;bx<=5;bx+=5){box(2.2,0.16,0.6,0x7a5230,sx+bx,1,sz+1.4,tg);box(2.2,0.7,0.14,0x7a5230,sx+bx,1.35,sz+1.72,tg);}
 [-7.5,7.5].forEach(function(off){cyl(0.1,0.13,4.4,0x333c44,sx+off,2.2,sz-1.4,tg,7);
  var glow=new THREE.Mesh(new THREE.SphereGeometry(0.34,10,8),
   new THREE.MeshBasicMaterial({color:0xffe6a8,transparent:true,opacity:0.25}));
  glow.position.set(sx+off,4.55,sz-1.4);tg.add(glow);lampGlows.push(glow);});
 stationDoors.push({x:sx,z:sz+2.6,town:ti});
});
/* depot near Meadow */
(function(){var x=-78,z=52;box(16,0.4,10,0xa8a294,x,0.2,z);
 building(x,z+4,13,5.5,6,77);
 var sign=signSprite('🚂 DEPOT','buy & upgrade trains','#5a3418');sign.position.set(x,9.4,z);world.add(sign);
 stationDoors.push({x:x,z:z,town:-1,depot:true});})();
/* people on platforms */
var people=[];
(function(){var r=rand(61),cols=[0xe86a5a,0x4fa3c9,0xf2c14e,0x7ac74f,0xb57edc,0xf28bb4];
 TOWNS.forEach(function(t,ti){var n=Math.round(4*DETAIL)+2;
  for(var i=0;i<n;i++){var g=new THREE.Group();
   cyl(0.26,0.34,0.95,cols[(ti+i)%6],0,0.85,0,g,8);
   var head=new THREE.Mesh(new THREE.SphereGeometry(0.3,10,8),mat(0xf2c79b));head.position.y=1.62;g.add(head);
   g.position.set(t.x-6+r()*12,0.55,t.z+4.2+r()*1.6);world.add(g);
   people.push({g:g,ph:r()*6,x0:g.position.x});}});})();

/* ---------- trains ---------- */
function makeLoco(type){
 var g=new THREE.Group(),c=TRAINS[type].color,wheels=[],rods=[];
 function wheel(x,z,r){var w=cyl(r,r,0.24,0x22262c,x,r,z,g,16);w.rotation.x=Math.PI/2;wheels.push(w);
  var hub=cyl(r*0.4,r*0.4,0.3,0xc9a227,x,r,z,g,10);hub.rotation.x=Math.PI/2;return w;}
 if(type===0){ /* steam */
  var boiler=cyl(0.95,0.95,4.6,c,0.7,1.75,0,g,18);boiler.rotation.z=Math.PI/2;
  cyl(1.02,1.02,0.5,0x22262c,3,1.75,0,g,18).rotation.z=Math.PI/2;
  cyl(0.34,0.5,1.25,0x22262c,2.55,3.15,0,g,12);
  var dome=new THREE.Mesh(new THREE.SphereGeometry(0.52,12,9),mat(0xc9a227));dome.position.set(1.2,2.75,0);g.add(dome);
  box(2.1,2.5,2.3,0x274d33,-2.1,2.05,0,g);box(2.5,0.24,2.7,0x1c2a20,-2.1,3.42,0,g);
  box(0.9,0.9,0.1,0xbfe3f5,-2.1,2.6,1.17,g);box(0.9,0.9,0.1,0xbfe3f5,-2.1,2.6,-1.17,g);
  box(6.6,0.42,2.25,0x33302c,0.1,0.78,0,g);
  var cow=cone(1.35,1.5,0xa33b2e,3.9,0.75,0,g,4);cow.rotation.z=-Math.PI/2;cow.rotation.y=Math.PI/4;
  [-1.9,-0.2,1.5].forEach(function(x){wheel(x,1.02,0.78);wheel(x,-1.02,0.78);});
  wheel(2.9,1.02,0.46);wheel(2.9,-1.02,0.46);
  [1.22,-1.22].forEach(function(z){var rod=box(3.6,0.15,0.1,0xd8dee6,-0.2,0.78,z,g);rods.push(rod);});
 }else if(type===4){ /* maglev */
  var body=box(7.4,1.7,2.3,c,0,1.75,0,g);
  var nose=cone(1.15,2.6,c,4.9,1.75,0,g,12);nose.rotation.z=-Math.PI/2;nose.scale.z=1.9;
  box(7.6,0.5,2.5,0x2b2f6e,0,0.78,0,g);
  box(5.6,0.62,2.36,0xbfe3f5,0.2,2.15,0,g);
  var glow=box(7.8,0.16,2.7,0x66e0ff,0,0.42,0,g);
  glow.material=new THREE.MeshBasicMaterial({color:0x66e0ff,transparent:true,opacity:0.75});
 }else{ /* diesel / electric / bullet */
  var h=type===3?1.85:2.25;
  box(6.8,h,2.35,c,0,0.95+h/2,0,g);
  box(6.9,0.4,2.45,0x2c3138,0,0.8,0,g);
  if(type===3){var nose2=cone(1.12,3,0xd64550,4.8,1.95,0,g,12);nose2.rotation.z=-Math.PI/2;nose2.scale.z=2;
   box(6.2,0.55,2.4,0x22303e,0.1,2.35,0,g);box(6.84,0.34,2.38,0xd64550,0,1.45,0,g);}
  else{box(1.7,1.15,2.2,0x22303e,2.7,2.55,0,g);
   for(var i=0;i<4;i++){box(0.95,0.8,0.08,0xbfe3f5,1.4-i*1.35,2.5,1.2,g);
    box(0.95,0.8,0.08,0xbfe3f5,1.4-i*1.35,2.5,-1.2,g);}
   box(6.84,0.4,2.38,0xf2c14e,0,1.35,0,g);}
  if(type===2){[-1.4,1.4].forEach(function(x){
    var p1=box(1.7,0.1,0.1,0x333c44,x,3.75,0,g);p1.rotation.z=0.5;
    var p2=box(1.7,0.1,0.1,0x333c44,x,3.75,0,g);p2.rotation.z=-0.5;
    box(1.9,0.09,0.5,0x22262c,x,4.18,0,g);});}
  if(type===1)cyl(0.3,0.38,0.8,0x22262c,1.8,3.5,0,g,10);
  [-2.4,-1.4,1.4,2.4].forEach(function(x){wheel(x,1.02,0.55);wheel(x,-1.02,0.55);});
 }
 var lamp=new THREE.Mesh(new THREE.SphereGeometry(0.3,10,8),
  new THREE.MeshBasicMaterial({color:0xfff3b0}));
 lamp.position.set(type===0?3.45:4.1,1.9,0);g.add(lamp);
 var beam=new THREE.PointLight(0xffedb5,0,26);beam.position.copy(lamp.position);g.add(beam);
 g.userData={wheels:wheels,rods:rods,lamp:lamp,beam:beam,type:type};
 return g;}
function makeWagon(type,i){
 var g=new THREE.Group();
 var cols=[0x8a5a34,0x4fa3c9,0xe0e6ee,0x9a6fd0];
 var c=type===0?0x7a4a2b:cols[type];
 box(4.6,1.9,2.25,c,0,1.75,0,g);box(4.8,0.3,2.45,0x3a3f46,0,2.85,0,g);
 box(4.7,0.35,2.35,0x2c3138,0,0.72,0,g);
 for(var j=0;j<3;j++){box(0.95,0.8,0.08,0xbfe3f5,-1.4+j*1.4,2.05,1.15,g);
  box(0.95,0.8,0.08,0xbfe3f5,-1.4+j*1.4,2.05,-1.15,g);}
 [-1.6,1.6].forEach(function(x){[1.02,-1.02].forEach(function(z){
  var w=cyl(0.52,0.52,0.22,0x22262c,x,0.52,z,g,14);w.rotation.x=Math.PI/2;
  g.userData.wheels=g.userData.wheels||[];g.userData.wheels.push(w);});});
 return g;}
/* visual trains: up to 2 per route, rebuilt on fleet change */
var visualTrains=[];
function rebuildTrains(){
 visualTrains.forEach(function(v){world.remove(v.g);});visualTrains=[];if(typeof followTrain!=='undefined')followTrain=null;
 for(var i=0;i<7;i++){if(!S.unlocked[i])continue;var r=S.routes[i];
  var show=r.trains.slice(0,2);
  show.forEach(function(type,vi){
   var g=new THREE.Group();var loco=makeLoco(type);g.add(loco);
   var wagons=[],nw=Math.min(4,1+Math.floor(r.wagons/2));
   for(var w=0;w<nw;w++){var wg=makeWagon(type,w);g.add(wg);wagons.push(wg);}
   world.add(g);
   visualTrains.push({g:g,loco:loco,wagons:wagons,route:i,type:type,
    u:vi*0.5+0.08,dir:vi?-1:1,speed:0.016*TRAINS[type].speed*(r.express?1.5:1),
    smokeT:Math.random()});});}
}
/* smoke / steam particles */
var puffs=[];
(function(){var tex=canvasTex(64,64,function(g){var gr=g.createRadialGradient(32,32,2,32,32,30);
  gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);});
 for(var i=0;i<70;i++){var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,depthWrite:false}));
  sp.scale.set(1,1,1);world.add(sp);puffs.push({sp:sp,life:0,vx:0,vy:0,vz:0});}})();
var puffIdx=0;
function puff(x,y,z,big){var p=puffs[puffIdx++%puffs.length];
 p.sp.position.set(x,y,z);p.life=1;p.big=big?1.6:1;
 p.vx=(Math.random()-0.5)*0.7;p.vy=2.2+Math.random();p.vz=(Math.random()-0.5)*0.7;
 p.sp.material.opacity=0.55;}

/* ---------- avatar + robot manager ---------- */
function makePerson(shirt,hat){var g=new THREE.Group();
 cyl(0.3,0.4,1,shirt,0,0.95,0,g,10);
 var head=new THREE.Mesh(new THREE.SphereGeometry(0.34,12,9),mat(0xf2c79b));head.position.y=1.85;g.add(head);
 cyl(0.52,0.56,0.14,hat,0,2.14,0,g,12);cyl(0.34,0.36,0.34,hat,0,2.32,0,g,12);
 var armL=box(0.22,0.85,0.22,shirt,-0.52,1.05,0,g),armR=box(0.22,0.85,0.22,shirt,0.52,1.05,0,g);
 armL.geometry.translate(0,-0.32,0);armR.geometry.translate(0,-0.32,0);
 armL.position.y=armR.position.y=1.38;
 var legL=box(0.26,0.62,0.26,0x3a4a63,-0.2,0.32,0,g),legR=box(0.26,0.62,0.26,0x3a4a63,0.2,0.32,0,g);
 g.userData={armL:armL,armR:armR,legL:legL,legR:legR};return g;}
var avatar=makePerson(0xe86a3a,0xf2c14e);avatar.position.set(-78,0.55,40);world.add(avatar);
var robot=makePerson(0x9fb4c4,0x66e0ff);robot.visible=false;world.add(robot);
(function(){var eye=box(0.5,0.16,0.06,0x12303e,0,1.9,0.32,robot);
 var ant=cyl(0.04,0.04,0.6,0x8899aa,0,2.75,0,robot,6);
 var bulb=new THREE.Mesh(new THREE.SphereGeometry(0.13,8,8),new THREE.MeshBasicMaterial({color:0x66e0ff}));
 bulb.position.y=3.1;robot.add(bulb);robot.userData.bulb=bulb;})();

/* ---------- interior (station / depot) ---------- */
var intRobot=null,intPeople=[];
(function(){
 var floor=new THREE.Mesh(new THREE.PlaneGeometry(30,20),
  new THREE.MeshStandardMaterial({map:canvasTex(256,256,function(g,w,h){
   g.fillStyle='#d8c9a8';g.fillRect(0,0,w,h);g.strokeStyle='#b8a67f';g.lineWidth=3;
   for(var i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.stroke();
    g.beginPath();g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke();}},5),roughness:0.9}));
 floor.rotation.x=-Math.PI/2;interior.add(floor);
 box(30,16,0.6,0xf0e2c4,0,8,-10,interior);
 box(0.6,16,20,0xe6d6b4,-15,8,0,interior);box(0.6,16,20,0xe6d6b4,15,8,0,interior);
 for(var i=-2;i<=2;i++){var win=box(3.4,3.6,0.15,0xbfe3f5,i*5.6,5.4,-9.65,interior);
  win.material=windowMat;box(3.7,0.24,0.2,0x7a5230,i*5.6,7.3,-9.6,interior);}
 /* departure board */
 var boardTex=canvasTex(1024,300,function(g,w,h){g.fillStyle='#16232e';g.fillRect(0,0,w,h);
  g.fillStyle='#ffd54f';g.font='900 54px Nunito,system-ui,sans-serif';g.textAlign='left';
  g.fillText('DEPARTURES',36,70);g.font='800 42px Nunito,system-ui,sans-serif';g.fillStyle='#e8f4ff';
  ['Meadow Village  →  Farm Town      ON TIME','River Port      →  Hill Town      ON TIME',
   'Factory City    →  Lake Resort    BOARDING','Mountain Pass   →  Capital City   ON TIME']
   .forEach(function(s,i){g.fillText(s,36,140+i*46);});});
 var board=new THREE.Mesh(new THREE.PlaneGeometry(13,3.8),
  new THREE.MeshBasicMaterial({map:boardTex}));
 board.position.set(0,6.4,-9.6);interior.add(board);
 /* ticket counter + clock + benches + plants + poster */
 box(9,1.5,1.6,0x7a5230,-6,0.75,-6,interior);box(9.4,0.22,1.9,0xa87c4f,-6,1.6,-6,interior);
 var sign=signSprite('🎟️ TICKETS','','#1f4d2e');sign.scale.set(6,1.9,1);sign.position.set(-6,3.6,-6);interior.add(sign);
 var clk=cyl(1,1,0.18,0xffffff,9,6.8,-9.6,interior,22);clk.rotation.x=Math.PI/2;
 box(0.1,0.72,0.06,0x222222,9,7.1,-9.45,interior);
 for(var b=0;b<3;b++){box(4.4,0.18,1,0x8a5a34,-6+b*6,0.75,2.5,interior);
  box(4.4,0.9,0.16,0x8a5a34,-6+b*6,1.25,3,interior);
  box(0.2,0.75,0.9,0x444c55,-7.9+b*6,0.38,2.5,interior);box(0.2,0.75,0.9,0x444c55,-4.1+b*6,0.38,2.5,interior);}
 [-12.5,12.5].forEach(function(x){cyl(0.65,0.8,1,0xb56545,x,0.5,-7,interior,10);
  cone(1.15,2.6,0x3e8f4f,x,2.3,-7,interior,9);});
 var poster=signSprite('🚂 TRAIN FEVER','every connection counts','#7a3418');
 poster.scale.set(7,2.2,1);poster.position.set(10.5,3.4,-9.55);interior.add(poster);
 /* parked display loco in depot corner */
 var display=makeLoco(0);display.position.set(6,0.1,-3.4);display.rotation.y=0.5;interior.add(display);
 var light=new THREE.PointLight(0xffe6b8,60,60);light.position.set(0,8,2);interior.add(light);
 intRobot=makePerson(0x9fb4c4,0x66e0ff);intRobot.position.set(-2.5,0,-4.4);intRobot.visible=false;interior.add(intRobot);
 var cols=[0xe86a5a,0x4fa3c9,0xf2c14e];
 for(var pi=0;pi<3;pi++){var pp=makePerson(cols[pi],0x8a5a34);
  pp.position.set(-8+pi*3.4,0,-3.6);pp.rotation.y=Math.PI;interior.add(pp);intPeople.push(pp);}
})();

/* ---------- quests / goal ---------- */
var QUESTS=[
 {t:'Earn your first $500 from the Meadow route',chk:function(){return S.stats.earned>=500;},reward:150},
 {t:'Add a wagon or a second train',chk:function(){return S.routes[0].wagons>2||S.routes[0].trains.length>1;},reward:250},
 {t:'Unlock the route to River Port',chk:function(){return S.unlocked[1];},reward:600},
 {t:'Hire a robot manager on any route',chk:function(){return S.routes.some(function(r){return r.manager;});},reward:1500},
 {t:'Reach Factory City',chk:function(){return S.unlocked[3];},reward:6000},
 {t:'Run an Express service',chk:function(){return S.routes.some(function(r){return r.express;});},reward:9000},
 {t:'Own an Electric train',chk:function(){return S.routes.some(function(r){return r.trains.indexOf(2)>=0;});},reward:20000},
 {t:'Connect all 8 towns to the Capital',chk:function(){return S.unlocked[6];},reward:120000},
 {t:'Own a Bullet train',chk:function(){return S.routes.some(function(r){return r.trains.indexOf(3)>=0;});},reward:200000},
 {t:'Own a Maglev — the future is here!',chk:function(){return S.routes.some(function(r){return r.trains.indexOf(4)>=0;});},reward:500000}];
function goalText(){
 var next=S.unlocked.indexOf(false);
 if(next>0)return{main:'🎯 Connect '+TOWNS[next].n+' → '+TOWNS[next+1].n,
  sub:'Unlock for '+fmt(unlockCost(S,next))+' at '+TOWNS[next].n+' station · network bonus grows!'};
 if(S.routes.some(function(r){return r.trains.indexOf(4)<0;}))
  return{main:'👑 Railway Emperor! All 8 towns connected',sub:'Add Maglevs everywhere, then try New Network (prestige) in Help.'};
 return{main:'🧲 Future Network complete!',sub:'Prestige in Help for +25% forever, or keep growing.'};}
var toastTimer=null;
function toast(msg,ms){var el=$('tf-toast');el.textContent=msg;el.style.display='block';
 clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.style.display='none';},ms||3400);}
var audioCtx=null;
function audio(){if(!S.sound)return null;try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();
 if(audioCtx.state==='suspended')audioCtx.resume();return audioCtx;}catch(e){return null;}}
function tone(f,dur,type,vol,when){var ac=audio();if(!ac)return;try{
 var o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+(when||0);
 o.frequency.value=f;o.type=type||'sine';
 g.gain.setValueAtTime(vol||0.1,t0);g.gain.exponentialRampToValueAtTime(0.001,t0+dur);
 o.connect(g);g.connect(ac.destination);o.start(t0);o.stop(t0+dur+0.02);}catch(e){}}
function chime(f){tone(f||880,0.35,'sine',0.11);}
function whistle(){tone(622,0.42,'triangle',0.13);tone(830,0.5,'triangle',0.11,0.14);tone(466,0.4,'sine',0.07,0.02);}
function bell(){tone(1568,0.5,'sine',0.09);tone(2093,0.38,'sine',0.05,0.02);tone(1568,0.5,'sine',0.08,0.32);}
function coin(){tone(988,0.12,'square',0.045);tone(1319,0.22,'square',0.045,0.09);tone(1760,0.3,'sine',0.06,0.18);}

/* ---------- panels ---------- */
var inside=null; /* {town} or {depot:true} */
var panel=$('tf-panel');
function btn(label,fn,disabled,warn){var b=document.createElement('button');b.textContent=label;
 b.disabled=!!disabled;if(warn)b.className='warn';b.addEventListener('click',fn);return b;}
function routeIndexForTown(ti){return Math.min(6,Math.max(0,ti));}
function openPanel(html){panel.innerHTML=html;panel.style.display='block';return panel.querySelector('.row');}
function closePanel(){panel.style.display='none';panel.innerHTML='';}
function spend(c){if(S.cash<c){toast('Not enough cash yet — need '+fmt(c));return false;}
 S.cash-=c;return true;}
function refreshAfterBuy(){rebuildTrains();save();updateHUD();if(inside)showStationPanel();}
function showStationPanel(){
 var ti=inside.depot?0:inside.town;
 var i=routeIndexForTown(ti),r=S.routes[i];
 var title=inside.depot?'🚂 Train Depot':('🚉 '+TOWNS[ti].n+' Station');
 var routeName=TOWNS[i].n+' → '+TOWNS[i+1].n;
 if(!S.unlocked[i]){
  var row=openPanel('<h3>'+title+'</h3><p>Route <strong>'+routeName+'</strong> is not built yet. '+
   'Building it connects a new town — and the network bonus lifts <strong>every</strong> route you own.</p><div class="row"></div>');
  row.appendChild(btn('🛤️ Build route '+fmt(unlockCost(S,i)),function(){
   if(!spend(unlockCost(S,i)))return;S.unlocked[i]=true;
   if(!r.trains.length)r.trains=[0];S.rep=Math.min(100,S.rep+4);whistle();
   toast('🎉 '+TOWNS[i+1].n+' connected! Network bonus now ×'+networkBonus(S).toFixed(2));
   refreshAfterBuy();},S.cash<unlockCost(S,i)));
  row.appendChild(btn('✖ Close',exitInside));return;}
 var fleet=r.trains.map(function(t){return TRAINS[t].icon+' '+TRAINS[t].n;}).join(', ')||'none';
 var row2=openPanel('<h3>'+title+'</h3><p><strong>'+routeName+'</strong> · earning <strong>'+fmt(routeRate(S,i))+'/s</strong>'+
  '<br>Fleet: '+fleet+' · wagons '+r.wagons+'/8 · platform ×'+Math.pow(2,r.platform)+
  ' · workers '+r.workers+'/5'+(r.manager?' · 🤖 manager':'')+(r.express?' · 🚄 Express':'')+
  '<br>Ticket price: '+['Budget','Standard','Premium'][r.price]+
  (CHAIN[i]?'<br>🔗 '+CHAIN[i]:'')+'</p><div class="row"></div>');
 TRAINS.forEach(function(tr,t){
  if(r.trains.length>=4&&t<=Math.min.apply(null,r.trains))return;
  row2.appendChild(btn(tr.icon+' Buy '+tr.n+' '+fmt(trainCost(S,i,t)),function(){
   if(!spend(trainCost(S,i,t)))return;
   if(r.trains.length>=4)r.trains[r.trains.indexOf(Math.min.apply(null,r.trains))]=t;else r.trains.push(t);
   S.stats.trainsBought++;whistle();
   toast(tr.icon+' '+tr.n+' added to '+routeName);refreshAfterBuy();},S.cash<trainCost(S,i,t)));});
 if(r.wagons<8)row2.appendChild(btn('🚃 +Wagon '+fmt(wagonCost(S,i)),function(){
  if(!spend(wagonCost(S,i)))return;r.wagons++;coin();refreshAfterBuy();},S.cash<wagonCost(S,i)));
 if(r.platform<3)row2.appendChild(btn('🏗️ Double platform ×2 '+fmt(platformCost(S,i)),function(){
  if(!spend(platformCost(S,i)))return;r.platform++;S.rep=Math.min(100,S.rep+2);chime(660);
  toast('Platform doubled — capacity ×'+Math.pow(2,r.platform));refreshAfterBuy();},S.cash<platformCost(S,i)));
 if(r.workers<5)row2.appendChild(btn('👷 Hire worker '+fmt(workerCost(S,i)),function(){
  if(!spend(workerCost(S,i)))return;r.workers++;chime(700);refreshAfterBuy();},S.cash<workerCost(S,i)));
 if(!r.manager)row2.appendChild(btn('🤖 Robot manager '+fmt(managerCost(S,i)),function(){
  if(!spend(managerCost(S,i)))return;r.manager=true;chime(990);
  toast('🤖 Robot manager on duty — +60% and auto-run');refreshAfterBuy();},S.cash<managerCost(S,i)));
 if(!r.express){var ec=Math.round(6000*Math.pow(3.6,i)*costScale(S));
  row2.appendChild(btn('🚄 Express service '+fmt(ec),function(){
   if(!spend(ec))return;r.express=true;S.rep=Math.min(100,S.rep+3);whistle();
   toast('Express! Faster trains, +45% income');refreshAfterBuy();},S.cash<ec));}
 row2.appendChild(btn('🎟️ Price: '+['Budget','Standard','Premium'][r.price]+' (tap to change)',function(){
  r.price=(r.price+1)%3;
  if(r.price===2)S.rep=Math.max(0,S.rep-2);else if(r.price===0)S.rep=Math.min(100,S.rep+2);
  toast('Ticket price: '+['Budget (more riders, happier town)','Standard','Premium (more $/rider, rep -2)'][r.price]);
  refreshAfterBuy();}));
 var next=S.unlocked.indexOf(false);
 if(next>0&&ti===next)row2.appendChild(btn('🛤️ Build to '+TOWNS[next+1].n+' '+fmt(unlockCost(S,next)),function(){
  if(!spend(unlockCost(S,next)))return;S.unlocked[next]=true;
  if(!S.routes[next].trains.length)S.routes[next].trains=[0];
  S.rep=Math.min(100,S.rep+4);whistle();
  toast('🎉 '+TOWNS[next+1].n+' connected!');refreshAfterBuy();},S.cash<unlockCost(S,next)));
 row2.appendChild(btn('🚪 Exit station',exitInside));
}
function enterInside(door){
 inside=door;world.visible=false;interior.visible=true;camera.position.set(0,7.5,15.5);
 intRobot.visible=door.depot?S.routes[0].manager:!!(S.routes[routeIndexForTown(door.town)]||{}).manager;
 avatar.visible=false;S.stats.entered++;showStationPanel();bell();}
function exitInside(){inside=null;world.visible=true;interior.visible=false;
 avatar.visible=true;closePanel();camTarget.set(avatar.position.x,1.2,avatar.position.z);}
$('tf-travel').addEventListener('click',function(){
 var row=openPanel('<h3>🧭 Travel</h3><p>Jump to any connected town. Locked towns open as you build routes.</p><div class="row"></div>');
 TOWNS.forEach(function(t,ti){
  var open=ti===0||S.unlocked[ti-1];
  row.appendChild(btn((open?'🚉 ':'🔒 ')+t.n,function(){
   if(inside)exitInside();avatar.position.set(t.x,0.55,t.z+9);closePanel();chime(600);},!open));});
 row.appendChild(btn('🚂 Depot',function(){if(inside)exitInside();
  avatar.position.set(-78,0.55,46);closePanel();}));
 row.appendChild(btn('✖ Close',closePanel));});
$('tf-help').addEventListener('click',function(){
 var row=openPanel('<h3>? How to play</h3><p>Walk to a station door, press <strong>E</strong> or tap the prompt. '+
  'Buy trains and wagons, double platforms, hire workers and robot managers, set ticket prices, run Express services, '+
  'and build routes town by town to the Capital. Tap a train or 🎥 Follow to ride along; 📸 Share empire makes a card.<br><br>💡 <strong>The lesson:</strong> a network grows value — '+
  'every new connection makes all routes stronger (+15% network bonus each).<br>'+
  'Prestige level: '+S.prestige+' (+'+(S.prestige*25)+'% forever) · Earned all-time: '+fmt(S.stats.earned)+'</p><div class="row"></div>');
 row.appendChild(btn('⚙️ Graphics: '+Q+' (tap to switch)',function(){
  Q=Q==='high'?'medium':Q==='medium'?'low':'high';
  try{localStorage.setItem('wa_train_quality',Q);}catch(e){}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,pixelCap()));
  toast('Graphics: '+Q+(Q==='high'&&MOBILE?' (shadows need desktop High)':'')+' — full effect after reload');
  closePanel();}));
 row.appendChild(btn('⛶ Fullscreen',toggleFullscreen));
 var canPrestige=S.unlocked.filter(Boolean).length>=5;
 row.appendChild(btn('🌟 New Network (prestige +25% forever)',function(){
  if(!canPrestige){toast('Connect at least 5 routes first');return;}
  if(!confirm('Sell this network and start again? You keep +25% income forever (now +'+((S.prestige+1)*25)+'%).'))return;
  var p=S.prestige+1,earned=S.stats.earned;
  S=defaultState();S.prestige=p;S.stats.earned=earned;S.stats.prestiges=p;
  avatar.position.set(-78,0.55,40);rebuildTrains();save();updateHUD();closePanel();
  toast('🌟 New Network! Income bonus +'+(p*25)+'% forever. Prices +35% — a real challenge now.',5000);whistle();
 },!canPrestige));
 row.appendChild(btn('✖ Close',closePanel));});
function toggleFullscreen(){
 var el=wrap;
 if(document.fullscreenElement){document.exitFullscreen&&document.exitFullscreen();}
 else if(el.requestFullscreen){el.requestFullscreen().catch(function(){
  toast('Fullscreen blocked here — use the Big Screen page ⛶');});}
 else toast('Fullscreen not supported on this browser — try the Big Screen page');}
$('tf-full').addEventListener('click',toggleFullscreen);
$('tf-sound').addEventListener('click',function(){S.sound=!S.sound;
 $('tf-sound').textContent=S.sound?'🔊 Sound':'🔇 Muted';save();if(S.sound)whistle();});
$('tf-sound').textContent=S.sound?'🔊 Sound':'🔇 Muted';

/* ---------- follow camera + share card (v2) ---------- */
var followTrain=null;
function setFollow(v){followTrain=v||null;
 $('tf-follow').textContent=followTrain?'🎥 Following — tap to stop':'🎥 Follow train';
 if(followTrain)toast('🎥 Following your train — tap Follow again or walk to stop',3000);}
function toggleFollow(){
 if(followTrain){setFollow(null);return;}
 if(inside){toast('Exit the station first, then follow a train');return;}
 if(!visualTrains.length){toast('No train running yet — build a route first');return;}
 var best=visualTrains[0],bd=1e9;
 visualTrains.forEach(function(v){var d=Math.hypot(v.loco.position.x-avatar.position.x,v.loco.position.z-avatar.position.z);
  if(d<bd){bd=d;best=v;}});
 setFollow(best);whistle();}
$('tf-follow').addEventListener('click',toggleFollow);
function shareEmpire(){
 try{
  var cv=document.createElement('canvas');cv.width=1080;cv.height=1350;
  var g=cv.getContext('2d');
  var grad=g.createLinearGradient(0,0,0,1350);grad.addColorStop(0,'#10243e');grad.addColorStop(0.55,'#1f4d2e');grad.addColorStop(1,'#69a84f');
  g.fillStyle=grad;g.fillRect(0,0,1080,1350);
  g.strokeStyle='#ffd54f';g.lineWidth=14;g.strokeRect(36,36,1008,1278);
  g.textAlign='center';g.fillStyle='#fff';
  g.font='900 92px Nunito,system-ui,sans-serif';g.fillText('🚂 TRAIN FEVER',540,190);
  g.font='800 46px Nunito,system-ui,sans-serif';g.fillStyle='#ffd54f';
  g.fillText('My Railway Empire',540,272);
  var routes=S.unlocked.filter(Boolean).length;
  var towns=TOWNS.filter(function(_,i){return i===0||S.unlocked[i-1];}).length;
  var best='Steam';
  S.routes.forEach(function(r){r.trains.forEach(function(t){if(TRAINS[t].power>=(TRAINS[['Steam','Diesel','Electric','Bullet','Maglev'].indexOf(best)]||TRAINS[0]).power)best=TRAINS[t].n;});});
  var lines=[['💰 Cash',fmt(S.cash)],['🛤️ Routes',routes+' / 7'],['🏙️ Towns',towns+' / 8'],
   ['⭐ Reputation',Math.round(S.rep)],['📅 Day',''+S.day],['🚄 Best train',best],
   ['🌟 Prestige',''+S.prestige],['📈 Income',fmt(totalRate(S))+'/s']];
  g.font='800 54px Nunito,system-ui,sans-serif';
  lines.forEach(function(L,i){var y=420+i*92;
   g.fillStyle='rgba(255,255,255,.14)';g.beginPath();g.roundRect(110,y-58,860,76,20);g.fill();
   g.fillStyle='#fff';g.textAlign='left';g.fillText(L[0],150,y);
   g.textAlign='right';g.fillStyle='#ffd54f';g.fillText(L[1],930,y);g.textAlign='center';});
  g.fillStyle='#fff';g.font='900 48px Nunito,system-ui,sans-serif';
  g.fillText('wiselyarcade.com/games/train-fever',540,1235);
  g.font='700 36px Nunito,system-ui,sans-serif';g.fillStyle='#d9f2c8';
  g.fillText('Every connection makes all routes stronger',540,1290);
  cv.toBlob(function(blob){
   if(!blob){toast('Share card failed on this browser');return;}
   var file=null;try{file=new File([blob],'train-fever-empire.png',{type:'image/png'});}catch(e){}
   function downloadCard(){
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='train-fever-empire.png';document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
    toast('📸 Empire card downloaded — share it anywhere!');}
   if(file&&navigator.canShare&&navigator.canShare({files:[file]})){
    navigator.share({files:[file],title:'My Train Fever empire',text:'My railway empire on Wisely Arcade 🚂'})
     .catch(function(err){if(!err||err.name!=='AbortError')downloadCard();});
   }else downloadCard();
   coin();
  },'image/png');
 }catch(e){toast('Share card failed on this browser');}}
$('tf-share').addEventListener('click',shareEmpire);

/* ---------- weather: rain + mountain snow (v2, quality-gated) ---------- */
var weather={mode:'clear',timer:26,rain:null,snow:null};
(function(){
 function points(n,color,size,area){var geo=new THREE.BufferGeometry(),pts=[],r=rand(n);
  for(var i=0;i<n;i++)pts.push((r()-0.5)*area.x,r()*area.y,(r()-0.5)*area.z);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  var m=new THREE.PointsMaterial({color:color,size:size,transparent:true,opacity:0.75,depthWrite:false});
  var p=new THREE.Points(geo,m);p.visible=false;p.frustumCulled=false;scene.add(p);return p;}
 var rn=Q==='high'?900:Q==='medium'?450:0,sn=Q==='high'?500:Q==='medium'?260:0;
 if(rn)weather.rain=points(rn,0xbfe3ff,0.55,{x:120,y:42,z:120});
 if(sn){weather.snow=points(sn,0xffffff,0.85,{x:150,y:46,z:90});
  weather.snow.position.set(88,8,-46);}
})();
function updateWeather(dt,now){
 if(Q==='low')return;
 weather.timer-=dt;
 if(weather.timer<=0){weather.timer=34+Math.random()*30;
  var roll=Math.random();
  weather.mode=roll<0.42?'clear':roll<0.72?'rain':'snow';
  if(weather.mode==='rain'&&playing)toast('🌧️ Light rain over the network',2600);
  if(weather.mode==='snow'&&playing)toast('❄️ Snow falling in the mountains',2600);}
 var raining=weather.mode==='rain'&&weather.rain&&!inside;
 var snowing=weather.mode==='snow'&&weather.snow&&!inside;
 if(weather.rain){weather.rain.visible=!!raining;
  if(raining){weather.rain.position.set(avatar.position.x,0,avatar.position.z);
   var pa=weather.rain.geometry.attributes.position;
   for(var i=0;i<pa.count;i++){var y=pa.getY(i)-dt*34;if(y<0)y=42;pa.setY(i,y);}
   pa.needsUpdate=true;}}
 if(weather.snow){weather.snow.visible=!!snowing;
  if(snowing){var sa=weather.snow.geometry.attributes.position;
   for(var j=0;j<sa.count;j++){var yy=sa.getY(j)-dt*3.2;if(yy<0)yy=46;
    sa.setY(j,yy);sa.setX(j,sa.getX(j)+Math.sin(now*0.001+j)*dt*1.4);}
   sa.needsUpdate=true;}}
}
/* ---------- input ---------- */
var keys={},joyVec={x:0,z:0},nearDoor=null;
addEventListener('keydown',function(e){keys[e.key.toLowerCase()]=true;
 if((e.key==='e'||e.key==='E')){if(inside)exitInside();else if(nearDoor)enterInside(nearDoor);}});
addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false;});
var promptBtn=$('tf-prompt');
promptBtn.addEventListener('click',function(){if(nearDoor&&!inside)enterInside(nearDoor);});
var joy=$('tf-joy'),joyKnob=joy.querySelector('i'),joyId=null;
renderer.domElement.addEventListener('touchstart',function(e){
 var t=e.changedTouches[0];joyId=t.identifier;joy.style.display='block';
 joy.style.left=(t.clientX-62)+'px';joy.style.top=(t.clientY-62)+'px';
 joy.style.bottom='auto';joy.dataset.cx=t.clientX;joy.dataset.cy=t.clientY;e.preventDefault();},{passive:false});
addEventListener('touchmove',function(e){
 for(var i=0;i<e.changedTouches.length;i++){var t=e.changedTouches[i];
  if(t.identifier===joyId){var dx=t.clientX-joy.dataset.cx,dy=t.clientY-joy.dataset.cy;
   var m=Math.hypot(dx,dy),cap=44;if(m>cap){dx*=cap/m;dy*=cap/m;}
   joyKnob.style.transform='translate('+dx+'px,'+dy+'px)';
   joyVec.x=dx/cap;joyVec.z=dy/cap;}}},{passive:true});
addEventListener('touchend',function(e){
 for(var i=0;i<e.changedTouches.length;i++)if(e.changedTouches[i].identifier===joyId){
  joyId=null;joyVec.x=joyVec.z=0;joyKnob.style.transform='';joy.style.display='none';}});
renderer.domElement.addEventListener('contextmenu',function(e){e.preventDefault();});
/* tap / click a train to follow it (v2); small movement = tap, drag = joystick */
var tapStart=null;
renderer.domElement.addEventListener('pointerdown',function(e){tapStart={x:e.clientX,y:e.clientY,t:Date.now()};});
renderer.domElement.addEventListener('pointerup',function(e){
 if(!tapStart||inside||!playing)return;
 var moved=Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y);tapStart=null;
 if(moved>14||Date.now()-0>1e12)return;
 var rect=renderer.domElement.getBoundingClientRect();
 var nd=new THREE.Vector2(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
 var ray=new THREE.Raycaster();ray.setFromCamera(nd,camera);
 var hits=ray.intersectObjects(visualTrains.map(function(v){return v.g;}),true);
 if(hits.length){var obj=hits[0].object;
  while(obj&&visualTrains.every(function(v){return v.g!==obj;}))obj=obj.parent;
  var found=visualTrains.filter(function(v){return v.g===obj;})[0];
  if(found){if(followTrain===found)setFollow(null);else{setFollow(found);whistle();}}}});

/* ---------- HUD ---------- */
function updateHUD(){
 $('tf-cash').textContent=fmt(S.cash);
 $('tf-day').textContent='Day '+S.day+(S.prestige?' · 🌟'+S.prestige:'');
 var u=S.unlocked.filter(Boolean).length;
 $('tf-net').textContent=u+'/7 routes · '+TOWNS.filter(function(_,i){return i===0||S.unlocked[i-1];}).length+'/8 towns';
 $('tf-rep').textContent=Math.round(S.rep);
 $('tf-rate').firstChild.textContent=fmt(totalRate(S))+'/s';
 var g=goalText();$('tf-goal').innerHTML=g.main+'<small>'+g.sub+'</small>';
}
function resize(){var w=wrap.clientWidth||900;
 var h=window.TF_BIG?Math.max(320,innerHeight-(document.fullscreenElement?0:52))
  :Math.max(420,Math.min(innerHeight*0.72,620));
 if(document.fullscreenElement)h=innerHeight;
 renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener('resize',resize);
addEventListener('orientationchange',function(){setTimeout(resize,120);setTimeout(resize,420);});
document.addEventListener('fullscreenchange',function(){setTimeout(resize,80);});
resize();

/* ---------- day cycle ---------- */
var C={daySky:new THREE.Color(0x9fd0f0),duskSky:new THREE.Color(0xf2a65e),
 nightSky:new THREE.Color(0x14213d),dayFog:new THREE.Color(0xbfe0f2),
 nightFog:new THREE.Color(0x1a2745),tmp:new THREE.Color()};
function applyDayCycle(){
 var t=S.t; /* 0 dawn .25 noon .5 dusk .62 night .9 late */
 var sunA=(t-0.02)*Math.PI*1.55;
 var elev=Math.sin(sunA),dayF=Math.max(0,Math.min(1,elev*1.6+0.25));
 var duskF=Math.max(0,1-Math.abs(elev)*3.2)*(t>0.35?1:0.5);
 C.tmp.copy(C.nightSky).lerp(C.daySky,dayF).lerp(C.duskSky,duskF*0.8);
 if(weather.mode==='rain')C.tmp.lerp(new THREE.Color(0x8fa8b8),0.35);
 skyMat.color.copy(C.tmp);scene.fog.color.copy(C.nightFog).lerp(C.dayFog,dayF);
 sun.intensity=(0.25+1.85*dayF)*(weather.mode==='rain'?0.72:1);
 sun.color.setHSL(0.08+0.04*dayF,0.55+0.35*duskF,0.62+0.28*dayF);
 hemi.intensity=0.38+0.62*dayF;
 var cx=avatar.position.x,cz=avatar.position.z;
 sun.position.set(cx+Math.cos(sunA)*90,Math.max(8,elev*110),cz+45);
 sun.target.position.set(cx,0,cz);
 sunDisc.position.set(cx+Math.cos(sunA)*330,Math.max(-30,elev*300),cz-190);
 sunDisc.lookAt(camera.position);sunDisc.material.opacity=dayF;
 moon.position.set(cx-Math.cos(sunA)*320,Math.max(40,-elev*260+90),cz-200);
 moon.lookAt(camera.position);moon.material.opacity=1-dayF;
 starMat.opacity=Math.max(0,0.9-dayF*1.4);
 var night=1-dayF;
 lampGlows.forEach(function(g){g.material.opacity=0.12+night*0.75;});
 windowMat.emissive.setRGB(night*0.85,night*0.62,night*0.25);
 visualTrains.forEach(function(v){v.loco.userData.beam.intensity=night*55;});
}

/* ---------- main loop ---------- */
var playing=false,lastT=performance.now(),walkPh=0,payT=0,questT=0;
var camTarget=new THREE.Vector3(-78,1,40);
trackGroups.forEach(function(g,i){cullables.push({obj:g,x:(TOWNS[i].x+TOWNS[i+1].x)/2,z:(TOWNS[i].z+TOWNS[i+1].z)/2,r:110});});
var cullT=0;
function animate(now){
 requestAnimationFrame(animate);
 var dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
 if(document.hidden)return;
 if(playing&&!inside){
  var mx=(keys['d']||keys['arrowright']?1:0)-(keys['a']||keys['arrowleft']?1:0)+joyVec.x;
  var mz=(keys['s']||keys['arrowdown']?1:0)-(keys['w']||keys['arrowup']?1:0)+joyVec.z;
  var m=Math.hypot(mx,mz);
  if(m>0.12){if(followTrain)setFollow(null);var sp=17*dt/Math.max(1,m);
   avatar.position.x=Math.max(-112,Math.min(140,avatar.position.x+mx*sp));
   avatar.position.z=Math.max(-58,Math.min(66,avatar.position.z+mz*sp));
   avatar.rotation.y=Math.atan2(mx,mz);walkPh+=dt*11;
   var sw=Math.sin(walkPh)*0.65,u=avatar.userData;
   u.armL.rotation.x=sw;u.armR.rotation.x=-sw;u.legL.rotation.x=-sw*0.8;u.legR.rotation.x=sw*0.8;}
  nearDoor=null;var best=8.5;
  stationDoors.forEach(function(d){var dist=Math.hypot(d.x-avatar.position.x,d.z-avatar.position.z);
   if(dist<best){best=dist;nearDoor=d;}});
  if(nearDoor){promptBtn.style.display='block';
   promptBtn.textContent=nearDoor.depot?'🚪 Enter Depot (E)':'🚪 Enter '+TOWNS[nearDoor.town].n+' Station (E)';}
  else promptBtn.style.display='none';
 }
 if(playing){
  var gain=totalRate(S)*dt;S.cash+=gain;S.stats.earned+=gain;
  S.t+=dt/150;if(S.t>=1){S.t-=1;S.day++;
   var wages=S.routes.reduce(function(a,r){return a+r.workers*8+(r.manager?40:0);},0);
   if(wages>0){S.cash=Math.max(0,S.cash-wages);toast('🌅 Day '+S.day+' — wages paid '+fmt(wages));}
   else toast('🌅 Day '+S.day+' on the network');save();}
  payT+=dt;if(payT>0.5){payT=0;updateHUD();
   if(inside&&panel.style.display==='block'&&Math.random()<0.25)showStationPanel();}
  questT+=dt;if(questT>1){questT=0;
   if(S.quest<QUESTS.length&&QUESTS[S.quest].chk()){
    var q=QUESTS[S.quest++];S.cash+=q.reward;S.rep=Math.min(100,S.rep+3);
    toast('✅ Quest complete: '+q.t+'  +'+fmt(q.reward),4600);coin();whistle();save();}}
 }
 var lastDepartSnd=0;
function departSound(v){if(!playing)return;var nowMs=performance.now();
 if(nowMs-lastDepartSnd<2600)return;
 var near=followTrain===v||Math.hypot(v.loco.position.x-avatar.position.x,v.loco.position.z-avatar.position.z)<55;
 if(!near)return;lastDepartSnd=nowMs;whistle();bell();}
/* trains along curves */
 var p=new THREE.Vector3(),tan=new THREE.Vector3();
 visualTrains.forEach(function(v){
  v.u+=v.dir*v.speed*dt*(playing?1:0.35);
  if(v.u>0.985){v.u=0.985;if(v.dir>0){v.dir=-1;departSound(v);}}
  if(v.u<0.015){v.u=0.015;if(v.dir<0){v.dir=1;departSound(v);}}
  var curve=curves[v.route];
  function place(obj,du){var uu=Math.max(0.001,Math.min(0.999,v.u+v.dir*du));
   curve.getPointAt(uu,p);curve.getTangentAt(uu,tan);
   obj.position.set(p.x,p.y+(v.type===4?0.35:0),p.z);
   obj.rotation.y=Math.atan2(tan.x*v.dir,tan.z*v.dir)-Math.PI/2;}
  place(v.loco,0);
  v.wagons.forEach(function(wg,wi){place(wg,-(0.045+wi*0.042));});
  var spin=dt*9*TRAINS[v.type].speed*v.dir;
  v.loco.userData.wheels.forEach(function(w){w.rotation.y+=spin;});
  v.loco.userData.rods.forEach(function(rd){rd.position.x=-0.2+Math.cos(now*0.009)*0.34;
   rd.position.y=0.78+Math.sin(now*0.009)*0.3;});
  v.smokeT-=dt;
  if(v.smokeT<=0&&(v.type===0||v.type===1)){v.smokeT=v.type===0?0.14:0.3;
   var lp=v.loco.position;puff(lp.x,4.4,lp.z,v.type===0);}
 });
 puffs.forEach(function(pf){if(pf.life<=0)return;pf.life-=dt*0.55;
  pf.sp.position.x+=pf.vx*dt;pf.sp.position.y+=pf.vy*dt;pf.sp.position.z+=pf.vz*dt;
  var sc=(2.6-pf.life*1.6)*pf.big;pf.sp.scale.set(sc,sc,1);
  pf.sp.material.opacity=Math.max(0,pf.life*0.5);});
 clouds.forEach(function(c){c.position.x+=dt*1.1;if(c.position.x>165)c.position.x=-135;});
 people.forEach(function(pp){pp.g.position.x=pp.x0+Math.sin(now*0.0004+pp.ph)*1.6;
  pp.g.position.y=0.55+Math.abs(Math.sin(now*0.004+pp.ph))*0.06;});
 /* robot patrols first managed route town */
 var mgrRoute=S.routes.findIndex(function(r){return r.manager;});
 if(mgrRoute>=0&&!inside){robot.visible=true;var twn=TOWNS[mgrRoute];
  robot.position.set(twn.x+Math.sin(now*0.00045)*7,0.55,twn.z+5.6+Math.cos(now*0.00045)*1.4);
  robot.rotation.y=Math.cos(now*0.00045)>0?Math.PI/2:-Math.PI/2;
  if(robot.userData.bulb)robot.userData.bulb.material.color.setHex(Math.sin(now*0.008)>0?0x66e0ff:0x1a5a6e);}
 else robot.visible=false;
 cullT+=dt;if(cullT>0.5){cullT=0;cullables.forEach(function(c){
   c.obj.visible=Math.hypot(c.x-avatar.position.x,c.z-avatar.position.z)<c.r;});}
 updateWeather(dt,now);
 applyDayCycle();
 /* camera */
 if(inside){camera.position.lerp(new THREE.Vector3(0,7.5,15.5),0.08);
  camera.lookAt(0,2.6,-6);}
 else if(followTrain&&visualTrains.indexOf(followTrain)>=0){
  var lp=followTrain.loco.position;
  camTarget.lerp(new THREE.Vector3(lp.x,1.6,lp.z),0.12);
  camera.position.lerp(new THREE.Vector3(lp.x+13,13.5,lp.z+19),0.06);
  camera.lookAt(lp.x,1.6,lp.z);}
 else{var ax=avatar.position.x,az=avatar.position.z;
  camTarget.lerp(new THREE.Vector3(ax,1.2,az),0.07);
  var back=MOBILE?32:38,up=MOBILE?32:31;
  camera.position.lerp(new THREE.Vector3(camTarget.x,up,camTarget.z+back),0.07);
  camera.lookAt(camTarget.x,0.8,camTarget.z-4);}
 renderer.render(scene,camera);
}
rebuildTrains();updateHUD();requestAnimationFrame(animate);
$('tf-play').addEventListener('click',function(){
 $('tf-start').style.display='none';playing=true;whistle();
 if(offlineGain>50)toast('🌙 While you were away your trains earned '+fmt(offlineGain)+' (50% offline rate)',5600);
 else toast('🚂 Welcome! Walk to Meadow Village station and press E',4200);});
$('tf-new').addEventListener('click',function(){
 if(!confirm('Start a brand-new network? This deletes the saved one on this device.'))return;
 S=defaultState();save();rebuildTrains();updateHUD();
 avatar.position.set(-78,0.55,40);toast('New network started 🚂');});
/* test hooks */
window.__trainFever={s:S,counts:function(){return{trains:visualTrains.length,
 routes:S.unlocked.filter(Boolean).length,quality:Q,
 drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
 rate:Math.round(totalRate(S))};},
 enter:function(ti){enterInside(stationDoors[ti]);},
 exit:exitInside,
 teleport:function(x,z){avatar.position.set(x,0.55,z);},
 setTime:function(t){S.t=t;},start:function(){$('tf-play').click();},
 follow:function(){toggleFollow();return !!followTrain;},
 following:function(){return !!followTrain;},
 weather:function(m){if(m){weather.mode=m;weather.timer=999;}return weather.mode;},
 soundTest:function(){whistle();bell();coin();return !!audioCtx;},
 share:function(){shareEmpire();},
 towns:TOWNS};
})();
