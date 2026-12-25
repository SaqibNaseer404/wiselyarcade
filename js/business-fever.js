/* Business Fever — Wisely Arcade. Start small, reinvest profit, build systems.
   Every business is enterable: walk to its door, press E / tap Enter. */
(function(){
'use strict';
var DISTRICTS=[
 {id:'meadow',name:'Meadow & Market',x:-180,color:0x7ec850},
 {id:'farm',name:'Farm Lane',x:-108,color:0x9ccc65},
 {id:'food',name:'Food Street',x:-36,color:0xffb74d},
 {id:'town',name:'Town Centre',x:36,color:0x64b5f6},
 {id:'factory',name:'Factory Row',x:108,color:0xb0bec5},
 {id:'future',name:'Future Park',x:180,color:0xba68c8}];
/* id,name,icon,district,cost,rate$/s,product,inputs(supplier ids),colour,interior theme */
var RAW=[
['chick','Chick Farm','🐣','farm',120,1.6,'chicks',[],0xffe082,'pen'],
['poultry','Poultry Farm','🐔','farm',420,5,'eggs',['chick'],0xffcc80,'pen'],
['veg','Vegetable Farm','🥕','farm',1100,13,'vegetables',[],0xa5d6a7,'crop'],
['goat','Goat Farm','🐐','farm',2600,30,'goat milk',[],0xd7ccc8,'pen'],
['dairy','Dairy Farm','🐄','farm',6000,68,'milk',[],0xfff3e0,'pen'],
['honey','Honey Farm','🍯','farm',13000,145,'honey jars',['veg'],0xffd54f,'hive'],
['fish','Fish Pond','🐟','farm',28000,310,'fish',[],0x81d4fa,'pond'],
['fries','Fries Stand','🍟','food',65000,720,'fries',['veg'],0xffecb3,'kitchen'],
['burger','Burger Bar','🍔','food',140000,1550,'burgers',['poultry','veg'],0xffab91,'kitchen'],
['juice','Juice Bar','🧃','food',300000,3300,'juice',['veg'],0xaed581,'counter'],
['bakery','Bakery','🥐','food',620000,6900,'bread & cakes',['poultry','dairy'],0xd7a86e,'kitchen'],
['icecream','Ice Cream Parlour','🍦','food',1250000,14000,'ice cream',['dairy','honey'],0xf8bbd0,'counter'],
['pizza','Pizza Place','🍕','food',2500000,28200,'pizzas',['veg','dairy'],0xef9a9a,'kitchen'],
['coffee','Coffee House','☕','food',5000000,56500,'coffee',['dairy','bakery'],0xbcaaa4,'counter'],
['grocery','Grocery Store','🛒','town',9500000,108000,'groceries',['veg','poultry','dairy'],0x80cbc4,'shelves'],
['flower','Flower Shop','🌸','town',17000000,195000,'bouquets',['veg'],0xf48fb1,'shelves'],
['book','Book Shop','📚','town',30000000,345000,'books',[],0x90caf9,'shelves'],
['toyshop','Toy Shop','🧸','town',52000000,600000,'toys',['toyfac'],0xffcc80,'shelves'],
['clothstore','Clothing Store','👕','town',90000000,1040000,'clothes',['clothfac'],0xce93d8,'shelves'],
['gym','Gym','🏋️','town',155000000,1800000,'memberships',['juice'],0xa5d6a7,'gym'],
['cinema','Cinema','🎬','town',265000000,3080000,'movie tickets',['fries'],0x9fa8da,'cinema'],
['hotel','Grand Hotel','🏨','town',450000000,5250000,'hotel nights',['marble','bakery'],0xffe082,'hotel'],
['thread','Thread Factory','🧵','factory',760000000,8900000,'thread',[],0xef9a9a,'machines'],
['spoon','Spoon Factory','🥄','factory',1280000000,15100000,'spoons',[],0xcfd8dc,'machines'],
['toyfac','Toy Factory','🏭','factory',2150000000,25400000,'toys',[],0xffcc80,'machines'],
['clothfac','Clothing Factory','👗','factory',3600000000,42700000,'clothes',['thread'],0xf48fb1,'machines'],
['marble','Marble Works','🗿','factory',6000000000,71500000,'marble',[],0xeceff1,'machines'],
['recycling','Recycling Plant','♻️','factory',10000000000,120000000,'recycled goods',[],0xa5d6a7,'machines'],
['truck','Truck Depot','🚚','factory',16500000000,199000000,'deliveries',['carfac'],0x90caf9,'depot'],
['carfac','Car Factory','🚗','future',27500000000,333000000,'cars',['spoon','recycling'],0xef5350,'machines'],
['solar','Solar Plant','☀️','future',45500000000,553000000,'solar power',[],0xffd54f,'solar'],
['phone','Phone Factory','📱','future',75000000000,915000000,'phones',['solar'],0x64b5f6,'machines'],
['rocket','Rocket Factory','🚀','future',125000000000,1530000000,'rockets',['phone','solar','carfac'],0xba68c8,'rocket']];
var BIZ=RAW.map(function(r,i){return{id:r[0],name:r[1],icon:r[2],district:r[3],cost:r[4],rate:r[5],product:r[6],inputs:r[7],color:r[8],theme:r[9],order:i};});
var BYID={};BIZ.forEach(function(b){BYID[b.id]=b;});
var QUESTS=[
 {id:'q1',text:'Cut grass and sell it at the Market',reward:20,check:function(s){return s.stats.grassSold>=10;}},
 {id:'q2',text:'Save $120 and buy the Chick Farm',reward:60,check:function(s){return !!s.owned.chick;}},
 {id:'q3',text:'Own 3 businesses',reward:400,check:function(s){return ownedCount(s)>=3;}},
 {id:'q4',text:'Enter a business and collect its earnings',reward:800,check:function(s){return s.stats.collects>=1;}},
 {id:'q5',text:'Hire your first worker',reward:2500,check:function(s){return totalWorkers(s)>=1;}},
 {id:'q6',text:'Own 8 businesses (Food Street is open!)',reward:30000,check:function(s){return ownedCount(s)>=8;}},
 {id:'q7',text:'Build a supply chain: own a business AND its supplier',reward:80000,check:function(s){return BIZ.some(function(b){return s.owned[b.id]&&b.inputs.some(function(i){return s.owned[i];});});}},
 {id:'q8',text:'Own 16 businesses',reward:2000000,check:function(s){return ownedCount(s)>=16;}},
 {id:'q9',text:'Hire a manager so a business collects by itself',reward:8000000,check:function(s){return Object.keys(s.mgr).length>=1;}},
 {id:'q10',text:'Own 24 businesses',reward:300000000,check:function(s){return ownedCount(s)>=24;}},
 {id:'q11',text:'Own the Rocket Factory — you built an empire!',reward:5000000000,check:function(s){return !!s.owned.rocket;}}];
function ownedCount(s){return Object.keys(s.owned).length;}
function totalWorkers(s){var n=0;for(var k in s.workers)n+=s.workers[k];return n;}
function freshState(){return{v:2,cash:0,day:1,t:0,rep:50,bag:0,bagCap:20,sickle:1,owned:{},tier:{},workers:{},mgr:{},price:{},stock:{},annex:{},quest:0,prestige:0,marketingUntil:0,stats:{grassSold:0,collects:0,earned:0,entered:0},ach:{},sound:true};}
function chainBonus(s,b){var n=0;b.inputs.forEach(function(i){if(s.owned[i])n++;});return 1+0.5*n;}
function priceMult(s,b){var p=s.price[b.id]||1;return p===0?0.8:(p===2?1.35:1);}
function annexLevel(s,b){return (s.annex&&s.annex[b.id])||0;}
function annexMult(s,b){return Math.pow(2,annexLevel(s,b));} /* x1, x2, x4, x8 */
function costScale(s){return Math.pow(1.6,(s&&s.prestige)||0);} /* New Empire: prices +60% each */
function buyCost(s,b){return Math.round(b.cost*costScale(s));}
function annexCost(b,level,s){return Math.round(b.cost*2.2*Math.pow(2.4,level)*costScale(s||{prestige:0}));}
function rateOf(s,b){if(!s.owned[b.id])return 0;var tier=s.tier[b.id]||0,w=s.workers[b.id]||0;
 var r=b.rate*Math.pow(3,tier)*(1+0.4*w)*chainBonus(s,b)*priceMult(s,b)*annexMult(s,b);
 if(s.owned.solar&&b.district==='factory')r*=1.25;
 if(s.owned.truck)r*=1.15;
 r*=1+0.15*s.prestige;return r;}
function stockCap(s,b){return Math.max(60,rateOf(s,b)*240);}
function fmt(n){if(n<1000)return '$'+Math.floor(n);var u=['K','M','B','T'];var i=-1;while(n>=1000&&i<3){n/=1000;i++;}return '$'+(n>=100?n.toFixed(0):n.toFixed(1))+u[i];}
/* Economy proof. Empire 1 = casual greedy buyer (fair price, 12s travel/collect
   per buy). Empire 2+ = player knows the game (high price, payback<90s upgrades,
   7s per action on the spread map) with prestige prices +60% and income +15%. */
function simulate(prestige){prestige=prestige||0;var s=freshState();s.prestige=prestige;
 var opt=prestige>0,time=0,cash=0,rows=[],grassRate=4,cs=costScale(s);
 function income(){var r=grassRate;BIZ.forEach(function(x){r+=rateOf(s,x)*(opt?1.35:1);});return r;}
 function quests(){var o=ownedCount(s);
  [[o>=1,80],[o>=3,400],[o>=8,30000],[o>=16,2000000],[o>=24,300000000],[!!s.owned.rocket,5000000000]]
  .forEach(function(q,i){if(q[0]&&!s['q'+i]){s['q'+i]=1;cash+=q[1];}});}
 for(var iter=0;iter<900;iter++){quests();
  if(ownedCount(s)>=BIZ.length)break;
  var acts=[],next=BIZ.filter(function(b){return !s.owned[b.id];})[0];
  if(next)acts.push({name:'buy '+next.id,cost:buyCost(s,next),apply:function(){s.owned[next.id]=1;}});
  if(opt)BIZ.forEach(function(b){if(!s.owned[b.id])return;
   var tier=s.tier[b.id]||0,w=s.workers[b.id]||0,al=annexLevel(s,b),cand=[];
   if(tier<3)cand.push({cost:Math.round(b.cost*1.6*Math.pow(2.2,tier)*cs),
     mut:function(){s.tier[b.id]=tier+1;},undo:function(){s.tier[b.id]=tier;}});
   if(w<3)cand.push({cost:Math.round(b.cost*.35*(w+1)*cs),
     mut:function(){s.workers[b.id]=w+1;},undo:function(){s.workers[b.id]=w;}});
   if(al<3)cand.push({cost:annexCost(b,al,s),
     mut:function(){s.annex[b.id]=al+1;},undo:function(){s.annex[b.id]=al;}});
   cand.forEach(function(c){var before=income();c.mut();c.delta=income()-before;c.undo();
    c.apply=c.mut;c.payback=c.delta>0?c.cost/c.delta:1e18;acts.push(c);});});
  var buy=acts[0],a=buy;
  if(opt){var ups=acts.slice(1).filter(function(x){return x.payback<90;})
    .sort(function(x,y){return x.payback-y.payback;});
   if(ups.length&&ups[0].cost<buy.cost)a=ups[0];}
  var inc=income(),wait=Math.max(0,(a.cost-cash)/inc);
  time+=wait+(opt?7:12);cash=Math.max(0,cash+inc*wait-a.cost);a.apply();
  if(a.name)rows.push({id:a.name,totalSec:Math.round(time)});}
 return{rows:rows,totalSec:Math.round(time),businesses:BIZ.length,prestige:prestige,
  model:opt?'optimizer':'greedy'};}
if(typeof module!=='undefined'&&module.exports){module.exports={BIZ:BIZ,DISTRICTS:DISTRICTS,QUESTS:QUESTS,freshState:freshState,rateOf:rateOf,simulate:simulate,fmt:fmt,annexCost:annexCost,annexMult:annexMult,annexLevel:annexLevel,costScale:costScale,buyCost:buyCost};return;}
if(typeof document==='undefined')return;

/* ---------------- browser game ---------------- */
var root=document.getElementById('biz-root');if(!root||typeof THREE==='undefined')return;
root.innerHTML=
'<style>'+
'.bf-wrap{position:relative;border-radius:22px;overflow:hidden;background:#9fd0f0;box-shadow:0 18px 44px rgba(20,60,30,.28);font-family:Nunito,system-ui,sans-serif}'+
'.bf-wrap canvas{display:block;width:100%;height:min(72vh,620px);min-height:420px;touch-action:none}'+
'.bf-top{position:absolute;top:8px;left:8px;right:8px;display:flex;flex-wrap:wrap;gap:6px;z-index:3;pointer-events:none}'+
'.bf-top>*{pointer-events:auto}.bf-card{background:#fffdf6;border:1px solid #e8dcc0;border-radius:12px;box-shadow:0 4px 14px #0003;padding:6px 12px;font-weight:800;color:#2b2117}'+
'#bf-money{font-size:20px;color:#2f7d3a}.bf-small{font-size:12px}.bf-small small{display:block;color:#7a6a55;font-weight:700}'+
'.bf-btns{margin-left:auto;display:flex;gap:6px}.bf-btn{font:800 13px Nunito,system-ui,sans-serif;background:#fff3d1;border:1px solid #e9a81c;border-bottom-width:3px;border-radius:10px;padding:10px 14px;min-height:44px;min-width:44px;cursor:pointer;color:#2b2117;touch-action:manipulation}'+
'.bf-btn:disabled{opacity:.45;cursor:default}.bf-btn:focus-visible{outline:3px solid #2f7d3a}'+
'#bf-goal{position:absolute;left:50%;transform:translateX(-50%);top:64px;z-index:3;max-width:92%;text-align:center;font-size:13px}'+
'#bf-prompt{position:absolute;left:50%;transform:translateX(-50%);bottom:96px;z-index:4;display:none}'+
'#bf-panel{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;width:min(470px,calc(100% - 16px));max-height:56%;overflow:auto;z-index:5;padding:12px 14px;display:none}'+
'#bf-panel h2{margin:0 0 4px;font-size:18px}#bf-panel p{margin:3px 0;color:#5d4f3a;font-weight:700;font-size:13px}'+
'.bf-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}'+
'#bf-toast{position:absolute;left:50%;transform:translateX(-50%);top:118px;background:#2b2117;color:#fff;border-radius:10px;padding:8px 14px;font-weight:800;z-index:6;display:none;max-width:90%;text-align:center}'+
'#bf-joy{position:absolute;width:124px;height:124px;border-radius:50%;background:#fff4;border:2px solid #fff9;z-index:2;display:none;pointer-events:none}#bf-joy i{position:absolute;left:38px;top:38px;width:48px;height:48px;border-radius:50%;background:#fffc;display:block}'+
'#bf-start{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(28,42,26,.62);z-index:8;padding:14px}'+
'#bf-start .bf-card{max-width:460px;max-height:92%;overflow:auto;padding:20px}#bf-start h2{margin:0;font-size:34px;color:#2f7d3a}'+
'.bf-go{background:#2f7d3a;color:#fff;border-color:#1d5526;font-size:16px;padding:11px 20px}'+
'.bf-vig{position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at center,transparent 58%,rgba(20,30,15,.28) 100%)}'+
'#bf-goal{cursor:pointer}#bf-goal.bf-min{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:58%;opacity:.88}'+
'#bf-rotate{position:absolute;left:50%;transform:translateX(-50%);bottom:14px;z-index:7;display:none;align-items:center;gap:8px;font-size:13px}'+
'#bf-rotate button{font:inherit;background:none;border:none;cursor:pointer;padding:6px}'+
'.bf-wrap:fullscreen{height:100dvh;border-radius:0}.bf-wrap:fullscreen canvas{height:100dvh!important;min-height:0}'+
'@media(max-width:640px){.bf-top{gap:4px;top:6px;left:6px;right:6px}.bf-card{padding:4px 8px;border-radius:10px}'+
'#bf-money{font-size:16px}.bf-small{font-size:11px}.bf-btn{padding:8px 10px;font-size:12px}'+
'#bf-goal{top:112px;font-size:11px;padding:5px 9px;max-width:94%}#bf-toast{top:166px;font-size:13px}'+
'.bf-wrap canvas{height:66vh}#bf-prompt{bottom:110px;max-width:94%}}'+
'@media(orientation:portrait) and (max-width:640px){#bf-rotate.bf-show{display:flex}}'+
'</style>'+
'<div class="bf-wrap" id="bf-wrap"><div class="bf-vig"></div>'+
'<div class="bf-top"><div class="bf-card" id="bf-money">$0</div><div class="bf-card bf-small" id="bf-day"></div><div class="bf-card bf-small" id="bf-bag"></div><div class="bf-card bf-small" id="bf-rep"></div>'+
'<div class="bf-btns"><button class="bf-btn" id="bf-travel">🗺️ Travel</button><button class="bf-btn" id="bf-full-hud" aria-label="Fullscreen">⛶</button><button class="bf-btn" id="bf-sound" aria-label="Sound">🔊</button><button class="bf-btn" id="bf-help" aria-label="Help">❓</button></div></div>'+
'<div class="bf-card" id="bf-goal" role="status" title="Tap to shrink / expand"></div><div id="bf-toast" role="status"></div>'+
'<button class="bf-btn" id="bf-prompt"></button>'+
'<div class="bf-card" id="bf-panel"></div><div id="bf-joy"><i></i></div>'+
'<div class="bf-card" id="bf-rotate">📱 Rotate for a bigger view <button id="bf-rotate-x" aria-label="Dismiss">✖</button></div>'+
'<div id="bf-start"><div class="bf-card"><h2>🏢 Business Fever</h2>'+
'<p><b>Start with a sickle and an empty pocket. Finish with an empire that runs itself.</b></p>'+
'<p>Cut grass → buy farms → open food shops, town stores and factories → launch rockets. <b>Every business can be entered</b> — walk to its door and go inside to collect, hire, upgrade and set prices.</p>'+
'<p>🎮 <b>Move:</b> WASD / arrow keys, or drag on touch. <b>E</b> = enter / exit. <b>⛶</b> = fullscreen, <b>Shift</b> = run. 🏗️ Double every business, 🤖 hire robot managers, 🚚 watch trucks deliver. Lesson: start small, reinvest profit, build systems.</p>'+
'<button class="bf-btn bf-go" id="bf-play">▶ Start business</button> <button class="bf-btn" id="bf-reset">New game</button>'+
'</div></div></div>';
var $=function(id){return document.getElementById(id);};
var S=freshState();
try{var saved=JSON.parse(localStorage.getItem('wa_biz_save')||'null');if(saved&&saved.v===2){S=Object.assign(freshState(),saved);if(!S.annex)S.annex={};}}catch(e){}
function save(){S.lastSeen=Date.now();try{localStorage.setItem('wa_biz_save',JSON.stringify(S));}catch(e){}}
setInterval(save,5000);addEventListener('beforeunload',save);
document.addEventListener('visibilitychange',function(){if(document.hidden)save();});

/* sound: only after first interaction */
var AC=null;function beep(f,d){if(!S.sound)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();var o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f;g.gain.setValueAtTime(.08,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+(d||.15));o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+(d||.15));}catch(e){}}
function toast(msg){var t=$('bf-toast');t.textContent=msg;t.style.display='block';clearTimeout(t._h);t._h=setTimeout(function(){t.style.display='none';},3400);}

/* three setup */
var wrap=$('bf-wrap');
/* quality: auto low-end detection + manual toggle (Help). No shadow maps are
   used at all, so mobile cost is mainly pixel count — cap it hard. */
var BF_MOBILE=Math.min(innerWidth,innerHeight)<700||('ontouchstart' in window&&innerWidth<900);
var BF_Q='high';try{var q=localStorage.getItem('wa_biz_quality');
 var weak=(navigator.hardwareConcurrency||8)<=2||(navigator.deviceMemory||8)<=2;
 BF_Q=(q==='low'||q==='medium'||q==='high')?q:(BF_MOBILE?(weak?'low':'medium'):'high');}catch(e){}
var BF_LOW=BF_Q==='low',BF_MED=BF_Q==='medium';
function QN(hi,med,low){return BF_Q==='high'?hi:(BF_Q==='medium'?med:low);}
function bfPixelRatio(){return Math.min(devicePixelRatio||1,BF_LOW?1:(BF_MED?1.25:(BF_MOBILE?1.5:1.75)));}
var renderer=new THREE.WebGLRenderer({antialias:!BF_LOW,powerPreference:BF_LOW?'low-power':'high-performance'});
renderer.setPixelRatio(bfPixelRatio());
var BF_SHADOWS=BF_Q==='high'&&!BF_MOBILE; /* soft shadows: High desktop; blob shadows elsewhere */
if(BF_SHADOWS){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;}
if(THREE.ACESFilmicToneMapping!==undefined){renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;}
if(THREE.SRGBColorSpace!==undefined)renderer.outputColorSpace=THREE.SRGBColorSpace;
wrap.insertBefore(renderer.domElement,wrap.firstChild);
var scene=new THREE.Scene();scene.background=new THREE.Color(0x9fd0f0);
scene.fog=new THREE.Fog(0x9fd0f0,95,260);
var camera=new THREE.PerspectiveCamera(50,1.6,.1,650);
var sun=new THREE.DirectionalLight(0xffe9c4,2.65);sun.position.set(30,50,20);scene.add(sun);scene.add(sun.target);
if(BF_SHADOWS){sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=42;sun.shadow.camera.bottom=-42;
 sun.shadow.camera.near=5;sun.shadow.camera.far=180;sun.shadow.bias=-0.0006;}
var hemi=new THREE.HemisphereLight(0xcfe8ff,0x5d8a42,1.05);scene.add(hemi);
var MATS={};function mat(c){if(!MATS[c])MATS[c]=new THREE.MeshLambertMaterial({color:c});return MATS[c];}
var GEOS={};function geo(k,make){if(!GEOS[k])GEOS[k]=make();return GEOS[k];}
function box(w,h,d,c,x,y,z,parent){var m=new THREE.Mesh(geo('b'+w+','+h+','+d,function(){return new THREE.BoxGeometry(w,h,d);}),mat(c));m.position.set(x,y,z);(parent||scene).add(m);return m;}
function cyl(rt,rb,h,c,x,y,z,parent){var m=new THREE.Mesh(geo('c'+rt+','+rb+','+h,function(){return new THREE.CylinderGeometry(rt,rb,h,10);}),mat(c));m.position.set(x,y,z);(parent||scene).add(m);return m;}
function signSprite(lines,bg){var cv=document.createElement('canvas');cv.width=512;cv.height=160;var g=cv.getContext('2d');
 g.fillStyle=bg||'#2b2117';g.beginPath();g.roundRect(4,4,504,152,26);g.fill();g.strokeStyle='#e9a81c';g.lineWidth=8;g.stroke();
 g.fillStyle='#fff';g.textAlign='center';
 lines.forEach(function(ln,i){var size=i===0?52:38;g.font='900 '+size+'px Nunito,Arial';
  while(g.measureText(ln).width>470&&size>20){size-=4;g.font='900 '+size+'px Nunito,Arial';}
  g.fillStyle=i===0?'#fff':'#ffd54f';g.fillText(ln,256,i===0?68:122);});
 var tex=new THREE.CanvasTexture(cv);var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex}));sp.scale.set(6.6,2.05,1);return sp;}


/* ---- v3 visuals: procedural canvas textures (no external assets) ---- */
function canvasTex(size,paint,rx,ry){var cv=document.createElement('canvas');cv.width=cv.height=size;
 paint(cv.getContext('2d'),size);var t=new THREE.CanvasTexture(cv);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);
 t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():4);
 if(BF_Q==='low')t.anisotropy=1;return t;}
function speckle(g,size,cols,n,rMin,rMax){for(var i=0;i<n;i++){g.fillStyle=cols[i%cols.length];
 var r=rMin+Math.random()*(rMax-rMin);g.beginPath();
 g.ellipse(Math.random()*size,Math.random()*size,r,r*.6,Math.random()*3,0,7);g.fill();}}
var grassTex=canvasTex(256,function(g,z){g.fillStyle='#68b44a';g.fillRect(0,0,z,z);
 speckle(g,z,['#86cc62','#57963c','#b2e68c','#4c8a34','#9ad873'],60,20,66); /* big meadow patches */
 speckle(g,z,['#5da244','#93d672','#4c8a34','#a8e086','#71b954'],1200,2,8);
 g.strokeStyle='#5da244';for(var i=0;i<500;i++){var x=Math.random()*z,y=Math.random()*z;
  g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()*4-2),y-4-Math.random()*5);g.stroke();}},80,26);
var dirtTex=canvasTex(256,function(g,z){g.fillStyle='#c9a06b';g.fillRect(0,0,z,z);
 speckle(g,z,['#b98f57','#dbb47e','#a87f4c','#e6c48d'],700,2,9);},3,3);
var roadTex=canvasTex(256,function(g,z){g.fillStyle='#46525c';g.fillRect(0,0,z,z);
 speckle(g,z,['#3d4852','#525f6a','#39434d'],800,1,4);
 g.fillStyle='#f5f5f5';g.fillRect(0,8,z,7);g.fillRect(0,z-15,z,7); /* edge lines */
 g.fillStyle='#ffffff';g.fillRect(0,122,128,10);},60,1);
var stoneTex=canvasTex(256,function(g,z){g.fillStyle='#b8ab90';g.fillRect(0,0,z,z);
 for(var ry=0;ry<4;ry++)for(var rx=0;rx<4;rx++){g.fillStyle=['#c9bb9c','#a99a7c','#bfb091'][(rx+ry)%3];
  g.beginPath();g.roundRect(rx*64+4+(ry%2)*14,ry*64+4,56,56,12);g.fill();}
 speckle(g,z,['#9a8a6a','#d6c8a8'],260,1,4);},2,3);
var plazaTex=canvasTex(256,function(g,z){g.fillStyle='#d9c9a3';g.fillRect(0,0,z,z);
 for(var py=0;py<4;py++)for(var px=0;px<4;px++){g.fillStyle=(px+py)%2?'#e4d4ae':'#cdbb92';
  g.fillRect(px*64+2,py*64+2,60,60);}
 g.strokeStyle='#a68f66';g.lineWidth=3;for(var pi=0;pi<=4;pi++){g.beginPath();g.moveTo(pi*64,0);g.lineTo(pi*64,z);g.stroke();
  g.beginPath();g.moveTo(0,pi*64);g.lineTo(z,pi*64);g.stroke();}
 speckle(g,z,['#b39d72','#efe0ba'],200,1,4);},6,4);
var roofTex=canvasTex(128,function(g,z){g.fillStyle='#8d4e2a';g.fillRect(0,0,z,z);
 g.fillStyle='#7a4123';for(var y=0;y<z;y+=16)g.fillRect(0,y,z,5);
 speckle(g,z,['#9c5a33','#7a4123'],160,2,6);},3,2);
function texMat(tex,color){return new THREE.MeshLambertMaterial({map:tex,color:color||0xffffff});}
var BLOBMAT=new THREE.MeshBasicMaterial({color:0x1d3312,transparent:true,opacity:.24,depthWrite:false});
function blob(parent,x,z,rx,rz){if(BF_SHADOWS)return null;
 var m=new THREE.Mesh(new THREE.CircleGeometry(1,18),BLOBMAT);
 m.rotation.x=-Math.PI/2;m.scale.set(rx,rz,1);m.position.set(x,.045,z);parent.add(m);return m;}
var SMOKEPTS=[],BULBPTS=[],HEDGEPTS=[],BEDPTS=[];
function flat(w,d,material,x,y,z,parent){var m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material);
 m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;(parent||scene).add(m);return m;}
var ANIM=[]; /* {o,ph,kind} animated animals/props, capped */
function anim(o,kind){if(ANIM.length<220)ANIM.push({o:o,ph:Math.random()*6.28,kind:kind,y:o.position.y});}
var WINMATS=[]; /* window materials that glow at sunset */
function windowMat(){var m=new THREE.MeshLambertMaterial({color:0xb3e5fc,emissive:0x000000});WINMATS.push(m);return m;}
function animal(bodyC,headC,scale){var g=new THREE.Group();
 var body=new THREE.Mesh(geo('sph',function(){return new THREE.SphereGeometry(.42,10,8);}),mat(bodyC));
 body.scale.set(1,.82,1.25);body.position.y=.55;body.castShadow=true;g.add(body);
 var head=new THREE.Group();head.position.set(0,.78,.5);g.add(head);
 var hm=new THREE.Mesh(geo('sph',function(){return new THREE.SphereGeometry(.24,10,8);}),mat(headC));head.add(hm);
 box(.1,.1,.22,0xe9a81c,0,-.05,.28,head); /* beak/nose */
 box(.07,.16,.07,headC,-.14,.26,0,head);box(.07,.16,.07,headC,.14,.26,0,head); /* ears */
 box(.06,.06,.1,0x263238,-.11,.07,.2,head);box(.06,.06,.1,0x263238,.11,.07,.2,head); /* eyes */
 [[-.2,.3],[.2,.3],[-.2,-.32],[.2,-.32]].forEach(function(p){box(.13,.42,.13,headC,p[0],.2,p[1],g);});
 var tail=box(.09,.4,.09,headC,0,.72,-.55,g);tail.rotation.x=.6;
 if(bodyC===0xffffff&&headC===0x37474f){box(.5,.3,.6,0x37474f,.18,.78,-.1,g); /* cow spots */
  box(.4,.26,.45,0x37474f,-.24,.62,.25,g);}
 box(.34,.34,.08,0x8d6e63,0,.17,.22,g);box(.34,.34,.08,0x8d6e63,0,.17,-.28,g);
 g.scale.setScalar(scale||1);g.userData.head=head;return g;}
function fenceRun(parent,x,z,len,rotY){var g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotY||0;parent.add(g);
 var n=Math.max(2,Math.round(len/2.3));
 for(var i=0;i<=n;i++)box(.14,1,.14,0xa1887f,-len/2+len*i/n,.5,0,g);
 box(len,.12,.08,0xbcaaa4,0,.82,0,g);if(!BF_MOBILE)box(len,.12,.08,0xbcaaa4,0,.42,0,g);return g;}
function crate(parent,x,y,z,c){var g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
 box(.9,.9,.9,c||0xd7a86e,0,0,0,g);
 box(.96,.14,.96,0x8d6e63,0,.32,0,g);return g;}
function robot(){var g=new THREE.Group();
 var body=box(.72,.95,.5,0xb0bec5,0,1.05,0,g);body.castShadow=true;
 box(.5,.34,.06,0x263238,0,1.18,.27,g); /* chest screen */
 var lamp=new THREE.Mesh(geo('sph',function(){return new THREE.SphereGeometry(.09,8,8);}),
  new THREE.MeshBasicMaterial({color:0x69f0ae}));lamp.position.set(0,1.18,.32);g.add(lamp);
 box(.56,.5,.52,0xeceff1,0,1.86,0,g);
 box(.4,.16,.05,0x263238,0,1.9,.27,g); /* visor */
 var eye=new THREE.Mesh(geo('sph',function(){return new THREE.SphereGeometry(.06,8,8);}),
  new THREE.MeshBasicMaterial({color:0x40c4ff}));eye.position.set(-.1,1.9,.3);g.add(eye);
 var eye2=eye.clone();eye2.position.x=.1;g.add(eye2);
 cyl(.03,.03,.4,0x78909c,0,2.3,0,g);
 var tip=new THREE.Mesh(geo('sph',function(){return new THREE.SphereGeometry(.09,8,8);}),
  new THREE.MeshBasicMaterial({color:0xff5252}));tip.position.set(0,2.55,0);g.add(tip);
 var armL=box(.16,.8,.16,0x90a4ae,-.48,1.05,0,g),armR=box(.16,.8,.16,0x90a4ae,.48,1.05,0,g);
 var wheel=cyl(.34,.34,.24,0x37474f,0,.34,0,g);wheel.rotation.z=Math.PI/2;
 blob(g,0,0,.85,.85);
 g.userData={armL:armL,armR:armR,tip:tip,wheel:wheel};return g;}
/* particle pool: coin sparkles + dust */
var PARTS=[];(function(){for(var i=0;i<110;i++){var m=new THREE.Mesh(
 geo('coin',function(){return new THREE.CylinderGeometry(.22,.22,.06,10);}),
 new THREE.MeshBasicMaterial({color:0xffd54f,transparent:true}));
 m.visible=false;scene.add(m);PARTS.push({m:m,vx:0,vy:0,vz:0,life:0});}})();
function burst(x,y,z,n,color){var done=0;for(var i=0;i<PARTS.length&&done<(n||10);i++){var p=PARTS[i];
 if(p.life>0)continue;p.life=.9+Math.random()*.5;p.m.visible=true;p.m.material.color.set(color||0xffd54f);
 p.m.position.set(x+(Math.random()-.5)*1.4,y,z+(Math.random()-.5)*1.4);
 p.vx=(Math.random()-.5)*3;p.vy=3.4+Math.random()*2.6;p.vz=(Math.random()-.5)*3;done++;}}
function confetti(x,y,z){[0xff5252,0xffd54f,0x69f0ae,0x40c4ff,0xec407a].forEach(function(c){burst(x,y,z,7,c);});}
var POPUPS=[];
function coinPopup(x,y,z,text){var sp=signSprite([text,''],'#1d5526');sp.scale.set(4.4,1.4,1);
 sp.position.set(x,y,z);scene.add(sp);POPUPS.push({sp:sp,life:1.6});}

/* world */
var world=new THREE.Group();scene.add(world);
flat(500,150,texMat(grassTex),0,0,-14,world);
flat(500,7.4,texMat(roadTex),0,.03,10,world); /* main road */
flat(500,1.1,texMat(dirtTex,0xd8c9a8),0,.025,14.4,world); /* pavement */
flat(500,1.1,texMat(dirtTex,0xd8c9a8),0,.025,5.6,world);
box(500,.22,.4,0xcfd8dc,0,.11,6.05,world);box(500,.22,.4,0xcfd8dc,0,.11,13.95,world); /* kerbs */
flat(30,20,texMat(plazaTex),-164,.028,-17,world); /* market plaza */
flat(56,16,texMat(plazaTex),36,.02,-8,world);    /* town plaza */
DISTRICTS.forEach(function(d){for(var ci=0;ci<5;ci++) /* zebra crossings */
 flat(1.1,5.6,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85}),
  d.x-3+ci*1.5,.05,10,world);});
for(var pdi=0;pdi<QN(9,6,3);pdi++){var pud=new THREE.Mesh(new THREE.CircleGeometry(1.5+Math.random()*1.6,20),
  new THREE.MeshPhongMaterial({color:0x8fd4f2,shininess:220,transparent:true,opacity:.75}));
 pud.rotation.x=-Math.PI/2;pud.scale.y=.55;
 pud.position.set(-220+Math.random()*440,.04,pdi%2?16.8:-4-Math.random()*44);world.add(pud);}
(function(){var dummy=new THREE.Object3D(),li=0;
 var poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.12,4.4,7),mat(0x546e7a),19);
 var bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.3,10,8),
  new THREE.MeshBasicMaterial({color:0xfff9c4}),19);
 for(var lx=-216;lx<=216;lx+=24){dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);
  dummy.position.set(lx,2.2,14.6);dummy.updateMatrix();poles.setMatrixAt(li,dummy.matrix);
  dummy.position.y=4.6;dummy.updateMatrix();bulbs.setMatrixAt(li,dummy.matrix);li++;}
 world.add(poles);world.add(bulbs);
 var coneMat=new THREE.MeshBasicMaterial({color:0xffd98a,transparent:true,opacity:0,
  blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 var cones=new THREE.InstancedMesh(new THREE.ConeGeometry(2.6,4.6,12,1,true),coneMat,19);
 var haloMat=new THREE.MeshBasicMaterial({color:0xffe9a8,transparent:true,opacity:0,
  blending:THREE.AdditiveBlending,depthWrite:false});
 var halos=new THREE.InstancedMesh(new THREE.SphereGeometry(.95,10,8),haloMat,19);
 li=0;for(var lx2=-216;lx2<=216;lx2+=24){dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);
  dummy.position.set(lx2,2.35,14.6);dummy.updateMatrix();cones.setMatrixAt(li,dummy.matrix);
  dummy.position.y=4.6;dummy.updateMatrix();halos.setMatrixAt(li,dummy.matrix);li++;}
 world.add(cones);world.add(halos);window.__bfLampMats=[coneMat,haloMat];})();
DISTRICTS.forEach(function(d){if(BF_Q!=='low')flat(68,86,texMat(grassTex,d.color===0x7ec850?0xffffff:0xf2ffe8),d.x,.015,-16,world);
 box(68,.1,2.6,d.color,d.x,.05,4.6,world);
 flat(3.6,56,texMat(stoneTex),d.x,.04,-20,world);      /* avenue road -> back row */
 flat(64,3.2,texMat(stoneTex),d.x,.035,-32,world);     /* lane between the two rows */
 var s=signSprite([d.name,''], '#1d5526');s.position.set(d.x,12,-60);s.scale.set(15,4.6,1);world.add(s);});
/* border ring: mountains + hedges — world edge never shows sky void */
(function(){var dummy=new THREE.Object3D(),pts=[],i;
 for(i=0;i<46;i++)pts.push([-232+i*10.3,-66]);
 for(i=0;i<46;i++)pts.push([-232+i*10.3,34]);
 for(i=0;i<11;i++){pts.push([-238,-58+i*9]);pts.push([238,-58+i*9]);}
 var mts=new THREE.InstancedMesh(new THREE.ConeGeometry(7,13,7),mat(0x5d8a6a),pts.length);
 var caps=new THREE.InstancedMesh(new THREE.ConeGeometry(2.8,5,7),mat(0xffffff),pts.length);
 pts.forEach(function(p,i){var sc=.8+((i*37)%10)/14;
  dummy.position.set(p[0],5.4*sc,p[1]);dummy.scale.setScalar(sc);dummy.rotation.y=i*1.7;
  dummy.updateMatrix();mts.setMatrixAt(i,dummy.matrix);
  dummy.position.y=10.6*sc;dummy.updateMatrix();caps.setMatrixAt(i,dummy.matrix);});
 world.add(mts);world.add(caps);
 box(470,1.6,1.6,0x2e7d32,0,.8,-58,world);box(470,1.6,1.6,0x2e7d32,0,.8,26,world);
 box(1.6,1.6,86,0x2e7d32,-228,.8,-16,world);box(1.6,1.6,86,0x2e7d32,228,.8,-16,world);})();
/* scattered grass tufts everywhere (instanced, cheap) — ground never looks flat */
(function(){var dummy=new THREE.Object3D(),n=QN(650,420,90);
 var tufts=new THREE.InstancedMesh(new THREE.ConeGeometry(.2,1.05,6),mat(0x3d9142),n);
 for(var i=0;i<n;i++){var x=-226+Math.random()*452,z=-56+Math.random()*80;
  if(Math.abs(z-10)<5.5)z+=11;
  dummy.position.set(x,.5,z);dummy.scale.setScalar(.8+Math.random()*1.1);
  dummy.rotation.set((Math.random()-.5)*.35,Math.random()*3,0);
  dummy.updateMatrix();tufts.setMatrixAt(i,dummy.matrix);}
 world.add(tufts);})();
/* meadow grass + market */
var meadow={x:-198,z:-20};var MARKET={x:-162,z:-20};
(function(){var dummy=new THREE.Object3D();
 var tufts=new THREE.InstancedMesh(new THREE.ConeGeometry(.17,.95,6),mat(0x2f7d3a),140);
 for(var gi=0;gi<140;gi++){dummy.position.set(meadow.x-9+Math.random()*18,.45,meadow.z-8+Math.random()*16);
  dummy.scale.setScalar(.8+Math.random()*.9);dummy.rotation.set((Math.random()-.5)*.3,Math.random()*3,0);
  dummy.updateMatrix();tufts.setMatrixAt(gi,dummy.matrix);}
 world.add(tufts);})();
flat(21,19,texMat(dirtTex,0xe8f5d8),meadow.x,.02,meadow.z,world);
flat(4,30,texMat(stoneTex),-162,.035,-4,world); /* market stone path to road */
box(8,.3,6,0xd7a86e,-162,.15,-20,world);
crate(world,-158.6,.45,-16.6);crate(world,-158.6,1.35,-16.6,0xa5d6a7);crate(world,-165.4,.45,-16.6,0xffe082);
[[-165,-22.5],[-159,-22.5],[-165,-17.5],[-159,-17.5]].forEach(function(p){cyl(.12,.12,3.4,0x8d6e63,p[0],1.7,p[1],world);});
var canopy=box(9,.25,6.5,0x2f7d3a,-162,3.5,-20,world);canopy.rotation.z=.06;
var ms=signSprite(['MARKET','Sell grass here']);ms.position.set(-162,6,-20);world.add(ms);
/* trees/bushes/flowers: instanced for mobile smoothness */
(function(){var dummy=new THREE.Object3D(),i,tx,tz,sc;
 var trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.28,1.7,7),mat(0x795548),80);
 var canopies=new THREE.InstancedMesh(new THREE.ConeGeometry(1.6,3.6,8),mat(0x2e7d32),80);
 var canopies2=new THREE.InstancedMesh(new THREE.SphereGeometry(1.5,10,8),mat(0x43a047),80);
 for(i=0;i<80;i++){tx=-228+Math.random()*456;tz=i<56?-60+Math.random()*9:(18+Math.random()*7);
  sc=.8+Math.random()*.9;dummy.position.set(tx,.85*sc,tz);dummy.scale.setScalar(sc);
  dummy.rotation.y=Math.random()*3;dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
  dummy.position.y=(i%2?3.4:3.1)*sc;dummy.updateMatrix();
  (i%2?canopies:canopies2).setMatrixAt(i,dummy.matrix);
  dummy.position.y=-50;dummy.updateMatrix();(i%2?canopies2:canopies).setMatrixAt(i,dummy.matrix);}
 trunks.castShadow=canopies.castShadow=canopies2.castShadow=false;
 world.add(trunks);world.add(canopies);world.add(canopies2);
 var bushes=new THREE.InstancedMesh(new THREE.SphereGeometry(.7,9,7),mat(0x388e3c),90);
 for(i=0;i<90;i++){dummy.position.set(-224+Math.random()*448,.42,-54+Math.random()*76);
  if(Math.abs(dummy.position.z-10)<5)dummy.position.z+=9;
  dummy.scale.set(1,.7,1).multiplyScalar(.7+Math.random()*.9);dummy.rotation.y=Math.random()*3;
  dummy.updateMatrix();bushes.setMatrixAt(i,dummy.matrix);}
 world.add(bushes);
 [0xec407a,0xffd54f,0xffffff,0xba68c8].forEach(function(c){
  var fl=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,7,6),mat(c),70);
  for(i=0;i<70;i++){dummy.position.set(-224+Math.random()*448,.3,-54+Math.random()*74);
   if(Math.abs(dummy.position.z-10)<4.6)dummy.position.z+=8;
   dummy.scale.setScalar(.8+Math.random()*.8);dummy.rotation.set(0,0,0);
   dummy.updateMatrix();fl.setMatrixAt(i,dummy.matrix);}
  world.add(fl);});
})();
(function(){var dummy=new THREE.Object3D(),i;
 var ftrunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.16,.24,1.5,7),mat(0x6d4c41),26);
 var fcan=new THREE.InstancedMesh(new THREE.SphereGeometry(1.35,10,8),mat(0x558b2f),26);
 var fruit=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,7,6),mat(0xe53935),QN(130,80,0));
 var fi=0;
 for(i=0;i<26;i++){var tx=-222+Math.random()*444,tz=i<18?-58+Math.random()*8:18+Math.random()*5;
  dummy.position.set(tx,.75,tz);dummy.scale.setScalar(1);dummy.rotation.y=0;dummy.updateMatrix();
  ftrunk.setMatrixAt(i,dummy.matrix);
  dummy.position.y=2.6;dummy.updateMatrix();fcan.setMatrixAt(i,dummy.matrix);
  blob(world,tx,tz,1.8,1.8);
  for(var fj=0;fj<5&&fi<QN(130,80,0);fj++){var fa=Math.random()*6.28;
   dummy.position.set(tx+Math.cos(fa)*1.25,2.2+Math.random()*.9,tz+Math.sin(fa)*1.25);
   dummy.scale.setScalar(1);dummy.updateMatrix();fruit.setMatrixAt(fi++,dummy.matrix);}}
 while(fi<QN(130,80,0)){dummy.position.y=-60;dummy.updateMatrix();fruit.setMatrixAt(fi++,dummy.matrix);}
 world.add(ftrunk);world.add(fcan);if(BF_Q!=='low')world.add(fruit);
 var rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.55,0),mat(0x90a4ae),QN(46,30,14));
 for(i=0;i<QN(46,30,14);i++){dummy.position.set(-226+Math.random()*452,.28,-56+Math.random()*78);
  if(Math.abs(dummy.position.z-10)<5)dummy.position.z+=10;
  dummy.scale.setScalar(.5+Math.random()*1.3);dummy.rotation.set(Math.random()*3,Math.random()*3,0);
  dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);}
 world.add(rocks);})();
/* clouds + sun disc */
var CLOUDS=(function(){var dummy=new THREE.Object3D(),idx=0;
 var im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),
  new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.92}),56);
 for(var ci=0;ci<14;ci++){var cx=-240+Math.random()*480,cy=34+Math.random()*14,
   cz=-70+Math.random()*60,cs=1.6+Math.random()*1.8;
  for(var cj=0;cj<4;cj++){dummy.position.set(cx+(cj*1.7-2.4)*cs,cy+Math.random()*.5*cs,cz);
   dummy.scale.set(2.1*cs,cs,1.4*cs);dummy.rotation.set(0,0,0);dummy.updateMatrix();
   im.setMatrixAt(idx++,dummy.matrix);}}
 scene.add(im);return im;})();
var sunDisc=new THREE.Mesh(new THREE.SphereGeometry(4,16,12),
 new THREE.MeshBasicMaterial({color:0xfff59d,fog:false}));scene.add(sunDisc);
var skyDome=new THREE.Mesh(new THREE.SphereGeometry(320,18,12),new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,fog:false,
 uniforms:{top:{value:new THREE.Color(0x5fb4ec)},bot:{value:new THREE.Color(0xd8f2ff)}},
 vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform vec3 top;uniform vec3 bot;varying vec3 vP;'+
  'void main(){float h=clamp(normalize(vP).y*1.6+.18,0.0,1.0);gl_FragColor=vec4(mix(bot,top,h),1.0);}'}));
scene.add(skyDome);
var STARS=(function(){var n=QN(700,400,150),pos=new Float32Array(n*3);
 for(var i=0;i<n;i++){var a=Math.random()*6.28,e=.18+Math.random()*1.3;
  pos[i*3]=Math.cos(a)*Math.cos(e)*290;pos[i*3+1]=Math.sin(e)*290;pos[i*3+2]=Math.sin(a)*Math.cos(e)*290-60;}
 var geo2=new THREE.BufferGeometry();geo2.setAttribute('position',new THREE.BufferAttribute(pos,3));
 var pts=new THREE.Points(geo2,new THREE.PointsMaterial({color:0xffffff,size:1.7,sizeAttenuation:false,
  transparent:true,opacity:0,fog:false}));scene.add(pts);return pts;})();
var moonDisc=new THREE.Mesh(new THREE.SphereGeometry(3.2,16,12),
 new THREE.MeshBasicMaterial({color:0xf5f7fa,fog:false,transparent:true,opacity:0}));scene.add(moonDisc);
var CLOUDSHADOW=(function(){var g=new THREE.Group();
 for(var i=0;i<7;i++){var m=new THREE.Mesh(new THREE.CircleGeometry(7+Math.random()*7,18),
   new THREE.MeshBasicMaterial({color:0x2e4a22,transparent:true,opacity:.13,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.scale.y=.55;m.position.set(-220+i*66,.06,-40+Math.random()*52);g.add(m);}
 world.add(g);return g;})();
function carProp(color){var g=new THREE.Group();
 var body=box(3.4,.75,1.7,color,0,.72,0,g);body.castShadow=BF_SHADOWS;
 box(1.9,.7,1.55,0xb3e5fc,-.15,1.38,0,g);
 [[-1.15,.85],[1.15,.85],[-1.15,-.85],[1.15,-.85]].forEach(function(p){
  var w=cyl(.4,.4,.28,0x263238,p[0],.4,p[1],g);w.rotation.x=Math.PI/2;});
 blob(g,0,0,2.1,1.25);return g;}
[0xef5350,0x42a5f5,0xffca28,0x66bb6a,0xab47bc,0xff7043,0x26a69a,0xec407a].slice(0,QN(8,5,2))
 .forEach(function(c,i){var car=carProp(c);
  car.position.set(-205+i*54+(i%3)*5,0,i%2?16.9:3.1);if(i%2)car.rotation.y=Math.PI;world.add(car);});
for(var bki=0;bki<QN(6,4,0);bki++){var bike=new THREE.Group();
 [[-.55],[.55]].forEach(function(p){var w=new THREE.Mesh(
   new THREE.TorusGeometry(.34,.05,6,14),mat(0x37474f));w.position.set(p[0],.34,0);bike.add(w);});
 var frame=box(1.05,.08,.08,[0xe53935,0x1e88e5,0x43a047][bki%3],0,.62,0,bike);frame.rotation.z=.18;
 box(.08,.55,.08,0x37474f,.52,.75,0,bike);
 bike.position.set(-190+bki*58,0,bki%2?15.1:4.9);world.add(bike);}
/* buildings: 2 rows per district */
var doors={}; /* id -> {x,z,biz,sign} */
var perDistrict={};
BIZ.forEach(function(b){perDistrict[b.district]=(perDistrict[b.district]||0)+1;});
var slot={};
BIZ.forEach(function(b){
 var d=DISTRICTS.filter(function(x){return x.id===b.district;})[0];
 var n=perDistrict[b.district],i=slot[b.district]=(slot[b.district]||0)+1;
 var cols=Math.ceil(n/2),col=(i-1)%cols,row=Math.floor((i-1)/cols);
 var x=d.x+(col-(cols-1)/2)*17, z=row===0?-18:-46;
 var g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 flat(15,18,texMat(dirtTex,0xf0e2c4),0,.03,3.5,g); /* reserved plot incl. annex yard */
 var walls=box(8,4.6,6.5,b.color,0,2.3,0,g);walls.castShadow=BF_SHADOWS;walls.receiveShadow=true;
 box(8.5,.5,7,0x8d6e63,0,.25,0,g);                 /* foundation */
 box(8.6,.32,7.1,0xffffff,0,4.72,0,g);             /* roof trim / eaves */
 var ROOFCOL={farm:0xc96a4a,food:0xe08a3c,town:0x7a9cc6,factory:0x9aa5ad,future:0xa678c9,meadow:0x8fbf6a};
 var roof=new THREE.Mesh(new THREE.ConeGeometry(6.4,2.6,4),texMat(roofTex,ROOFCOL[b.district]||0xffffff));roof.position.y=6.05;roof.rotation.y=Math.PI/4;roof.scale.z=.78;roof.castShadow=BF_SHADOWS;g.add(roof);
 if(!BF_MOBILE)box(.7,1.5,.7,0xbcaaa4,2.6,6.1,-1,g); /* chimney */
 box(1.7,3,.25,0x4e342e,0,1.5,3.35,g);            /* door */
 if(!BF_MOBILE){box(2,.22,.35,0xffd54f,0,3.15,3.4,g); /* door lintel */
  cyl(.09,.09,.09,0xffd54f,.55,1.5,3.55,g);}
 var wm=windowMat();
 [[-2.4,2.8],[2.4,2.8]].forEach(function(p){
  if(!BF_MOBILE)box(1.8,1.55,.12,0xffffff,p[0],p[1],3.28,g);
  var win=new THREE.Mesh(new THREE.BoxGeometry(1.55,1.3,.14),wm);
  win.position.set(p[0],p[1],3.32);g.add(win);
  if(!BF_MOBILE)box(.09,1.3,.16,0xffffff,p[0],p[1],3.34,g);});
 var awn=box(4.6,.16,1.7,d.color,0,3.55,4.05,g);awn.rotation.x=.28; /* awning */
 box(3.4,.18,2.2,0xffffff,0,.09,4.4,g);           /* doorstep */
 flat(2.6,10,texMat(stoneTex),0,.045,8.5,g);       /* stone path through yard */
 blob(g,0,1,5.6,4.6);
 HEDGEPTS.push([x-6.4,z+6],[x+6.4,z+6]);
 BEDPTS.push([x-3.4,z+4.8],[x+3.4,z+4.8]);
 /* distinct silhouettes per type */
 if(b.district==='farm'){ /* gambrel barn + white X door + silo */
  var gb=box(6.4,1.1,5.2,b.color,0,5.15,0,g);gb.rotation.z=0;
  box(2.2,2.7,.18,0xffffff,0,1.45,3.42,g);
  var x1=box(2.6,.2,.1,0xc62828,0,1.45,3.54,g);x1.rotation.z=.9;
  var x2=box(2.6,.2,.1,0xc62828,0,1.45,3.54,g);x2.rotation.z=-.9;
  if(b.id==='dairy'||b.id==='goat'||b.id==='poultry'){
   cyl(1,1,5.6,0xcfd8dc,-5.6,2.8,-1.6,g);
   var cap=new THREE.Mesh(new THREE.ConeGeometry(1.25,1.1,10),mat(0x90a4ae));
   cap.position.set(-5.6,6.15,-1.6);g.add(cap);}
  var sack=new THREE.Mesh(geo('sph',function(){return new THREE.SphereGeometry(.42,10,8);}),mat(0xd7b98a));
  sack.scale.set(1,.78,1);sack.position.set(4.7,.34,4.4);g.add(sack);}
 if(b.district==='food'||b.district==='town'){ /* sign board + striped awning */
  box(5.6,1,.24,0x2b2117,0,4.05,3.45,g);
  for(var si=0;si<QN(7,5,0);si++)BULBPTS.push([x-2.4+si*(4.8/Math.max(1,QN(7,5,0)-1)),z+3.62,4.62]);
  for(var ai4=0;ai4<5;ai4++){var seg=box(.95,.14,1.75,ai4%2?0xffffff:d.color,-1.9+ai4*.95,3.62,4.08,g);
   seg.rotation.x=.28;}}
 if(b.id==='cinema'){box(7.6,1.5,1.6,0xc62828,0,3.9,3.9,g); /* marquee */
  for(var mi=0;mi<QN(11,7,0);mi++)BULBPTS.push([x-3.4+mi*(6.8/Math.max(1,QN(11,7,0)-1)),z+4.75,4.68]);
  box(1.7,2.5,.16,0xffd54f,-3.1,1.7,3.42,g);box(1.7,2.5,.16,0x90caf9,3.1,1.7,3.42,g);}
 if(b.id==='hotel'){var tower=box(6.6,5.4,5.4,0xfff3e0,0,7.3,-.3,g);tower.castShadow=BF_SHADOWS;
  var hroof=new THREE.Mesh(new THREE.ConeGeometry(5.2,2,4),texMat(roofTex,0x7a9cc6));
  hroof.position.set(0,10.9,-.3);hroof.rotation.y=Math.PI/4;hroof.scale.z=.8;g.add(hroof);
  for(var hf=0;hf<3;hf++){box(6.9,.18,1,0x8d6e63,0,5.6+hf*1.7,2.85,g); /* balconies */
   for(var hw=0;hw<3;hw++){var hwin=new THREE.Mesh(new THREE.BoxGeometry(1.05,1.15,.14),wm);
    hwin.position.set(-2+hw*2,6.35+hf*1.7,2.42);g.add(hwin);}}}
 if(b.district==='factory'){ /* sawtooth roof + tall chimney + smoke */
  for(var swi=0;swi<3;swi++){var tooth=box(2.4,1.3,5.6,0x90a4ae,-2.7+swi*2.7,5.3,0,g);tooth.rotation.z=.32;}
  cyl(.55,.75,6.4,0xb0bec5,3.1,7.6,-1.8,g);cyl(.68,.68,.5,0xc62828,3.1,10.6,-1.8,g);
  SMOKEPTS.push([x+3.1,10.9,z-1.8]);
  cyl(.8,.8,2.2,0x78909c,-4.9,1.1,2.6,g);} /* tank */
 if(b.id==='rocket'){ /* gantry + rocket outside */
  [[-2.2],[2.2]].forEach(function(p){box(.32,11,.32,0x78909c,p[0]+4.6,5.5,-2.6,g);
   box(.32,11,.32,0x78909c,p[0]+4.6,5.5,-.4,g);});
  for(var gi2=0;gi2<5;gi2++)box(4.8,.26,.26,0x90a4ae,4.6,1.6+gi2*2.2,-1.5,g);
  cyl(1.05,1.3,8,0xeceff1,4.6,4.6,-1.5,g);
  var rn=new THREE.Mesh(new THREE.ConeGeometry(1.05,2.2,12),mat(0xc62828));
  rn.position.set(4.6,9.7,-1.5);g.add(rn);
  box(.24,1.8,1.1,0xc62828,3.3,1.2,-1.5,g);box(.24,1.8,1.1,0xc62828,5.9,1.2,-1.5,g);}
 if(b.id==='solar'){for(var spi=0;spi<3;spi++){var sp2=box(3,.16,2.2,0x1565c0,-4.4+spi*0,1.5,5.9-spi*0,g);
   sp2.position.x=-4.6;sp2.position.z=3.4+spi*2.4;sp2.rotation.x=-.5;}}
 if(b.id==='truck'){for(var tsi=0;tsi<4;tsi++)box(5.6,.5,.16,tsi%2?0xffd54f:0x37474f,0,.8+tsi*.75,3.42,g);}
 if(b.id==='book'){var bk=box(1.5,2.1,.5,0x1e88e5,4.8,1.05,4.2,g);bk.rotation.y=-.4;
  box(1.3,1.9,.56,0xffffff,4.8,1.05,4.2,g).rotation.y=-.4;}
 if(b.id==='gym'){cyl(.5,.5,.3,0x263238,-4.8,.5,4.3,g).rotation.x=Math.PI/2;
  cyl(.5,.5,.3,0x263238,-3.7,.5,4.3,g).rotation.x=Math.PI/2;
  var bar=cyl(.07,.07,1.5,0x78909c,-4.25,.5,4.3,g);bar.rotation.z=Math.PI/2;}
 if(!BF_MOBILE){crate(g,-4.9,.45,3.4);crate(g,4.9,.45,3.2,0xa5d6a7);
  cyl(.42,.48,1,0x8d6e63,4.9,.5,1.6,g);}          /* crates + barrel */
 if(b.district==='farm'){fenceRun(g,-3.4,6.4,3.6,0);fenceRun(g,3.4,6.4,3.6,0);
  fenceRun(g,-5.1,4.2,4.4,Math.PI/2);fenceRun(g,5.1,4.2,4.4,Math.PI/2);}
 if(b.id==='fish'){var pond=new THREE.Mesh(new THREE.CircleGeometry(3,22),
   new THREE.MeshPhongMaterial({color:0x29b6f6,shininess:140,transparent:true,opacity:.88}));
  pond.rotation.x=-Math.PI/2;pond.position.set(0,.07,7.6);g.add(pond);anim(pond,'pond');
  var duck=animal(0xffffff,0xffd54f,.62);duck.position.set(-1.2,.12,7.2);g.add(duck);anim(duck,'duck');
  var rip=new THREE.Mesh(new THREE.RingGeometry(.5,.62,22),
   new THREE.MeshBasicMaterial({color:0xe1f5fe,transparent:true,opacity:.7,side:THREE.DoubleSide}));
  rip.rotation.x=-Math.PI/2;rip.position.set(.9,.1,8.1);g.add(rip);anim(rip,'ripple');
  var fishM=new THREE.Mesh(new THREE.ConeGeometry(.22,.85,7),mat(0xff8a65));
  fishM.position.set(1.4,.1,7);g.add(fishM);anim(fishM,'fish');}
 if(b.theme==='pen'){var cols={chick:[0xfff59d,0xffd54f],poultry:[0xffffff,0xe53935],
   goat:[0xeceff1,0x8d6e63],dairy:[0xffffff,0x37474f]};
  var cc=cols[b.id]||[0xffffff,0xffd54f];
  for(var ai=0;ai<QN(4,3,2);ai++){var an=animal(cc[0],cc[1],b.id==='dairy'?1.5:(b.id==='goat'?1.15:.8));
   an.position.set(-3.6+ai*2.3,0,5.6+(ai%2)*1.8);an.rotation.y=Math.random()*3;g.add(an);
   anim(an,b.id==='chick'||b.id==='poultry'?'peck':'graze');}}
 if(b.theme==='crop'){for(var cri=0;cri<6;cri++){var cr=new THREE.Mesh(
   new THREE.ConeGeometry(.55,1.5,7),mat(0x43a047));
   cr.position.set(-3.8+(cri%3)*3.8,.75,5.6+Math.floor(cri/3)*2);g.add(cr);anim(cr,'sway');}}
 if(b.theme==='hive'){for(var hi=0;hi<3;hi++){cyl(.75,.9,1.2,0xffd54f,-3+hi*3,.6,6,g);
   cyl(.85,.85,.22,0x8d6e63,-3+hi*3,1.3,6,g);}}
 var sign=signSprite([b.icon+' '+b.name,fmt(buyCost(S,b))]);sign.position.set(0,8.2,0);g.add(sign);
 doors[b.id]={x:x,z:z+5.2,bx:x,bz:z,biz:b,sign:sign,group:g};
});
(function(){var dummy=new THREE.Object3D();
 var hedges=new THREE.InstancedMesh(new THREE.SphereGeometry(.85,9,7),mat(0x2e7d32),HEDGEPTS.length);
 HEDGEPTS.forEach(function(p,i){dummy.position.set(p[0],.55,p[1]);dummy.scale.set(1.25,.8,1);
  dummy.rotation.y=i;dummy.updateMatrix();hedges.setMatrixAt(i,dummy.matrix);});
 world.add(hedges);
 var soil=new THREE.InstancedMesh(new THREE.BoxGeometry(1.9,.34,.8),mat(0x5d4037),BEDPTS.length);
 BEDPTS.forEach(function(p,i){dummy.position.set(p[0],.17,p[1]);dummy.scale.setScalar(1);
  dummy.rotation.y=0;dummy.updateMatrix();soil.setMatrixAt(i,dummy.matrix);});
 world.add(soil);
 var blooms=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,7,6),
  new THREE.MeshLambertMaterial({color:0xffffff}),BEDPTS.length*QN(6,4,2));
 var bcols=[0xec407a,0xffd54f,0xffffff,0xba68c8,0xff7043],bi=0;
 BEDPTS.forEach(function(p,i){for(var j=0;j<QN(6,4,2);j++){
  dummy.position.set(p[0]-.75+j*(1.5/Math.max(1,QN(6,4,2)-1)),.52,p[1]+((j%2)-.5)*.4);
  dummy.scale.setScalar(1);dummy.rotation.y=0;dummy.updateMatrix();
  blooms.setMatrixAt(bi,dummy.matrix);
  blooms.setColorAt(bi,new THREE.Color(bcols[(i+j)%bcols.length]));bi++;}});
 if(blooms.instanceColor)blooms.instanceColor.needsUpdate=true;
 world.add(blooms);
 if(BULBPTS.length){var bulbMat=new THREE.MeshBasicMaterial({color:0xffe9a8});
  var bulbs2=new THREE.InstancedMesh(new THREE.SphereGeometry(.13,7,6),bulbMat,BULBPTS.length);
  BULBPTS.forEach(function(p,i){dummy.position.set(p[0],p[2],p[1]);dummy.scale.setScalar(1);
   dummy.rotation.y=0;dummy.updateMatrix();bulbs2.setMatrixAt(i,dummy.matrix);});
  world.add(bulbs2);window.__bfBulbMat=bulbMat;}})();
function refreshSigns(){BIZ.forEach(function(b){var d=doors[b.id];var owned=!!S.owned[b.id];
 var ns=signSprite([b.icon+' '+b.name,owned?'★ YOURS — enter!':fmt(buyCost(S,b))],owned?'#1d5526':'#2b2117');
 ns.position.copy(d.sign.position);d.group.remove(d.sign);d.group.add(ns);d.sign=ns;
 if(owned)SIGNPOPS.push({sp:ns,t:0});});}
var SIGNPOPS=[];


/* ---- v3: Double-it annex, robot managers, conveyors, delivery trucks ---- */
var ANNEX={},ROBOTS={},CONVEYORS={};
function buildAnnex(b){var d=doors[b.id];if(!d)return;
 if(ANNEX[b.id]){d.group.remove(ANNEX[b.id]);delete ANNEX[b.id];}
 var lvl=annexLevel(S,b);if(!S.owned[b.id]||lvl<1)return;
 var g=new THREE.Group();g.position.set(0,0,10.4);d.group.add(g);ANNEX[b.id]=g;
 flat(13.4,6,texMat(dirtTex,0xe6f2cf),0,.035,0,g); /* doubled surrounding space */
 fenceRun(g,0,3,13.2,0);fenceRun(g,-6.6,0,6,Math.PI/2);fenceRun(g,6.6,0,6,Math.PI/2);
 /* second building / shed beside the yard */
 var shed=box(4.4,3.2,3.6,b.color,4.5,1.6,-.6,g);shed.castShadow=BF_SHADOWS;
 var sroof=new THREE.Mesh(new THREE.ConeGeometry(3.6,1.8,4),texMat(roofTex,0xd98a5a));
 sroof.position.set(4.5,4.1,-.6);sroof.rotation.y=Math.PI/4;sroof.scale.z=.8;g.add(sroof);
 box(1.2,2.2,.2,0x4e342e,4.5,1.1,1.25,g);
 var wm2=windowMat();var sw=new THREE.Mesh(new THREE.BoxGeometry(1.1,1,.14),wm2);
 sw.position.set(3.2,2,1.25);g.add(sw);
 if(lvl>=2){var shed2=box(3.6,2.7,3.2,b.color,-4.7,1.35,-.8,g);shed2.castShadow=BF_SHADOWS;
  var sr2=new THREE.Mesh(new THREE.ConeGeometry(3,1.5,4),texMat(roofTex,0xd98a5a));
  sr2.position.set(-4.7,3.45,-.8);sr2.rotation.y=Math.PI/4;sr2.scale.z=.8;g.add(sr2);}
 if(lvl>=3){crate(g,-1.2,.45,1.9);crate(g,-1.2,1.35,1.9,0xffe082);crate(g,.1,.45,1.9,0xa5d6a7);
  cyl(.42,.48,1,0x8d6e63,1.3,.5,1.9,g);}
 /* more animals / crops / props with size */
 var n=Math.min(BF_MOBILE?5:9,3+lvl*2),i;
 if(b.theme==='pen'){var cols={chick:[0xfff59d,0xffd54f],poultry:[0xffffff,0xe53935],
   goat:[0xeceff1,0x8d6e63],dairy:[0xffffff,0x37474f]};var cc=cols[b.id]||[0xffffff,0xffd54f];
  for(i=0;i<n;i++){var an=animal(cc[0],cc[1],b.id==='dairy'?1.5:(b.id==='goat'?1.15:.8));
   an.position.set(-5.4+(i%5)*2.2,0,.4+Math.floor(i/5)*1.9);an.rotation.y=Math.random()*3;
   g.add(an);anim(an,b.id==='chick'||b.id==='poultry'?'peck':'graze');}}
 else if(b.theme==='crop'||b.theme==='hive'){for(i=0;i<n;i++){
   if(b.theme==='crop'){var cr=new THREE.Mesh(new THREE.ConeGeometry(.6,1.6,7),mat(0x43a047));
    cr.position.set(-5.4+(i%5)*2.2,.8,.4+Math.floor(i/5)*1.9);g.add(cr);anim(cr,'sway');}
   else cyl(.7,.85,1.15,0xffd54f,-5.4+(i%5)*2.2,.58,.4+Math.floor(i/5)*1.9,g);}}
 else if(b.theme==='pond'){var pond=new THREE.Mesh(new THREE.CircleGeometry(2.6,22),
   new THREE.MeshPhongMaterial({color:0x29b6f6,shininess:140,transparent:true,opacity:.88}));
  pond.rotation.x=-Math.PI/2;pond.position.set(-2.4,.07,.6);g.add(pond);anim(pond,'pond');}
 else{for(i=0;i<n;i++)crate(g,-5.6+(i%5)*2,.45,.6+Math.floor(i/5)*1.7,
   [0xd7a86e,0xa5d6a7,0xffe082,0x90caf9][i%4]);}
 var tag=signSprite(['🏗️ Size ×'+annexMult(S,b),'Doubled!'],'#1d5526');
 tag.scale.set(4.6,1.45,1);tag.position.set(0,5.6,1.5);g.add(tag);}
function buildAutomation(b){var d=doors[b.id];if(!d)return;
 if(ROBOTS[b.id]){d.group.remove(ROBOTS[b.id]);delete ROBOTS[b.id];}
 if(CONVEYORS[b.id]){d.group.remove(CONVEYORS[b.id]);delete CONVEYORS[b.id];}
 if(!S.owned[b.id]||!S.mgr[b.id])return;
 /* robot manager patrolling the yard */
 var r=robot();r.position.set(-3.4,0,5.4);d.group.add(r);
 ROBOTS[b.id]={o:r,ph:Math.random()*6.28,x0:-3.4,x1:3.4,z:5.4};
 /* rolling machine / conveyor in front: goods roll toward the road */
 var g=new THREE.Group();g.position.set(3.6,0,6.2);g.rotation.y=.12;d.group.add(g);
 var belt=box(1.3,.22,5.6,0x37474f,0,.95,0,g);belt.rotation.x=.1;
 box(.16,.95,5.6,0x78909c,-.72,.48,0,g);box(.16,.95,5.6,0x78909c,.72,.48,0,g);
 var rollers=[];
 for(var i=0;i<(BF_MOBILE?4:6);i++){var ro=cyl(.17,.17,1.25,0xb0bec5,0,1.02,-2.3+i*(BF_MOBILE?1.4:.92),g);
  ro.rotation.z=Math.PI/2;rollers.push(ro);}
 var drum=cyl(.85,.85,1.5,0xe9a81c,0,.95,-3.1,g);drum.rotation.z=Math.PI/2; /* rolling machine */
 var goods=crate(g,0,1.55,-2.2,0xffe082);
 var goods2=box(.8,.8,.8,0xa5d6a7,0,1.5,.4,g);
 CONVEYORS[b.id]={o:g,rollers:rollers,drum:drum,goods:[goods,goods2]};}
function refreshWorldExtras(){BIZ.forEach(function(b){buildAnnex(b);buildAutomation(b);});}
/* delivery trucks on the road loop */
function makeTruck(color){var g=new THREE.Group();
 var cargo=box(3.6,2.2,2.1,0xffffff,-.7,1.75,0,g);cargo.castShadow=BF_SHADOWS;
 box(3.7,.35,2.2,color,-.7,2.95,0,g);
 var cab=box(1.7,1.7,2,color,2,1.35,0,g);cab.castShadow=BF_SHADOWS;
 box(.14,.8,1.7,0xb3e5fc,2.88,1.7,0,g);
 var wheels=[];
 [[-1.9,1.05],[-1.9,-1.05],[1.9,1.05],[1.9,-1.05]].forEach(function(p){
  var w=cyl(.52,.52,.34,0x263238,p[0],.52,p[1],g);w.rotation.x=Math.PI/2;wheels.push(w);});
 var load=box(1.4,1.2,1.6,0xd7a86e,-.7,3.55,0,g);load.visible=false;
 blob(g,-.2,0,3.4,1.7);
 g.userData={wheels:wheels,load:load};
 g.position.set(-162,0,15.8);g.rotation.y=0;world.add(g);return g;}
var TRUCKS=[];
for(var tki=0;tki<3;tki++)TRUCKS.push({o:makeTruck([0x42a5f5,0xe9a81c,0x66bb6a][tki]),
 state:'parked',t:tki*4,target:null,x:-162,dir:1,wait:0});
function automatedBiz(){return BIZ.filter(function(b){return S.owned[b.id]&&S.mgr[b.id];});}
function truckCount(){var n=automatedBiz().length;if(!n)return 0;
 return Math.min(3,1+(S.owned.truck?1:0)+(n>=8?1:0));}
function updateTrucks(dt,now){var auto=automatedBiz(),active=truckCount();
 TRUCKS.forEach(function(tr,idx){var o=tr.o;
  if(idx>=active){ /* one parked pickup by the market, rest hidden */
   if(active===0&&idx===0){o.visible=true;o.position.set(-154,0,16.4);o.rotation.y=0;}
   else o.visible=false;return;}
  o.visible=true;
  tr.t-=dt;
  if(tr.state==='parked'||tr.state==='idle'){
   if(tr.t<=0&&auto.length){tr.target=auto[Math.floor(Math.random()*auto.length)];
    tr.state='toBiz';}
   return;}
  var destX,laneZ;
  if(tr.state==='toBiz'){destX=doors[tr.target.id].bx;laneZ=7.9;}
  else{ /* deliver: nearest owned food business, else Market */
   var food=BIZ.filter(function(b){return S.owned[b.id]&&b.district==='food';})[0];
   destX=food?doors[food.id].bx:MARKET.x;laneZ=12.1;}
  var dx=destX-o.position.x;
  o.position.z+=(laneZ-o.position.z)*Math.min(1,dt*2);
  if(Math.abs(dx)<.7){tr.wait+=dt;o.rotation.y=dx>=0?0:Math.PI;
   if(tr.wait>1.3){tr.wait=0;
    if(tr.state==='toBiz'){o.userData.load.visible=true;tr.state='deliver';
     burst(o.position.x,2.6,o.position.z,6,0xa5d6a7);}
    else{o.userData.load.visible=false;tr.state='idle';tr.t=2+Math.random()*4;
     var amt=Math.max(10,rateOf(S,tr.target)*18);
     coinPopup(o.position.x,4.6,o.position.z,'🚚 +'+fmt(amt));
     burst(o.position.x,3,o.position.z,12,0xffd54f);beep(1318,.12);}}
   return;}
  var dir=dx>0?1:-1,speed=17;
  o.position.x+=dir*speed*dt;o.rotation.y=dir>0?0:Math.PI;
  o.position.y=Math.abs(Math.sin(now*.02+idx))*0.04;
  o.userData.wheels.forEach(function(w){w.rotation.y+=dir*dt*9;});
  if(BF_Q!=='low'&&Math.random()<dt*9)burst(o.position.x-dir*3,1,o.position.z,1,0xb3e5fc);});}

/* player */
function person(shirt,hat){var g=new THREE.Group();
 box(.62,.85,.4,shirt,0,1.05,0,g);box(.5,.5,.5,0xffcc99,0,1.78,0,g);
 cyl(.42,.46,.16,hat||0xe9a81c,0,2.1,0,g);
 box(.07,.07,.05,0x263238,-.12,1.82,.26,g);box(.07,.07,.05,0x263238,.12,1.82,.26,g);
 var armL=box(.18,.68,.2,shirt,-.42,1.02,0,g),armR=box(.18,.68,.2,shirt,.42,1.02,0,g);
 box(.24,.65,.3,0x37474f,-.17,.33,0,g);box(.24,.65,.3,0x37474f,.17,.33,0,g);
 g.userData.armL=armL;g.userData.armR=armR;return g;}
var player=person(0xe65100);player.position.set(-180,0,-6);scene.add(player);
box(.52,.72,.3,0x2f7d3a,0,1.12,-.36,player); /* backpack */
box(.56,.2,.34,0xe9a81c,0,1.52,-.36,player);
var tool=new THREE.Group();tool.position.set(.5,.78,.14);player.add(tool);
var th=cyl(.045,.045,.85,0x8d6e63,0,-.3,0,tool);th.rotation.z=.5;
var blade=new THREE.Mesh(new THREE.TorusGeometry(.34,.05,6,12,Math.PI*1.1),
 new THREE.MeshLambertMaterial({color:0xcfd8dc}));blade.position.set(.28,-.62,0);
 blade.rotation.z=2.4;tool.add(blade);
blob(player,0,0,.75,.75);
player.traverse(function(m){if(m.isMesh)m.castShadow=BF_SHADOWS;});
var arrow=new THREE.Mesh(new THREE.ConeGeometry(.7,1.8,4),mat(0xff5722));
arrow.rotation.x=Math.PI/2;scene.add(arrow);

var WALKERS=[];
for(var wi=0;wi<QN(10,6,3);wi++){var wp2=person([0x42a5f5,0xec407a,0x66bb6a,0xffca28,0xab47bc][wi%5],
  wi%2?0xffffff:0xe9a81c);
 wp2.position.set(-210+wi*44,0,wi%2?14.5:5.5);world.add(wp2);
 WALKERS.push({o:wp2,dir:wi%2?-1:1,sp:2.2+Math.random()*1.6,ph:Math.random()*6});}
var BUTTERFLIES=[];
for(var bfi=0;bfi<QN(12,7,0);bfi++){var bf=new THREE.Group();
 var wm3=new THREE.MeshBasicMaterial({color:[0xec407a,0xffd54f,0x64b5f6,0xba68c8][bfi%4],
  side:THREE.DoubleSide});
 var w1=new THREE.Mesh(new THREE.PlaneGeometry(.34,.26),wm3);w1.position.x=-.17;bf.add(w1);
 var w2=new THREE.Mesh(new THREE.PlaneGeometry(.34,.26),wm3);w2.position.x=.17;bf.add(w2);
 bf.position.set(-205+bfi*36,1.6,-8-(bfi%4)*9);world.add(bf);
 BUTTERFLIES.push({o:bf,w1:w1,w2:w2,ph:Math.random()*6,cx:bf.position.x,cz:bf.position.z});}
var BIRDS=[];
for(var bdi=0;bdi<QN(8,5,0);bdi++){var bd=new THREE.Group();
 var bw1=box(.9,.06,.22,0x37474f,-.45,0,0,bd),bw2=box(.9,.06,.22,0x37474f,.45,0,0,bd);
 bd.position.set(-250+bdi*62,30+(bdi%3)*4,-60-(bdi%4)*8);scene.add(bd);
 BIRDS.push({o:bd,w1:bw1,w2:bw2,ph:Math.random()*6,sp:5+Math.random()*3});}
var SMOKE=[];
for(var smi=0;smi<QN(42,24,8);smi++){var sm=new THREE.Mesh(
  geo('sph',function(){return new THREE.SphereGeometry(.5,9,7);}),
  new THREE.MeshLambertMaterial({color:0xeceff1,transparent:true,opacity:0}));
 sm.visible=false;scene.add(sm);SMOKE.push({m:sm,life:0,src:0});}
/* interior */
var interior=null,inside=null; /* inside = biz id */
function buildInterior(b){
 if(interior)scene.remove(interior);
 interior=new THREE.Group();scene.add(interior);
 box(22,.2,16,0xe8dcc0,0,-.1,0,interior);
 box(22,7,.4,b.color,0,3.5,-8,interior);
 box(.4,7,16,0xf5ead2,-11,3.5,0,interior);box(.4,7,16,0xf5ead2,11,3.5,0,interior);
 var sign=signSprite([b.icon+' '+b.name,S.owned[b.id]?'Your business':'For sale '+fmt(buyCost(S,b))]);sign.position.set(0,6,-7.4);interior.add(sign);
 box(2,3.4,.3,0x4e342e,0,1.7,7.8,interior); /* exit door */
 var es=signSprite(['EXIT','']);es.position.set(0,4.6,7.6);es.scale.set(3.2,1,1);interior.add(es);
 var theme=b.theme,i,x;
 function shelfRow(z,cols){for(i=0;i<4;i++){x=-7.5+i*5;box(3.6,3.4,.8,0x8d6e63,x,1.7,z,interior);
   for(var j=0;j<3;j++)box(3.2,.5,.6,cols[(i+j)%cols.length],x,.8+j*1.05,z+.55,interior);}}
 if(theme==='pen'){for(i=0;i<5;i++){var a=person(0xffffff,0xffffff);a.scale.setScalar(.55);a.position.set(-7+i*3.4,0,-3+(i%2)*3);interior.add(a);}
   for(i=0;i<6;i++)box(3,.9,.18,0xa1887f,-7.5+i*3,.45,1.5,interior);}
 else if(theme==='crop'||theme==='hive'||theme==='pond'){
   for(i=0;i<5;i++){x=-8+i*4;cyl(.9,1.1,1.1,theme==='hive'?0xffd54f:(theme==='pond'?0x4fc3f7:0x66bb6a),x,.55,-3.5,interior);
     if(theme==='crop'){var c=new THREE.Mesh(new THREE.ConeGeometry(.8,1.8,7),mat(0x2e7d32));c.position.set(x,1.9,-3.5);interior.add(c);}}}
 else if(theme==='kitchen'||theme==='counter'){box(13,1.5,2,0xffffff,0,.75,-4,interior);box(13,.25,2.3,b.color,0,1.6,-4,interior);
   for(i=0;i<4;i++)cyl(.55,.55,.5,[0xffab91,0xffe082,0xa5d6a7,0x90caf9][i],-4.5+i*3,1.95,-4,interior);
   for(i=0;i<3;i++){cyl(.8,.8,.18,0x8d6e63,-4+i*4,.95,1.5,interior);cyl(.1,.1,.95,0x5d4037,-4+i*4,.45,1.5,interior);}}
 else if(theme==='shelves'){shelfRow(-5.5,[0xef9a9a,0x90caf9,0xa5d6a7,0xffe082]);box(6,1.4,1.8,0xffffff,0,.7,2.5,interior);}
 else if(theme==='gym'){for(i=0;i<3;i++){box(3.4,.5,1.1,0x546e7a,-5+i*5,.5,-3,interior);cyl(.7,.7,.3,0x263238,-6.4+i*5,1.1,-3,interior);cyl(.7,.7,.3,0x263238,-3.6+i*5,1.1,-3,interior);}}
 else if(theme==='cinema'){box(12,5,.3,0x263238,0,3,-6.5,interior);box(11,4,.2,0x90caf9,0,3,-6.3,interior);
   for(i=0;i<8;i++)box(1.5,1.2,1.2,0xc62828,-6+(i%4)*4,.6,0+Math.floor(i/4)*3,interior);}
 else if(theme==='hotel'){box(10,1.6,2,0x6d4c41,0,.8,-4.5,interior);cyl(1.6,1.9,.5,0xffd54f,0,5.6,-1,interior);
   for(i=0;i<3;i++)box(2.2,3.6,.3,0x8d6e63,-6+i*6,1.8,-7.6,interior);}
 else if(theme==='depot'){for(i=0;i<2;i++){box(5.5,2.4,2.4,0xffffff,-4+i*8,1.6,-3.5,interior);box(1.8,1.8,2.3,0x42a5f5,1.2+i*8,1.3,-3.5,interior);
   cyl(.55,.55,.4,0x263238,-5.5+i*8,.55,-2.2,interior);cyl(.55,.55,.4,0x263238,-1+i*8,.55,-2.2,interior);}}
 else if(theme==='solar'){for(i=0;i<4;i++){var p=box(3.6,.18,2.6,0x1565c0,-7.5+i*5,1.6,-3.5,interior);p.rotation.x=-.5;cyl(.12,.12,1.6,0x78909c,-7.5+i*5,.8,-3.5,interior);}}
 else if(theme==='rocket'){var body=cyl(1.3,1.6,7,0xeceff1,0,4.2,-4,interior);
   var nose=new THREE.Mesh(new THREE.ConeGeometry(1.3,2.4,12),mat(0xc62828));nose.position.set(0,8.9,-4);interior.add(nose);
   box(.3,2,1.4,0xc62828,-1.7,1.4,-4,interior);box(.3,2,1.4,0xc62828,1.7,1.4,-4,interior);
   box(2.4,2.6,.8,0x8d6e63,-8.5,1.3,2,interior);box(2.4,2.6,.8,0x8d6e63,8.5,1.3,2,interior);}
 else{ /* machines */for(i=0;i<3;i++){x=-6+i*6;box(3.6,3,2.6,0x90a4ae,x,1.5,-4,interior);
   cyl(.8,.8,1.6,b.color,x,3.7,-4,interior);box(3.4,.3,1.2,0x37474f,x,.7,-1.2,interior);}}
 if(S.owned[b.id]&&S.mgr[b.id]){var rb=robot();rb.position.set(8.6,0,-.5);rb.rotation.y=-.5;
  interior.add(rb);anim(rb,'robot');}
 if(annexLevel(S,b)>0){var at=signSprite(['🏗️ Size ×'+annexMult(S,b),'Annex built!'],'#1d5526');
  at.scale.set(4.6,1.45,1);at.position.set(-7.6,5.2,-7.2);interior.add(at);}
 /* workers + customers */
 var w=S.workers[b.id]||0;
 for(i=0;i<Math.min(3,w);i++){var wp=person(0x2f7d3a);wp.position.set(-6+i*3,0,-.5);interior.add(wp);}
 for(i=0;i<2;i++){var cp=person([0x42a5f5,0xec407a][i],0xffffff);cp.position.set(4+i*3,0,3.5);interior.add(cp);}
 world.visible=false;player.position.set(0,0,5.5);
}
function enterBiz(id){inside=id;S.stats.entered++;buildInterior(BYID[id]);showPanel();beep(660,.12);updateHUD();}
function exitBiz(){var d=doors[inside];inside=null;if(interior){scene.remove(interior);interior=null;}
 world.visible=true;player.position.set(d.x,0,d.z+1.5);hidePanel();beep(440,.12);}

/* panel */
var panel=$('bf-panel');
function hidePanel(){panel.style.display='none';}
function btn(label,fn,dis){return '<button class="bf-btn" '+(dis?'disabled':'')+' data-act="'+label+'">'+label+'</button>';}
var panelActs={};
function showPanel(){if(!inside)return;var b=BYID[inside],owned=!!S.owned[b.id];
 panelActs={};var h='<h2>'+b.icon+' '+b.name+'</h2>';
 if(!owned){h+='<p>'+'Makes <b>'+b.product+'</b> — about <b>'+fmt(b.rate)+'/sec</b> at start.</p>';
  if(b.inputs.length)h+='<p>🔗 Supply chain: own '+b.inputs.map(function(i){return BYID[i].name;}).join(' + ')+' for +50% each.</p>';
  h+='<p>Price: <b>'+fmt(buyCost(S,b))+'</b> · You have '+fmt(S.cash)+'</p><div class="bf-acts">';
  h+=btn('🏷️ Buy for '+fmt(buyCost(S,b)),null,S.cash<buyCost(S,b));h+=btn('🚪 Exit');
  panelActs['🏷️ Buy for '+fmt(buyCost(S,b))]=function(){var bc=buyCost(S,b);if(S.cash>=bc){S.cash-=bc;S.owned[b.id]=1;S.stock[b.id]=0;refreshSigns();buildAnnex(b);buildAutomation(b);buildInterior(b);toast('🎉 You own the '+b.name+'!');confetti(player.position.x,3,player.position.z);beep(880,.25);showPanel();checkQuests();updateHUD();save();}};
 }else{
  var stock=S.stock[b.id]||0,tier=S.tier[b.id]||0,w=S.workers[b.id]||0;
  h+='<p>Makes <b>'+b.product+'</b> · <b>'+fmt(rateOf(S,b))+'/sec</b> · Tier '+(tier+1)+'/4 · Workers '+w+'/3'+(S.mgr[b.id]?' · 🤖 Robot manager ✅':'')+' · 🏗️ Size ×'+annexMult(S,b)+'</p>';
  if(b.inputs.length)h+='<p>🔗 Suppliers: '+b.inputs.map(function(i){return (S.owned[i]?'✅ ':'⬜ ')+BYID[i].name;}).join(' · ')+'</p>';
  h+='<p>💰 Ready to collect: <b>'+fmt(stock)+'</b></p><div class="bf-acts">';
  h+=btn('💰 Collect '+fmt(stock),null,stock<1);
  var upCost=Math.round(b.cost*1.6*Math.pow(2.2,tier)*costScale(S));
  if(tier<3)h+=btn('⬆️ Upgrade '+fmt(upCost),null,S.cash<upCost);
  if(w<3){var wCost=Math.round(b.cost*.35*(w+1)*costScale(S));h+=btn('🧑‍🏭 Hire worker '+fmt(wCost),null,S.cash<wCost);}
  if(!S.mgr[b.id]){var mCost=Math.round(b.cost*2.5*costScale(S));h+=btn('🤖 Hire manager '+fmt(mCost),null,S.cash<mCost);}
  var aLvl=annexLevel(S,b);
  if(aLvl<3){var aCost=annexCost(b,aLvl,S);
   h+=btn('🏗️ Double it ×'+(annexMult(S,b)*2)+' annex '+fmt(aCost),null,S.cash<aCost);}
  var prices=['💲 Low price','💲 Fair price','💲 High price'],cur=s_price(b);
  h+=btn(prices[cur]+' (tap to change)');
  h+=btn('🚪 Exit');
  panelActs['💰 Collect '+fmt(stock)]=function(){collect(b);showPanel();};
  if(tier<3)panelActs['⬆️ Upgrade '+fmt(upCost)]=function(){if(S.cash>=upCost){S.cash-=upCost;S.tier[b.id]=tier+1;toast('⬆️ '+b.name+' upgraded! Income ×3');beep(990,.2);buildInterior(b);showPanel();updateHUD();save();}};
  if(w<3)panelActs['🧑‍🏭 Hire worker '+fmt(Math.round(b.cost*.35*(w+1)*costScale(S)))]=function(){var c=Math.round(b.cost*.35*(w+1)*costScale(S));if(S.cash>=c){S.cash-=c;S.workers[b.id]=w+1;toast('🧑‍🏭 Worker hired at '+b.name);buildInterior(b);showPanel();checkQuests();updateHUD();save();}};
  if(!S.mgr[b.id])panelActs['🤖 Hire manager '+fmt(Math.round(b.cost*2.5*costScale(S)))]=function(){var c=Math.round(b.cost*2.5*costScale(S));if(S.cash>=c){S.cash-=c;S.mgr[b.id]=1;toast('🤖 Robot manager hired — watch it patrol & the truck deliver!');buildAutomation(b);buildInterior(b);showPanel();checkQuests();updateHUD();save();}};
  if(annexLevel(S,b)<3){var aC2=annexCost(b,annexLevel(S,b),S);
   panelActs['🏗️ Double it ×'+(annexMult(S,b)*2)+' annex '+fmt(aC2)]=function(){
    if(S.cash>=aC2){S.cash-=aC2;S.annex[b.id]=annexLevel(S,b)+1;buildAnnex(b);
     toast('🏗️ '+b.name+' doubled! Size ×'+annexMult(S,b)+' — output ×'+annexMult(S,b));
     beep(1046,.25);confetti(doors[b.id].bx,4.5,doors[b.id].bz+8);
     buildInterior(b);showPanel();checkQuests();updateHUD();save();}};}
  panelActs[prices[cur]+' (tap to change)']=function(){S.price[b.id]=(cur+1)%3;S.rep=Math.max(0,Math.min(100,S.rep+(S.price[b.id]===0?2:(S.price[b.id]===2?-3:0))));showPanel();updateHUD();save();};
 }
 panelActs['🚪 Exit']=exitBiz;
 panel.innerHTML=h+'</div>';panel.style.display='block';
 Array.prototype.forEach.call(panel.querySelectorAll('button'),function(el){
  el.addEventListener('click',function(){var f=panelActs[el.getAttribute('data-act')];if(f)f();});});
}
function s_price(b){return S.price[b.id]===undefined?1:S.price[b.id];}
function collect(b){var amt=S.stock[b.id]||0;if(amt<1)return;S.stock[b.id]=0;S.cash+=amt;S.stats.collects++;S.stats.earned+=amt;
 toast('💰 Collected '+fmt(amt)+' from '+b.name);beep(1175,.18);burst(player.position.x,2.4,player.position.z,22,0xffd54f);coinPopup(player.position.x,4.4,player.position.z,'+'+fmt(amt));checkQuests();updateHUD();save();}

/* quests + achievements */
function checkQuests(){while(S.quest<QUESTS.length&&QUESTS[S.quest].check(S)){var q=QUESTS[S.quest];S.cash+=q.reward;S.quest++;
  toast('🏆 Quest Complete! +'+fmt(q.reward)+' — '+q.text);beep(880,.3);confetti(player.position.x,3.4,player.position.z);
  var h=document.createElement('h2');h.textContent='Quest Complete!';h.style.display='none';wrap.appendChild(h);setTimeout(function(){h.remove();},2000);}
 updateGoal();}
function goalTarget(){var q=QUESTS[S.quest];if(!q)return null;
 if(!S.owned.chick)return{x:doors.chick.x,z:doors.chick.z};
 var next=BIZ.filter(function(b){return !S.owned[b.id];})[0];
 return next?{x:doors[next.id].x,z:doors[next.id].z}:null;}
function updateGoal(){var q=QUESTS[S.quest];
 $('bf-goal').innerHTML=q?('🎯 <b>Goal:</b> '+q.text+' <span style="color:#c2410c">(reward '+fmt(q.reward)+')</span>')
  :'👑 <b>Business Emperor!</b> Own everything — try New Empire (prestige) in Help.';}
function updateHUD(){$('bf-money').textContent=fmt(S.cash);
 $('bf-day').innerHTML='Day '+S.day+'<small>'+ownedCount(S)+'/'+BIZ.length+' businesses</small>';
 $('bf-bag').innerHTML='🎒 '+Math.floor(S.bag)+'/'+S.bagCap+'<small>grass in bag</small>';
 $('bf-rep').innerHTML='⭐ '+Math.round(S.rep)+'<small>reputation'+(S.prestige?' · 👑 Empire #'+(S.prestige+1):'')+'</small>';
 $('bf-sound').textContent=S.sound?'🔊':'🔇';$('bf-sound').setAttribute('aria-label',S.sound?'Sound on':'Sound off');}

/* travel / help */
function showList(title,items){panelActs={};panel.innerHTML='<h2>'+title+'</h2><div class="bf-acts">'+
 items.map(function(it){return btn(it[0]);}).join('')+btn('✖ Close')+'</div>';panel.style.display='block';
 items.forEach(function(it){panelActs[it[0]]=it[1];});panelActs['✖ Close']=hidePanel;
 Array.prototype.forEach.call(panel.querySelectorAll('button'),function(el){
  el.addEventListener('click',function(){var f=panelActs[el.getAttribute('data-act')];if(f)f();});});}
$('bf-travel').addEventListener('click',function(){if(inside)exitBiz();
 var items=DISTRICTS.map(function(d){return['📍 '+d.name,function(){player.position.set(d.x,0,4);hidePanel();}];});
 items.push(['🌿 Meadow (cut grass)',function(){player.position.set(meadow.x,0,meadow.z+6);hidePanel();}]);
 items.push(['🏪 Market (sell grass)',function(){player.position.set(MARKET.x,0,-12);hidePanel();}]);
 showList('🗺️ Travel to…',items);});
$('bf-help').addEventListener('click',function(){
 var items=[['📣 Marketing boost '+fmt(Math.max(500,S.cash*.05))+' (+50% income 60s)',function(){var c=Math.max(500,Math.floor(S.cash*.05));
   if(S.cash>=c){S.cash-=c;S.marketingUntil=performance.now()+60000;S.rep=Math.min(100,S.rep+3);toast('📣 Marketing running! +50% income for 60s');}else toast('Not enough cash');hidePanel();updateHUD();}],
  ['🎒 Bigger bag '+fmt(150*S.bagCap/20),function(){var c=150*S.bagCap/20;if(S.cash>=c){S.cash-=c;S.bagCap+=20;toast('🎒 Bag now holds '+S.bagCap);}hidePanel();updateHUD();save();}],
  ['🌿 Sharper sickle '+fmt(200*S.sickle),function(){var c=200*S.sickle;if(S.cash>=c){S.cash-=c;S.sickle++;toast('🌿 Sickle level '+S.sickle);}hidePanel();updateHUD();save();}]];
 items.push(['⚙️ Graphics quality: '+BF_Q+' — tap to switch (High/Medium/Low)',function(){
   BF_Q=BF_Q==='high'?'medium':(BF_Q==='medium'?'low':'high');
   BF_LOW=BF_Q==='low';BF_MED=BF_Q==='medium';
   try{localStorage.setItem('wa_biz_quality',BF_Q);}catch(e){}
   renderer.setPixelRatio(bfPixelRatio());resize();
   toast('⚙️ Quality: '+BF_Q+' — full detail change after reload');
   hidePanel();}]);
 if(ownedCount(S)>=12)items.push(['🤝 Sell empire to investors (prestige: +15% income, prices +60%)',function(){
   showList('🤝 Sell your empire?',[
    ['✅ Yes — sell & start a New Empire (+15% income forever, prices +60%)',function(){
      var p=S.prestige+1,snd=S.sound,ach=S.ach,st=S.stats;S=freshState();
      S.prestige=p;S.sound=snd;S.ach=ach;S.stats=st;refreshSigns();refreshWorldExtras();player.position.set(-180,0,-6);
      toast('👑 New Empire #'+(p+1)+'! Permanent +'+(p*15)+'% income · prices +'+Math.round((Math.pow(1.6,p)-1)*100)+'%');hidePanel();updateGoal();updateHUD();save();}],
    ['↩️ Not yet — keep growing',function(){hidePanel();}]]);}]);
 panelActs={};panel.innerHTML='<h2>❓ How to play</h2><p>1) Walk into the <b>meadow</b> to cut grass, sell it at the <b>Market</b>.</p>'+
 '<p>2) Buy businesses, then <b>enter every one</b> through its door (E key or tap the prompt) to collect, hire workers & managers, upgrade and set prices.</p>'+
 '<p>3) <b>Supply chains</b> pay +50% per supplier you own (eggs→Bakery, milk→Ice Cream, thread→Clothing…). Trucks +15% to everything, Solar +25% to factories.</p>'+
 '<p>4) <b>🏗️ Double it:</b> every owned business can build an annex (×2, then ×4, ×8 output) — a second shed, bigger yard, more animals. <b>🤖 Robot managers</b> patrol, rolling machines load goods, and <b>🚚 trucks</b> deliver to the Market/restaurants. That is how an empire runs itself. Follow the 🎯 goal and orange arrow.</p>'+
 '<div class="bf-acts">'+items.map(function(it){return btn(it[0]);}).join('')+btn('✖ Close')+'</div>';
 panel.style.display='block';items.forEach(function(it){panelActs[it[0]]=it[1];});panelActs['✖ Close']=hidePanel;
 Array.prototype.forEach.call(panel.querySelectorAll('button'),function(el){
  el.addEventListener('click',function(){var f=panelActs[el.getAttribute('data-act')];if(f)f();});});});
$('bf-sound').addEventListener('click',function(){S.sound=!S.sound;updateHUD();save();});
/* fullscreen everywhere: HUD button (normal page, big-screen, offline) */
function bfFullscreen(){var el=wrap;
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement){
   (document.exitFullscreen||document.webkitExitFullscreen).call(document);return;}
  var req=el.requestFullscreen||el.webkitRequestFullscreen;
  if(req){var p=req.call(el);if(p&&p.catch)p.catch(function(){bfFsFallback();});}
  else bfFsFallback();
 }catch(e){bfFsFallback();}}
function bfFsFallback(){toast(window.BF_BIG?'📱 Fullscreen not supported here — rotate your phone for a bigger view'
 :'📱 Fullscreen not supported here — open the ▶ Play Big Screen page, or rotate your phone');}
$('bf-full-hud').addEventListener('click',bfFullscreen);
document.addEventListener('webkitfullscreenchange',function(){setTimeout(resize,60);});
$('bf-goal').addEventListener('click',function(){$('bf-goal').classList.toggle('bf-min');});
(function(){var dismissed=false;try{dismissed=!!localStorage.getItem('wa_biz_rotate_dismissed');}catch(e){}
 if(!dismissed)$('bf-rotate').classList.add('bf-show');
 $('bf-rotate-x').addEventListener('click',function(){$('bf-rotate').classList.remove('bf-show');
  try{localStorage.setItem('wa_biz_rotate_dismissed','1');}catch(e){}});})();
$('bf-play').addEventListener('click',function(){$('bf-start').style.display='none';beep(660,.15);if(window.__bfOffline){window.__bfOffline();window.__bfOffline=null;}else toast('🌿 Walk to the meadow (left) and cut grass!');});
$('bf-reset').addEventListener('click',function(){var snd=S.sound;S=freshState();S.sound=snd;refreshSigns();refreshWorldExtras();
 player.position.set(-180,0,-6);$('bf-start').style.display='none';updateGoal();updateHUD();save();toast('🆕 New game — good luck, boss!');});

/* input */
var keys={},joyVec=null;
addEventListener('keydown',function(e){keys[e.key.toLowerCase()]=true;
 if(e.key.toLowerCase()==='e'){if(inside)exitBiz();else if(nearBiz)enterBiz(nearBiz);}});
addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false;});
var joy=$('bf-joy'),joyId=null,joyStart=null;
renderer.domElement.addEventListener('pointerdown',function(e){joyId=e.pointerId;joyStart={x:e.clientX,y:e.clientY};
 var r=wrap.getBoundingClientRect();joy.style.left=(e.clientX-r.left-62)+'px';joy.style.top=(e.clientY-r.top-62)+'px';joy.style.display='block';});
addEventListener('pointermove',function(e){if(e.pointerId!==joyId)return;
 var dx=e.clientX-joyStart.x,dy=e.clientY-joyStart.y,m=Math.hypot(dx,dy);
 joyVec=m>8?{x:dx/Math.max(m,40),z:dy/Math.max(m,40)}:null;});
addEventListener('pointerup',function(e){if(e.pointerId===joyId){joyId=null;joyVec=null;joy.style.display='none';}});
addEventListener('pointercancel',function(e){if(e.pointerId===joyId){joyId=null;joyVec=null;joy.style.display='none';}});
renderer.domElement.addEventListener('touchmove',function(e){e.preventDefault();},{passive:false});
renderer.domElement.addEventListener('contextmenu',function(e){e.preventDefault();});
document.addEventListener('gesturestart',function(e){e.preventDefault();});
var nearBiz=null;
$('bf-prompt').addEventListener('click',function(){if(inside)exitBiz();else if(nearBiz)enterBiz(nearBiz);});

/* resize */
function resize(){var w=wrap.clientWidth,fs=document.fullscreenElement||document.webkitFullscreenElement;
 var h=fs?innerHeight:(window.BF_BIG?Math.max(320,innerHeight-52):Math.max(420,Math.min(innerHeight*.72,620)));
 renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener('resize',resize);addEventListener('orientationchange',function(){setTimeout(resize,120);setTimeout(resize,400);});document.addEventListener('fullscreenchange',function(){setTimeout(resize,60);});resize();

/* main loop */
var last=performance.now(),hudT=0,dayEarned=0;
refreshSigns();refreshWorldExtras();updateGoal();updateHUD();
function cullBuildings(){for(var cid2 in doors)
 doors[cid2].group.visible=Math.abs(doors[cid2].bx-player.position.x)<82;}
cullBuildings();
/* offline earnings: capped 8h at 50% — welcome back */
(function(){if(!S.lastSeen||!ownedCount(S))return;var away=(Date.now()-S.lastSeen)/1000;
 if(away<120)return;var earn=0;BIZ.forEach(function(b){earn+=rateOf(S,b);});
 earn=Math.floor(earn*Math.min(away,8*3600)*.5);if(earn<1)return;S.cash+=earn;
 window.__bfOffline=function(){showList('🌙 Welcome back, boss!',[
  ['💰 Collect offline earnings '+fmt(earn),function(){hidePanel();updateHUD();save();}]]);
  panel.insertAdjacentHTML('afterbegin','<p>Your businesses kept working while you were away (capped at 8 hours, 50% rate).</p>');};})();
var camTarget=new THREE.Vector3();
function tick(now){requestAnimationFrame(tick);if(document.hidden){last=now;return;}var dt=Math.min(.05,(now-last)/1000);last=now;
 /* movement */
 var mx=0,mz=0;
 if(keys.w||keys.arrowup)mz-=1;if(keys.s||keys.arrowdown)mz+=1;
 if(keys.a||keys.arrowleft)mx-=1;if(keys.d||keys.arrowright)mx+=1;
 if(joyVec){mx+=joyVec.x;mz+=joyVec.z;}
 var mm=Math.hypot(mx,mz);
 if(mm>.1){var sprint=(keys.shift||mm>.92)?1.45:1;var sp=(inside?10:19)*sprint*dt/Math.max(1,mm);
  player.position.x+=mx*sp;player.position.z+=mz*sp;
  player.rotation.y=Math.atan2(mx,mz);
  player.position.y=Math.abs(Math.sin(now*.012))*.12;
  if(!inside&&Math.random()<dt*7)burst(player.position.x,.35,player.position.z,1,0xd7c9a8);}
 else player.position.y=0;
 if(inside){player.position.x=Math.max(-9.5,Math.min(9.5,player.position.x));
  player.position.z=Math.max(-6.5,Math.min(7,player.position.z));}
 else{player.position.x=Math.max(-220,Math.min(220,player.position.x));
  player.position.z=Math.max(-56,Math.min(20,player.position.z));}
 /* grass + market */
 if(!inside){
  var inMeadow=Math.abs(player.position.x-meadow.x)<10&&Math.abs(player.position.z-meadow.z)<9;
  if(inMeadow&&S.bag<S.bagCap){S.bag=Math.min(S.bagCap,S.bag+dt*2.2*S.sickle);}
  var atMarket=Math.abs(player.position.x-MARKET.x)<5&&Math.abs(player.position.z-MARKET.z)<5;
  if(atMarket&&S.bag>=1){var sold=Math.floor(S.bag);var gain=sold*3;S.bag-=sold;S.cash+=gain;S.stats.grassSold+=sold;dayEarned+=gain;
   toast('🏪 Sold '+sold+' grass for '+fmt(gain));beep(1046,.15);burst(MARKET.x,3,MARKET.z,12,0xffd54f);coinPopup(MARKET.x,5.4,MARKET.z,'+'+fmt(gain));checkQuests();updateHUD();save();}
  /* near door? */
  nearBiz=null;var best=4.2;
  for(var id in doors){var d=doors[id];var dist=Math.hypot(player.position.x-d.x,player.position.z-d.z);
   if(dist<best){best=dist;nearBiz=id;}}
  var pr=$('bf-prompt');
  if(nearBiz){var b=BYID[nearBiz];pr.textContent=(S.owned[nearBiz]?'🚪 Enter ':'👀 Tour / Buy ')+b.icon+' '+b.name+(S.owned[nearBiz]?'':' · '+fmt(buyCost(S,b)));
   pr.style.display='block';}else pr.style.display='none';
  /* goal arrow */
  var gt=goalTarget();
  if(gt){arrow.visible=true;var ang=Math.atan2(gt.x-player.position.x,gt.z-player.position.z);
   arrow.position.set(player.position.x+Math.sin(ang)*3.2,.6,player.position.z+Math.cos(ang)*3.2);
   arrow.rotation.z=-ang+Math.PI;}else arrow.visible=false;
 }else{arrow.visible=false;$('bf-prompt').style.display='none';}
 /* economy */
 var boost=now<S.marketingUntil?1.5:1;
 BIZ.forEach(function(b){if(!S.owned[b.id])return;var r=rateOf(S,b)*boost*dt;
  if(S.mgr[b.id]){S.cash+=r;dayEarned+=r;}
  else S.stock[b.id]=Math.min(stockCap(S,b),(S.stock[b.id]||0)+r);});
 /* day cycle */
 S.t+=dt;var dayLen=90;
 if(S.t>=dayLen){S.t=0;var wages=0;BIZ.forEach(function(b){wages+=(S.workers[b.id]||0)*b.rate*2;});
  wages=Math.min(wages,S.cash*.2);S.cash-=wages;
  toast('🌅 Day '+S.day+' done! Earned '+fmt(dayEarned)+' · wages '+fmt(wages));dayEarned=0;S.day++;save();}
 var h=S.t/dayLen,m=Math.pow(Math.abs(h-.5)*2,3);
 sun.intensity=2.65-1.55*m;
 var skyDay=new THREE.Color(0x9fd0f0),skySet=new THREE.Color(0xff9e57),skyDusk=new THREE.Color(0x35406e);
 var sky=skyDay.clone().lerp(skySet,Math.min(1,m*1.15)).lerp(skyDusk,Math.max(0,m-.8)*2.4);
 scene.background.set(sky.getHex());scene.fog.color.set(sky.getHex());
 var night=Math.max(0,(m-.78)/.22);
 skyDome.material.uniforms.top.value.set(0x5fb4ec).lerp(new THREE.Color(0xff7e47),Math.min(1,m*1.2))
  .lerp(new THREE.Color(0x141c3d),night);
 skyDome.material.uniforms.bot.value.set(0xd8f2ff).lerp(new THREE.Color(0xffd9a0),Math.min(1,m*1.2))
  .lerp(new THREE.Color(0x2c3763),night);
 skyDome.position.copy(player.position);
 STARS.material.opacity=night*.95;STARS.position.x=player.position.x;
 moonDisc.material.opacity=night;
 moonDisc.position.set(player.position.x-Math.cos(sunAng)*150,26+Math.sin(sunAng)*46,-120);
 hemi.intensity=1.05-.5*night;
 if(window.__bfLampMats){window.__bfLampMats[0].opacity=night*.16;window.__bfLampMats[1].opacity=night*.4;}
 if(window.__bfBulbMat)window.__bfBulbMat.color.setHex(night>.25||m>.4?0xffd54f:0xfff3c4);
 CLOUDSHADOW.position.x=((now*.00035)%36)-18;
 sun.color.set(m>.45?0xffb37a:0xfff2d8);
 var sunAng=Math.PI*(0.08+h*0.84);
 sun.position.set(player.position.x+Math.cos(sunAng)*70,18+Math.sin(sunAng)*55,34);
 sun.target.position.set(player.position.x,0,player.position.z);
 sunDisc.position.set(player.position.x+Math.cos(sunAng)*150,16+Math.sin(sunAng)*70,-120);
 sunDisc.material.color.set(m>.45?0xff9e57:0xfff59d);
 if(hudT>.38)WINMATS.forEach(function(wm){wm.emissive.setHex(m>.35?0xffb74d:0x000000);
  wm.emissiveIntensity=m>.35?2.1:0;});
 CLOUDS.position.x=((now*.00035)%36)-18;
 /* animated animals, robots, conveyors, particles (near player only) */
 if(!inside){for(var ai2=0;ai2<ANIM.length;ai2++){var an2=ANIM[ai2];
   if(an2.wx===undefined){var v=new THREE.Vector3();an2.o.getWorldPosition(v);an2.wx=v.x;}
   if(Math.abs(an2.wx-player.position.x)>85)continue;
   var tt=now*.001+an2.ph;
   if(an2.kind==='peck'){an2.o.position.y=an2.y+Math.abs(Math.sin(tt*5))*.06;
    if(an2.o.userData.head)an2.o.userData.head.rotation.x=Math.max(0,Math.sin(tt*3.2))*.85;}
   else if(an2.kind==='graze'){an2.o.position.y=an2.y;
    if(an2.o.userData.head)an2.o.userData.head.rotation.x=.45+.4*Math.sin(tt*1.1);}
   else if(an2.kind==='sway'){an2.o.rotation.z=Math.sin(tt*1.6)*.07;}
   else if(an2.kind==='pond'){an2.o.material.opacity=.8+.12*Math.sin(tt*2.2);}
   else if(an2.kind==='duck'){an2.o.position.y=an2.y+Math.sin(tt*2.4)*.05;
    an2.o.rotation.y=Math.sin(tt*.5)*.8;}
   else if(an2.kind==='ripple'){var rs=1+((tt*.55)%1)*2.6;an2.o.scale.set(rs,rs,1);
    an2.o.material.opacity=.75*(1-((tt*.55)%1));}
   else if(an2.kind==='fish'){var fj2=(tt*.4)%1;
    an2.o.position.y=an2.y+Math.sin(fj2*Math.PI)*1.15;
    an2.o.rotation.z=2.2-fj2*2.6;}}}
 else{for(var ai3=0;ai3<ANIM.length;ai3++){var an3=ANIM[ai3];
   if(an3.kind==='robot'){an3.o.position.y=Math.abs(Math.sin(now*.006+an3.ph))*.07;
    an3.o.rotation.y=-.5+Math.sin(now*.0012+an3.ph)*.5;}}}
 if(!inside){for(var rid in ROBOTS){var rb2=ROBOTS[rid];
   if(Math.abs(doors[rid].bx-player.position.x)>90)continue;
   var ph2=(now*.00022+rb2.ph)%2,frac=ph2<1?ph2:2-ph2;
   rb2.o.position.x=rb2.x0+(rb2.x1-rb2.x0)*frac;
   rb2.o.position.y=Math.abs(Math.sin(now*.01+rb2.ph))*.06;
   rb2.o.rotation.y=ph2<1?Math.PI/2:-Math.PI/2;
   rb2.o.userData.armL.rotation.x=Math.sin(now*.008+rb2.ph)*.7;
   rb2.o.userData.armR.rotation.x=-Math.sin(now*.008+rb2.ph)*.7;
   rb2.o.userData.wheel.rotation.x+=dt*7;
   rb2.o.userData.tip.material.color.setHex(Math.sin(now*.006+rb2.ph)>0?0xff5252:0xffd54f);}
  for(var cid in CONVEYORS){var cv2=CONVEYORS[cid];
   if(Math.abs(doors[cid].bx-player.position.x)>90)continue;
   cv2.rollers.forEach(function(ro){ro.rotation.y+=dt*6;});
   cv2.drum.rotation.y+=dt*4;
   cv2.goods.forEach(function(gd,gi){gd.position.z=-2.2+((now*.0011+gi*2.6)%5.2);
    gd.position.y=1.55-gd.position.z*.045;});}
  updateTrucks(dt,now);}
 if(!inside){
  WALKERS.forEach(function(wk){if(Math.abs(wk.o.position.x-player.position.x)>95)return;
   wk.o.position.x+=wk.dir*wk.sp*dt;
   if(wk.o.position.x>216)wk.dir=-1;if(wk.o.position.x<-216)wk.dir=1;
   wk.o.rotation.y=wk.dir>0?Math.PI/2:-Math.PI/2;
   wk.o.position.y=Math.abs(Math.sin(now*.009+wk.ph))*.09;
   if(wk.o.userData.armL){wk.o.userData.armL.rotation.x=Math.sin(now*.009+wk.ph)*.65;
    wk.o.userData.armR.rotation.x=-Math.sin(now*.009+wk.ph)*.65;}});
  BUTTERFLIES.forEach(function(bf2){var bt=now*.001+bf2.ph;
   bf2.o.position.set(bf2.cx+Math.sin(bt*.7)*3.2,1.5+Math.sin(bt*2.3)*.45,
    bf2.cz+Math.cos(bt*.55)*2.6);
   bf2.o.rotation.y=Math.sin(bt*.7)*1.2;
   var flap=Math.sin(now*.03+bf2.ph)*.95;
   bf2.w1.rotation.y=flap;bf2.w2.rotation.y=-flap;});
  BIRDS.forEach(function(bd2){bd2.o.position.x+=bd2.sp*dt;
   if(bd2.o.position.x>280)bd2.o.position.x=-280;
   bd2.o.position.y+=Math.sin(now*.002+bd2.ph)*dt*.8;
   var bfl=Math.sin(now*.012+bd2.ph)*.55;
   bd2.w1.rotation.z=bfl;bd2.w2.rotation.z=-bfl;});
  SMOKE.forEach(function(sm2,idx2){sm2.life-=dt;
   if(sm2.life<=0){var near=SMOKEPTS.filter(function(sp3){return Math.abs(sp3[0]-player.position.x)<95;});
    var src=near.length?near[idx2%near.length]:null;
    if(!src){sm2.m.visible=false;sm2.life=.4;return;}
    sm2.life=2.6+Math.random()*1.4;sm2.m.visible=true;
    sm2.m.position.set(src[0],src[1],src[2]);sm2.m.scale.setScalar(.7);}
   sm2.m.position.y+=dt*1.7;sm2.m.position.x+=dt*.55;
   var sf=1-sm2.life/3.4;sm2.m.scale.setScalar(.7+sf*2.1);
   sm2.m.material.opacity=.46*Math.sin(Math.min(1,sf)*Math.PI);});
 }
 for(var spi2=SIGNPOPS.length-1;spi2>=0;spi2--){var spop=SIGNPOPS[spi2];spop.t+=dt*2.4;
  var psc=1+Math.sin(Math.min(1,spop.t)*Math.PI)*.28;
  spop.sp.scale.set(6.6*psc,2.05*psc,1);
  if(spop.t>=1){spop.sp.scale.set(6.6,2.05,1);SIGNPOPS.splice(spi2,1);}}
 if(player.userData.armL){var moving=mm>.1;
  player.userData.armL.rotation.x=moving?Math.sin(now*.012)*.7:0;
  player.userData.armR.rotation.x=moving?-Math.sin(now*.012)*.7:0;
  tool.rotation.x=moving?Math.sin(now*.014)*.55:0;}
 for(var pi=0;pi<PARTS.length;pi++){var pp=PARTS[pi];if(pp.life<=0)continue;
  pp.life-=dt;pp.vy-=7*dt;pp.m.position.x+=pp.vx*dt;pp.m.position.y+=pp.vy*dt;
  pp.m.position.z+=pp.vz*dt;pp.m.rotation.x+=dt*9;pp.m.rotation.y+=dt*7;
  pp.m.material.opacity=Math.max(0,Math.min(1,pp.life));
  if(pp.life<=0)pp.m.visible=false;}
 for(var qi=POPUPS.length-1;qi>=0;qi--){var qp=POPUPS[qi];qp.life-=dt;
  qp.sp.position.y+=dt*1.7;qp.sp.material.opacity=Math.max(0,Math.min(1,qp.life));
  qp.sp.material.transparent=true;
  if(qp.life<=0){scene.remove(qp.sp);POPUPS.splice(qi,1);}}
 /* camera */
 var camY=inside?16:26,camZ=inside?19:27;
 var lookX=inside?player.position.x:Math.max(-208,Math.min(208,player.position.x));
 var lookZ=inside?player.position.z:Math.max(-52,Math.min(16,player.position.z));
 camTarget.set(lookX+(inside?0:2.2),camY,lookZ+camZ);
 camera.position.lerp(camTarget,Math.min(1,dt*4.2));
 camera.lookAt(lookX,0,lookZ-(inside?2:4));
 var wantFov=inside?47:(mm>.1?52.5:50);
 if(Math.abs(camera.fov-wantFov)>.02){camera.fov+=(wantFov-camera.fov)*Math.min(1,dt*3);
  camera.updateProjectionMatrix();}
 hudT+=dt;if(hudT>.4){hudT=0;updateHUD();if(!inside)cullBuildings();
  if(inside&&S.owned[inside]){var cb=panel.querySelector('button[data-act^="💰 Collect"]');
   if(cb){var st=Math.floor(S.stock[inside]||0);cb.textContent='💰 Collect '+fmt(st);cb.disabled=st<1;
    cb.setAttribute('data-act','💰 Collect '+fmt(st));
    panelActs['💰 Collect '+fmt(st)]=function(){collect(BYID[inside]);showPanel();};}}}
 renderer.render(scene,camera);
}
requestAnimationFrame(tick);
window.__bizFever={get s(){return S;},enter:enterBiz,exit:exitBiz,BIZ:BIZ,doors:doors,
 give:function(n){S.cash+=n;updateHUD();},teleport:function(x,z){player.position.set(x,0,z);},
 setTime:function(f){S.t=f*90;},refresh:refreshWorldExtras,
 layout:function(){return BIZ.map(function(b){var d=doors[b.id];return{id:b.id,bx:d.bx,bz:d.bz};});},
 counts:function(){return{annex:Object.keys(ANNEX).length,robots:Object.keys(ROBOTS).length,
  conveyors:Object.keys(CONVEYORS).length,trucks:truckCount(),
  truckStates:TRUCKS.map(function(t){return t.state;}),quality:BF_Q,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}};
})();
