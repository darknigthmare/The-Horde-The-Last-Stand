/* 0.45.0 — The embedded painted poses now serve every camera and every infected family.
   Hit shapes, positions and signals stay in the engine; only the body picture changes. */
const DL450Actors={cache:new Map(),site:'',limit:40,draws:{sprite:0,fallback:0},lod:[0,0,0]};
// [atlas, tint strength, options]. The tint is each enemy's own identity colour from ENEMIES.
const DL450_BODY={
 alpha:['brute',.30],ram:['brute',.16,{plate:1}],iron:['shield',.34],mortar:['bomber',.32],conductor:['screamer',.34],chainwarden:['brute',.42],
 flanker:['runner',.28],fireproof:['armored',.40],sapper:['deaf',.34],plated:['armored',.18],vesicle:['bomber',.40],escort:['shield',.26],fractured:['walker',.34],
 northCinder:['walker',.44],northHound:['swarm',.30],northHauler:['@foreman',.12],northStoker:['northBeacon',.24],
 metroClinger:['vaulter',.26],metroRunner:['runner',.22],metroSpitter:['spitter',.30],metroLarva:['crawler',.40],
 airDrifter:['sprinter',.20,{wings:1}],airDiver:['runner',.30,{wings:.82}],airSpore:['spitter',.34,{wings:.9}],airArmor:['armored',.18,{wings:1.05}],airBrood:['vaulter',.30,{wings:.75}],
 waterDrowned:['walker',.42],waterClinger:['vaulter',.40],waterShell:['brute',.44],waterSpitter:['spitter',.44],waterHowler:['screamer',.44],waterBulwark:['shield',.40],waterBoss:['@foreman',.42],
 towerClerk:['walker',.20],towerGlass:['sprinter',.22],towerCable:['northCable',.18],towerGuarded:['armored',.26],towerAlarm:['screamer',.22],towerBoss:['@demolisher',.34],
 darkWanderer:['walker',.36],darkLurker:['sprinter',.42],darkFuse:['northCable',.34],darkStill:['swarm',.40],darkSpitter:['spitter',.38],darkBoss:['brute',.62],
 roadClinger:['crawler',.24],roadJumper:['vaulter',.24],roadWorker:['deaf',.12],roadSpitter:['spitter',.24],roadBoss:['@demolisher',.18]
};
for(const id of ['foreman','demolisher'])DL450_BODY[id]=['@'+id,0];
function dl450Body(type){return DL450_BODY[type]||(V24_ART_DATA.actors[type]?[type,0]:null);}
// Three texture levels per type, built on first appearance and released with the site.
function dl450Atlas(type,level,flip=false){
 const site=siteFor().id;if(DL450Actors.site!==site){DL450Actors.site=site;DL450Actors.cache.clear();}
 const lit=!!DL450_TIERS[dl450Tier()]?.light&&!DL450.failed,key=[type,level,lit?currentView()+flip:''].join('|'),hit=DL450Actors.cache.get(key);if(hit){DL450Actors.cache.delete(key);DL450Actors.cache.set(key,hit);return hit;}
 const [atlas,strength]=dl450Body(type),asset=atlas[0]==='@'?'v26-boss-'+atlas.slice(1):V24_ART_DATA.actors[atlas]?.asset,im=asset&&v24Image(asset);if(!im)return null;
 const k=[1,.5,.25][level],w=Math.round(im.width*k),h=Math.round(im.height*k),c=document.createElement('canvas'),e=document.createElement('canvas');c.width=e.width=w;c.height=e.height=h;
 const g=c.getContext('2d'),r=e.getContext('2d');g.imageSmoothingQuality=r.imageSmoothingQuality='high';g.drawImage(im,0,0,w,h);
 // Lift shadow detail, then add the family tint and a cold moon rim cut from the real silhouette.
 g.globalCompositeOperation='lighter';g.globalAlpha=.42;g.drawImage(im,0,0,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-atop';
 if(strength){g.globalAlpha=strength;g.fillStyle=ENEMIES[type].color;g.fillRect(0,0,w,h);g.globalCompositeOperation='multiply';g.globalAlpha=.55;g.drawImage(c,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(im,0,0,w,h);g.globalCompositeOperation='source-atop';}
 const d=Math.max(1,Math.round(5*k));r.drawImage(im,0,0,w,h);r.globalCompositeOperation='destination-out';r.drawImage(im,-d,d,w,h);r.globalCompositeOperation='source-in';r.fillStyle='#b9d2dc';r.fillRect(0,0,w,h);g.globalAlpha=lit?.26:.5;g.drawImage(e,0,0);g.globalAlpha=1;if(lit)dl470Skin(c,level,flip);
 DL450Actors.cache.set(key,c);while(DL450Actors.cache.size>DL450Actors.limit)DL450Actors.cache.delete(DL450Actors.cache.keys().next().value);return c;
}
function dl450Lod(px){const n=px*(v20Perf?.renderScale||1),l=n>300?0:n>120?1:2;DL450Actors.lod[l]++;return l;}
function dl450Wings(z,span,s){const flap=Math.sin((data.settings.motion===false?0:worldTime)*7+z.id)*9,g=ctx.createLinearGradient(-86*s,0,86*s,0);g.addColorStop(0,'#231d20');g.addColorStop(.35,'#6b4740');g.addColorStop(.5,'#2b2224');g.addColorStop(.65,'#6b4740');g.addColorStop(1,'#231d20');
 for(const side of[-1,1]){const q=([x,y])=>[side*x*span*s,(y-(x>40?flap*(x/60):0))*s];polygon([[6,-60],[34,-92],[86,-84],[70,-56],[78,-30],[52,-38],[42,-14],[24,-30],[6,-22]].map(q),g);
  for(const [x,y] of[[86,-84],[78,-30],[42,-14]]){const a=q([8,-56]),b=q([x,y]);line(a[0],a[1],b[0],b[1],'#a98a74',2*s);}}}
function dl450DrawBody(z,p,depth){
 const plan=dl450Body(z.type);if(!plan)return false;const [atlas,,opt={}]=plan,boss=atlas[0]==='@',s=p.size,rear=currentView()==='rear',water=z.type.startsWith('water');
 let im,sx=0,sy=0,cw,ch,scale,ax,ay;
 if(boss){im=v24Image('v26-boss-'+atlas.slice(1));if(!im)return false;cw=im.width;ch=im.height;scale=96*s/ch;ax=cw/2;ay=ch;}
 else{const a=v24ActorFrame({...z,type:atlas});if(!a)return false;[cw,ch]=a.cell;scale=(V24_ART_DATA.actors[z.type]||atlas!=='crawler'?(atlas==='crawler'?32:80):32)*s/(a.baseline-a.head[1]);ax=a.head[0];ay=a.baseline;sx=a.index%4*cw;sy=Math.floor(a.index/4)*ch;}
 if(DL480.casters){if(!opt.wings&&!water)dl480Cast(z.type,p.x,p.feet,[-ax*scale,-ay*scale,cw*scale,ch*scale],[sx,sy,sx+cw,sy+ch],depth&&(p.x<720)!==rear);return true;}
 const level=dl450Lod(ch*scale),turned=depth?(p.x<720)!==rear:currentView()==='left',art=dl450Atlas(z.type,level,turned);if(!art)return false;const k=[1,.5,.25][level];
 // Depth cameras see the march at an angle: foreshortened, turned toward its own lane.
 const flip=depth?(p.x<720)!==rear:false,squeeze=depth?.84:1;
 ctx.save();ctx.translate(p.x,p.feet);
 if(z.v20Flinch>0){const f=z.v20Flinch/.16;ctx.translate((z.v20FlinchDir||1)*7*f*(depth?p.scale:1),-2*f);ctx.rotate((z.v20FlinchDir||1)*.03*f);}
 if(!opt.wings&&!water){ellipse(-3*s,1,(boss?46:27)*s,(boss?9:6.5)*s,'#04090cb8');ellipse(-3*s,0,(boss?28:15)*s,(boss?5:3.4)*s,'#04090c90');}
 if(opt.wings)dl450Wings(z,opt.wings,s);
 if(water){ctx.beginPath();ctx.rect(-400*s,-400*s,800*s,383*s);ctx.clip();ctx.translate(0,Math.sin((data.settings.motion===false?0:worldTime)*1.7+z.id)*2.2*s);}
 ctx.scale(flip?-squeeze:squeeze,1);ctx.imageSmoothingQuality='high';const X=-ax*scale,Y=-ay*scale,DW=cw*scale,DH=ch*scale;
 const wet=DL450_TIERS[dl450Tier()]?.light&&!opt.wings?water?.55:dl450Climate().wet*.42:0;if(wet>.05)dl470Mirror(art,[sx*k,sy*k,cw*k,ch*k],[X,Y,DW,DH],wet);
 if(!opt.wings&&!water)dl460Shadow(z.type,[sx,sy,cw,ch],[X,Y,DW,DH]);
 ctx.drawImage(art,sx*k,sy*k,cw*k,ch*k,X,Y,DW,DH);
 if(dl470Chilled(z)){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.22;ctx.drawImage(art,sx*k,sy*k,cw*k,ch*k,X,Y,DW,DH);ctx.restore();ctx.save();ctx.strokeStyle='#c4f3ff';ctx.lineWidth=1.6*s;ctx.globalAlpha=.8;ctx.beginPath();ctx.ellipse(0,0,26*s,6*s,0,0,7);ctx.stroke();ctx.restore();}
 if(z.hit>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(.5,z.hit*3)*(.4+.6*dl442FlashOpacity());ctx.drawImage(art,sx*k,sy*k,cw*k,ch*k,X,Y,DW,DH);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
 ctx.restore();
 if(water){const y=p.feet-17*s;ctx.save();ctx.strokeStyle='#d5e9e6aa';ctx.lineWidth=Math.max(1,1.7*s);ctx.beginPath();ctx.ellipse(p.x,y,(boss?48:24)*s,(boss?8:4.6)*s,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#d5e9e645';ctx.beginPath();ctx.ellipse(p.x,y+2*s,(boss?66:35)*s,(boss?12:7.5)*s,0,.2,Math.PI*1.1);ctx.stroke();ctx.restore();}
 if(z.burn>0&&!dl460Burn(p,s,z.id)){const t=worldTime*9+z.id;for(let i=0;i<4;i++){const x=p.x+(-15+i*10)*s,y=p.feet-(18+i%2*20)*s,h=(20+Math.sin(t+i*2)*7)*s;polygon([[x-6*s,y],[x+Math.sin(t+i)*4*s,y-h],[x+7*s,y]],i%2?'#ffb347b8':'#ff7a2f9c');}}
 DL450Actors.draws.sprite++;return true;
}
// The original painter still owns every bar, label and status: it is replayed only above the
// head and below the feet, so no gameplay signal is duplicated or lost.
function dl450Signals(z,p,prior){const s=p.size,top=p.head-20*s;ctx.save();ctx.beginPath();if(top>0)ctx.rect(0,0,W,top);ctx.rect(0,p.feet+5*s,W,48);ctx.clip();prior();ctx.restore();
 if(!z.boss&&z.hp<z.maxHp){const w=clamp(36*s,18,52);rect(p.x-w/2-1,p.head-19*s,w+2,5,'#071216d9');rect(p.x-w/2,p.head-19*s+1,w*clamp(z.hp/z.maxHp,0,1),3,'#d4d5aa');}
 if(z.stun>0){ctx.save();ctx.strokeStyle='#bff0e6';ctx.lineWidth=Math.max(1.2,2*s);ctx.beginPath();ctx.ellipse(p.x,p.head-12*s,14*s,4.5*s,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
 if(z.v20Elite){ctx.save();ctx.strokeStyle='#dec177b0';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.feet-45*s,30*s,56*s,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
}
function dl450Paintable(z){return z&&!z.dead&&v24Enabled()&&data.settings.artCreatures!==false&&v26ActorsEnabled()&&data.settings.performanceMode!=='ultra'&&!z.engagement?.collapsed&&!['metroWorm','airLeviathan'].includes(z.type)&&!!dl450Body(z.type);}
// Where a body will be painted by this module, or null when another painter keeps it.
function dl450Seen(z){
 if(!dl450Paintable(z)||dl401Dark()&&!darkEnemyLit(z))return null;
 if(isDepth()){const p=projectedEnemy(z);return p.feet<-40||p.feet-120*p.size>760||p.x<-160||p.x>W+160?null:p;}
 // Types with their own profile atlas join the lit pass on the levels that have one; bosses keep their staged poses.
 if(V24_ART_DATA.actors[z.type]&&!DL450_TIERS[dl450Tier()]?.light||['foreman','demolisher'].includes(z.type)||z.x<-160||z.x>W+160)return null;
 return {x:z.x,feet:z.feet,size:z.size,scale:1,head:z.feet-frontHead(z)*z.size,body:z.feet-frontBody(z)*z.size};
}
const dl450SidePrior=drawZombie;
drawZombie=function(z,ghost=false){
 const p=ghost||isDepth()?null:dl450Seen(z);if(!p)return dl450SidePrior(z,ghost);
 if(!dl450DrawBody(z,p,false)){DL450Actors.draws.fallback++;return dl450SidePrior(z,ghost);}
 dl450Signals(z,p,()=>dl450SidePrior(z,ghost));
};
const dl450DepthPrior=drawDepthZombie;
drawDepthZombie=function(z){
 if(!dl450Paintable(z)||dl401Dark()&&!darkEnemyLit(z))return dl450DepthPrior(z);
 const p=projectedEnemy(z);if(p.feet<-40||p.feet-120*p.size>760||p.x<-160||p.x>W+160)return;
 if(!dl450DrawBody(z,p,true)){DL450Actors.draws.fallback++;return dl450DepthPrior(z);}
 dl450Signals(z,p,()=>dl450DepthPrior(z));
};
// Fallen infected keep their body until the existing corpse timer ends.
const DL450_CORPSE=new Map(Object.entries(ENEMIES).map(([id,e])=>[e.color+'|'+e.size,id]));
function dl450Corpse(c,x,y,scale){
 const type=DL450_CORPSE.get(c.color+'|'+c.size),plan=type&&dl450Body(type);if(!plan||plan[0][0]==='@'||!v24Enabled()||data.settings.artCreatures===false||type.startsWith('air')||type.startsWith('water'))return false;
 const a=v24ActorFrame({type:plan[0],step:0,x,feet:y,size:c.size});if(!a)return false;const s=c.size*scale,[cw,ch]=a.cell,k0=(plan[0]==='crawler'?32:80)*s/(a.baseline-a.head[1]),level=dl450Lod(ch*k0),art=dl450Atlas(type,level);if(!art)return false;const k=[1,.5,.25][level];
 ctx.save();ctx.globalAlpha=clamp(c.life/3,0,.92);ellipse(x,y+2*s,40*s,8*s,'#1a090bb0');ctx.translate(x,y);ctx.scale(1,.46);ctx.rotate(-Math.PI/2);ctx.drawImage(art,0,0,cw*k,ch*k,-a.head[0]*k0,-(a.baseline+a.head[1])/2*k0,cw*k0,ch*k0);ctx.restore();return true;
}
queueMicrotask(()=>{if(window.__DL)window.__DL.actors450={state:()=>({cached:DL450Actors.cache.size,draws:{...DL450Actors.draws},lod:[...DL450Actors.lod]}),covered:()=>Object.keys(ENEMIES).filter(id=>dl450Body(id)),missing:()=>Object.keys(ENEMIES).filter(id=>!dl450Body(id))};});
