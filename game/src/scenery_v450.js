/* 0.45.0 — Scenery that meets the volumetric sky and water: shores, distant land and wakes. */
function dl450Ground(y,color,texture,alpha=.3){rect(0,y,W,H-y,color);v25Texture(texture,0,y,W,H-y,alpha);const g=ctx.createLinearGradient(0,y,0,y+170);g.addColorStop(0,'#7f8f8c55');g.addColorStop(.25,'#5d6d6c26');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(0,y,W,170);}
// Far detail is one cached silhouette; windows only appear on the nearest layer.
function dl450Skyline(horizon,kind,shift=0){
 for(let layer=0;layer<3;layer++){const tone=['#3a4c55','#27373f','#17252b'][layer],step=[58,86,124][layer],n=Math.ceil(W/step)+3,span=n*step;
  for(let i=0;i<n;i++){const seed=(i*37+layer*53)%97,x=wrapPositive(i*step-shift*(.2+layer*.4),span)-step,h=(kind==='forest'?34:22)+seed*(.35+layer*.22);
   if(kind==='forest'){for(let k=0;k<4;k++){const tree=h*(.42+((seed+k*31)%50)/90),tx=x+k*step*.27;for(let r=0;r<4;r++){const w=tree*(.09+r*.065),y=horizon-tree*(1-r*.24);polygon([[tx-w,y+tree*.3],[tx,y],[tx+w,y+tree*.3]],tone);}}rect(x-step*.3,horizon-h*.24,step*1.4,h*.24+4,tone);continue;}
   if(kind==='coast'){if(seed%3===layer%3)polygon([[x-step*1.5,horizon+3],[x-step*.6,horizon-h*.34],[x+step*.2,horizon-h*.5],[x+step*.9,horizon-h*.22],[x+step*2,horizon+3]],tone);continue;}
   const block=dl460Building(x,horizon,step*.78,h*1.25,seed,layer);if(!block)rect(x,horizon-h,step*.78,h+3,tone);
   if(kind==='works'&&seed%4===0){rect(x+step*.3,horizon-h-46-layer*10,8+layer*3,50+layer*10,tone);if(layer===2)ellipse(x+step*.3+7,horizon-h-58,3,3,worldTime%2.4<1.2||data.settings.motion===false?'#e2674f':'#6b3a35');}
   if(layer===2&&!block)for(let r=0;r<3;r++)for(let c=0;c<4;c++)if((seed+r*5+c*7)%6===0)rect(x+8+c*19,horizon-h+8+r*13,5,5,'#e3b56bb0');}
 }
}
function dl450DepthWater(){
 const site=siteFor(),id=site.id,h=247,t=data.settings.motion===false?0:v30WaterTravel(),rear=currentView()==='rear';
 if(!dl450Sea(h,{flow:(rear?-1:1)*t*.045,wake:id==='waterCanal'?.55:.8,height:3.6}))return false;
 dl450Skyline(h,id==='waterIndustrial'?'works':id==='waterOpen'?'coast':'city');
 const haze=ctx.createLinearGradient(0,h-60,0,h+46);haze.addColorStop(0,'#8ea5a600');haze.addColorStop(.6,'#8ea5a63d');haze.addColorStop(1,'#8ea5a600');ctx.fillStyle=haze;ctx.fillRect(0,h-60,W,106);
 if(id==='waterCanal')for(const side of[-1,1]){const x=k=>720+side*k,wall=[[x(150),h],[x(150),h-26],[x(1000),h-190],[x(1000),H]];
  v24Clip(wall,()=>{rect(0,0,W,H,'#33464a');v25Texture('damp-concrete',0,0,W,H,.5);});line(...wall[1],...wall[2],'#93a49b',5);
  for(let i=0;i<9;i++){const k=Math.pow(wrapPositive(i/9+(rear?1:-1)*t*.0012,1),2),q=150+k*850,y=h-26-164*k,b=h+(H-h)*k;line(x(q),y,x(q),b,'#1c2b2f',2+k*12);if(i%3===0){ellipse(x(q),y-10*(.3+k),4+k*8,4+k*8,'#ffd995');}}
 }
 return true;
}
function dl450SideWater(plan,t){const id=plan.id,h=372;if(!dl450Sea(h,{flow:t*3.2,wake:0,height:4.4}))return false;
 dl450Skyline(h,id==='waterIndustrial'?'works':id==='waterOpen'?'coast':'city',t*22);
 if(id==='waterCanal'){rect(0,h-16,W,30,'#4a5a57');v25Texture('damp-concrete',0,h-16,W,30,.5);line(0,h-16,W,h-16,'#9aa99d',4);for(let i=0;i<9;i++){const x=wrapPositive(i*190-t*36,W+190)-95;line(x,h-16,x,h-92,'#2c3d42',6);ellipse(x,h-96,6,6,'#ffd995');}}
 return true;}
// Vector props keep their exact shape, hitboxes and moving parts; only their finish changes. They are
// painted on one reusable layer, given a material and a key light, then composited once.
const DL450_PROP={canvas:null,g:null,busy:false,count:0};
function dl450Material(paint,{texture='hazard-metal',alpha=.34,light=.3,gun=false}={}){
 if(DL450_PROP.busy||!v25TexturesEnabled()||['off','low'].includes(dl450Tier()))return paint();
 const real=ctx,view=real.getTransform(),c=DL450_PROP.canvas||=document.createElement('canvas');
 if(c.width!==canvas.width||c.height!==canvas.height){c.width=canvas.width;c.height=canvas.height;DL450_PROP.g=c.getContext('2d');}
 const g=DL450_PROP.g;let out;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,c.width,c.height);g.setTransform(view);
 DL450_PROP.busy=true;ctx=g;
 try{out=paint();
  g.setTransform(view);g.globalAlpha=1;g.globalCompositeOperation='source-atop';v25Texture(texture,0,0,W,H,alpha);
  const shade=g.createLinearGradient(0,H*.35,0,H);shade.addColorStop(0,`rgba(206,222,226,${light*.32})`);shade.addColorStop(.45,'rgba(20,30,34,0)');shade.addColorStop(1,`rgba(4,9,12,${light})`);g.fillStyle=shade;g.fillRect(0,0,W,H);
 }finally{ctx=real;DL450_PROP.busy=false;}
 if(!gun)dl470PropShadow(real,c);
 const lit=dl460Relief(c,{texture,gun});
 real.save();real.setTransform(1,0,0,1,0,0);real.globalAlpha=1;real.globalCompositeOperation='source-over';real.drawImage(lit?DL450.surface:c,0,0);real.restore();DL450_PROP.count++;return out;
}
const dl450DepthBarricadePrior=drawDepthBarricade;drawDepthBarricade=function(){return dl450Material(dl450DepthBarricadePrior,{texture:!v32Family()&&!isMetroRun()&&siteFor()?.id!=='harbor'?'frosted-wood':'cargo-metal',alpha:.42});};
const dl450SideBarricadePrior=drawBarricade;drawBarricade=function(){return dl450Material(dl450SideBarricadePrior,{texture:'cargo-metal',alpha:.3,light:.2});};
// Weapon, fitted parts, mechanism and gloves share this last entry point, so one layer lights them together.
const dl450GunPrior=dl403DrawGunOnce;dl403DrawGunOnce=function(){if(currentView()!=='front')return dl450GunPrior();return dl450Material(dl450GunPrior,{texture:'cargo-metal',alpha:.16,light:.42,gun:true});};
// Interiors get one grime pass; the deck behind the barricade gets the same ground as the road before it.
const dl450BackdropPrior=depthBackdrop;depthBackdrop=function(){const out=dl450BackdropPrior();if(!run||!v25TexturesEnabled()||['off','low'].includes(dl450Tier()))return out;
 const f=v32Family(),id=siteFor().id,metro=isMetroRun();
 if(f==='tower'||f==='dark'||(metro&&id!=='metroViaduct')||id==='tunnel'){ctx.save();ctx.globalCompositeOperation='overlay';v25Texture('damp-concrete',0,0,W,H,.38);ctx.restore();return out;}
 if(!f&&!metro){const deck=[depthGround(1040,420),depthGround(1135,420),depthGround(1135,694),depthGround(1040,694)].map(p=>[p.x,p.y]);v25TextureClip(isNorthSite()?'snow-mud':'damp-concrete',deck,.5);}
 return out;};
