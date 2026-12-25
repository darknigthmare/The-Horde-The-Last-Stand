/* 0.45.0 — Game-bible requirements: route sheets, three-part report, readable threats and audible warnings.
   Presentation only: nothing here writes to enemies, stocks, checkpoints or the wave. */

// ---- 1. Eight routes: situation, goal, victory rule, dominant threats, local constraint, campaign return ----
const DL450_ROUTES={
 campaign:{name:'Campagne · Route du convoi',button:'newCampaign',steps:'24 nuits, puis 12 nuits de secours facultatives',situation:'Mara et Ilan conduisent les bus de poste en poste, du dépôt 07 jusqu’à la côte.',goal:'Tenir jusqu’au départ de la nuit 24, puis choisir : rejoindre la côte ou repartir chercher les retardataires.',victory:'Chaque nuit est gagnée quand toute la vague est entrée et neutralisée.',threats:['spitter','screamer','bomber','sapper','ram','alpha'],constraint:'Le décor change tous les quatre jours environ ; chaque poste a son propre dispositif [Q] et ses propres alertes.',back:'Le matériel, les crédits et l’équipe suivent le convoi. Terminer ouvre la conclusion, les secours et le mode sans fin.'},
 north:{name:'Nord · Les cendres',button:'northCampaignBtn',steps:'16 nuits, quatre postes',situation:'Une fréquence appelle depuis Valcendre. Inès connaît un passage, Basile veut rallumer la centrale.',goal:'Dégager le péage, la scierie et la gare, puis tenir la centrale de Saint-Orme.',victory:'Nuit 16 tenue contre le Chauffeur ; la vallée est de nouveau éclairée.',threats:['northBeacon','northCable','vesicle','northHauler','northStoker'],constraint:'Neige, incidents de site annoncés et coupe-câbles qui visent votre alimentation.',back:'Budget et stocks propres au Nord. La fin est conservée et ne verse aucune prime en la relisant.'},
 metro:{name:'Métro · Ligne M',button:'metroCampaignBtn',steps:'12 trajets, quatre sections',situation:'Jade et Marius ramènent la dernière rame vers la surface. Vous gardez le hayon du dernier wagon.',goal:'Atteindre le Terminus avant que le Foreur ne rattrape la rame.',victory:'Un trajet est gagné à l’arrivée effective : distance parcourue et sillage nettoyé.',threats:['metroSpitter','metroRunner','metroClinger','metroWorm'],constraint:'Les contacts sautent des flancs ; les infiltrations coupent le réseau auxiliaire pendant quelques secondes.',back:'Réserves du wagon séparées des autres routes ; les haltes servent à réparer et à ravitailler.'},
 air:{name:'ARGO-17 · Ciel ouvert',button:'airMenuButton',steps:'12 sorties, quatre couloirs',situation:'L’avion de Céline couvre les convois au sol, rampe arrière ouverte.',goal:'Franchir le ciel sans balise et chasser la masse qui suit la soute.',victory:'Une sortie est gagnée à l’arrivée effective, couloir franchi et créatures repoussées.',threats:['airSpore','airDiver','airArmor','airLeviathan'],constraint:'Orage, crêtes et spores : une surcharge annoncée coupe les installations, une manœuvre rapproche la horde.',back:'Matériel de soute propre à l’ARGO-17 ; ses sorties ne vident pas les autres postes.'},
 highway:{name:'Autoroute · Le convoi mobile',button:'highwayCampaignBtn',steps:'12 traversées, quatre véhicules',situation:'Lila compte les véhicules qui franchissent chaque sortie. Vous fermez la marche.',goal:'Mener le porteur lourd jusqu’au bout des viaducs de l’Aube.',victory:'Une traversée est gagnée à l’arrivée effective : distance couverte et chaussée dégagée.',threats:['roadJumper','roadSpitter','roadWorker','roadBoss'],constraint:'La vitesse modifie les approches ; débris et pentes la font chuter. Le Sauteur change de voie après une annonce.',back:'La coque et les réserves appartiennent au convoi mobile ; le véhicule change tous les trois trajets.'},
 water:{name:'Eaux Noires · La flottille',button:'waterCampaignBtn',steps:'12 traversées, quatre bateaux',situation:'Maud ramène les familles des berges vers le large, un bateau après l’autre.',goal:'Pousser la barge médicale jusqu’aux feux du large.',victory:'Une traversée est gagnée à l’arrivée effective : chenal parcouru et poupe dégagée.',threats:['waterSpitter','waterHowler','waterBulwark','waterBoss'],constraint:'Houle, brume et voies d’eau. Les contacts sortent du sillage, souvent au ras de l’eau.',back:'Coque, pompes et filets restent à bord ; aucune réserve ne vient des routes terrestres.'},
 tower:{name:'Ascension · La tour',button:'towerCampaignBtn',steps:'12 étages, une cabine',situation:'Samira arrête l’ascenseur de service à chaque étage où quelqu’un attend encore.',goal:'Ouvrir la cabine sur le toit et faire partir le dernier groupe.',victory:'Un étage est gagné quand la cabine l’atteint réellement et que le palier est dégagé.',threats:['towerCable','towerAlarm','towerGuarded','towerBoss'],constraint:'Combat à courte distance ; moteur et portes peuvent tomber en panne après une alerte de trois secondes.',back:'Moteur, portes et stocks de cabine sont propres à la tour.'},
 dark:{name:'Zone Noire · Le noyau',button:'darkCampaignBtn',steps:'12 secteurs, six circuits',situation:'Éloi rallume le complexe section par section, avec six circuits et quelques fusibles.',goal:'Tenir jusqu’au retour du courant dans le noyau.',victory:'Un secteur est gagné quand sa progression est complète et que plus rien ne bouge, même dans le noir.',threats:['darkFuse','darkSpitter','darkLurker','darkBoss'],constraint:'Un ennemi hors lumière reste actif mais invisible. Les six circuits ne sont pas la barricade : réparer l’un ne répare pas l’autre.',back:'Fusibles, batteries et circuits appartiennent à cette route et reviennent avec sa préparation.'}
};
function dl450RouteId(r=run){const m=r?.mode||'';if(r?.operationId){const f=v32Family(r);if(f)return f;if(isNorthSite())return'north';if(isMetroRun())return'metro';return'campaign';}for(const id of Object.keys(DL450_ROUTES))if(id!=='campaign'&&m.startsWith(id))return id;return'campaign';}
function dl450RouteHTML(id,open=false){const r=DL450_ROUTES[id],row=(k,v)=>`<div><dt>${k}</dt><dd>${escapeHTML(v)}</dd></div>`;
 return `<details class="dl450-route" data-dl450-route="${id}" ${open?'open':''}><summary><b>${escapeHTML(r.name)}</b><span>${escapeHTML(r.steps)}</span></summary><dl>${row('Situation',r.situation)}${row('Objectif final',r.goal)}${row('Condition de victoire',r.victory)}<div><dt>Menaces dominantes</dt><dd class="dl450-chips">${r.threats.map(t=>`<span>${dl450Glyph(t)} ${escapeHTML(dl450Name(t))}</span>`).join('')}</dd></div>${row('Contrainte locale',r.constraint)}${row('Retour de campagne',r.back)}</dl></details>`;}
function dl450ShowRoutes(){phase='fiches';clearCombatInput();showScreen('dialogScreen');
 $('dialogBody').innerHTML=`<div class="eyebrow">DOSSIERS // HUIT FRONTS</div><h2>FICHES DE ROUTE</h2><p>Ce que chaque route demande, comment elle se gagne et ce qu’elle vous rend. Les préparations restent indépendantes.</p><div class="dl450-routes">${Object.keys(DL450_ROUTES).map((id,i)=>dl450RouteHTML(id,i===0)).join('')}</div><div class="buttons"><button id="dl450RoutesBack" class="primary">RETOUR AU MENU</button></div>`;
 $('dl450RoutesBack').onclick=()=>showMenu();}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&phase==='fiches'){e.preventDefault();e.stopImmediatePropagation();showMenu();}},true);
const dl450MenuPrior=showMenu;showMenu=function(...a){const out=dl450MenuPrior(...a);dl450InstallRoutesButton();return out;};
function dl450InstallRoutesButton(){const near=$('fieldGuideBtn');if(!near||$('dl450RoutesBtn'))return;const b=document.createElement('button');b.type='button';b.id='dl450RoutesBtn';b.textContent='FICHES DE ROUTE';b.className=near.className;b.dataset.dl403Section='dossiers';b.onclick=dl450ShowRoutes;near.before(b);}
queueMicrotask(dl450InstallRoutesButton);

// ---- 2. Report: money engaged, rewards, what is left ----
function dl450Report(){const r=run?.report;if(!r)return null;const l=[...(run.ledgerHistory||[])].reverse().find(x=>x.night===r.night)||null,f=run.frontReport?.night===r.night?run.frontReport:null;
 const rewards=[['Prime de défense',r.base],['Neutralisations',r.bounty],['Primes d’exécution',r.bonus],['Contrat',r.contractBonus||0],['Évacuation risquée',r.riskBonus||0],['Objectif secondaire',f?.reward||0],['Fouille',l?.sortie||0]];
 const spent=[['Achats et préparation',l?.preparation||0],['Frais des défenseurs',l?.fee??r.fee??0]];
 const sum=a=>a.reduce((n,x)=>n+x[1],0);return{night:r.night,spent,rewards,totalSpent:sum(spent),totalRewards:sum(rewards),other:l?.other||0,opening:l?.opening??null,closing:l?.closing??null};}
function dl450ReportHTML(){const b=dl450Report();if(!b)return'';const rows=a=>a.map(([n,v])=>`<div class="summaryline"><span>${n}</span><em>${fmt(v)} CR</em></div>`).join(''),net=b.totalRewards-b.totalSpent;
 const guns=[...new Set(run.loadout.filter(Boolean))].map(id=>{const i=run.weapons[id];return`<div class="summaryline"><span>${escapeHTML(weapon(id).name)}</span><em>${i.mag} + ${id==='pistol'?'∞':fmt(i.reserve)}</em></div>`;}).join('');
 return `<section class="card dl450-report" data-dl450-report><div class="section-label">BILAN · ÉTAPE ${b.night}</div><div class="dl450-columns"><div data-col="spent"><h3>Dépenses engagées</h3>${rows(b.spent)}<div class="summaryline total-row"><span>Total</span><em>− ${fmt(b.totalSpent)} CR</em></div></div><div data-col="rewards"><h3>Récompenses</h3>${rows(b.rewards.filter(x=>x[1]))||'<p>Aucune prime.</p>'}<div class="summaryline total-row"><span>Total</span><em>+ ${fmt(b.totalRewards)} CR</em></div></div><div data-col="left"><h3>Ressources restantes</h3><div class="summaryline"><span>Crédits</span><em>${fmt(run.cash)} CR</em></div><div class="summaryline"><span>${isMetroRun()||v32Family()?'Défense du poste':'Barricade'}</span><em>${fmt(run.wall)} / ${fmt(run.wallMax)}</em></div>${guns}<div class="summaryline"><span>Grenades · kits · soins</span><em>${run.inventory.join(' · ')}</em></div></div></div><p class="test-info">Résultat de l’étape : ${net<0?'− ':'+ '}${fmt(Math.abs(net))} CR${b.other?` · autres flux du poste : ${b.other<0?'− ':'+ '}${fmt(Math.abs(b.other))} CR`:''}. Ces sommes figurent déjà dans votre solde ; rouvrir le bilan ne verse rien.</p></section>`;}

// ---- 3. Armoury: role and total cost of use before buying ----
function dl450WeaponCost(id){const w=weapon(id),own=run?.weapons?.[id],free=id==='pistol'&&!dl406FiniteAmmo();const shots=w.mag,perShot=free?0:w.ammoPrice/w.pack;
 return{free,magazine:free?0:perShot*shots,pack:free?0:w.ammoPrice,packs:w.pack,perShot,entry:own?0:w.price,damagePerCredit:perShot?w.dmg*(w.pellets||1)/perShot:null};}
function dl450DecorateWeapons(root){for(const card of root.querySelectorAll('[data-weapon-card]')){if(card.querySelector('.dl450-cost'))continue;const id=card.dataset.weaponCard,c=dl450WeaponCost(id),i=run.weapons[id],w=weapon(id),state=!i?'Non possédée':i.mag+(id==='pistol'?Infinity:i.reserve)<=0?'Vide':i.mag<w.mag?'Chargeur incomplet':'Prête';
  card.querySelector('.stats')?.insertAdjacentHTML('afterend',`<div class="dl450-cost"><span>${c.free?'Usage gratuit':`Usage : ${c.magazine<10?c.magazine.toFixed(1).replace('.',','):fmt(Math.round(c.magazine))} CR par chargeur`}</span><span>${i?'État : ':''}${state}</span></div>`);}}
const dl450CampPrior=renderCamp;renderCamp=function(...a){const out=dl450CampPrior(...a);if(phase==='camp'&&run){const root=$('shopBody');
 if(shopTab==='report'&&!root.querySelector('[data-dl450-report]'))root.insertAdjacentHTML('afterbegin',dl450ReportHTML());
 if(shopTab==='readiness'&&!root.querySelector('[data-dl450-route]'))root.insertAdjacentHTML('beforeend',dl450RouteHTML(dl450RouteId()));
 if(shopTab==='arsenal')dl450DecorateWeapons(root);}return out;};

// ---- 4. Threat grammar: one family = one shape, one priority, one sound ----
const DL450_FAMILIES={
 boss:{name:'Contact lourd',glyph:'★',priority:1,color:'#ff8d6b',signal:'Grondement grave, annonce en tête d’écran et jauge d’interruption.'},
 sabotage:{name:'Saboteur',glyph:'▲',priority:1,color:'#ffb45c',signal:'Grésillement électrique et triangle orange au-dessus de la cible.'},
 ranged:{name:'Tir à distance',glyph:'◆',priority:2,color:'#c5e36d',signal:'Gargouillis montant et losange vert avant chaque projection.'},
 support:{name:'Soutien de horde',glyph:'●',priority:2,color:'#e6a3ff',signal:'Cri modulé et disque mauve : les contacts proches accélèrent.'},
 fast:{name:'Percée rapide',glyph:'»',priority:3,color:'#7fd6ff',signal:'Deux battements secs ; chevrons bleus si un élan ou un changement de voie se prépare.'},
 armoured:{name:'Protégé',glyph:'■',priority:3,color:'#c9d4d8',signal:'Choc métallique à l’arrivée ; silhouette ou bouclier visible.'},
 horde:{name:'Horde',glyph:'·',priority:4,color:'#b7bfae',signal:'Aucune annonce : la distance est le signal.'}};
const DL450_MEMBERS={
 sabotage:['sapper','bomber','northCable','towerCable','darkFuse'],
 ranged:['spitter','vesicle','metroSpitter','airSpore','roadSpitter','waterSpitter','darkSpitter'],
 support:['screamer','northBeacon','waterHowler','towerAlarm','airBrood'],
 fast:['runner','sprinter','flanker','vaulter','northHound','metroRunner','metroClinger','airDiver','roadJumper','roadClinger','waterClinger','towerGlass','darkLurker'],
 armoured:['armored','shield','plated','fireproof','escort','deaf','northCinder','airArmor','roadWorker','waterShell','waterBulwark','towerGuarded','darkStill','brute']};
const DL450_FAMILY_OF=Object.fromEntries(Object.entries(DL450_MEMBERS).flatMap(([f,l])=>l.map(id=>[id,f])));
function dl450Family(id){return BOSS_RULES[id]||['metroWorm','airLeviathan'].includes(id)?'boss':DL450_FAMILY_OF[id]||'horde';}
function dl450Glyph(id){return DL450_FAMILIES[dl450Family(id)].glyph;}
function dl450Name(id){return BOSS_RULES[id]?.name||ENEMIES[id]?.name||id;}
const dl450FieldPrior=fieldEntries;fieldEntries=function(cat){const list=dl450FieldPrior(cat);if(cat!=='enemies')return list;
 return list.map(e=>{const f=DL450_FAMILIES[dl450Family(e.id)];return{...e,tag:`${f.glyph} ${f.name.toUpperCase()} · PRIORITÉ ${f.priority}`,text:`${e.text} Signal : ${f.signal}`,tip:`Contre-jeu : ${BOSS_RULES[e.id]?.tip||e.tip}`};}).sort((a,b)=>DL450_FAMILIES[dl450Family(a.id)].priority-DL450_FAMILIES[dl450Family(b.id)].priority);};

// Prepared attacks are read from the native timers; this list never advances them.
const DL450_SPIT={spitter:[z=>z.spit,790],metroSpitter:[z=>z.metro?.spit,779],airSpore:[z=>z.air?.spit,760],waterSpitter:[z=>z.water?.spit,620],roadSpitter:[z=>z.road?.spit,560],darkSpitter:[z=>z.dark?.spit,560]};
function dl450Windup(z){if(!dl441EnemyCanAct(z))return null;const rule=BOSS_RULES[z.type],b=z.boss;
 if(b&&rule&&['windup','charge','salvo'].includes(b.state))return{time:Math.max(0,b.timer),action:b.state==='windup'?rule.action:b.state==='charge'?'CHARGE':'MARTELAGE',hint:b.state==='windup'?`${Math.max(0,Math.ceil(rule.interrupt-b.damage))} dégâts pour interrompre`:'Étourdissez-le.',native:true};
 if(z.type==='northCable'&&z.north?.cableState==='windup')return{time:Math.max(0,z.north.timer),action:'COUPURE DU RÉSEAU',hint:'55 dégâts ou un étourdissement',native:true};
 if(z.engagement?.vault?.state==='windup')return{time:Math.max(0,z.engagement.vault.timer),action:'ENJAMBEMENT',hint:'60 dégâts ou un étourdissement',native:true};
 if(z.type==='roadJumper'&&z.road?.warn>0)return{time:z.road.warn,action:'CHANGE DE VOIE',hint:'Étourdissement, leurre ou élimination'};
 if(z.flank?.state==='warn')return{time:Math.max(0,z.flank.timer),action:'CHANGE DE VOIE',hint:'Étourdissement, leurre ou élimination'};
 if(z.sprint?.state==='warn')return{time:Math.max(0,z.sprint.timer||0),action:'ÉLAN',hint:'Ralentissement ou tir immédiat'};
 const spit=DL450_SPIT[z.type],t=spit?.[0](z);if(Number.isFinite(t)&&t<=.95&&z.x>spit[1])return{time:Math.max(0,t),action:'PROJECTION',hint:'Étourdissement ou élimination'};
 if(z.type==='bomber'&&z.x>900)return{time:Infinity,action:'EXPLOSION AU CONTACT',hint:'Abattez-le avant la barricade'};
 if(z.type==='darkFuse'&&z.x>680)return{time:Math.max(0,z.dark?.drain||0),action:'VIDE UN CIRCUIT',hint:'Priorité : étourdissez ou abattez'};
 return null;}
const dl450VisiblePrior=visibleThreats;visibleThreats=function(){const list=dl450VisiblePrior();if(!run||!wave||!['combat','paused'].includes(phase))return list;const seen=new Set(list.map(t=>t.id));
 for(const z of enemies){if(z.dead||seen.has('enemy-'+z.id))continue;const w=dl450Windup(z);if(!w||w.native||!threatOnScreen(z))continue;
  list.push({id:'enemy-'+z.id,name:dl450Name(z.type),lane:z.lane,health:z.hp,maxHealth:z.maxHp,p:projectedEnemy(z),z,priority:DL450_FAMILIES[dl450Family(z.type)].priority,time:w.time,action:w.action,hint:w.hint,state:'windup'});}
 return list.sort((a,b)=>a.priority-b.priority||a.time-b.time||a.id.localeCompare(b.id));};
// Anything preparing an attack outside the frame, or hidden by darkness. A hidden enemy only reveals its lane.
function dl450OffscreenThreats(){if(!run||!wave||!['combat','paused'].includes(phase))return[];const out=[];
 for(const z of enemies){if(z.dead||threatOnScreen(z))continue;const w=dl450Windup(z);if(!w)continue;const hidden=!targetVisible(z),p=projectedEnemy(z);
  out.push({id:z.id,type:z.type,family:dl450Family(z.type),lane:z.lane,hidden,side:hidden?null:p.x<8?-1:p.x>W-8?1:p.feet>735||p.head>735?2:-2,x:hidden?null:p.x,time:w.time,action:hidden?'BRUIT DANS LE NOIR':w.action});}
 return out.sort((a,b)=>DL450_FAMILIES[a.family].priority-DL450_FAMILIES[b.family].priority||a.time-b.time);}

// ---- 5. Canvas cues: family shapes above dangerous contacts and edge arrows ----
function dl450Shape(family,x,y,s){const c=DL450_FAMILIES[family].color,edge='#06100f';ctx.save();ctx.translate(x,y);ctx.lineWidth=Math.max(1.5,s*.3);ctx.strokeStyle=edge;ctx.fillStyle=c;ctx.beginPath();
 if(family==='ranged'){ctx.moveTo(0,-s);ctx.lineTo(s,0);ctx.lineTo(0,s);ctx.lineTo(-s,0);}
 else if(family==='sabotage'){ctx.moveTo(0,-s);ctx.lineTo(s,s*.8);ctx.lineTo(-s,s*.8);}
 else if(family==='support')ctx.arc(0,0,s*.85,0,Math.PI*2);
 else if(family==='armoured')ctx.rect(-s*.8,-s*.8,s*1.6,s*1.6);
 else if(family==='boss')for(let i=0;i<10;i++){const r=i%2?s*.55:s*1.2,a=-Math.PI/2+i*Math.PI/5;ctx[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
 else{ctx.moveTo(-s,-s);ctx.lineTo(0,0);ctx.lineTo(-s,s);ctx.lineTo(0,s);ctx.lineTo(s,0);ctx.lineTo(0,-s);}
 ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();}
const DL450_CUES={marks:0,edges:0,sounds:[],spoken:[]};
function dl450DrawCues(){if(data.settings.threatCues===false)return;const strong=data.settings.readable450===true,still=data.settings.motion===false;DL450_CUES.marks=DL450_CUES.edges=0;
 for(const z of enemies){if(z.dead||!threatOnScreen(z))continue;const f=dl450Family(z.type),w=dl450Windup(z);if(!w&&!strong&&DL450_FAMILIES[f].priority>2)continue;if(f==='horde'&&!strong)continue;
  const p=projectedEnemy(z),s=(strong?7:5)+(w?2:0);DL450_CUES.marks++;
  if(f!=='horde'){ctx.globalAlpha=w?1:.82;dl450Shape(f,clamp(p.x,16,W-16),Math.max(238,p.head-(26*p.size+12)),s*(w&&!still?1+.18*Math.sin(worldTime*9):1));}
  if(strong){const h=Math.max(26,p.feet-p.head+12),ww=Math.max(16,h*.36);ctx.globalAlpha=.9;ctx.strokeStyle=DL450_FAMILIES[f].color;ctx.lineWidth=2;ctx.beginPath();for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const x=p.x+a*ww,y=(p.head+p.feet)/2+b*h/2;ctx.moveTo(x,y-b*7);ctx.lineTo(x,y);ctx.lineTo(x-a*7,y);}ctx.stroke();}}
 ctx.globalAlpha=1;const off=dl450OffscreenThreats().slice(0,3);
 off.forEach((t,i)=>{const hidden=t.hidden,side=t.side===1||(hidden&&t.lane===1)?1:-1,w=236,y=300+i*46+(t.side===2?250:0),x=side>0?W-w-14:14,c=DL450_FAMILIES[hidden?'horde':t.family].color;DL450_CUES.edges++;
  rect(x,y,w,38,'#06100fe6');rect(side>0?x+w-4:x,y,4,38,c);if(!hidden)dl450Shape(t.family,side>0?x+w-20:x+20,y+19,8);
  const tx=side>0?x+10:x+38;label(t.action,tx,y+16,12,'#fff3d2');label(`${side>0&&!hidden?'→':hidden?'?':'←'} VOIE ${t.lane===0?'A':'B'}${Number.isFinite(t.time)?' · '+t.time.toFixed(1)+' s':''}`,tx,y+31,11,c);});}

// ---- 6. Sound: families, confirmed reload, defence alert, short comms ----
const DL450_SOUND={
 boss(){tone(58,.62,.15,'sawtooth',41);tone(87,.5,.07,'sine',52,.05);noiseBurst(.4,.05,40,240,.04);},
 sabotage(){for(let i=0;i<4;i++)tone(1700-i*160,.035,.035,'square',620,i*.055);noiseBurst(.2,.035,1800,7200);},
 ranged(){tone(170,.3,.07,'sine',420);for(let i=0;i<3;i++)tone(240+i*70,.06,.045,'sine',150,.04+i*.08);},
 support(){tone(620,.34,.05,'triangle',930);tone(655,.34,.04,'triangle',880,.03);},
 fast(){tone(150,.06,.09,'sine',70);tone(150,.06,.09,'sine',70,.12);},
 armoured(){metallic(0,1.5);tone(210,.18,.04,'triangle',120);}};
const dl450ProceduralPrior=proceduralSfx;proceduralSfx=function(type,id=''){
 if(type==='threat')return DL450_SOUND[id]?.();
 if(type==='reloaded'){metallic(0,1.1);tone(660,.05,.04,'triangle',880,.05);return;}
 if(type==='defence'){const n=id==='broken'?3:id==='critical'?2:1;for(let i=0;i<n;i++){tone(392,.13,.06,'square',311,i*.19);tone(196,.13,.05,'sawtooth',155,i*.19);}return;}
 return dl450ProceduralPrior(type,id);};
let dl450DuckUntil=0;const dl450MixPrior=syncAudioMix;syncAudioMix=function(immediate=false){dl450MixPrior(immediate);const c=dlAudio.ctx;if(!c||c.currentTime>=dl450DuckUntil)return;dlAudio.ambience.gain.setTargetAtTime(audioValue('ambienceVolume')*.45,c.currentTime,.04);dlAudio.music.gain.setTargetAtTime(audioValue('musicVolume')*.45,c.currentTime,.04);};
const DL450_VOICES={campaign:'Mara',north:'Basile',metro:'Jade',air:'Céline',highway:'Lila',water:'Maud',tower:'Samira',dark:'Éloi'};
const DL450_LINES={boss:'contact lourd',sabotage:'saboteur',ranged:'tireur à distance',support:'il excite les autres'};
const DL450_WATCH={wave:null,wound:new Set(),types:new Set(),at:{},last:-9,spoke:-99,reload:0,mag:0,gun:null,wall:1};
function dl450Cue(kind,id,caption){DL450_CUES.sounds.push(kind+':'+id);if(DL450_CUES.sounds.length>60)DL450_CUES.sounds.shift();if(data.settings.sound&&dlAudio.ctx&&kind!=='reloaded')dl450DuckUntil=dlAudio.ctx.currentTime+.7;sfx(kind,id);if(caption&&(data.settings.audioSubtitles||data.settings.readable450))showAudioCaption(caption);}
function dl450Say(text){if(data.settings.storyBarksV28===false||wave.time-DL450_WATCH.spoke<7)return;DL450_WATCH.spoke=wave.time;const line=`${DL450_VOICES[dl450RouteId()]} — « ${text} »`;DL450_CUES.spoken.push(line);if(DL450_CUES.spoken.length>30)DL450_CUES.spoken.shift();notify(line);}
function dl450Watch(){if(phase!=='combat'||!run||!wave)return;const m=DL450_WATCH;
 if(m.wave!==wave)Object.assign(m,{wave,wound:new Set(),types:new Set(),at:{},last:-9,spoke:-99,reload:0,mag:0,gun:null,wall:run.wall/run.wallMax});
 const now=wave.time||0,can=f=>now-m.last>.35&&now-(m.at[f]??-9)>2.2,mark=f=>{m.last=now;m.at[f]=now;};
 for(const z of enemies){if(z.dead){m.wound.delete(z.id);continue;}const f=dl450Family(z.type);if(f==='horde')continue;const w=dl450Windup(z);
  if(w&&!m.wound.has(z.id)){if(can(f)){m.wound.add(z.id);mark(f);const hidden=!targetVisible(z);dl450Cue('threat',f,`${hidden?'BRUIT':w.action} · VOIE ${z.lane===0?'A':'B'}`);}}
  else if(!w)m.wound.delete(z.id);
  if(!m.types.has(z.type)&&targetVisible(z)&&threatOnScreen(z)){m.types.add(z.type);if(can(f)){mark(f);dl450Cue('threat',f,`${dl450Name(z.type)} · VOIE ${z.lane===0?'A':'B'}`);}
   if(DL450_LINES[f])dl450Say(`${dl450Name(z.type)}, voie ${z.lane===0?'A':'B'} : ${DL450_LINES[f]}.`);}}
 const gun=run.activeId,mag=run.weapons[gun]?.mag||0;if(m.gun===gun&&m.reload>0&&!(reload>0)&&mag>m.mag)dl450Cue('reloaded',gun,'CHARGEUR ENGAGÉ');
 if(m.gun!==gun||!(reload>0)||!(m.reload>0))m.mag=mag;m.gun=gun;m.reload=reload;
 const ratio=run.wallMax?run.wall/run.wallMax:0;for(const[limit,id,text]of[[0,'broken','La défense est rompue. Kit, maintenant.'],[.25,'critical','La défense ne tient plus qu’à un quart.'],[.5,'half','La défense est à moitié.']])if(m.wall>limit&&ratio<=limit){dl450Cue('defence',id,`DÉFENSE · ${Math.round(ratio*100)} %`);m.spoke=id==='half'?m.spoke:-99;dl450Say(text);break;}
 m.wall=ratio;}
const dl450CueScene=drawScene;drawScene=function(){const out=dl450CueScene();if(run&&wave&&['combat','paused'].includes(phase)){dl450Watch();const k=v20Perf?.renderScale||1;ctx.save();ctx.setTransform(k,0,0,k,0,0);dl450DrawCues();ctx.restore();}return out;};

// ---- 7. Readability option: larger text, stronger alerts, brackets on every contact ----
function dl450ApplyReadable(){$('shell').classList.toggle('dl450-readable',data.settings.readable450===true);}
const dl450ReadableHUD=updateHUD;updateHUD=function(){const out=dl450ReadableHUD();dl450ApplyReadable();return out;};
const dl450ReadableSettings=showSettings;showSettings=function(origin='menu'){const out=dl450ReadableSettings(origin);if(phase!=='settings'||$('dl450Readable'))return out;const buttons=$('dialogBody').querySelector('.buttons');if(!buttons)return out;
 buttons.insertAdjacentHTML('beforebegin','<section class="settings-panel" id="dl450ReadablePanel"><div class="setting-heading"><span>LISIBILITÉ</span><strong>Petites cibles et alertes</strong></div><label class="switch-row"><input type="checkbox" id="dl450Readable"> Lisibilité renforcée : textes agrandis, alertes contrastées, repères autour de chaque contact, légendes sonores.</label></section>');
 $('dl450Readable').checked=data.settings.readable450===true;$('dl450Readable').onchange=e=>{data.settings.readable450=e.target.checked;dl450ApplyReadable();persist();};return out;};
queueMicrotask(()=>{dl450ApplyReadable();if(window.__DL)window.__DL.bible450={routes:DL450_ROUTES,routeId:dl450RouteId,showRoutes:dl450ShowRoutes,report:dl450Report,cost:dl450WeaponCost,family:dl450Family,families:DL450_FAMILIES,windup:id=>{const z=enemies.find(z=>z.id===id);return z&&dl450Windup(z);},offscreen:dl450OffscreenThreats,threats:()=>visibleThreats(),cues:()=>({...DL450_CUES,sounds:[...DL450_CUES.sounds],spoken:[...DL450_CUES.spoken]})};});
