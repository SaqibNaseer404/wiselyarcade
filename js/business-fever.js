/* Business Fever — Wisely Arcade. Start small, reinvest profit, build systems.
   Every business is enterable: walk to its door, press E / tap Enter. */
(function(){
'use strict';
var DISTRICTS=[
 {id:'meadow',name:'Meadow & Market',x:-105,color:0x7ec850},
 {id:'farm',name:'Farm Lane',x:-63,color:0x9ccc65},
 {id:'food',name:'Food Street',x:-21,color:0xffb74d},
 {id:'town',name:'Town Centre',x:21,color:0x64b5f6},
 {id:'factory',name:'Factory Row',x:63,color:0xb0bec5},
 {id:'future',name:'Future Park',x:105,color:0xba68c8}];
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
function freshState(){return{v:2,cash:0,day:1,t:0,rep:50,bag:0,bagCap:20,sickle:1,owned:{},tier:{},workers:{},mgr:{},price:{},stock:{},quest:0,prestige:0,marketingUntil:0,stats:{grassSold:0,collects:0,earned:0,entered:0},ach:{},sound:true};}
function chainBonus(s,b){var n=0;b.inputs.forEach(function(i){if(s.owned[i])n++;});return 1+0.5*n;}
function priceMult(s,b){var p=s.price[b.id]||1;return p===0?0.8:(p===2?1.35:1);}
function rateOf(s,b){if(!s.owned[b.id])return 0;var tier=s.tier[b.id]||0,w=s.workers[b.id]||0;
 var r=b.rate*Math.pow(3,tier)*(1+0.4*w)*chainBonus(s,b)*priceMult(s,b);
 if(s.owned.solar&&b.district==='factory')r*=1.25;
 if(s.owned.truck)r*=1.15;
 r*=1+0.1*s.prestige;return r;}
function stockCap(s,b){return Math.max(60,rateOf(s,b)*240);}
function fmt(n){if(n<1000)return '$'+Math.floor(n);var u=['K','M','B','T'];var i=-1;while(n>=1000&&i<3){n/=1000;i++;}return '$'+(n>=100?n.toFixed(0):n.toFixed(1))+u[i];}
/* Economy proof: greedy buyer, income from owned + grass, time to afford each next. */
function simulate(){var s=freshState();s.cash=0;var time=0,rows=[],grassRate=4; /* $/s cutting+selling */
 for(var i=0;i<BIZ.length;i++){var b=BIZ[i];var income=grassRate;BIZ.forEach(function(x){income+=rateOf(s,x);});
  var wait=Math.max(0,(b.cost-s.cash)/income);time+=wait;s.cash=Math.max(0,s.cash+income*wait-b.cost);s.owned[b.id]=1;
  rows.push({id:b.id,cost:b.cost,waitSec:Math.round(wait),totalSec:Math.round(time),incomePerSec:Math.round(income)});}
 return{rows:rows,totalSec:Math.round(time),businesses:BIZ.length};}
if(typeof module!=='undefined'&&module.exports){module.exports={BIZ:BIZ,DISTRICTS:DISTRICTS,QUESTS:QUESTS,freshState:freshState,rateOf:rateOf,simulate:simulate,fmt:fmt};return;}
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
'@media(max-width:640px){#bf-goal{top:104px}#bf-toast{top:158px}.bf-wrap canvas{height:66vh}}'+
'</style>'+
'<div class="bf-wrap" id="bf-wrap">'+
'<div class="bf-top"><div class="bf-card" id="bf-money">$0</div><div class="bf-card bf-small" id="bf-day"></div><div class="bf-card bf-small" id="bf-bag"></div><div class="bf-card bf-small" id="bf-rep"></div>'+
'<div class="bf-btns"><button class="bf-btn" id="bf-travel">🗺️ Travel</button><button class="bf-btn" id="bf-sound">🔊 Sound</button><button class="bf-btn" id="bf-help">❓ Help</button></div></div>'+
'<div class="bf-card" id="bf-goal" role="status"></div><div id="bf-toast" role="status"></div>'+
'<button class="bf-btn" id="bf-prompt"></button>'+
'<div class="bf-card" id="bf-panel"></div><div id="bf-joy"><i></i></div>'+
'<div id="bf-start"><div class="bf-card"><h2>🏢 Business Fever</h2>'+
'<p><b>Start with a sickle and an empty pocket. Finish with an empire that runs itself.</b></p>'+
'<p>Cut grass → buy farms → open food shops, town stores and factories → launch rockets. <b>Every business can be entered</b> — walk to its door and go inside to collect, hire, upgrade and set prices.</p>'+
'<p>🎮 <b>Move:</b> WASD / arrow keys, or drag on touch. <b>E</b> = enter / exit. Lesson: start small, reinvest profit, build systems.</p>'+
'<button class="bf-btn bf-go" id="bf-play">▶ Start business</button> <button class="bf-btn" id="bf-reset">New game</button>'+
'</div></div></div>';
var $=function(id){return document.getElementById(id);};
var S=freshState();
try{var saved=JSON.parse(localStorage.getItem('wa_biz_save')||'null');if(saved&&saved.v===2)S=Object.assign(freshState(),saved);}catch(e){}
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
var BF_LOW=false;try{var q=localStorage.getItem('wa_biz_quality');
 BF_LOW=q?q==='low':(BF_MOBILE&&((navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4));}catch(e){}
function bfPixelRatio(){return Math.min(devicePixelRatio||1,BF_LOW?1.25:(BF_MOBILE?1.5:1.75));}
var renderer=new THREE.WebGLRenderer({antialias:!BF_LOW,powerPreference:BF_LOW?'low-power':'high-performance'});
renderer.setPixelRatio(bfPixelRatio());
wrap.insertBefore(renderer.domElement,wrap.firstChild);
var scene=new THREE.Scene();scene.background=new THREE.Color(0x9fd0f0);
scene.fog=new THREE.Fog(0x9fd0f0,70,190);
var camera=new THREE.PerspectiveCamera(50,1.6,.1,400);
var sun=new THREE.DirectionalLight(0xfff2d8,2.6);sun.position.set(30,50,20);scene.add(sun);
scene.add(new THREE.HemisphereLight(0xcfe8ff,0x6a9a4a,1.1));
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

/* world */
var world=new THREE.Group();scene.add(world);
box(280,.2,90,0x79c255,0,-.1,0,world);
box(280,.22,7,0x455a64,0,0,10,world); /* main road */
for(var rx=-135;rx<140;rx+=6)box(2.4,.24,.35,0xffffff,rx,.02,10,world);
DISTRICTS.forEach(function(d){box(38,.24,64,0x86c95e,d.x,.01,-8,world);box(38,.26,3,d.color,d.x,.02,6,world);
 var s=signSprite([d.name,''], '#1d5526');s.position.set(d.x,9,16);s.scale.set(11,3.4,1);world.add(s);});
/* meadow grass + market */
var meadow={x:-112,z:-16};
for(var gi=0;gi<90;gi++){var gx=meadow.x-9+Math.random()*18,gz=meadow.z-8+Math.random()*16;
 cyl(.02,.16,.9,0x2f7d3a,gx,.45,gz,world);}
box(8,.3,6,0xd7a86e,-96,.15,-16,world);
[[-99,-18.5],[-93,-18.5],[-99,-13.5],[-93,-13.5]].forEach(function(p){cyl(.12,.12,3.4,0x8d6e63,p[0],1.7,p[1],world);});
var canopy=box(9,.25,6.5,0x2f7d3a,-96,3.5,-16,world);canopy.rotation.z=.06;
var ms=signSprite(['MARKET','Sell grass here']);ms.position.set(-96,6,-16);world.add(ms);
/* trees */
for(var ti=0;ti<70;ti++){var tx=-135+Math.random()*270,tz=-38+Math.random()*14;
 cyl(.18,.25,1.6,0x795548,tx,.8,tz,world);
 var cone=new THREE.Mesh(new THREE.ConeGeometry(1.5,3.4,8),mat(0x2e7d32));cone.position.set(tx,3.2,tz);world.add(cone);}
/* buildings: 2 rows per district */
var doors={}; /* id -> {x,z,biz,sign} */
var perDistrict={};
BIZ.forEach(function(b){perDistrict[b.district]=(perDistrict[b.district]||0)+1;});
var slot={};
BIZ.forEach(function(b){
 var d=DISTRICTS.filter(function(x){return x.id===b.district;})[0];
 var n=perDistrict[b.district],i=slot[b.district]=(slot[b.district]||0)+1;
 var cols=Math.ceil(n/2),col=(i-1)%cols,row=Math.floor((i-1)/cols);
 var x=d.x+(col-(cols-1)/2)*11.5, z=row===0?-14:-30;
 var g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 box(8,4.6,6.5,b.color,0,2.3,0,g);
 var roof=new THREE.Mesh(new THREE.ConeGeometry(6.4,2.6,4),mat(0x8d4e2a));roof.position.y=5.9;roof.rotation.y=Math.PI/4;roof.scale.z=.78;g.add(roof);
 box(1.7,3,.25,0x4e342e,0,1.5,3.35,g);            /* door */
 cyl(.09,.09,.09,0xffd54f,.55,1.5,3.55,g);
 box(1.6,1.4,.15,0xb3e5fc,-2.4,2.8,3.3,g);box(1.6,1.4,.15,0xb3e5fc,2.4,2.8,3.3,g);
 box(3.4,.18,2.2,0xffffff,0,.09,4.4,g);           /* doorstep */
 var sign=signSprite([b.icon+' '+b.name,fmt(b.cost)]);sign.position.set(0,8.2,0);g.add(sign);
 doors[b.id]={x:x,z:z+5.2,bx:x,bz:z,biz:b,sign:sign,group:g};
});
function refreshSigns(){BIZ.forEach(function(b){var d=doors[b.id];var owned=!!S.owned[b.id];
 var ns=signSprite([b.icon+' '+b.name,owned?'★ YOURS — enter!':fmt(b.cost)],owned?'#1d5526':'#2b2117');
 ns.position.copy(d.sign.position);d.group.remove(d.sign);d.group.add(ns);d.sign=ns;});}

/* player */
function person(shirt,hat){var g=new THREE.Group();
 box(.62,.85,.4,shirt,0,1.05,0,g);box(.5,.5,.5,0xffcc99,0,1.78,0,g);
 cyl(.42,.46,.16,hat||0xe9a81c,0,2.1,0,g);
 box(.24,.65,.3,0x37474f,-.17,.33,0,g);box(.24,.65,.3,0x37474f,.17,.33,0,g);return g;}
var player=person(0xe65100);player.position.set(-104,0,-4);scene.add(player);
var arrow=new THREE.Mesh(new THREE.ConeGeometry(.7,1.8,4),mat(0xff5722));
arrow.rotation.x=Math.PI/2;scene.add(arrow);

/* interior */
var interior=null,inside=null; /* inside = biz id */
function buildInterior(b){
 if(interior)scene.remove(interior);
 interior=new THREE.Group();scene.add(interior);
 box(22,.2,16,0xe8dcc0,0,-.1,0,interior);
 box(22,7,.4,b.color,0,3.5,-8,interior);
 box(.4,7,16,0xf5ead2,-11,3.5,0,interior);box(.4,7,16,0xf5ead2,11,3.5,0,interior);
 var sign=signSprite([b.icon+' '+b.name,S.owned[b.id]?'Your business':'For sale '+fmt(b.cost)]);sign.position.set(0,6,-7.4);interior.add(sign);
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
  h+='<p>Price: <b>'+fmt(b.cost)+'</b> · You have '+fmt(S.cash)+'</p><div class="bf-acts">';
  h+=btn('🏷️ Buy for '+fmt(b.cost),null,S.cash<b.cost);h+=btn('🚪 Exit');
  panelActs['🏷️ Buy for '+fmt(b.cost)]=function(){if(S.cash>=b.cost){S.cash-=b.cost;S.owned[b.id]=1;S.stock[b.id]=0;refreshSigns();buildInterior(b);toast('🎉 You own the '+b.name+'!');beep(880,.25);showPanel();checkQuests();updateHUD();save();}};
 }else{
  var stock=S.stock[b.id]||0,tier=S.tier[b.id]||0,w=S.workers[b.id]||0;
  h+='<p>Makes <b>'+b.product+'</b> · <b>'+fmt(rateOf(S,b))+'/sec</b> · Tier '+(tier+1)+'/4 · Workers '+w+'/3'+(S.mgr[b.id]?' · Manager ✅':'')+'</p>';
  if(b.inputs.length)h+='<p>🔗 Suppliers: '+b.inputs.map(function(i){return (S.owned[i]?'✅ ':'⬜ ')+BYID[i].name;}).join(' · ')+'</p>';
  h+='<p>💰 Ready to collect: <b>'+fmt(stock)+'</b></p><div class="bf-acts">';
  h+=btn('💰 Collect '+fmt(stock),null,stock<1);
  var upCost=Math.round(b.cost*1.6*Math.pow(2.2,tier));
  if(tier<3)h+=btn('⬆️ Upgrade '+fmt(upCost),null,S.cash<upCost);
  if(w<3){var wCost=Math.round(b.cost*.35*(w+1));h+=btn('🧑‍🏭 Hire worker '+fmt(wCost),null,S.cash<wCost);}
  if(!S.mgr[b.id]){var mCost=Math.round(b.cost*2.5);h+=btn('🤖 Hire manager '+fmt(mCost),null,S.cash<mCost);}
  var prices=['💲 Low price','💲 Fair price','💲 High price'],cur=s_price(b);
  h+=btn(prices[cur]+' (tap to change)');
  h+=btn('🚪 Exit');
  panelActs['💰 Collect '+fmt(stock)]=function(){collect(b);showPanel();};
  if(tier<3)panelActs['⬆️ Upgrade '+fmt(upCost)]=function(){if(S.cash>=upCost){S.cash-=upCost;S.tier[b.id]=tier+1;toast('⬆️ '+b.name+' upgraded! Income ×3');beep(990,.2);buildInterior(b);showPanel();updateHUD();save();}};
  if(w<3)panelActs['🧑‍🏭 Hire worker '+fmt(Math.round(b.cost*.35*(w+1)))]=function(){var c=Math.round(b.cost*.35*(w+1));if(S.cash>=c){S.cash-=c;S.workers[b.id]=w+1;toast('🧑‍🏭 Worker hired at '+b.name);buildInterior(b);showPanel();checkQuests();updateHUD();save();}};
  if(!S.mgr[b.id])panelActs['🤖 Hire manager '+fmt(Math.round(b.cost*2.5))]=function(){var c=Math.round(b.cost*2.5);if(S.cash>=c){S.cash-=c;S.mgr[b.id]=1;toast('🤖 Manager hired — '+b.name+' collects by itself!');showPanel();checkQuests();updateHUD();save();}};
  panelActs[prices[cur]+' (tap to change)']=function(){S.price[b.id]=(cur+1)%3;S.rep=Math.max(0,Math.min(100,S.rep+(S.price[b.id]===0?2:(S.price[b.id]===2?-3:0))));showPanel();updateHUD();save();};
 }
 panelActs['🚪 Exit']=exitBiz;
 panel.innerHTML=h+'</div>';panel.style.display='block';
 Array.prototype.forEach.call(panel.querySelectorAll('button'),function(el){
  el.addEventListener('click',function(){var f=panelActs[el.getAttribute('data-act')];if(f)f();});});
}
function s_price(b){return S.price[b.id]===undefined?1:S.price[b.id];}
function collect(b){var amt=S.stock[b.id]||0;if(amt<1)return;S.stock[b.id]=0;S.cash+=amt;S.stats.collects++;S.stats.earned+=amt;
 toast('💰 Collected '+fmt(amt)+' from '+b.name);beep(1175,.18);checkQuests();updateHUD();save();}

/* quests + achievements */
function checkQuests(){while(S.quest<QUESTS.length&&QUESTS[S.quest].check(S)){var q=QUESTS[S.quest];S.cash+=q.reward;S.quest++;
  toast('🏆 Quest Complete! +'+fmt(q.reward)+' — '+q.text);beep(880,.3);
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
 $('bf-rep').innerHTML='⭐ '+Math.round(S.rep)+'<small>reputation</small>';
 $('bf-sound').textContent=S.sound?'🔊 Sound':'🔇 Muted';}

/* travel / help */
function showList(title,items){panelActs={};panel.innerHTML='<h2>'+title+'</h2><div class="bf-acts">'+
 items.map(function(it){return btn(it[0]);}).join('')+btn('✖ Close')+'</div>';panel.style.display='block';
 items.forEach(function(it){panelActs[it[0]]=it[1];});panelActs['✖ Close']=hidePanel;
 Array.prototype.forEach.call(panel.querySelectorAll('button'),function(el){
  el.addEventListener('click',function(){var f=panelActs[el.getAttribute('data-act')];if(f)f();});});}
$('bf-travel').addEventListener('click',function(){if(inside)exitBiz();
 var items=DISTRICTS.map(function(d){return['📍 '+d.name,function(){player.position.set(d.x,0,4);hidePanel();}];});
 items.push(['🌿 Meadow (cut grass)',function(){player.position.set(meadow.x,0,meadow.z+6);hidePanel();}]);
 items.push(['🏪 Market (sell grass)',function(){player.position.set(-96,0,-9);hidePanel();}]);
 showList('🗺️ Travel to…',items);});
$('bf-help').addEventListener('click',function(){
 var items=[['📣 Marketing boost '+fmt(Math.max(500,S.cash*.05))+' (+50% income 60s)',function(){var c=Math.max(500,Math.floor(S.cash*.05));
   if(S.cash>=c){S.cash-=c;S.marketingUntil=performance.now()+60000;S.rep=Math.min(100,S.rep+3);toast('📣 Marketing running! +50% income for 60s');}else toast('Not enough cash');hidePanel();updateHUD();}],
  ['🎒 Bigger bag '+fmt(150*S.bagCap/20),function(){var c=150*S.bagCap/20;if(S.cash>=c){S.cash-=c;S.bagCap+=20;toast('🎒 Bag now holds '+S.bagCap);}hidePanel();updateHUD();save();}],
  ['🌿 Sharper sickle '+fmt(200*S.sickle),function(){var c=200*S.sickle;if(S.cash>=c){S.cash-=c;S.sickle++;toast('🌿 Sickle level '+S.sickle);}hidePanel();updateHUD();save();}]];
 items.push(['⚙️ Graphics quality: '+(BF_LOW?'Low (smooth)':'High')+' — tap to switch',function(){
   BF_LOW=!BF_LOW;try{localStorage.setItem('wa_biz_quality',BF_LOW?'low':'high');}catch(e){}
   renderer.setPixelRatio(bfPixelRatio());resize();
   toast(BF_LOW?'⚙️ Low quality — smoother on phones':'⚙️ High quality (full effect after reload)');
   hidePanel();}]);
 if(ownedCount(S)>=12)items.push(['🤝 Sell empire to investors (prestige +10% forever)',function(){
   showList('🤝 Sell your empire?',[
    ['✅ Yes — sell & start a New Empire (+10% income forever)',function(){
      var p=S.prestige+1,snd=S.sound,ach=S.ach,st=S.stats;S=freshState();
      S.prestige=p;S.sound=snd;S.ach=ach;S.stats=st;refreshSigns();player.position.set(-104,0,-4);
      toast('👑 New Empire #'+p+'! Permanent +'+(p*10)+'% income');hidePanel();updateGoal();updateHUD();save();}],
    ['↩️ Not yet — keep growing',function(){hidePanel();}]]);}]);
 panelActs={};panel.innerHTML='<h2>❓ How to play</h2><p>1) Walk into the <b>meadow</b> to cut grass, sell it at the <b>Market</b>.</p>'+
 '<p>2) Buy businesses, then <b>enter every one</b> through its door (E key or tap the prompt) to collect, hire workers & managers, upgrade and set prices.</p>'+
 '<p>3) <b>Supply chains</b> pay +50% per supplier you own (eggs→Bakery, milk→Ice Cream, thread→Clothing…). Trucks +15% to everything, Solar +25% to factories.</p>'+
 '<p>4) Managers collect automatically — that is how an empire runs itself. Follow the 🎯 goal and orange arrow.</p>'+
 '<div class="bf-acts">'+items.map(function(it){return btn(it[0]);}).join('')+btn('✖ Close')+'</div>';
 panel.style.display='block';items.forEach(function(it){panelActs[it[0]]=it[1];});panelActs['✖ Close']=hidePanel;
 Array.prototype.forEach.call(panel.querySelectorAll('button'),function(el){
  el.addEventListener('click',function(){var f=panelActs[el.getAttribute('data-act')];if(f)f();});});});
$('bf-sound').addEventListener('click',function(){S.sound=!S.sound;updateHUD();save();});
$('bf-play').addEventListener('click',function(){$('bf-start').style.display='none';beep(660,.15);if(window.__bfOffline){window.__bfOffline();window.__bfOffline=null;}else toast('🌿 Walk to the meadow (left) and cut grass!');});
$('bf-reset').addEventListener('click',function(){var snd=S.sound;S=freshState();S.sound=snd;refreshSigns();
 player.position.set(-104,0,-4);$('bf-start').style.display='none';updateGoal();updateHUD();save();toast('🆕 New game — good luck, boss!');});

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
function resize(){var w=wrap.clientWidth,h=window.BF_BIG?Math.max(320,innerHeight-(document.fullscreenElement?0:52)):Math.max(420,Math.min(innerHeight*.72,620));
 renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener('resize',resize);addEventListener('orientationchange',function(){setTimeout(resize,120);setTimeout(resize,400);});document.addEventListener('fullscreenchange',function(){setTimeout(resize,60);});resize();

/* main loop */
var last=performance.now(),hudT=0,dayEarned=0;
refreshSigns();updateGoal();updateHUD();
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
 if(mm>.1){var sp=(inside?9:15)*dt/Math.max(1,mm);
  player.position.x+=mx*sp;player.position.z+=mz*sp;
  player.rotation.y=Math.atan2(mx,mz);
  player.position.y=Math.abs(Math.sin(now*.012))*.12;}
 else player.position.y=0;
 if(inside){player.position.x=Math.max(-9.5,Math.min(9.5,player.position.x));
  player.position.z=Math.max(-6.5,Math.min(7,player.position.z));}
 else{player.position.x=Math.max(-138,Math.min(138,player.position.x));
  player.position.z=Math.max(-38,Math.min(22,player.position.z));}
 /* grass + market */
 if(!inside){
  var inMeadow=Math.abs(player.position.x-meadow.x)<10&&Math.abs(player.position.z-meadow.z)<9;
  if(inMeadow&&S.bag<S.bagCap){S.bag=Math.min(S.bagCap,S.bag+dt*2.2*S.sickle);}
  var atMarket=Math.abs(player.position.x+96)<5&&Math.abs(player.position.z+16)<5;
  if(atMarket&&S.bag>=1){var sold=Math.floor(S.bag);var gain=sold*3;S.bag-=sold;S.cash+=gain;S.stats.grassSold+=sold;dayEarned+=gain;
   toast('🏪 Sold '+sold+' grass for '+fmt(gain));beep(1046,.15);checkQuests();updateHUD();save();}
  /* near door? */
  nearBiz=null;var best=4.2;
  for(var id in doors){var d=doors[id];var dist=Math.hypot(player.position.x-d.x,player.position.z-d.z);
   if(dist<best){best=dist;nearBiz=id;}}
  var pr=$('bf-prompt');
  if(nearBiz){var b=BYID[nearBiz];pr.textContent=(S.owned[nearBiz]?'🚪 Enter ':'👀 Tour / Buy ')+b.icon+' '+b.name+(S.owned[nearBiz]?'':' · '+fmt(b.cost));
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
 sun.intensity=2.6-.9*m;scene.background.setHSL(.58-.06*m,.65,.78-.16*m);
 scene.fog.color.copy(scene.background);
 /* camera */
 var camY=inside?16:26,camZ=inside?19:27;
 camTarget.set(player.position.x,camY,player.position.z+camZ);camera.position.lerp(camTarget,Math.min(1,dt*5));
 camera.lookAt(player.position.x,0,player.position.z-(inside?2:4));
 hudT+=dt;if(hudT>.4){hudT=0;updateHUD();
  if(inside&&S.owned[inside]){var cb=panel.querySelector('button[data-act^="💰 Collect"]');
   if(cb){var st=Math.floor(S.stock[inside]||0);cb.textContent='💰 Collect '+fmt(st);cb.disabled=st<1;
    cb.setAttribute('data-act','💰 Collect '+fmt(st));
    panelActs['💰 Collect '+fmt(st)]=function(){collect(BYID[inside]);showPanel();};}}}
 renderer.render(scene,camera);
}
requestAnimationFrame(tick);
window.__bizFever={get s(){return S;},enter:enterBiz,exit:exitBiz,BIZ:BIZ,
 give:function(n){S.cash+=n;updateHUD();},teleport:function(x,z){player.position.set(x,0,z);}};
})();
