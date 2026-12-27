/* 0.46.0 — Relief lighting and final image. Everything stays a 2D drawing: the shaders rebuild a surface
   from what was just painted, light it, and never read or write the state of the fight. */
const DL460={full:null,layer:null,puffs:[],lights:[],seen:new WeakSet(),atlas:null,atlasFor:null,pines:new Map(),counts:{final:0,relief:0,fire:0,smoke:0,casing:0,shadow:0,pine:0},space:null};
const DL460_LIT=`
uniform sampler3D uNoise;uniform vec3 uKey,uKeyC,uSkyC,uGroundC;uniform vec4 uLp[8];uniform vec3 uLc[8];uniform float uLn,uT;uniform vec2 uRes;out vec4 o;
float lum(vec3 c){return dot(c,vec3(.30,.59,.11));}
// Albedo: the painted light is the broad part of the luminance; dividing it out leaves the material colour.
vec3 albedo(vec3 c,vec3 near,vec3 mean,float k){float e=pow(clamp((lum(mean)+.05)/(lum(near)+.05),.35,2.6),k);c*=clamp(e,.78,1.38);return max(vec3(0.),mix(vec3(lum(c)),c,1.+.22*k));}`;
DL450_FS.relief=`#version 300 es
precision highp float;precision highp sampler3D;uniform sampler2D uLayer;uniform float uMetal,uAng,uDet,uCaus;uniform vec2 uOrg;${DL460_LIT}${DL470_CAUSTIC}
// Height = rounded silhouette (alpha mips) + painted steps (luminance): flat vector parts become machined volumes.
float ht(vec2 u,float s){float a=textureLod(uLayer,u,1.).a*.8+textureLod(uLayer,u,2.6).a*1.5+textureLod(uLayer,u,4.)  .a*2.4;vec4 c=textureLod(uLayer,u,.7);return a*s+lum(c.rgb)*uDet;}
void main(){vec2 u=gl_FragCoord.xy/uRes,e=1.4/uRes;vec4 c=texture(uLayer,u);if(c.a<.01){o=vec4(0.);return;}
 vec4 na=textureLod(uLayer,u,4.5),me=textureLod(uLayer,u,8.);vec3 al=albedo(c.rgb/c.a,na.rgb/max(na.a,.05),me.rgb/max(me.a,.05),.38);float gun=step(.6,uMetal),cloth=gun*smoothstep(.012,.05,al.g-max(al.r,al.b)),mt=uMetal*(1.-cloth*.92);al=mix(al,lum(al)*vec3(1.02,1.,.97),.22*gun*(1.-cloth));vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)*1440./uRes.x;vec2 q=p-uOrg;float ca=cos(uAng),sa=sin(uAng);q=vec2(ca*q.x+sa*q.y,-sa*q.x+ca*q.y);
 vec2 g=vec2(ht(u+vec2(e.x,0.),2.2)-ht(u-vec2(e.x,0.),2.2),ht(u+vec2(0.,e.y),2.2)-ht(u-vec2(0.,e.y),2.2));
 float grain=texture(uNoise,vec3(q*.021,.3)).a-.5,brush=texture(uNoise,vec3(q.x*.012,q.y*.11,.6)).a-.5,blot=texture(uNoise,vec3(q*.0045,.8)).r;
 g+=vec2(grain,brush)*mix(.35,.16,mt);vec3 N=normalize(vec3(-g*1.5,1.));
 float wide=lum(textureLod(uLayer,u,3.5).rgb)/max(textureLod(uLayer,u,3.5).a,.05),l=lum(al);
 float cav=clamp(1.+(l-wide)*.9,.62,1.12),edge=smoothstep(.10,.42,length(g))*step(.0,g.y*uKey.y+g.x*uKey.x-0.02);
 vec3 base=mix(al,al*vec3(.93,.99,1.03)*(.62+.72*blot),.75);base=mix(base,base*.55+vec3(.10,.075,.05)*blot,smoothstep(.62,.86,blot)*.5);
 float rough=mix(.72,.34,mt)+grain*.25;float pw=2./(rough*rough*rough+.02);
 vec3 V=vec3(0.,0.,1.),H=normalize(uKey+V);float nl=max(dot(N,uKey),0.);
 vec3 F0=mix(vec3(.04),base*1.5+.12,mt),Fr=F0+(1.-F0)*pow(1.-clamp(N.z,0.,1.),4.)*(1.-rough*.75);
 vec3 R=reflect(-V,N);vec3 env=mix(uGroundC,uSkyC,smoothstep(-.35,.55,R.y))+uKeyC*.35*pow(max(dot(R,uKey),0.),6.);
 vec3 lit=base*(1.-.48*mt)*(mix(uGroundC,uSkyC,N.y*.5+.5)*1.15+.34+.24*gun+uKeyC*nl*1.15);
 lit+=env*(F0*.55+Fr*.60);lit+=uKeyC*F0*pow(max(dot(N,H),0.),pw)*(pw*.05+.6)*nl;
 lit+=base*(.6+mt)*edge*.55*(.4+blot);
 for(int i=0;i<8;i++){if(float(i)>=uLn)break;vec3 d=vec3(uLp[i].x-p.x,p.y-uLp[i].y,uLp[i].w);float r=length(d),w=max(1.-r/uLp[i].z,0.);w*=w;vec3 D=d/r;float n=max(dot(N,D),0.);lit+=uLc[i]*w*.55*(base*n*1.8+F0*pow(max(dot(N,normalize(D+V)),0.),pw)*1.6);}
 if(uCaus>0.)lit+=base*vec3(.75,1.25,1.15)*caustic(p*.011,uT*.8)*uCaus;
 lit*=cav;o=vec4(clamp(mix(al,lit,.9),0.,1.)*c.a,c.a);}`;
// Halos and moon shafts are smooth: a small pass gathers them once, the full-size pass reads them back in one fetch.
DL450_FS.glow=`#version 300 es
precision highp float;uniform sampler2D uLight;uniform vec2 uRes;uniform vec3 uRay;out vec4 o;
vec3 cone(vec2 u,float l){vec2 e=exp2(l)/vec2(textureSize(uLight,0));return .25*(textureLod(uLight,u+e*vec2(.75,.25),l).rgb+textureLod(uLight,u+e*vec2(-.25,.75),l).rgb+textureLod(uLight,u+e*vec2(-.75,-.25),l).rgb+textureLod(uLight,u+e*vec2(.25,-.75),l).rgb);}
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=cone(u,1.)*.14+cone(u,2.)*.18+cone(u,3.)*.5+cone(u,4.)*.75+cone(u,5.)*.9+cone(u,6.)*.8;float a=0.;
 if(uRay.z>0.){vec2 s=u,st=(uRay.xy-u)/20.;float d=1.;for(int i=0;i<20;i++){s+=st;a+=dot(textureLod(uLight,s,1.5).rgb,vec3(.33))*d;d*=.93;}a/=20.;}o=vec4(c*.5,a);}`;
DL450_FS.final=`#version 300 es
precision highp float;precision highp sampler3D;uniform sampler2D uScene,uGlow2;uniform vec3 uRay,uLow,uHigh;uniform float uExpo,uGain,uDark,uWetS,uRelief,uGrain,uLens;${DL460_LIT}
// Narkowicz fit of the ACES curve, with a small lift so the night keeps its contacts.
vec3 aces(vec3 x){x=pow(max(x,0.),vec3(2.2))*.74+.0075;return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
float L(vec2 u,float l){return lum(textureLod(uScene,u,l).rgb);}
void main(){vec2 u=gl_FragCoord.xy/uRes,px=1./uRes;vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)*1440./uRes.x;
 vec2 c0=u-.5;float r2=dot(c0,c0);vec3 a=texture(uScene,u).rgb;
 if(uLens>0.){vec2 k=c0*r2*.0045*uLens;a.r=texture(uScene,u+k).r;a.b=texture(uScene,u-k).b;}
 vec2 g=vec2(0.);float w=1.;for(float l=0.;l<3.;l++){vec2 e=px*exp2(l);g+=w*vec2(L(u+vec2(e.x,0.),l)-L(u-vec2(e.x,0.),l),L(u+vec2(0.,e.y),l)-L(u-vec2(0.,e.y),l));w*=.8;}
 g=g/(1.+length(g)*2.2);vec3 N=normalize(vec3(-g*2.6*uRelief,1.));float l0=L(u,0.),near=L(u,2.5),wide=L(u,5.);
 vec3 col=a*(1.+.85*(dot(N,uKey)-uKey.z));col*=clamp(1.+(l0-near)*.3,.88,1.10)*clamp(1.+(near-wide)*.35,.84,1.10);
 vec3 sum=vec3(0.),sp=vec3(0.);for(int i=0;i<8;i++){if(float(i)>=uLn)break;vec3 d=vec3(uLp[i].x-p.x,(p.y-uLp[i].y)*1.35,uLp[i].w);float r=length(d),q=max(1.-r/uLp[i].z,0.);q=q*q/(1.+r*r/(uLp[i].z*uLp[i].z*.10));vec3 D=d/r;sum+=uLc[i]*q*(.25+.75*max(dot(N,D),0.));sp+=uLc[i]*q*pow(max(dot(N,normalize(D+vec3(0.,0.,1.))),0.),26.);}
 sum=sum/(1.+sum*.35);col+=(a+.03)*sum*1.9+sp*(.05+.35*uWetS)*smoothstep(.02,.35,l0);
 vec4 gl0=texture(uGlow2,u);vec3 far=gl0.rgb*2.;col+=(far*(a*2.1+.05))*uGain+(a*.35+.65)*vec3(.80,.90,1.)*gl0.a*uRay.z*(1.-uDark*.6);
 // Eye adaptation: the exposure follows the mean of the picture, within a third of a stop.
 col*=mix(1.,clamp(pow(.17/max(L(u*0.+.5,9.),.02),.28),.90,1.16),uExpo);
 // Filmic shoulder, then a split-tone per route. Contrast is lower in the blackout so contacts stay legible.
 float l=lum(col);col=max(vec3(0.),mix(vec3(l),col,1.12));vec3 film=aces(mix(col,vec3(l),smoothstep(.9,2.4,l)*.55));col=mix(film,min(col,vec3(1.)),.45*uDark);
 col*=mix(uLow,uHigh,smoothstep(.04,.62,l));col*=1.-smoothstep(.16,.62,r2)*.38;
 float n=fract(52.98*fract(dot(gl_FragCoord.xy+floor(uT*24.)*vec2(5.6,3.3),vec2(.0671,.00584))))-.5;col+=n*uGrain*(1.-.6*l);
 o=vec4(clamp(col,0.,1.),1.);}`;

const DL460_GRADE={land:[[.92,1,1.07],[1.05,1.01,.95]],north:[[.90,.99,1.12],[1.02,1.02,1]],metro:[[.93,1.01,1.02],[1.08,1.01,.91]],air:[[.90,.97,1.12],[1.05,1,.96]],highway:[[.95,1,1.02],[1.08,1.01,.92]],water:[[.88,1.01,1.09],[1.02,1.02,.99]],tower:[[.92,1,1.06],[1.04,1.02,.96]],dark:[[.92,1.02,1],[1.04,1.03,.94]]};
// Screen position of anything that emits light, gathered from what is visible now.
function dl460Point(x,y,r,h,c,k=1){if(DL460.lights.length<8&&k>.01)DL460.lights.push([mirrorDrawing||currentView()==='left'&&!isDepth()?W-x:x,y,r,h,...c.map(v=>v*k)]);}
function dl460Place(x,y,ground){return isDepth()?worldScreen(x,y,ground??null):{x,y,scale:1};}
function dl460Muzzle(){
 if(currentView()==='rear')return dl410RearMuzzle();
 if(isDepth()){const p=window.DL35Weapon?.state?.lastPose;return p&&p.id===run.activeId?{x:p.muzzleX,y:p.muzzleY}:null;}
 const m=dl408SideMuzzle();return{x:m.worldX,y:m.worldY};}
function dl460Gather(){
 const L=DL460.lights;L.length=0;if(!run)return L;const k=.4+.6*dl442FlashOpacity();
 if(flash>0&&phase==='combat'){const m=dl460Muzzle();if(m)dl460Point(m.x,m.y,isDepth()&&currentView()!=='rear'?760:430,90,[1.5,1.02,.52],k*clamp(flash/.05,.35,1));}
 for(const p of DL460.puffs){if(p.kind!=='fire'||DL460.wave!==wave)continue;const q=dl460Place(p.x,p.y,p.ground),age=p.age/p.life;dl460Point(q.x,q.y-30*q.scale,p.size*5.5*q.scale+120,80,[1.7,.92,.40],(1-age)*(1-age)*k);}
 const flick=data.settings.motion===false?1:.86+.14*Math.sin(worldTime*23)*Math.sin(worldTime*13.7);
 for(const f of fires.slice(0,3)){const q=dl460Place(f.x,f.y,f.ground??inferFeet(f.x,f.y));dl460Point(q.x,q.y-24*q.scale,420*q.scale+60,60,[1.05,.52,.17],flick*Math.min(1,f.life));}
 for(const z of enemies)if(z.burn>0&&!z.dead&&targetVisible(z)){const q=isDepth()?projectedEnemy(z):{x:z.x,feet:z.feet,scale:1};dl460Point(q.x,q.feet-45*q.scale,230*q.scale+40,50,[.85,.40,.13],flick);}
 return L;
}
function dl460Lit(climate){
 const L=DL460.lights,pos=new Float32Array(32),col=new Float32Array(24);L.forEach((l,i)=>{pos.set(l.slice(0,4),i*4);col.set(l.slice(4,7),i*3);});
 const yaw=DL450_YAW[currentView()]??0,m=climate.moon,X=Math.sin(m),Z=Math.cos(m),vx=Math.cos(yaw)*X-Math.sin(yaw)*Z,vz=Math.sin(yaw)*X+Math.cos(yaw)*Z;
 const key=climate.open?[vx*.72,.62,.42+.2*Math.max(0,-vz)]:[.32,.80,.5],n=Math.hypot(...key),u=dl450Common(climate),dim=climate.storm?.7:1;
 return {vx,vz,u:{uNoise:u.uNoise,uT:data.settings.motion===false?0:worldTime,uKey:key.map(v=>v/n),uKeyC:climate.open?[.74*dim,.82*dim,.92*dim]:[.86,.80,.66],uSkyC:climate.open?u.uZen.map((v,i)=>v*.5+u.uHor[i]*.7+.10):[.24,.27,.27],uGroundC:climate.open?u.uHor.map(v=>v*.34+.03):[.08,.075,.06],uLp:{v:pos,n:4},uLc:{v:col,n:3},uLn:L.length}};
}
function dl460Upload(slot,source){
 const gl=DL450.gl,w=source.width,h=source.height;let t=DL460[slot];gl.activeTexture(gl.TEXTURE0);
 if(!t||t.gl!==gl||t.w!==w||t.h!==h||!gl.isTexture(t.tex)){if(t&&t.gl===gl)gl.deleteTexture(t.tex);t=DL460[slot]={gl,w,h,tex:gl.createTexture()};gl.bindTexture(gl.TEXTURE_2D,t.tex);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(Math.max(w,h)))+1,gl.RGBA8,w,h);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);}
 gl.bindTexture(gl.TEXTURE_2D,t.tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);return t;
}
// Called by dl450Material with its finished layer; false keeps the 2D finish.
function dl460Relief(layer,{texture='cargo-metal',gun=false}={}){
 return dl450Guard(tier=>{if(!tier.light)return false;const climate=dl450Climate(),t=dl460Upload('layer',layer),pose=gun?window.DL35Weapon?.state?.lastPose:null;dl460Gather();
  dl450Draw('relief',layer.width,layer.height,{...dl460Lit(climate).u,...(gun?{}:{uLn:0}),uLayer:{tex:t.tex},uMetal:/wood/.test(texture)?0:/concrete/.test(texture)?.05:gun?.7:.45,uOrg:pose?[pose.anchorX,pose.anchorY]:[0,0],uAng:pose?.angle||0,uDet:gun?2.2:.9,uCaus:climate.family==='water'||climate.id==='metroFlood'?gun?.10:.38:0});
  DL460.counts.relief++;});
}
// Replaces the additive low-resolution light with one complete image pass at the game resolution.
const dl460LightPrior=dl450Light;
dl450Light=function(){
 return dl450Guard(tier=>{if(!tier.light)return dl460LightPrior();
  const gl=DL450.gl,w=canvas.width,h=canvas.height,lw=tier.light,lh=Math.round(lw*H/W),climate=dl450Climate(),dark=dl401Dark();
  dl460Gather();const lit=dl460Lit(climate),scene=dl460Upload('full',canvas);
  if(!DL450.lightFbo||DL450.lightFbo.w!==lw||DL460.lightGl!==gl){if(DL460.lightGl===gl){dl450Free(DL450.lightFbo);dl450Free(DL460.glow);}DL460.glow=dl450Target(gl,lw,lh);DL450.lightFbo=dl450Target(gl,lw,lh,true);DL460.lightGl=gl;}
  const emit=dl470Emissive(lw,lh);dl450Draw('bright',lw,lh,{uScene:{tex:scene.tex},uEmit:{tex:emit.tex},uEmis:1},DL450.lightFbo.fbo);gl.bindTexture(gl.TEXTURE_2D,DL450.lightFbo.tex);gl.generateMipmap(gl.TEXTURE_2D);
  const sky=DL450.lastSky,ray=climate.open&&sky&&lit.vz>.12&&!climate.storm?[(720+lit.vx/lit.vz*900)/W,1-(sky.horizon-Math.tan(.30)/Math.max(.2,lit.vz)*900)/H,.55]:[0,0,0];ray[1]=Math.min(ray[1],1.05);
  // Without a moon in frame, the strongest lamp casts the shafts.
  const near=DL460.lights[0];if(!ray[2]&&near){ray[0]=near[0]/W;ray[1]=1-near[1]/H;ray[2]=.26*Math.min(1,near[4]);}
  dl450Draw('glow',lw,lh,{uLight:{tex:DL450.lightFbo.tex},uRay:ray},DL460.glow.fbo);
  const [low,high]=DL460_GRADE[climate.family]||DL460_GRADE.land;
  dl450Draw('final',w,h,{...lit.u,uScene:{tex:scene.tex},uGlow2:{tex:DL460.glow.tex},uGain:(dark?.45:1)*(.55+.45*dl442FlashOpacity()),uRay:ray,uLow:low,uHigh:high,uDark:dark?1:0,uExpo:dark?0:1,uWetS:climate.wet||0,uRelief:dark?.35:.6,uGrain:data.settings.motion===false?0:.022,uLens:tier.sky>=1000?1:0});
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='copy';ctx.drawImage(DL450.surface,0,0);ctx.restore();DL450.counts.light++;DL460.counts.final++;
 });
};
// Signs are lettered after the wall is lit, so relief never bends the text.
const dl460PostPrior=drawDistantPost;drawDistantPost=function(){const write=label,signs=[];label=(...a)=>{signs.push(a);};try{return dl450Material(dl460PostPrior,{texture:'damp-concrete',alpha:.5});}finally{label=write;for(const a of signs)write(...a);}};
