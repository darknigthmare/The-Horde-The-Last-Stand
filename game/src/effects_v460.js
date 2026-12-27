/* 0.46.0 — Fire, smoke, casings, cast shadows, conifers and room acoustics. Presentation only: effects watch the
   existing particles and shots, keep their own list and their own random numbers. */
let dl460Seed=1;const dl460Rnd=(a=0,b=1)=>{dl460Seed=dl460Seed*16807%2147483647;return a+(b-a)*dl460Seed/2147483647;};
const dl460Rich=()=>!['off','low'].includes(dl450Tier())&&!DL450.failed;
// 8x4 frames ray-marched once: 16 of an expanding fireball, 8 of looping flame, 8 of lit smoke.
DL450_FS.effects=`#version 300 es
precision highp float;precision highp sampler3D;out vec4 o;uniform vec2 uRes;uniform sampler3D uNoise;
vec3 heat(float t){t=clamp(t,0.,1.);return vec3(smoothstep(.10,.55,t)*1.05,smoothstep(.20,.95,t)*.86,smoothstep(.66,1.12,t)*.62);}
void main(){vec2 g=vec2(gl_FragCoord.x/uRes.x*8.,(1.-gl_FragCoord.y/uRes.y)*4.),c=floor(g),f=(fract(g)*2.-1.)*vec2(1.,-1.);float id=c.x+c.y*8.;vec4 s=vec4(0.);
 float kind=id<16.?0.:id<24.?1.:2.,t=kind<.5?id/15.:mod(id,8.)/8.;
 for(int i=0;i<30;i++){float z=1.-float(i)/29.*2.;vec3 p=vec3(f,z);float d=0.,T=0.;
  if(kind<.5){float R=.40+.40*pow(t,.4);vec3 q=p+(vec3(texture(uNoise,p*.16+.1).b,texture(uNoise,p*.16+.4).b,texture(uNoise,p*.16+.7).b)-.5)*1.5*(.35+t);float big=texture(uNoise,p*.13+vec3(.2,-t*.10,.5)).r,n=texture(uNoise,q*.30+vec3(0.,-t*.16,0.)).r*.6+texture(uNoise,q*.85+vec3(0.,-t*.3,0.)).g*.4;d=smoothstep(.0,.20,R-length(q*vec3(1.,1.12,1.))+(big-.44)*1.2+(n-.46)*(.6+.5*t))*(1.-t*t*.92);T=.98-t*.80-length(p)*.28+(n-.46)*2.4+(big-.44)*1.1;}
  else if(kind<1.5){float y=f.y*.5+.5;float sway=(texture(uNoise,vec3(.3,y*.45-t,.2)).b-.5)*1.5*y;vec3 q=vec3(p.x-sway,p.y,p.z);float n=texture(uNoise,vec3(q.x*.55,y*.55-t,q.z*.55)).r*.6+texture(uNoise,vec3(q.x*1.3,y*1.1-t*2.,q.z*1.3)).g*.4;float w=.62*pow(1.-y,.55)*smoothstep(-.06,.14,y);float r=length(q.xz);d=smoothstep(.0,.30,w-r+(n-.60)*(.35+1.5*y))*smoothstep(1.,.72,y)*.9;T=.98-y*.62-r*.62+(n-.5)*.9;}
  else{vec3 q=p*.27+vec3(id*.137,id*.071,0.);float n=texture(uNoise,q).r*.66+texture(uNoise,q*2.3).g*.34;d=smoothstep(.0,.42,.78-length(p)+(n-.62)*1.15);float n2=texture(uNoise,q+vec3(.03,.05,.03)).r;T=clamp(.42+(n-n2)*3.2+p.y*.30,.08,1.);}
  if(d<.01)continue;float a=1.-exp(-d*(kind>1.5?.20:kind>.5?.17:.30));vec3 col=kind>1.5?vec3(.34,.35,.36)*(.35+T):heat(T)+vec3(.055,.05,.05)*(1.-clamp(T*2.,0.,1.));s+=vec4(col*a,a)*(1.-s.a);}
 s*=smoothstep(1.,.80,max(abs(f.x),abs(f.y)));o=vec4(min(s.rgb,vec3(s.a*1.)),s.a);}`;
function dl460Atlas(){
 if(DL460.atlas&&DL460.atlasFor===DL450.gl)return DL460.atlas;if(!dl450Init())return null;
 const w=1536,h=768,c=document.createElement('canvas');c.width=w;c.height=h;
 if(!dl450Guard(()=>{dl450Draw('effects',w,h,{uNoise:{tex:DL450.noise,volume:true}});c.getContext('2d').drawImage(DL450.surface,0,0);}))return null;
 DL460.atlas=c;DL460.atlasFor=DL450.gl;return c;
}
function dl460Frame(i,x,y,w,h,rot=0,alpha=1,mode='source-over'){const a=dl460Atlas();if(!a||alpha<=.01)return;ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot);ctx.globalAlpha*=Math.min(1,alpha);ctx.globalCompositeOperation=mode;ctx.drawImage(a,i%8*192,Math.floor(i/8)*192,192,192,-w/2,-h/2,w,h);ctx.restore();}
function dl460Puff(kind,x,y,o={}){if(DL460.puffs.length>90)DL460.puffs.shift();DL460.puffs.push({kind,x,y,ground:null,age:0,life:1,size:40,rot:dl460Rnd(0,6.28),spin:dl460Rnd(-.4,.4),vx:0,vy:0,alpha:.6,frame:Math.floor(dl460Rnd(24,32)),view:null,...o});}
// Advanced from the scene clock, so pause and menus freeze effects exactly like the fight.
function dl460Tick(){
 const dt=clamp(worldTime-(DL460.at??worldTime),0,.1);DL460.at=worldTime;const view=currentView();
 if(DL460.view!==view||DL460.wave!==wave){DL460.puffs=DL460.puffs.filter(p=>!p.view&&DL460.wave===wave);DL460.view=view;DL460.wave=wave;}
 const drift=dl450Climate().open?dl450Climate().wind*26:6;
 for(const p of DL460.puffs){p.age+=dt;p.x+=(p.vx+(p.kind==='smoke'?drift*p.age:0))*dt;p.y+=p.vy*dt;p.rot+=p.spin*dt;if(p.kind==='casing')p.vy+=1500*dt;}
 DL460.puffs=DL460.puffs.filter(p=>p.age<p.life);
 for(const p of particles)if(!DL460.seen.has(p)){DL460.seen.add(p);dl480Burst(p);
  if(p.type==='ring'&&p.color==='#e8c794'){const s=p.size;DL460.counts.fire++;dl460Puff('fire',p.x,p.y-s*.22,{ground:p.ground,life:.85,size:s*1.15});for(let i=0;i<5;i++)dl460Puff('smoke',p.x+dl460Rnd(-.4,.4)*s,p.y-dl460Rnd(.1,.5)*s,{ground:p.ground,life:dl460Rnd(1.6,2.8),size:s*dl460Rnd(.5,.8),vy:dl460Rnd(-46,-22),alpha:.62,delay:.12});}
  else if(p.type==='hit'&&(DL460.mist=(DL460.mist||0)+1)%6===0)dl460Puff('mist',p.x,p.y,{ground:p.ground,life:.34,size:17,color:p.color,alpha:.5});}
 if(flash>0&&!(DL460.flash>0)&&phase==='combat'){const m=dl460Muzzle();if(m){const near=view==='front',k=near?1:view==='rear'?.3:.5;DL460.counts.smoke++;for(let i=0;i<2;i++)dl460Puff('smoke',m.x+dl460Rnd(-6,6)*k,m.y-8*k,{view,life:dl460Rnd(.5,.95),size:46*k,vx:dl460Rnd(-16,16),vy:-34*k,alpha:.26});
   const pose=window.DL35Weapon?.state?.lastPose;if(near&&pose&&data.settings.motion!==false&&!/flamer|launcher|crossbow|harpoon|revolver|foam/i.test(run.activeId)){DL460.counts.casing++;const x=pose.anchorX+(pose.muzzleX-pose.anchorX)*.38,y=pose.anchorY+(pose.muzzleY-pose.anchorY)*.38;dl460Puff('casing',x+14,y,{view,life:.75,size:11,vx:dl460Rnd(190,310),vy:dl460Rnd(-430,-300),spin:dl460Rnd(9,20)});}}}
 DL460.flash=flash;
}
function dl460DrawPuffs(){
 for(const p of DL460.puffs){const q=p.view?{x:p.x,y:p.y,scale:1}:dl460Place(p.x,p.y,p.ground),k=p.age/p.life,s=p.size*q.scale;
  if(p.kind==='fire'){dl460Frame(Math.min(15,Math.floor(k*16)),q.x,q.y,s*2.3,s*2.3,p.rot*.08,1);dl460Frame(Math.min(15,Math.floor(k*16)),q.x,q.y,s*2.3,s*2.3,p.rot*.08,(1-k)*.55*dl442FlashOpacity(),'lighter');}
  else if(p.kind==='smoke'){if(p.age<(p.delay||0))continue;dl460Frame(p.frame,q.x,q.y,s*(1+k*1.5)*1.6,s*(1+k*1.5)*1.6,p.rot,p.alpha*Math.min(1,k*8)*(1-k)*(1-k));}
  else if(p.kind==='mist'){const r=s*(.4+k*1.3),g=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,r);ctx.save();ctx.globalAlpha=p.alpha*(1-k);g.addColorStop(0,p.color);g.addColorStop(1,p.color+'00');if(/^#[0-9a-f]{6}$/i.test(p.color)){ctx.fillStyle=g;ctx.fillRect(q.x-r,q.y-r,2*r,2*r);}ctx.restore();}
  else{ctx.save();ctx.translate(q.x,q.y);ctx.rotate(p.rot);const g=ctx.createLinearGradient(0,-3,0,3);g.addColorStop(0,'#fbe3a1');g.addColorStop(.5,'#b98a3c');g.addColorStop(1,'#5c4018');ctx.fillStyle=g;ctx.fillRect(-7,-2.6,14,5.2);ctx.fillStyle='#e9c776';ctx.fillRect(-8,-3.1,2,6.2);ctx.restore();}
 }
}
// Same particles, positions and durations as before; sparks become streaks and droplets follow their velocity.
function dl460Particles(){
 dl470Shots();if(!dl460Rich())return false;dl460Tick();dl460DrawPuffs();dl480Spray();ctx.save();ctx.lineCap='round';
 for(const p of particles){const q=dl460Place(p.x,p.y,p.ground),life=clamp(p.life/p.max,0,1),s=q.scale||1;
  if(p.type==='ring'){const r=Math.max(.1,p.size*(1-life)*s);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=life*.7*dl442FlashOpacity();ctx.strokeStyle=p.color;for(const w of [9,3]){ctx.lineWidth=w*life*Math.max(.5,s);ctx.beginPath();ctx.ellipse(q.x,q.y,r,r*(isDepth()?.35:.42),0,0,Math.PI*2);ctx.stroke();}continue;}
  const e=dl460Place(p.x-p.vx*.035,p.y-p.vy*.035,p.ground),spark=p.type==='spark';ctx.globalCompositeOperation=spark?'lighter':'source-over';ctx.globalAlpha=life*(spark?dl442FlashOpacity():.95);
  ctx.strokeStyle=p.color;ctx.lineWidth=Math.max(.7,p.size*(spark?.55:.8)*s);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(q.x,q.y);ctx.stroke();
  if(spark){ctx.globalAlpha*=.28;ctx.lineWidth*=4;ctx.stroke();}}
 ctx.restore();
 if(flash>0&&phase==='combat'&&run?.activeId!=='flamer'){const m=dl460Muzzle();if(m){const k=currentView()==='front'?1:currentView()==='rear'?.22:.42,a=dl442FlashOpacity(),r=(50+dl460Rnd(0,18))*k;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;const g=ctx.createRadialGradient(m.x,m.y,0,m.x,m.y,r);g.addColorStop(0,'#fff6d8');g.addColorStop(.18,'#ffc766cc');g.addColorStop(.5,'#ff8a2e40');g.addColorStop(1,'#ff6a0000');ctx.fillStyle=g;ctx.fillRect(m.x-r,m.y-r,2*r,2*r);ctx.restore();}}
 return true;
}
function dl460Flame(x,y,w,h,seed,alpha=1){const t=data.settings.motion===false?0:worldTime;dl460Frame(16+Math.floor(wrapPositive(t*15+seed*3,8)),x,y-h*.46,w,h,0,alpha);dl460Frame(16+Math.floor(wrapPositive(t*15+seed*3,8)),x,y-h*.46,w,h,0,alpha*.4*(.4+.6*dl442FlashOpacity()),'lighter');}
function dl460Fires(){
 if(!dl460Rich())return false;for(const f of fires){const p=dl460Place(f.x,f.y,f.ground??inferFeet(f.x,f.y)),s=p.scale,a=Math.min(1,f.life/1.2);ctx.save();const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,110*s);g.addColorStop(0,'#ff9a3c66');g.addColorStop(1,'#ff6a0000');ctx.globalAlpha=a;ctx.translate(0,p.y);ctx.scale(1,.24);ctx.translate(0,-p.y);ctx.fillStyle=g;ctx.fillRect(p.x-110*s,p.y-110*s,220*s,220*s);ctx.restore();
  for(let i=0;i<5;i++)dl460Flame(p.x+(-62+i*31)*s,p.y+(i%2*5)*s,72*s,(74+(i*37%5)*9)*s,i,a);}
 return true;
}
function dl460Burn(p,s,seed){if(!dl460Rich())return false;for(let i=0;i<3;i++)dl460Flame(p.x+(-14+i*14)*s,p.feet-(4+i%2*26)*s,42*s,58*s,seed+i,.88);return true;}
// The painted silhouette, laid on the ground away from the key light.
function dl460Shadow(type,cell,box){
 if(DL480.mapped)return true;if(dl450Tier()==='off')return false;const art=dl450Atlas(type,2);if(!art)return false;const key='shadow|'+type;let c=DL450Actors.cache.get(key);
 if(!c){c=document.createElement('canvas');c.width=art.width;c.height=art.height;const g=c.getContext('2d');g.drawImage(art,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#03070a';g.fillRect(0,0,c.width,c.height);dl470Penumbra(c,Math.max(1,Math.round(c.height/(cell[3]*.25))));DL450Actors.cache.set(key,c);}
 const climate=dl450Climate(),yaw=DL450_YAW[currentView()]??0,vx=climate.open?Math.sin(climate.moon-yaw):.3,[sx,sy,cw,ch]=cell.map(v=>v*.25),[X,Y,DW,DH]=box;
 ctx.save();ctx.globalAlpha=climate.open?(climate.storm||climate.rain?.32:.50):.34;ctx.transform(1,0,vx*.62*(ctx.getTransform().a<0?-1:1),-.30,0,0);ctx.drawImage(c,sx,sy,cw,ch,X,Y,DW,DH);ctx.restore();DL460.counts.shadow++;return true;
}
// Conifers grown once from whorls of drooping, needled branches; only the finished picture is reused.
function dl460PineArt(seed,snow){
 const key=seed+'|'+snow;let c=DL460.pines.get(key);if(c)return c;c=document.createElement('canvas');c.width=300;c.height=560;const g=c.getContext('2d'),keep=dl460Seed;dl460Seed=seed*7919+11;g.lineCap='round';
 const trunk=g.createLinearGradient(140,0,160,0);trunk.addColorStop(0,'#3d3428');trunk.addColorStop(.4,'#2a231c');trunk.addColorStop(1,'#100e0c');g.fillStyle=trunk;g.beginPath();g.moveTo(149,18);g.lineTo(151,18);g.lineTo(160,556);g.lineTo(140,556);g.fill();
 for(let i=0;i<54;i++){const k=i/53,y=22+k*468,span=(8+k*122)*dl460Rnd(.74,1.08);for(let b=0;b<9;b++){const a=-1+b/4+dl460Rnd(-.12,.12),front=1-Math.abs(a),len=span*(.35+.65*Math.abs(a)),dir=Math.sign(a)||1,droop=len*(.30+.18*k)+front*20,y0=y+dl460Rnd(-5,5);
   for(let n=0;n<=11;n++){const u=n/11,x=150+dir*len*u,yy=y0+droop*u*u,sz=(3.4+7*k)*(1.15-u*.6),lit=clamp(.30+.34*front-.26*dir*u*.8+(1-k)*.10+dl460Rnd(-.10,.10),.05,.95);g.strokeStyle=`rgb(${18+lit*52|0},${34+lit*74|0},${32+lit*52|0})`;g.lineWidth=1.25;g.beginPath();for(const q of[-1,-.3,.45,1]){g.moveTo(x,yy);g.lineTo(x+dir*sz*.7+q*2,yy+q*sz*.75+sz*.35);}g.stroke();
    if(snow&&dl460Rnd()<.5*(.45+front)*Math.min(1,k*3)){g.strokeStyle=`rgba(${178+lit*60|0},${194+lit*50|0},${206+lit*44|0},.85)`;g.lineWidth=1.9;g.beginPath();g.moveTo(x-sz*.4,yy-1.6);g.lineTo(x+sz*.55,yy-.6);g.stroke();}}}}
 dl460Seed=keep;DL460.pines.set(key,c);return c;
}
function dl460Pine(x,y,h,seed=0,snow=false){if(dl450Tier()==='off')return false;const c=dl460PineArt(Math.abs(Math.round(seed))%4,!!snow),w=h*300/560;ctx.save();ctx.imageSmoothingQuality='high';if(seed%2)ctx.translate(x,0),ctx.scale(-1,1),ctx.translate(-x,0);ellipse(x,y,w*.34,h*.022,'#04090c66');ctx.drawImage(c,x-w/2,y-h*.985,w,h);ctx.restore();DL460.counts.pine++;return true;}

// Distant blocks: storeys, dark and lit windows, roof plant and blast damage, painted once per seed and distance.
function dl460Block(seed,layer){
 const key='b'+seed+'|'+layer;let c=DL460.pines.get(key);if(c)return c;c=document.createElement('canvas');c.width=160;c.height=260;const g=c.getContext('2d'),keep=dl460Seed;dl460Seed=seed*3571+layer*97+5;
 const tone=[[62,79,88],[41,56,65],[25,37,44]][layer],css=(k,a=1)=>`rgba(${tone.map(v=>Math.round(clamp(v*k,0,255))).join()},${a})`,top=26,cw=[7,9,11][layer],rh=[9,11,13][layer];
 const wall=g.createLinearGradient(0,0,160,0);wall.addColorStop(0,css(1.28));wall.addColorStop(.62,css(1));wall.addColorStop(.63,css(.72));wall.addColorStop(1,css(.60));g.fillStyle=wall;
 g.beginPath();g.moveTo(0,260);g.lineTo(0,top);const broken=dl460Rnd()<.4;if(broken){let x=0;while(x<160){g.lineTo(x,top+dl460Rnd(0,34));x+=dl460Rnd(14,46);}}else g.lineTo(160,top);g.lineTo(160,260);g.fill();g.globalCompositeOperation='source-atop';
 for(let y=top+10;y<258;y+=rh){g.fillStyle=css(1.22,.5);g.fillRect(0,y-3,160,1);for(let x=5;x<154;x+=cw){const r=dl460Rnd();if(x>96&&x<104)continue;g.fillStyle=r>.972?`rgba(238,186,112,${.9-layer*.05})`:r>.60?css(.42):r>.30?css(.54):css(.82);g.fillRect(x,y,cw*.55,rh*.52);if(r<.05){g.fillStyle=css(.25,.8);g.fillRect(x-2,y-2,cw,rh);}}}
 for(let i=0;i<26;i++){g.fillStyle=css(.35,.10);g.fillRect(dl460Rnd(0,160),dl460Rnd(top,150),dl460Rnd(1,5),dl460Rnd(20,110));}
 const haze=g.createLinearGradient(0,120,0,260);haze.addColorStop(0,'rgba(120,140,146,0)');haze.addColorStop(1,`rgba(120,140,146,${.42-layer*.10})`);g.fillStyle=haze;g.fillRect(0,0,160,260);g.globalCompositeOperation='source-over';
 g.fillStyle=css(.8);if(!broken){if(dl460Rnd()<.6)g.fillRect(dl460Rnd(20,90),top-9,dl460Rnd(16,34),10);if(dl460Rnd()<.5)g.fillRect(dl460Rnd(20,140),2,1.6,26);if(dl460Rnd()<.35){const x=dl460Rnd(30,110);g.fillRect(x,top-17,16,13);g.fillRect(x+2,top-5,2,7);g.fillRect(x+12,top-5,2,7);}}
 dl460Seed=keep;DL460.pines.set(key,c);return c;
}
function dl460Building(x,horizon,w,h,seed,layer){if(dl450Tier()==='off')return false;ctx.drawImage(dl460Block(seed%7,layer),0,0,160,260,x,horizon-h*1.11,w,h*1.11+3);return true;}
// Snow-loaded ridges: gullies fall away from each crest, snow holds on the gentle ground. Half resolution keeps it quick.
function dl460RidgeArt(){
 let c=DL460.pines.get('ridge');if(c)return c;c=document.createElement('canvas');c.width=720;c.height=150;
 const g=c.getContext('2d'),img=g.createImageData(720,150),d=img.data,h1=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v);},tab=Float32Array.from({length:4096},(_,i)=>h1(i)),ns=x=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return tab[i&4095]*(1-u)+tab[i+1&4095]*u;},n2=(x,y)=>{const j=Math.floor(y),f=y-j,u=f*f*(3-2*f);return ns(x+j*57.3)*(1-u)+ns(x+(j+1)*57.3)*u;};
 for(let l=0;l<3;l++){const H0=[136,92,48][l],hz=[.50,.30,.12][l],ridge=x=>{let v=0,a=1,f=[.0058,.0082,.013][l],s=0;for(let o=0;o<6;o++){v+=a*(1-Math.abs(ns(x*f+l*31+o*9+3)*2-1));s+=a;a*=.48;f*=2.1;}return Math.pow(v/s,1.7)*H0*1.30;};
  for(let x=0;x<720;x++){const r=ridge(x),fall=clamp((ridge(x+7)-ridge(x-7))/9,-1,1),y0=Math.max(0,Math.floor(150-r));for(let y=y0;y<150;y++){const dep=y-(150-r),q=x+dep*fall*.9+400,f=u=>n2(u*.055,y*.022+l*7)*.5+n2(u*.14,y*.05)*.3+n2(u*.36,y*.16)*.2,e=f(q),lit=clamp(.46-fall*.42+(e-f(q+1.6))*4.2,.04,1),snow=clamp((e*1.5-.42-dep/150*.75)*4+.4,0,1),i=(y*720+x)*4,m=clamp(hz+dep/H0*.26,0,.78);
   for(let b=0;b<3;b++)d[i+b]=([26,35,43][b]*(.5+.8*lit)*(1-snow)+[128,148,166][b]*(.30+.74*lit)*snow)*(1-m)+[58,72,82][b]*m;d[i+3]=Math.max(d[i+3],y===y0?140:255);}}}
 g.putImageData(img,0,0);DL460.pines.set('ridge',c);return c;
}
function dl460Ridges(base){if(dl450Tier()==='off')return false;const c=dl460RidgeArt();ctx.save();ctx.imageSmoothingQuality='high';ctx.drawImage(c,0,base-300,W,300);const g=ctx.createLinearGradient(0,base-150,0,base);g.addColorStop(0,'#5a6c7400');g.addColorStop(1,'#5a6c7488');ctx.fillStyle=g;ctx.fillRect(0,base-150,W,150);ctx.restore();return true;}

// Each place answers gunfire with its own room: a convolution tail generated from the site, no audio file.
const DL460_ROOMS={metro:[2.1,.34,2600],dark:[1.7,.30,1900],tower:[1.3,.26,3400],tunnel:[2.0,.34,2500],north:[1.5,.13,1700],water:[1.1,.07,2200],air:[.6,.05,3000],highway:[1.0,.10,2300],land:[1.2,.16,2600]};
function dl460Room(){
 const a=dlAudio,c=a.ctx;if(!c||!a.sfx||!a.master||!run)return;const climate=dl450Climate(),id=climate.id==='tunnel'?'tunnel':DL460_ROOMS[climate.family]?climate.family:'land';
 try{
  if(DL460.space?.ctx!==c){const send=c.createGain(),conv=c.createConvolver(),tone=c.createBiquadFilter(),wet=c.createGain();send.gain.value=1;wet.gain.value=0;tone.type='lowpass';a.sfx.connect(send);send.connect(conv);conv.connect(tone);tone.connect(wet);wet.connect(a.master);DL460.space={ctx:c,conv,tone,wet,id:null};}
  const s=DL460.space;if(s.id===id)return;s.id=id;const [sec,level,cut]=DL460_ROOMS[id],n=Math.floor(c.sampleRate*sec),b=c.createBuffer(2,n,c.sampleRate),keep=dl460Seed;dl460Seed=4099;
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++)d[i]=dl460Rnd(-1,1)*Math.pow(1-i/n,3.2)*Math.min(1,i/240);for(const e of[.013,.029,.047,.083]){const at=Math.floor((e*(1+ch*.13)*(sec+.4))*c.sampleRate);if(at<n)d[at]+=.8*(1-e*6);}}
  dl460Seed=keep;s.conv.buffer=b;s.tone.frequency.value=cut;s.wet.gain.setTargetAtTime(level,c.currentTime,.15);
 }catch(_){/* Reverb is optional; dry sound continues. */}
}
const dl460MixPrior=syncAudioMix;syncAudioMix=function(immediate=false){const out=dl460MixPrior(immediate);dl460Room();return out;};
queueMicrotask(()=>{if(window.__DL)window.__DL.next460={state:()=>({counts:{...DL460.counts},puffs:DL460.puffs.length,lights:DL460.lights.length,room:DL460.space?.id||null,wet:DL460.space?.wet.gain.value??null,buffer:DL460.space?.conv.buffer?.duration??null,master:dlAudio.master?.gain.value??null,pines:DL460.pines.size}),atlas:()=>dl460Atlas(),art:{ridge:()=>dl460RidgeArt(),block:()=>dl460Block(1,1),pine:()=>dl460PineArt(1,true)},mix:()=>{initAudio();syncAudioMix(true);},gather:()=>dl460Gather().map(l=>[...l])};});
