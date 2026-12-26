/* 0.45.0 — One weather field drives sky, volumetric clouds, water, wet ground, fog, rain,
   snow, lightning and screen-space indirect light. Presentation only: nothing here reads
   or writes combat state, and every pass falls back to the previous Canvas drawing. */
const DL450={version:'0.45.0',gl:null,surface:null,ready:false,failed:false,software:false,programs:{},layers:{},noise:null,skyTex:null,skyFbo:null,lightTex:null,lightFbo:null,counts:{sky:0,sea:0,wet:0,front:0,light:0},drawn:{},lastSky:null,force:null};
const DL450_TIERS={
 low:{sky:420,steps:20,shadow:2,skyHz:1,sea:480,seaHz:6,front:240,frontHz:4,light:0,noise:32},
 medium:{sky:720,steps:26,shadow:3,skyHz:6,sea:960,seaHz:30,front:640,frontHz:60,light:320,noise:48},
 high:{sky:1080,steps:40,shadow:4,skyHz:12,sea:1440,seaHz:60,front:960,frontHz:60,light:480,noise:64}
};
function dl450Tier(){
 if(DL450.failed)return 'off';
 if(DL450.force)return DL450.force;
 const s=data.settings.atmosphere||'auto';if(s!=='auto')return s;
 const mode=data.settings.performanceMode||'auto';
 if(mode==='ultra')return 'off';if(mode==='performance'||DL450.software)return 'low';if(mode==='balanced')return 'medium';
 return v20Perf.quality==='low'?'low':v20Perf.quality==='medium'?'medium':'high';
}

// ---------------------------------------------------------------- weather field
const DL450_YAW={right:0,front:Math.PI/2,left:Math.PI,rear:-Math.PI/2};
function dl450Rgb(hex){const n=parseInt(String(hex).slice(1,7),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];}
function dl450Hash(id){let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return (h>>>0)/4294967296;}
function dl450Clock(){return data.settings.motion===false?0:worldTime;}
function dl450Climate(){
 const site=siteFor(),id=site.id,c=conditionFor(),family=v32Family()||(id.startsWith('metro')?'metro':id.startsWith('north')?'north':'land');
 const open=!['tower','dark'].includes(family)&&id!=='tunnel'&&(family!=='metro'||id==='metroViaduct');
 const storm=['airStorm','waterOpen'].includes(id)||c===CONDITIONS.frenzy&&family!=='north',rainy=c===CONDITIONS.rain,foggy=c===CONDITIONS.fog||id==='harbor';
 // Slow squalls and gusts: visible weather breathes, but the authored condition never changes.
 const t=dl450Clock(),squall=.82+.18*Math.sin(t*.13+dl450Hash(id)*6),gust=.5+.32*Math.sin(t*.37)+.18*Math.sin(t*1.13+1.7);
 const snow=family==='north'?(rainy?1:foggy?.45:.28)*squall:0;
 const rain=rainy&&family!=='north'?squall*(id==='towerCrown'?.45:1):id==='airStorm'?.85*squall:id==='depot'&&open?.4*squall:0;
 const cover=storm?.86:rainy?.78:foggy?.66:family==='north'?.6:c===CONDITIONS.blackout?.42:.5;
 return {id,family,open,storm:storm?1:0,rain:open||id==='towerCrown'?rain:0,snow:open?snow:0,fog:foggy&&family!=='dark'?1:open&&(rainy||storm)?.26:0,cover,gust,wind:.35+.65*gust,
  moon:[.35,1.32,.62][Math.floor(dl450Hash(id)*3)],wet:open?(rainy?1:id==='depot'?.6:foggy?.35:0)*(family==='north'?.45:1):id==='metroFlood'?1:0,sky:site.sky||['#152630','#526355']};
}
// Deterministic bursts: the same instant always gives the same flash, in every view.
function dl450Lightning(climate=dl450Climate(),time=worldTime){
 if(!climate.storm||!climate.open)return 0;const t=time/7.3,k=Math.floor(t),f=(t-k)*7.3-dl450Hash('l'+k)*4.5;
 if(dl450Hash('s'+k)<.35||f<0||f>.55)return 0;
 if(data.settings.reducedFlashes)return .22*Math.sin(Math.PI*f/.55);
 return Math.exp(-f*9)+(f>.16?.6*Math.exp(-(f-.16)*11):0);
}

// ---------------------------------------------------------------- GPU programs
const DL450_VS=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;
const DL450_HEAD=`#version 300 es
precision highp float;precision highp sampler3D;
out vec4 o;uniform vec2 uRes;uniform float uT,uH,uYaw,uCover,uStorm,uFlash,uSkyH,uTop0;uniform vec3 uZen,uHor,uGlow,uMoon,uGround;uniform sampler3D uNoise;
const float F=900.;
vec3 yaw(vec3 d,float a){float c=cos(a),s=sin(a);return vec3(c*d.x+s*d.z,d.y,-s*d.x+c*d.z);}
vec3 air(vec3 d){float u=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-u*4.2));
 float g=pow(max(dot(normalize(d.xz+1e-4),-normalize(uMoon.xz)),0.),3.);c+=uGlow*g*exp(-u*7.);
 float m=max(dot(d,uMoon),0.);c+=vec3(.17,.21,.25)*(pow(m,30.)*.34+pow(m,260.)*.5)*(1.-uStorm*.6);return c;}
`;
// Shared by the sea, flooded floors and hulls: folded refraction lines crossing on a shallow bed.
const DL470_CAUSTIC=`
float caustic(vec2 p,float t){vec2 q=mod(p*2.1,6.2832)-250.,i=q;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=q+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(q.x/(sin(i.x+k)/.005),q.y/(cos(i.y+k)/.005)));}c=1.17-pow(c/4.,1.4);return clamp(pow(abs(c),8.),0.,1.);}`;
const DL450_FS={
noise:`#version 300 es
precision highp float;out vec4 o;uniform float uZ,uN;
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float gn(vec3 p,float f){p*=f;vec3 i=floor(p),w=fract(p);w=w*w*(3.-2.*w);float r=0.;for(int k=0;k<8;k++){vec3 c=vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 m=mix(1.-w,w,c);r+=h3(mod(i+c,f)+f*7.).x*m.x*m.y*m.z;}return r;}
float wo(vec3 p,float f){p*=f;vec3 i=floor(p),w=fract(p);float d=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=vec3(x,y,z);vec3 q=c+h3(mod(i+c,f)+f*3.)-w;d=min(d,dot(q,q));}return 1.-sqrt(d);}
void main(){vec3 p=vec3(gl_FragCoord.xy/uN,uZ);float per=gn(p,4.)*.5+gn(p,8.)*.3+gn(p,16.)*.2,w=wo(p,4.)*.6+wo(p,8.)*.4;
 o=vec4(clamp(per*.55+w*.55-.05,0.,1.),wo(p,8.)*.55+wo(p,16.)*.45,gn(p,2.)*.6+gn(p,4.)*.4,gn(p,16.));}`,
sky:DL450_HEAD+`uniform float uCam,uBot,uTop,uSteps,uShadow,uStars;uniform vec3 uWind;
float den(vec3 p,bool fine){float h=clamp((p.y-uBot)/(uTop-uBot),0.,1.);vec3 q=p*.17+uWind;float low=texture(uNoise,q*.23).b;
 float c=clamp(uCover+(low-.5)*.75,0.,1.);float b=texture(uNoise,q).r;float shape=smoothstep(0.,.16,h)*smoothstep(1.,.45+.4*uStorm,h);
 float d=smoothstep(1.-c,1.-c+.34,b*shape+.12*shape*uStorm);if(fine&&d>0.)d=clamp(d-(1.-texture(uNoise,q*4.3+uWind*.6).g)*.38*(1.-d*.6),0.,1.);return d;}
void main(){vec2 px=vec2(gl_FragCoord.x/uRes.x*1440.,uSkyH*(1.-gl_FragCoord.y/uRes.y));vec3 d=yaw(normalize(vec3(px.x-720.,uH-px.y,F)),uYaw);
 vec3 col=air(d);if(d.y<0.)col=mix(uHor,uGround,1.-exp(d.y*7.));
 // Stars and a cratered moon only exist where the volume lets them through.
 if(uStars>0.&&d.y>0.){vec3 g=floor(d*210.);float r=fract(sin(dot(g,vec3(12.99,78.23,37.72)))*43758.5);vec3 f=fract(d*210.)-.5;col+=step(.9965,r)*smoothstep(.34,.0,length(f))*uStars*vec3(.62,.70,.78)*(.6+.4*sin(uT*2.+r*900.));}
 float md=acos(clamp(dot(d,uMoon),-1.,1.));if(md<.034){vec3 n=(d-uMoon)*31.;float cr=texture(uNoise,n*.32+.3).g;col=mix(col,vec3(.80,.79,.72)*(.52+.46*cr),smoothstep(.034,.0305,md)*(1.-uStorm*.8));}
 // Thin high cirrus.
 if(d.y>.02){vec2 q=d.xz/(d.y+.12)*.10+uWind.xz*.35;float ci=smoothstep(.52,.86,texture(uNoise,vec3(q.x,.31,q.y*2.2)).r*.7+texture(uNoise,vec3(q*2.7,.7)).b*.45);col=mix(col,uHor*.8+vec3(.12,.14,.16),ci*.34*smoothstep(.02,.2,d.y));}
 float a=(uBot-uCam)/d.y,b=(uTop-uCam)/d.y,t0=max(min(a,b),0.),t1=max(a,b);
 if(uCam>uBot&&uCam<uTop){t0=0.;}
 if(t1>0.&&t0<46.){t1=min(t1,t0+11.);float n=uSteps,st=(t1-t0)/n;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));j=mix(.5,j,smoothstep(18.,30.,n)*.6+.4);float T=1.;vec3 L=vec3(0.);float dist=0.;
  float mu=dot(d,uMoon),ph=mix(.55,pow(max(mu,0.),8.)*2.2+.55,.6);
  for(float i=0.;i<n;i++){float t=t0+(i+j)*st;vec3 p=vec3(0.,uCam,0.)+d*t;float k=den(p,true);if(k<.01)continue;
   float s=0.;for(float q=1.;q<=uShadow;q++)s+=den(p+uMoon*q*.22,false);
   float lt=exp(-s*1.55)+.12*exp(-s*.35),hh=clamp((p.y-uBot)/(uTop-uBot),0.,1.);
   vec3 amb=mix(uHor*.42+uGlow*.38,uZen*.95+vec3(.05,.065,.08),hh);
   vec3 li=vec3(.74,.80,.86)*lt*ph*(1.-uStorm*.35)+amb*(.62+.55*lt);
   float fx=length(p.xz-vec2(6.,7.)*vec2(sin(floor(uT/7.3)*2.4),cos(floor(uT/7.3)*2.4)));li+=vec3(.75,.85,1.15)*uFlash*1.6*exp(-fx*.22);
   float e=exp(-k*st*3.4);vec3 fogged=mix(li,uHor*.92,1.-exp(-t*.055));L+=T*(1.-e)*fogged;dist+=T*(1.-e)*t;T*=e;if(T<.02)break;}
  float far=exp(-t0*.035);col=mix(col,col*T+L,far);}
 col+=vec3(.10,.13,.18)*uFlash*.5;o=vec4(pow(clamp(col,0.,1.),vec3(.96)),1.);}`,
water:DL450_HEAD+DL470_CAUSTIC+`uniform sampler2D uSky;uniform vec4 uLp[8];uniform vec3 uLc[8];uniform float uLn,uShal;uniform float uAmp,uCamH,uFlow,uWake,uRain,uWet,uHasSky,uSide;uniform vec3 uDeep,uLamp;
float wave(vec2 p){float h=0.,a=.5,f=.42;vec2 d=vec2(.8,.6);for(int i=0;i<5;i++){h+=a*(1.-abs(sin(dot(p,d)*f+uT*(1.05+.33*float(i))+texture(uNoise,vec3(p*.021*f,.4)).b*4.)));d=mat2(.36,.93,-.93,.36)*d;f*=1.83;a*=.5;}return h;}
vec2 ring(vec2 p){vec2 i=floor(p),f=fract(p)-.5,r=vec2(0.);float h=fract(sin(dot(i,vec2(41.3,289.1)))*4375.5);float t=fract(uT*1.4+h);float l=length(f-(h-.5)*.4);return normalize(f+1e-3)*sin((l-t*.45)*42.)*smoothstep(.12,0.,abs(l-t*.45))*(1.-t);}
void main(){vec2 px=vec2(gl_FragCoord.x/uRes.x*1440.,uTop0+(810.-uTop0)*(1.-gl_FragCoord.y/uRes.y));vec3 v=normalize(vec3(px.x-720.,min(uH-px.y,-.6),F));float t=uCamH/-v.y;
 vec2 p=v.xz*t;vec2 w=p+(uSide>.5?vec2(uFlow,0.):vec2(0.,uFlow));float fade=exp(-t*.012);vec3 n;float crest=0.;
 if(uWet>0.){vec2 g=(vec2(texture(uNoise,vec3(w*.11,uT*.03)).a,texture(uNoise,vec3(w*.11+.5,uT*.03)).a)-.5)*.10;g+=ring(w*1.1)*uRain*.16*fade;n=normalize(vec3(g.x,1.,g.y));}
 else{float e=.05+t*.012,h=wave(w);vec2 g=vec2(wave(w+vec2(e,0.))-h,wave(w+vec2(0.,e))-h)/e*uAmp*fade;g+=ring(w*.9)*uRain*.10*fade;crest=h;n=normalize(vec3(-g.x,1.,-g.y));}
 vec3 r=reflect(v,n);r.y=abs(r.y)+.012;vec3 rw=yaw(r,uYaw);vec3 sky=air(rw);
 if(uHasSky>.5&&r.z>.05){vec2 s=vec2(720.+r.x/r.z*F,uH-r.y/r.z*F);vec2 u=vec2(s.x/1440.,1.-s.y/uSkyH);vec2 k=smoothstep(vec2(-.12,-.05),vec2(.04,.02),u)*smoothstep(vec2(1.12,1.3),vec2(.96,.98),u);sky=mix(sky,texture(uSky,clamp(u,.004,.996)).rgb,k.x*k.y);}
 float fr=.03+.97*pow(1.-max(dot(n,-v),0.),5.);float gl=pow(max(dot(rw,uMoon),0.),260.)*2.4+pow(max(dot(rw,uMoon),0.),36.)*.16;gl*=1.-uStorm*.7;gl=.42*gl/(gl+.75);
 if(uWet>0.){float m=texture(uNoise,vec3(w*vec2(.05,.035),.2)).r*.65+texture(uNoise,vec3(w*.17,.6)).b*.35;float pud=smoothstep(.60-uWet*.16,.68-uWet*.12,m);float a=(.12*uWet+pud*.72)*clamp(fr*2.2+.22,0.,1.)*(.35+.65*fade);vec3 c=sky*1.12+vec3(.9,.92,.86)*gl+uLamp*pud*.05;
  // Lamps, fires and muzzle flashes stand upside down in the puddles, stretched by the ripples.
  vec3 m2=vec3(0.);for(int i=0;i<8;i++){if(float(i)>=uLn)break;float dx=(px.x-uLp[i].x+n.x*260.)/(uLp[i].z*.09),dy=(px.y-uLp[i].y)/(uLp[i].z*.75);m2+=uLc[i]*exp(-dx*dx)*smoothstep(-.02,.08,dy)*exp(-dy*1.5);}
  c+=m2*(.25+.75*pud);a=clamp(a+dot(m2,vec3(.33))*(.10+.50*pud)*uWet,0.,.92);o=vec4(c*a,a);return;}
 vec3 body=uDeep*(.75+.5*crest)+vec3(.02,.09,.085)*pow(max(crest-.35,0.),1.5)*fade*2.;body+=vec3(.16,.34,.30)*caustic(w*.42+n.xz*1.4,uT*.8)*uShal*exp(-t*.09)*(1.-uStorm*.7);vec3 c=mix(body,sky,clamp(fr*1.12,0.,1.))+vec3(.95,.93,.84)*gl;
 float tex=texture(uNoise,vec3(w*.13,uT*.05)).g*.6+texture(uNoise,vec3(w*.41,uT*.08)).a*.4;float foam=smoothstep(.80-.16*uStorm,.98,crest)*smoothstep(.42,.72,tex)*(.25+.65*uStorm);
 if(uWake>0.){float x=abs(p.x),b=2.1+p.y*.10;float arm=exp(-pow((x-b)/(.55+p.y*.02),2.));float mid=exp(-pow(x/(1.6+p.y*.012),2.))*.55;foam+=uWake*(arm+mid)*smoothstep(.38,.66,tex)*exp(-p.y*.022);}
 c=mix(c,vec3(.70,.78,.77)*(.55+.45*length(uHor)),clamp(foam,0.,.85)*(.35+.65*fade));c+=uFlash*vec3(.10,.13,.18)*fr;
 c=mix(c,uHor*.86,1.-exp(-t*.0065));o=vec4(clamp(c,0.,1.),1.);}`,
front:DL450_HEAD+`uniform float uFog,uRain,uSnow,uWindX,uDepth,uLampOn,uGust,uLn;uniform vec2 uAim,uMoonS;uniform vec4 uLp[8];uniform vec3 uLc[8];
float n3(vec3 p){return texture(uNoise,p).r;}
void main(){vec2 px=vec2(gl_FragCoord.x/uRes.x*1440.,810.*(1.-gl_FragCoord.y/uRes.y));float A=0.;vec3 C=vec3(0.);
 if(uFog>0.){vec2 q=px/1440.;float dr=uT*(.006+.012*uGust);float f=n3(vec3(q.x*1.1-dr,q.y*2.6,uT*.008))*.62+texture(uNoise,vec3(q.x*2.6-dr*1.9,q.y*5.2,.3+uT*.013)).b*.38;
  float base;if(uDepth>.5){float y=px.y;base=smoothstep(150.,262.,y)*mix(.60,0.,smoothstep(250.,660.,y));}
  else{float x=px.x;base=(x<682.?mix(.66,.22,x/682.):mix(.22,0.,clamp((x-682.)/370.,0.,1.)))*smoothstep(250.,430.,px.y)*smoothstep(800.,640.,px.y);}
  float a=clamp(base*uFog*(.42+1.12*smoothstep(.25,.75,f)),0.,.66);if(uLampOn>.5)a*=mix(.06,1.,smoothstep(28.,190.,distance(px,uAim)));
  // Six slices of parallax density: the moon side is brighter, thick banks shade the next slice, lamps light the volume.
  vec3 am=mix(vec3(.60,.69,.70),uHor*1.25,.42)+uFlash*.35,S=vec3(0.);float T=1.;for(int i=0;i<6;i++){float z=float(i)/5.,sc=1.7-.9*z;vec3 s=vec3(q.x*sc-dr*(1.+z*1.4),q.y*sc*2.1+z*.31,z*.37+uT*.01);float d=n3(s),b=n3(s+vec3(uMoonS.x*.05,-.045,.03));float e=1.-exp(-smoothstep(.34,.80,d)*.55);float lt=clamp(.62+(d-b)*2.6,.32,1.45);
   vec3 li=am*lt;for(int j=0;j<8;j++){if(float(j)>=uLn)break;vec2 dl=(px-uLp[j].xy)*vec2(1.,1.25);float r=length(dl)/(uLp[j].z*(1.05-.35*z));li+=uLc[j]*exp(-r*r*3.)*(.18+.62*d);}
   S+=T*e*li;T*=1.-e;}
  S=T<.995?S/(1.-T):am;C=S*a;A=a;}
 if(uRain>0.){for(int i=0;i<4;i++){float k=float(i),s=1.+k*.55;vec2 q=px;q.x+=q.y*(.10+.16*uWindX)*(1.+k*.06);vec2 g=vec2(q.x/(7.+k*5.),(q.y-uT*(1150.+k*330.))/(150.+k*66.));float id=floor(g.x);float h=fract(sin(id*91.7+k*17.)*4758.5);g.y+=h*7.;float row=floor(g.y),r=fract(sin(id*12.9+row*78.2+k)*43758.5);
   vec2 f=fract(g);float on=step(1.-.34*uRain,r);float st=smoothstep(.5,.0,abs(f.x-.5)*(6.-k*.7))*smoothstep(0.,.55,f.y)*smoothstep(1.,.72,f.y)*on;float a=st*(.10+.052*k)*(1.-.35*smoothstep(560.,810.,px.y));vec3 rc=mix(vec3(.64,.74,.80),uHor*1.5,.25)+uFlash;C+=rc*a*(1.-A);A+=a*(1.-A);}
  float veil=n3(vec3(px.x*.0009-uT*.05,px.y*.0004,uT*.02))*.13*uRain;C+=uHor*veil*(1.-A);A+=veil*(1.-A);}
 if(uSnow>0.){for(int i=0;i<5;i++){float k=float(i),sz=26.+k*21.;vec2 q=px;q.x-=uT*(30.+k*26.)*uWindX+sin(uT*.8+k*2.+px.y*.006)*(9.+k*5.);q.y-=uT*(38.+k*27.);vec2 g=q/sz,id=floor(g);vec2 h=fract(sin(vec2(dot(id,vec2(127.1,311.7))+k,dot(id,vec2(269.5,183.3))+k))*43758.5);float on=step(1.-.42*uSnow,fract(h.x*7.3+h.y));float d=length(fract(g)-.2-.6*h)*sz;float R=1.1+k*.75;float a=smoothstep(R,R*.25,d)*on*(.72-.07*k);vec3 sc=vec3(.80,.86,.90)+uFlash*.3;C+=sc*a*(1.-A);A+=a*(1.-A);}}
 C+=vec3(.55,.66,.86)*uFlash*.10;o=vec4(C,A);}`,
bright:`#version 300 es
precision highp float;out vec4 o;uniform vec2 uRes;uniform float uEmis;uniform sampler2D uScene,uEmit;
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(uScene,u).rgb;float l=max(c.r,max(c.g,c.b)),w=smoothstep(.58,.96,l),s=l-min(c.r,min(c.g,c.b));o=vec4(c*c*(w*mix(1.,.52,uEmis)+.7*smoothstep(.28,.6,s)*smoothstep(.42,.75,l))+texture(uEmit,u).rgb*uEmis*.75,l);}`,
light:`#version 300 es
precision highp float;out vec4 o;uniform vec2 uRes;uniform float uGain;uniform sampler2D uScene,uLight;
// Mip cone gather: near emitters give bloom, wider cones give coloured bounce, both weighted by the receiving surface.
vec3 g(vec2 u,float l){vec2 e=exp2(l)/vec2(textureSize(uLight,0));vec3 s=vec3(0.);s+=textureLod(uLight,u+e*vec2(.75,.25),l).rgb;s+=textureLod(uLight,u+e*vec2(-.25,.75),l).rgb;s+=textureLod(uLight,u+e*vec2(-.75,-.25),l).rgb;s+=textureLod(uLight,u+e*vec2(.25,-.75),l).rgb;return s*.25;}
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 a=texture(uScene,u).rgb;vec3 near=g(u,1.)*.30+g(u,2.)*.34,far=g(u,3.)*.5+g(u,4.)*.75+g(u,5.)*.9+g(u,6.)*.8;
 vec3 c=near*.26+far*(a*2.1+.035);o=vec4(clamp(c*uGain,0.,.6),1.);}`
};
function dl450Program(gl,fs){
 const make=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'shader');return s;};
 const p=gl.createProgram();gl.attachShader(p,make(gl.VERTEX_SHADER,DL450_VS));gl.attachShader(p,make(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'link');return {p,u:new Map()};
}
function dl450Target(gl,w,h,mips=false){
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texStorage2D(gl.TEXTURE_2D,mips?Math.floor(Math.log2(Math.max(w,h)))+1:1,gl.RGBA8,w,h);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {tex,fbo,w,h};
}
function dl450Free(target){if(target){DL450.gl.deleteTexture(target.tex);DL450.gl.deleteFramebuffer(target.fbo);}}
// Created on the first outdoor/lit frame, never at page load.
function dl450Init(){
 if(DL450.ready)return true;if(DL450.failed)return false;
 try{
  const c=DL450.surface||document.createElement('canvas');c.width=c.height=16;
  const gl=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl){DL450.failed=true;return false;}
  if(!DL450.surface){c.addEventListener('webglcontextlost',e=>{e.preventDefault();DL450.ready=false;DL450.failed=true;});c.addEventListener('webglcontextrestored',()=>{DL450.failed=false;DL450.layers={};DL450.skyFbo=DL450.lightFbo=null;});}
  DL450.surface=c;DL450.gl=gl;const info=gl.getExtension('WEBGL_debug_renderer_info');
  DL450.software=/swiftshader|llvmpipe|software|basic render/i.test(info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'');
  gl.bindVertexArray(gl.createVertexArray());DL450.programs={};
  const n=DL450_TIERS[dl450Tier()]?.noise||32,tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,tex);gl.texStorage3D(gl.TEXTURE_3D,Math.log2(n)%1?1:Math.log2(n)+1,gl.RGBA8,n,n,n);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const q=dl450Program(gl,DL450_FS.noise),f=gl.createFramebuffer();gl.useProgram(q.p);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,n,n);gl.uniform1f(gl.getUniformLocation(q.p,'uN'),n);
  for(let z=0;z<n;z++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tex,0,z);gl.uniform1f(gl.getUniformLocation(q.p,'uZ'),(z+.5)/n);gl.drawArrays(gl.TRIANGLES,0,3);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.deleteProgram(q.p);DL450.noise=tex;DL450.ready=true;return true;
 }catch(error){DL450.failed=true;DL450.error=String(error?.message||error);console.warn('Atmosphère WebGL indisponible, rendu Canvas conservé.',DL450.error);return false;}
}
function dl450Draw(name,w,h,uniforms,fbo=null){
 const gl=DL450.gl,q=DL450.programs[name]||(DL450.programs[name]=dl450Program(gl,DL450_FS[name]));gl.useProgram(q.p);
 if(!fbo){const c=DL450.surface;if(c.width!==w||c.height!==h){c.width=w;c.height=h;}}
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 let unit=0;for(const [k,v] of Object.entries({uRes:[w,h],...uniforms})){let loc=q.u.get(k);if(loc===undefined){loc=gl.getUniformLocation(q.p,k);q.u.set(k,loc);}if(!loc)continue;
  if(v&&v.tex){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(v.volume?gl.TEXTURE_3D:gl.TEXTURE_2D,v.tex);gl.uniform1i(loc,unit++);}
  else if(typeof v==='number')gl.uniform1f(loc,v);else if(v.n)gl['uniform'+v.n+'fv'](loc,v.v);else gl['uniform'+v.length+'fv'](loc,v);}
 gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE0);
}
// Each pass keeps its last picture, so slow machines refresh weather less often without dropping it.
function dl450Layer(name,w,h,hz,key,paint){
 let e=DL450.layers[name];if(!e){const c=document.createElement('canvas');e=DL450.layers[name]={c,g:c.getContext('2d'),at:-1e9,key:''};}
 const now=performance.now(),still=e.world===worldTime&&!DL450.force;
 if(e.key===key&&e.c.width===w&&(still||now-e.at<1000/hz-3))return e.c;
 if(e.c.width!==w||e.c.height!==h){e.c.width=w;e.c.height=h;}
 paint();e.g.globalCompositeOperation='copy';e.g.drawImage(DL450.surface,0,0);e.at=now;e.key=key;e.world=worldTime;DL450.counts[name]=(DL450.counts[name]||0)+1;return e.c;
}
function dl450Guard(paint){if(dl450Tier()==='off'||!dl450Init()||dl450Tier()==='off')return false;try{return paint(DL450_TIERS[dl450Tier()])!==false;}catch(error){DL450.failed=true;DL450.error=String(error?.message||error);console.warn('Atmosphère désactivée.',DL450.error);return false;}}
function dl450Common(climate){
 const el=.30,m=climate.moon,[zen,hor]=climate.sky.map(dl450Rgb),k=climate.storm?.66:climate.rain?.80:1,grey=(c,a)=>{const l=(c[0]+c[1]+c[2])/3;return c.map(v=>(v*(1-a)+l*a)*k);};
 const warm=dl450Rgb(climate.sky[1]),sat=Math.max(0,warm[0]-warm[2]);
 return {uT:dl450Clock(),uYaw:DL450_YAW[currentView()]??0,uCover:climate.cover,uStorm:climate.storm,uFlash:dl450Lightning(climate),uZen:grey(zen,.1+.35*climate.rain).map(v=>v*.92),uHor:grey(hor,.12+.3*climate.storm+.4*climate.rain).map(v=>v*1.06),uGlow:[.30+sat*.7,.15+sat*.28,.07].map(v=>v*(climate.storm?.25:climate.rain?.45:climate.family==='north'?.35:1)),uMoon:[Math.sin(m)*Math.cos(el),Math.sin(el),Math.cos(m)*Math.cos(el)],uNoise:{tex:DL450.noise,volume:true}};
}
function dl450Blit(c,x,y,w,h){ctx.save();if(mirrorDrawing){ctx.translate(W,0);ctx.scale(-1,1);ctx.drawImage(c,W-x-w,y,w,h);}else ctx.drawImage(c,x,y,w,h);ctx.restore();}

// ---------------------------------------------------------------- passes used by the scene painters
// Returns true when the volumetric sky replaced the old gradient, ellipses and painted strip.
function dl450Sky(horizon,{below=horizon+2,altitude=null}={}){
 DL450.lastSky=null;
 return dl450Guard(tier=>{
  const climate=dl450Climate();if(!climate.open)return false;
  const u=dl450Common(climate),w=tier.sky,h=Math.max(48,Math.round(w*below/W)),t=dl450Clock(),speed=climate.family==='air'?.055:climate.family==='highway'?.010:climate.family==='metro'?.008:.0035;
  if(!DL450.skyFbo||DL450.skyFbo.w!==w||DL450.skyFbo.h!==h){dl450Free(DL450.skyFbo);DL450.skyFbo=dl450Target(DL450.gl,w,h);}
  const sky={horizon,below},hz=climate.family==='air'?Math.min(30,tier.skyHz*4):u.uFlash?Math.max(tier.skyHz,20):tier.skyHz,key=[climate.id,currentView(),horizon,below,u.uFlash>0].join();
  const all={...u,uH:horizon,uSkyH:below,uSteps:tier.steps,uShadow:tier.shadow,uCam:altitude??.02,uBot:altitude?.6:1.15,uTop:altitude?1.85:2.75,uStars:climate.storm||climate.rain?0:.9,uGround:altitude?[.055,.075,.09]:u.uHor,uWind:[t*speed*(climate.storm?1.9:1)+dl450Hash(climate.id)*5,t*.0012,t*speed*.4]};
  const c=dl450Layer('sky',w,h,hz,key,()=>{dl450Draw('sky',w,h,all,DL450.skyFbo.fbo);const gl=DL450.gl;gl.bindFramebuffer(gl.READ_FRAMEBUFFER,DL450.skyFbo.fbo);const s=DL450.surface;if(s.width!==w||s.height!==h){s.width=w;s.height=h;}gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);});
  dl450Blit(c,0,0,W,below);DL450.lastSky=sky;
 });
}
function dl450Surface(name,horizon,top,extra){
 return dl450Guard(tier=>{const climate=dl450Climate(),u=dl450Common(climate),w=tier.sea,h=Math.max(32,Math.round(w*(H-top)/W)),sky=DL450.lastSky;
  if(tier.light)dl460Gather();const lamps=tier.light?dl460Lit(climate).u:{uLp:{v:new Float32Array(32),n:4},uLc:{v:new Float32Array(24),n:3},uLn:0};
  const c=dl450Layer(name,w,h,tier.seaHz,[climate.id,currentView(),horizon,top].join(),()=>dl450Draw('water',w,h,{...u,uLp:lamps.uLp,uLc:lamps.uLc,uLn:lamps.uLn,uShal:tier.light?(climate.id==='waterOpen'?.35:.8):0,uH:horizon,uTop0:top,uSkyH:sky?.below||horizon,uHasSky:sky&&DL450.skyFbo?1:0,uSky:{tex:DL450.skyFbo?.tex||DL450.noise},uRain:climate.rain,uSide:isDepth()?0:1,uDeep:[.02,.07,.085],uLamp:[1,.82,.5],uAmp:.42+.5*climate.storm+.12*climate.gust,uCamH:3.4,uFlow:0,uWake:0,uWet:0,...extra}));
  dl450Blit(c,0,top,W,H-top);});
}
function dl450Sea(horizon,{top=horizon,flow=0,wake=0,height=3.4}={}){return dl450Surface('sea',horizon,top,{uFlow:flow,uWake:wake,uCamH:height});}
// Puddles and sheen are laid over the authored ground: lanes, traps and marks remain underneath.
function dl450Wet(horizon,{top=horizon,flow=0,amount=null}={}){const wet=amount??dl450Climate().wet;if(wet<=0)return false;return dl450Surface('wet',horizon,top,{uWet:wet,uFlow:flow,uCamH:2.6});}

// Soft moving volumes replace the hard-edged fog rectangles; the same spotlight still clears the aim.
function dl450Front(){
 return dl450Guard(tier=>{const climate=dl450Climate(),lite=!tier.light;if(!climate.fog&&!climate.rain&&!climate.snow&&!dl450Lightning(climate))return;
  const w=tier.front,h=Math.round(w*H/W),lamp=!!(equipLevel('spotlight')&&powerOnline()),c=isDepth()?screenCursor():aim,u=dl450Common(climate);if(tier.light)dl460Gather();const lamps=tier.light?dl460Lit(climate).u:{uLp:{v:new Float32Array(32),n:4},uLc:{v:new Float32Array(24),n:3},uLn:0};
  const layer=dl450Layer('front',w,h,lamp?Math.max(tier.frontHz,15):tier.frontHz,[climate.id,currentView(),lamp].join(),()=>dl450Draw('front',w,h,{...u,uLp:lamps.uLp,uLc:lamps.uLc,uLn:lamps.uLn,uMoonS:[Math.sin(climate.moon-u.uYaw),0],uT:data.settings.motion===false?worldTime*.35:worldTime,uH:260,uFog:climate.fog,uRain:lite?0:climate.rain,uSnow:lite?0:climate.snow,uWindX:climate.wind,uGust:climate.gust,uDepth:isDepth()?1:0,uLampOn:lamp?1:0,uAim:[c.x,c.y]}));
  ctx.drawImage(layer,0,0,W,H);
  if(lite&&(climate.rain||climate.snow))dl450LitePrecipitation(climate);
  if(climate.rain&&climate.open&&climate.family!=='air'&&data.settings.motion!==false)dl450Splashes(climate);
 });
}
function dl450LitePrecipitation(climate){const snow=climate.snow>0,t=worldTime;ctx.save();ctx.strokeStyle=snow?'#dfe8ea88':'#b9ccd24a';ctx.lineWidth=snow?2.4:1.1;ctx.lineCap='round';ctx.beginPath();
 for(const r of rains){const y=(r.y+t*r.s*(snow?.09:1.15))%H,x=wrapPositive(r.x+t*(snow?34:46)*climate.wind+(snow?Math.sin(t+r.y)*14:0),W);ctx.moveTo(x,y);ctx.lineTo(x-(snow?.5:6),y+(snow?1:r.len*1.5));}ctx.stroke();ctx.restore();}
function dl450Splashes(climate){const n=Math.round(46*climate.rain),sea=climate.family==='water';if(sea)return;ctx.save();ctx.strokeStyle='#cddde055';ctx.lineWidth=1;ctx.beginPath();
 for(let i=0;i<n;i++){const life=wrapPositive(worldTime*2.6+i*.377,1),slot=Math.floor(worldTime*2.6+i*.377),a=dl450Hash('x'+i+slot),b=dl450Hash('y'+i+slot);let x=a*W,y=455+b*285,s=1;
  if(isDepth()){const p=depthGround(a*1100,430+b*270);x=p.x;y=p.y;s=p.scale;}
  const r=(2+life*7)*s;ctx.moveTo(x+r,y);ctx.ellipse(x,y,r,r*.32,0,0,Math.PI*2);if(life<.4){ctx.moveTo(x-2*s,y);ctx.lineTo(x-4*s,y-6*s*life*2.5);ctx.moveTo(x+2*s,y);ctx.lineTo(x+4*s,y-7*s*life*2.5);}}
 ctx.globalAlpha=.75;ctx.stroke();ctx.restore();}

// Screen-space indirect light: lamps, fires, muzzle and moon bleed their colour onto nearby surfaces.
function dl450Light(){
 return dl450Guard(tier=>{if(!tier.light)return false;const gl=DL450.gl,w=tier.light,h=Math.round(w*H/W);
  let s=DL450.scene;if(!s||s.width!==w){s=DL450.scene=document.createElement('canvas');s.width=w;s.height=h;DL450.sceneG=s.getContext('2d');dl450Free(DL450.lightFbo);DL450.lightFbo=dl450Target(gl,w,h,true);if(DL450.lightTex)gl.deleteTexture(DL450.lightTex);DL450.lightTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,DL450.lightTex);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);}
  DL450.sceneG.drawImage(canvas,0,0,w,h);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,DL450.lightTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  dl450Draw('bright',w,h,{uScene:{tex:DL450.lightTex}},DL450.lightFbo.fbo);gl.bindTexture(gl.TEXTURE_2D,DL450.lightFbo.tex);gl.generateMipmap(gl.TEXTURE_2D);
  const dark=dl401Dark();dl450Draw('light',w,h,{uScene:{tex:DL450.lightTex},uLight:{tex:DL450.lightFbo.tex},uGain:(dark?.45:1)*(.55+.45*dl442FlashOpacity())});
  ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='lighter';ctx.drawImage(DL450.surface,0,0,W,H);ctx.restore();DL450.counts.light++;
 });
}

const dl450WeatherPrior=drawWeather;
drawWeather=function(){
 if(!run||!['combat','paused'].includes(phase)||!dl450Front())return dl450WeatherPrior();
 if(equipLevel('spotlight')&&powerOnline()){ctx.globalAlpha=.07;polygon([[1151,369],[aim.x-100,aim.y-100],[aim.x+80,aim.y+100]],'#e4e2b2');ctx.globalAlpha=1;}
 if(conditionFor()===CONDITIONS.blackout&&!powerOnline()){const g=ctx.createLinearGradient(0,200,0,330);g.addColorStop(0,'#071c2b00');g.addColorStop(1,'#071c2b48');ctx.fillStyle=g;ctx.fillRect(0,200,W,H-200);}
};
const dl450DepthWeatherPrior=depthWeather;
depthWeather=function(){if(!run||!['combat','paused'].includes(phase)||!dl450Front())return dl450DepthWeatherPrior();};
function dl450LegacyRain(){return dl450Tier()==='off';}

const dl450ScenePrior=drawScene;
drawScene=function(){const out=dl450ScenePrior();if(run&&['combat','paused'].includes(phase)){const scale=v20Perf?.renderScale||1;ctx.save();ctx.setTransform(scale,0,0,scale,0,0);dl450Light();ctx.restore();dl450Thunder();}return out;};
// Thunder follows its own flash through the ambience bus; it never triggers from menus or pause.
function dl450Thunder(){if(phase!=='combat'||!data.settings.sound||!dlAudio.ctx||!dlAudio.ambience)return;const c=dl450Climate();if(!c.storm||!c.open)return;const k=Math.floor(worldTime/7.3);if(DL450.thunder===k||!dl450Lightning(c))return;DL450.thunder=k;
 try{const a=dlAudio.ctx,t=a.currentTime+.5+dl450Hash('d'+k)*1.6,len=2.6,b=a.createBuffer(1,Math.floor(a.sampleRate*len),a.sampleRate),x=b.getChannelData(0);let y=0;for(let i=0;i<x.length;i++){y=y*.985+(Math.random()*2-1)*.12;x[i]=y*Math.exp(-i/x.length*4.5)*(.65+.35*Math.sin(i*.0007));}
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=240;g.gain.setValueAtTime(.55,t);s.connect(f);f.connect(g);g.connect(dlAudio.ambience);s.start(t);s.onended=()=>g.disconnect();}catch(_){/* Audio failure never affects play. */}}

const dl450SettingsPrior=showSettings;
showSettings=function(origin='menu'){dl450SettingsPrior(origin);if(phase!=='settings'||$('dl450Atmosphere'))return;const at=$('v20CommercialSettings')||$('dialogBody').querySelector('.buttons');if(!at)return;
 const now=data.settings.atmosphere||'auto',opts={auto:'Automatique · selon la fluidité',high:'Élevée · nuages et lumière complets',medium:'Moyenne',low:'Légère · météo sans lumière indirecte',off:'Désactivée · rendu précédent'};
 at.insertAdjacentHTML('beforebegin',`<section id="dl450AtmospherePanel" class="settings-panel"><div class="setting-heading"><span>CIEL, EAU ET LUMIÈRE</span></div><div class="setting-row"><label for="dl450Atmosphere">Atmosphère volumétrique</label><select id="dl450Atmosphere">${Object.entries(opts).map(([k,v])=>`<option value="${k}" ${k===now?'selected':''}>${v}</option>`).join('')}</select></div><p class="settings-lead">Nuages, eau, pluie, neige, brume et lumière. Les règles, la visibilité utile et les ressources sont identiques à chaque niveau.</p></section>`);
 $('dl450Atmosphere').onchange=e=>{data.settings.atmosphere=e.target.value;persist();};};

queueMicrotask(()=>{if(window.__DL)window.__DL.atmosphere450={version:DL450.version,state:()=>({tier:dl450Tier(),ready:DL450.ready,failed:DL450.failed,error:DL450.error||null,software:DL450.software,counts:{...DL450.counts}}),climate:dl450Climate,lightning:dl450Lightning,force:t=>{DL450.force=t;DL450.layers={};},init:dl450Init,lose:()=>DL450.gl?.getExtension('WEBGL_lose_context')?.loseContext()};});
