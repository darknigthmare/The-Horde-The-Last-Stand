/* 0.47.0 — Surface maps. Height, normal, occlusion and roughness are rebuilt on the GPU from procedural noise or
   from the painted art itself, then lit by the same key light and the same lamps as the rest of the image.
   Nothing here is active on the low or off levels, and nothing reads or writes the fight. */
const DL470M={emit:null,emitG:null,counts:{terrain:0,actor:0,mirror:0,soft:0,emit:0}};
// Perspective ground: aggregate, cracks, drifts or slabs, with a short shadow march across the height field.
DL450_FS.terrain=`#version 300 es
precision highp float;precision highp sampler3D;uniform float uH,uTop0,uCamH,uFlow,uSide,uKind,uCaus,uAmt;${DL460_LIT}${DL470_CAUSTIC}
float ht(vec2 p){float a=texture(uNoise,vec3(p*.021,.15)).r,b=texture(uNoise,vec3(p*.093,.35)).g,c=texture(uNoise,vec3(p*.31,.55)).a,d=texture(uNoise,vec3(p*.61,.8)).a;
 if(uKind>1.5){vec2 s=abs(fract(p*vec2(.22,.16))-.5);float j=smoothstep(.485,.47,max(s.x,s.y));return j*.42+a*.22+c*.05+d*.05;}
 if(uKind>.5)return a*.95+b*.30+c*.09;
 float k=texture(uNoise,vec3(p*.17+c*.02,.35)).g,crack=mix(1.,smoothstep(.0,.030,abs(k-.47+(c-.5)*.09)),smoothstep(.44,.60,a));return crack*.15+a*.30+b*.05+c*.07+d*.10;}
void main(){vec2 px=vec2(gl_FragCoord.x/uRes.x*1440.,uTop0+(810.-uTop0)*(1.-gl_FragCoord.y/uRes.y));vec3 v=normalize(vec3(px.x-720.,min(uH-px.y,-.8),900.));float t=uCamH/-v.y;vec2 p=v.xz*t+(uSide>.5?vec2(uFlow,0.):vec2(0.,uFlow));
 float e=.018+t*.0042,h=ht(p),fade=exp(-t*.026);vec3 n=normalize(vec3(-(ht(p+vec2(e,0.))-h)/e*.62*fade,1.,-(ht(p+vec2(0.,e))-h)/e*.62*fade));
 vec3 k=normalize(vec3(uKey.x,uKey.y,uKey.z*.8));float l=max(dot(n,k),0.)/k.y;
 float sh=1.;for(float i=1.;i<5.;i++){float q=ht(p+k.xz*i*.075*(1.+t*.05));sh=min(sh,1.-clamp((q-h-i*.030)*4.5,0.,.62)*(1.-i*.13));}
 float wide=texture(uNoise,vec3(p*.021,.15)).r,ao=clamp(.62+(h-wide*.34)*.95,.55,1.12);
 float g=l*mix(1.,sh,fade)*mix(1.,ao,.75);vec3 half_=normalize(k-v);float sp=pow(max(dot(n,half_),0.),mix(34.,14.,step(.5,uKind)))*(.10+.10*fract(h*7.));
 float c=.5*g+sp;if(uCaus>0.)c+=caustic(p*.62,uT*.7)*uCaus*fade*.5;c=mix(.5,c,uAmt*clamp((px.y-uTop0)/34.,0.,1.)*(.25+.75*fade));
 // Ground albedo: damp moss, rust and dust over the aggregate; snow lets the light through and turns blue in its hollows.
 float m1=texture(uNoise,vec3(p*.013,.65)).r,m2=texture(uNoise,vec3(p*.047,.9)).b;vec3 tint=uKind>1.5?mix(vec3(.97,1.,1.02),vec3(1.05,1.,.92),m2):uKind>.5?mix(vec3(.86,.98,1.16),vec3(1.05,1.02,.97),clamp(g*.9,0.,1.)):mix(mix(vec3(.97,1.01,.97),vec3(1.07,1.,.93),smoothstep(.35,.65,m1)),vec3(1.),smoothstep(.62,.35,m2)*.6);
 o=vec4(clamp(vec3(c)*mix(vec3(1.),tint,clamp((px.y-uTop0)/60.,0.,1.)),.08,.92),1.);}`;
// Painted bodies: normal and thickness maps from the art, wrapped light with blood-red scattering, Fresnel rim.
DL450_FS.actor=`#version 300 es
precision highp float;precision highp sampler3D;uniform sampler2D uLayer;uniform float uPx;${DL460_LIT}
vec4 S(vec2 u,float l){vec4 c=textureLod(uLayer,u,l);return vec4(c.rgb/max(c.a,.02),c.a);}
float ht(vec2 u){vec4 a=S(u,.6);return textureLod(uLayer,u,2.+uPx).a*1.1+textureLod(uLayer,u,3.4+uPx).a*1.5+lum(a.rgb)*.85;}
void main(){vec2 u=gl_FragCoord.xy/uRes,e=1.25/uRes;vec4 c=texture(uLayer,u);if(c.a<.01){o=vec4(0.);return;}vec3 a=albedo(c.rgb/c.a,S(u,4.5+uPx).rgb,S(u,8.).rgb,.42);
 vec2 g=vec2(ht(u+vec2(e.x,0.))-ht(u-vec2(e.x,0.)),ht(u+vec2(0.,e.y))-ht(u-vec2(0.,e.y)));vec3 N=normalize(vec3(-g*2.1,1.));
 float l=lum(a),near=lum(S(u,2.2+uPx).rgb),wide=lum(S(u,4.+uPx).rgb),thick=smoothstep(.35,1.,textureLod(uLayer,u,3.6+uPx).a);
 float ao=clamp(1.+(l-near)*.9+(near-wide)*.7,.58,1.16),nd=dot(N,uKey),w=.45,wrap=clamp((nd+w)/(1.+w),0.,1.);
 float skin=smoothstep(.0,.10,a.r-a.b)*smoothstep(-.03,.05,a.r-a.g)*smoothstep(.08,.26,l);
 vec3 dif=uKeyC*wrap*1.05+mix(uGroundC,uSkyC,N.y*.5+.5)*.72+.30;
 vec3 sss=vec3(.78,.20,.11)*skin*(clamp(wrap-max(nd,0.),0.,1.)*1.25+(1.-thick)*.42*(1.-uKey.z));
 float rough=mix(.52,.78,skin),fr=pow(1.-clamp(N.z,0.,1.),3.);vec3 H=normalize(uKey+vec3(0.,0.,1.));float sp=pow(max(dot(N,H),0.),mix(38.,13.,rough))*(1.-rough)*.9;
 vec3 lit=a*dif+a*sss+sss*.10+uKeyC*sp*.45+(uSkyC*.65+uKeyC*.40)*fr*(.35+.65*step(0.,g.x*-uKey.x+g.y*-uKey.y))*.62;
 lit*=ao;o=vec4(clamp(mix(a,lit,.88),0.,1.)*c.a,c.a);}`;

function dl470Terrain(horizon,{top=horizon,kind=0,flow=0,height=2.6,caustic=0,amount=.8,clip=null}={}){
 return dl450Guard(tier=>{if(!tier.light)return false;const climate=dl450Climate(),w=tier.sea,h=Math.max(32,Math.round(w*(H-top)/W));dl460Gather();const lit=dl460Lit(climate).u;
  const c=dl450Layer('terrain',w,h,caustic?Math.min(20,tier.seaHz):tier.seaHz,[climate.id,currentView(),horizon,top,kind,Math.round(flow*50)].join(),()=>dl450Draw('terrain',w,h,{...lit,uH:horizon,uTop0:top,uCamH:height,uFlow:flow,uSide:isDepth()?0:1,uKind:kind,uCaus:caustic,uAmt:amount}));
  ctx.save();if(clip){ctx.beginPath();clip.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.clip();}ctx.globalCompositeOperation='hard-light';dl450Blit(c,0,top,W,H-top);ctx.restore();DL470M.counts.terrain++;});
}
// The mirrored ground tiles step back where the procedural relief takes over.
const dl470TexturePrior=v25Texture;v25Texture=function(name,x,y,w,h,alpha=1){return dl470TexturePrior(name,x,y,w,h,DL450_TIERS[dl450Tier()]?.light&&!DL450_PROP.busy?alpha*(name==='snow-mud'?.38:name==='cracked-asphalt'?.7:1):alpha);};
const dl470WetPrior=dl450Wet;dl450Wet=function(horizon,o={}){dl470Terrain(horizon,{top:o.top??horizon,kind:dl450Climate().family==='north'?1:0,flow:o.flow||0,amount:.8});return dl470WetPrior(horizon,o);};
// Called by the depth painters between the road and the props, so booths and trees stand on the relief.
function dl470GroundNow(){const c=dl450Climate(),f=c.family;if(f==='land'){dl470Terrain(276,{kind:c.id==='tunnel'?2:c.id==='farm'?1:0,amount:c.id==='tunnel'?.6:.8});if(c.wet)dl470WetPrior(276,{});}else if(f==='north'){dl470Terrain(400,{kind:1,amount:.95});if(c.wet)dl470WetPrior(400,{});}else if(f==='highway'){dl470Terrain(247,{kind:0,amount:.7});if(c.wet)dl470WetPrior(247,{});}}
const dl470BackPrior=depthBackdrop;depthBackdrop=function(){const out=dl470BackPrior();if(!run)return out;const c=dl450Climate(),f=c.family,rear=currentView()==='rear'?-1:1;
 if(f==='metro'){const vp=V18_PERSPECTIVE.metroVP[currentView()==='rear'?'rear':'front'],y=vp.y+22;dl470Terrain(vp.y,{top:y,kind:0,amount:.7,flow:data.settings.motion===false?0:rear*metroTravel()*.05,caustic:c.id==='metroFlood'?.8:0,clip:[[0,H],[vp.x-60,y],[vp.x+60,y],[W,H]]});}
 return out;};

// Bodies are lit once per picture, view and facing, then reused like any other sprite.
function dl470Skin(c,level,flip){
 let done=false;dl450Guard(tier=>{if(!tier.light)return false;const t=dl460Upload('actor'+level,c),climate=dl450Climate();const u=dl460Lit(climate).u,k=u.uKey;dl450Draw('actor',c.width,c.height,{uNoise:u.uNoise,uT:0,uKey:[flip?-k[0]:k[0],k[1],k[2]],uKeyC:u.uKeyC,uSkyC:u.uSkyC,uGroundC:u.uGroundC,uLayer:{tex:t.tex},uPx:[1,0,-1][level]});const g=c.getContext('2d');g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='copy';g.drawImage(DL450.surface,0,0);g.restore();DL470M.counts.actor++;done=true;});return done;
}
// Penumbra: the shadow is sharp under the feet and spreads toward the head of the same picture.
function dl470Penumbra(c,rows){
 const w=c.width,h=c.height,s=document.createElement('canvas'),b=document.createElement('canvas'),m=document.createElement('canvas');s.width=Math.max(4,w/7|0);s.height=Math.max(4,h/7|0);b.width=m.width=w;b.height=m.height=h;s.getContext('2d').drawImage(c,0,0,s.width,s.height);
 const g=b.getContext('2d'),x=m.getContext('2d'),row=h/rows;g.imageSmoothingQuality='high';g.drawImage(s,0,0,w,h);const fade=(q,flip)=>{q.globalCompositeOperation='destination-in';const k=q.createLinearGradient(0,0,0,h);for(let i=0;i<rows;i++){const a=i/rows,z=(i+1)/rows-1e-4;k.addColorStop(a,flip?'#0000':'#000');k.addColorStop(a+(z-a)*.35,flip?'#0002':'#000d');k.addColorStop(a+(z-a)*.92,flip?'#000':'#0000');k.addColorStop(z,flip?'#000':'#0000');}q.fillStyle=k;q.fillRect(0,0,w,h);};
 fade(g,false);x.drawImage(c,0,0);fade(x,true);const q=c.getContext('2d');q.save();q.globalCompositeOperation='copy';q.drawImage(b,0,0);q.globalCompositeOperation='lighter';q.drawImage(m,0,0);q.restore();DL470M.counts.soft++;return c;
}
// Standing water mirrors the body about its own feet: same picture, same frame, broken by the wind.
function dl470Mirror(art,src,box,k){const [sx,sy,cw,ch]=src,[X,Y,DW,DH]=box,t=data.settings.motion===false?0:worldTime,n=10;ctx.save();ctx.scale(1,-.62);for(let i=0;i<n;i++){const a=i/n;ctx.globalAlpha=k*(.16+.84*a)*.9;ctx.drawImage(art,sx,sy+ch*a,cw,ch/n,X+Math.sin(t*2.1+i*1.7)*DW*.012*(n-i)/3,Y+DH*a,DW,DH/n+.6);}ctx.restore();DL470M.counts.mirror++;}
// A prop darkens the ground on the side away from the key: one small blurred copy of its own layer.
function dl470PropShadow(real,layer){let c=DL470M.drop;const w=Math.round(layer.width/9),h=Math.round(layer.height/9);if(!c||c.width!==w||c.height!==h){c=DL470M.drop=document.createElement('canvas');c.width=w;c.height=h;}const g=c.getContext('2d');g.globalCompositeOperation='copy';g.drawImage(layer,0,0,w,h);g.globalCompositeOperation='source-in';g.fillStyle='#02060a';g.fillRect(0,0,w,h);
 const climate=dl450Climate(),v=climate.open?Math.sin(climate.moon-(DL450_YAW[currentView()]??0)):.3,q=layer.width/W;real.save();real.setTransform(1,0,0,1,0,0);real.globalCompositeOperation='source-over';real.imageSmoothingQuality='high';for(const [k,a] of[[.45,.30],[1,.20]]){real.globalAlpha=a;real.drawImage(c,-v*20*k*q,15*k*q,layer.width,layer.height);}real.restore();DL470M.counts.soft++;}
// Emissive mask: only what really shines feeds the bloom, so snow and pale walls stay matte.
function dl470Emissive(w,h){
 let c=DL470M.emit;if(!c){c=DL470M.emit=document.createElement('canvas');DL470M.emitG=c.getContext('2d');}if(c.width!==w||c.height!==h){c.width=w;c.height=h;}const g=DL470M.emitG,k=w/W;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,w,h);g.setTransform(k,0,0,k,0,0);g.globalCompositeOperation='lighter';
 for(const [x,y,r,,R,G,B] of DL460.lights){const q=Math.min(70,r*.13),f=g.createRadialGradient(x,y,0,x,y,q),v=a=>`rgba(${[R,G,B].map(n=>Math.round(clamp(n*200,0,255))).join()},${a})`;f.addColorStop(0,v(.9));f.addColorStop(1,v(0));g.fillStyle=f;g.fillRect(x-q,y-q,2*q,2*q);}
 const real=ctx;ctx=g;try{const l=DL470.live;if(l?.art.glow&&currentView()==='front'){g.save();dl408WeaponFrame(l.p);g.globalAlpha=.9;g.drawImage(l.art.glow,-DL470_X,-DL470_Y,DL470_W,DL470_H);g.restore();}if(isDepth())dl470Shots();}finally{ctx=real;}
 DL470M.counts.emit++;return dl460Upload('emit',c);
}
queueMicrotask(()=>{if(window.__DL)window.__DL.materials470={state:()=>({...DL470M.counts}),passes:()=>Object.keys(DL450_FS)};});
