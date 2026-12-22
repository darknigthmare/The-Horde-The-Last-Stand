import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url)),read=p=>fs.readFileSync(path.join(root,p),'utf8');let h=read('base/0.40.7.html');const patches=[];
function swap(a,b,name){const count=h.split(a).length-1;if(count!==1)throw Error(name+': expected 1, got '+count);h=h.replace(a,b);patches.push(name);}
function block(begin,end,newText,name){const start=h.indexOf(begin),stop=h.indexOf(end,start);if(start<0||stop<0||h.indexOf(begin,start+1)>=0)throw Error(name+': invalid block');swap(h.slice(start,stop),newText,name);}
block('function poseFor(x,y,id=run?.activeId||\'pistol\'){','\nfunction pathPoly(',`function poseFor(x,y,id=run?.activeId||'pistol'){return dl408PoseFor(x,y,id,profileFor(id),V35);}\n`,'FPS pose uses stable right-shoulder origin');
block('function drawHands(p){','\nfunction drawWeapon(p){','function drawHands(p){return dl408DrawHands(p);}\n','Continuous forearms and anatomical grips');
swap('const q=p.profile,L=q.length,Wd=q.width,f=q.family,id=p.id;\n ctx.save();ctx.translate(p.anchorX,p.anchorY);ctx.rotate(p.angle);','const q=p.profile,L=q.length,Wd=q.width,f=q.family,id=p.id;\n ctx.save();dl408WeaponFrame(p);','Weapon keeps top above barrel');
swap("ctx.save();ctx.translate(p.anchorX,p.anchorY);ctx.rotate(p.angle);ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=7;ctx.shadowOffsetY=4;","ctx.save();dl408WeaponFrame(p);ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=7;ctx.shadowOffsetY=4;",'Attachments share reflected weapon frame');
swap("ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.translate(p.anchorX,p.anchorY);ctx.rotate(p.angle);","ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';dl408WeaponFrame(p);",'Reload mechanisms share weapon frame');
swap("ctx.save();ctx.translate(p.anchorX,p.anchorY);ctx.rotate(p.angle);const q=p.profile;ctx.strokeStyle='#c19d5c';","ctx.save();dl408WeaponFrame(p);const q=p.profile;ctx.strokeStyle='#c19d5c';",'Conversion mark follows weapon underside');
swap("if(!dl404MovingFeed())rounded(receiverX+receiverLen*.18,Wd*.38,58,34,4,'#5e624d','#a99b6a');","/* Static feed drawn once by dl408FixedFurniture. */",'Remove duplicated static belt box');
swap("if(!dl404MovingFeed())rounded(receiverX+8,Wd*.39,38,43,5,'#706743','#9b8d61');","/* Static service canister drawn once by dl408FixedFurniture. */",'Remove duplicated static canister');
block(' // Magazine / grip.\n', ' // Special recognisable details.',' // Fixed trigger grip and seated feed use separate anchors.\n dl408FixedFurniture(p);\n','Separate magazine socket from trigger grip');
swap("const x=Math.max(42,q.stock*.72),col=attachmentPalette(mag);","const x=dl408Feed(p).x-23,col=attachmentPalette(mag);",'Mounted magazine uses feed socket');
swap("const x=Math.max(44,q.stock*.72)+23,y=w*.46+drop;","const x=dl408Feed(p).x,y=w*.46+drop;",'Moving magazine uses same feed socket');
swap("}else{const x=q.stock+28,y=w*.5+drop;dl404Box(","}else{const x=dl408Feed(p).x,y=w*.5+drop;dl404Box(",'Service reload shares fixed canister socket');
// Tag the real ally responsible for each emitted effect. Environmental arcs are not actors.
function tagTrace(literal,actor,name){swap('tracers.push('+literal+');','tracers.push(dl408AllyTrace('+actor+','+literal+'));',name);}
tagTrace("{x:1290,y:363,tx:z.x,ty:z.feet-45*z.size,life:.1,ally:true}","s.id",'Legacy ally source follows figure');
tagTrace("{x:1290,y:363,tx:z.x,ty:z.feet-frontBody(z)*z.size,life:.1,ally:true}","s.id",'Shooter and sniper traces follow visible ally');
tagTrace("{x:1260,y:380,tx:z.x,ty:z.feet-frontBody(z)*z.size,life:.12,ally:true}","'interruptor'",'Interrupter effect follows ally');
tagTrace("{x:1240,y:400,tx:t.x,ty:t.feet-frontBody(t)*t.size,life:.1,ally:true}","'northGunner'",'Northern gunner effect follows ally');
// Metro and air use the same old hard-coded source. Scope the substitution to their actual tick function.
for(const [name,id,next] of [['tickMetroAllies','metroCover','\n'],['tickAirAllies','airGunner','\n']]){
 const start=h.indexOf('function '+name+'('),literal="tracers.push({x:1240,y:400,tx:z.x,ty:z.feet-frontBody(z)*z.size,life:.1,ally:true});",where=h.indexOf(literal,start);
 if(start<0||where<start||where>start+1800)throw Error('Ally location missing '+name);
 const a=h.slice(start,where+literal.length),b=a.replace(literal,"tracers.push(dl408AllyTrace('"+id+"',{x:1240,y:400,tx:z.x,ty:z.feet-frontBody(z)*z.size,life:.1,ally:true}));");swap(a,b,id+' traced from mounted source');
}
tagTrace("{x:1235,y:402,tx:z.x,ty:z.feet-frontBody(z)*z.size,life:.1,ally:true}","'roadGunner'",'Road gunner effect follows ally');
tagTrace("{x:1230,y:402,tx:z.x,ty:z.feet-frontBody(z)*z.size,life:.1,ally:true}","'waterGunner'",'Naval gunner effect follows ally');
swap("projectiles.push({kind:'grenade',x:1240,y:360,startX:1240,startY:360,tx:z.x,ty:z.feet-30*z.size,t:0,duration:.65,dmg:105,radius:115,ground:z.feet,support:true});","projectiles.push(dl408AllyProjectile('grenadier',{kind:'grenade',x:1240,y:360,startX:1240,startY:360,tx:z.x,ty:z.feet-30*z.size,t:0,duration:.65,dmg:105,radius:115,ground:z.feet,support:true}));",'Support grenades retain actual launch origin');
swap("v24Blit('prop-carriage',1180,287,260,136);","v24Blit('prop-carriage',1168,279,550,287);",'Last carriage art shares deck and human scale');

const oldRearFigure=` // The player is visibly in the defended post, firing toward the camera.
 ellipse(720,y-46,8,10,'#c4b58d');rect(707,y-37,27,32,'#718779');line(715,y-7,712,y+7,'#21383d',7);line(729,y-7,733,y+7,'#21383d',7);rect(716,y-28,9,20,'#13282f');
 if(flash>0){ellipse(720,y-12,13,8,'#f0cb83');ellipse(720,y-12,6,3,'#fff1bc');}
`;
swap(oldRearFigure,'','Remove duplicated procedural survivor from rear post');
// 0.44.1: bind shared status rules to the active legacy combat loops.
swap("function v32SpecialTick(dt){if(phase!=='combat'||!wave)return;\n for(const z of enemies){if(z.dead)continue;", "function v32SpecialTick(dt){if(phase!=='combat'||!wave)return;\n for(const z of enemies){if(!dl441EnemyCanAct(z)){dl441CancelRoadJump(z);continue;}", 'Special enemies respect stun and distraction; interrupted jumps need a new warning');
swap("function tickWaterSpitters(dt){if(!isWaterRun()||!wave)return;for(const z of enemies){if(z.dead||z.type!=='waterSpitter'||!z.water)continue;", "function tickWaterSpitters(dt){if(!isWaterRun()||!wave)return;for(const z of enemies){if(!dl441EnemyCanAct(z)||z.type!=='waterSpitter'||!z.water)continue;", 'Water spitters respect stun and distraction');
swap("if(wave?.roster?.scout&&previous<=0&&wave.intermission>0)wave.intermission+=2;", "if(wave?.roster?.scout&&previous<=0&&wave.intermission>0){wave.intermission+=2;wave.spawnTimer=Math.max(wave.spawnTimer,wave.intermission);}", 'Paid scout extends the actual classic breather');
swap("wave.intermission=profile.intermission+extra;wave.spawnTimer=Math.max(wave.spawnTimer,wave.intermission);v22OpenBreather();", "wave.intermission=profile.intermission+extra;wave.spawnTimer=wave.intermission;v22OpenBreather();", 'Horde profiles resume after the announced breather including scouting');
swap(" const score=phase==='combat'&&!wave?.paid?v20ComputeScore():null;v20ScorePending=score;const out=v20FinishWavePrior();", " const completingWave=wave,score=phase==='combat'&&!wave?.paid?v20ComputeScore():null;v20ScorePending=score;const out=v20FinishWavePrior();\n if(!completingWave?.paid){v20ScorePending=null;return out;}", 'Record mission scores only after the journey really ends');
swap("finishWave=function(){const out=v21MetricFinishPrior();v21CommitSession('victory');return out;};", "finishWave=function(){const completingWave=wave,out=v21MetricFinishPrior();if(wave===completingWave&&completingWave?.paid)v21CommitSession('victory');return out;};", 'Keep unfinished journeys out of the victory journal');
swap("const score=run.report?.v20Score||v20ScorePending?.score||0,grade=run.report?.v20Grade||v20ScorePending?.grade||'D';", "const report=run.report?.night===m.night?run.report:null,score=report?.v20Score??v20ScorePending?.score??0,grade=report?.v20Grade??v20ScorePending?.grade??'D';", 'A later defeat does not inherit the previous nights score');
swap("// PWA registration is only attempted on a real HTTP(S) origin. Standalone file play is unchanged.", "// Standalone delivery keeps file play offline; HTTP uses the supplied manifest without a service-worker cache.", 'Document the standalone web delivery');
swap("if(location.protocol==='http:'||location.protocol==='https:')window.addEventListener('load',()=>navigator.serviceWorker?.register('./sw.js').catch(()=>{}));", "/* No service worker is shipped: do not request a missing worker or cache stale HTML. */", 'Do not request an absent service worker');
// 0.44.2: the earliest modal listener must let rebinding cancel in place.
swap(" if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat||$('dialogScreen').classList.contains('hidden'))return;\n if(e.key==='Tab'){", " if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat||$('dialogScreen').classList.contains('hidden'))return;\n if(v442HandleBindingSafety(e))return;\n if(e.key==='Tab'){", 'Escape and Tab cancel rebinding before the modal focus handler');
// The storage model already supports every route; its oldest summaries did not.
swap("const label=candidate?[candidate.save,candidate.reserve,candidate.northReserve,candidate.metroReserve,candidate.airReserve].filter(Boolean).map(checkpointLabel).join(' / ')", "const label=candidate?dl442ProfilePreparations(candidate).map(checkpointLabel).join(' / ')", 'Storage conflicts describe every independent preparation');
swap("labels=[p.save,p.reserve,p.northReserve,p.metroReserve,p.airReserve].filter(Boolean).map(checkpointLabel).join(' / ')", "labels=dl442ProfilePreparations(p).map(checkpointLabel).join(' / ')", 'Recovery history describes every independent preparation');
swap("La confirmation d’import remplace le profil complet, avec ses deux préparations.", "La confirmation d’import remplace le profil complet, avec toutes ses préparations indépendantes.", 'Explain that profile replacement includes every saved route');
swap("OU COLLER UNE SAUVEGARDE JSON V1 / V2 / V3 / V4 / V5 / V6 / V7 / V8 / V9 / V10 / V11", "OU COLLER UNE SAUVEGARDE JSON · VERSIONS 1 À 12", 'Profile import lists the supported schema 12');
swap("Les sauvegardes v1, v2, v3, v4, v5, v6, v7 et v8 sont migrées seulement lorsqu’elles sont accessibles depuis cette page, ou via import.", "Les sauvegardes des versions 1 à 12 sont prises en charge lorsqu’elles sont accessibles depuis cette page, ou via import.", 'Describe the supported profile versions accurately');
swap("const mx=L,my=0,g=ctx.createRadialGradient(mx,my,0,mx,my,Wd*1.8);", "ctx.globalAlpha*=dl442FlashOpacity();const mx=L,my=0,g=ctx.createRadialGradient(mx,my,0,mx,my,Wd*1.8);", 'Reduce procedural FPS muzzle flash with the comfort setting');
swap("const a=Math.max(v20Feedback.damage*.36,v20Feedback.blast*.22);", "const a=Math.max(v20Feedback.damage*.36,v20Feedback.blast*.22)*dl442FlashOpacity();", 'Reduce damage and blast vignette with the comfort setting');
swap("for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);", "for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1)*(p.type==='spark'||p.type==='ring'?dl442FlashOpacity():1);", 'Reduce bright particles in side views with the comfort setting');
swap("for(const p of particles){const q=worldScreen(p.x,p.y,p.ground??null);ctx.globalAlpha=clamp(p.life/p.max,0,1);", "for(const p of particles){const q=worldScreen(p.x,p.y,p.ground??null);ctx.globalAlpha=clamp(p.life/p.max,0,1)*(p.type==='spark'||p.type==='ring'?dl442FlashOpacity():1);", 'Reduce bright particles in depth views with the comfort setting');
// 0.45.0: one weather field replaces the flat sky, water, fog and rain at their original call sites.
swap("ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);\n const shift=", "ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);const vol450=dl450Sky(276);if(vol450)dl450Ground(274,s.id==='farm'?'#2c3227':'#253036',s.id==='farm'?'snow-mud':'cracked-asphalt',.36);\n const shift=", 'Volumetric sky in land depth views');
swap("if(s.id!=='tunnel'){ellipse(1090-shift,157,28,28,'#c6cbb088');ellipse(1100-shift,148,28,28,s.sky[0]);\n for(const c of clouds)", "if(s.id!=='tunnel'){if(!vol450){ellipse(1090-shift,157,28,28,'#c6cbb088');ellipse(1100-shift,148,28,28,s.sky[0]);}\n if(!vol450)for(const c of clouds)", 'Keep flat clouds and moon as fallback only');
swap("if(s.id==='harbor'){rect(0,270,W,330,'#36545c');for(let i=0;i<38;i++)", "if(s.id==='harbor'&&vol450&&dl450Sea(272,{height:3.2})){dl450Skyline(272,'coast');polygon([[54,292],[104,337],[420,337],[467,287]],'#1e333e');rect(170,239,189,51,'#476068');rect(238,207,59,32,'#536d71');}else if(s.id==='harbor'){rect(0,270,W,330,'#36545c');for(let i=0;i<38;i++)", 'Harbour sea in depth views');
swap("g.addColorStop(1,'#142128');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);\n polygon([[0,235]", "g.addColorStop(1,'#142128');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);const vol450=dl450Sky(300,{below:320});\n polygon([[0,235]", 'Volumetric northern sky');
swap("for(let i=0;i<21;i++){const x=(i*173+worldTime*2)%1560-60;ellipse(", "if(!vol450)for(let i=0;i<21;i++){const x=(i*173+worldTime*2)%1560-60;ellipse(", 'Keep northern flat clouds as fallback only');
swap("const vx=720,h=245;for(let i=0;i<15;i++){", "const vx=720,h=245,vol450=dl450Sky(247,{below:252}),sea450=vol450&&family==='water'&&dl450DepthWater();if(vol450&&family==='highway'){dl450Ground(247,'#2b332f',siteFor().id==='highwayForest'?'snow-mud':'cracked-asphalt',.34);dl450Skyline(249,siteFor().id==='highwayForest'?'forest':siteFor().id==='highwayIndustrial'?'works':'city');}if(!sea450)for(let i=0;i<15;i++){", 'Volumetric sky and water in route depth views');
swap("if(family==='water'){ctx.fillStyle='#173d48';ctx.fillRect(0,430,W,300);", "if(family==='water'&&!sea450){ctx.fillStyle='#173d48';ctx.fillRect(0,430,W,300);", 'Keep line water as fallback only');
swap("label(v32ViewName(view),48,208,13,'#ded9b5');\n}", "}", 'Remove the caption drawn under the official view badge');
swap("const skyid=snow?'sky-north':'sky-road';if(v24Enabled()", "const vol450=dl450Sky(409,{below:446}),skyid=snow?'sky-north':'sky-road';if(!vol450&&v24Enabled()", 'Volumetric sky in land side views');
swap("rect(0,409,W,37,snow?'#79908c':'#3b4c47');", "rect(0,409,W,37,snow?'#79908c':'#3b4c47');if(vol450&&(theme==='harbor'||id==='pumping'))dl450Sea(372,{height:4});", 'Water behind the harbour and pumping station');
swap("line(0,446,W,446,snow?'#adbbb0':'#667d75',4);", "line(0,446,W,446,snow?'#adbbb0':'#667d75',4);if(vol450)dl450Wet(409,{top:447});", 'Wet ground in land side views');
swap("ctx.fillRect(0,0,W,H);\n if(f==='highway'){", "ctx.fillRect(0,0,W,H);const vol450=dl450Sky(f==='air'?430:f==='water'?372:436,{below:f==='air'?H:f==='water'?376:440,altitude:f==='air'?2.55:null});\n if(f==='highway'){", 'Volumetric sky in mobile side views');
swap("if(f==='water'){const open=plan.id==='waterOpen';rect(0,368,W,H-368,'#204b59');for(let i=0;i<36;i++)", "if(f==='water'&&!(vol450&&dl450SideWater(plan,t))){const open=plan.id==='waterOpen';rect(0,368,W,H-368,'#204b59');for(let i=0;i<36;i++)", 'Water surface in side views');
swap("if(f==='air'){for(let i=0;i<12;i++)", "if(f==='air'){if(!vol450)for(let i=0;i<12;i++)", 'Keep flat flight clouds as fallback only');
swap("for(let i=0;i<13;i++){const k=(i+1)/13,y=223", "const vol450=dl450Sky(300,{below:H,altitude:2.55});if(!vol450)for(let i=0;i<13;i++){const k=(i+1)/13,y=223", 'Fly above real cloud volumes in depth views');
swap("else{ellipse(1120,145,31,31,'#c0c2ae45');", "else{if(!dl450Sky(vp.y+45,{below:vp.y+60}))ellipse(1120,145,31,31,'#c0c2ae45');", 'Volumetric sky above the viaduct');
swap("if(conditionFor()===CONDITIONS.rain||siteFor().id==='depot'){ctx.strokeStyle", "if((conditionFor()===CONDITIONS.rain||siteFor().id==='depot')&&dl450LegacyRain()){ctx.strokeStyle", 'Replace the faint side rain when the weather field is active');
swap("for(const c of corpses){ctx.globalAlpha=Math.min(1,c.life/4)*.7;", "for(const c of corpses){if(dl450Corpse(c,c.x,c.y,1))continue;ctx.globalAlpha=Math.min(1,c.life/4)*.7;", 'Painted fallen infected in side views');
swap("draw:()=>{ctx.globalAlpha=clamp(c.life/4,0,.6);", "draw:()=>{if(dl450Corpse(c,p.x,p.y,p.scale))return;ctx.globalAlpha=clamp(c.life/4,0,.6);", 'Painted fallen infected in depth views');
swap("polygon([[0,H],[W,H],[820,h],[620,h]],'#292c2f');", "polygon([[0,H],[W,H],[820,h],[620,h]],'#292c2f');if(vol450)v24Clip([[0,H],[W,H],[820,h],[620,h]],()=>{v25Texture('cracked-asphalt',0,h,W,H-h,.42);const g=ctx.createLinearGradient(0,h,0,H);g.addColorStop(0,'#8b989a66');g.addColorStop(.3,'#0000');ctx.fillStyle=g;ctx.fillRect(0,h,W,H-h);});", 'Asphalt on the motorway in depth views');
swap("depthBackdrop=function(){if(!isNorthSite())return northDepth();northSky();", "depthBackdrop=function(){if(!isNorthSite())return northDepth();northSky();if(dl450Tier()!=='off')dl450Ground(400,'#39484a','snow-mud',.5);", 'Snow ground around the northern route');
const marker='\n\n})();\n</script>\n\n<script>\n/* DL_V34_GEOMETRY_CORE */';
// The stored profile is decoded before the injected modules run: its new optional settings must be known by then.
swap('try {\n  const current = localStorage.getItem(STORE);',`const dl450ValidatePrior=validateSave;
validateSave=function(input){const out=dl450ValidatePrior(input),v=input.settings?.atmosphere,r=input.settings?.readable450;
 if(v!==undefined&&!['auto','high','medium','low','off'].includes(v))throw new Error('Réglage invalide : atmosphère.');
 if(r!==undefined&&typeof r!=='boolean')throw new Error('Réglage invalide : lisibilité.');
 out.settings.atmosphere=v??'auto';out.settings.readable450=r??false;return out;};
try {
  const current = localStorage.getItem(STORE);`,'0.45.0 optional display settings survive a reload');
const modules=['spatial.js','combat_v441.js','progression_v442.js','input_v442.js','feedback_v442.js','profile_ui_v442.js','atmosphere_v450.js','scenery_v450.js','actors_v450.js','bible_v450.js'];
swap(marker,'\n\n'+modules.map(file=>read('src/'+file)).join('\n')+marker,'Native spatial presentation, combat, progression, input, feedback and profile summaries');
swap("if(flash>0){const m=dl410RearMuzzle();ellipse(", "if(flash>0){const m=dl410RearMuzzle();ctx.globalAlpha*=dl442FlashOpacity();ellipse(", 'Reduce the rear player muzzle flash with the comfort setting');
h=h.replace(/<title>[\s\S]*?<\/title>/,'<title>Dernière Ligne — Zéro repli 0.45.0</title>');
h=h.replace('</head>',`<style id="dl42-ui-style">${read('src/ui_v42.css')}</style>\n<style id="dl44-ui-style">${read('src/ui_v44.css')}</style>\n<style id="dl45-ui-style">${read('src/ui_v45.css')}</style>\n</head>`);
h=h.replace('</body>',`<script id="dl42-ui-script">${read('src/ui_v42.js')}</script>\n<script id="dl44-ui-script">${read('src/ui_v44.js')}</script>\n</body>`);
fs.mkdirSync(path.join(root,'rapports'),{recursive:true});fs.writeFileSync(path.join(root,'JOUER_DERNIERE_LIGNE.html'),h);fs.writeFileSync(path.join(root,'rapports/PATCHES_0_45_0.json'),JSON.stringify({version:'0.45.0',patches:[...patches,'Poste de commandement UI','Version cohérente et splash unique'],bytes:Buffer.byteLength(h)},null,2));console.log(JSON.stringify({version:'0.45.0',patches:patches.length+2,bytes:Buffer.byteLength(h)}));
