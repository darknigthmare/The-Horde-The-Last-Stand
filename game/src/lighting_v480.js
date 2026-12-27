/* 0.48.0 — Shadow map, physical air, instanced particles. Presentation only: positions are read from the fight, never
   written; particles are functions of the scene clock and an instance number, so nothing here keeps a simulation. */
const DL480={air:null,airKey:'',casters:null,mapped:false,map:null,skins:new Map(),bursts:[],vao:null,buf:null,counts:{air:0,map:0,stage:0,casters:0,lamp:0,drawn:0,calls:0,spray:0}};
// Single scattering: Rayleigh, Mie and ozone marched through a spherical shell, stored by azimuth and elevation.
DL450_FS.air=`#version 300 es
precision highp float;out vec4 o;uniform vec2 uRes;uniform float uHaze;
const float R=6360.,T=6420.;const vec3 BR=vec3(.0058,.0135,.0331),BO=vec3(.00065,.00188,.00008);
float hit(vec3 p,vec3 d,float r){float b=dot(p,d);return -b+sqrt(max(b*b-dot(p,p)+r*r,0.));}
vec3 dens(float h){return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.));}
vec3 ext(vec3 od,float m){return exp(-(BR*od.x+m*1.1*od.y+BO*od.z));}
void main(){vec2 u=gl_FragCoord.xy/uRes;float az=u.x*3.14159,el=u.y*u.y*1.5708,m=.004+.020*uHaze;vec3 L=vec3(0.,sin(.30),cos(.30)),d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el)),p=vec3(0.,R+.05,0.);
 float len=hit(p,d,T),mu=dot(d,L),g=.76,pr=.0597*(1.+mu*mu),pm=.1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));vec3 od=vec3(0.),S=vec3(0.);float last=0.;
 for(int i=0;i<24;i++){float k=(float(i)+1.)/24.,t=len*k*k,s=t-last;vec3 q=p+d*(last+s*.5);last=t;vec3 n=dens(length(q)-R);od+=n*s;float l=hit(q,L,T);vec3 lo=vec3(0.);for(int j=0;j<6;j++)lo+=dens(length(q+L*l*(float(j)+.5)/6.)-R)*l/6.;S+=ext(od+lo,m)*(BR*n.x*pr+m*n.y*pm)*s;}
 o=vec4(sqrt(clamp(1.-exp(-S*17.),0.,1.)),1.);}`;
// Shadow map: every body is drawn from the light onto the ground plane. Red/blue keep blocker height, green/alpha coverage.
const DL450_VSS={map:`#version 300 es
layout(location=0)in vec4 aBase;layout(location=1)in vec4 aUV;layout(location=2)in vec4 aH;uniform vec3 uG0,uG1,uG2,uP;uniform vec2 uDim;uniform float uLamp;out vec2 vU;out float vH;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);float H=mix(aH.x,aH.y,c.y);vec2 l=uLamp>.5?uP.xy-aBase.xy:uP.xy;l/=max(length(l),1e-3);vec2 ax=vec2(abs(l.y),-l.x*(l.y<0.?-1.:1.));ax=normalize(ax+vec2(.25,0.));
 vec2 q=aBase.xy+ax*mix(aBase.z,aBase.w,c.x);vec3 g=uLamp>.5?vec3(q*uP.z-uP.xy*H,uP.z-H):vec3(q-uP.xy*H,1.);vec3 s=uG0*g.x+uG1*g.y+uG2*g.z;gl_Position=vec4(s.xy,0.,s.z);vU=mix(aUV.xy,aUV.zw,vec2(c.x,1.-c.y))/uDim;vH=clamp(H/220.,0.,1.);}`,
// One quad, thousands of instances. Modes: 0 rain, 1 snow, 2 splash crowns, 3 emitters (attributes advance once per emitter).
spray:`#version 300 es
precision highp float;layout(location=0)in vec4 aPos;layout(location=1)in vec4 aVel;layout(location=2)in vec4 aCol;layout(location=3)in vec4 aT;uniform float uMode,uT,uPer,uWind,uSide;uniform vec3 uInk;uniform vec2 uRes;out vec2 vQ;out vec4 vC;out float vR;
vec3 h3(float n){return fract(sin(vec3(n,n+17.13,n+71.7))*vec3(43758.55,22578.15,19642.35));}
void main(){float id=float(gl_InstanceID);vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 h=h3(id*1.317+uMode*9.);vec2 a,b;float w,al;vR=0.;vec3 ink=uInk;float glow=1.;
 if(uMode<1.5){float snow=uMode,Z=mix(1.6,20.,h.z*h.z*.55+h.z*.45),v=mix(11.,1.5,snow),top=min(9.,2.6+Z*.36);float n=h.y*top-uT*v*(.85+.3*h.x),cyc=floor(n/top);vec3 k=h3(id*.731+cyc*5.7);float Y=n-cyc*top,X=(k.x-.5)*Z*2.3+uWind*(top-Y)*mix(-.20,-.55,snow)+snow*sin(uT*1.1+h.x*40.)*.22;
  a=vec2(720.+900.*X/Z,270.-900.*(Y-2.6)/Z);float px=900./Z;vec2 vel=vec2(uWind*mix(2.2,.8,snow),v);b=a-vel*px*.034*(1.-snow);w=mix(max(.75,.0042*px),max(1.,.011*px),snow);vR=snow;al=mix(.34,.80,snow)*smoothstep(1.4,2.6,Z)*mix(1.,.45,Z/20.);if(snow>.5)b=a;}
 else if(uMode<2.5){float s=floor(id/6.),q=h3(s*2.17).x,slot=floor(uT*2.2+q),t=fract(uT*2.2+q)*.45;vec3 k=h3(s*3.1+slot*7.3);float y=uSide>.5?mix(462.,738.,k.y):mix(300.,800.,sqrt(k.y)),m=uSide>.5?96.:(y-242.)/250.*96.;vec2 g=vec2(k.x*1440.,y),v=vec2((h.x-.5)*1.7,-(1.1+h.y*1.3));vec2 r=v*t+vec2(0.,4.9*t*t);a=g+r*m;b=a-(v+vec2(0.,9.8*t))*.012*m;w=max(.6,.007*m);al=r.y>0.?0.:.55*(1.-t*1.6);}
 else{float n=mod(id,uPer);h=h3(n*1.913+aPos.w*3.7);float life=aT.y*(.55+.45*h.z),t=aT.x<0.?fract(uT/life+h.x)*life:aT.x;float cy=aT.x<0.?floor(uT/life+h.x):0.;vec3 k=h3(n*.77+cy*3.3+aPos.w);float an=k.x*6.2832,rr=sqrt(k.y);vec2 v=aVel.xy*(.55+.75*k.z)+vec2(cos(an),sin(an)*.8)*rr*aVel.z;
  vec2 r=v*t+vec2(0.,.5*aT.z*t*t);vec2 vn=v+vec2(0.,aT.z*t);a=aPos.xy+(r+vec2((k.y-.5)*aT.w,0.))*aPos.z;b=a-vn*.022*aPos.z;w=max(.5,aVel.w*aPos.z*(.25+k.z*k.z*.8));al=t>life?0.:aCol.a*(1.-t/life)*smoothstep(0.,.05,t+.02);ink=abs(aCol.rgb);glow=aCol.r<0.?0.:1.;
  // One instance in six is a soft puff of the same water, dust or blood.
  if(glow>.5&&mod(n,6.)<.5){vR=1.;w=aVel.w*aPos.z*(5.+22.*t/life);b=a;al*=.16;}}
 // Never thinner than a pixel of the layer: a hair-line is widened and dimmed instead of breaking into dots.
 float mn=.80*1440./uRes.x;if(w<mn){al*=mix(1.,w/mn,.55);w=mn;}vec2 d=a-b;float L=length(d);vec2 t=L>.01?d/L:vec2(0.,1.),nr=vec2(-t.y,t.x);vec2 p=(a+b)*.5+t*c.y*(L*.5+w)+nr*c.x*w;vQ=c;vC=vec4(ink*al,al*glow);gl_Position=vec4(p.x/720.-1.,1.-p.y/405.,0.,al>0.?1.:0.);}`};
DL450_FS.map=`#version 300 es
precision highp float;in vec2 vU;in float vH;uniform sampler2D uSkin;uniform float uLamp;out vec4 o;void main(){if(texture(uSkin,vU).a<.42||vH<=0.)discard;o=uLamp>.5?vec4(0.,0.,vH,1.):vec4(vH,1.,0.,0.);}`;
DL450_FS.spray=`#version 300 es
precision highp float;in vec2 vQ;in vec4 vC;in float vR;out vec4 o;void main(){float r=mix(smoothstep(1.,.25,abs(vQ.x))*smoothstep(1.,.55,abs(vQ.y)),smoothstep(1.,.2,length(vQ)),vR);o=vC*r;}`;
// Ground receiver: blocker search, then a filter as wide as the blocker is high. Aerial perspective shares the pass.
DL450_FS.stage=`#version 300 es
precision highp float;uniform vec2 uRes;uniform sampler2D uMap;uniform float uTop0,uHy,uSide,uKeyK,uAir;uniform vec4 uLamp4;uniform vec3 uHaze;out vec4 o;
float shade(vec2 u,vec2 ch,float s,float j){vec2 px=vec2(1./1440.,1./810.);float lodMax=5.;if(dot(textureLod(uMap,u,lodMax).ga,ch)<.002)return 0.;
 float hs=0.,cs=0.;for(int i=0;i<8;i++){float a=float(i)*2.4+j,r=sqrt((float(i)+.5)/8.)*24.*s;vec4 m=textureLod(uMap,u+vec2(cos(a),sin(a)*.45)*r*px,1.);float c=dot(m.ga,ch);hs+=dot(m.rb,ch);cs+=c;}if(cs<.01)return 0.;
 float H=hs/cs,p=mix(1.,20.*s,H),l=clamp(log2(p*uRes.x/1440.*.45),0.,3.),v=0.;for(int i=0;i<12;i++){float a=float(i)*2.4+j,r=sqrt((float(i)+.5)/12.)*p;v+=dot(textureLod(uMap,u+vec2(cos(a),sin(a)*.5)*r*px,l).ga,ch);}return v/12.*(1.-.40*H);}
void main(){vec2 p=vec2(gl_FragCoord.x/uRes.x*1440.,uTop0+(810.-uTop0)*(1.-gl_FragCoord.y/uRes.y)),u=vec2(p.x/1440.,1.-p.y/810.);float s=uSide>.5?1.:clamp((p.y-242.)/250.,.12,2.4),j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*.8,sh=0.;
 if(p.y>uHy){if(uKeyK>0.)sh=shade(u,vec2(1.,0.),s,j)*uKeyK;if(uLamp4.w>0.){vec2 d=(p-uLamp4.xy)*vec2(1.,2.2);float w=uLamp4.w/(1.+dot(d,d)/(uLamp4.z*uLamp4.z));if(w>.02)sh=1.-(1.-sh)*(1.-shade(u,vec2(0.,1.),s,j)*w);}}
 float z=uSide>.5?mix(2.6,9.,smoothstep(520.,446.,p.y)):2.4/max(s,.12),a=uAir*(1.-exp(-max(z-2.2,0.)*.055));a*=smoothstep(uTop0,uHy,p.y);
 o=vec4(uHaze*a,1.-(1.-sh)*(1.-a));}`;

// The table follows the weather in coarse steps; a quiet sky never recomputes it.
function dl480Air(climate){
 const haze=Math.round(clamp(.25+.35*climate.rain+.45*climate.fog+.25*climate.snow,0,1)*8)/8,gl=DL450.gl;if(DL480.air&&DL480.airGl===gl&&DL480.airKey===haze&&gl.isTexture(DL480.air.tex))return DL480.air;
 if(!DL480.air||DL480.airGl!==gl||!gl.isTexture(DL480.air.tex)){DL480.air=dl450Target(gl,128,64);DL480.airGl=gl;}dl450Draw('air',128,64,{uHaze:haze},DL480.air.fbo);DL480.airKey=haze;DL480.counts.air++;return DL480.air;
}
// Instanced draw through the shared pass: attributes in vec4 groups, advanced every `per` instances.
function dl480Bind(data,groups,per){
 const gl=DL450.gl;if(!DL480.vao||DL480.vaoGl!==gl||!gl.isVertexArray(DL480.vao)){DL480.vao=gl.createVertexArray();DL480.buf=gl.createBuffer();DL480.vaoGl=gl;}
 gl.bindVertexArray(DL480.vao);gl.bindBuffer(gl.ARRAY_BUFFER,DL480.buf);if(data)gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
 for(let i=0;i<4;i++){if(data&&i<groups){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,groups*16,i*16);gl.vertexAttribDivisor(i,per);}else gl.disableVertexAttribArray(i);}
}
function dl480Instanced(name,w,h,uniforms,{fbo=null,n,data=null,groups=0,per=1,max=false}){const gl=DL450.gl;dl480Bind(data,groups,per);try{dl450Draw(name,w,h,uniforms,fbo,{n,max});}finally{gl.bindVertexArray(DL450.vao);}DL480.counts.drawn+=n;DL480.counts.calls++;}

// ---------------------------------------------------------------- shadow map
function dl480Skin(type){
 const gl=DL450.gl,art=dl450Atlas(type,2);if(!art)return null;let e=DL480.skins.get(type);if(e&&e.gl===gl&&e.w===art.width&&e.h===art.height&&gl.isTexture(e.tex))return e;if(e&&e.gl===gl)gl.deleteTexture(e.tex);
 const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 DL480.skins.set(type,{gl,tex,w:art.width,h:art.height});if(DL480.skins.size>40){const [k,old]=DL480.skins.entries().next().value;if(old.gl===gl)gl.deleteTexture(old.tex);DL480.skins.delete(k);}return DL480.skins.get(type);
}
// Called by dl450DrawBody while DL480.casters is open: the exact frame about to be painted, in ground units.
function dl480Cast(type,x,feet,[X,Y,DW,DH],[u0,v0,u1,v1],flip){
 const depth=isDepth(),s=depth?(feet-242)/250:1;if(s<.16)return;const m=mirrorDrawing,px=m?W-x:x,base=depth?[(px-720)/s,900/s]:[px,(642-feet)*2.5];let a=X/s,b=(X+DW)/s;if(flip!==m){[a,b]=[-a,-b];}
 (DL480.casters.get(type)||DL480.casters.set(type,[]).get(type)).push(...base,a,b,u0,v0,u1,v1,Math.max(0,-(Y+DH)/s),-Y/s,0,0);
}
// The strongest nearby flame or shot also throws shadows: [x,z,height] on the ground plane, then its screen footprint.
function dl480Lamp(){
 const depth=isDepth(),view=currentView(),m=mirrorDrawing,sx=x=>m?W-x:x,at=(x,y,h)=>{const s=depth?Math.max(.2,(y-242)/250):1;return depth?[(x-720)/s,900/s,h]:[sx(x),(642-y)*2.5,h];};
 if(flash>0&&phase==='combat'){const q=dl460Muzzle();if(q){const k=.8*dl442FlashOpacity()*clamp(flash/.05,.4,1);if(view==='front')return {p:[(q.x-720)/2.2,330,235],s:[q.x,810,900,k]};if(view==='rear'){const g=depthGround(1130,557);return {p:at(g.x,g.y,135),s:[g.x,g.y,420,k]};}return {p:at(q.x,557,Math.max(95,557-q.y)),s:[sx(q.x),557,560,k]};}}
 const f=fires[0];if(f){const q=dl460Place(f.x,f.y,f.ground??inferFeet(f.x,f.y)),k=data.settings.motion===false?1:.88+.12*Math.sin(worldTime*19)*Math.sin(worldTime*11.3);return {p:at(q.x,q.y,125),s:[sx(q.x),q.y,430*q.scale+60,.68*k*Math.min(1,f.life)]};}
 return null;
}
// Runs once per frame between the ground and the bodies.
function dl480Stage(){
 DL480.mapped=false;if(!run||!['combat','paused'].includes(phase))return;
 dl450Guard(tier=>{if(!tier.light)return false;const climate=dl450Climate(),f=climate.family;if(f==='water')return false;const depth=isDepth(),gl=DL450.gl;
  DL480.casters=new Map();try{for(const z of enemies)if(!z.dead&&targetVisible(z)){const p=dl450Seen(z);if(p)dl450DrawBody(z,p,depth);}}finally{var set=DL480.casters;DL480.casters=null;}
  const mw=tier.light*2+(tier.light>400?64:0),mh=Math.round(mw*H/W);if(!DL480.map||DL480.map.gl!==gl||DL480.map.w!==mw||!gl.isTexture(DL480.map.tex)){if(DL480.map?.gl===gl)dl450Free(DL480.map);DL480.map={...dl450Target(gl,mw,mh,true),gl};}
  const G=depth?[[1.25,0,0],[0,1-242/405,1],[0,-900*250/405,0]]:[[1/720,0,0],[0,1/1012.5,0],[-1,1-642/405,1]],lit=dl460Lit(climate),q=Math.hypot(lit.vx,lit.vz)||1,key=climate.open?[lit.vx/q*1.15,lit.vz/q*1.15,1]:[.42,.34,1],lamp=dl480Lamp();
  gl.bindFramebuffer(gl.FRAMEBUFFER,DL480.map.fbo);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);let n=0;
  for(const [type,list] of set){const skin=dl480Skin(type);if(!skin)continue;const data=new Float32Array(list),k=list.length/12;n+=k;for(const [P,l] of lamp?[[key,0],[lamp.p,1]]:[[key,0]])dl480Instanced('map',mw,mh,{uG0:G[0],uG1:G[1],uG2:G[2],uP:P,uLamp:l,uDim:[skin.w*4,skin.h*4],uSkin:{tex:skin.tex}},{fbo:DL480.map.fbo,n:k,data,groups:3,max:true});}
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,DL480.map.tex);gl.generateMipmap(gl.TEXTURE_2D);if(n){DL480.counts.map++;DL480.counts.casters+=n;DL460.counts.shadow+=n;DL470M.counts.soft+=n;if(lamp)DL480.counts.lamp++;}
  const air=climate.open&&f!=='air'?.55+.35*climate.fog+.25*climate.rain:0;if(!n&&!air){DL480.mapped=true;return;}
  const hy=depth?250:447,top=air?hy-70:hy,w=tier.sea,h=Math.round(w*(H-top)/W),u=dl450Common(climate);
  dl450Draw('stage',w,h,{uMap:{tex:DL480.map.tex},uTop0:top,uHy:hy,uSide:depth?0:1,uKeyK:climate.open?(climate.storm||climate.rain?.56:.78):.6,uLamp4:lamp?lamp.s:[0,0,1,0],uAir:air,uHaze:u.uHor.map((v,i)=>v*.78+u.uZen[i]*.35+.02+u.uFlash*.12)});
  dl450Blit(DL450.surface,0,top,W,H-top);DL480.counts.stage++;DL480.mapped=true;
 });
}

// ---------------------------------------------------------------- instanced particles
// Drawn into the weather layer that is already open, over the fog.
function dl480Precip(climate,tier,w,h){
 const t=data.settings.motion===false?worldTime*.35:worldTime,rich=tier.light>400?1.8:1,ink=dl450Common(climate).uHor.map((v,i)=>v*.45+[.52,.60,.66][i]+dl450Lightning(climate)*.4),base={uT:t%600,uWind:climate.wind,uSide:isDepth()?0:1,uPer:1,uInk:ink};
 if(climate.rain>0){dl480Instanced('spray',w,h,{...base,uMode:0},{n:Math.round(1100*rich*climate.rain)});if(climate.open&&!['air','water'].includes(climate.family)&&data.settings.motion!==false)dl480Instanced('spray',w,h,{...base,uMode:2},{n:Math.round(130*rich*climate.rain)*6});}
 if(climate.snow>0)dl480Instanced('spray',w,h,{...base,uMode:1},{n:Math.round(1500*rich*climate.snow)});
}
// Watches the particles the fight already creates; one in three hits is enough to read as a spray.
function dl480Burst(p){
 const blood=p.type==='hit',boom=p.type==='ring'&&p.color==='#e8c794';if(!blood&&!boom&&p.type!=='spark')return;if(!boom&&(DL480.tick=(DL480.tick||0)+1)%3)return;
 if(DL480.bursts.length>=24)DL480.bursts.shift();DL480.bursts.push({kind:boom?'boom':blood?'blood':'chip',x:p.x,y:p.y,ground:p.ground,at:worldTime,color:/^#[0-9a-f]{6}$/i.test(p.color)?dl450Rgb(p.color):[.4,.3,.25],seed:dl460Rnd(0,90)});
}
// Emitter = [x,y,px per metre,seed | vx,vy,spread,size | r,g,b,a (red<0: additive) | age(<0: endless),life,gravity,width], in metres.
function dl480Emitters(climate){
 const E=[],on=data.settings.motion!==false,depth=isDepth(),fam=climate.family,view=currentView(),sea=fam==='water',wade=sea||climate.id==='metroFlood',water=[.74,.84,.86],add=(x,y,m,seed,...r)=>{if(E.length<16*40)E.push(mirrorDrawing?W-x:x,y,m,seed,mirrorDrawing?-r[0]:r[0],...r.slice(1));};
 DL480.bursts=DL480.bursts.filter(b=>worldTime>=b.at&&worldTime-b.at<1.3);
 for(const b of DL480.bursts){const q=dl460Place(b.x,b.y,b.ground),m=96*q.scale,a=worldTime-b.at;
  if(b.kind==='blood')add(q.x,q.y,m,b.seed,depth?0:-1.6,-1.1,1.9,.020,...b.color.map(v=>v*.9),.95,a,.55,9.8,.1);
  else if(b.kind==='chip')add(q.x,q.y,m,b.seed,0,-1.5,1.6,.016,.62,.58,.50,.75,a,.45,9.8,.05);
  else{if(sea)add(q.x,q.y,m,b.seed,0,-7,2.6,.042,...water,.9,a,1.25,9.8,.7);else add(q.x,q.y,m,b.seed,0,-4.2,3.8,.036,.13,.11,.09,1,a,1.1,9.8,.6);add(q.x,q.y-20*q.scale,m,b.seed+7,0,-2.8,4.6,.020,-1,.62,.22,1.1*dl442FlashOpacity(),a,1,5,.4);}}
 if(on){
  const step=wade?[...water,.62]:climate.family==='north'?[.86,.91,.95,.5]:climate.wet>.3?[.66,.74,.78,.42]:null;
  for(const z of enemies)if(!z.dead&&targetVisible(z)&&!z.type.startsWith('air')&&(step||z.burn>0)&&!(dl401Dark()&&!darkEnemyLit(z))){const p=isDepth()?projectedEnemy(z):{x:z.x,feet:z.feet,scale:1,size:z.size};if(p.feet<255||p.feet>830)continue;const m=96*p.scale;if(step)add(p.x,p.feet-(sea?16*p.size:0),m,z.id%89,depth?0:.35,wade?-1.7:-.9,wade?.9:.6,wade?.020:.015,...step,-1,wade?.5:.32,9.8,wade?.5:.35);if(z.burn>0)add(p.x,p.feet-50*p.size,m,z.id%89+3,.1,-1.2,.45,.014,-1,.55,.18,1,-1,.9,-.8,.3);}
  for(const f of fires.slice(0,4)){const q=dl460Place(f.x,f.y,f.ground??inferFeet(f.x,f.y));add(q.x,q.y-20*q.scale,96*q.scale,f.x%50,.15,-1.6,.55,.015,-1,.58,.2,1*Math.min(1,f.life),-1,1.3,-.7,1.2);}
  const rough=1+climate.storm*.7;
  if(sea&&view!=='rear'){if(depth)for(const [x,v] of[[250,-1.2],[520,-.3],[930,.3],[1215,1.2]])add(x,602,150,x%31,v,-2.1*rough,1.1,.016,...water,.6,-1,.85,9.8,1.1);else for(const [x,v,k] of[[1046,-2.1,1],[1120,-1.1,.6],[1290,-.7,.4]])add(x,752,110,x%37,v,-2.6*rough*k,1.1,.024,...water,.85,-1,.7,9.8,.7);}
  if(fam==='highway'&&!depth)for(const x of[1098,1388])add(x,734,105,x%41,-3.2,-.9,.7,climate.wet>.3?.018:.015,...(climate.wet>.3?[...water,.6]:[.46,.41,.34,.42]),-1,.55,climate.wet>.3?9.8:2.5,.25);
 }
 return E;
}
function dl480Spray(){
 dl450Guard(tier=>{if(!tier.light)return false;const climate=dl450Climate(),E=dl480Emitters(climate);if(!E.length)return;const per=tier.light>400?66:40,w=tier.front,h=Math.round(w*H/W),n=E.length/16;
  dl450Layer('spray',w,h,60,currentView(),()=>{const s=DL450.surface;if(s.width!==w||s.height!==h){s.width=w;s.height=h;}const gl=DL450.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);dl480Instanced('spray',w,h,{uMode:3,uT:worldTime%600,uPer:per,uWind:0,uSide:0,uInk:[1,1,1]},{n:n*per,data:new Float32Array(E),groups:4,per});DL480.counts.spray+=n;});
  dl450Blit(DL450.layers.spray.c,0,0,W,H);
 });
}
queueMicrotask(()=>{if(window.__DL)window.__DL.lighting480={state:()=>({...DL480.counts,mapped:DL480.mapped,bursts:DL480.bursts.length,error:DL450.ready?DL450.gl.getError():0}),burst:(type,x,y,ground)=>dl480Burst({type,x,y,ground,color:type==='ring'?'#e8c794':'#8a2b22'}),
 read:which=>{const gl=DL450.gl,t=which==='air'?DL480.air:DL480.map;if(!t)return null;const d=new Uint8Array(t.w*t.h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo);gl.readPixels(0,0,t.w,t.h,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {w:t.w,h:t.h,d:Array.from(d)};}};});
