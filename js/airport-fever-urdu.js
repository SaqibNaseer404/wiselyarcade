/* ایئرپورٹ فیور (Airport Fever Urdu) — Wisely Arcade. Original 3D airport tycoon, Urdu edition.
   سبق: حفاظت اور خدمت اعتماد کماتی ہیں — اعتماد جہاز بھرتا ہے۔
   Save: wa_airportu_save (device only, separate from English). Quality: wa_airportu_quality.
   Clarity standard: sharp textures + anisotropy, big readable signs,
   light fog, bright daylight, crisp edges; Medium default on phones. */
(function(){
'use strict';
/* ---------- pure economy (also exported for node sim) ---------- */
var BUILDINGS=[
 {n:'ٹرمینل',icon:'✈️',x:-14,z:22,w:20,h:8,d:10,c:0xe8eef4,roof:0x1f6fb2,cost:0,base:2.3,desc:'آپ کے ایئرپورٹ کا دل۔ راستے اور پروازیں یہیں سے چلتی ہیں۔'},
 {n:'چیک اِن',icon:'🎟️',x:-34,z:22,w:12,h:5.5,d:8,c:0xf3e3c2,roof:0xc2541e,cost:0,base:1.4,desc:'دوستانہ چیک اِن ڈیسک۔ تیز خدمت اعتماد کماتی ہے۔'},
 {n:'سیکیورٹی',icon:'🛡️',x:-48,z:22,w:11,h:5.5,d:8,c:0xdce8f0,roof:0x35506e,cost:1800,base:1.8,desc:'احتیاط والی سیکیورٹی سب کو محفوظ رکھتی ہے — حفاظت آدھی رفتار سے گھٹتی ہے۔'},
 {n:'گیٹس',icon:'🚪',x:8,z:22,w:14,h:6,d:9,c:0xe4ecd8,roof:0x2f7d3a,cost:3500,base:2.3,desc:'جیٹ برج والے روانگی گیٹس۔ یہاں جہاز اور نشستیں خریدیں۔'},
 {n:'کیفے',icon:'☕',x:24,z:22,w:10,h:5,d:8,c:0xf0dcd2,roof:0x8f3e5a,cost:6500,base:2.7,desc:'کیٹرنگ ٹرک ہر پرواز کو کھانا دیتے ہیں: راستے کی آمدن +20%۔'},
 {n:'ڈیوٹی فری دکان',icon:'🛍️',x:38,z:22,w:11,h:5.5,d:8,c:0xf6ead2,roof:0xb57edc,cost:14000,base:4.1,desc:'خوش مسافر پرواز سے پہلے خریداری کرتے ہیں۔'},
 {n:'لاؤنج',icon:'🛋️',x:52,z:22,w:11,h:6,d:8,c:0xe8ddf2,roof:0x5a4a8f,cost:26000,base:5.5,desc:'پُرسکون لاؤنج۔ آرام ساکھ بڑھاتا ہے۔'},
 {n:'ہینگر',icon:'🔧',x:-66,z:6,w:16,h:8,d:12,c:0xd8dee6,roof:0x51606e,cost:48000,base:6.4,desc:'انجینئر ہر جہاز جانچتے ہیں۔ یہاں حفاظتی جانچ زیادہ مضبوط ہوتی ہے۔'},
 {n:'کنٹرول ٹاور',icon:'🗼',x:66,z:8,w:7,h:17,d:7,c:0xeef2f6,roof:0x1f6fb2,cost:90000,base:7.3,desc:'کنٹرولر ہر لینڈنگ کی رہنمائی کرتے ہیں: راستے +15%، رن وے 2 اور 3 کھلیں۔'},
 {n:'کارگو سینٹر',icon:'📦',x:82,z:24,w:14,h:7,d:10,c:0xe6d6b4,roof:0x7a4a2b,cost:170000,base:10,desc:'کارگو جہاز دنیا بھر میں سامان لے جاتے ہیں: فیکٹری شہر کے راستے پر +50%۔'},
 {n:'ایندھن ڈپو',icon:'⛽',x:-84,z:-2,w:12,h:6,d:10,c:0xf0e2c4,roof:0xc94f36,cost:320000,base:12.7,desc:'ایندھن کے ٹرک جہاز اڑتے رکھتے ہیں: راستے کی آمدن +25%۔'},
 {n:'ایئرپورٹ ہوٹل',icon:'🏨',x:-30,z:44,w:14,h:12,d:10,c:0xf3e8da,roof:0x2f6fb2,cost:600000,base:17.3,desc:'مہمان سوتے ہیں، پھر اڑتے ہیں: جزیرہ ریزورٹ کے راستے پر +50%۔'},
 {n:'پارکنگ',icon:'🅿️',x:22,z:44,w:18,h:4,d:12,c:0xdce2e8,roof:0x44505c,cost:1100000,base:22.7,desc:'بڑی کار پارکنگ، خوش ڈرائیور، مستقل آمدن۔'}];
var CITIES=['دھوپ والا ساحل','کھیتوں کا شہر','پہاڑی قصبہ','فیکٹری شہر','دارالحکومت','جزیرہ ریزورٹ','عالمی مرکز'];
var ROUTE_BASE=[3.2,7.3,16,35,77,164,341];
var UNLOCK=[0,3000,20000,100000,520000,2600000,13000000];
var PLANES=[
 {n:'پروپیلر جہاز',icon:'🛩️',cost:550,power:1,speed:1,color:0xe86a3a},
 {n:'جیٹ',icon:'✈️',cost:9000,power:3.2,speed:1.5,color:0x2f6fb2},
 {n:'جمبو جیٹ',icon:'🛫',cost:75000,power:10,speed:1.9,color:0xe8edf2},
 {n:'سپرسونک',icon:'🚀',cost:600000,power:30,speed:2.8,color:0xd64550},
 {n:'برقی مستقبل',icon:'⚡',cost:4500000,power:90,speed:3.4,color:0x18b8a6}];
var RUNWAY_COST=[0,250000,3000000];
function defaultState(){return{v:1,cash:220,day:1,t:0.3,rep:35,safety:85,prestige:0,quest:0,sound:true,runways:1,
 buildings:BUILDINGS.map(function(b,i){return{owned:i<2,size:0,workers:0,manager:false,level:1};}),
 routes:ROUTE_BASE.map(function(_,i){return{unlocked:i===0,planes:i===0?[0]:[],seats:2,gates:0,price:1,express:false};}),
 stats:{earned:0,planesBought:1,entered:0,prestiges:0,checks:0},last:Date.now()};}
function repF(s){return 0.7+Math.min(60,s.rep)/100;}
function safetyF(s){return 0.65+0.35*Math.max(0,Math.min(100,s.safety))/100;}
function networkBonus(s){var u=s.routes.filter(function(r){return r.unlocked;}).length;return 1+0.12*Math.max(0,u-1);}
function chainF(s,i){var f=1;
 if(s.buildings[4].owned)f*=1.2;            /* café catering */
 if(s.buildings[10].owned)f*=1.25;          /* fuel */
 if(s.buildings[8].owned)f*=1.15;           /* tower */
 if(i===3&&s.buildings[9].owned)f*=1.5;     /* cargo -> Factory City */
 if(i===5&&s.buildings[11].owned)f*=1.5;    /* hotel -> Island Resort */
 return f;}
function routeRate(s,i){var r=s.routes[i];
 if(!r.unlocked||!r.planes.length)return 0;
 var power=r.planes.reduce(function(a,t){return a+PLANES[t].power;},0);
 return ROUTE_BASE[i]*power*(0.55+0.22*r.seats)*Math.pow(2,r.gates)*
  [0.8,1,1.35][r.price]*(r.express?1.45:1)*networkBonus(s)*chainF(s,i)*
  (1+0.4*(s.runways-1))*repF(s)*safetyF(s)*(1+0.25*s.prestige);}
function buildingRate(s,i){var b=s.buildings[i];if(!b.owned)return 0;
 return BUILDINGS[i].base*Math.pow(2,b.size)*(1+0.18*b.workers)*
  (b.manager?1.6:1)*(1+0.35*(b.level-1))*repF(s)*(1+0.25*s.prestige);}
function totalRate(s){var a=0,i;for(i=0;i<7;i++)a+=routeRate(s,i);
 for(i=0;i<BUILDINGS.length;i++)a+=buildingRate(s,i);return a;}
function costScale(s){return 1+0.35*s.prestige;}
function buildingCost(s,i){return Math.round(BUILDINGS[i].cost*costScale(s));}
function annexCost(s,i){return Math.round(Math.max(BUILDINGS[i].cost,BUILDINGS[i].base*1540)*0.9*
 Math.pow(3.2,s.buildings[i].size)*costScale(s));}
function bWorkerCost(s,i){return Math.round(BUILDINGS[i].base*308*Math.pow(2.5,s.buildings[i].workers)*costScale(s));}
function bManagerCost(s,i){return Math.round(BUILDINGS[i].base*3520*costScale(s));}
function levelCost(s,i){return Math.round(BUILDINGS[i].base*1980*Math.pow(3,s.buildings[i].level-1)*costScale(s));}
function planeCost(s,i,t){return Math.round(PLANES[t].cost*Math.pow(2.7,s.routes[i].planes.length)*costScale(s));}
function seatCost(s,i){return Math.round(300*Math.pow(2.6,i)*Math.pow(2.3,s.routes[i].seats-2)*costScale(s));}
function gateCost(s,i){return Math.round(3500*Math.pow(3.8,i)*Math.pow(3.2,s.routes[i].gates)*costScale(s));}
function unlockCost(s,i){return Math.round(UNLOCK[i]*costScale(s));}
function runwayCost(s){return s.runways>=3?Infinity:Math.round(RUNWAY_COST[s.runways]*costScale(s));}
function fmt(n){if(n<1000)return '$'+Math.floor(n);var u=['K','M','B','T','Q'];var v=n,i=-1;
 while(v>=1000&&i<u.length-1){v/=1000;i++;}return '$'+(v>=100?v.toFixed(0):v.toFixed(1))+u[i];}
/* Greedy sim: score each candidate on a deep clone, apply winner.
   Done = all buildings + all routes + Electric Future on every route.
   Safety assumed maintained by checks (safety=90). Cap 4h. */
function simulate(prestige){
 var s=defaultState();s.prestige=prestige||0;s.safety=90;s.rep=50;var t=0,steps=0;
 function done(st){return st.buildings.every(function(b){return b.owned;})&&
  st.routes.every(function(r){return r.unlocked&&r.planes.indexOf(4)>=0;});}
 function candidates(st){var list=[];
  BUILDINGS.forEach(function(b,i){var bs=st.buildings[i];
   if(!bs.owned){list.push({c:buildingCost(st,i),f:function(x){x.buildings[i].owned=true;}});return;}
   if(bs.size<3)list.push({c:annexCost(st,i),f:function(x){x.buildings[i].size++;}});
   if(bs.workers<5)list.push({c:bWorkerCost(st,i),f:function(x){x.buildings[i].workers++;}});
   if(!bs.manager)list.push({c:bManagerCost(st,i),f:function(x){x.buildings[i].manager=true;}});
   if(bs.level<4)list.push({c:levelCost(st,i),f:function(x){x.buildings[i].level++;}});});
  st.routes.forEach(function(r,i){
   if(!r.unlocked){if(i===0||st.routes[i-1].unlocked)
    list.push({c:unlockCost(st,i),f:function(x){x.routes[i].unlocked=true;
     if(!x.routes[i].planes.length)x.routes[i].planes=[0];}});return;}
   for(var tt=0;tt<5;tt++)(function(tt){var full=r.planes.length>=4;
    if(full&&tt<=Math.min.apply(null,r.planes))return;
    list.push({c:planeCost(st,i,tt),f:function(x){var rr=x.routes[i];
     if(rr.planes.length>=4)rr.planes[rr.planes.indexOf(Math.min.apply(null,rr.planes))]=tt;
     else rr.planes.push(tt);}});})(tt);
   if(r.seats<8)list.push({c:seatCost(st,i),f:function(x){x.routes[i].seats++;}});
   if(r.gates<3)list.push({c:gateCost(st,i),f:function(x){x.routes[i].gates++;}});
   if(!r.express)list.push({c:Math.round(8000*Math.pow(3.6,i)*costScale(st)),
    f:function(x){x.routes[i].express=true;}});});
  if(st.runways<3)list.push({c:runwayCost(st),f:function(x){x.runways++;}});
  return list;}
 while(t<14400&&!done(s)&&steps++<3000){
  var rate=Math.max(1,totalRate(s)),before=rate;
  var list=candidates(s);
  list.forEach(function(o){var clone=JSON.parse(JSON.stringify(s));o.f(clone);
   o.roi=(totalRate(clone)-before)/o.c;});
  list.sort(function(a,b){return b.roi-a.roi;});
  var best=list[0];if(!best)break;
  var wait=Math.max(0,(best.c-s.cash)/rate);t+=wait;s.cash+=rate*wait-best.c;best.f(s);
 }
 return{seconds:Math.round(t),minutes:+(t/60).toFixed(1),
  finalRate:Math.round(totalRate(s)),done:done(s),steps:steps};}
if(typeof module!=='undefined'&&module.exports){module.exports={BUILDINGS:BUILDINGS,CITIES:CITIES,
 PLANES:PLANES,defaultState:defaultState,routeRate:routeRate,buildingRate:buildingRate,
 totalRate:totalRate,simulate:simulate,fmt:fmt};return;}
if(typeof THREE==='undefined')return;

/* ---------- DOM / HUD ---------- */
var root=document.getElementById('airport-root')||document.getElementById('biz-root');
if(!root)return;
var css=''+
'.af-wrap{position:relative;border-radius:22px;overflow:hidden;background:#8ecdf5;box-shadow:0 18px 44px rgba(20,40,60,.28);font-family:"Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif}'+
'.af-wrap canvas{display:block;width:100%;touch-action:none}'+
'.af-top{position:absolute;top:10px;left:10px;right:10px;display:flex;gap:8px;flex-wrap:wrap;pointer-events:none;z-index:5}'+
'.af-card{background:#fffdf6;border:1px solid #d8e2ec;border-radius:12px;box-shadow:0 4px 14px #0003;padding:6px 12px;font-weight:800;color:#17304a;font-size:15px}'+
'.af-card small{display:block;font-size:11px;color:#5f7488;font-weight:700}'+
'.af-cash{color:#137a34;font-size:20px}'+
'.af-btns{position:absolute;top:64px;right:10px;display:flex;gap:6px;z-index:6;flex-wrap:wrap;justify-content:flex-end;max-width:70%}'+
'.af-btn{font:800 14px "Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif;background:#eaf3fd;border:1px solid #a9c8e8;border-bottom-width:3px;border-radius:10px;padding:9px 13px;min-height:44px;cursor:pointer;color:#173a5c}'+
'.af-goal{position:absolute;top:64px;left:10px;max-width:min(350px,62vw);background:#fffdf6;border:1px solid #d8e2ec;border-radius:12px;padding:8px 12px;font-weight:800;color:#17304a;z-index:5;box-shadow:0 4px 14px #0003;font-size:14px}'+
'.af-goal small{display:block;color:#b34a12;font-weight:800}'+
'.af-prompt{position:absolute;left:50%;bottom:96px;transform:translateX(-50%);z-index:7;background:#1f6fb2;color:#fff;border:0;border-bottom:4px solid #144a78;border-radius:14px;padding:13px 22px;font:900 16px "Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif;min-height:48px;cursor:pointer;box-shadow:0 8px 22px #0005;display:none}'+
'.af-panel{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);width:min(580px,94%);max-height:64%;overflow:auto;background:#fffdf6;border-radius:16px;border:1px solid #d8e2ec;box-shadow:0 14px 40px #0006;padding:14px;z-index:9;display:none;color:#17304a}'+
'.af-panel h3{margin:0 0 4px;font-size:19px}.af-panel p{margin:4px 0 10px;font-size:14px;line-height:1.45}'+
'.af-panel .row{display:flex;flex-wrap:wrap;gap:7px}.af-panel button{font:800 13.5px "Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif;background:#eaf3fd;border:1px solid #a9c8e8;border-bottom-width:3px;border-radius:10px;padding:9px 11px;min-height:44px;cursor:pointer;color:#173a5c}'+
'.af-panel button:disabled{opacity:.45;cursor:default}.af-panel button.warn{background:#fde8e0;border-color:#eec0ae;color:#7a3418}'+
'.af-panel button.sel{background:#1f6fb2;color:#fff;border-color:#144a78}'+
'.af-toast{position:absolute;left:50%;top:118px;transform:translateX(-50%);background:#17304a;color:#fff;border-radius:12px;padding:10px 16px;font-weight:800;z-index:10;display:none;max-width:90%;text-align:center;box-shadow:0 8px 24px #0006}'+
'.af-start{position:absolute;inset:0;background:linear-gradient(180deg,#0003,#0009);display:flex;align-items:center;justify-content:center;z-index:11}'+
'.af-start .box{background:#fffdf6;border-radius:20px;padding:24px;max-width:min(470px,92%);text-align:center;color:#17304a;box-shadow:0 20px 60px #0008}'+
'.af-start h2{margin:0 0 6px;font-size:30px}.af-start button{font:900 17px "Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif;background:#1f6fb2;color:#fff;border:0;border-bottom:4px solid #144a78;border-radius:14px;padding:14px 26px;min-height:52px;cursor:pointer;margin:5px}'+
'.af-start button.ghost{background:#eaf3fd;color:#173a5c;border:1px solid #a9c8e8;border-bottom-width:3px}'+
'.af-joy{position:absolute;left:16px;bottom:16px;width:124px;height:124px;border-radius:50%;background:#ffffff33;border:2px solid #ffffff88;z-index:6;display:none;touch-action:none}'+
'.af-joy i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px;border-radius:50%;background:#ffffffcc;display:block}'+
'.af-wrap{direction:rtl}.af-panel,.af-goal{text-align:right}.af-start .box{text-align:center}'+'.af-panel p,.af-goal,.af-toast{line-height:1.95}.af-card small{line-height:1.75}'+'.af-btn,.af-panel button,.af-prompt,.af-start button{line-height:1.85}'+'@media(max-width:640px){.af-goal{top:214px;font-size:12.5px;max-width:54vw}.af-btns{top:214px;max-width:40vw;flex-direction:column;align-items:flex-end}.af-cash{font-size:16px}.af-card{font-size:12.5px;padding:4px 8px}.af-card small{font-size:10px}}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
root.innerHTML='<div class="af-wrap" id="af-wrap">'+
 '<div class="af-top"><div class="af-card af-cash" id="af-cash">$0</div>'+
 '<div class="af-card"><span id="af-day">دن 1</span><small id="af-net">1 راستہ</small></div>'+
 '<div class="af-card">⭐ <span id="af-rep">35</span><small>ساکھ · اعتماد</small></div>'+
 '<div class="af-card">🛡️ <span id="af-safety">85</span>%<small>حفاظت — جانچ کبھی نہ چھوڑیں</small></div>'+
 '<div class="af-card" id="af-rate">$0/s<small>ایئرپورٹ کی آمدن</small></div></div>'+
 '<div class="af-goal" id="af-goal"></div>'+
 '<div class="af-btns"><button class="af-btn" id="af-travel">🧭 سفر</button>'+
 '<button class="af-btn" id="af-full">⛶ فل اسکرین</button>'+
 '<button class="af-btn" id="af-sound">🔊 آواز</button>'+
 '<button class="af-btn" id="af-help">؟ مدد</button></div>'+
 '<button class="af-prompt" id="af-prompt"></button>'+
 '<div class="af-panel" id="af-panel"></div><div class="af-toast" id="af-toast"></div>'+
 '<div class="af-joy" id="af-joy"><i></i></div>'+
 '<div class="af-start" id="af-start"><div class="box"><h2>✈️ ایئرپورٹ فیور</h2>'+
 '<p>ایک چھوٹی ہوائی پٹی۔ ایک پروپیلر جہاز۔ عالمی ایئرپورٹ بنائیں — <strong>حفاظت اور خدمت اعتماد کماتی ہیں، اور اعتماد جہاز بھرتا ہے۔</strong></p>'+
 '<p style="font-size:13.5px">چلنے کے لیے WASD / جوائے اسٹک · عمارت میں جانے کے لیے E · پیش رفت اسی آلے پر محفوظ ہوتی ہے</p>'+
 '<button id="af-play">▶ کھیلیں</button><button class="ghost" id="af-new">نیا ایئرپورٹ</button></div></div></div>';
var $=function(id){return document.getElementById(id);};
var wrap=$('af-wrap');

/* ---------- state ---------- */
var S=defaultState();
try{var raw=localStorage.getItem('wa_airportu_save');if(raw){var p=JSON.parse(raw);
 if(p&&p.buildings&&p.buildings.length===BUILDINGS.length&&p.routes&&p.routes.length===7)
  S=Object.assign(defaultState(),p);}}catch(e){}
var offlineGain=0;
(function(){var away=(Date.now()-(S.last||Date.now()))/1000;
 if(away>300){offlineGain=Math.min(away,8*3600)*0.5*totalRate(S);S.cash+=offlineGain;}})();
function save(){S.last=Date.now();try{localStorage.setItem('wa_airportu_save',JSON.stringify(S));}catch(e){}}
setInterval(save,5000);addEventListener('beforeunload',save);
document.addEventListener('visibilitychange',function(){if(document.hidden)save();});

/* quality tiers: High desktop, Medium phone default, Low escape */
var MOBILE=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)||Math.min(innerWidth,innerHeight)<520;
var Q='high';try{var q=localStorage.getItem('wa_airportu_quality');
 if(q)Q=q;else if(MOBILE)Q=((navigator.hardwareConcurrency||4)<=2||(navigator.deviceMemory||4)<=2)?'low':'medium';}catch(e){}
var SHADOWS=Q==='high'&&!MOBILE;
var DETAIL=Q==='high'?1:Q==='medium'?0.6:0.35;

/* ---------- three setup (clarity: AA, anisotropy, bright, light fog) ---------- */
var renderer=new THREE.WebGLRenderer({antialias:Q!=='low',powerPreference:Q==='low'?'low-power':'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,Q==='high'?2:Q==='medium'?1.5:1));
var MAXANISO=Math.min(renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():4,
 Q==='high'?16:Q==='medium'?8:2);
if(SHADOWS){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;}
if(THREE.ACESFilmicToneMapping!==undefined){renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;}
if(THREE.SRGBColorSpace!==undefined)renderer.outputColorSpace=THREE.SRGBColorSpace;
wrap.insertBefore(renderer.domElement,wrap.firstChild);
var scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcfe6f7,190,540);
var camera=new THREE.PerspectiveCamera(52,1.6,0.1,900);
var hemi=new THREE.HemisphereLight(0xd8efff,0x7a9a68,1.05);scene.add(hemi);
var sun=new THREE.DirectionalLight(0xfff4dc,2.0);sun.position.set(70,100,50);scene.add(sun);scene.add(sun.target);
if(SHADOWS){sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;
 sun.shadow.camera.near=5;sun.shadow.camera.far=300;sun.shadow.bias=-0.0004;}
var world=new THREE.Group();scene.add(world);
var interior=new THREE.Group();interior.visible=false;scene.add(interior);

/* helpers */
var MATS={};
function mat(c,rough){var k=c+'_'+(rough||0.8);if(!MATS[k])MATS[k]=new THREE.MeshStandardMaterial({color:c,roughness:rough||0.8,metalness:0.06});return MATS[k];}
function box(w,h,d,c,x,y,z,parent){var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));
 m.position.set(x||0,y||0,z||0);if(SHADOWS){m.castShadow=true;m.receiveShadow=true;}(parent||world).add(m);return m;}
function cyl(rt,rb,h,c,x,y,z,parent,seg){var m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||16),mat(c));
 m.position.set(x||0,y||0,z||0);if(SHADOWS){m.castShadow=true;m.receiveShadow=true;}(parent||world).add(m);return m;}
function cone(r,h,c,x,y,z,parent,seg){var m=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg||12),mat(c));
 m.position.set(x||0,y||0,z||0);if(SHADOWS)m.castShadow=true;(parent||world).add(m);return m;}
function canvasTex(w,h,draw,rep){var cv=document.createElement('canvas');cv.width=w;cv.height=h;
 draw(cv.getContext('2d'),w,h);var t=new THREE.CanvasTexture(cv);
 if(THREE.SRGBColorSpace!==undefined)t.colorSpace=THREE.SRGBColorSpace;
 if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);}
 t.anisotropy=MAXANISO;return t;}
function signSprite(text,sub,bg){var t=canvasTex(640,200,function(g){
 g.fillStyle=bg||'#123a5c';g.beginPath();g.roundRect(6,6,628,188,28);g.fill();
 g.strokeStyle='#ffffff';g.lineWidth=8;g.stroke();
 g.fillStyle='#ffffff';g.textAlign='center';g.font='700 52px "Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif';
 g.fillText(text,320,sub?88:122);
 if(sub){g.fillStyle='#ffd54f';g.font='700 38px "Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif';g.fillText(sub,320,156);}});
 var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true}));
 sp.scale.set(11,3.44,1);return sp;}
function rand(seed){var x=seed;return function(){x=(x*16807)%2147483647;return x/2147483647;};}

/* ---------- world: ground, runways, apron ---------- */
var grassTex=canvasTex(1024,1024,function(g,w,h){g.fillStyle='#5da34a';g.fillRect(0,0,w,h);
 var r=rand(77);for(var i=0;i<9000;i++){g.fillStyle=['#4f9440','#69b354','#77c05e','#589c46'][i%4];
  g.fillRect(r()*w,r()*h,4+r()*10,3+r()*6);}
 for(var j=0;j<20;j++){g.fillStyle='rgba(190,170,90,.13)';g.beginPath();
  g.ellipse(r()*w,r()*h,40+r()*90,20+r()*44,r()*3,0,7);g.fill();}},30);
var ground=new THREE.Mesh(new THREE.PlaneGeometry(420,260),
 new THREE.MeshStandardMaterial({map:grassTex,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.set(0,-0.02,0);ground.receiveShadow=true;world.add(ground);
/* distant hills + snow peaks (crisp silhouettes, light fog) */
(function(){var r=rand(9);
 for(var i=0;i<14;i++){var x=-190+i*28+r()*10,h=26+r()*30;
  cone(24+r()*14,h,0x6d8296,x,h/2,-128-r()*30,world,7);
  cone(8,h*0.34,0xffffff,x,h*0.84,-128,world,7);}
 for(var j=0;j<8;j++){var x2=-180+j*48+r()*12,h2=16+r()*16;
  cone(20+r()*10,h2,0x7d9470,x2,h2/2,118+r()*20,world,7);}})();
/* sky, sun, moon, stars, clouds */
var skyMat=new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,color:0x8ecdf5});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(560,24,16),skyMat));
var sunDisc=new THREE.Mesh(new THREE.CircleGeometry(20,28),new THREE.MeshBasicMaterial({color:0xfff0b0,fog:false,transparent:true}));
scene.add(sunDisc);
var moon=new THREE.Mesh(new THREE.CircleGeometry(12,28),new THREE.MeshBasicMaterial({color:0xf2f5ff,fog:false,transparent:true,opacity:0}));
scene.add(moon);
var starGeo=new THREE.BufferGeometry();(function(){var pts=[],r=rand(5);
 for(var i=0;i<420;i++){var a=r()*Math.PI*2,e=0.18+r()*1.3;
  pts.push(Math.cos(a)*Math.cos(e)*520,Math.sin(e)*520,Math.sin(a)*Math.cos(e)*520);}
 starGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));})();
var starMat=new THREE.PointsMaterial({color:0xffffff,size:2,fog:false,transparent:true,opacity:0});
scene.add(new THREE.Points(starGeo,starMat));
var clouds=[];
(function(){var cm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:0.95});
 var r=rand(21),n=Math.round(12*DETAIL)+4;
 for(var i=0;i<n;i++){var g=new THREE.Group();
  for(var j=0;j<4;j++){var s=new THREE.Mesh(new THREE.SphereGeometry(4+r()*3.4,12,9),cm);
   s.scale.y=0.42;s.position.set(j*5-7,r()*1.4,r()*3);g.add(s);}
  g.position.set(-170+r()*340,58+r()*22,-110+r()*170);world.add(g);clouds.push(g);}})();
/* trees around the airfield (instanced) */
var lampGlows=[];
(function(){var r=rand(43),n=Math.round(130*DETAIL)+26;
 var trunkG=new THREE.CylinderGeometry(0.22,0.34,1.8,7),leafG=new THREE.ConeGeometry(1.8,4.6,9),
     ballG=new THREE.SphereGeometry(2,10,8);
 var trunks=new THREE.InstancedMesh(trunkG,mat(0x7a5230),n),
     pines=new THREE.InstancedMesh(leafG,mat(0x2e6b38),n),
     balls=new THREE.InstancedMesh(ballG,mat(0x4d9448),n);
 var d=new THREE.Object3D(),pi=0,bi=0,placed=0,guard=0;
 while(placed<n&&guard++<n*16){var x=-150+r()*300,z=-95+r()*190;
  if(z>-62&&z<62&&x>-118&&x<118)continue;               /* keep airfield clear */
  var s=0.9+r()*1.1;d.position.set(x,0.9*s,z);d.scale.setScalar(s);d.rotation.y=r()*6;d.updateMatrix();
  trunks.setMatrixAt(placed,d.matrix);
  if(r()<0.55){d.position.y=4*s;d.updateMatrix();pines.setMatrixAt(pi++,d.matrix);}
  else{d.position.y=3.5*s;d.updateMatrix();balls.setMatrixAt(bi++,d.matrix);}
  placed++;}
 trunks.count=placed;pines.count=pi;balls.count=bi;
 if(SHADOWS){pines.castShadow=balls.castShadow=true;}
 world.add(trunks);world.add(pines);world.add(balls);})();

/* runway with crisp painted markings (canvas texture, anisotropy) */
function runwayTexture(label){return canvasTex(2048,256,function(g,w,h){
 g.fillStyle='#3c4249';g.fillRect(0,0,w,h);
 var r=rand(4);for(var i=0;i<5000;i++){g.fillStyle=i%2?'#434a52':'#363c43';
  g.fillRect(r()*w,r()*h,5,3);}
 g.fillStyle='#ffffff';g.fillRect(0,10,w,9);g.fillRect(0,h-19,w,9);
 for(var x=90;x<w-90;x+=150)g.fillRect(x,h/2-7,84,14);          /* centreline */
 for(var k=0;k<8;k++){g.fillRect(34,26+k*26,120,13);            /* threshold bars */
  g.fillRect(w-154,26+k*26,120,13);}
 g.font='900 92px "Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif';g.textAlign='center';
 g.fillText(label,300,h/2+34);g.fillText(label,w-300,h/2+34);});}
var runwayGroups=[];
function makeRunway(z,label){
 var g=new THREE.Group();world.add(g);
 var rw=new THREE.Mesh(new THREE.PlaneGeometry(196,17),
  new THREE.MeshStandardMaterial({map:runwayTexture(label),roughness:0.92}));
 rw.rotation.x=-Math.PI/2;rw.position.set(0,0.05,z);rw.receiveShadow=true;g.add(rw);
 /* edge lights */
 var lightMat=new THREE.MeshBasicMaterial({color:0xffe9a8});
 for(var x=-94;x<=94;x+=11.75){[-9.4,9.4].forEach(function(off){
  var bulb=new THREE.Mesh(new THREE.SphereGeometry(0.34,8,8),lightMat);
  bulb.position.set(x,0.45,z+off);g.add(bulb);lampGlows.push(bulb);});}
 runwayGroups.push(g);return g;}
makeRunway(-38,'09');
makeRunway(-64,'18');
makeRunway(74,'27');
/* taxiway + apron with painted lines */
(function(){
 var taxi=new THREE.Mesh(new THREE.PlaneGeometry(196,9),
  new THREE.MeshStandardMaterial({color:0x565e66,roughness:0.95}));
 taxi.rotation.x=-Math.PI/2;taxi.position.set(0,0.04,-21);taxi.receiveShadow=true;world.add(taxi);
 var apronTex=canvasTex(1024,256,function(g,w,h){g.fillStyle='#7c848c';g.fillRect(0,0,w,h);
  g.strokeStyle='#6a727a';g.lineWidth=4;
  for(var x=0;x<=w;x+=128){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
  g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();
  g.strokeStyle='#ffd54f';g.lineWidth=9;g.setLineDash([46,30]);
  g.beginPath();g.moveTo(0,44);g.lineTo(w,44);g.stroke();g.setLineDash([]);
  g.fillStyle='#ffffff';g.font='900 40px "Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif';g.textAlign='center';
  for(var i=0;i<8;i++)g.fillText('G'+(i+1),64+i*128,h-34);},3);
 var apron=new THREE.Mesh(new THREE.PlaneGeometry(196,26),
  new THREE.MeshStandardMaterial({map:apronTex,roughness:0.95}));
 apron.rotation.x=-Math.PI/2;apron.position.set(0,0.045,-3);apron.receiveShadow=true;world.add(apron);
 /* connector strips */
 [-60,0,60].forEach(function(x){var c=new THREE.Mesh(new THREE.PlaneGeometry(10,16),
  new THREE.MeshStandardMaterial({color:0x565e66,roughness:0.95}));
  c.rotation.x=-Math.PI/2;c.position.set(x,0.04,-29);world.add(c);});
 /* roads in front of buildings + car park surface */
 var road=new THREE.Mesh(new THREE.PlaneGeometry(210,8),
  new THREE.MeshStandardMaterial({color:0x4a5158,roughness:0.95}));
 road.rotation.x=-Math.PI/2;road.position.set(0,0.04,33);world.add(road);
})();
/* windsock */
var windsock=(function(){cyl(0.12,0.16,7,0xe8edf2,-52,3.5,-14,world,8);
 var sock=cone(0.85,3.4,0xf2762e,-50.2,6.6,-14,world,10);
 sock.rotation.z=Math.PI/2.25;return sock;})();

/* ---------- buildings (13 enterable) ---------- */
var windowMat=new THREE.MeshStandardMaterial({color:0x8fc3e8,roughness:0.18,metalness:0.35,emissive:0x000000});
var doors=[],annexGroups=[],buildingSigns=[];
function refreshAnnexes(){
 annexGroups.forEach(function(g,i){world.remove(g);});annexGroups=[];
 BUILDINGS.forEach(function(b,i){var g=new THREE.Group();world.add(g);annexGroups.push(g);
  var size=S.buildings[i].size;if(!S.buildings[i].owned||!size)return;
  for(var k=0;k<size;k++){var side=k%2?1:-1,row=Math.floor(k/2);
   var ax=b.x+side*(b.w/2+3.4),az=b.z+row*2;
   box(5.6,b.h*0.72,b.d*0.8,b.c,ax,b.h*0.36,az,g);
   box(6,b.h*0.14,b.d*0.88,b.roof,ax,b.h*0.79,az,g);
   box(4.6,b.h*0.3,0.12,0x8fc3e8,ax,b.h*0.42,az-b.d*0.41,g);}
  var tag=signSprite('×'+Math.pow(2,size)+' سائز','','#137a34');
  tag.scale.set(6.4,2,1);tag.position.set(b.x,b.h+7,b.z);g.add(tag);});
 buildingSigns.forEach(function(sp,i){
  sp.material.opacity=S.buildings[i].owned?1:0.92;});
}
BUILDINGS.forEach(function(b,i){
 var g=new THREE.Group();world.add(g);
 box(b.w+3,0.35,b.d+3,0xb9c2cc,b.x,0.17,b.z,g);                    /* pad */
 box(b.w,b.h,b.d,b.c,b.x,b.h/2,b.z,g);                             /* body */
 box(b.w+0.8,b.h*0.13,b.d+0.8,b.roof,b.x,b.h+b.h*0.06,b.z,g);      /* roof slab */
 /* glass front (facing apron, -z) */
 var glass=new THREE.Mesh(new THREE.BoxGeometry(b.w*0.82,b.h*0.52,0.14),windowMat);
 glass.position.set(b.x,b.h*0.46,b.z-b.d/2-0.08);g.add(glass);
 for(var mull=0;mull<=6;mull++)
  box(0.18,b.h*0.52,0.2,0x44505c,b.x-b.w*0.41+mull*(b.w*0.82/6),b.h*0.46,b.z-b.d/2-0.1,g);
 box(2.4,3.1,0.18,0x2b4a68,b.x,1.55,b.z-b.d/2-0.12,g);             /* door */
 box(4.6,0.3,2.2,b.roof,b.x,3.5,b.z-b.d/2-1.1,g);                 /* canopy */
 /* side windows */
 var rows=Math.max(1,Math.floor(b.h/3));
 for(var ri=0;ri<rows;ri++)for(var ci=0;ci<3;ci++){
  var win=new THREE.Mesh(new THREE.BoxGeometry(0.12,1.1,1.3),windowMat);
  win.position.set(b.x+b.w/2+0.06,2+ri*2.8,b.z-b.d/3+ci*(b.d/3));g.add(win);}
 var sign=signSprite(b.icon+' '+b.n.toUpperCase(),i<2?'★ آپ کا':'',i<2?'#123a5c':'#5c4a12');
 sign.position.set(b.x,b.h+3.1,b.z);g.add(sign);buildingSigns.push(sign);
 doors.push({x:b.x,z:b.z-b.d/2-2.4,building:i});
 /* themed extras */
 if(i===8){ /* tower cab + radar */
  var cab=cyl(3.4,2.6,3,0x8fc3e8,b.x,b.h+1.8,b.z,g,10);cab.material=windowMat;
  cyl(3.8,3.8,0.5,0x2b4a68,b.x,b.h+3.5,b.z,g,10);
  cyl(0.14,0.14,4.5,0xe8edf2,b.x,b.h+5.8,b.z,g,6);
  var radar=box(3.6,0.22,0.7,0xe8edf2,b.x,b.h+7.6,b.z,g);g.userData.radar=radar;
  window.__afRadar=radar;}
 if(i===10){ /* fuel tanks */
  [-5,0,5].forEach(function(off){var tank=cyl(2.6,2.6,4.6,0xf2f4f6,b.x+off,2.3,b.z+8.5,g,18);
   cyl(2.7,2.7,0.5,0xc94f36,b.x+off,4.85,b.z+8.5,g,18);});}
 if(i===7){ /* hangar big door */
  box(11,6,0.22,0x8d99a6,b.x,3,b.z-b.d/2-0.14,g);
  for(var sl=0;sl<5;sl++)box(11,0.18,0.26,0x6a7682,b.x,1+sl*1.15,b.z-b.d/2-0.16,g);}
 if(i===12){ /* parking cars */
  var carCols=[0xe86a5a,0x4fa3c9,0xf2c14e,0xe8edf2,0x7ac74f,0x35506e];
  for(var car=0;car<10;car++){var cx=b.x-7.5+(car%5)*3.8,cz=b.z-3+Math.floor(car/5)*6;
   box(2,0.75,3.6,carCols[car%6],cx,0.55,cz,g);
   box(1.7,0.65,1.9,0x22303e,cx,1.2,cz-0.2,g);}}
 if(i===11){ /* hotel balconies */
  for(var fl=0;fl<3;fl++)box(b.w*0.86,0.28,1.6,0xd8c9a8,b.x,3.4+fl*3.2,b.z-b.d/2-0.8,g);}
 if(i===0){ /* terminal control bridge + flag poles */
  [-11,11].forEach(function(off){cyl(0.09,0.09,8,0xe8edf2,b.x+off,4,b.z-b.d/2-3,g,6);
   box(2.2,1.3,0.08,0x1f6fb2,b.x+off+1.15,7.2,b.z-b.d/2-3,g);});}
 /* lamps in front */
 [-b.w/2,b.w/2].forEach(function(off){
  cyl(0.1,0.13,4.6,0x333c44,b.x+off,2.3,b.z-b.d/2-3.4,g,7);
  var glow=new THREE.Mesh(new THREE.SphereGeometry(0.36,10,8),
   new THREE.MeshBasicMaterial({color:0xffe6a8,transparent:true,opacity:0.2}));
  glow.position.set(b.x+off,4.75,b.z-b.d/2-3.4);g.add(glow);lampGlows.push(glow);});
});

/* ---------- planes ---------- */
function makePlane(type){
 var g=new THREE.Group(),c=PLANES[type].color,props=[];
 var white=0xf4f7fa,glass=0x1d3448;
 var L=type===0?7:type===1?10:type===2?14:type===3?12:11;
 var R=type===0?0.85:type===2?1.7:1.25;
 var body=cyl(R,R,L,type===2?white:c,0,R+0.9,0,g,20);body.rotation.z=Math.PI/2;
 var nose=cone(R,type===3?4.2:2.4,type===2?white:c,L/2+(type===3?2:1.1),R+0.9,0,g,18);
 nose.rotation.z=-Math.PI/2;
 if(type===2){var hump=cyl(1.05,1.15,5.5,white,L/2-2.6,R*2+0.55,0,g,16);hump.rotation.z=Math.PI/2;}
 /* cockpit + window stripe (crisp contrast) */
 box(1.5,0.62,R*1.55,glass,L/2-0.5,R+1.45,0,g);
 box(L*0.72,0.5,0.1,glass,-0.4,R+1.35,R+0.02,g);
 box(L*0.72,0.5,0.1,glass,-0.4,R+1.35,-R-0.02,g);
 box(L*0.8,0.42,0.1,c,-0.4,R+0.55,R+0.02,g);
 box(L*0.8,0.42,0.1,c,-0.4,R+0.55,-R-0.02,g);
 /* wings */
 var wingSpan=type===0?9:type===2?16:12.5;
 if(type===3){var delta=box(4.6,0.22,wingSpan,c,-1.4,R+0.55,0,g);delta.rotation.y=0;}
 else{[-1,1].forEach(function(side){
   var wing=box(2.6,0.2,wingSpan/2,0xd8e2ec,-0.4,R+0.6,side*wingSpan/4,g);
   wing.rotation.y=side*-0.32;wing.rotation.x=side*0.06;
   box(0.5,1.15,0.16,c,-1.5,R+1.05,side*(wingSpan/2-0.2),g);});}
 /* tail */
 var fin=box(2.2,2.7,0.24,c,-L/2+0.7,R+2.3,0,g);fin.rotation.z=0.42;
 box(1.5,0.18,4.6,0xd8e2ec,-L/2+0.5,R+1.15,0,g);
 /* engines / prop */
 if(type===0){
  var prop=new THREE.Group();prop.position.set(L/2+2.35,R+0.9,0);g.add(prop);
  box(0.12,3.6,0.34,0x33302c,0,0,0,prop);box(0.12,0.34,3.6,0x33302c,0,0,0,prop);
  var hub=new THREE.Mesh(new THREE.SphereGeometry(0.34,10,8),mat(0xc9a227));prop.add(hub);
  props.push(prop);
  box(3.4,0.5,1.7,0x8a5a34,0.4,R+2.1,0,g); /* cabin roof */
 }else{
  var engPos=type===2?[-5.6,-2.6,2.6,5.6]:[-3.4,3.4];
  engPos.forEach(function(z){var e=cyl(0.62,0.55,2.1,0x44505c,0.35,R+0.05,z,g,14);
   e.rotation.z=Math.PI/2;
   var intake=cyl(0.5,0.5,0.14,0x141c24,1.42,R+0.05,z,g,14);intake.rotation.z=Math.PI/2;});
 }
 if(type===4){ /* electric glow ring + solar wing */
  var ring=new THREE.Mesh(new THREE.TorusGeometry(R+0.25,0.13,8,26),
   new THREE.MeshBasicMaterial({color:0x2ee6c8}));
  ring.position.set(1.6,R+0.9,0);ring.rotation.y=Math.PI/2;g.add(ring);
  box(2.8,0.12,wingSpan*0.92,0x144a78,-0.4,R+0.86,0,g);}
 /* landing gear */
 [[L/2-1.4,0],[-0.6,1.3],[-0.6,-1.3]].forEach(function(p){
  cyl(0.09,0.09,0.95,0x8899aa,p[0],0.55,p[1],g,6);
  var wheel=cyl(0.42,0.42,0.3,0x1c2126,p[0],0.42,p[1],g,14);wheel.rotation.x=Math.PI/2;});
 var beacon=new THREE.Mesh(new THREE.SphereGeometry(0.2,8,8),
  new THREE.MeshBasicMaterial({color:0xff4444}));
 beacon.position.set(0,R*2+1.15,0);g.add(beacon);
 g.userData={props:props,beacon:beacon,type:type};
 return g;}
/* parked planes at gates (fleet visual, capped) + flying circuit */
var parkedGroup=new THREE.Group();world.add(parkedGroup);
function refreshParked(){
 while(parkedGroup.children.length)parkedGroup.remove(parkedGroup.children[0]);
 var fleet=[];S.routes.forEach(function(r){if(r.unlocked)r.planes.forEach(function(t){fleet.push(t);});});
 fleet.sort(function(a,b){return b-a;});
 fleet.slice(0,6).forEach(function(type,i){
  var plane=makePlane(type);
  plane.position.set(-52+i*21,0.1,-6);plane.rotation.y=Math.PI; /* nose to terminal */
  parkedGroup.add(plane);
  /* jet bridge */
  var bridge=box(1.4,1.6,9,0xd8e2ec,-52+i*21+3.4,2.6,1.5,parkedGroup);
  bridge.rotation.y=0.25;});
}
var flyers=[];
(function(){
 for(var i=0;i<3;i++){var plane=makePlane(i===0?1:i===1?2:0);
  world.add(plane);flyers.push({g:plane,ph:i/3});}})();
/* ground vehicles: fuel truck, catering truck, baggage train, robots */
var vehicles=[];
function makeTruck(color,label){
 var g=new THREE.Group();
 box(2.1,1.7,2,0xf4f7fa,2.6,1.25,0,g);box(0.9,0.8,1.9,0x1d3448,3.35,1.55,0,g);
 box(4.6,2.1,2.2,color,-1,1.45,0,g);
 [[2.6,1.05],[2.6,-1.05],[-2.2,1.05],[-2.2,-1.05]].forEach(function(p){
  var w=cyl(0.52,0.52,0.34,0x1c2126,p[0],0.52,p[1],g,14);w.rotation.x=Math.PI/2;});
 var tag=signSprite(label,'','#17304a');tag.scale.set(4.6,1.44,1);tag.position.set(-1,3.4,0);g.add(tag);
 world.add(g);return g;}
vehicles.push({g:makeTruck(0xc94f36,'⛽ ایندھن'),lane:-14,ph:0,sp:7});
vehicles.push({g:makeTruck(0xf2a65e,'🍽️ کھانا'),lane:-11,ph:0.45,sp:-6});
vehicles.push({g:makeTruck(0x2f7d3a,'🧳 سامان'),lane:-17.5,ph:0.75,sp:5.4});
var baggageRobots=[];
(function(){for(var i=0;i<3;i++){var g=new THREE.Group();
  box(1.1,0.8,0.8,0xe8edf2,0,0.65,0,g);
  box(0.7,0.3,0.06,0x12303e,0,0.85,0.43,g);
  cyl(0.05,0.05,0.6,0x8899aa,0,1.35,0,g,6);
  var bulb=new THREE.Mesh(new THREE.SphereGeometry(0.14,8,8),
   new THREE.MeshBasicMaterial({color:0x2ee6c8}));bulb.position.y=1.72;g.add(bulb);
  [[-0.4,0.42],[0.4,0.42],[-0.4,-0.42],[0.4,-0.42]].forEach(function(p){
   var w=cyl(0.24,0.24,0.18,0x1c2126,p[0],0.24,p[1],g,10);w.rotation.x=Math.PI/2;});
  world.add(g);baggageRobots.push({g:g,ph:i/3,bulb:bulb});}})();

/* ---------- people, avatar, robot manager ---------- */
function makePerson(shirt,hat){var g=new THREE.Group();
 cyl(0.3,0.4,1,shirt,0,0.95,0,g,10);
 var head=new THREE.Mesh(new THREE.SphereGeometry(0.34,12,9),mat(0xf2c79b));head.position.y=1.85;g.add(head);
 cyl(0.52,0.56,0.14,hat,0,2.14,0,g,12);cyl(0.34,0.36,0.34,hat,0,2.32,0,g,12);
 var armL=box(0.22,0.85,0.22,shirt,-0.52,1.05,0,g),armR=box(0.22,0.85,0.22,shirt,0.52,1.05,0,g);
 armL.geometry=armL.geometry.clone();armR.geometry=armR.geometry.clone();
 armL.geometry.translate(0,-0.32,0);armR.geometry.translate(0,-0.32,0);
 armL.position.y=armR.position.y=1.38;
 var legL=box(0.26,0.62,0.26,0x3a4a63,-0.2,0.32,0,g),legR=box(0.26,0.62,0.26,0x3a4a63,0.2,0.32,0,g);
 g.userData={armL:armL,armR:armR,legL:legL,legR:legR};return g;}
var people=[];
(function(){var r=rand(61),cols=[0xe86a5a,0x4fa3c9,0xf2c14e,0x7ac74f,0xb57edc,0xf28bb4];
 var n=Math.round(14*DETAIL)+5;
 for(var i=0;i<n;i++){var g=makePerson(cols[i%6],0x8a5a34);
  var suit=box(0.55,0.8,0.3,cols[(i+2)%6],0.75,0.45,0,g); /* suitcase */
  g.position.set(-70+r()*140,0.1,12.5+r()*3);world.add(g);
  people.push({g:g,ph:r()*6,x0:g.position.x,range:4+r()*8});}})();
var avatar=makePerson(0xf2762e,0x1f6fb2);avatar.position.set(-14,0.1,12);world.add(avatar);
var robot=makePerson(0x9fb4c4,0x2ee6c8);robot.visible=false;world.add(robot);
(function(){box(0.5,0.16,0.06,0x12303e,0,1.9,0.32,robot);
 cyl(0.04,0.04,0.6,0x8899aa,0,2.75,0,robot,6);
 var bulb=new THREE.Mesh(new THREE.SphereGeometry(0.13,8,8),new THREE.MeshBasicMaterial({color:0x2ee6c8}));
 bulb.position.y=3.1;robot.add(bulb);robot.userData.bulb=bulb;})();

/* ---------- interior (themed per building via sign + board) ---------- */
var intRobot=null,intPeople=[],intSign=null,intBoard=null;
function boardTexture(title,lines){return canvasTex(1024,300,function(g,w,h){
 g.fillStyle='#122636';g.fillRect(0,0,w,h);
 g.fillStyle='#ffd54f';g.font='700 46px "Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif';g.textAlign='right';
 g.fillText(title,w-36,72);g.font='700 36px "Noto Nastaliq Urdu","Noto Naskh Arabic",Nunito,system-ui,sans-serif';g.fillStyle='#eaf6ff';
 lines.forEach(function(s,i){g.fillText(s,w-36,142+i*47);});});}
(function(){
 var floor=new THREE.Mesh(new THREE.PlaneGeometry(32,21),
  new THREE.MeshStandardMaterial({map:canvasTex(512,512,function(g,w,h){
   g.fillStyle='#dfe7ee';g.fillRect(0,0,w,h);g.strokeStyle='#b9c8d6';g.lineWidth=4;
   for(var i=0;i<=4;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,h);g.stroke();
    g.beginPath();g.moveTo(0,i*128);g.lineTo(w,i*128);g.stroke();}
   g.fillStyle='#1f6fb2';g.fillRect(0,h-40,w,40);},4),roughness:0.85}));
 floor.rotation.x=-Math.PI/2;interior.add(floor);
 box(32,16,0.6,0xf2f5f8,0,8,-10.5,interior);
 box(0.6,16,21,0xe6edf3,-16,8,0,interior);box(0.6,16,21,0xe6edf3,16,8,0,interior);
 for(var i=-2;i<=2;i++){var win=box(4,4.2,0.15,0x8fc3e8,i*6,6,-10.15,interior);
  win.material=windowMat;box(4.3,0.26,0.2,0x44505c,i*6,8.25,-10.1,interior);}
 intBoard=new THREE.Mesh(new THREE.PlaneGeometry(14,4.1),
  new THREE.MeshBasicMaterial({map:boardTexture('روانگی',
   ['دھوپ والا ساحل — وقت پر','کھیتوں کا شہر — سوار ہوں',
    'دارالحکومت — وقت پر','جزیرہ ریزورٹ — وقت پر'])}));
 intBoard.position.set(0,7,-9.92);interior.add(intBoard);
 /* counters, seats, cafe tables, shop shelves, plants */
 box(10,1.5,1.7,0x2b4a68,-7,0.75,-6.5,interior);box(10.4,0.22,2,0xffd54f,-7,1.6,-6.5,interior);
 intSign=signSprite('✈️ ٹرمینل','','#123a5c');intSign.scale.set(7.5,2.34,1);
 intSign.position.set(-7,4,-6.5);interior.add(intSign);
 for(var b=0;b<3;b++){box(4.6,0.2,1.1,0x1f6fb2,-7+b*7,0.8,2.8,interior);
  box(4.6,0.95,0.16,0x1f6fb2,-7+b*7,1.35,3.35,interior);
  box(0.2,0.8,1,0x44505c,-9+b*7,0.4,2.8,interior);box(0.2,0.8,1,0x44505c,-5+b*7,0.4,2.8,interior);}
 [-13,13].forEach(function(x){cyl(0.7,0.85,1.05,0xb56545,x,0.52,-7.5,interior,10);
  cone(1.25,2.8,0x3e8f4f,x,2.5,-7.5,interior,9);});
 for(var sh=0;sh<3;sh++){box(0.5,3.4,5,0xe8dcc0,14.6,1.7,-4+sh*0,interior);
  for(var it=0;it<4;it++)box(0.55,0.7,0.8,[0xe86a5a,0xf2c14e,0x4fa3c9,0x7ac74f][it],
   14.35,0.9+it*0.85,-5.6+sh*1.6,interior);}
 var poster=signSprite('🛡️ حفاظت سب سے پہلے','اعتماد جہاز بھرتا ہے','#137a34');
 poster.scale.set(7.5,2.34,1);poster.position.set(10.8,3.8,-9.9);interior.add(poster);
 var display=makePlane(0);display.position.set(7.5,0.1,-3.2);display.rotation.y=0.65;
 display.scale.setScalar(0.82);interior.add(display);
 var light=new THREE.PointLight(0xfff2d8,70,65);light.position.set(0,8.5,2);interior.add(light);
 intRobot=makePerson(0x9fb4c4,0x2ee6c8);intRobot.position.set(-2.5,0,-4.6);
 intRobot.visible=false;interior.add(intRobot);
 var cols=[0xe86a5a,0x4fa3c9,0xf2c14e];
 for(var pi=0;pi<3;pi++){var pp=makePerson(cols[pi],0x8a5a34);
  box(0.55,0.8,0.3,cols[(pi+1)%3],0.75,0.45,0,pp);
  pp.position.set(-9.5+pi*3.6,0,-4.2);pp.rotation.y=Math.PI;interior.add(pp);intPeople.push(pp);}
})();
function themeInterior(i){
 var b=BUILDINGS[i];
 interior.remove(intSign);
 intSign=signSprite(b.icon+' '+b.n.toUpperCase(),S.buildings[i].owned?'':'فروخت کے لیے',
  S.buildings[i].owned?'#123a5c':'#5c4a12');
 intSign.scale.set(7.5,2.34,1);intSign.position.set(-7,4,-6.5);interior.add(intSign);
 var lines={
  2:['تمام بیگ جانچے گئے ✓','حفاظت ہمیشہ پہلے','اعتماد جہاز بھرتا ہے',''],
  7:['انجن جانچ ✓','پر جانچے گئے ✓','ایندھن جانچا گیا ✓','اڑنے کے لیے تیار ✓'],
  8:['رن وے 09 — صاف','ہوا پُرسکون','تمام جہاز رہنمائی میں','حفاظت سب سے پہلے'],
  9:['کارگو فیکٹری شہر کو','ڈبے گنے گئے ✓','احتیاط سے لادا گیا','وقت پر']}[i]||
  ['دھوپ والا ساحل — وقت پر','کھیتوں کا شہر — سوار ہوں',
   'دارالحکومت — وقت پر','جزیرہ ریزورٹ — وقت پر'];
 intBoard.material.map=boardTexture(i===8?'کنٹرول ٹاور':i===7?'حفاظتی جانچ':'روانگی',lines);
 intBoard.material.needsUpdate=true;
}

/* ---------- quests / goal ---------- */
var QUESTS=[
 {t:'دھوپ والے ساحل کی پروازوں سے پہلے $600 کمائیں',chk:function(){return S.stats.earned>=600;},reward:180},
 {t:'حفاظتی جانچ کریں (سیکیورٹی، ہینگر یا ٹاور)',chk:function(){return S.stats.checks>=1;},reward:250},
 {t:'کھیتوں کے شہر کا راستہ کھولیں',chk:function(){return S.routes[1].unlocked;},reward:700},
 {t:'سیکیورٹی یا گیٹس خریدیں',chk:function(){return S.buildings[2].owned||S.buildings[3].owned;},reward:900},
 {t:'کہیں بھی روبوٹ مینیجر رکھیں',chk:function(){return S.buildings.some(function(b){return b.manager;});},reward:2500},
 {t:'ایک جیٹ کے مالک بنیں',chk:function(){return S.routes.some(function(r){return r.planes.indexOf(1)>=0;});},reward:6000},
 {t:'دارالحکومت تک پہنچیں',chk:function(){return S.routes[4].unlocked;},reward:30000},
 {t:'رن وے 2 بنائیں (کنٹرول ٹاور)',chk:function(){return S.runways>=2;},reward:60000},
 {t:'ایک جمبو جیٹ کے مالک بنیں',chk:function(){return S.routes.some(function(r){return r.planes.indexOf(2)>=0;});},reward:120000},
 {t:'عالمی مرکز کا راستہ کھولیں',chk:function(){return S.routes[6].unlocked;},reward:400000}];
function goalText(){
 var nextRoute=S.routes.findIndex(function(r){return !r.unlocked;});
 var nextB=S.buildings.findIndex(function(b){return !b.owned;});
 if(nextRoute>0&&(nextB<0||unlockCost(S,nextRoute)<=buildingCost(S,nextB)*2.2))
  return{main:'🎯 راستہ کھولیں: '+CITIES[nextRoute],
   sub:'ٹرمینل میں '+fmt(unlockCost(S,nextRoute))+' میں کھولیں · حفاظت اونچی رکھیں!'};
 if(nextB>=0)return{main:'🎯 خریدیں: '+BUILDINGS[nextB].n+' '+BUILDINGS[nextB].icon,
  sub:'قیمت '+fmt(buildingCost(S,nextB))+' · اس کے دروازے تک جائیں اور E دبائیں'};
 if(nextRoute>0)return{main:'🎯 راستہ کھولیں: '+CITIES[nextRoute],
  sub:'ٹرمینل میں '+fmt(unlockCost(S,nextRoute))+' میں کھولیں'};
 if(S.routes.some(function(r){return r.planes.indexOf(4)<0;}))
  return{main:'👑 ایئرپورٹ کے بادشاہ! ہر عمارت، ہر شہر',
   sub:'ہر جگہ برقی مستقبل کے جہاز لگائیں، پھر مدد میں نئی ایئرلائن آزمائیں۔'};
 return{main:'⚡ مستقبل کا ایئرپورٹ مکمل!',sub:'ہمیشہ +25% کے لیے مدد میں نئی ایئرلائن، یا بڑھتے رہیں۔'};}
var toastTimer=null;
function toast(msg,ms){var el=$('af-toast');el.textContent=msg;el.style.display='block';
 clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.style.display='none';},ms||3400);}
var audioCtx=null;
function chime(f){if(!S.sound)return;try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();
 var o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=f||880;o.type='sine';
 g.gain.setValueAtTime(0.11,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+0.35);
 o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+0.36);}catch(e){}}
function ding(){chime(784);setTimeout(function(){chime(1047);},150);}

/* ---------- panels ---------- */
var inside=null,selRoute=0;
var panel=$('af-panel');
function btn(label,fn,disabled,warn,sel){var b=document.createElement('button');b.textContent=label;
 b.disabled=!!disabled;if(warn)b.className='warn';if(sel)b.className='sel';
 b.addEventListener('click',fn);return b;}
function openPanel(html){panel.innerHTML=html;panel.style.display='block';
 return panel.querySelector('.row');}
function closePanel(){panel.style.display='none';panel.innerHTML='';}
function spend(c){if(S.cash<c){toast('ابھی رقم کم ہے — چاہیے '+fmt(c));return false;}
 S.cash-=c;return true;}
function refreshRunways(){runwayGroups[1].visible=S.runways>=2;runwayGroups[2].visible=S.runways>=3;}
function refreshAfterBuy(){refreshParked();refreshAnnexes();refreshRunways();save();updateHUD();
 if(inside)showBuildingPanel();}
function safetyCheckCost(){return Math.round(Math.max(120,totalRate(S)*18));}
function routeButtons(row){
 var r=S.routes[selRoute];
 var fleet=r.planes.map(function(t){return PLANES[t].icon+' '+PLANES[t].n;}).join('، ')||'کوئی نہیں';
 var info=document.createElement('p');
 info.innerHTML='<strong>🛫 راستہ: '+CITIES[selRoute]+'</strong>'+
  (r.unlocked?' · آمدن <strong>'+fmt(routeRate(S,selRoute))+'/s</strong><br>بیڑا: '+fleet+
   ' · نشستیں ×'+r.seats+' · گیٹس ×'+Math.pow(2,r.gates)+(r.express?' · 🚀 تیز رفتار':'')+
   '<br>ٹکٹ کی قیمت: '+['سستی','معیاری','مہنگی'][r.price]
   :' — ابھی کھلا نہیں۔ '+fmt(unlockCost(S,selRoute))+' میں کھولیں۔');
 panel.insertBefore(info,row);
 CITIES.forEach(function(city,i){
  row.appendChild(btn((S.routes[i].unlocked?'🛫 ':'🔒 ')+city,function(){
   selRoute=i;showBuildingPanel();},false,false,i===selRoute));});
 if(!r.unlocked){
  var canOpen=selRoute===0||S.routes[selRoute-1].unlocked;
  row.appendChild(btn('🛫 راستہ کھولیں '+fmt(unlockCost(S,selRoute)),function(){
   if(!spend(unlockCost(S,selRoute)))return;r.unlocked=true;
   if(!r.planes.length)r.planes=[0];S.rep=Math.min(100,S.rep+4);ding();
   toast('🎉 راستہ کھل گیا: '+CITIES[selRoute]+'!');refreshAfterBuy();
  },!canOpen||S.cash<unlockCost(S,selRoute)));
  return;}
 PLANES.forEach(function(pl,t){
  if(r.planes.length>=4&&t<=Math.min.apply(null,r.planes))return;
  row.appendChild(btn(pl.icon+' خریدیں '+pl.n+' '+fmt(planeCost(S,selRoute,t)),function(){
   if(!spend(planeCost(S,selRoute,t)))return;
   if(r.planes.length>=4)r.planes[r.planes.indexOf(Math.min.apply(null,r.planes))]=t;
   else r.planes.push(t);
   S.stats.planesBought++;ding();
   toast(pl.icon+' '+pl.n+' اب اڑتا ہے: '+CITIES[selRoute]);refreshAfterBuy();
  },S.cash<planeCost(S,selRoute,t)));});
 if(r.seats<8)row.appendChild(btn('💺 +نشستیں '+fmt(seatCost(S,selRoute)),function(){
  if(!spend(seatCost(S,selRoute)))return;r.seats++;chime(740);refreshAfterBuy();
 },S.cash<seatCost(S,selRoute)));
 if(r.gates<3)row.appendChild(btn('🏗️ گیٹس دگنے ×2 '+fmt(gateCost(S,selRoute)),function(){
  if(!spend(gateCost(S,selRoute)))return;r.gates++;S.rep=Math.min(100,S.rep+2);chime(660);
  toast('گیٹس دگنے — گنجائش ×'+Math.pow(2,r.gates));refreshAfterBuy();
 },S.cash<gateCost(S,selRoute)));
 if(!r.express){var ec=Math.round(8000*Math.pow(3.6,selRoute)*costScale(S));
  row.appendChild(btn('🚀 تیز رفتار خدمت '+fmt(ec),function(){
   if(!spend(ec))return;r.express=true;S.rep=Math.min(100,S.rep+3);ding();
   toast('تیز رفتار! تیز پروازیں، آمدن +45%');refreshAfterBuy();},S.cash<ec));}
 row.appendChild(btn('🎟️ قیمت: '+['سستی','معیاری','مہنگی'][r.price]+' (بدلنے کے لیے دبائیں)',function(){
  r.price=(r.price+1)%3;
  if(r.price===2)S.rep=Math.max(0,S.rep-2);else if(r.price===0)S.rep=Math.min(100,S.rep+2);
  toast('ٹکٹ کی قیمت: '+['سستی (بھرے جہاز، خوش مسافر)','معیاری',
   'مہنگی (فی نشست زیادہ $، ساکھ -2)'][r.price]);
  refreshAfterBuy();}));
}
function showBuildingPanel(){
 var i=inside.building,b=BUILDINGS[i],st=S.buildings[i];
 if(!st.owned){
  var row0=openPanel('<h3>'+b.icon+' '+b.n+' — فروخت کے لیے</h3><p>'+b.desc+
   '<br>مفت گھوم کر دیکھیں۔ خریدیں تو شروع میں <strong>'+fmt(b.base*repF(S)*(1+0.25*S.prestige))+
   '/s</strong> کمائے گی — پھر اسے دگنا کریں، کارکن اور روبوٹ مینیجر رکھیں۔</p><div class="row"></div>');
  row0.appendChild(btn('🏗️ خریدیں '+b.n+' '+fmt(buildingCost(S,i)),function(){
   if(!spend(buildingCost(S,i)))return;st.owned=true;
   S.rep=Math.min(100,S.rep+3);ding();themeInterior(i);
   toast('🎉 '+b.n+' اب آپ کی ہے!');refreshAfterBuy();},S.cash<buildingCost(S,i)));
  row0.appendChild(btn('🚪 باہر نکلیں',exitInside));return;}
 var row=openPanel('<h3>'+b.icon+' '+b.n+'</h3><p>'+b.desc+
  '<br>آمدن <strong>'+fmt(buildingRate(S,i))+'/s</strong> · سائز ×'+Math.pow(2,st.size)+
  ' · درجہ '+st.level+'/4 · کارکن '+st.workers+'/5'+(st.manager?' · 🤖 روبوٹ مینیجر':'')+
  '<br>🛡️ حفاظت '+Math.round(S.safety)+'% · ⭐ ساکھ '+Math.round(S.rep)+
  ' — حفاظت اور خدمت اعتماد کماتی ہیں، اعتماد جہاز بھرتا ہے۔</p><div class="row"></div>');
 if(st.size<3)row.appendChild(btn('🏗️ توسیع دگنی ×2 '+fmt(annexCost(S,i)),function(){
  if(!spend(annexCost(S,i)))return;st.size++;chime(660);
  toast(b.n+' دگنی ہو گئی — سائز ×'+Math.pow(2,st.size));refreshAfterBuy();
 },S.cash<annexCost(S,i)));
 if(st.workers<5)row.appendChild(btn('👷 کارکن رکھیں '+fmt(bWorkerCost(S,i)),function(){
  if(!spend(bWorkerCost(S,i)))return;st.workers++;chime(700);refreshAfterBuy();
 },S.cash<bWorkerCost(S,i)));
 if(!st.manager)row.appendChild(btn('🤖 روبوٹ مینیجر '+fmt(bManagerCost(S,i)),function(){
  if(!spend(bManagerCost(S,i)))return;st.manager=true;chime(990);
  toast('🤖 روبوٹ مینیجر ڈیوٹی پر: '+b.n+' — +60%');refreshAfterBuy();
 },S.cash<bManagerCost(S,i)));
 if(st.level<4)row.appendChild(btn('⭐ خدمت بہتر کریں درجہ '+(st.level+1)+' '+fmt(levelCost(S,i)),function(){
  if(!spend(levelCost(S,i)))return;st.level++;S.rep=Math.min(100,S.rep+2);chime(880);
  toast('خدمت بہتر ہو گئی — مسافر محسوس کرتے ہیں!');refreshAfterBuy();
 },S.cash<levelCost(S,i)));
 if(i===0||i===2||i===7||i===8){
  var strong=i===7;
  row.appendChild(btn('🛡️ حفاظتی جانچ '+fmt(safetyCheckCost()),function(){
   if(!spend(safetyCheckCost()))return;
   S.safety=Math.min(100,S.safety+(strong?50:35));S.rep=Math.min(100,S.rep+3);
   S.stats.checks++;ding();
   toast('✅ حفاظتی جانچ مکمل — اعتماد بڑھتا ہے، جہاز بھرتے ہیں');refreshAfterBuy();
  },S.safety>=98||S.cash<safetyCheckCost()));
  row.appendChild(btn('⚠️ جلدی روانگی (حفاظت چھوڑیں)',function(){
   var bonus=Math.round(Math.max(200,totalRate(S)*30));
   S.cash+=bonus;S.safety=Math.max(0,S.safety-18);S.rep=Math.max(0,S.rep-6);
   toast('⚠️ +'+fmt(bonus)+' ابھی… مگر اعتماد گرتا ہے۔ حفاظت کبھی نہ چھوڑیں!',4600);
   refreshAfterBuy();},false,true));}
 if(i===8&&S.runways<3)row.appendChild(btn('🛬 رن وے بنائیں '+(S.runways+1)+' '+fmt(runwayCost(S)),function(){
  if(!spend(runwayCost(S)))return;S.runways++;S.rep=Math.min(100,S.rep+4);ding();
  toast('🛬 رن وے '+S.runways+' کھل گیا — تمام پروازیں +40%');refreshAfterBuy();
 },S.cash<runwayCost(S)));
 if(i===0||i===3||i===7||i===8)routeButtons(row);
 row.appendChild(btn('🚪 باہر نکلیں '+b.n,exitInside));
}
function enterInside(door){
 inside=door;world.visible=false;interior.visible=true;camera.position.set(0,7.5,15.5);
 themeInterior(door.building);
 intRobot.visible=!!S.buildings[door.building].manager;
 avatar.visible=false;S.stats.entered++;showBuildingPanel();chime(520);}
function exitInside(){inside=null;world.visible=true;interior.visible=false;
 avatar.visible=true;closePanel();camTarget.set(avatar.position.x,1.2,avatar.position.z);}
$('af-travel').addEventListener('click',function(){
 var row=openPanel('<h3>🧭 سفر</h3><p>کسی بھی عمارت تک فوراً جائیں۔ ہر عمارت میں داخل ہو سکتے ہیں — اپنی ہو یا فروخت کے لیے۔</p><div class="row"></div>');
 BUILDINGS.forEach(function(b,i){
  row.appendChild(btn(b.icon+' '+b.n,function(){
   if(inside)exitInside();
   avatar.position.set(b.x,0.1,b.z-b.d/2-5);closePanel();chime(600);},
   false,false,!S.buildings[i].owned));});
 row.appendChild(btn('✖ بند کریں',closePanel));});
$('af-help').addEventListener('click',function(){
 var row=openPanel('<h3>؟ کیسے کھیلیں</h3><p>عمارت کے دروازے تک جائیں، <strong>E</strong> دبائیں یا اشارے کو چھوئیں۔ '+
  'عمارتیں خریدیں، توسیع سے دگنی کریں، کارکن اور روبوٹ مینیجر رکھیں، 7 شہروں کے راستے کھولیں، '+
  'اور پروپیلر جہاز سے جیٹ، جمبو، سپرسونک اور برقی جہاز تک بڑھیں۔<br><br>'+
  '🛡️ <strong>حفاظت:</strong> حفاظت آہستہ آہستہ گھٹتی ہے — سیکیورٹی، ہینگر یا ٹاور میں حفاظتی جانچ کریں۔ '+
  'اونچی حفاظت + اچھی خدمت = ساکھ (اعتماد)، اور اعتماد جہاز بھرتا ہے۔ جلدی روانگی ایک بار دیتی ہے، اعتماد لیتی ہے۔<br>'+
  '💡 <strong>سبق:</strong> حفاظت اور خدمت اعتماد کماتی ہیں — اعتماد جہاز بھرتا ہے۔<br>'+
  'نئی ایئرلائن درجہ: '+S.prestige+' (ہمیشہ +'+(S.prestige*25)+'%) · کل کمائی: '+fmt(S.stats.earned)+'</p><div class="row"></div>');
 row.appendChild(btn('⚙️ گرافکس: '+({high:'اعلیٰ',medium:'درمیانی',low:'کم'})[Q]+' (بدلنے کے لیے دبائیں)',function(){
  Q=Q==='high'?'medium':Q==='medium'?'low':'high';
  try{localStorage.setItem('wa_airportu_quality',Q);}catch(e){}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,Q==='high'?2:Q==='medium'?1.5:1));
  toast('گرافکس: '+({high:'اعلیٰ',medium:'درمیانی',low:'کم'})[Q]+(Q==='high'&&MOBILE?' (سائے کے لیے ڈیسک ٹاپ اعلیٰ چاہیے)':'')+' — مکمل اثر دوبارہ لوڈ پر');
  closePanel();}));
 row.appendChild(btn('⛶ فل اسکرین',toggleFullscreen));
 var canPrestige=S.routes.filter(function(r){return r.unlocked;}).length>=5;
 row.appendChild(btn('🌟 نئی ایئرلائن (ہمیشہ +25%)',function(){
  if(!canPrestige){toast('پہلے کم از کم 5 راستے کھولیں');return;}
  if(!confirm('یہ ایئرپورٹ بیچ کر نئی ایئرلائن شروع کریں؟ آمدن ہمیشہ +25% رہے گی (اب +'+((S.prestige+1)*25)+'%)۔'))return;
  var p=S.prestige+1,earned=S.stats.earned,checks=S.stats.checks;
  S=defaultState();S.prestige=p;S.stats.earned=earned;S.stats.checks=checks;S.stats.prestiges=p;
  avatar.position.set(-14,0.1,12);selRoute=0;refreshAfterBuy();closePanel();
  toast('🌟 نئی ایئرلائن! آمدن کا بونس ہمیشہ +'+(p*25)+'%۔ قیمتیں +35% — اب اصل چیلنج ہے۔',5200);ding();
 },!canPrestige));
 row.appendChild(btn('✖ بند کریں',closePanel));});
function toggleFullscreen(){
 var el=wrap;
 if(document.fullscreenElement){document.exitFullscreen&&document.exitFullscreen();}
 else if(el.requestFullscreen){el.requestFullscreen().catch(function(){
  toast('یہاں فل اسکرین رکی ہے — بڑی اسکرین والا صفحہ استعمال کریں ⛶');});}
 else toast('اس براؤزر میں فل اسکرین نہیں — بڑی اسکرین والا صفحہ آزمائیں');}
$('af-full').addEventListener('click',toggleFullscreen);
$('af-sound').addEventListener('click',function(){S.sound=!S.sound;
 $('af-sound').textContent=S.sound?'🔊 آواز':'🔇 خاموش';save();if(S.sound)ding();});
$('af-sound').textContent=S.sound?'🔊 آواز':'🔇 خاموش';

/* ---------- input ---------- */
var keys={},joyVec={x:0,z:0},nearDoor=null;
addEventListener('keydown',function(e){keys[e.key.toLowerCase()]=true;
 if((e.key==='e'||e.key==='E')){if(inside)exitInside();else if(nearDoor)enterInside(nearDoor);}});
addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false;});
var promptBtn=$('af-prompt');
promptBtn.addEventListener('click',function(){if(nearDoor&&!inside)enterInside(nearDoor);});
var joy=$('af-joy'),joyKnob=joy.querySelector('i'),joyId=null;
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

/* ---------- HUD ---------- */
function updateHUD(){
 $('af-cash').textContent=fmt(S.cash);
 $('af-day').textContent='دن '+S.day+(S.prestige?' · 🌟'+S.prestige:'');
 var u=S.routes.filter(function(r){return r.unlocked;}).length;
 var owned=S.buildings.filter(function(b){return b.owned;}).length;
 $('af-net').textContent=u+'/7 راستے · '+owned+'/13 عمارتیں · '+S.runways+' رن وے';
 $('af-rep').textContent=Math.round(S.rep);
 $('af-safety').textContent=Math.round(S.safety);
 $('af-rate').firstChild.textContent=fmt(totalRate(S))+'/s';
 var g=goalText();$('af-goal').innerHTML=g.main+'<small>'+g.sub+'</small>';
}
function resize(){var w=wrap.clientWidth||900;
 var h=window.AF_BIG?Math.max(320,innerHeight-(document.fullscreenElement?0:52))
  :Math.max(420,Math.min(innerHeight*0.72,620));
 if(document.fullscreenElement)h=innerHeight;
 renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener('resize',resize);
addEventListener('orientationchange',function(){setTimeout(resize,120);setTimeout(resize,420);});
document.addEventListener('fullscreenchange',function(){setTimeout(resize,80);});
resize();

/* ---------- day cycle (bright daylight default) ---------- */
var C={daySky:new THREE.Color(0x8ecdf5),duskSky:new THREE.Color(0xf2a65e),
 nightSky:new THREE.Color(0x14213d),dayFog:new THREE.Color(0xcfe6f7),
 nightFog:new THREE.Color(0x1a2745),tmp:new THREE.Color()};
function applyDayCycle(){
 var t=S.t;
 var sunA=(t-0.02)*Math.PI*1.55;
 var elev=Math.sin(sunA),dayF=Math.max(0,Math.min(1,elev*1.6+0.25));
 var duskF=Math.max(0,1-Math.abs(elev)*3.2)*(t>0.35?1:0.5);
 C.tmp.copy(C.nightSky).lerp(C.daySky,dayF).lerp(C.duskSky,duskF*0.5);
 skyMat.color.copy(C.tmp);scene.fog.color.copy(C.nightFog).lerp(C.dayFog,dayF);
 sun.intensity=0.25+1.85*dayF;
 sun.color.setHSL(0.11,0.6,0.74+0.18*dayF);
 hemi.intensity=0.4+0.68*dayF;
 var cx=avatar.position.x,cz=avatar.position.z;
 sun.position.set(cx+Math.cos(sunA)*95,Math.max(9,elev*115),cz+48);
 sun.target.position.set(cx,0,cz);
 sunDisc.position.set(cx+Math.cos(sunA)*420,Math.max(-40,elev*380),cz-260);
 sunDisc.lookAt(camera.position);sunDisc.material.opacity=dayF;
 moon.position.set(cx-Math.cos(sunA)*400,Math.max(50,-elev*330+110),cz-270);
 moon.lookAt(camera.position);moon.material.opacity=1-dayF;
 starMat.opacity=Math.max(0,0.9-dayF*1.4);
 var night=1-dayF;
 lampGlows.forEach(function(g){if(g.material&&g.material.transparent!==undefined&&g.material.opacity!==undefined)
  g.material.opacity=0.15+night*0.8;});
 windowMat.emissive.setRGB(night*0.85,night*0.62,night*0.25);
}

/* ---------- flight circuit ---------- */
var flightCurve=new THREE.CatmullRomCurve3([
 new THREE.Vector3(-88,0.15,-38),new THREE.Vector3(-10,0.15,-38),
 new THREE.Vector3(62,0.4,-38),new THREE.Vector3(108,24,-54),
 new THREE.Vector3(46,46,-98),new THREE.Vector3(-66,46,-98),
 new THREE.Vector3(-114,22,-62),new THREE.Vector3(-104,4,-44)] ,true,'centripetal');

/* ---------- main loop ---------- */
var playing=false,lastT=performance.now(),walkPh=0,payT=0,questT=0;
var camTarget=new THREE.Vector3(-14,1.2,12);
function animate(now){
 requestAnimationFrame(animate);
 var dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
 if(document.hidden)return;
 if(playing&&!inside){
  var mx=(keys['d']||keys['arrowright']?1:0)-(keys['a']||keys['arrowleft']?1:0)+joyVec.x;
  var mz=(keys['s']||keys['arrowdown']?1:0)-(keys['w']||keys['arrowup']?1:0)+joyVec.z;
  var m=Math.hypot(mx,mz);
  if(m>0.12){var sp=18*dt/Math.max(1,m);
   avatar.position.x=Math.max(-108,Math.min(108,avatar.position.x+mx*sp));
   avatar.position.z=Math.max(-74,Math.min(86,avatar.position.z+mz*sp));
   avatar.rotation.y=Math.atan2(mx,mz);walkPh+=dt*11;
   var sw=Math.sin(walkPh)*0.65,u=avatar.userData;
   u.armL.rotation.x=sw;u.armR.rotation.x=-sw;u.legL.rotation.x=-sw*0.8;u.legR.rotation.x=sw*0.8;}
  nearDoor=null;var best=9;
  doors.forEach(function(d){var dist=Math.hypot(d.x-avatar.position.x,d.z-avatar.position.z);
   if(dist<best){best=dist;nearDoor=d;}});
  if(nearDoor){promptBtn.style.display='block';
   promptBtn.textContent='🚪 داخل ہوں: '+BUILDINGS[nearDoor.building].n+' (E)';}
  else promptBtn.style.display='none';
 }
 if(playing){
  var gain=totalRate(S)*dt;S.cash+=gain;S.stats.earned+=gain;
  /* safety fades slowly; Security halves the fade. Trust follows safety. */
  S.safety=Math.max(0,S.safety-dt*(S.buildings[2].owned?0.035:0.07));
  if(S.safety>75)S.rep=Math.min(100,S.rep+dt*0.02);
  else if(S.safety<40)S.rep=Math.max(0,S.rep-dt*0.05);
  S.t+=dt/150;if(S.t>=1){S.t-=1;S.day++;
   var wages=S.buildings.reduce(function(a,b){return a+(b.owned?b.workers*8+(b.manager?40:0):0);},0);
   if(wages>0){S.cash=Math.max(0,S.cash-wages);toast('🌅 دن '+S.day+' — اجرت ادا '+fmt(wages));}
   else toast('🌅 ایئرپورٹ پر دن '+S.day);save();}
  payT+=dt;if(payT>0.5){payT=0;updateHUD();}
  questT+=dt;if(questT>1){questT=0;
   if(S.quest<QUESTS.length&&QUESTS[S.quest].chk()){
    var q=QUESTS[S.quest++];S.cash+=q.reward;S.rep=Math.min(100,S.rep+3);
    toast('✅ مشن مکمل: '+q.t+'  +'+fmt(q.reward),4600);ding();save();}}
 }
 /* flying planes: takeoff, climb, cruise, land */
 var fp=new THREE.Vector3(),ft=new THREE.Vector3();
 flyers.forEach(function(f,i){
  f.ph+=dt*(playing?0.016:0.008)*(1+i*0.22);f.ph=((f.ph%1)+1)%1;if(!isFinite(f.ph))f.ph=i/3;
  flightCurve.getPointAt(f.ph,fp);flightCurve.getTangentAt(f.ph,ft);
  f.g.position.copy(fp);
  f.g.rotation.set(0,Math.atan2(ft.x,ft.z)-Math.PI/2,0);
  f.g.rotateZ(Math.max(-0.5,Math.min(0.5,ft.y*0.9)));
  f.g.userData.props.forEach(function(pr){pr.rotation.x+=dt*38;});
  f.g.userData.beacon.material.color.setHex(Math.sin(now*0.01+i)>0?0xff4444:0x661111);
 });
 parkedGroup.children.forEach(function(ch){
  if(ch.userData&&ch.userData.props)ch.userData.props.forEach(function(pr){pr.rotation.x+=dt*9;});});
 /* ground vehicles + baggage robots */
 vehicles.forEach(function(v){
  v.ph+=dt*v.sp/190;var x=((v.ph%1)+1)%1*190-95;
  v.g.position.set(x,0.1,v.lane);
  v.g.rotation.y=v.sp>0?0:Math.PI;});
 baggageRobots.forEach(function(r,i){
  var a=now*0.00035+r.ph*Math.PI*2;
  r.g.position.set(8+Math.cos(a)*16,0.1,-9+Math.sin(a)*3.4);
  r.g.rotation.y=-a;
  r.bulb.material.color.setHex(Math.sin(now*0.008+i*2)>0?0x2ee6c8:0x14665a);});
 clouds.forEach(function(c){c.position.x+=dt*1.2;if(c.position.x>190)c.position.x=-190;});
 people.forEach(function(pp){pp.g.position.x=pp.x0+Math.sin(now*0.00035+pp.ph)*pp.range;
  pp.g.rotation.y=Math.cos(now*0.00035+pp.ph)>0?Math.PI/2:-Math.PI/2;
  pp.g.position.y=0.1+Math.abs(Math.sin(now*0.005+pp.ph))*0.06;});
 windsock.rotation.y=Math.sin(now*0.0006)*0.5;
 if(window.__afRadar)window.__afRadar.rotation.y=now*0.0012;
 /* robot manager patrols first managed building */
 var mgrB=S.buildings.findIndex(function(b){return b.owned&&b.manager;});
 if(mgrB>=0&&!inside){robot.visible=true;var bb=BUILDINGS[mgrB];
  robot.position.set(bb.x+Math.sin(now*0.00045)*(bb.w/2+2),0.1,bb.z-bb.d/2-3.6);
  robot.rotation.y=Math.cos(now*0.00045)>0?Math.PI/2:-Math.PI/2;
  if(robot.userData.bulb)robot.userData.bulb.material.color.setHex(
   Math.sin(now*0.008)>0?0x2ee6c8:0x14665a);}
 else robot.visible=false;
 applyDayCycle();
 if(inside){camera.position.lerp(new THREE.Vector3(0,7.5,15.5),0.08);
  camera.lookAt(0,2.6,-6);}
 else{var ax=avatar.position.x,az=avatar.position.z;
  camTarget.lerp(new THREE.Vector3(ax,1.2,az),0.07);
  var back=MOBILE?34:40,up=MOBILE?34:33;
  camera.position.lerp(new THREE.Vector3(camTarget.x,up,camTarget.z+back),0.07);
  camera.lookAt(camTarget.x,0.8,camTarget.z-4);}
 renderer.render(scene,camera);
}
refreshParked();refreshAnnexes();refreshRunways();updateHUD();requestAnimationFrame(animate);
$('af-play').addEventListener('click',function(){
 $('af-start').style.display='none';playing=true;ding();
 if(offlineGain>50)toast('🌙 آپ کی غیر حاضری میں ایئرپورٹ نے '+fmt(offlineGain)+' کمائے (آف لائن شرح 50%)',5600);
 else toast('✈️ خوش آمدید! ٹرمینل کے دروازے تک جائیں اور E دبائیں — حفاظت سب سے پہلے!',4600);});
$('af-new').addEventListener('click',function(){
 if(!confirm('بالکل نیا ایئرپورٹ شروع کریں؟ اس آلے پر محفوظ ایئرپورٹ مٹ جائے گا۔'))return;
 S=defaultState();save();selRoute=0;refreshAfterBuy();
 avatar.position.set(-14,0.1,12);toast('نیا ایئرپورٹ شروع ہو گیا ✈️');});
/* test hooks */
window.__airportFever=window.__airportFeverUrdu={s:S,counts:function(){return{
 buildings:S.buildings.filter(function(b){return b.owned;}).length,
 routes:S.routes.filter(function(r){return r.unlocked;}).length,
 runways:S.runways,quality:Q,anisotropy:MAXANISO,
 drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
 rate:Math.round(totalRate(S))};},
 enter:function(i){enterInside(doors[i]);},
 exit:exitInside,
 teleport:function(x,z){avatar.position.set(x,0.1,z);},
 setTime:function(t){S.t=t;},start:function(){$('af-play').click();},
 buildings:BUILDINGS,cities:CITIES};
})();
