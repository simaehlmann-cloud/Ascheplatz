
'use strict';
const tr=window.tr||((s)=>s);
// A goal against whoever holds this device. Two players on one device share the joy.
const conceded=team=>g.cfg.online?team!==g.cfg.online.me:!!team&&!g.cfg.versus;
const sfx=(k,at)=>{
 if(g&&['post','glove','miss'].includes(k))g.nearMiss=g.elapsed+.75;
 if(g&&['glove','catch','link','triple','bank','post','power','trick'].includes(k))g.applause=g.elapsed+1.6;
 window.SFX?.play(k,g?{pan:heard(at||g.ball),field:g.cfg.field,team:k==='goal'&&g.cinematic?conceded(g.cinematic.team)?1:0:undefined}:{});if(g)feel(k);
};
// Left or right on the screen, for the ear.
function heard(p){return p?((g.chase?p.y-309:p.x-500)/(g.chase?330:620))*.6:0}
// Vibration only for what the thumb should feel: own contacts and big moments.
const thumbs={shot:'light',trick:'light',tackle:'medium',slide:'light',crash:'heavy',power:'heavy',boom:'heavy'};
function feel(k){
 const big={goal:g.cinematic&&conceded(g.cinematic.team)?'heavy':'success',post:'heavy',glove:'medium',final:'medium'}[k];
 const p=g.cfg.online?duoPlayer(g.cfg.online.me):getActive(),b=g.ball;
 const kind=big||p&&b&&hypot(p.x-b.x,p.y-b.y)<60&&thumbs[k];
 if(kind)window.Haptics?.play(kind);
}
const $=id=>document.getElementById(id), clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), rnd=()=>playing&&g?.net?g.net.rand():Math.random();
// Two devices play one match online by computing it side by side. These may
// differ in the last digit between iOS versions, so that digit is dropped.
let alike=false;
const near32=fn=>(a,b)=>{const v=fn(a,b);return alike?Math.fround(v):v};
const sin=near32(Math.sin),cos=near32(Math.cos),exp=near32(Math.exp),atan2=near32(Math.atan2),pow=near32(Math.pow);
const hypot=(x,y=0,z=0)=>Math.sqrt(x*x+y*y+z*z);
const FIELDS={grass:{name:'Rasen',desc:'Klassisch · Auslinie',color:'#518b47',roll:115,wall:0,slide:.65,bounce:.45,size:[1680,960]},hall:{name:'Halle',desc:'Schnell · Bande',color:'#2a63c8',roll:55,wall:.87,slide:.78,bounce:.68,size:[1316,752]},cage:{name:'Bolzplatz-Käfig',desc:'Zaun · Bande',color:'#566b70',roll:78,wall:.77,slide:.85,bounce:.56,size:[1120,640]},ash:{name:'Ascheplatz',desc:'Staub · Grätschfolgen',color:'#a66c49',roll:155,wall:0,slide:2.6,bounce:.30,size:[1540,880]}};
const ATTR=['Schnelligkeit','Schusskraft','Zweikampf','Übersicht','Tricks'], POINTS=50, DRILLS=[{id:'slalom',name:'Slalom',note:'2 Läufe durch 8 Hütchen',attr:0,goal:16,sec:34},{id:'penalty',name:'Elfmeterschießen',note:'3 Treffer gegen den Torwart',attr:1,goal:3,sec:60},{id:'shot',name:'Torschuss',note:'3 Treffer aus dem Lauf',attr:1,goal:3,sec:55},{id:'tricks',name:'Tricks üben',note:'Drei Aufgaben am rechten Stick',attr:4,goal:3,sec:70},{id:'tackle',name:'Balleroberung',note:'2 Grätschen + 2 Rempler',attr:2,goal:4,sec:55},{id:'free',name:'Freistoß',note:'2 Tore durch die Lücke',attr:3,goal:2,sec:55},{id:'aerial',name:'Flankenschule',note:'Vier Abschlüsse im Flug',attr:1,goal:4,sec:75}];
const ROSTER=[{name:'Mika',style:'Sprinter',s:[65,49,45,51,59],skin:'#ab765a',look:{face:'3'}},{name:'Lina',style:'Technikerin',s:[56,48,53,70,72],skin:'#dfab86',look:{face:'4'}},{name:'Sam',style:'Abwehr',s:[48,53,73,55,48],skin:'#8e5a3d',look:{face:'5'}},{name:'Jo',style:'Torjäger',s:[55,73,49,49,55],skin:'#e3ae82',look:{face:'2'}},{name:'Kim',style:'Allrounder',s:[58,58,58,58,58],skin:'#c58b67',look:{face:'8'}}];
// The street tour has its own save. Rival IDs are stable indices, never display names.
const boroughs=[
 {name:'Aschehof',color:'#ff944a',field:'ash',weather:'clear',rule:'classic',special:'flickfire',kit:'copper',cost:50},
 {name:'Hafenring',color:'#5dece1',field:'cage',weather:'rain',rule:'battle',special:'switchback',kit:'tide',cost:90},
 {name:'Neonpark',color:'#ec8aff',field:'hall',weather:'clear',rule:'keepers',special:'orbit',kit:'nova',cost:140}
];
const moves35=['chop','rainbow','hook','hocus','heel','sombrero','reverse'];
const rivalList=['Kaya','Bo','Juri','Pia','Enes','Mo','Roxy','Luc','Nia','Otis','Vega','Cleo','Ali','Keno','Mai','Remy','Rafa','Lex','Rio','Vale','Nova'].map((name,id)=>{
 const zone=Math.floor(id/7),seed=id%7,kind=(id+zone)%3,boss=seed===6;
 const skin=['#9d573c','#f0b37f','#5b382d','#bc7957','#e8a678'][id%5];
 const base=46+6*zone+Math.floor(seed*1.6);
 const look={skin,face:String((id*3+1)%10),shirt:['#f55341','#9f47f3','#ffa53a','#ec446b','#1487a7'][id%5],
  cut:['zopf','locken','iro','dutt','afro','buzz','zoepfe','sweep'][id%8],
  appearance:id%3===0?'Mädchen / Frau':'Neutral',hair:['#1b1423','#ffe095','#5b261c','#44234c'][id%4],
  body:kind===2?'Kräftig':kind===0?'Schlank':'Durchschnittlich',hat:id%5===1?'reverse':'none',neck:boss?'gold':'none'};
 return {name,id,skin,zone,kind,boss,look,style:['Sprinter','Techniker','Torjäger'][kind],
  move:boss?boroughs[zone].special:moves35[(id+zone)%7],
  s:[base+(kind===0?13:2),base+(kind===2?13:1),base+seed,base+zone*3,base+(kind===1?13:0)]};
});
const regularRoster=ROSTER.length;
ROSTER.push(...rivalList);
function streetRival(id){return Number.isInteger(id)?rivalList[id]:null}
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const superNames={banana:'BANANE',thunder:'DONNERSCHLAG',fire:'FEUERHAMMER',flash:'BLITZSCHUSS',tornado:'TORNADO',meteor:'METEOR',quake:'ERDBEBEN',phantom:'PHANTOM'};
// Clubs for 3+1. Style: 0 presses, 1 passes, 2 waits for the counter. The bias
// follows ATTR. Only the captain takes the super shot, once the team is warm.
const clubs=[
 {name:'Westend 09',star:'Rocco',cut:'iro',style:0,trait:'heft',super:'thunder',shirt:'#a31f2b',bias:[-3,1,8,-3,-4],note:'Hart im Zweikampf'},
 {name:'Kiez-Kicker',star:'Minna',cut:'zopf',style:1,trait:'short',super:'banana',shirt:'#ff8f1f',bias:[0,-2,-3,9,2],note:'Schnelle Doppelpässe'},
 {name:'Park Rangers',star:'Jamal',cut:'buzz',style:2,trait:'fast',super:'flash',shirt:'#238a4c',bias:[8,0,-1,0,-2],note:'Lauert auf Konter'},
 {name:'Hallenfreunde',star:'Ilse',cut:'zoepfe',style:1,trait:'skill',super:'tornado',shirt:'#6f3fd0',bias:[0,-2,-2,4,8],note:'Trickst auf engem Raum'},
 {name:'Nordkurve',star:'Hauke',cut:'sweep',style:0,trait:'heft',super:'fire',shirt:'#1d2230',bias:[-1,5,6,-3,-4],note:'Presst über den ganzen Platz'},
 {name:'Käfig Crew',star:'Zoe',cut:'afro',style:2,trait:'skill',super:'quake',shirt:'#14a9bd',bias:[4,0,-1,-1,7],note:'Kontert mit Tricks'},
 {name:'Asche United',star:'Bruno',cut:'locken',style:0,trait:'long',super:'meteor',shirt:'#e0b321',bias:[-2,8,4,0,-3],note:'Schießt aus jeder Lage'},
 {name:'Stadt Füchse',star:'Fee',cut:'dutt',style:2,trait:'fast',super:'phantom',shirt:'#f05a28',bias:[8,1,-2,2,2],note:'Blitzschnell nach Ballgewinn'},
 {name:'Straßen-Elite',star:'Samir',cut:'iro',style:1,trait:'skill',super:'fire',shirt:'#f3f1ea',bias:[3,3,2,4,4],note:'Kann alles, zeigt alles'}
];
function clubLook(c,i,ownShirt){
 const k=clubs.indexOf(c),rgb=h=>[1,3,5].map(j=>parseInt(h.slice(j,j+2),16)||0);
 const apart=(a,b)=>hypot(...rgb(a).map((v,j)=>v-rgb(b)[j]));
 // Never two similar kits on one pitch.
 const kit=apart(c.shirt,ownShirt)>=120?c.shirt:['#f4f2ea','#1b2030'].sort((a,b)=>apart(b,ownShirt)-apart(a,ownShirt))[0];
 return {skin:['#9d573c','#f0b37f','#5b382d','#bc7957','#e8a678'][(k*2+i*3)%5],face:String((k+i*3+1)%10),shirt:kit,
  hair:['#1b1423','#e9c46a','#5b261c','#44234c','#2b1b14'][(k+i*2)%5],
  cut:i?['zopf','locken','iro','dutt','afro','buzz','zoepfe','sweep'][(k*3+i*5)%8]:c.cut,
  appearance:['Minna','Ilse','Zoe','Fee'].includes(c.star)===(i%2===0)?'Mädchen / Frau':'Neutral',
  body:c.trait==='heft'&&i<2?'Kräftig':c.trait==='fast'?'Schlank':'Durchschnittlich',
  hat:c.name==='Käfig Crew'&&i===1?'reverse':'none',neck:i===0?'gold':'none'};
}
// The story of the neighbourhood. Speakers: -1 is the player, 21 the captain of
// the Straßen-Elite, everyone else is a rival ID. A chapter is won on the pitch.
const chapters=[
 {zone:0,who:6,title:'Das alte Vereinsheim',goal:'Besiege Kaya auf dem Aschehof.',rival:0,coins:15,
  before:[[6,'Du bist neu hier, oder? Siehst du das Haus hinter dem Tor? Das war mal unser Vereinsheim.'],
   [6,'Keno, Nova und ich. Drei Sommer lang hat uns keiner geschlagen. Dann gab es Streit, und jeder ist in sein Viertel verschwunden.'],
   [6,'Jetzt will die Straßen-Elite den Platz haben. Aus dem Haus soll ein Parkdeck werden.'],
   [-1,'Dann holen wir die beiden zurück.'],[6,'Langsam. Kaya da drüben hat seit Monaten nicht verloren. Fang damit an.']],
  after:[[6,'Kaya guckt immer noch auf den Boden. Nicht schlecht.'],[6,'Aber ein Sieg macht noch keine Mannschaft.']]},
 {zone:0,who:6,title:'Mut zählt',goal:'Gewinne gegen Enes mit mindestens zwei gelungenen Tricks.',rival:4,coins:20,ok:g=>g.tricks>=2,
  before:[[6,'Früher standen hier abends hundert Leute am Zaun. Weißt du, warum?'],[-1,'Weil ihr gewonnen habt?'],
   [6,'Weil wir uns was getraut haben. Zeig Enes zwei Tricks. Und dann mach das Tor.']],
  after:[[6,'Hast du die Kinder am Zaun gehört? Das war lange weg.'],[6,'Gut. Dann jetzt wir zwei.']]},
 {zone:0,who:6,title:'Roxy macht Ernst',goal:'Besiege Roxy.',rival:6,coins:30,
  before:[[6,'Ich habe den Schlüssel zum Vereinsheim. Den bekommt niemand geschenkt.'],[-1,'Und wenn ich gewinne?'],
   [6,'Dann schließe ich auf. Und dann reden wir über Keno.']],
  after:[[6,'Hier. Der Schlüssel. Drinnen ist alles voll Staub, aber unser Tisch steht noch.'],
   [6,'Keno spielt unten am Hafenring. Sag, dass ich dich schicke. Oder sag es lieber nicht.']]},
 {zone:1,who:13,title:'Keno will nicht reden',goal:'Gewinne den Street Battle gegen Luc.',rival:7,coins:30,
  before:[[13,'Roxy schickt dich, stimmt’s? Dann richte aus: Ich bin fertig mit dem Verein.'],
   [13,'Letztes Finale, letzter Elfmeter. Ich habe ihn verschossen. Keiner hat ein Wort gesagt. Das war schlimmer als jedes Gebrüll.'],
   [-1,'Dann red jetzt. Ich höre zu.'],[13,'Hier redet man mit dem Ball. Luc wartet schon.']],
  after:[[13,'Du spielst wie Roxy damals. Stur geradeaus.'],[-1,'War das ein Lob?'],[13,'Vielleicht.']]},
 {zone:1,who:13,title:'Der letzte Elfmeter',goal:'Verwandle drei Elfmeter in 60 Sekunden.',drill:'penalty',coins:35,
  before:[[13,'Seit dem Finale habe ich keinen Elfmeter mehr geschossen.'],[-1,'Dann schießen wir jetzt. Ich fange an.'],
   [13,'Drei Stück müssen rein. Bei weniger gehe ich nach Hause.']],
  after:[[13,'Drei Stück. Und der Ball fliegt immer noch geradeaus.'],[13,'Gib mal her. … Drin. Hast du das gesehen? Drin!']]},
 {zone:1,who:13,title:'Keno taut auf',goal:'Besiege Keno im Street Battle.',rival:13,coins:40,
  before:[[13,'Eine Sache noch, bevor ich mitkomme.'],[-1,'Du willst gegen mich spielen.'],[13,'Ich will gegen dich verlieren. Aber das musst du schaffen.']],
  after:[[13,'Das Foto hier hatte ich all die Jahre in der Tasche. Wir drei, vor dem Haus. Häng es wieder auf.'],
   [13,'Nova findest du im Neonpark. Da, wo es am lautesten ist.']]},
 {zone:2,who:20,title:'Lichter im Neonpark',goal:'Gewinne das 1+1 gegen Rafa.',rival:16,coins:40,
  before:[[20,'Autogramme gibt es später. … Moment. Du kommst vom Aschehof?'],
   [20,'Mich hat damals ein großer Verein angerufen. Ich bin noch in der Nacht gefahren. Ohne Tschüss zu sagen.'],
   [-1,'Roxy hat euren Tisch behalten. Drei Stühle.'],[20,'… Drei? Spiel erst mal gegen Rafa. Ich muss kurz nachdenken.']],
  after:[[20,'Drei Stühle. Dabei habe ich nicht mal angerufen.'],[-1,'Ruf jetzt an.'],[20,'Noch nicht.']]},
 {zone:2,who:20,title:'Dichthalten',goal:'Gewinne gegen Vale mit höchstens einem Gegentor.',rival:19,coins:45,ok:g=>g.score[1]<=1,
  before:[[20,'Im großen Stadion habe ich vor allem auf der Bank gesessen. Weißt du, was ich da gelernt habe?'],[-1,'Geduld?'],
   [20,'Verteidigen. Halte Vale bei höchstens einem Tor. Dann glaube ich dir, dass ihr das Haus halten könnt.']],
  after:[[20,'Ein Haus hält man genauso wie ein Ergebnis. Zusammen.']]},
 {zone:2,who:20,title:'Nova kommt heim',goal:'Besiege Nova im 1+1.',rival:20,coins:50,
  before:[[20,'Wenn ich zurückkomme, dann nicht als Star.'],[-1,'Sondern?'],[20,'Als jemand, der auf Asche verlieren kann. Los, zeig es mir.']],
  after:[[20,'Schürfwunde am Knie. Die erste seit sechs Jahren. Herrlich.'],
   [20,'Den Ball vom letzten Finale habe ich noch. Er gehört ins Vereinsheim. Fahren wir.']]},
 {zone:0,who:6,cast:[6,13,20,21],title:'Unser Platz',goal:'Gewinnt zu viert das 3+1 gegen die Straßen-Elite.',team:[6,13,20],coins:150,
  before:[[21,'Süß. Ein Klassentreffen. Morgen früh kommt der Bagger.'],[6,'Ein Spiel, Samir. Wenn wir gewinnen, bleibt das Haus stehen.'],
   [21,'Ihr habt seit Jahren nicht zusammen gespielt.'],[13,'Stimmt. Diesmal schieße ich den Elfmeter.'],[20,'Und ich gehe ins Tor. Weglaufen kann ich da nicht.'],
   [-1,'Roxy, Keno, Nova. Raus auf die Asche.']],
  after:[[21,'… Das Parkdeck bauen wir woanders. Gutes Spiel.'],[13,'Hört ihr das? Der ganze Zaun ist voll.'],[20,'Ich habe die Stühle gezählt, Roxy. Es sind vier.'],
   [6,'Natürlich sind es vier. Der ist für dich. Willkommen im Verein.']]}
];
const elite=()=>clubs.find(c=>c.name==='Straßen-Elite');
const castName=id=>id===-1?state.player.name:id===21?elite().star:rivalList[id].name;
const castLook=id=>id===-1?targetLook('own'):id===21?clubLook(elite(),0,state.player.shirt):rivalList[id].look;
// What the player sprayed: strokes of [colour, width, x, y, x, y …] on 640 × 256.
const sprayColors=['#fff3d0','#ff5a3c','#ffc42e','#38e0b8','#3fa9ff','#c77bff','#ff6fb5','#0b1428'],sprayWidths=[8,18,34];
function restoreArt(raw){
 if(!Array.isArray(raw))return [];
 let points=0;const out=[];
 for(const s of raw.slice(0,80)){
  if(!Array.isArray(s)||s.length<4||s.length%2||s.length>402||!s.every(v=>Number.isInteger(v)&&v>=0&&v<=640)||!sprayColors[s[0]]||!sprayWidths[s[1]])continue;
  points+=s.length/2-1;if(points>2400)break;
  out.push(s.slice());
 }
 return out;
}
function paintArt(canvas,art){
 canvas.width=640;canvas.height=256;
 const c=canvas.getContext('2d');c.fillStyle='#17294a';c.fillRect(0,0,640,256);
 for(let y=0;y<8;y++)for(let x=-1;x<9;x++){c.fillStyle=(x*3+y*5)%4?'#1d3459':'#223c66';c.fillRect(x*80+(y%2?40:0)+1,y*32+1,77,29)}
 c.lineCap=c.lineJoin='round';
 for(const [col,wide,...p] of art){
  const w=sprayWidths[wide];c.strokeStyle=c.fillStyle=sprayColors[col];
  const path=()=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(p.length===2)c.lineTo(p[0]+.1,p[1]);c.stroke()};
  c.globalAlpha=.16;c.lineWidth=w*1.75;path();c.globalAlpha=.3;c.lineWidth=w*1.3;path();c.globalAlpha=1;c.lineWidth=w;path();
  // Thick paint runs a little before it dries.
  if(wide){c.lineWidth=w*.17;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[0],p[1]+w*.6+(p[0]*7+p[1]*3)%26);c.stroke()}
 }
 return canvas;
}
// The wall in the district and by the pitch: an own picture, or a big crew
// name as long as there is none. The badge is always on it.
const badgeShapes=[
 [[.15,-1],[-.55,.15],[-.05,.15],[-.2,1],[.6,-.25],[.1,-.25],[.45,-1]],
 [...Array(10)].map((_,i)=>{const a=-Math.PI/2+i*Math.PI/5,q=i%2?.43:1;return [cos(a)*q,sin(a)*q]}),
 [[0,-1],[.72,0],[0,1],[-.72,0]],
 [...Array(8)].map((_,i)=>{const a=-Math.PI/2+i*Math.PI/4,q=i%2?.3:1;return [cos(a)*q,sin(a)*q]})
];
function paintWall(canvas,art,badge,color){
 paintArt(canvas,art);
 const c=canvas.getContext('2d');
 const sign=(x,y,size)=>{
  for(const [d,fill] of [[size*.16,'#030915'],[size*.07,'#fb643a'],[0,color]]){
   c.beginPath();badgeShapes[badge].forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](x+a*size+d,y+b*size+d));c.closePath();
   c.lineJoin='round';c.lineWidth=size*.12;c.strokeStyle='#030915';c.stroke();c.fillStyle=fill;c.fill();
  }
 };
 if(art.length){sign(582,198,38);return canvas}
 c.save();c.translate(320,136);c.transform(1,-.05,-.18,1,0,0);c.textAlign='center';c.font='italic 1000 128px system-ui';
 for(const [d,fill] of [[11,'#030915'],[5,'#fb643a'],[0,color]]){c.fillStyle=fill;c.fillText('KIEZ',d,42+d)}
 c.restore();sign(74,140,52);sign(566,116,52);
 return canvas;
}
function restoreStreet(raw){
 const nonneg=x=>Number.isSafeInteger(x)&&x>=0?Math.min(x,999999):0;
 const ids=(list,max)=>Array.isArray(list)?[...new Set(list.filter(i=>Number.isInteger(i)&&i>=0&&i<max))]:[];
 const beaten=ids(raw?.beaten,21);
 const st={beaten,crew:ids(raw?.crew,21).filter(i=>beaten.includes(i)),
  coins:nonneg(raw?.coins),rep:nonneg(raw?.rep),zone:Math.min(2,nonneg(raw?.zone)),cups:ids(raw?.cups,3),
  shop:ids(raw?.shop,6),hidden:ids(raw?.hidden,3),records:Array.from({length:3},(_,i)=>nonneg(raw?.records?.[i])),tour:null};
 st.build=ids(raw?.build,5);st.shoes=[...new Set([0,...ids(raw?.shoes,4)])];
 st.shoe=st.shoes.includes(raw?.shoe)?raw.shoe:0;st.badge=Math.min(3,nonneg(raw?.badge));
 for(const k of ['games','victories','goals','actions','progress'])st[k]=nonneg(raw?.[k]);
 st.targets=Math.min(5,nonneg(raw?.targets));st.task=Math.min(6,nonneg(raw?.task));st.lastRival=streetRival(raw?.lastRival)?raw.lastRival:-1;
 st.story=Math.min(chapters.length,nonneg(raw?.story));st.told=Math.min(st.story,nonneg(raw?.told));st.art=restoreArt(raw?.art);
 st.wins=rivalList.map(r=>Math.max(Number(beaten.includes(r.id)),nonneg(raw?.wins?.[r.id])));
 st.album=Array.isArray(raw?.album)?raw.album.filter(a=>a&&own(FIELDS,a.field)&&Array.isArray(a.score)&&a.score.length===2)
  .slice(0,5).map(a=>({field:a.field,rival:streetRival(a.rival)?a.rival:-1,score:a.score.map(nonneg),tricks:nonneg(a.tricks),air:a.air===true})):[];
 const c=raw?.tour;
 if(c&&Number.isInteger(c.zone)&&boroughs[c.zone]&&Number.isInteger(c.round)&&c.round>=0&&c.round<3&&
  Array.isArray(c.draw)&&c.draw[0]===-1&&c.draw.length===(8>>c.round)&&
  new Set(c.draw).size===c.draw.length&&c.draw.slice(1).every(i=>streetRival(i)?.zone===c.zone)&&
  Array.isArray(c.results)&&c.results.length===c.round&&c.results.every((a,k)=>Array.isArray(a)&&a.length===(4>>k)&&a.every(m=>
   Array.isArray(m)&&m.length===4&&(m[0]===-1||streetRival(m[0])?.zone===c.zone)&&streetRival(m[1])?.zone===c.zone&&m.slice(2).every(v=>Number.isInteger(v)&&v>=0&&v<10000))))
  st.tour={zone:c.zone,round:c.round,draw:c.draw,results:c.results};
 if(!zoneOpen(st,st.zone))st.zone=0;
 if(st.tour&&!zoneOpen(st,st.tour.zone))st.tour=null;
 return st;
}
// What a locked district still needs, as open or ticked conditions.
function zoneNeeds(st,i){
 const need=i*30;
 return [(st.cups.includes(i-1)?'✓ ':'○ ')+tr('Pokal')+' '+boroughs[i-1].name,(st.rep>=need?'✓ ':'○ ')+Math.min(st.rep,need)+' / '+need+' '+tr('Ruf')];
}
function zoneOpen(st,i){return i===0||st.cups.includes(i-1)&&st.rep>=i*30}
function streetName(i){return i===-1?state.player.name:rivalList[i].name}
function beginCup(zone){
 const st=state.street;
 if(st.tour||!boroughs[zone]||!zoneOpen(st,zone))return false;
 // The reigning champion is top seed in the other half of the draw.
 st.tour={zone,round:0,draw:[-1,...[0,1,2,3,4,5,6].map(i=>zone*7+i)],results:[]};
 save();return true;
}
function advanceCup(a,b){
 const s=state.street,c=s.tour;
 if(!c||a===b)return;
 const results=[[-1,c.draw[1],a,b]],next=[a>b?-1:c.draw[1]];
 for(let i=2;i<c.draw.length;i+=2){
  const x=c.draw[i],y=c.draw[i+1];
  const winner=rivalList[y].boss||rnd()<.63?y:x;
  const n=1+Math.floor(rnd()*3),lead=1+Math.floor(rnd()*2);
  results.push([x,y,n+(winner===x?lead:0),n+(winner===y?lead:0)]);next.push(winner);
 }
 c.results.push(results);c.draw=next;c.round++;
 if(a<b||next.length===1){
  const win=a>b;
  if(win&&!s.cups.includes(c.zone))s.cups.push(c.zone);
  s.tour=null;
  return {win,zone:c.zone,results:c.results};
 }
}
function settleStreet(){
 const st=state.street,{cfg,score,street}=g,win=score[0]>score[1],r=streetRival(cfg.rival);
 let coins=0,rep=0;
 if(!isDuel()||cfg.versus)return '';
 if(win){
  coins=10;
  if(r){
   const first=!st.beaten.includes(r.id);
   if(first)st.beaten.push(r.id);
   coins+=first?20:5;rep+=first?10:2;
  }
 }
 if(cfg.tour&&st.tour?.draw[1]===cfg.rival){
  if(win)rep+=10;
  g.podium=advanceCup(...score);
  if(g.podium?.win){coins+=60;rep+=15;g.applause=g.elapsed+3}
 }
 if(r){
  const zone=r.zone;
  st.records[zone]=Math.max(st.records[zone],g.tricks);
  if(cfg.secret&&win&&g.tricks>=3&&!st.hidden.includes(zone)){
   st.hidden.push(zone);coins+=45;rep+=10;g.secretDone=true;
  }
 }
 st.coins=Math.min(999999,st.coins+coins);st.rep=Math.min(999999,st.rep+rep);
 save();
 const tally=['battle','freestyle'].includes(cfg.duelMode)?' · '+tr('Tore')+' '+street.goals.join(' : '):'';
 return tally+(coins?' · +'+coins+' '+tr('Münzen'):'')+(rep?' · +'+rep+' '+tr('Ruf'):'');
}
function signRival(id,slot){
 const st=state.street,r=streetRival(id);
 if(!r||!st.beaten.includes(id)||r.boss&&!st.cups.includes(r.zone)&&st.wins[id]<2&&!st.crew.includes(id)||![0,1,2].includes(slot))return false;
 const index=regularRoster+id,old=state.roster.indexOf(index);
 if(old>=0)state.roster[old]=state.roster[slot];
 state.roster[slot]=index;
 if(!st.crew.includes(id))st.crew.push(id);
 save();return true;
}
const market=[
 ['Kupfer','style','copper',50],['Flutlicht','style','tide',90],['Supernova','style','nova',140],
 ['Flammen-Cap','hat','flame',35],['Eiskette','neck','ice',55],['Neonmütze','hat','neon',70]
];
function wear(i){
 const item=market[i],st=state.street;
 if(!item)return false;
 const [,slot,id,price]=item;
 if(!st.shop.includes(i)){
  if(st.coins<price)return false;
  st.coins-=price;st.shop.push(i);
 }
 state.player[slot]=id;save();return true;
}

const makeCareer=()=>({league:3,season:1,day:0,rows:[],done:false,champions:0});
// Goals that outlast a match. Three medals each, counted from what really happened on the pitch.
const ladders=[
 ['wins','Siegertyp','Spiele gewinnen',[1,25,100]],['goals','Torfabrik','Tore schießen',[10,100,500]],
 ['tricks','Ballzauberer','Tricks schaffen',[25,250,1000]],['beauty','Artist','Spiele mit Fallrückziehertor',[1,5,25]],
 ['clean','Betonmischer','3+1 ohne Gegentor gewinnen',[1,10,40]],['comeback','Nie aufgeben','Nach Rückstand gewinnen',[1,5,20]],
 ['streak','Lauf','Siege in Folge',[3,6,12]],['steals','Balldieb','Bälle erobern',[25,200,800]],
 ['saves','Katze','Paraden deiner Torhüter',[10,80,300]],['assists','Auge für den Mitspieler','Tore vorbereiten',[5,50,200]],
 ['rain','Schlechtwetterheld','Bei Regen gewinnen',[1,10,30]],['pro','Große Bühne','Gegen Profi oder Weltklasse gewinnen',[1,10,50]],
 ['grounds','Überall zu Hause','Auf verschiedenen Plätzen gewinnen',[2,3,4]],['drills','Trainingsfleiß','Übungen abschließen',[3,20,60]],
 ['story','Kiezlegende','Kapitel der Geschichte',[3,6,10]],['cups','King of the Kiez','Pokale gewinnen',[1,2,3]],
 ['days','Stammgast','Tagesaufgaben schaffen',[3,10,30]]
];
const medalPay=[10,25,60],medalNames=['Bronze','Silber','Gold'];
const counted=['beauty','clean','comeback','steals','saves','assists','rain','pro','drills','days'];
// The last entry marks tasks that need the full version.
const dailies=[
 ['Schieße 5 Tore',5,m=>m.goals],['Gewinne 2 Spiele',2,m=>m.won],['Schaffe 12 Tricks',12,m=>m.tricks],
 ['Gewinne ein 1 gegen 1',1,m=>m.won&&m.mode==='duel',true],['Erobere 10 Bälle',10,m=>m.steals],
 ['Gewinne mit 3 Toren Abstand',1,m=>m.won&&m.goals-m.against>2],['Gewinne auf Asche',1,m=>m.won&&m.field==='ash',true],
 ['Halte 6 Schüsse',6,m=>m.saves],['Bereite 3 Tore vor',3,m=>m.assists],['Gewinne ein 1+1 mit Torhütern',1,m=>m.won&&m.mode==='keepers',true],
 ['Gewinne bei Regen',1,m=>m.won&&m.rain],['Schließe 2 Übungen ab',2,m=>m.drill],['Gewinne im Käfig',1,m=>m.won&&m.field==='cage',true],
 ['Gewinne ohne Gegentor',1,m=>m.won&&!m.against]
];
const today=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
function restoreGoals(raw){
 const num=x=>Number.isSafeInteger(x)&&x>=0?Math.min(x,999999):0;
 const n={};for(const k of counted)n[k]=num(raw?.n?.[k]);
 const paid={};for(const [k] of ladders)paid[k]=Math.min(3,num(raw?.paid?.[k]));
 const fast=Number(raw?.best?.fast);
 return {n,paid,grounds:Array.isArray(raw?.grounds)?[...new Set(raw.grounds.filter(f=>typeof f==='string'&&own(FIELDS,f)))]:[],
  run:num(raw?.run),best:{run:num(raw?.best?.run),goals:num(raw?.best?.goals),margin:num(raw?.best?.margin),tricks:num(raw?.best?.tricks),fast:fast>0&&fast<999?fast:0},
  day:num(raw?.day),task:Math.min(dailies.length-1,num(raw?.task)),progress:num(raw?.progress),done:raw?.done===true,last:num(raw?.last),chain:num(raw?.chain)};
}
const defaults=()=>({guided:false,goals:restoreGoals(),unlock:false,nativeFull:false,trials:{},player:{style:'original',hat:'none',neck:'none',ears:'none',face:'0',name:'Alex',type:'Erwachsen',appearance:'Neutral',body:'Durchschnittlich',skin:'#bd875e',hair:'#39231b',cut:'sweep',shirt:'#d4fc61',role:'Allrounder',alloc:[10,10,10,10,10],trained:[0,0,0,0,0]},roster:[0,1,2],rosterTrained:ROSTER.map(()=>ATTR.map(()=>0)),trainingRecords:{},online:{n:0,w:0,d:0,l:0,on:false},street:restoreStreet(),career:makeCareer(),stars:0,settings:{club:'random',duelMode:'classic',prizeMove:'off',weather:'clear',signature:'role',switching:'assisted',tempo:'street',format:'team',field:'grass',difficulty:1,seconds:90,control:'simple',duoHands:'00',hand:'left',size:'normal',view:'goal',line:'off',aim:'on',tactic:'balanced',formation:'triangle'}});
function cleanRecords(raw){const out={};for(const target of ['own',...ROSTER.map((_,i)=>String(i))])for(const d of DRILLS){const k=target+':'+d.id,m=raw?.[k];if(m&&Number.isFinite(m.best)&&m.best>=0&&m.best<=d.sec&&Number.isSafeInteger(m.passes)&&m.passes>0)out[k]={best:m.best,passes:m.passes}}return out}
// Two generations: the live save and the state at the start of the last session.
// An unreadable save is set aside, never silently replaced by defaults.
const SAVE='ascheplatz-v1',LAST_SAVE=SAVE+'-vorher',BAD_SAVE=SAVE+'-defekt';
let storageOK=true,hadLocal=false;
function keep(key,text){try{localStorage.setItem(key,text);return true}catch{return false}}
function load(){
 hadLocal=false;
 for(const key of [SAVE,LAST_SAVE]){
  let text=null;
  try{text=localStorage.getItem(key)}catch{}
  if(!text)continue;
  try{
   const restored=readSave(text);
   hadLocal=true;if(key===SAVE)keep(LAST_SAVE,text);
   return restored;
  }catch{if(key===SAVE)keep(BAD_SAVE,text)}
 }
 return defaults();
}
function readSave(text){const d=defaults(),raw=JSON.parse(text);
 if(!raw||typeof raw!=='object'||!raw.player||typeof raw.player!=='object')throw new Error('Spielstand unlesbar');
 const p={...raw.player};for(const [k,v] of Object.entries(d.player))if(typeof v==='string'&&typeof p[k]!=='string')p[k]=v;if(!/^#[0-9a-f]{6}$/i.test(p.shirt))p.shirt=d.player.shirt;const alloc=Array.isArray(p.alloc)&&p.alloc.length===4?[...p.alloc,10]:p.alloc;const trained=Array.isArray(p.trained)&&p.trained.length===4?[...p.trained,0]:p.trained;const street=restoreStreet(raw.street);return {...d,street,online:{...Object.fromEntries(['n','w','d','l'].map(k=>[k,clamp(Math.floor(Number(raw.online?.[k])||0),0,99999)])),on:raw.online?.on===true},guided:raw.guided===true||street.games>0,goals:restoreGoals(raw.goals),courseBest:Number.isFinite(raw.courseBest)&&raw.courseBest>0?raw.courseBest:null,stars:clamp(Math.floor(Number(raw.stars)||0),0,9999),unlock:raw.unlock===true,nativeFull:raw.nativeFull===true,trials:raw.trials&&typeof raw.trials==='object'?raw.trials:{},player:{...d.player,...p,alloc:Array.isArray(alloc)&&alloc.length===ATTR.length&&alloc.every(n=>Number.isInteger(n)&&n>=0&&n<=25)&&alloc.reduce((a,b)=>a+b,0)<=POINTS?alloc:d.player.alloc,trained:Array.isArray(trained)&&trained.length===ATTR.length?trained.map(n=>clamp(Number(n)||0,0,55)):d.player.trained},roster:Array.isArray(raw.roster)&&raw.roster.length===3&&raw.roster.every(n=>Number.isInteger(n)&&n>=0&&n<ROSTER.length&&(n<regularRoster||street.crew.includes(n-regularRoster)))&&new Set(raw.roster).size===3?raw.roster:d.roster,rosterTrained:d.rosterTrained.map((row,i)=>Array.isArray(raw.rosterTrained?.[i])&&raw.rosterTrained[i].length===ATTR.length?row.map((_,j)=>clamp(Math.floor(Number(raw.rosterTrained[i][j])||0),0,55)):row),trainingRecords:cleanRecords(raw.trainingRecords),career:{...d.career,...raw.career},settings:{...d.settings,...raw.settings}}}
let state=load();const nativeMode=()=>!!(window.cordova&&window.cordova.platformId&&window.cordova.platformId!=='browser');
// Only the GitHub test package carries this mark (see ci.yml). The repository,
// the iOS build and every store package go without it.
const testPackage=()=>window.cordova?.platformId==='android'&&!!document.querySelector?.('meta[name="test-package"]');
const isFull=()=>nativeMode()?state.nativeFull||testPackage():state.unlock;function save(){try{localStorage.setItem(SAVE,JSON.stringify(state));window.AppPlatform?.saved?.();return true}catch(e){storageOK=false;return false}}
const strength=()=>state.player.alloc.map((x,i)=>clamp(40+x+state.player.trained[i],40,95));
const trainedStrength=i=>ROSTER[i].s.map((v,j)=>clamp(v+state.rosterTrained[i][j],40,95));
const targetValid=id=>id==='own'||state.roster.includes(Number(id))&&String(Number(id))===id;
const targetStats=id=>id==='own'?strength():trainedStrength(Number(id));
const targetName=id=>id==='own'?state.player.name:ROSTER[Number(id)].name;
const targetLook=id=>id==='own'?{kicks:state.street.shoe,style:state.player.style,role:state.player.role,hat:state.player.hat,neck:state.player.neck,ears:state.player.ears,face:state.player.face,skin:state.player.skin,hair:state.player.hair,cut:state.player.cut,shirt:state.player.shirt,body:state.player.body,type:state.player.type,appearance:state.player.appearance}:{skin:ROSTER[Number(id)].skin,hair:'#36251b',...ROSTER[Number(id)].look,shirt:state.player.shirt};
const medal=(seconds,d)=>seconds<=d.sec*.45?'Gold':seconds<=d.sec*.75?'Silber':'Bronze';
const htmlEscape=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let trainingTarget='own';

const names=['Bolzplatz','Stadtliga','Ascheplatz-Elite'];const rivals={3:['Westend 09','Kiez-Kicker','Park Rangers'],2:['Hallenfreunde','Nordkurve','Käfig Crew'],1:['Asche United','Stadt Füchse','Straßen-Elite']};
function initLeague(){const c=state.career;if(![1,2,3].includes(c.league)||!Number.isInteger(c.day)||c.day<0||c.day>6){state.career=makeCareer();return initLeague()} if(!Array.isArray(c.rows)||c.rows.length!==4||!c.rows.every((r,i)=>r&&r.i===i&&[r.p,r.gf,r.ga,r.pts].every(n=>Number.isSafeInteger(n)&&n>=0))){c.rows=['Dein Team',...rivals[c.league]].map((name,i)=>({name,i,p:0,gf:0,ga:0,pts:0}));c.day=0;c.done=false}c.rows.forEach((r,i)=>r.name=i===0?'Dein Team':rivals[c.league][i-1]);c.done=c.day===6;c.season=Number.isSafeInteger(c.season)&&c.season>0?c.season:1;c.champions=Number.isSafeInteger(c.champions)&&c.champions>=0?c.champions:0;
 c.fixtures=Array.isArray(c.fixtures)?c.fixtures.slice(0,c.day).map(f=>f&&[f.a,f.b].every(v=>Number.isSafeInteger(v)&&v>=0)?{a:f.a,b:f.b,bonus:f.bonus===true}:null):[];
 c.history=Array.isArray(c.history)?c.history.filter(h=>h&&[h.season,h.league,h.place,h.points,h.goals].every(v=>Number.isSafeInteger(v)&&v>=0)).slice(0,8):[];
 return c}
// Without a local save the native backup gets its chance before anything is stored.
initLeague();if(hadLocal)save();
const styles=[
 ['original','Original',0],['wave','Lagune',0],['flare','Sonnenfeuer',1],['midnight','Mitternacht',3],['ember','Ascheglut',0]
];
// Neighbourhood projects and activities share the existing local street save.
const works45=[['Fangnetze',20],['Graffitiwand',30],['Neue Banden',35],['Flutlicht',50],['Fantribüne',70]];
const kicks45=[['Original','#102339','#41d8e4',0],['Magma','#ed4830','#ffe671',25],['Gletscher','#d9ffff','#1b79f9',30],['Limette','#bcff32','#41058e',45]];
const badges45=[['⚡','Blitz'],['★','Stern'],['◆','Raute'],['✦','Funke']];
const stops45={base:'Zuhause',garage:'Platz ausbauen',story:'Geschichte',club:'Vereinsheim',spray:'Selbst sprühen',yard:'Hinterhof',kiosk:'Kiosk',barber:'Friseur',boots:'Sneakerladen',wall:'Graffitiwand',bike:'U-Bahn',court:'Bolzplatz'};
const tasks45=[
 ['Schließe eine Übung ab',1,15],['Gewinne zweimal im Hinterhof',2,35],
 ['Erziele ein Tor per Fallrückzieher',1,45],['Gewinne mit einem Tunnel',1,40],
 ['Gewinne eine Revanche',1,35],['Gewinne im 3+1 ohne Gegentor',1,50]
];
// The club house wakes up with the story: locked, open, repaired, decorated, alive.
const clubStage=()=>{const n=state.street.story;return n>=chapters.length?4:Math.floor(n/3)};
function homeLook(){
 const st=state.street;
 const color=/^#[0-9a-f]{6}$/i.test(state.player.shirt)?state.player.shirt:'#d4fc61';
 return {house:clubStage(),paint:st.build.includes(1)?()=>paintWall(document.createElement('canvas'),st.art,st.badge,color):null,works:st.build.slice(),badge:st.badge,color,fans:Math.min(24,Math.floor(st.rep/5)),cups:st.cups.length};
}
function recordDay(success){
 if(g.recorded||g.cfg.versus)return;
 g.recorded=true;
 const st=state.street,cfg=g.cfg,won=g.score[0]>g.score[1],win=!cfg.drill&&won;
 const task=st.task;
 const rival=streetRival(cfg.rival);
 const achieved=[cfg.drill&&success,win&&cfg.yard,!cfg.drill&&g.overhead,win&&g.nutmegs>0,win&&rival&&st.lastRival===rival.id,win&&cfg.format==='team'&&!g.score[1]];
 if(achieved[task])st.progress=Math.min(tasks45[task][1],st.progress+1);
 if(!cfg.drill){
  st.games++;if(won)st.victories++;
  const goals=isDuel()?g.street.goals:g.score;
  st.goals+=goals[0];st.actions+=g.tricks;
  if(rival&&won)st.wins[rival.id]++;
  if(rival)st.lastRival=rival.id;
  st.album.unshift({field:cfg.field,rival:rival?.id??-1,score:g.score.slice(),tricks:g.tricks,air:!!g.overhead});
  st.album.length=Math.min(5,st.album.length);
 }
 save();
}
function goalValue(k){
 const st=state.street,o=state.goals;
 return ({wins:st.victories,goals:st.goals,tricks:st.actions,streak:o.best.run,grounds:o.grounds.length,story:st.story,cups:st.cups.length})[k]??o.n[k]??0;
}
// One small task a day, chosen on the phone. A missed day costs nothing but the chain.
function dailyTask(){
 const o=state.goals,day=today();
 if(o.day!==day){
  const open=dailies.map((t,i)=>i).filter(i=>!dailies[i][3]||isFull());
  // In steps of three every task gets its turn, out of 10 as well as out of 14.
  o.day=day;o.task=open[day*3%open.length];o.progress=0;o.done=false;
  if(o.last<day-1)o.chain=0;
 }
 return dailies[o.task];
}
function settleGoals(success){
 if(g.cfg.versus){
  if(g.cfg.online){window.Online.result();return}
  const [a,b]=g.score;$('overlayTitle').textContent=a===b?tr('Unentschieden'):(a>b?state.player.name:tr('Spieler 2'))+' '+tr('gewinnt!');
  $('overlayText').textContent=a+' : '+b+' · '+tr(FIELDS[g.cfg.field].name);return;
 }
 const o=state.goals,st=state.street,cfg=g.cfg,drill=!!cfg.drill,goals=isDuel()?g.street.goals:g.score,news=[];
 const mine=k=>g.players.reduce((a,p)=>a+(p.team===0?p.tally?.[k]||0:0),0);
 const m={drill:drill&&success?1:0,won:!drill&&g.score[0]>g.score[1]?1:0,goals:drill?0:goals[0],against:drill?0:goals[1],tricks:drill?0:g.tricks,
  steals:mine('steals'),saves:mine('saves'),assists:mine('assists'),field:cfg.field,rain:cfg.weather==='rain',mode:cfg.format==='team'?'team':cfg.duelMode==='keepers'?'keepers':'duel'};
 o.n.drills+=m.drill;
 if(!drill){
  for(const k of ['steals','saves','assists'])o.n[k]+=m[k];
  if(g.overhead)o.n.beauty++;
  o.run=m.won?o.run+1:0;
  if(m.won){
   if(!m.against&&m.mode==='team')o.n.clean++;
   if(g.trailed)o.n.comeback++;
   if(m.rain)o.n.rain++;
   if(cfg.difficulty>=2)o.n.pro++;
   if(!o.grounds.includes(cfg.field))o.grounds.push(cfg.field);
  }
  const b=o.best,mark=(k,v,better)=>{if(v>0&&better){if(b[k]&&st.games>3)news.push(tr('Neuer Rekord')+': '+tr(recordNames[k])+' '+recordText(k,v));b[k]=v}};
  mark('run',o.run,o.run>b.run);mark('goals',m.goals,m.goals>b.goals);mark('tricks',m.tricks,m.tricks>b.tricks);
  if(m.won)mark('margin',m.goals-m.against,m.goals-m.against>b.margin);
  if(g.firstGoal)mark('fast',Math.round(g.firstGoal*10)/10,!b.fast||g.firstGoal<b.fast-.05);
 }
 const task=dailyTask();
 if(!o.done){
  o.progress=Math.min(task[1],o.progress+Number(task[2](m)||0));
  if(o.progress>=task[1]){
   o.chain=o.last===o.day-1?o.chain+1:1;o.done=true;o.last=o.day;o.n.days++;
   const pay=20+5*Math.min(6,o.chain);st.coins+=pay;
   news.unshift(tr('Tagesaufgabe geschafft!')+' +'+pay+' '+tr('Münzen'));
  }
 }
 for(const [k,title,,steps] of ladders){
  while(o.paid[k]<3&&goalValue(k)>=steps[o.paid[k]]){
   const i=o.paid[k]++;st.coins+=medalPay[i];
   news.push(tr(title)+' · '+tr(medalNames[i])+' +'+medalPay[i]+' '+tr('Münzen'));
  }
 }
 save();
 const box=$('earned');box.hidden=!news.length;
 box.innerHTML=news.slice(0,3).map(t=>'<span>★ '+htmlEscape(t)+'</span>').join('')+(news.length>3?'<span>+'+(news.length-3)+' '+htmlEscape(tr('weitere unter Ziele'))+'</span>':'');
}
const recordNames={run:'Siege in Folge',goals:'Tore in einem Spiel',margin:'Höchster Sieg',tricks:'Tricks in einem Spiel',fast:'Schnellstes Tor'};
function recordText(k,v){return !v?'–':k==='fast'?String(v).replace('.',window.I18N?.language==='en'?'.':',')+' s':k==='margin'?'+'+v:String(v)}
function renderGoals(){
 const o=state.goals,task=dailyTask(),done=o.done,bar=(n,t)=>'<i class="goalBar"><b style="width:'+Math.round(100*Math.min(1,n/t))+'%"></b></i>';
 const chain=o.last>=o.day-1?o.chain:0;
 $('dailyBox').innerHTML='<small>'+htmlEscape(tr('Heute'))+(chain?' · '+chain+' '+htmlEscape(tr(chain>1?'Tage in Folge':'Tag in Folge')):'')+'</small><h3>'+htmlEscape(tr(task[0]))+'</h3>'+bar(o.progress,task[1])+
  '<p>'+(done?'✓ '+htmlEscape(tr('Geschafft! Morgen gibt es eine neue Aufgabe.')):o.progress+' / '+task[1]+' · +'+(20+5*Math.min(6,(o.last===o.day-1?o.chain:0)+1))+' '+htmlEscape(tr('Münzen')))+'</p>';
 $('recordRows').innerHTML=Object.keys(recordNames).map(k=>'<div><b>'+recordText(k,o.best[k])+'</b><small>'+htmlEscape(tr(recordNames[k]))+'</small></div>').join('');
 $('ladderRows').innerHTML=ladders.map(([k,title,note,steps])=>{
  const v=goalValue(k),level=steps.filter(n=>v>=n).length,next=steps[Math.min(2,level)];
  return '<div class="ladder" data-level="'+level+'"><span class="medals" aria-label="'+level+' / 3">'+[0,1,2].map(i=>'<i class="'+(i<level?'got m'+i:'')+'"></i>').join('')+'</span><div><b>'+htmlEscape(tr(title))+'</b><small>'+htmlEscape(tr(note))+'</small>'+bar(v,next)+'</div><em>'+Math.min(v,next)+'/'+next+'</em></div>';
 }).join('');
 $('goalTotal').textContent=ladders.reduce((a,[k,,,steps])=>a+steps.filter(n=>goalValue(k)>=n).length,0)+' / '+ladders.length*3;
}
function goalsTeaser(){
 const task=dailyTask(),o=state.goals;
 $('goalsToday').textContent=o.done?'✓ '+tr('Heute geschafft'):tr(task[0])+' · '+o.progress+'/'+task[1];
}
function buyLocal(slot,i){
 const st=state.street,build=slot==='build';
 if(!build&&slot!=='shoes')return false;
 const price=build?works45[i]?.[1]:kicks45[i]?.[3];
 if(!Number.isInteger(i)||price==null)return false;
 const owned=st[slot].includes(i);
 if(!owned){
  if(st.coins<price)return false;
  st.coins-=price;st[slot].push(i);
 }
 if(!build)st.shoe=i;
 save();return true;
}
function kioskReward(){
 const st=state.street,task=tasks45[st.task];
 if(!task||st.progress<task[1])return false;
 st.coins+=task[2];st.task++;st.progress=0;save();return true;
}
function townRoom(room){
 const st=state.street,panel=$('townPanel'),rows=$('townRows'),zone=st.zone;
 panel.hidden=false;window.StreetWalk?.focus({garage:'court',story:'club',spray:'wall'}[room]||room);rows.innerHTML='';rows.scrollTop=0;townStats();
 $('townTitle').textContent=tr(stops45[room]);
 const info=text=>{const p=document.createElement('p');p.textContent=text;rows.appendChild(p)};
 const row=(label,action,color,disabled=false,note='')=>{
  const el=document.createElement('button');el.type='button';el.textContent=label;
  if(note){const small=document.createElement('small');small.textContent=note;el.append(small)}
  el.style.setProperty('--swatch',color||boroughs[zone].color);
  el.disabled=disabled;el.onclick=action;rows.appendChild(el);
 };
 const open=id=>row(tr(stops45[id])+' →',()=>townRoom(id));
 // Redraw after a change, without the list or the camera jumping.
 const refresh=()=>{const y=rows.scrollTop;enterTown();townRoom(room);window.StreetWalk?.settle();for(const a of panel.getAnimations?.()||[])a.finish();rows.scrollTop=y};
 const rival=id=>{tourHome();rivalCard(id,false,true)};
 const money=price=>price+' '+tr('Münzen');
 const balance=()=>info(money(st.coins)+' · '+st.rep+' '+tr('Ruf'));
 if(room==='base'){
  info(state.player.name+' · '+st.games+' '+tr('Spiele')+' · '+st.victories+' '+tr('Siege')+' · '+st.goals+' '+tr('Tore'));
  info(st.cups.length?st.cups.map(z=>'🏆 '+boroughs[z].name).join('   '):tr('Der erste Pokal wartet.'));
  open('garage');open('wall');open('barber');
  row(tr('Umkleide'),()=>page('team'));
  for(const a of st.album)info((streetRival(a.rival)?.name||tr(FIELDS[a.field].name))+' · '+a.score.join(' : ')+' · '+a.tricks+' '+tr('Tricks')+(a.air?' ★':''));
 }else if(room==='garage'){
  balance();info(tr('Deine Bauten siehst du im Kiez und auf dem Ascheplatz.'));
  works45.forEach(([label,price],i)=>{
   const owned=st.build.includes(i);
   row(tr(label)+(owned?' ✓':' · '+money(price)),()=>{if(buyLocal('build',i)){sfx('link');refresh()}},null,owned||price>st.coins);
  });
  open('wall');
 }else if(room==='wall'){
  if(!st.build.includes(1)){
   info(tr('Hier kann deine eigene Wand stehen: mit Wappen, Teamfarbe und deinem Bild.'));
   row(tr('Platz ausbauen')+' →',()=>townRoom('garage'),null,false,tr('Graffitiwand')+' · '+money(works45[1][1]));return;
  }
  info(tr('Tippe ein Wappen oder eine Farbe an. Oben an der Wand siehst du es sofort, im Spiel auch am Ascheplatz.'));
  badges45.forEach(([sign,name],i)=>row(sign+' '+tr(name)+(i===st.badge?' ✓':''),()=>{st.badge=i;save();sfx('link');refresh()},null,false,i===st.badge?tr('Hängt an deiner Wand'):''));
  info(tr('Teamfarbe für Wand und Trikot'));
  for(const [name,c] of [['Sonne','#ffb43a'],['Minze','#36fbd7'],['Violett','#b990ff'],['Limette','#d4fc61']])
   row(tr(name)+(state.player.shirt===c?' ✓':''),()=>{state.player.shirt=c;state.player.style='original';save();sfx('link');refresh()},c);
  row(tr('Selbst sprühen')+' →',()=>townRoom('spray'),'#ff5a3c',false,tr(st.art.length?'Dein Bild ändern. Das Wappen bleibt unten rechts.':'Male mit dem Finger ein eigenes Bild an die Wand.'));
 }else if(room==='spray'){
  sprayRoom(rows,row,info);
 }else if(room==='story'){
  const n=st.story,ch=chapters[n];
  if(!ch){info(tr('Der Platz gehört dem Kiez. Und du gehörst dazu.'));open('club');return}
  info(tr('Kapitel')+' '+(n+1)+' / '+chapters.length+' · '+tr(ch.title));
  if(st.tour){info(tr('Beende zuerst das Turnier.'));row('King of the Kiez →',tourHome);return}
  if(!zoneOpen(st,ch.zone)){
   info(castName(ch.who)+' '+tr('wartet hier:')+' '+boroughs[ch.zone].name);
   info(zoneNeeds(st,ch.zone).join(' · '));
   row('King of the Kiez →',tourHome);return;
  }
  if(ch.zone!==zone){
   info(castName(ch.who)+' '+tr('wartet hier:')+' '+boroughs[ch.zone].name);
   row(tr('Mit der U-Bahn hinfahren')+' →',()=>rideTrain(ch.zone),boroughs[ch.zone].color);return;
  }
  info('★ '+tr(ch.goal)+' · +'+money(ch.coins));
  row(tr('Anpfiff')+' →',()=>startChapter(n),'#d4fc61');
  row(tr('Noch mal anhören'),()=>playScene(ch,ch.before,()=>townRoom('story')));
 }else if(room==='club'){
  if(!clubStage()){info(tr('Abgeschlossen. Roxy hat den Schlüssel.'));open('story');return}
  const n=st.story;
  info([[3,'🔑','Der Schlüssel'],[6,'🖼️','Das Foto von früher'],[9,'⚽','Der Ball vom letzten Finale'],[10,'🪑','Dein Stuhl']]
   .filter(v=>n>=v[0]).map(v=>v[1]+' '+tr(v[2])).join('   '));
  if(n<chapters.length)open('story');
  info(tr('Die Geschichte noch einmal ansehen'));
  chapters.slice(0,n).forEach((ch,i)=>row((i+1)+' · '+tr(ch.title),()=>playScene(ch,[...ch.before,...ch.after],()=>{enterTown();townRoom('club')}),boroughs[ch.zone].color));
 }else if(room==='boots'){
  balance();kicks45.forEach(([name,color,accent,price],i)=>{
   const owned=st.shoes.includes(i);
   row(tr(name)+(st.shoe===i?' ✓':owned?' · '+tr('Anziehen'):' · '+money(price)),()=>{if(buyLocal('shoes',i))refresh()},color,!owned&&price>st.coins);
  });
  row(tr('Streetwear'),()=>streetPanel('gear'));
 }else if(room==='barber'){
  for(const [key,name] of [['sweep','Seitenscheitel'],['iro','Irokesenschnitt'],['afro','Afro'],['zoepfe','Zöpfe'],['buzz','Kurzschnitt'],['dutt','Dutt']])
   row(tr(name)+(key===state.player.cut?' ✓':''),()=>{state.player.cut=key;state.player.hat='none';save();refresh()});
  for(const [name,c] of [['Blond','#f6cd65'],['Braun','#603820'],['Rot','#ba4928'],['Schwarz','#1c1721']])
   row(tr(name)+(state.player.hair===c?' ✓':''),()=>{state.player.hair=c;save();refresh()},c);
  row(tr('Farben mischen'),()=>page('team'));
 }else if(room==='bike'){
  info(tr('Wähle dein Viertel'));
  boroughs.forEach((a,i)=>row((zoneOpen(st,i)?'':'🔒 ')+a.name+(zone===i?' ✓':zoneOpen(st,i)?' →':''),()=>{
   if(i===zone){enterTown();return}
   rideTrain(i);
  },a.color,!zoneOpen(st,i)||!!st.tour,zoneOpen(st,i)?'':tr('Dafür brauchst du:')+' '+zoneNeeds(st,i).join(' · ')));
  if(boroughs.some((_,i)=>!zoneOpen(st,i)))info(tr('Ruf und Münzen bekommst du für Siege im Kiez.'));
  if(st.tour)info(tr('Beende zuerst das Turnier.'));
  row(tr('Versteckte Aufgabe'),()=>openFromPitch(-1));
 }else if(room==='kiosk'){
  balance();const task=tasks45[st.task];
  if(task){
   info(tr('Auftrag')+' '+(st.task+1)+' / '+tasks45.length);
   info(tr(task[0])+' · '+st.progress+' / '+task[1]);
   row(tr('Abholen')+' · '+money(task[2]),()=>{if(kioskReward()){sfx('link');refresh()}},'#ffe25b',st.progress<task[1]);
  }else info(tr('Alle Aufträge geschafft!'));
  if(st.task===0)row(tr('Training'),()=>page('training'));
  open('court');open('yard');
 }else if(room==='yard'){
  info(tr('45 Sekunden. Spiele um Punkte oder Tricks.'));
  for(const rule of ['classic','battle','freestyle','tunnel']){
   row(rule==='tunnel'?tr('Tunnelduell'):tr(rules35[rule][0]),()=>startGame({...settings,format:'duel',duelMode:rule,
    field:'cage',seconds:45,yard:true,opponent:rivalList[zone*7+2].name,yardActor:zone*7+2}));
  }
  info(tr('Im Tunnelduell zählen nur erfolgreiche Tunnel.'));
 }else if(room==='court'){
  if(st.lastRival>=0)row(tr('Revanche')+' · '+rivalList[st.lastRival].name,()=>rival(st.lastRival));
  row(tr('Heimspiel')+' · 3+1',()=>startGame({...settings,format:'team',field:'ash',homeMatch:true}));
  row('King of the Kiez →',tourHome);
  for(const r of rivalList.filter(r=>r.zone===zone))row(r.name+' · '+tr(r.style)+(st.beaten.includes(r.id)?' ★':''),()=>rival(r.id));
 }
}

function streetPanel(kind){
 const map=kind==='map';window.StreetWalk?.focus(map?'court':'boots');
 $('townPanel').hidden=false;
 $('townTitle').textContent=tr(map?'Platzkarte':'Streetwear');
 const rows=$('townRows');rows.innerHTML='';rows.scrollTop=0;
 for(const [i,[id,label,n]] of (map?Object.entries(FIELDS).map(([k,f])=>[k,f.name,0]):styles).entries()){
  const b=document.createElement('button');
  b.disabled=id==='ember'?!state.courseBest:!map&&state.stars<n;
  const selected=map?settings.field===id:state.player.style===id;
  b.style.setProperty('--swatch',map?FIELDS[id].color:[state.player.shirt,'#46ffe1','#fa7134','#a074ff','#ff495d'][i]);
  b.textContent=tr(label)+(selected?' ✓':'')+(b.disabled?id==='ember'?' · '+tr('Parcours schaffen'):' · '+state.stars+'/'+n+' ★':'');
  b.onclick=()=>{
   if(map){settings.field=id;save();renderSetup();quickStep('pick')}
   else{state.player.style=id;save();streetPanel(kind)}
  };
  rows.appendChild(b);
 }
 if(!map){
  for(const [i,[name,slot,id,price]] of market.entries()){
   const b=document.createElement('button'),st=state.street,owned=st.shop.includes(i);
   b.disabled=!owned&&st.coins<price;
   b.textContent=tr(name)+(owned?state.player[slot]===id?' ✓':' · '+tr('Anziehen'):' · '+price+' '+tr('Münzen'));
   b.onclick=()=>{if(wear(i)){townStats();streetPanel(kind)}};
   b.style.setProperty('--swatch',['#ff7243','#38fbe2','#c981ff','#f53','#6df','#ddff54'][i]);rows.appendChild(b);
  }
  const hint=document.createElement('p');
  hint.textContent=state.street.coins+' '+tr('Münzen')+' · ★ '+state.stars+' · '+tr('Ein Stern pro Sieg oder bestandenem Training.');
  rows.appendChild(hint);
  const el=document.createElement('button');el.textContent=tr('Sneakerladen')+' →';el.onclick=()=>townRoom('boots');rows.appendChild(el);
 }
}
const jumpTo=(place,then)=>{if(window.StreetWalk?.active&&!scene){$('townPanel').hidden=true;window.StreetWalk.go(place,then)}else then()};
document.querySelectorAll('[data-shop]').forEach(el=>el.onclick=()=>{
 const id=el.dataset.shop;
 if(id==='training'){page(id);return}
 jumpTo({garage:'court'}[id]||id,()=>townRoom(id));
});
// Lines appear letter by letter. The first tap completes one, the next moves on.
let scene=null;
const stageCast=()=>window.StreetWalk?.active?window.StreetWalk:{scene:window.Arena3D?.districtScene,speak:window.Arena3D?.districtSpeak};
function closeScene(){
 if(!scene)return;
 clearInterval(scene.type);scene=null;$('storyBox').hidden=true;$('neighbourhood').classList.remove('in-scene');
}
function playScene(ch,lines,then){
 closeScene();
 const ids=[-1,...(ch.cast||[ch.who])];
 $('townPanel').hidden=true;$('neighbourhood').classList.add('in-scene');$('storyBox').hidden=false;
 stageCast().scene?.(ids.map(castLook));
 scene={ids,lines,then,at:-1,shown:0,type:0};nextLine();
}
function sceneDone(){const then=scene?.then;closeScene();stageCast().scene?.(null);then?.()}
function nextLine(){
 const s=scene;if(!s)return;
 const text=s.at>=0?tr(s.lines[s.at][1]):'';
 if(s.shown<text.length){s.shown=text.length;$('storyText').textContent=text;clearInterval(s.type);stageCast().speak?.(null);return}
 clearInterval(s.type);
 if(++s.at>=s.lines.length){sceneDone();return}
 const [who,line]=s.lines[s.at],full=tr(line);
 s.shown=0;$('storyName').textContent=castName(who);$('storyName').classList.toggle('me',who===-1);
 $('storyText').textContent='';$('storyText').ariaLabel=full;
 $('storyNext').textContent=tr(s.at===s.lines.length-1?'Los':'Weiter')+' →';
 stageCast().speak?.(s.ids.indexOf(who));
 s.type=setInterval(()=>{
  if(scene!==s)return;
  s.shown=Math.min(full.length,s.shown+1);$('storyText').textContent=full.slice(0,s.shown);
  if(s.shown===full.length){clearInterval(s.type);stageCast().speak?.(null)}
 },24);
}
$('storyNext').onclick=nextLine;$('storySkip').onclick=sceneDone;
function openStory(){
 const st=state.street,ch=chapters[st.story];
 if(!ch||st.tour||ch.zone!==st.zone||!zoneOpen(st,ch.zone)){townRoom('story');return}
 playScene(ch,ch.before,()=>townRoom('story'));
}
$('storyOpen').onclick=()=>{if(!scene&&!$('neighbourhood').classList.contains('in-course'))jumpTo('p6',openStory)};
function startChapter(n){
 const ch=chapters[n],st=state.street;
 if(!ch||n!==st.story||st.tour||!zoneOpen(st,ch.zone))return false;
 const goal={story:n,tour:false,secret:false};
 if(ch.drill)startGame({...settings,...goal,format:'duel',field:'cage',difficulty:1,seconds:DRILLS.find(d=>d.id===ch.drill).sec,drill:ch.drill,brief:true,lesson:'free',trainingTarget:'own'});
 else if(ch.team)startGame({...settings,...goal,format:'team',field:'ash',weather:'clear',seconds:90,opponent:elite().name,crew:ch.team.map(i=>regularRoster+i)});
 else startGame({...rivalMatch(ch.rival),...goal});
 return !!g;
}
// Called once with the final whistle, before the save.
function settleStory(success){
 const n=g.cfg.story,ch=chapters[n],st=state.street;
 if(!ch||n!==st.story)return '';
 const won=ch.drill?!!success:g.score[0]>g.score[1],ok=won&&(!ch.ok||ch.ok(g));
 g.chapterDone=ok;
 if(!ok)return ' · '+tr(won?'Kapitelziel verpasst':'Kapitel noch offen')+': '+tr(ch.goal);
 st.story=n+1;st.coins=Math.min(999999,st.coins+ch.coins);save();
 return ' · '+tr('Kapitel geschafft!')+' +'+ch.coins+' '+tr('Münzen');
}
function rideTrain(to){
 const st=state.street;if(!zoneOpen(st,to)||st.tour)return;
 st.zone=to;save();
 const quiet=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 $('metroName').textContent=boroughs[to].name;$('metro').style.setProperty('--local',boroughs[to].color);
 $('metro').hidden=false;sfx('turbo');
 setTimeout(()=>{$('metro').hidden=true;if($('play').dataset.step==='town'&&!g)enterTown()},quiet?500:1900);
}
function sprayRoom(rows,row,info){
 const st=state.street,art=restoreArt(st.art);let col=1,wide=1,stroke=null;
 if(!st.build.includes(1)){info(tr('Baue zuerst die Graffitiwand.'));row(tr('Platz ausbauen')+' →',()=>townRoom('garage'));return}
 const c=document.createElement('canvas');c.id='sprayWall';c.setAttribute('aria-label',tr('Mit dem Finger sprühen'));rows.appendChild(c);
 const show=()=>paintArt(c,stroke?[...art,stroke]:art),at=e=>{const r=c.getBoundingClientRect();
  return [clamp(Math.round((e.clientX-r.left)/r.width*640),0,640),clamp(Math.round((e.clientY-r.top)/r.height*256),0,256)]};
 c.onpointerdown=e=>{
  e.preventDefault();c.setPointerCapture?.(e.pointerId);
  if(restoreArt([...art,[col,wide,0,0]]).length<=art.length){note.textContent=tr('Die Wand ist voll.');return}
  stroke=[col,wide,...at(e)];show();
 };
 c.onpointermove=e=>{
  if(!stroke||stroke.length>=400)return;
  const [x,y]=at(e),n=stroke.length;
  if(hypot(x-stroke[n-2],y-stroke[n-1])<5)return;
  stroke.push(x,y);show();
 };
 c.onpointerup=c.onpointercancel=()=>{if(!stroke)return;const all=restoreArt([...art,stroke]);if(all.length>art.length)art.push(stroke);stroke=null;show()};
 const tools=document.createElement('div');tools.id='sprayTools';rows.appendChild(tools);
 const pick=(list,cls,use)=>list.forEach((v,i)=>{
  const b=document.createElement('button');b.type='button';b.className=cls;use(b,v,i);tools.appendChild(b);
  b.onclick=()=>{if(cls==='can')col=i;else wide=i;mark()};
 });
 pick(sprayColors,'can',(b,v,i)=>{b.style.background=v;b.setAttribute('aria-label',tr('Farbe')+' '+(i+1))});
 pick(sprayWidths,'cap',(b,v,i)=>{b.innerHTML='<i style="width:'+(6+i*7)+'px;height:'+(6+i*7)+'px"></i>';b.setAttribute('aria-label',tr('Strichbreite')+' '+(i+1))});
 const mark=()=>{for(const [cls,n] of [['can',col],['cap',wide]])tools.querySelectorAll('.'+cls).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))};
 mark();
 const note=document.createElement('p');note.textContent=tr('Sprühe mit dem Finger. Dein Bild hängt im Kiez und auf dem Ascheplatz.');rows.appendChild(note);
 row(tr('An die Wand damit')+' ✓',()=>{st.art=restoreArt(art);save();sfx('link');enterTown()},'#d4fc61');
 row(tr('Letzten Strich weg'),()=>{art.pop();show()});
 row(tr('Wand leeren'),()=>{art.length=0;show()},'#ff5a3c');
 show();
}
let townKey='',townZone=-1;
// The two ball games still use the view from above.
function courtFromAbove(){
 const ok=window.Arena3D?.visitDistrict?.($('townView'),targetLook('own'),state.street.zone,()=>{},[],homeLook(),false,null,null);
 $('townPanel').hidden=true;$('neighbourhood').classList.toggle('street',!ok);return ok;
}
function backToStreet(){const p=$('neighbourhood');if(!g&&$('play').dataset.step==='town'&&!p.classList.contains('in-course')&&!window.StreetWalk?.active){const text=$('courseText').textContent;enterTown();$('courseText').textContent=text}}
$('enterStop').onclick=()=>window.StreetWalk?.enter();
function enterTown(){
 closeScene();
 titleCourt();quickStep('town');townStats();
 $('townPanel').hidden=true;
 // The same street stays open. It is built again when something in it changed.
 const st0=state.street,near=st0.zone*7,look=targetLook('own'),home=homeLook(),ch0=chapters[st0.story];
 const wants=!!ch0&&!st0.tour&&ch0.zone===st0.zone,key=JSON.stringify([look,home,st0.zone,wants,st0.art]);
 let ready=!!window.StreetWalk?.active&&key===townKey;
 if(ready){window.StreetWalk.scene(null);window.StreetWalk.focus(null)}
 else{
  const start=townZone===st0.zone?window.StreetWalk?.x:null;
  ready=!!window.StreetWalk?.open($('townView'),{look,home,zone:st0.zone,start,words:tr,
   locals:[[0,-16.6],[1,22.6],[2,31.2],[3,-24.6],[6,1.4]].map(([i,x])=>({key:'p'+i,i,x,name:streetRival(near+i).name,look:streetRival(near+i).look,quest:wants&&i===6})),
   onNear:n=>{const b=$('enterStop');b.hidden=!n;if(n)b.textContent=(n.info?tr('Reden mit')+' '+n.info.name:tr(n.label))+' →'},
   onEnter:(id,who)=>{if(scene||g)return;if(who)openFromPitch(who.i);else townRoom(id)},
   onTap:()=>nextLine(),onLeave:()=>{$('townPanel').hidden=true}});
 }
 townKey=key;townZone=st0.zone;
 $('neighbourhood').classList.toggle('street',ready);
 const next=chapters[state.street.story];
 $('storyOpen').textContent=next?tr('Kapitel')+' '+(state.street.story+1)+' · '+tr(next.title)+' →':'★ '+tr('Das Vereinsheim lebt!');
 $('neighbourhood').classList.remove('in-course');
 $('range45').hidden=!ready;$('courseStart').hidden=!ready;
 $('courseStart').textContent=tr('Kiez-Parcours');
 $('job45').textContent=state.street.task<tasks45.length?tr('Auftrag')+' · '+tr(tasks45[state.street.task][0])+'  '+state.street.progress+'/'+tasks45[state.street.task][1]:'★ '+tr('Alle Aufträge geschafft!');
 $('job45').onclick=()=>{if(!scene)townRoom('kiosk')};
 $('courseText').textContent=state.courseBest?tr('Bestzeit')+' '+state.courseBest.toFixed(2)+' s':'';
 // The scene after a won chapter waits here, even if the app was closed.
 const st=state.street;
 if(st.told<st.story){
  const ch=chapters[st.story-1];st.told=st.story;save();
  playScene(ch,ch.after,()=>{enterTown();if(!chapters[st.story])townRoom('club');else if(chapters[st.story].zone!==st.zone)townRoom('story')});
 }
}
$('range45').onclick=()=>{
 const panel=$('neighbourhood');
 if(panel.classList.contains('in-course')||!window.Arena3D?.districtTargets||!courtFromAbove())return;
 $('townPanel').hidden=true;panel.classList.add('in-course');
 $('courseStart').textContent=tr('Abbrechen');
 window.Arena3D.districtTargets((hits,n,done)=>{
  const st=state.street;
  if(!done){
   $('courseText').textContent=tr('Tippe vor den Ring')+' · '+hits+'/'+n;
   return;
  }
  panel.classList.remove('in-course');$('courseStart').textContent=tr('Kiez-Parcours');setTimeout(backToStreet,1800);
  const gain=5*Math.max(0,hits-st.targets);
  st.targets=Math.max(hits,st.targets);st.coins+=gain;save();townStats();
  $('courseText').textContent=hits+'/5 · '+tr('Rekord')+' '+st.targets+(gain?' · +'+gain+' '+tr('Münzen'):'');
 });
};
$('courseStart').onclick=()=>{
 const panel=$('neighbourhood');
 if(panel.classList.contains('in-course')){enterTown();return}
 if(!courtFromAbove())return;
 panel.classList.add('in-course');
 $('courseStart').textContent=tr('Abbrechen');
 $('townView').focus();
 window.Arena3D.districtCourse((count,time,done)=>{
  if(!done){
   $('courseText').textContent=tr('Laufe in die Ringe')+' · '+count+'/6';
   return;
  }
  panel.classList.remove('in-course');setTimeout(backToStreet,1800);
  $('courseStart').textContent=tr('Noch einmal');
  const first=!state.courseBest;
  if(first||time<state.courseBest){state.courseBest=time;save()}
  $('courseText').textContent=time.toFixed(2)+' s · '+(first?tr('Ascheglut freigeschaltet!'):tr('Bestzeit')+' '+state.courseBest.toFixed(2)+' s');
 });
};
$('districtOpen').onclick=enterTown;$('leaveTown').onclick=()=>quickStep('home');
$('townClose').onclick=enterTown;
document.querySelectorAll('[data-stop]').forEach((el,i)=>{
 el.onclick=()=>{
  const id=el.dataset.stop;
  const enter=()=>{
   if(own(stops45,id))townRoom(id);
   else if(id==='play')quickStep('pick');
   else if(id==='gear'||id==='map')streetPanel(id);
   else page(id);
  };
  jumpTo({gear:'boots',map:'court'}[id]||id,enter);
 };
});
function quickStep(step){
 if(step!=='town')closeScene();
 if($('play').dataset.step==='town')window.Arena3D?.stopStage?.();
 $('districtOpen').hidden=$('goalsOpen').hidden=$('aboutOpen').hidden=step!=='home';if(step==='home')goalsTeaser();if(step==='pick')$('firstGame').hidden=state.guided;$('setupStep').classList.toggle('duo',step==='setup'&&twoPlayers);$('setupStep').classList.toggle('online',step==='setup'&&onlinePick);$('onlineOpen').hidden=!window.AscheOnline;if(step!=='setup')window.Online?.close();$('district').hidden=step!=='town';
 const home=step==='home';$('tourStep').hidden=step!=='tour';
 $('play').dataset.step=step;
 $('homeStep').hidden=!home;$('pickStep').hidden=step!=='pick';$('setupStep').hidden=step!=='setup';
 if(home)titleCourt();else window.Arena3D?.stopStage?.();
 if(step==='setup')$('moreOptions').open=false;
 window.scrollTo(0,0);
}
$('quickPlay').onclick=()=>quickStep('pick');
goalsTeaser();
$('goalsOpen').onclick=()=>page('goals');$('goalsBack').onclick=()=>page('play');$('aboutOpen').onclick=()=>page('about');$('aboutBack').onclick=()=>page('play');
$('firstGame').onclick=$('guideAgain').onclick=()=>startGame({...settings,format:'team',field:'grass',weather:'clear',difficulty:-1,seconds:60,control:'simple',tempo:'relaxed',guide:true});
$('modeBack').onclick=()=>quickStep('home');
$('setupBack').onclick=()=>quickStep('pick');
window.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||$('app').hidden||$('play').hidden)return;
 const step=$('play').dataset.step;
 if(step!=='home')quickStep(step==='setup'?'pick':'home');
});
function titleCourt(){
 if(window.Arena3D?.menuStage&&$('play').dataset.step==='home'&&!$('play').hidden&&!$('app').hidden)
  window.Arena3D.menuStage(targetLook('own'),settings.format==='duel');
}
function page(id,step='home'){if($('play').dataset.step==='town')window.Arena3D?.stopStage?.();if(id!=='team')window.Arena3D?.closePreview?.();document.querySelectorAll('.screen').forEach(el=>el.hidden=el.id!==id);document.querySelectorAll('[data-page]').forEach(el=>el.classList.toggle('selected',el.dataset.page===id));if(id==='training')renderTraining();if(id==='team')renderPlayer();if(id==='career')renderCareer();if(id==='settings')showSettings();if(id==='goals')renderGoals();if(id==='full')window.NativeStore?.look();if(id==='play')quickStep(step);else window.Arena3D?.stopStage?.();window.scrollTo(0,0)}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>page(b.dataset.page));
const rules35={
 tunnel:['Tunnelduell','Im Tunnelduell zählen nur erfolgreiche Tunnel.'],
 classic:['Bolzplatz-Duell','Kleine Tore. Vor dem Schuss Tempo rausnehmen und mit dem linken Stick zielen.'],
 battle:['Street Battle','Vorbeiziehen +1, Lupfer +2, Tunnel +3. Ein Tor zählt 1 plus deinen Bonus und löscht beide Bonuskonten.'],
 keepers:['1+1','Beide Seiten haben einen Torwart. Nutze die Ecken oder lege den Ball am Keeper vorbei.'],
 freestyle:['Freestyle','Tricks, Jonglieren und Tore bringen Punkte. Wechsle die Tricks. Wiederholungen zählen erst nach 3,2 Sekunden.']
};
const stages35=['Viertelfinale','Halbfinale','Finale'];
function renderRules(){
 $('duelRules').hidden=settings.format!=='duel';
 const mode=rules35[settings.duelMode]||rules35.classic;
 const pair=settings.duelMode==='keepers';$('duelMode').hidden=$('duelModeLabel').hidden=pair;
 $('duelMode').value=pair?'classic':settings.duelMode;$('ruleText').textContent=tr(mode[1]);
 $('matchStreet').hidden=settings.format!=='duel'||pair;
 const moves=state.street.cups.map(i=>boroughs[i].special);
 $('learned').hidden=!moves.length;
 $('prizeMove').innerHTML='<option value="off">'+tr('Aus')+'</option>'+moves.map(m=>'<option value="'+m+'">'+tr(tricks35[m])+'</option>').join('');
 $('lineRule').value=settings.line;
 $('prizeMove').value=moves.includes(settings.prizeMove)?settings.prizeMove:'off';
}
const tricks35={flickfire:'Ascheheber',switchback:'Hafenschere',orbit:'Neonrolle'};
function streetRow(title,small,attrs='',cls=''){
 return '<button type="button" class="streetRow '+cls+'" '+attrs+'><b>'+htmlEscape(title)+'</b><small>'+htmlEscape(small)+'</small></button>';
}
// Opened from the street, the career board leads back to it.
let tourFromTown=false;
function tourHome(){
 if($('app').hidden)return;
 const from=$('play').hidden?'':$('play').dataset.step;if(from!=='tour')tourFromTown=from==='town';
 page('play');quickStep('tour');tourBoard();
}
function leaveTour(){if(tourFromTown)enterTown();else quickStep('home')}
function tourBoard(){
 const st=state.street,z=st.tour?.zone??st.zone,area=boroughs[z],cup=st.tour;
 const name=i=>htmlEscape(streetName(i));
 const root=$('tourBody');
 root.style.setProperty('--local',area.color);
 let out='<div class="cityBand"><b>'+area.name+'</b><span>'+st.rep+' '+tr('Ruf')+' · '+st.coins+' '+tr('Münzen')+'</span></div>';
 if(cup){
  const rival=rivalList[cup.draw[1]];
  out+='<div class="nextRival"><small>'+tr(stages35[cup.round])+' / '+tr(rules35[area.rule][0])+'</small><h2>'+name(-1)+' <i>VS</i> '+rival.name+'</h2><p>'+tr(rival.style)+' · '+tr(tricks[rival.move])+'</p><button class="primary" data-city="start">'+tr('Anpfiff')+' →</button></div>';
  out+='<p>'+tr(rules35[area.rule][1])+'</p><p>'+tr('Bei Gleichstand entscheidet das nächste Tor.')+'</p>';
  out+='<div class="pairGrid">';
  for(let i=0;i<cup.draw.length;i+=2)out+='<div class="pair">'+name(cup.draw[i])+' <em>VS</em> '+name(cup.draw[i+1])+'</div>';
  out+='</div>';
  cup.results.forEach((matches,i)=>{
   out+='<h3>'+tr(stages35[i])+'</h3>';
   for(const [x,y,a,b] of matches)out+='<div class="pair">'+name(x)+' <em>'+a+' : '+b+'</em> '+name(y)+'</div>';
  });
  out+='<button class="ghost" data-city="quit">'+tr('Turnier aufgeben')+'</button>';
 }else{
  out+='<div class="tabs35">'+boroughs.map((b,i)=>'<button data-city="zone" data-key="'+i+'" '+(i===z?'aria-pressed="true"':'')+' '+(zoneOpen(st,i)?'':'disabled')+'>'+(zoneOpen(st,i)?'':'🔒 ')+b.name+'<small>'+(st.cups.includes(i)?'★ '+tr('Champion'):zoneOpen(st,i)?tr(rules35[b.rule][0]):zoneNeeds(st,i).join('<br>'))+'</small></button>').join('')+'</div>';
  out+='<div class="nextRival"><small>'+tr('8 Spieler · 3 Runden')+'</small><h2>King of the Kiez</h2><p>'+tr(FIELDS[area.field].name)+' · '+tr(rules35[area.rule][0])+' · '+tr('Preis')+' '+tr(tricks[area.special])+'</p><button class="primary" data-city="enter">'+tr('Zum Turnier')+' →</button></div>';
  out+='<p>'+tr('Gewinne den Pokal für den nächsten Kiez. Siege bringen Ruf und Münzen.')+'</p>';
  if(st.cups.length===3)out+='<strong class="allKings">'+tr('Alle drei Pokale gewonnen!')+'</strong>';
  out+='<h3>'+tr('Rivalen')+' · '+st.beaten.filter(i=>streetRival(i).zone===z).length+'/7</h3><div class="pairGrid">';
  for(const r of rivalList.filter(r=>r.zone===z)){
   const beat=st.beaten.includes(r.id);
   out+=streetRow((beat?'✓ ':'')+r.name+(r.boss?' ★':''),tr(r.style)+' · '+tr(tricks[r.move]),'data-city="rival" data-key="'+r.id+'"');
  }
  out+='</div><p>'+tr('Platzrekord')+' · '+st.records[z]+' '+tr('Tricks')+'</p>';
 }
 out+='<button class="ghost" data-city="town">'+tr('Mein Kiez')+' ↗</button>';
 root.innerHTML=out;
}
// street: the rival was met on the street, so the match returns there.
let metOnStreet=false;
function rivalCard(id,secret=false,street=false){
 metOnStreet=street;
 const r=streetRival(id),st=state.street;
 if(!r||!zoneOpen(st,r.zone))return;
 const hero=$('tourBody'),area=boroughs[r.zone];
 let out='<div class="nextRival"><small>'+area.name+' / '+tr(r.boss?'Platzlegende':'Rivale')+'</small><h2>'+r.name+'</h2><p>'+tr(r.style)+' · '+tr(tricks[r.move])+'</p><p>'+tr(['Fang mich an der Bande!','Mach die Beine zu!','Lass mir bloß keine Lücke!'][r.kind])+'</p></div>';
 const lines=[
  ['Noch nie hat mich hier jemand überholt.','Du hast mich erwischt. Revanche am Zaun!','Ich laufe für dich auf den langen Pfosten.'],
  ['Ich kenne jede Lücke in diesem Zaun.','Diesmal zeige ich dir meinen neuen Trick.','Zusammen kriegen wir jede Abwehr auf.'],
  ['Ein freier Meter reicht mir.','Dein Keeper hatte einen guten Tag. Noch mal?','Du flankst. Ich mache ihn rein.']
 ];
 out+='<p class="story45">'+r.name+' · '+tr(lines[r.kind][Math.min(2,st.wins[id])])+'</p>';
 if(st.wins[id])out+='<p>'+tr('Siege')+' · '+st.wins[id]+'</p>';
 if(secret)out+='<h3>'+tr('Versteckte Aufgabe')+'</h3><p>'+tr('Gewinne mit drei erfolgreichen Tricks. Einmalig 45 Münzen extra.')+'</p>';
 out+=streetRow(tr(st.wins[id]?'Revanche':'Herausfordern')+' →',tr(rules35[area.rule][0])+' · '+tr(FIELDS[area.field].name),'data-city="'+(secret?'secret':'challenge')+'" data-key="'+id+'"','playNow');
 if(r.boss&&!st.cups.includes(r.zone)&&st.wins[id]===1&&!st.crew.includes(id))out+='<p>'+tr('Gewinne den Pokal oder besiege die Legende zweimal.')+'</p>';
 else if(st.beaten.includes(id)){
  out+='<h3>'+tr('Ins Team holen')+'</h3>'+statsHTML(r.s);
  for(let i=0;i<3;i++)out+=streetRow(tr(['Mitspieler 1','Mitspieler 2','Torwart'][i]),streetNameFromSlot(i),'data-city="sign" data-key="'+id+'" data-slot="'+i+'"');
 }
 hero.innerHTML=out+(street?'<button class="ghost" data-city="town">'+tr('Zurück in den Kiez')+'</button>':'')+'<button class="ghost" data-city="list">'+tr('Zur Übersicht')+'</button>';
 window.scrollTo(0,0);
}
function streetNameFromSlot(i){return ROSTER[state.roster[i]].name}
function streetMatch(id,tour=false,secret=false,street=false){
 const rival=streetRival(id),st=state.street;
 if(!rival||!zoneOpen(st,rival.zone)||tour&&st.tour?.draw[1]!==id)return;
 startGame({...rivalMatch(id),tour,secret,street,round:tour?st.tour.round:null});
}
function rivalMatch(id){
 const rival=streetRival(id),zone=rival.zone,area=boroughs[zone];
 return {...settings,format:'duel',duelMode:area.rule,field:area.field,weather:area.weather,
  difficulty:graded(Math.min(2,Math.floor(zone/2)+(rival.boss?2:id%7>=2?1:0))),rival:id,opponent:rival.name,seconds:90};
}
function townStats(){
 const s=state.street;
 $('townStatus').textContent=boroughs[s.zone].name;
 $('townRep').innerHTML='<b>'+s.rep+'</b> '+tr('Ruf');$('townCoins').innerHTML='<b>'+s.coins+'</b> '+tr('Münzen');
}
function openFromPitch(i){
 const s=state.street;
 if(g||scene||$('play').dataset.step!=='town'||$('neighbourhood').classList.contains('in-course'))return;
 const id=s.zone*7+(i===-1?5:i),ch=chapters[s.story];
 if(i===6&&ch&&!s.tour&&ch.zone===s.zone){openStory();return}
 tourHome();rivalCard(id,i===-1,true);
}
function configureTown(){
 $('duelMode').onchange=()=>{settings.duelMode=$('duelMode').value;save();renderSetup()};
 $('lineRule').onchange=()=>{settings.line=$('lineRule').value;save()};
$('prizeMove').onchange=()=>{settings.prizeMove=$('prizeMove').value;save()};
 for(const id of ['matchStreet','careerStreet','townStreet'])$(id).onclick=tourHome;
 $('tourBack').onclick=leaveTour;
 $('tourBody').onclick=e=>{
  const el=e.target.closest?.('[data-city]');if(!el)return;
  const {city,key,slot}=el.dataset,id=Number(key),st=state.street;
  switch(city){
   case 'zone':if(zoneOpen(st,id)&&boroughs[id]&&!st.tour){st.zone=id;save()}break;
   case 'town':enterTown();return;
   case 'start':if(st.tour)streetMatch(st.tour.draw[1],true);return;
   case 'enter':beginCup(st.zone);break;
   case 'rival':rivalCard(id);return;
   case 'challenge':case 'secret':streetMatch(id,false,city==='secret',metOnStreet);return;
   case 'sign':if(signRival(id,Number(slot)))rivalCard(id,false,metOnStreet);return;
   case 'quit':el.textContent=tr('Wirklich aufgeben?');el.dataset.city='confirm';return;
   case 'confirm':st.tour=null;save();break;
  }
  tourBoard();window.scrollTo(0,0);
 };
}
function configureStreetResult(){
 const r=streetRival(g.cfg.rival),pod=g.podium,won=g.score[0]>g.score[1];
 $('award35').hidden=!pod?.win;
 if(pod?.win){
  sfx('goal');
  const b=boroughs[pod.zone];$('overlayKicker').textContent=b.name+' · KING OF THE KIEZ';
  $('overlayTitle').textContent=tr('Pokal gewonnen!');
  $('overlayText').textContent+=' · '+tr('Freigeschaltet')+' · '+tr(tricks[b.special]);
  settings.prizeMove=b.special;save();renderRules();
 }
 if(state.street.task<tasks45.length&&state.street.progress>=tasks45[state.street.task][1])$('overlayText').textContent+=' · '+tr('Belohnung am Kiosk!');
 if(g.cfg.secret)$('overlayText').textContent+=' · '+tr(g.secretDone?'Aufgabe geschafft!':state.street.hidden.includes(r.zone)?'Aufgabe bereits geschafft':'Aufgabe verpasst');
 if(r){
  $('resume').textContent=tr(g.cfg.street?'Zurück in den Kiez':g.cfg.tour&&state.street.tour?'Nächste Runde':won?'Zum Rivalen':'Zur Übersicht');
  if(won&&!pod?.win&&(!r.boss||state.street.cups.includes(r.zone)||state.street.wins[r.id]>=2||state.street.crew.includes(r.id)))$('overlayText').textContent+=' · '+tr('Rekrutierung möglich');
 }
}

configureTown();
let settings=state.settings;const allowed={club:['random',...clubs.map((_,i)=>String(i))],duelMode:['classic','battle','keepers','freestyle'],prizeMove:['off','flickfire','switchback','orbit'],weather:['clear','rain','night'],signature:['role','banana','thunder','fire','flash','tornado','meteor','quake','phantom'],switching:['assisted','auto','manual'],tempo:['relaxed','street','classic'],field:Object.keys(FIELDS),format:['team','duel'],difficulty:[-1,0,1,2,3],seconds:[60,90,180],control:['simple','pro'],hand:['left','right'],duoHands:['00','01','10','11'],size:['normal','big'],view:['goal','side'],line:['off','half','near'],aim:['on','drill','off'],tactic:['balanced','attack','defense'],formation:['triangle','wide']};for(const [k,v] of Object.entries(allowed))if(!v.includes(settings[k]))settings[k]=defaults().settings[k];
$('togglePro').onclick=()=>{
 setControl(settings.control==='pro'?'simple':'pro');
};
// One setting for every mode, reachable from the menu, the setup and a pause.
function setControl(value){
 if(!allowed.control.includes(value))return;
 settings.control=value;save();showControl();
}
function showControl(){
 const pro=settings.control==='pro',b=$('togglePro');
 $('controlsMode').value=$('controlQuick').value=settings.control;
 b.classList.toggle('selected',pro);b.textContent=tr(pro?'Pro · 2 Sticks ✓':'Pro · 2 Sticks');b.setAttribute?.('aria-pressed',String(pro));
}
$('controlQuick').onchange=()=>setControl($('controlQuick').value);
// The settings page. Values shared with the match setup show up in both.
const prefs=[['setDifficulty','difficulty'],['setTempo','tempo'],['setSwitching','switching'],['setView','view'],['setHand','hand'],['setSize','size'],['setLine','line'],['setAim','aim']];
function showSettings(){
 for(const [id,key] of prefs)$(id).value=String(settings[key]);
 showControl();
 if(window.SFX){
  for(const [id,k] of [['volFx','fx'],['volCrowd','crowd'],['volMusic','music']])$(id).value=String(SFX.level?.(k)??1);
  $('setTrack').value=SFX.track||'mix';
 }
 $('match').classList.toggle('lefty',settings.hand==='right');$('match').classList.toggle('bigger',settings.size==='big');
}
for(const [id,key] of prefs)$(id).onchange=()=>{
 const v=$(id).value;settings[key]=key==='difficulty'?+v:v;save();
 for(const [other,k] of [['difficulty','difficulty'],['tempo','tempo'],['switching','switching'],['lineRule','line']])$(other).value=String(settings[k]);
 showSettings();
};
for(const [id,k] of [['volFx','fx'],['volCrowd','crowd'],['volMusic','music']])$(id).onchange=()=>window.SFX?.setLevel(k,+$(id).value);
$('setTrack').onchange=()=>window.SFX?.setTrack($('setTrack').value);
showSettings();
let cameFrom='play',cameStep='home';
function openSettings(){
 if(!$('settings').hidden){closeSettings();return}
 const now=document.querySelector('.screen:not([hidden])')?.id;cameFrom=['play','training','career','team','full'].includes(now)?now:'play';cameStep=$('play').dataset.step;page('settings');
}
function closeSettings(){
 const step=cameFrom==='play'?cameStep:'home';page(cameFrom,step);
 if(step==='town')enterTown();
 if(step==='setup'){renderSetup();if(onlinePick)window.Online.open()}
}
$('settingsOpen').onclick=$('settingsLink').onclick=openSettings;$('settingsBack').onclick=closeSettings;
function renderSetup(){
 $('start').textContent=tr(onlinePick?'Gegner suchen':'Anstoß');
 $('passHelp45').hidden=settings.format!=='team';
 renderRules();
 $('clubBox').hidden=settings.format!=='team';
 $('clubNote').textContent=clubs[settings.club]?tr(clubs[settings.club].note)+' · '+tr(superNames[clubs[settings.club].super]):tr('Jedes Team spielt anders.');
 titleCourt();
 showControl();
 $('play').classList.toggle('one',settings.format==='duel');
 document.querySelectorAll('[data-format]').forEach(b=>b.classList.toggle('selected',b.dataset.format===(settings.format==='duel'&&settings.duelMode==='keepers'?'keepers':settings.format)));$('fields').innerHTML=Object.entries(FIELDS).map(([id,f])=>'<button class="fieldbtn '+(id===settings.field?'selected':'')+'" data-field="'+id+'" style="--tone:'+f.color+'"><b>'+tr(f.name)+'</b><small>'+tr(f.desc)+'</small></button>').join('');document.querySelectorAll('[data-field]').forEach(b=>b.onclick=()=>{settings.field=b.dataset.field;save();renderSetup()});$('quickInfo').textContent=(onlinePick?tr('Online'):twoPlayers?tr('Zu zweit'):settings.format==='team'?'3+1':settings.duelMode==='keepers'?'1+1':'1v1')+' · '+tr(FIELDS[settings.field].name);const offer=taste({...settings,versus:twoPlayers,online:onlinePick}),spent=nativeMode()&&state.trials[offer];$('freeNote').textContent=tr(offer==='free'?'Dauerhaft kostenlos – ohne Kauf.':isFull()?(nativeMode()?'Vollversion freigeschaltet.':'Demo-Vollversion freigeschaltet.'):spent?'Proberunde gespielt · gehört zur Vollversion.':'Kostenlose Proberunde · gehört zur Vollversion.');$('status').textContent=tr(isFull()?(nativeMode()?'VOLLVERSION':'VOLLVERSION · DEMO'):(nativeMode()?'GRATIS':'GRATIS · PROTOTYP'));$('formation').disabled=settings.format==='duel';$('tactic').disabled=settings.format==='duel'}
let twoPlayers=false,onlinePick=false;
$('onlineOpen').onclick=()=>{twoPlayers=onlinePick=true;settings.format='duel';settings.duelMode='classic';save();renderSetup();quickStep('setup');window.Online.open()};
$('duoOpen').onclick=()=>{twoPlayers=true;onlinePick=false;settings.format='duel';settings.duelMode='classic';save();renderSetup();$('quickInfo').textContent=tr('Zu zweit')+' · 1v1';duoHands();quickStep('setup')};
document.querySelectorAll('[data-format]').forEach(b=>b.onclick=()=>{
 twoPlayers=onlinePick=false;
 // 1+1 is a duel with a keeper on both sides, chosen on its own card.
 const pair=b.dataset.format==='keepers';settings.format=pair?'duel':b.dataset.format;
 if(pair)settings.duelMode='keepers';else if(settings.duelMode==='keepers')settings.duelMode='classic';
 save();renderSetup();quickStep('setup')});[['club','club'],['weather','weather'],['signature','signature'],['difficulty','difficulty',true],['duration','seconds',true],['tempo','tempo'],['controlsMode','control'],['switching','switching'],['tactic','tactic'],['formation','formation']].forEach(([id,key,num])=>{const el=$(id);el.value=settings[key];el.onchange=()=>{settings[key]=num?+el.value:el.value;save();renderSetup()}});renderSetup();
$('unlock').onclick=()=>{if(nativeMode()){window.NativeStore?.buy();return}state.unlock=true;save();renderSetup();$('unlock').textContent=tr('Demo freigeschaltet ✓')};$('resetDemo').onclick=()=>{if(nativeMode())return;state.unlock=false;save();renderSetup();$('unlock').textContent=tr('Vollversion simulieren')};
function statsHTML(values=strength()){return ATTR.map((a,i)=>'<div style="display:grid;grid-template-columns:125px 1fr 28px;align-items:center;gap:8px;margin:9px 0"><small>'+tr(a)+'</small><div class="bar"><i style="width:'+values[i]+'%"></i></div><b>'+values[i]+'</b></div>').join('')}
function renderTraining(){if(!targetValid(trainingTarget))trainingTarget='own';const sel=$('trainingTarget');sel.innerHTML=['own',...state.roster.map(String)].map(id=>'<option value="'+id+'">'+htmlEscape(targetName(id))+(id==='own'?' · '+tr('Eigener Spieler'):'')+'</option>').join('');sel.value=trainingTarget;$('trainingStats').innerHTML=statsHTML(targetStats(trainingTarget));$('drills').innerHTML=DRILLS.map((d,i)=>{const rec=state.trainingRecords[trainingTarget+':'+d.id];return '<button class="drill" data-drill="'+d.id+'"><span class="icon">'+['◆','◎','↗','✦','⚔','◉','✈'][i]+'</span><strong>'+tr(d.name)+'</strong><small>'+tr(d.note)+' · +1 '+tr(ATTR[d.attr])+'</small>'+(rec?'<small class="record">'+tr(medal(rec.best,d))+' · '+tr('Bestzeit')+' '+rec.best.toFixed(1)+'s · '+rec.passes+' '+tr(rec.passes===1?'Erfolg':'Erfolge')+'</small>':'')+'</button>'}).join('');document.querySelectorAll('[data-drill]').forEach(b=>b.onclick=()=>startGame({format:'duel',field:b.dataset.drill==='slalom'?'ash':'grass',difficulty:0,seconds:DRILLS.find(d=>d.id===b.dataset.drill).sec,control:'pro',tactic:'balanced',formation:'triangle',drill:b.dataset.drill,brief:true,lesson:$('lesson').value,trainingTarget}))}
$('trainingTarget').onchange=()=>{const id=$('trainingTarget').value;if(targetValid(id)){trainingTarget=id;renderTraining()}};
let draft=[];const inputs={headwear:'hat',necklace:'neck',earrings:'ears',faceType:'face',playerName:'name',playerType:'type',appearance:'appearance',bodyType:'body',skin:'skin',hair:'hair',hairCut:'cut',shirt:'shirt',role:'role'};
function applyDye(colour){
 $('hair').value=colour;updateAvatar();
}
document.querySelectorAll('[data-hair]').forEach(button=>button.onclick=()=>applyDye(button.dataset.hair));
function blendDye(){
 const a=$('leftDye').value,b=$('rightDye').value,k=Number($('ratio').value)/100;
 const channel=i=>parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k;
 applyDye('#'+[1,3,5].map(i=>Math.round(channel(i)).toString(16).padStart(2,'0')).join(''));
}
$('blend').onclick=blendDye;
for(const id of ['leftDye','rightDye','ratio'])$(id).onchange=blendDye;
function updateAvatar(){
 document.querySelectorAll('[data-hair]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.hair===$('hair').value)));
const a=$('avatar');a.style.setProperty('--skin',$('skin').value);a.style.setProperty('--hair',$('hair').value);a.style.setProperty('--shirt',$('shirt').value);a.style.transform='scaleX('+($('bodyType').value==='Kräftig'?1.38:$('bodyType').value==='Schlank'?.85:1)+') scale('+($('playerType').value==='Kind'?.77:$('playerType').value==='Jugendlich'?.89:1)+')';a.querySelector('.head').style.borderTopWidth=$('appearance').value==='Mädchen / Frau'?'11px':'6px';const button=$('rotateAvatar');if(button){button.hidden=!window.Arena3D?.preview?.({style:state.player.style,hat:$('headwear').value,neck:$('necklace').value,ears:$('earrings').value,skin:$('skin').value,hair:$('hair').value,cut:$('hairCut').value,shirt:$('shirt').value,body:$('bodyType').value,type:$('playerType').value,appearance:$('appearance').value,face:$('faceType').value,kicks:state.street.shoe})}}
Object.keys(inputs).filter(id=>!['playerName','role'].includes(id)).forEach(id=>$(id).addEventListener('input',updateAvatar));if($('rotateAvatar'))$('rotateAvatar').onclick=()=>window.Arena3D?.turnPreview?.(Math.PI/4);
function renderPlayer(){
 for(const [key,slot] of [['headwear','hat'],['necklace','neck']]){
  const el=$(key);
  for(const [i,[name,cat,value]] of market.entries())if(slot===cat&&state.street.shop.includes(i)&&!el.querySelector('option[value="'+value+'"]')){
   const o=document.createElement('option');o.value=value;o.textContent=tr(name);el.appendChild(o);
  }
 }
 for(const [id,k] of Object.entries(inputs))$(id).value=state.player[k];draft=state.player.alloc.slice();$('alloc').innerHTML=ATTR.map((a,i)=>'<div class="stat"><label for="stat'+i+'">'+tr(a)+'</label><input id="stat'+i+'" type="range" min="0" max="25" value="'+draft[i]+'"><output id="out'+i+'"></output></div>').join('');for(let i=0;i<ATTR.length;i++)$('stat'+i).oninput=()=>{const left=POINTS-draft.reduce((a,b)=>a+b,0)+draft[i];draft[i]=Math.min(+$('stat'+i).value,left);$('stat'+i).value=draft[i];updatePoints()};$('roster').innerHTML=['Mitspieler 1','Mitspieler 2','Torwart'].map((a,i)=>'<label class="label" for="mate'+i+'">'+tr(a)+'</label><select id="mate'+i+'" style="margin-bottom:8px">'+ROSTER.map((p,j)=>j>=regularRoster&&!state.street.crew.includes(j-regularRoster)?'':'<option value="'+j+'" '+(state.roster[i]===j?'selected':'')+'>'+p.name+' · '+tr(p.style)+'</option>').join('')+'</select>').join('');updateAvatar();updatePoints();$('saveMessage').textContent=''}
$('role').addEventListener('change',()=>{const presets={Allrounder:[10,10,10,10,10],Techniker:[8,5,6,10,21],Sprinter:[22,6,6,6,10],Abwehrchef:[6,5,24,9,6],Torjäger:[10,22,4,5,9]};draft=(presets[$('role').value]||presets.Allrounder).slice();draft.forEach((n,i)=>$('stat'+i).value=n);updatePoints()});
const roleNotes={
 Allrounder:'Ausgewogen bei Antritt, Ballführung und Kontakt.',
 Techniker:'Engere Ballführung und schnellere Richtungswechsel.',
 Sprinter:'Stärkerer Sprint, aber der Ball liegt weiter vor dem Fuß.',
 Abwehrchef:'Mehr Reichweite im Zweikampf und mehr Standfestigkeit.',
 Torjäger:'Kürzere Ladezeit für den Powerschuss.'
};
function updatePoints(){
 $('roleNote').textContent=tr(roleNotes[$('role').value]||roleNotes.Allrounder)+' · '+tr(specials[$('role').value]||specials.Allrounder);
 draft.forEach((v,i)=>$('out'+i).textContent=clamp(40+v+state.player.trained[i],40,95));$('points').textContent=tr((POINTS-draft.reduce((a,b)=>a+b,0))+' von '+POINTS+' Startpunkten verfügbar')}
$('savePlayer').onclick=()=>{const r=[0,1,2].map(i=>+$('mate'+i).value);if(new Set(r).size!==3){$('saveMessage').textContent=tr('Bitte drei unterschiedliche Kaderspieler wählen.');return}for(const [id,k] of Object.entries(inputs))state.player[k]=$(id).value.trim()||'Alex';state.player.alloc=draft.slice();state.roster=r;$('saveMessage').textContent=tr(save()?'Spieler und Team gespeichert.':'Nur für diese Sitzung gespeichert (Speicher nicht verfügbar).');updatePoints()};
const schedule=[[1,2,3],[2,1,3],[3,1,2],[1,3,2],[2,3,1],[3,2,1]];
const rank=c=>c.rows.slice().sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.i-b.i);
function resultRow(c,a,b,ga,gb){let x=c.rows[a],y=c.rows[b];x.p++;y.p++;x.gf+=ga;x.ga+=gb;y.gf+=gb;y.ga+=ga;x.pts+=ga>gb?3:ga===gb?1:0;y.pts+=gb>ga?3:ga===gb?1:0}
const opponentStyles=['Pressing','Kombinationsspiel','Konter'];
const seasonGoals=['Zwei Tore erzielen','Ohne Gegentor gewinnen','Drei Kombinationen','Zwei Tricks schaffen','Einen Rückstand aufholen','Das Finale gewinnen'];
function leagueResult(a,b,match=null){
 const c=initLeague();if(c.done||c.day>=6)return;
 const [opp,x,y]=schedule[c.day];
 const bonus=!!match&&[a>=2,a>b&&b===0,match.combos>=3,match.tricks>=2,match.trailed&&a>=b,a>b][c.day];
 if(bonus)state.stars=Math.min(9999,state.stars+1);
 c.fixtures[c.day]={a,b,bonus};
 resultRow(c,0,opp,a,b);resultRow(c,x,y,Math.floor(rnd()*4),Math.floor(rnd()*4));
 c.day++;
 if(c.day===6){
  c.done=true;
  const place=rank(c).findIndex(p=>p.i===0)+1;
  if(c.league===1&&place===1)c.champions++;
  c.history=[{season:c.season,league:c.league,place,points:c.rows[0].pts,goals:c.rows[0].gf},...c.history].slice(0,8);
 }
 save();renderCareer();return bonus;
}
function seasonBoard(c){
 $('fixtureList').innerHTML=schedule.map(([opp],i)=>{
  const f=c.fixtures[i],now=i===c.day;
  const score=f?f.a+' : '+f.b+(f.bonus?' ★':''):now?'▶':'–';
  return '<li class="'+(now?'current':f?f.a>f.b?'won':f.a<f.b?'lost':'draw':'')+'"><b>'+(i+1)+'</b><span>'+tr(c.rows[opp].name)+'</span><strong>'+score+'</strong></li>';
 }).join('');
 const mission=$('mission');
 mission.textContent=c.done?tr('Saisonziele')+' · '+c.fixtures.filter(f=>f?.bonus).length+' / 6':
  '★ '+tr(seasonGoals[c.day])+' · '+tr('Gegner')+' – '+tr(opponentStyles[c.day%3]);
 $('careerArchive').hidden=!c.history.length;
 $('seasonLog').innerHTML=c.history.map(h=>'<li>'+tr('Saison')+' '+h.season+' · '+tr('Liga')+' '+h.league+' · '+tr('Platz')+' '+h.place+' · '+h.points+' '+tr('Pkt.')+' · '+h.goals+' '+tr('Tore')+'</li>').join('');
}
function renderCareer(){const c=initLeague();seasonBoard(c);const r=rank(c),pos=r.findIndex(p=>p.i===0);$('leagueTitle').textContent=tr('Liga '+c.league+' · '+names[3-c.league]);$('seasonInfo').textContent=tr('Saison '+c.season+' · Spieltag '+Math.min(c.day+1,6)+' / 6 · Meistertitel: '+c.champions);$('leagueTable').innerHTML=r.map((p,i)=>'<tr class="'+(p.i===0?'mine':'')+'"><td>'+(i+1)+'. '+tr(p.name)+'</td><td>'+p.p+'</td><td>'+((p.gf-p.ga)>0?'+':'')+(p.gf-p.ga)+'</td><td>'+p.pts+'</td></tr>').join('');$('careerNote').textContent=tr(c.done?(pos===0?(c.league===1?'Meister!':'Aufstieg in Liga '+(c.league-1)+'!'):pos===3&&c.league<3?'Abstieg in Liga '+(c.league+1):'Klassenerhalt.'):'Tabellenplatz '+(pos+1)+' · '+(isFull()?'Vollversion':'Karriere-Vorschau'));$('nextMatch').textContent=tr(c.done?'Saison abgeschlossen.':'Dein Team gegen '+c.rows[schedule[c.day][0]].name);$('careerStart').hidden=c.done;$('newSeason').hidden=!c.done}
$('newSeason').onclick=()=>{const c=initLeague();if(!c.done)return;const pos=rank(c).findIndex(p=>p.i===0);if(pos===0)c.league=Math.max(1,c.league-1);if(pos===3)c.league=Math.min(3,c.league+1);c.season++;c.day=0;c.rows=[];c.done=false;initLeague();save();renderCareer()};
$('careerStart').onclick=()=>{const c=initLeague();if(!c.done)startGame({...settings,format:'team',difficulty:leagueGrade(c.league,schedule[c.day][0]),field:c.league===3?'ash':c.league===2?'hall':'cage',seconds:90,career:true,rivalStyle:c.day%3,opponent:c.rows[schedule[c.day][0]].name})};
const canvas=$('canvas'),ctx=canvas.getContext('2d');const W=1000,H=618,CX=500,CY=309;let L=65,R=935,T=65,B=553;
let g=null,frame=0,last=0,acc=0,keys={},pad={x:0,y:0,id:null},sprint=false,shotHeld=false,hold=0,raf=0;const vec=(x,y)=>{const m=hypot(x,y);return m>0?[x/m,y/m]:[0,0]},dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const bigGoal=()=>g.cfg.duelMode==='keepers'?true:g.cfg.drill?['penalty','shot','free','aerial'].includes(g.cfg.drill):g.cfg.format==='team';
const goalHalf=()=>bigGoal()?86:g.cfg.drill?45:34;
const crossbar=()=>bigGoal()?49:25;
const groundReach=b=>(b.z||0)<=18;
const getActive=()=>g.players.find(p=>p.id===g.active);
function makePlayer(team,i,x,y,stats,look={},gk=false){return {id:team*10+i,team:i===-1?2:team,i,x,y,homeX:x,homeY:y,vx:0,vy:0,dx:team===0?1:-1,dy:0,stats:[...stats.slice(0,4),stats[4]??50],look,gk,energy:1,stun:0,skill:0,slide:0,slideCD:0,bumpCD:0,trickCD:0,protect:0,cool:0,run:0,action:null,actionT:0}}
function makeTeams(){const cfg=g.cfg,arr=[];const formation=cfg.formation==='wide'?[[315,190],[315,428],[420,CY]]:[[265,CY],[380,190],[420,428]];for(let t=0;t<2;t++){const mirror=x=>t?1000-x:x;const lv=eased(cfg.difficulty),other=[48+lv*10,50+lv*11,47+lv*10,50+lv*8,45+lv*12].map(Math.round);const add=(i,x,y,s,l,k=false)=>arr.push(makePlayer(t,i,mirror(x),y,s,l,k));const own=state.player;const target=cfg.drill?cfg.trainingTarget:'own';const ownLook=targetLook(target);if(cfg.format==='duel'){add(0,CX-(R-L)*.29,CY,t?other:targetStats(target),t?{}:ownLook);continue}const m=cfg.crew||state.roster;for(let i=0;i<3;i++){const pp=ROSTER[m[Math.max(0,i-1)]];add(i,CX+(formation[i][0]-CX)*(R-L)/870,CY+(formation[i][1]-CY)*(B-T)/488,t?other:i===0?strength():trainedStrength(m[Math.max(0,i-1)]),t?{}:i===0?ownLook:{skin:pp.skin,hair:'#36251b',...pp.look,shirt:own.shirt})}add(3,L+33,CY,t?other:trainedStrength(m[2]),t?{}:{skin:ROSTER[m[2]].skin,face:ROSTER[m[2]].look.face},true)}return arr}
// What a player without the full game may start: 'free' always, a key for one
// complete trial round, or null. Keys name the offer, not each of its variants.
function taste(cfg){
 if(cfg.story!=null)return cfg.story<3?'free':null;
 if(cfg.tour)return state.street.tour?.zone===0?'cup:'+cfg.round:null;
 if(cfg.yard)return 'yard';
 if(cfg.drill)return cfg.drill==='slalom'?'free':'drill:'+cfg.drill;
 if(cfg.career)return 'career';
 if(cfg.online)return 'online';
 if(cfg.versus)return 'versus';
 if(cfg.format==='team')return cfg.field==='grass'?'free':'match:team:'+cfg.field;
 return 'match:duel:'+(cfg.duelMode||'classic');
}
function startGame(cfg){const opened=performance.now();window.Arena3D?.closePreview?.();if(g)endGame();window.Arena3D?.stopStage?.();alike=!!cfg.online;let trial=null;if(nativeMode()&&!isFull()&&!cfg.online){trial=taste(cfg);if(trial!=='free'&&(!trial||state.trials[trial])){page('full');$('iapStatus').textContent=tr(trial?'Die Proberunde ist verbraucht.':'Das gehört zur Vollversion.');return}if(trial==='free')trial=null}window.SFX?.init();window.SFX?.scene?.('game');cfg={...cfg,signature:cfg.signature||settings.signature,weather:cfg.field==='hall'||cfg.drill?'clear':cfg.weather||settings.weather,switching:allowed.switching.includes(cfg.switching)?cfg.switching:settings.switching,tempo:allowed.tempo.includes(cfg.tempo)?cfg.tempo:settings.tempo,trainingTarget:cfg.drill&&targetValid(cfg.trainingTarget)?cfg.trainingTarget:'own',difficulty:clamp(Number(cfg.difficulty)||0,-1,3),seconds:clamp(+cfg.seconds||90,10,180)};const dims=FIELDS[cfg.field].size;
 cfg.duelMode=cfg.format==='duel'&&!cfg.drill&&['battle','keepers','freestyle','tunnel'].includes(cfg.duelMode)?cfg.duelMode:'classic';
 const [width,height]=cfg.drill?[870,488]:cfg.format==='duel'?dims.map(n=>Math.round(n*.75)):dims;
 L=CX-width/2;R=CX+width/2;T=CY-height/2;B=CY+height/2;
 $('award35').hidden=true;g={cfg,goals:[],bounds:{l:L,r:R,t:T,b:B},players:[],active:0,ball:{x:CX,y:CY,z:0,vz:0,spin:0,vx:0,vy:0,owner:null,last:null,lock:0,power:0},score:[0,0],time:cfg.seconds,elapsed:0,power:cfg.format==='team'?40:0,tricks:0,drillCount:0,paused:false,done:false,message:'',msgTime:0,restart:0,trail:[],particles:[],replayFrames:[],combos:0,shotCount:0,aiClock:0,accum:0};$('filmControls').hidden=$('filmList').hidden=true;g.trial=trial;g.street={bank:[0,0],goals:[0,0],last:[{},{}],fresh:[null,null],cross:[null,null],kick:null};
 g.teach=cfg.guide?{done:{},now:'run',ok:0,ran:0,fast:0,clock:0}:null;$('earned').hidden=true;
 for(const id of ['stick','pass','trick','sprint','shoot'])$(id).classList.remove('teach');
 g.club=null;g.rage=0;g.flow={n:0,last:null,until:0};
 if(cfg.format==='team'&&!cfg.drill){
  g.club=clubs.find(c=>c.name===cfg.opponent)||clubs[cfg.club==='random'?Math.floor(rnd()*clubs.length):cfg.club]||null;
  if(g.club){cfg.opponent=g.club.name;cfg.rivalStyle=g.club.style}
 }
 g.spots=groundSpots(cfg);g.saves=[];g.home=homeLook();g.players=makeTeams();g.goalSize=goalHalf();
 if(!cfg.drill&&cfg.format==='team')for(const p of g.players){
  if(p.gk)continue;
  p.job=p.team?['creator','wing','stopper'][(p.i+(cfg.rivalStyle||0))%3]:
   p.i?['wing','creator','stopper','finisher','creator'][(cfg.crew||state.roster)[p.i-1]]||['wing','creator','finisher'][streetRival((cfg.crew||state.roster)[p.i-1]-regularRoster)?.kind]:
    ({Sprinter:'wing',Abwehrchef:'stopper',Torjäger:'finisher',Techniker:'creator'})[state.player.role];
  if(p.team){const stat={wing:0,creator:3,stopper:2}[p.job];p.stats[stat]+=6}
  if(p.team&&g.club){
   p.stats=p.stats.map((v,i)=>clamp(v+g.club.bias[i]+(p.i===0&&(i===1||i===4)?4:0),35,95));
   p.look=clubLook(g.club,p.i,state.player.shirt);p.star=p.i===0;
  }
 }
 if(cfg.duelMode==='keepers'){
  for(const t of [0,1])g.players.push(makePlayer(t,3,t?R-33:L+33,CY, t?[56,57,Math.round(56+eased(cfg.difficulty)*6),Math.round(58+eased(cfg.difficulty)*6),50]:trainedStrength(state.roster[2]),t?{}:{skin:ROSTER[state.roster[2]].skin},true));
 }
 if(isDuel()){
  const op=g.players[1],r=streetRival(cfg.rival??cfg.yardActor);
  if(r){op.look={...r.look};op.stats=r.s.slice()}
  op.persona=r?.kind??clamp(cfg.difficulty,0,2);
 }
 if(cfg.versus){cfg.control='simple';cfg.opponent=tr('Spieler 2');for(const u of g.players)u.stats=[62,60,60,60,62];if(cfg.online){cfg.opponent=cfg.online.names[1];g.players.forEach((u,i)=>u.look={...cfg.online.looks[i]});window.Online.prepare(g)}}
 $('match').classList.toggle('versus',!!cfg.versus);$('match').classList.toggle('online',!!cfg.online);$('match').classList.toggle('guest',cfg.online?.me===1);if(cfg.versus)duoHands();
 if(cfg.drill)setupDrill();else kickoff(0);$('match').hidden=false;$('app').hidden=true;$('overlay').hidden=true;$('trick').hidden=!!cfg.drill&&cfg.drill!=='tricks';$('pass').hidden=!!cfg.drill&&cfg.drill!=='tackle'&&cfg.drill!=='aerial';$('meterLabel').textContent=tr(cfg.format==='duel'?'STYLE':'POWER');window.Diag?.begin((cfg.drill||cfg.format)+' '+cfg.field,opened);$('matchKind').textContent=tr(cfg.drill?DRILLS.find(d=>d.id===cfg.drill).name:cfg.career?'Liga '+state.career.league:cfg.format==='team'?'3+1':cfg.duelMode==='classic'?'1 gegen 1':rules35[cfg.duelMode][0]);$('ownLabel').textContent=String(cfg.online?.names[0]||targetName(cfg.trainingTarget)||'DU').slice(0,12);$('opponentLabel').textContent=tr(cfg.drill?'ÜBUNG':(cfg.opponent||'KI'));$('goalInfo').textContent=tr(cfg.drill?'Trainingsziel →':'Angriff nach rechts →');resetInput();if(cfg.drill)notify(DRILLS.find(d=>d.id===cfg.drill).note,1.4);if(!cfg.drill){g.cinematic={type:'intro',t:0,duration:streetRival(cfg.rival)?2.38:1.05};sfx('whistle')}window.Arena3D?.begin(g);walkIn();g.chase=!cfg.versus&&(!!cfg.drill||settings.view!=='side')&&!!window.Arena3D?.ready;cameraLabel();if(cfg.drill)$('goalInfo').textContent=tr('Trainingsziel →');if(cfg.brief&&briefs[cfg.drill])showBrief();last=performance.now();acc=0;render();raf=requestAnimationFrame(loop)}
const releasePointers=[];
function resetInput(){clearSkills();dropDevice();if(g){g.tapPass=null;g.sprintTap=null;g.strikeStyle=g.aimAngle=null;g.destination=null;g.passHold=null;if(g.chain)g.chain.queued=null}for(const release of releasePointers)release();resetDuo();keys={};pad={x:0,y:0,id:null};sprint=false;shotHeld=false;hold=0;$('knob').style.transform='none';document.querySelectorAll('.actions button').forEach(b=>b.classList.remove('active'))}
// The action clock and intended facing are visual metadata only; ball physics is unchanged.
function pose(p,action,seconds,dx=p.dx,dy=p.dy){p.contactAim=null;p.action=action;p.actionT=seconds;p.actionDuration=seconds;p.actionDx=dx;p.actionDy=dy;p.actionSerial=(p.actionSerial||0)+1}
function replayFrame(){const b=g.ball;return {x:b.x,y:b.y,z:b.z||0,p:b.power>0,timed:b.delivery?.timed,signature:b.delivery?.signature,players:g.players.map(q=>({id:q.id,x:q.x,y:q.y,dx:q.dx,dy:q.dy,run:q.run,drive:q.drive,stun:q.stun,slide:q.slide,slideSide:q.slideSide,skill:q.skill,action:q.action,actionT:q.actionT,actionDuration:q.actionDuration,actionDx:q.actionDx,actionDy:q.actionDy,actionSerial:q.actionSerial,impactSerial:q.impactSerial,contactAim:q.contactAim,dive:q.dive,flip:q.flip,blown:q.blown,moveSide:q.moveSide,lean:q.lean,brake:q.brake,plant:q.plant,guard:q.guard,shoulder:q.shoulder,jolt:q.jolt,brace:q.brace,boot:q.boot,toe:q.toe,instep:q.instep,gait:q.gait,trap:q.trap,trapSide:q.trapSide,receive:q.receive,signature:q.signature,feet:q.feet,technique:q.technique}))}}

// Score a beat on the exit, never for touching a button in front of a defender.
function queueBeat(p,move,contested){
 const st=g.street,t=p.team,r=g.players[1-t],dir=t?-1:1;
 if(!['battle','freestyle','tunnel'].includes(g.cfg.duelMode)&&move!=='nutmeg')return;
 if(contested&&(r.x-p.x)*dir>=-8){
  st.cross[t]={id:p.id,start:p.x,line:r.x,at:g.elapsed,move};
 }else if(g.cfg.duelMode==='freestyle')st.fresh[t]={move,until:g.elapsed+.36,serial:p.actionSerial};
}
function stylePoint(t,move,n){
 const s=g.street,repeat=g.elapsed-(s.last[t][move]??-10)<3.2;
 if(repeat)return;
 s.last[t][move]=g.elapsed;
 if(g.cfg.duelMode==='battle')s.bank[t]=Math.min(15,s.bank[t]+n);
 else if(g.cfg.duelMode==='freestyle')g.score[t]+=n;
 else return;
 s.kick={t,move,n,until:g.elapsed+.93};sfx('link');
}
function checkBeats(){
 const s=g.street;
 for(const t of [0,1]){
  const p=g.players[t],r=g.players[1-t],f=s.fresh[t],c=s.cross[t],dir=t?-1:1;
  if(f){
   if(g.ball.owner!==p.id||p.actionSerial!==f.serial)s.fresh[t]=null;
   else if(g.elapsed>=f.until){stylePoint(t,f.move,1);s.fresh[t]=null}
  }
  if(!c)continue;
  if(g.ball.owner!==p.id||g.elapsed-c.at>1.65){s.cross[t]=null;continue}
  if((p.x-c.start)*dir<21||(p.x-r.x)*dir<9||(p.x-c.line)*dir<3)continue;
  const n=c.move==='nutmeg'?3:['flickfire','heel','pop','rainbow','around','sombrero'].includes(c.move)?2:1;
  if(c.move==='nutmeg'&&!t)g.nutmegs=(g.nutmegs||0)+1;
  if(g.cfg.duelMode==='tunnel'&&c.move==='nutmeg'){
   g.score[t]++;s.cross=[null,null];kickoff(1-t);sfx('link');notify('TUNNEL! +1',1.45);return;
  }
  stylePoint(t,c.move,n);s.cross[t]=null;
 }
}
function streetGoal(team){
 const s=g.street;
 s.goals[team]++;
 const n=g.cfg.duelMode==='battle'?1+s.bank[team]:1;
 g.score[team]+=n;s.bank=[0,0];s.kick=null;
 return n;
}
function renderStreetGame(){
 const box=$('streetHUD'),s=g.street;
 const rule=g.cfg.duelMode;
 box.hidden=!isDuel()||!!g.cinematic||(!g.overtime&&!['battle','freestyle','tunnel'].includes(rule));
 if(!box.hidden){
  const k=s.kick;
  box.textContent=g.overtime?tr('Nächstes Tor gewinnt'):k&&g.elapsed<k.until?
   (k.t?g.cfg.opponent||tr('KI'):state.player.name)+' +'+k.n+' · '+tr(tricks[k.move]||'Jonglieren'):
   rule==='tunnel'?tr('Tunnelduell')+' · '+(g.cfg.control==='pro'?'R ↓ ↑':tr('TRICK')):rule==='battle'?tr('Bonus')+'  +'+s.bank[0]+' | +'+s.bank[1]:'FREESTYLE';
 }
}

function takeKickoff(){
 if(!g?.awaitKick||g.paused||g.done)return;
 g.awaitKick=false;g.kickWait=0;g.duel.since=g.elapsed;g.msgTime=0;
}
// Five grades from -1 to 3. Each table names three anchors; the grades sit on
// the line through them, the outer ones a little beyond.
function tier(list,level=g.cfg.difficulty){
 const [a,b,c]=list,v=[-.5,.2,.87,1.27,1.9,2.35],i=clamp(level+1,0,5),o=Math.min(4,Math.floor(i)),n=v[o]+(v[o+1]-v[o])*(i-o);
 return n<0?Math.max(0,a+(a-b)*-n):n>2?Math.max(c*.5,c+(c-b)*(n-2)):n<1?a+(b-a)*n:b+(c-b)*(n-1);
}
// Strength and pace of opponents: even steps, so that each grade is a little
// harder than the one before instead of a wall after the second.
function eased(level){
 // With three team mates around the ball strength counts for less than alone.
 const v=g?.cfg.format!=='team'?[-.9,.2,.5,1,1.65,2]:[-.9,.2,.7,1.05,1.6,2.05],i=clamp(level+1,0,5),n=Math.min(4,Math.floor(i));
 return v[n]+(v[n+1]-v[n])*(i-n);
}
// Leagues and street rivals have a strength of their own. The chosen grade
// moves it up or down, with the middle one as it always was.
function graded(base){return clamp(base+settings.difficulty-1,-1,3)}
// Within a league the clubs differ: the third one named is the team to beat.
function leagueGrade(league,club){return graded(3-league)+[0,.25,.5][club-1]}
// Optional rule in every duel: a goal counts only when the ball was last
// played beyond a line between the centre and the goal. Null: no such line.
function shotLine(team){
 const part={half:.5,near:.7}[g.cfg.line],mid=(L+R)/2;
 if(!part||!isDuel()||g.cfg.duelMode==='tunnel')return null;
 return team?mid-(mid-L)*part:mid+(R-mid)*part;
}
function pastLine(team,x){const l=shotLine(team);return l===null||(team?x<=l:x>=l)}
// Buzz, sound and words the moment the ball is carried across.
function watchLine(){
 const l=shotLine(0);g.lines=l===null?null:[l,shotLine(1)];if(!g.lines)return;
 const b=g.ball,own=b.owner!=null&&b.owner===g.active&&!getActive()?.gk,free=own&&pastLine(0,getActive().x);
 if(free&&!g.lineFree&&!g.cinematic&&!(g.elapsed-(g.lineAt??-9)<1.4)){
  g.lineAt=g.elapsed;window.Haptics?.play('medium');sfx('line');notify('SCHUSS FREI!',.7);
 }
 // A little slack, so that dribbling along the line doesn't flicker.
 if(free||!own||getActive().x<l-14)g.lineFree=free;
}
function isDuel(){return g.cfg.format==='duel'&&!g.cfg.drill}
function passToMe(){
 const d=g.ball.delivery;
 return !g.cfg.drill&&g.ball.owner===null&&d?.kind==='pass'&&!d.team&&d.to===g.active&&g.elapsed-d.sent<1.6?d:null;
}
function prepareDirect(p,d,aimY){
 const [x,y]=controls();
 const [nx,ny]=Number.isFinite(aimY)?vec(R-p.x,aimY-p.y):hypot(x,y)>.12?onward(p,vec(x,y)):[1,0];
 d.direct={nx,ny,at:g.elapsed,heel:!isDuel()&&p.dx*nx+p.dy*ny<-.62&&d.kind==='pass'};g.destination=null;g.oneTwo=null;
 notify('DIREKT!',.42);
}
function give(p){
 if(g.strike&&g.strike.id!==p.id)cancelStrike();
 g.trail.length=0;
 if(p.id!==g.ball.owner){
  g.tapPass=null;
  if(!p.team)g.autoPick=g.candidate=null;
  clearSkills();
  g.chain=null;p.feet=false;p.exitBurst=0;p.touch=null;p.guard=p.toe=0;p.received=g.elapsed;
  if(g.duel){g.duel.marker=null;g.duel.pressure=0;g.duel.shield=false;g.duel.rush=null}
 }
 g.passHold=null; if(isDuel()&&p.id!==g.ball.owner){
  const d=g.duel;
  d.cue=null;d.since=g.elapsed;d.wind=null;d.pressure=0;d.shield=false;d.block=0;
  if(p.team===0){d.restartAttack=false;d.escape=null;d.breakUntil=0}
  if(g.ball.owner!==null){
   g.destination=null;
   if(p.team===1&&!g.cfg.versus){
    const me=getActive();me.bumpCD=0;me.energy=Math.max(.56,me.energy);
    notify('JAGEN HALTEN!',.95);
   }
  }
 }
 if(shotHeld&&g.charger!==p.id)cancelShot();const b=g.ball;const delivery=b.delivery;
 p.receive=null;
 const direct=delivery?.to===p.id&&delivery.direct&&g.elapsed-delivery.direct.at<1.25&&p.stun<=0&&p.slide<=0;
 if(delivery?.to===p.id&&!p.gk&&!direct){
  const high=delivery.kind==='cross',height=high?Math.min(b.z,45):Math.min(b.z,18);
  const kind=high?'chest':height>9?'thigh':'boot';
  p.receive={kind,height,start:g.elapsed,duration:high?.27:height>9?.19:.14};
  if(kind==='thigh')pose(p,'thigh',.33,p.dx,p.dy);
 }
 if(delivery?.team===p.team&&!p.gk&&delivery.from!==p.id){
  p.trap=.21;p.trapSide=Math.sign(p.dy*b.vx-p.dx*b.vy)||1;
  p.vx+=b.vx*.052;p.vy+=b.vy*.052;
 }
 if(delivery?.kind==='push'&&delivery.from===p.id){
  p.trap=.17;p.trapSide=Math.sign(p.dx*b.vy-p.dy*b.vx)||1;p.exitBurst=.10;
 }
 if(delivery?.kind==='bank'&&delivery.from===p.id&&delivery.banks===1&&p.team===0){
  energise(18);g.combos++;notify('BANDEN-KOMBO!',.82);sfx('bank');
 }
 if(g.oneTwo&&(g.oneTwo.to!==p.id||delivery?.from!==g.oneTwo.from))g.oneTwo=null;if(delivery&&p.team===0&&delivery.team===0&&p.id!==delivery.from&&delivery.kind==='pass'&&!p.gk&&!g.players.find(u=>u.id===delivery.from)?.gk&&!g.cfg.drill&&(delivery.banks||dist(p,delivery.origin)>52)){flow(delivery.banks?'bank':delivery.through?'through':delivery.heel?'heel':delivery.back?'back':'pass');energise(10+(delivery.banks?12:0));g.combos++;if(delivery.banks)notify('BANDEN-KOMBO!',1.0)}if(delivery?.kind==='pass'&&delivery.team===p.team&&delivery.from!==p.id)g.assist={from:delivery.from,to:p.id,at:g.elapsed};if(p.team===1&&!g.cfg.drill){g.flow.n=0;g.flow.last=null;if(delivery?.kind==='pass'&&delivery.team===1&&delivery.from!==p.id)warm(7)}b.delivery=null;b.owner=p.id;b.last=p.id;b.vx=b.vy=b.z=b.vz=b.spin=0;b.power=0;b.lock=b.scramble=0;p.protect=g.cfg.versus?.5:isDuel()?(p.team===0?.85:.22):.36;if(p.team===0&&!p.gk)g.active=p.id;
 if(p.receive)b.z=p.receive.height;
 if(direct&&p.team===0){
  const {nx,ny}=delivery.direct;
  const bankReturn=delivery.kind==='bank',timed=bankReturn&&delivery.direct.timed;
  const speed=(491+p.stats[1]*2.55)*(timed?1.26:1);
  const heel=delivery.direct.heel;
  windUp(p,{nx,ny,pow:false,loft:heel?23:timed?38:65,spin:0,speed:heel?speed*.74:speed,direct:true,heel,bankReturn,timed},.084);
 }
}
function shotImpact(speed){
 if(speed<700)return;
 const force=clamp((speed-650)/330,0,1);
 g.recoil={at:g.elapsed,force};
 if(speed>=820)g.impact=Math.max(g.impact||0,.042);
}
function release(p,dx,dy,speed,power=false,kind="shot",loft=0,spin=0){
 cancelStrike();
 clearSkills();g.chain=null;if(g.duel)g.duel.rush=null;
 g.tapPass=g.passHold=null;g.oneTwo=null;if(shotHeld)cancelShot();const b=g.ball;b.from=p.x;let [nx,ny]=vec(dx,dy);if(!nx&&!ny)nx=p.team===0?1:-1;b.x=clamp(p.x+nx*23,L+1,R-1);b.y=clamp(p.y+ny*23,T+1,B-1);b.vx=nx*speed;b.vy=ny*speed;b.z=0;b.vz=loft;b.spin=spin;b.owner=null;b.last=p.id;b.scramble=0;b.lock=.28;b.power=power?1.1:0;b.delivery={team:p.team,from:p.id,kind,sent:g.elapsed,banks:0,origin:{x:p.x,y:p.y}};if(p.id===g.active)taught(kind==='pass'?'pass':'shoot');p.cool=.35;pose(p,kind==="pass"?"pass":power?"power":"shot",power?.58:.32,nx,ny);g.trail=[]}
function kickoff(team){
 g.recoil=null;
 g.street.cross=[null,null];g.street.fresh=[null,null];g.runs=g.accent=null;g.out=g.strike=g.deadBall=g.collision=g.throwIn=g.boardFlash=g.special=g.bite=null;
 g.chain=null;
 g.awaitKick=!!g.liveMatch&&(team===0||!!g.cfg.versus);
 g.duel={pressure:0,opened:g.elapsed,restartAttack:team===1,wind:null,since:g.elapsed,shield:false,block:0,blockCD:0};
 g.oneTwo=null;g.destination=g.candidate=null;g.keepSelection=0;g.autoPick=null;g.msgTime=0;for(const p of g.players){p.x=p.homeX;p.y=p.homeY;p.vx=p.vy=0;p.gait=p.instep=p.trap=0;p.exitBurst=0;p.receive=null;p.route=null;p.blown=null;p.flip=false;p.signature=p.feint=p.cover=p.dive=p.touch=p.fall=null;p.drive=p.brake=p.lean=p.guard=p.shoulder=0;p.energy=1;p.sprinting=false;p.bankCD=p.slideCD=p.bumpCD=p.trickCD=p.skill=p.cutUntil=p.cool=0;p.stun=p.slide=p.protect=p.actionT=0;p.action=null;p.dx=p.team===0?1:-1;p.dy=0}// Start with two passing lanes in view, even on a narrow phone.
 for(const mate of g.players)if(mate.team===team&&!mate.gk&&mate.i>0){
  mate.x=CX+(team?1:-1)*(mate.i===2?26:116);
  mate.y=CY+(mate.i===2?1:-1)*Math.min(135,(B-T)*.2);
 }
 const p=g.players.find(p=>p.team===team&&!p.gk);p.x=CX;p.y=CY;
 g.active=team===0?0:nearestDefender(p).id;
 g.ball.delivery=null;give(p);g.ball.x=CX+p.dx*21;g.ball.y=CY+10;g.restart=g.awaitKick?0:.65;g.trail=[];g.replayFrames=[]}
// Before a drill: what to do and with which button. The clock waits, and the
// first touch of a control starts it just like the button does.
const briefs={
 slalom:['Dribble in Schlangenlinien durch die Hütchen. Die Kreidelinie zeigt den Weg, der leuchtende Ring die nächste Stelle.',[['Linker Stick','laufen'],['SPRINT','schneller, aber schwerer zu lenken'],['Falsche Seite','+2 Sekunden'],['Hütchen umgestoßen','+1 Sekunde']]],
 penalty:['Triff dreimal vom Punkt. Der Torwart springt in eine Ecke.',[['Linker Stick oder Tipp ins Tor','Ziel wählen: links, rechts, hoch, flach'],['SCHUSS halten','länger halten schießt fester, nicht höher'],['SCHUSS loslassen','schießen']]],
 shot:['Lauf auf das Tor zu und triff dreimal.',[['Linker Stick','laufen und zielen'],['SCHUSS','halten für Kraft, loslassen zum Schießen'],['Grüne Linie','Der Schuss geht aufs Tor']]],
 tricks:['Oben siehst du die Bewegung. Mach sie mit dem rechten Stick nach.',[['Rechter Stick','kurz bewegen und loslassen'],['Zwei Pfeile','erst die eine, dann die andere Richtung']]],
 tackle:['Nimm dem Gegner viermal den Ball ab, abwechselnd mit Grätsche und Rempler. Lauf heran, bis er im Kreis steht.',[['GRÄTSCHE','wenn „Jetzt: GRÄTSCHE“ dasteht'],['REMPELN','ganz nah, wenn „Jetzt: REMPELN“ dasteht']]],
 free:['Triff zweimal an der Mauer vorbei. Daneben oder in die Mauer heißt: neuer Versuch.',[['Linker Stick','beim Halten von SCHUSS zielen'],['SCHUSS','loslassen zum Schießen']]],
 aerial:['Vier Flanken, vier Abschlüsse. Unten steht, welcher dran ist.',[['Während der Ball fliegt','die leuchtende Taste drücken'],['Reihenfolge','Kopfball, Flugkopfball, Seitfallzieher, Fallrückzieher']]]
};
function showBrief(){
 const d=DRILLS.find(d=>d.id===g.cfg.drill),[text,rows]=briefs[d.id];
 g.brief=true;$('briefTitle').textContent=tr(d.name);$('briefGoal').textContent=tr(d.note);$('briefText').textContent=tr(text);
 $('briefRows').innerHTML=rows.map(([a,b])=>'<dt>'+tr(a)+'</dt><dd>'+tr(b)+'</dd>').join('');
 const rec=state.trainingRecords[g.cfg.trainingTarget+':'+d.id];
 $('briefMedal').textContent=tr('Gold')+' ≤ '+(d.sec*.45).toFixed(0)+' s · '+tr('Silber')+' ≤ '+(d.sec*.75).toFixed(0)+' s'+(rec?' · '+tr('Bestzeit')+' '+rec.best.toFixed(1)+' s':'');
 $('drillBrief').hidden=false;
}
function closeBrief(){
 $('drillBrief').hidden=true;if(!g?.brief)return;
 g.brief=false;last=performance.now();acc=0;sfx('whistle');
}
// Eight cones in one line, close enough for a real weave. Each has a side to
// pass on, shown by the chalk line. The second run starts on the other side.
const slalom={n:8,first:236,gap:78,wide:37,start:128,end:846};
// What to do this very moment, in the line under the pitch.
function drillCue(own){
 const id=g.cfg.drill;
 if(id==='tackle'){
  const me=g.players[0],o=g.players.find(q=>q.team===1),slide=tackleLabel()==='GRÄTSCHE';
  if(g.tackleReset||g.ball.owner!==o?.id)return 'Übung läuft';
  return dist(me,o)<=(slide?tackleReach(me):bumpReach(me))?'Jetzt zugreifen!':'Lauf in den Kreis';
 }
 if(!own)return 'Übung läuft';
 return {shot:'Lauf und schieß',free:'An der Mauer vorbei',penalty:'Triff vom Punkt'}[id]||'Übung läuft';
}
function setCones(){
 const run=g.run=g.drillCount>=slalom.n?1:0;g.drillCount=run*slalom.n;
 g.cones=Array.from({length:slalom.n},(_,i)=>({x:slalom.first+i*slalom.gap,y:CY,side:(i+run)%2?1:-1,ok:null,down:null}));
}
const nextCone=()=>g.cones?.[g.drillCount-g.run*slalom.n]||null;
function slalomStep(p){
 const b=g.ball,c=nextCone();
 for(const q of g.cones){
  if(q.down)continue;
  const d=dist(p,q)<15?p:b.owner===p.id&&dist(b,q)<10?b:null;
  if(!d)continue;
  const [x,y]=vec(q.x-d.x||.1,q.y-d.y);q.down={x,y,at:g.elapsed};
  g.time=Math.max(.1,g.time-1);p.vx*=.6;p.vy*=.6;notify('HÜTCHEN UMGESTOSSEN · +1 s',1);sfx('tackle');window.Haptics?.play('medium');
 }
 if(c&&p.x>c.x&&b.owner===p.id){
  c.ok=(p.y-c.y)*c.side>0;g.drillCount++;
  if(c.ok)sfx('link');else{g.time=Math.max(.1,g.time-2);notify('FALSCHE SEITE · +2 s',1);window.Haptics?.play('medium')}
 }
 if(!nextCone()&&p.x>slalom.end&&b.owner===p.id){
  if(g.run){checkDrill();return}
  sfx('goal');resetDrill();notify('ZWEITER LAUF · jetzt andersherum',1.5);
 }
}
const airLessons=['header','plunge','volley','bicycle'];
function serveCross(me){
 const k=g.drillCount,side=k%2?-1:1,wing=makePlayer(0,1,580,CY+side*196,[60,60,55,72,65],{shirt:me.look.shirt});
 g.players.push(wing);
 Object.assign(me,{x:k===3?668:[690,610,690][k],y:CY,dx:k===3?-1:1,dy:0,vx:0,vy:0,stun:0,slide:0,fall:null,actionT:0});
 const target={x:k===3?689:775,y:CY},ticks=96,t=ticks/60,z=k===2?43:me.look.type==='Kind'?51:62;
 const dx=target.x-wing.x,dy=target.y-wing.y;
 release(wing,dx,dy,(hypot(dx,dy)-23)/t+FIELDS[g.cfg.field].roll*.12*(ticks-1)/120,false,'cross',z/t+215*(t+1/60));
 Object.assign(g.ball.delivery,{to:0,target,z,ticks,remaining:ticks,finish:null});
 g.active=0;g.serveAgain=null;g.restart=.66;g.cleanFinish=false;
}
function setupDrill(){const id=g.cfg.drill;const me=g.players[0];g.players=[me];me.vx=me.vy=me.actionT=me.trickCD=0;me.action=me.feint=me.touch=null;
 if(id==='aerial'){serveCross(me);return}
 Object.assign(g.ball,{z:0,vz:0,vx:0,vy:0,delivery:null,spin:0});me.x=185;me.y=CY;me.dx=1;me.dy=0;me.stun=me.protect=me.slide=me.slideCD=me.bumpCD=0;if(id==='slalom'){me.x=slalom.start;me.y=CY;give(me);setCones()}else if(id==='tricks'){me.x=460;me.y=CY;g.players.push(makePlayer(1,0,515,CY,[40,40,40,40],{}));give(me)}else if(id==='tackle'){me.x=425;me.y=CY;const opp=makePlayer(1,0,535,CY,[48,45,50,45,50],{});g.players.push(opp);g.drillStarted=g.elapsed;give(opp);opp.protect=0;}else{me.x=id==='penalty'?685:id==='free'?635:420;me.y=id==='penalty'?CY-36:id==='free'?400:410;g.players.push(makePlayer(1,3,900,CY,[55,50,62,55],{},true));if(id==='free')for(let i=0;i<3;i++)g.players.push(makePlayer(1,i,775,345+i*37,[45,45,45,45],{}));give(me)}g.active=0;const carrier=g.players.find(p=>p.id===g.ball.owner)||me;g.ball.x=id==='penalty'?733:carrier.x+carrier.dx*20;g.ball.y=id==='penalty'?CY:carrier.y;}
// After a goal or a miss the ball runs out and the shooter takes it in. The
// clock stands still meanwhile, and only then the next ball is laid down.
const resting=()=>g.keeperReset>0||g.drillRest>0;
function restDrill(kind,secs){
 const me=g.players[0];cancelShot();g.drillRest=secs;
 me.vx=me.vy=0;me.mood=kind==='goal'?{kind:'cheer',at:g.elapsed+.12}:{kind:'regret',way:0,at:g.elapsed+.1};
}
function restStep(dt){
 const b=g.ball;g.drillRest-=dt;
 for(const u of g.players)if(u.gk&&u.dive)keeperDive(u,b,-1);
 if(b.owner===null){
  integrateFlight(b,FIELDS[g.cfg.field],dt);slowBall(b,FIELDS[g.cfg.field],dt);
  if(g.netHit){const k=exp(-9*dt);b.vx*=k;b.vy*=k;b.x=Math.min(b.x,R+19);b.y=clamp(b.y,CY-goalHalf()+3,CY+goalHalf()-3)}
 }
 if(g.drillRest<=0){g.players[0].mood=null;g.netHit=null;if(!checkDrill())resetDrill()}
}
function resetDrill(){if(!g||g.done)return;cancelShot();setupDrill();g.restart=.45;g.trail=[]}
function accent(kind,p,life=.42){
 g.accent={kind,id:p.id,at:g.elapsed,life,x:g.ball.x,y:g.ball.y,z:g.ball.z||0,side:p.moveSide||1};
}
function notify(text,secs=1.2){g.message=tr(text);g.msgTime=secs}
// Standard Gamepad mapping, shared action handlers with touch and keyboard.
// Axis dead zones and edge detection avoid repeated actions while held.
const device={x:0,y:0,buttons:[],id:null};
let padHeld=[];
function dropDevice(){
 cancelStroke("pad");
 if(g)g.padShape=false;
 if(device.buttons[2])cancelShot();
 if(device.buttons[0]&&g)g.passHold=null;
 if(device.buttons[5])sprint=false;
 Object.assign(device,{x:0,y:0,buttons:[],id:null});
}
function controller(){
 if(!g||g.paused||g.done||typeof navigator==='undefined'||!navigator.getGamepads)return;
 if(g.cfg.versus){duoPads();return}
 let pad;
 try{pad=Array.from(navigator.getGamepads()).find(p=>p&&p.mapping==='standard'&&p.axes.length>=4)}catch{}
 if(!pad){if(device.id!==null)dropDevice();return}
 if(device.id!==pad.index){dropDevice();device.id=pad.index}
 const [x,y,rx,ry]=pad.axes,d=hypot(x,y);
 const k=d<.19?0:Math.min(1,(d-.19)/.81)/d;
 device.x=x*k;device.y=y*k;
 const prior=device.buttons,now=pad.buttons.map(b=>b.pressed);
 // A button that is still down from the menu does nothing until it is released.
 now.forEach((down,i)=>{if(!down)padHeld[i]=false;else if(padHeld[i])now[i]=false});
 device.buttons=now;
 if(now[9]&&!prior[9]){padHeld=pad.buttons.map(b=>b.pressed);menuPad.buttons=padHeld.slice();pauseGame();return}
 if(now[0]&&!prior[0]&&skipIntro())padHeld[0]=true;
 if(now[5]&&!prior[5])sprintDown();
 if(!now[5]&&prior[5])sprint=false;
 if(now[0]&&!prior[0])passDown();
 if(!now[0]&&prior[0])passUp();
 if(now[2]&&!prior[2])charge();
 if(!now[2]&&prior[2])fire();
 if(now[1]&&!prior[1])trickAction();
 if(shotHeld&&g.ball.owner===g.active&&!g.cfg.drill&&!g.juggle&&hypot(rx,ry)>.27){
  strokes.pad=null;shapeShot(rx,ry);g.padShape=true;
 }else if(g.padShape){
  if(hypot(rx,ry)<.24){g.padShape=false;if(shotHeld)g.strikeStyle=null}
 }else sampleStick('pad',rx,ry);
}
const capture=(el,e)=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch{}};
// Two people, one phone: each side has its own stick and three buttons.
const duo=[0,1].map(()=>({x:0,y:0,pid:null,pad:[0,0],keys:{},sprint:false,hold:-1}));
let duoTurn=0;
// Online the own controls do not act at once. They are collected here and
// reach the match on both devices in the same frame.
const hand={x:0,y:0,pid:null,pad:[0,0],keys:{},held:0,latch:0},handBits={sprint:1,trick:2,shot:4};
const padOf=i=>g?.cfg.online?hand:duo[i];
function press(i,what){if(g?.cfg.online){hand.held|=handBits[what];hand.latch|=handBits[what]}else duoDown(i,what)}
function lift(i,what){if(g?.cfg.online)hand.held&=~handBits[what];else duoUp(i,what)}
function duoStick(i){return stickOf(duo[i])}
function stickOf(u){
 const k=u.keys,x=u.x+u.pad[0]+(k.r?1:0)-(k.l?1:0),y=u.y+u.pad[1]+(k.d?1:0)-(k.u?1:0),n=Math.max(1,hypot(x,y));
 return [x/n,y/n];
}
function resetDuo(){Object.assign(hand,{x:0,y:0,pid:null,pad:[0,0],keys:{},held:0,latch:0});for(const u of duo)Object.assign(u,{x:0,y:0,pid:null,pad:[0,0],keys:{},sprint:false,hold:-1});duoTurn=0}
const upright=window.matchMedia?.('(orientation:portrait) and (max-width:700px)');
const duoPlayer=i=>g.players.find(p=>p.team===i&&!p.gk);
const kicker=()=>g.ball.owner===duoPlayer(1).id?1:0;
// Everything written for the one active player also serves the second one.
function asPlayer(i,fn){
 const active=g.active,run=sprint;
 duoTurn=i;g.active=duoPlayer(i).id;sprint=duo[i].sprint;
 try{return fn(duoPlayer(i))}finally{if(g)g.active=active;sprint=run;duoTurn=0}
}
function duoDown(i,what){
 if(!g?.cfg.versus||g.paused||g.done)return;
 const u=duo[i],p=duoPlayer(i);
 if(what==='sprint')u.sprint=true;
 if(g.cinematic||g.out||g.deadBall||g.throwIn||!g.cfg.online&&upright?.matches)return;
 if(g.awaitKick){if(g.ball.owner!==p.id)return;takeKickoff()}
 if(g.restart>0||p.stun>0||g.strike?.id===p.id)return;
 if(what==='trick')asPlayer(i,q=>g.ball.owner===q.id?duoTrick(i,q):bump(q));
 if(what==='shot'){if(g.ball.owner===p.id)u.hold=0;else asPlayer(i,slide)}
}
function duoUp(i,what){
 const u=duo[i];
 if(what==='sprint')u.sprint=false;
 if(what!=='shot'||u.hold<0)return;
 const hold=u.hold;u.hold=-1;
 if(g?.cfg.versus&&!g.paused&&!g.done&&g.ball.owner===duoPlayer(i).id&&!(duoPlayer(i).stun>0))duoShot(i,duoPlayer(i),hold);
}
// As in every other match the ball goes where the stick points, or without the
// stick where the player faces, and never towards the own goal. Distance costs
// accuracy.
function duoShot(i,p,hold){
 const dir=i?-1:1,[sx,sy]=duoStick(i),speed=390+Math.min(hold,.6)/.6*260;
 const goal=i?L:R,wish=hypot(sx,sy)>.12?vec(sx,sy):p.dx||p.dy?vec(p.dx,p.dy):[dir,0];
 const [x,y]=onward(p,wish,g.elapsed-(p.received??-9)<.45?.3:-.02,goal);
 const a=atan2(y,x)+(rnd()-.5)*(.03+Math.abs(goal-p.x)*.00028),nx=cos(a),ny=sin(a);
 windUp(p,{nx,ny,speed,loft:0,spin:0,pow:false},.12);
}
// A trick beats the defender who comes flying in. Whoever waits stays in front.
function duoTrick(i,p){
 if(p.trickCD>0||p.feint)return;
 const dir=i?-1:1,b=g.ball,q=duoPlayer(1-i),[sx,sy]=duoStick(i),move=sx*dir<-.6?'pull':Math.abs(sy)>.45?'chop':'rainbow';
 const side=sy?Math.sign(sy):p.y<CY?1:-1,time={pull:.48,chop:.61,rainbow:.83}[move];
 pose(p,move,time,dir,0);p.moveSide=side;p.touch=null;
 p.feint={move,x:dir,y:0,side,startX:b.x-p.x,startY:b.y-p.y};
 p.trickCD=time+1.05;p.protect=Math.max(p.protect||0,time*.55);if(!i)g.tricks++;
 sfx('trick');duo[i].hold=-1;
 const gap=dist(p,q),closing=((p.x-q.x)*q.vx+(p.y-q.y)*q.vy)/(gap||1);
 if(gap<98&&closing>58&&!(q.stun>0)){
  q.stun=.46;q.slide=0;pose(q,'stumble',.46,q.dx,q.dy);q.moveSide=-side;p.exitBurst=.3;notify('AUSGESPIELT!',.6);
 }
}
function duoStep(dt){
 sprint=duo[0].sprint;
 duo.forEach((u,i)=>{if(u.hold>=0){if(g.ball.owner===duoPlayer(i).id)u.hold+=dt;else u.hold=-1}});
}
// The buttons say what they do right now: with the ball or against it.
const duoSaid=['',''];
function duoLabels(){
 for(const i of [0,1]){
  const own=g.ball.owner===duoPlayer(i)?.id,say=own?'TRICK|SCHUSS':'REMPELN|GRÄTSCHE',key=say+tr('TRICK');
  if(duoSaid[i]===key)continue;
  duoSaid[i]=key;const [a,b]=say.split('|');$('duo-trick'+i).textContent=tr(a);$('duo-shot'+i).textContent=tr(b);$('duoPad'+i).classList.toggle('chasing',!own);
 }
}
// Each player chooses the hand for the stick, before the match or in the break.
function duoHands(){
 for(const i of [0,1]){
  const right=settings.duoHands[i]==='1';$('duoPad'+i).classList.toggle('swapped',right);
  for(const el of document.querySelectorAll('[data-duo-hand="'+i+'"]'))el.textContent=tr('Spieler '+(i+1))+' · '+tr(right?'Stick rechts':'Stick links')+' ⇄';
 }
}
for(const el of document.querySelectorAll('[data-duo-hand]'))el.onclick=()=>{
 const h=settings.duoHands.split(''),i=+el.dataset.duoHand;h[i]=h[i]==='1'?'0':'1';settings.duoHands=h.join('');save();duoHands();
};
function duoPads(){
 let pads=[];try{pads=Array.from(navigator.getGamepads()).filter(p=>p&&p.mapping==='standard'&&p.axes.length>=2)}catch{}
 pads.slice(0,2).forEach((pad,n)=>{
  // One controller goes to player 2, player 1 keeps the screen or keyboard.
  const i=pads.length>1?n:1,u=padOf(i),[x,y]=pad.axes,d=hypot(x,y),k=d<.19?0:Math.min(1,(d-.19)/.81)/d,was=u.now||[],now=pad.buttons.map(b=>b.pressed);
  u.pad=[x*k,y*k];u.now=now;
  for(const [what,a,b] of [['shot',0,2],['trick',1,3],['sprint',5,7]]){
   const on=now[a]||now[b],old=was[a]||was[b];
   if(on&&!old)press(i,what);if(!on&&old)lift(i,what);
  }
  if(now[9]&&!was[9])pauseGame();
 });
}
const duoKeys={KeyW:[0,'u'],KeyS:[0,'d'],KeyA:[0,'l'],KeyD:[0,'r'],KeyF:[0,'shot'],KeyG:[0,'trick'],ShiftLeft:[0,'sprint'],
 ArrowUp:[1,'u'],ArrowDown:[1,'d'],ArrowLeft:[1,'l'],ArrowRight:[1,'r'],KeyK:[1,'shot'],KeyL:[1,'trick'],ShiftRight:[1,'sprint']};
function duoKey(e,down){
 const hit=duoKeys[e.code];if(!hit)return false;
 e.preventDefault();if(e.repeat)return true;
 const [i,what]=hit;if(what.length===1)padOf(i).keys[what]=down;else(down?press:lift)(i,what);
 return true;
}
for(const i of [0,1]){
 const stick=$('duoStick'+i),knob=$('duoKnob'+i);
 const turn=e=>{const q=stick.getBoundingClientRect(),x=e.clientX-q.left-q.width/2,y=e.clientY-q.top-q.height/2,m=hypot(x,y),range=q.width*.34,u=padOf(i);
  u.x=m<5?0:x/Math.max(range,m);u.y=m<5?0:y/Math.max(range,m);knob.style.transform='translate('+u.x*range+'px,'+u.y*range+'px)'};
 // The newest finger always steers. A goal or kick-off clears the input while a
 // thumb still rests on the stick; its next move takes over again.
 stick.addEventListener('pointerdown',e=>{if(!g||g.paused)return;capture(stick,e);padOf(i).pid=e.pointerId;turn(e)});
 stick.addEventListener('pointermove',e=>{const u=padOf(i);if(u.pid===null&&e.buttons&&g&&!g.paused)u.pid=e.pointerId;if(e.pointerId===u.pid)turn(e)});
 const drop=()=>{const u=padOf(i);u.pid=null;u.x=u.y=0;knob.style.transform='none'};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,e=>{if(e.pointerId===padOf(i).pid)drop()});
 releasePointers.push(drop);
 for(const what of ['sprint','trick','shot']){
  const el=$('duo-'+what+i);let held=null;
  releasePointers.push(()=>{held=null;el.classList.remove('active')});
  el.addEventListener('pointerdown',e=>{if(held!==null)lift(i,what);capture(el,e);held=e.pointerId;el.classList.add('active');press(i,what)});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,e=>{if(e.pointerId!==held)return;held=null;el.classList.remove('active');lift(i,what)});
  if(what==='sprint')el.addEventListener('pointermove',e=>{if(held!==null||!e.buttons||!g||g.paused||g.done||g.awaitKick)return;held=e.pointerId;el.classList.add('active');press(i,what)});
 }
}
const goalWord=team=>conceded(team)?'GEGENTOR':'TOOOOR!';
function controls(){if(g?.cfg.versus)return duoStick(duoTurn);const x=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0)+pad.x+device.x,y=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0)+pad.y+device.y;const len=hypot(x,y);const norm=Math.max(1,len);return g?.chase?[-y/norm,x/norm]:[x/norm,y/norm]}
function chargeTime(p){
 return g.cfg.drill?.85:g.power>=90?.41:profile(p)===handling.Torjäger?.59:.74;
}
function powerReady(p){
 return (!g.cfg.drill||g.cfg.drill==='shot')&&hold>=chargeTime(p);
}
// Shots follow a world-space unit vector. The goal dimensions are only
// consulted by collision detection and by the preview, never by aim.
// A ball that is met rather than led cannot be struck back over the own
// shoulder, and no shot at all goes towards the own goal. The stick then still
// picks the corner.
function onward(from,[nx,ny],least=.3,goal=R){
 return (goal===L?-nx:nx)>least?[nx,ny]:vec(goal-from.x,CY+ny*goalHalf()*.68-from.y);
}
function strikeDirection(p,aimY){
 if(Number.isFinite(aimY))return vec(R-p.x,aimY-p.y);
 const [x,y]=controls(),fresh=a=>onward(p,a,g.elapsed-(p.received??-9)<.45?.3:-.02);
 if(g.aimAngle!=null&&g.charger===p.id&&hypot(pad.x,pad.y,device.x,device.y)<.13)
  return fresh([cos(g.aimAngle),sin(g.aimAngle)]);
 if(hypot(x,y)>.12)return fresh(vec(x,y));
 return p.dx||p.dy?fresh(vec(p.dx,p.dy)):[1,0];
}
function adjustAim(dt){
 // A keyboard has no analog diagonal. While charging, steer continuously
 // with the two keys across the attack axis. Releasing holds the angle.
 if(hypot(pad.x,pad.y,device.x,device.y)>.12){
  const [x,y]=controls();g.aimAngle=atan2(y,x);return;
 }
 if(g.aimAngle==null)return;
 const [x,y]=controls();
 if(Math.abs(y)>.05)g.aimAngle+=Math.sign(y)*dt*1.48;
 else if(Math.abs(x)>.5)g.aimAngle=x<0?Math.PI:0;
}
const alternate={Allrounder:'quake',Sprinter:'flash',Techniker:'tornado',Torjäger:'fire',Abwehrchef:'meteor'};
function equipped(p){
 const role=roleName(p);
 if(sprint||keys.shift)return alternate[role]===g.cfg.signature?'phantom':alternate[role];
 return own(superNames,g.cfg.signature)?g.cfg.signature:role;
}
const specials={...superNames,Allrounder:'SPRINGBALL',Techniker:'BANANE',Sprinter:'BLITZ',Abwehrchef:'SENKRECHTSTART',Torjäger:'FLATTERBALL'};
function roleName(p){
 if(g.cfg.versus)return 'Allrounder';
 const id=g.cfg.drill?g.cfg.trainingTarget:p.i===0?'own':(g.cfg.crew||state.roster)[p.i-1];
 const role=id==='own'?state.player.role:ROSTER[id]?.style;
 const key=role==='Technikerin'?'Techniker':role==='Abwehr'?'Abwehrchef':role;
 return own(specials,key)?key:'Allrounder';
}
function footing(p,x,y){
 const speed=hypot(p.vx,p.vy),side=p.vy*x-p.vx*y;
 const running=clamp((speed-160)/100,0,1);
 const loose=clamp((dist(p,g.ball)-22)/26,0,1);
 const turn=clamp((speed-p.vx*x-p.vy*y)/180,0,1);
 // The hips lag behind a turn across the stride. A controlled stop squares the body.
 const balance=clamp(1.06-(p.stats[1]-45)/114,.58,1.07);
 const lean=clamp(p.dy*x-p.dx*y,-.83,.83);
 const plant=clamp((speed-92)/122,0,1);
 const swivel=lean*clamp(Math.abs(lean)*.64,0,.47)*plant;
 return balance*(swivel+.093*clamp(side/192,-1,1)*(.35+running+turn*.35)+
   (p.plant||Math.sign(p.instep)||1)*(.155*running+.023*plant+.087*turn+.078*loose*(speed>55?1:0)));
}
// Which part of the boot meets the ball. The figures kick with the left foot:
// the inside bends the ball to the right, the outside of the foot to the left.
function technique(plan){
 if(plan.spin>.2)return 'inside';
 if(plan.spin<-.2)return 'outside';
 return plan.pow||plan.loft>0||plan.speed>640?'laces':'inside';
}
// Speed, height and curl of every special shot, for both teams.
function special(signature,ny,speed,loft,spin){
 if(signature==='Allrounder'){loft=61;speed*=.96}
 if(signature==='Techniker'){loft=bigGoal()?126:88;spin=(ny>0?-1:1)*.86;speed*=.90}
 if(signature==='Sprinter'){loft=19;speed*=1.17}
 if(signature==='Abwehrchef'){loft=bigGoal()?241:194;speed*=.83}
 if(signature==='Torjäger'){loft=bigGoal()?132:99;speed*=.94}
 // Speed, gravity, rebound and curl share a single flight model with
 // the guide and the keeper. No shot retargets the goal after release.
 if(signature==='banana'){spin=(ny>=0?-1:1)*1.78;loft=bigGoal()?135:101;speed*=.92}
 if(signature==='thunder'){loft=24;speed*=1.28;spin=0}
 if(signature==='fire'){speed*=1.24;loft=bigGoal()?42:27;spin=0}
 if(signature==='flash'){speed*=1.09;loft=10;spin=0}
 if(signature==='tornado'){spin=(ny>0?-1:1)*1.32;loft=bigGoal()?116:86}
 if(signature==='meteor'){loft=bigGoal()?227:177;speed*=.92;spin=0}
 if(signature==='quake'){loft=71;speed*=.91;spin=0}
 if(signature==='phantom'){loft=bigGoal()?123:88;spin=0}
 return {speed,loft,spin};
}
// From the spot the player picks the place in the goal: left, right and height.
// Holding SHOOT only adds power. The flight is solved for exactly that place.
const spotZ=z=>clamp(z,0,crossbar()-4),spotY=y=>clamp(y,CY-goalHalf()+5,CY+goalHalf()-5);
function spotPlan(p,aimY){
 const s=g.spot||(g.spot={y:CY,z:14});if(Number.isFinite(aimY))s.y=spotY(aimY);
 const [nx,ny]=vec(R-733,s.y-CY),load=Math.min(1,hold/chargeTime(p));
 const speed=(425+p.stats[1]*3.3)*(.80+.78*load),t=(R-733)/(speed*nx),z=s.z<5?0:s.z;
 return {nx,ny,speed,pow:false,loft:z?z/t+215*(t+1/60):0,spin:0,bank:0,brake:0,signature:null,mark:{x:R,y:s.y,z}};
}
function moveSpot(dt){
 const [x,y]=controls(),s=g.spot||(g.spot={y:CY,z:14});
 s.y=spotY(s.y+y*dt*105);s.z=spotZ(s.z+x*dt*52);
}
function shotPlan(p,aimY){
 if(g.cfg.drill==='penalty')return spotPlan(p,aimY);
 let [nx,ny]=strikeDirection(p,aimY);
 const pow=powerReady(p)&&!g.strikeStyle,load=Math.min(hold,.75);
 let speed=(425+p.stats[1]*3.3)*(.78+load*.6)*(pow?1.45:1);
 let loft=pow?(bigGoal()?143:110):hold>.32?(bigGoal()?125+load*105:90+load*65):0;
 let spin=g.cfg.control==='pro'&&loft&&!pow?ny*.32:0,bank=0,brake=0;
 if(isDuel()){
  const quick=1-clamp((load-.13)/.14,0,1);
  const stride=clamp((hypot(p.vx,p.vy)-76)/100,0,1);
  // The preview and the ball use the same release vector, including a rushed plant.
  const bias=footing(p,nx,ny);
  const a=atan2(ny,nx)+bias;
  nx=cos(a);ny=sin(a);
  speed*=1-.19*quick-.15*Math.abs(bias);
  brake=quick*quick*(260+stride*71+Math.max(0,p.stats[1]-50)*3);
  if(!g.strikeStyle&&(keys.shift||sprint)&&Math.abs(ny)>.52&&FIELDS[g.cfg.field].wall&&!Number.isFinite(aimY)){
   bank=Math.sign(ny);
   speed=Math.max(speed,950*(1-.46*quick));loft=spin=0;
  }
 }
 if(!bank&&g.strikeStyle){
  const {x,y}=g.strikeStyle;
  speed*=y<-.26?.72:.97;
  loft=y<-.26?95-119*y:y>.26?0:64;
  spin=x*1.05;
 }
 const signature=pow&&!bank&&!g.strikeStyle&&(g.power>=90||g.cfg.drill==='shot')?equipped(p):null;
 ({speed,loft,spin}=special(signature,ny,speed,loft,spin));
 return {nx,ny,speed,pow,loft,spin,bank,brake,signature};
}
// Predict the first goal-line crossing with the very same flight step
// used by ballStep, including the first rebound off a side board.
const atSpot=()=>['penalty','free','shot'].includes(g.cfg.drill)&&g.ball.owner===g.active&&!g.strike&&!resting()&&!(g.restart>0)&&!g.done;
// The line is an aid for the player alone. No keeper ever looks at it.
function aimShown(){
 if(settings.aim==='off'||settings.aim==='drill'&&!g.cfg.drill)return false;
 return shotHeld&&g.charger===g.active&&hold>(g.chain?.moves.length>=2?.32:.1)||atSpot();
}
function shotGuide(p,plan=shotPlan(p)){
 const {nx,ny,speed,loft,spin,brake=0,signature}=plan;
 const b={x:clamp(p.x+nx*23,L+1,R-1),y:clamp(p.y+ny*23,T+1,B-1),vx:nx*speed,vy:ny*speed,z:0,vz:loft,spin,delivery:{brake,banks:0,signature}};
 if(g.cfg.drill==='penalty'){b.x=733;b.y=CY}
 const f=FIELDS[g.cfg.field],points=[];
 for(let i=1;i<=180;i++){
  const x=b.x,y=b.y,z=b.z;
  integrateFlight(b,f,1/60);
  if(b.x>=R||b.x<=L){
   const edge=b.x>=R?R:L,u=clamp((edge-x)/(b.x-x||1),0,1);
   const at=y+(b.y-y)*u,height=z+(b.z-z)*u;
   points.end={x:edge,y:at,z:height,onTarget:edge===(p.team?L:R)&&Math.abs(at-CY)<goalHalf()-4&&height<crossbar()-3};
   break;
  }
  if(b.y<T||b.y>B){
   if(!f.wall||b.delivery.banks)break;
   boardHit(b,f);
  }
  if(hypot(b.vx,b.vy)<5)break;
  if(i<=72&&i%4===0)points.push({x:b.x,y:b.y,z:b.z});
  slowBall(b,f,1/60);
 }
 return points;
}
// A shot is committed on release. The ball remains contestable until
// the instep reaches it, and only that contact spends the power meter.
function windUp(p,plan,seconds){
 const b=g.ball;
 if(g.strike||b.owner!==p.id)return;
 g.passHold=g.chain=g.oneTwo=g.destination=null;
 clearSkills();p.touch=p.feint=p.receive=null;
 p.vx=p.vy=p.toe=p.skill=0;p.sprinting=false;
 const {nx,ny}=plan;
 const ticks=Math.max(5,Math.round(seconds*60));
 g.strike={id:p.id,plan,ticks,total:ticks,x:b.x,y:b.y,z:b.z||0};
 if(g.cfg.drill==='penalty'){
  g.strike.run={x:p.x,y:p.y,left:14};p.technique=technique(plan);
  p.signature=null;p.actionT=0;return;
 }
 p.technique=technique(plan);p.signature=plan.signature||null;
 p.dx=nx;p.dy=ny;
 pose(p,plan.pow?'loadPower':'windUp',ticks/60,nx,ny);
}
function cancelStrike(){
 const s=g.strike;if(!s)return;
 const p=g.players.find(u=>u.id===s.id);
 if(p&&['windUp','loadPower'].includes(p.action))p.actionT=0;
 g.strike=null;
}
function strikeStep(p,b){
 const s=g.strike,{nx,ny,speed,pow,loft,spin,bank,brake,signature}=s.plan;
 if(p.stun>0||p.slide>0){cancelStrike();return}
 if(s.run){
  const r=s.run,u=1-(--r.left)/14;
  p.x=r.x+(s.x-nx*23-r.x)*u;p.y=r.y+(s.y-ny*23-r.y)*u;
  // Face the approach first, then open the hips toward the target.
  const blend=u*u*(3-2*u);
  const [dx,dy]=vec(s.x-nx*23-r.x,s.y-ny*23-r.y);
  p.run+=.28;
  [p.dx,p.dy]=vec(dx+(nx-dx)*blend,dy+(ny-dy)*blend);
  if(!r.left){s.run=null;pose(p,'windUp',s.total/60,nx,ny)}
  return;
 }
 s.ticks--;
 const u=clamp((s.total-s.ticks)/(s.total*.80),0,1),set=u*u*(3-2*u);
 b.x=s.x+(clamp(p.x+nx*23,L+1,R-1)-s.x)*set;
 b.y=s.y+(clamp(p.y+ny*23,T+1,B-1)-s.y)*set;b.z=s.z*(1-set);
 p.actionT=s.ticks/60;
 if(s.ticks>0)return;
 g.strike=null;
 release(p,nx,ny,speed,pow,'shot',loft,spin);
 if(!p.team)shotImpact(speed);
 p.impactSerial=p.actionSerial;
 if(s.plan.bankReturn){
  g.bankFinishes=(g.bankFinishes||0)+1;
  notify(s.plan.timed?'BANDEN-BLITZ!':'BANDEN-DIREKT!',.8);
  accent(s.plan.timed?'turbo':'air',p);b.delivery.timed=s.plan.timed;
  g.impact=s.plan.timed?.115:.07;g.shotCount++;sfx(s.plan.timed?'turbo':'shot');return;
 }
 if(p.team){
  p.cool=.55;
  if(pow&&signature){
   g.rage=0;b.delivery.signature=p.signature=g.special=signature;
   accent('power',p);g.impact=.12;g.powerFlash=.7;sfx(signature==='thunder'?'boom':'power');
   notify(superNames[signature],1.1);
  }else sfx('shot');
  return;
 }
 if(s.plan.heel){pose(p,'heelPass',.43,-nx,-ny);notify('HACKENTOR?',.48);sfx('shot');g.shotCount++;return}
 if(s.plan.direct){energise(6);accent('air',p,.28)}
 g.shotCount++;
 Object.assign(b.delivery,{brake,bank,signature});
 p.signature=g.special=signature;
 if(bank){notify('BANDENSCHUSS!',.68);sfx('shot');return}
 if(pow){if(signature==='thunder')sfx('boom');accent('power',p);g.power=0;g.impact=.12;g.powerFlash=.7;sfx('power');notify(specials[signature]||'KRAFTSCHUSS!',1.2)}
 else{sfx('shot');notify(spin>.2?'INNENRIST!':spin<-.2?'AUSSENRIST!':loft?'SPANNSTOSS!':'SCHUSS',.65)}
}
// The captain's super shot. The charge is long enough to go in and win the ball,
// and the flight comes from the same model as the player's own special shots.
function superShot(p,keeper){
 if(!p.star||g.rage<100||!g.club||g.strike)return false;
 const signature=g.club.super,line=L;let best=null,room=-1;
 for(const k of [-.72,-.5,-.25,0,.25,.5,.72]){
  const [nx,ny]=vec(line-p.x,CY+k*goalHalf()-p.y);
  const plan={nx,ny,pow:true,signature,...special(signature,ny,(425+p.stats[1]*3.3)*1.5,143,0)};
  const end=shotGuide(p,plan).end;
  if(!end?.onTarget)continue;
  const gap=Math.abs(end.y-(keeper?.y??CY));
  if(gap>room){best=plan;room=gap}
 }
 if(!best)return false;
 windUp(p,best,tier([.72,.60,.50],g.cfg.difficulty));
 g.accent={kind:'power',id:p.id,at:g.elapsed,life:.5,x:g.ball.x,y:g.ball.y,z:0,side:1};
 notify(g.club.star+' · '+tr(superNames[signature])+'!',.95);sfx('clutch');
 return true;
}
function aiStrike(p,x,y,speed,loft=0){
 const [nx,ny]=vec(x,y);
 windUp(p,{nx,ny,speed,loft,spin:0,pow:false},isDuel()?.105:.19);
}

function shotAction(aimY){
 if(g?.lastPlay)return;
 if(g&&(g.out||g.strike?.id===g.active))return;

 if(!g||g.paused||g.done||g.restart>0||g.cinematic)return;
 const p=getActive(),b=g.ball;if(!p)return;
 if(g.deadBall){if(!g.deadBall.team)chooseKick(true);return}
 if(g.throwIn){if(!g.throwIn.team)chooseThrow(false);return}
 if(!pastLine(0,p.x)&&!p.gk&&b.owner===p.id){
  window.Haptics?.play('light');notify('ERST ÜBER DIE LINIE',.8);return;
 }
 if(resting())return;
 if(g.cfg.drill==='tackle'){slide(p);return}
 const incoming=passToMe();
 if(incoming){prepareDirect(p,incoming,aimY);return}
 if(b.owner!==p.id){
  if(b.owner!==null||b.scramble>0||!groundReach(b)||dist(b,p)>=28){slide(p);return}
  give(p);
 }
 if(g.juggle?.id===p.id){
  const count=g.juggle.count,z=b.z;
  clearSkills();
  if(hold<.32&&z>=21){
   liftForFinish(p,count>=3,strikeDirection(p,aimY),true);return;
  }
  p.actionT=0;
 }
 if(!g.strikeStyle&&comboShot(p,aimY))return;
 const plan=shotPlan(p,aimY);
 const turn=1-clamp(p.dx*plan.nx+p.dy*plan.ny,-1,1);
 windUp(p,plan,(hold>.28?.115:plan.pow?.19:.165)+turn*.04);
}
const tacklePlan=['slide','bump','slide','bump'];
const tackleLabel=()=>tacklePlan[g.drillCount]==='slide'?'GRÄTSCHE':'REMPELN';
const tackleReach=p=>54+(p.stats[2]-40)*.47;
const bumpReach=p=>33+(p.stats[2]-40)*.24;
function captureBall(p,own,technique){sfx('tackle');credit(p,'steals');
  give(p);const heavy=technique==='slide'&&!g.cfg.drill;
  const flip=heavy&&hypot(own.vx-p.vx,own.vy-p.vy)>298;
  // Two bodies at full speed, or one of the hard teams: the carrier goes down.
 const rough=!heavy&&technique==='bump'&&g.cfg.format==='team'&&!g.cfg.drill&&
  (hypot(own.vx-p.vx,own.vy-p.vy)>265||p.team===1&&g.club?.trait==='heft'&&g.cfg.difficulty>0);
 own.stun=flip?1.32:heavy?.89:rough?.62:technique==='slide'?.38:.22;
 if(p.team===1)warm(12);
  own.flip=flip;
  if(flip){sfx('crash');g.applause=g.elapsed+1.4}
  if(!g.cfg.drill){
   const [dx,dy]=vec(own.x-p.x,own.y-p.y);
   own.feint=null;own.slide=own.skill=0;
   own.moveSide=Math.sign(own.dx*dy-own.dy*dx)||1;
   own.fall={dx,dy,force:flip?296:heavy?178:rough?137:86};
   g.collision={x:own.x,y:own.y,at:g.elapsed,dx,dy,heavy};
  }
  if(heavy){accent('slide',p);g.impact=.115;p.slide=Math.min(p.slide,.18);p.protect=.76}
  pose(own,heavy||rough?'tumble':'recoil',own.stun,p.x-own.x,p.y-own.y);p.impactSerial=p.actionSerial;if(p.team===0)energise(18);
  if(g.cfg.drill!=='tackle'){if(p.team===1)return;notify(technique==='slide'?'GRÄTSCHE · BALL EROBERT!':'REMPLER · BALL EROBERT!');return}
  if(technique===tacklePlan[g.drillCount]){
    g.drillCount++;notify('BALL EROBERT · '+g.drillCount+'/4',1.2);
    if(checkDrill())return;
  }else notify('Andere Technik · jetzt '+tackleLabel(),1.1);
  g.tackleReset=true;g.restart=.75;
}
// Look along the sliding boot. Being nearby on the wrong side is not a tackle.
function bootLine(p,target,reach){
 const [x,y]=vec(p.actionDx,p.actionDy),dx=target.x-p.x,dy=target.y-p.y;
 const length=dx*x+dy*y;
 return length>=0&&length<=reach&&Math.abs(dx*y-dy*x)<24;
}
function skidSpeed(p){
 const u=clamp(p.slide/.47,0,1);
 return (115+(274+(p.skid||0)+(p.rescue?119:0))*u)*({grass:1,cage:.94,hall:1.10,ash:.89}[g.cfg.field]);
}
function slide(p){
 if(!g||g.done||g.paused||g.restart>0||g.cinematic||p.slideCD>0||p.stun>0||resting())return;
 p.slide=g.cfg.drill?.24:.47;p.slideCD=1.5;
 pose(p,'slide',g.cfg.drill?.38:.73);
 const b=g.ball,own=g.players.find(x=>x.id===b.owner);
 if(!g.cfg.drill){
  const [x,y]=p.id===g.active?controls():[0,0],target=own||b;
  if(hypot(x,y)>.29)[p.actionDx,p.actionDy]=vec(x,y);
  else if(target!==p&&dist(p,target)<190)[p.actionDx,p.actionDy]=vec(target.x-p.x,target.y-p.y);
  p.slideSide=Math.sign((target.y-p.y)*p.actionDx-(target.x-p.x)*p.actionDy)||1;
  if(isDuel()&&target!==p&&dist(p,target)<131&&
    (target.x-p.x)*(p.team?-1:1)>8&&p.energy>.2){
   p.rescue=true;p.energy=Math.max(0,p.energy-.21);p.slideCD=1.84;
   accent('slide',p,.29);
  }else p.rescue=false;
  p.skid=clamp((p.vx*p.actionDx+p.vy*p.actionDy)*.55,0,121);
  sfx('slide');
 }
 const facing=g.cfg.drill?own&&dist(p,own)<=tackleReach(p):own&&bootLine(p,own,tackleReach(p));
 if(facing&&own.team!==p.team&&!own.gk&&own.protect<=0&&groundReach(b)){
  p.actionDx=own.x-p.x;p.actionDy=own.y-p.y;captureBall(p,own,'slide');
 }else if(!own&&!(b.scramble>0)&&groundReach(b)&&bootLine(p,b,52)&&!g.cfg.drill){
  give(p);notify('BALL EROBERT!');
 }else if(g.cfg.drill==='tackle')notify('Näher an den Ballführer!',.8);
 p.stun=FIELDS[g.cfg.field].slide;
 if(g.cfg.field==='ash'){
  if(p.team===0)notify('SCHÜRFWUNDE · langsamer!',1.4);
  for(let i=0;i<16;i++)g.particles.push({x:p.x,y:p.y,vx:(rnd()-.5)*95,vy:(rnd()-.5)*95,t:.5+rnd()*.3});
 }
}
function bump(p){if(!g||!p||g.done||g.paused||g.restart>0||g.cinematic||p.stun>0||p.bumpCD>0)return;p.bumpCD=.65;pose(p,"bump",.44);const own=g.players.find(x=>x.id===g.ball.owner);if(!own||own.team===p.team||dist(p,own)>bumpReach(p)||own.protect>0){notify('REMPELN · näher heran!',.65);return}p.actionDx=own.x-p.x;p.actionDy=own.y-p.y;
 if(!g.cfg.drill&&own.guard&&p.actionDx*own.dx+p.actionDy*own.dy>dist(own,p)*.86){
  // A shoulder check from directly behind meets the body, not the ball.
  own.shoulder=.21;own.brace=own.guard;
  if(isDuel()&&g.duel.clinch>.3)shove(p,own);
  else if(!p.team)notify('SEITLICH STELLEN!',.5);
  return;
 }
 // The weight goes through the opponent, so the charge carries a step further.
 {const [x,y]=vec(own.x-p.x,own.y-p.y);p.actionDx=x;p.actionDy=y;p.vx=p.vx*.4+x*165;p.vy=p.vy*.4+y*165}
 captureBall(p,own,'bump');p.skill=.18;}
// Sprint + pass sends the passer upfield. A second press can be buffered
// while the first pass travels. No automatic return unless it was requested.
// The ball stays dead until the run-up ends. Retain the actual last touch
// (including a parry) until the kick, even when it was the keeper's.
// Keep the last flight visible after crossing the line. The covered cut
// skips the walk to the new formation, never the kick or the pickup.
// The shooter shows the missed chance, the others relief. A narrow miss also
// earns a short look at the shooter. The match clock is stopped by then.
function chanceGone(id,keeper){
 const shooter=g.players.find(p=>p.id===id);
 if(!shooter||g.cfg.drill)return;
 // Nobody mirrors a team-mate: everyone starts a little later in another way.
 for(const p of g.players)p.mood={kind:p.id===id?'regret':p.id===keeper?'proud':p.team===shooter.team?'pity':'relief',
  at:g.elapsed+(p.id===id||p.id===keeper?0:.09*(p.i||0)),way:p.id===id?g.shotCount%3:(g.shotCount+(p.i||0))%3};
}
function outOfPlay(kind,team,x,y){
 const b=g.ball;
 if(g.clipAt)keepSave(true);
 resetInput();g.runs=g.accent=null;g.chain=g.oneTwo=g.collision=null;g.trail=[];g.replayFrames=[];
 g.msgTime=g.powerFlash=g.impact=g.keepSelection=0;g.autoPick=null;g.candidate=null;
 g.out={kind,team,x,y,t:0,placed:false};
 if(kind==='end'&&b.delivery?.kind==='shot'&&Math.abs(y-CY)<goalHalf()+(isDuel()?150:110)){
  if(Math.abs(y-CY)<goalHalf()+42){
   sfx('miss');
   if(!g.cfg.drill&&!g.lastPlay&&g.elapsed-(g.lastLook??-99)>12&&!stepCalm()){
    g.lastLook=g.elapsed;g.out.look={id:b.delivery.from,left:1.05};
   }
  }
  chanceGone(b.delivery.from);
 }else if(g.saved&&g.elapsed-g.saved.at<1.6){
  // A parry over the line belongs to the keeper.
  if(!g.cfg.drill&&!g.lastPlay&&g.saved.dive&&g.elapsed-(g.lastLook??-99)>12&&!stepCalm()){
   g.lastLook=g.elapsed;g.out.look={id:g.saved.id,left:1.05};
  }
  chanceGone(g.saved.from,g.saved.id);
 }
 g.saved=null;
 b.delivery=null;b.power=b.spin=b.scramble=0;
 for(const p of g.players){p.sprinting=false;p.feint=p.touch=null}
 if(!g.lastPlay)sfx('whistle');
}
function outStep(dt){
 const o=g.out,b=g.ball;
 const look=o.look?.left>0&&o.t>=.55;
 if(look)o.look.left-=dt;else o.t+=dt;
 if(o.t<.84){
  const coast=exp(-dt*5.6);
  b.vx*=coast;b.vy*=coast;
  integrateFlight(b,FIELDS[g.cfg.field],dt);
  for(const key of ['x','y']){
   const lo=(key==='x'?L:T)-52,hi=(key==='x'?R:B)+52;
   if(b[key]<lo||b[key]>hi){
    b[key]=clamp(b[key],lo,hi);b['v'+key]*=-.12;
   }
  }
  for(const p of g.players){
   p.actionT=Math.max(0,p.actionT-dt);
   p.vx*=coast;p.vy*=coast;p.x+=p.vx*dt;p.y+=p.vy*dt;
   p.run+=hypot(p.vx,p.vy)*dt*.067;boundary(p);
  }
  return;
 }
 if(!o.placed){
  o.placed=true;
  if(o.kind==='end')endLine(o.x,o.y);
  else if(isDuel())sideKick(o.team,o.x,o.y);
  else touchline(o.team,o.x,o.y);
  const r=g.deadBall||g.throwIn,p=g.players.find(u=>u.id===r.id);
  if(g.throwIn){
   // The thrower starts over the ball and raises it through chest height.
   b.x=p.x;b.y=p.y-r.side*13;b.z=0;
   pose(p,'pickUp',.75,0,-r.side);
  }else{
   // Let the ball roll into place while the taker steps back.
   o.spot={x:b.x,y:b.y};
   o.mark={x:p.x,y:p.y};
  }
 }
 const r=g.deadBall||g.throwIn,p=g.players.find(u=>u.id===r.id);
 const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const u=clamp((o.t-1.09)/.75,0,1);
 if(g.throwIn){
  const reach=throwPath(0,p.look?.type),rise=ease((u-.27)/.73);
  p.actionT=.75*(1-u);
  b.y=p.y-r.side*(13+(reach.reach-13)*rise);b.z=reach.height*rise;
 }else{
  const travel=1-ease(u/.62),arc=clamp(u/.62,0,1),back=1-ease((u-.15)/.85);
  // Somebody behind the line throws it back in.
  b.x=o.spot.x-58*travel*r.dx;b.y=o.spot.y-58*travel*r.dy;b.z=34*4*arc*(1-arc)+22*(1-arc)**2;if(arc>=1)b.z=0;
  p.x=o.mark.x+17*back*r.dx;p.y=o.mark.y+17*back*r.dy;
  p.run-=dt*7;
 }
 if(u<1)return;
 if(g.throwIn){give(p);pose(p,'throwIn',.78,0,-r.side);placeInHands(p,r)}
 g.out=null;
}
function sideKick(team,x,side){
 const p=g.players.find(u=>u.team===team),q=g.players.find(u=>u!==p),b=g.ball;
 x=clamp(x,L+48,R-48);
 const y=side>0?B-19:T+19;
 for(const u of g.players){
  u.vx=u.vy=u.stun=u.slide=u.actionT=u.protect=u.skill=u.trickCD=u.toe=u.guard=0;
  u.action=u.dive=u.fall=null;
 }
 Object.assign(p,{x,y:y-side*38,dx:0,dy:side});
 if(dist(q,p)<160){q.y=y-side*188;q.x=x}
 Object.assign(b,{x,y,z:0,vx:0,vy:0,vz:0,lock:0});
 g.deadBall={team,id:p.id,sideKick:true,dx:0,dy:side,age:0,wind:0};
 g.duel={pressure:0,since:g.elapsed,opened:g.elapsed,block:0,blockCD:0};
}
function restartOverlay(){
 const o=g.out,el=$('outWipe');
 el.hidden=!o;
 if(!o)return;
 const t=o.t,entry=clamp((t-.53)/.22,0,1),exit=clamp((t-.98)/.25,0,1);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 el.style.transform=reduced?'none':'translateX('+((entry+exit-1)*110)+'%)';
 el.style.opacity=reduced?String(entry-exit):'1';
 const word=o.kind==='end'?(o.team===(o.x===R?1:0)?'ABSTOSS':'ECKBALL'):isDuel()?'EINKICK':'EINWURF';
 $('outWord').textContent=tr(word);
 $('toast').textContent=t<.53?tr('AUS!'):'';
 $('goalInfo').textContent=tr(word);
 $('gameStatus').textContent=tr(o.team?'Gegner am Ball':'Dein Ball');
}

function endLine(edge,y){
 const b=g.ball,defending=edge===R?1:0,side=y<CY?-1:1;
 const corner=g.players.find(p=>p.id===b.last)?.team===defending;
 const team=corner?1-defending:defending,dir=team?-1:1;
 resetInput();g.trail=[];g.replayFrames=[];g.powerFlash=0;
 g.chain=g.oneTwo=g.collision=null;g.keepSelection=0;g.autoPick=null;
 g.duel={pressure:0,opened:g.elapsed,since:g.elapsed,shield:false,block:0,blockCD:0};
 for(const p of g.players){
  p.vx=p.vy=p.stun=p.slide=p.skill=p.cool=p.protect=p.actionT=p.guard=p.toe=p.shoulder=p.brake=p.trap=0;
  p.action=p.feint=p.dive=p.touch=p.fall=null;p.sprinting=false;
  p.dx=p.team?-1:1;p.dy=0;
  if(p.gk){p.x=(p.team?R:L)+p.dx*33;p.y=CY}
 }
 const x=edge+(corner?-dir*8:dir*67),z=corner?(side<0?T+8:B-8):CY+side*44;
 Object.assign(b,{x,y:z,z:0,vz:0,vx:0,vy:0,spin:0,owner:null,delivery:null,lock:0,power:0,scramble:0});
 const [first,second,third]=g.players.filter(p=>p.team===team&&!p.gk);
 const keeper=g.players.find(p=>p.team===team&&p.gk);
 const kicker=corner||!keeper?first:keeper;
 const [near,far,spare]=corner?[second,third]:[second,first,third];
 const rivals=g.players.filter(p=>p.team!==team&&!p.gk);
 const place=(p,dx,dy)=>{if(p){p.x=edge+dir*dx;p.y=CY+side*dy}};
 if(corner){
  place(near,-109,(B-T)/2-97);place(far,-140,18);
  place(rivals[0],-226,58);place(rivals[1],-85,101);place(rivals[2],-184,(B-T)/2-178);
 }else{
  place(near,292,184);place(far,(R-L)*.405,-112);place(spare,335,-243);
  place(rivals[0],(R-L)*.51,-48);place(rivals[1],475,163);place(rivals[2],482,-252);
 }
 const [dx,dy]=corner?vec(-dir*.33,-side):vec(dir,-side*.08);
 Object.assign(kicker,{x:x-dx*36,y:z-dy*36,dx,dy});
 g.active=team?nearestDefender(near||b).id:isDuel()?0:kicker.id;
 g.deadBall={team,corner,id:kicker.id,near:near?.id,far:far?.id,age:0,wind:0,dx,dy};
 g.msgTime=0;
}
function chooseKick(long){
 const r=g.deadBall;
 if(r&&!g.out&&!r.wind){r.long=long;r.wind=.001}
}
function endLineStep(dt){
 const r=g.deadBall,b=g.ball,p=g.players.find(q=>q.id===r.id);
 r.age+=dt;
 if(!r.wind&&(r.team&&r.age>.88||isDuel()&&r.age>.52))chooseKick(r.corner||g.cfg.difficulty>=2);
 if(!r.wind)return;
 r.wind+=dt;p.run+=dt*10;
 if(!isDuel()){
  const mate=g.players.find(u=>u.id===(r.long?r.far:r.near));
  const [dx,dy]=vec(mate.x-b.x,mate.y-b.y);
  const a=clamp(r.wind/.24,0,1);
  if(!r.line)r.line=[r.dx,r.dy];
  [r.dx,r.dy]=vec(r.line[0]*(1-a)+dx*a,r.line[1]*(1-a)+dy*a);
  if(r.wind>.10){
   if(p.action!=='windUp')pose(p,'windUp',.21,dx,dy);
   p.actionT=Math.max(0,.31-r.wind);
  }
 }
 const back=r.sideKick?38:36;
 const offset=back-(back-23)*Math.min(1,r.wind/.31);
 p.x=b.x-offset*r.dx;p.y=b.y-offset*r.dy;
 if(r.wind<.31)return;
 g.deadBall=null;g.duel.since=g.elapsed;g.msgTime=0;
 if(isDuel()){give(p);if(p.gk)p.cool=keeperWait(.31,p);p.touch=null;return}
 const q=g.players.find(u=>u.id===(r.long?r.far:r.near));
 const origin={x:b.x,y:b.y},target={x:q.x,y:q.y};
 const dx=q.x-b.x,dy=q.y-b.y,length=hypot(dx,dy);
 const cross=r.corner&&r.long&&!r.team;
 const ticks=Math.round(60*(r.long?clamp(length/464,1.04,1.54):clamp(length/440,.42,.8)));
 const t=ticks/60,drag=FIELDS[g.cfg.field].roll*(r.long?.12:1);
 const height=cross?(q.look?.type==='Kind'?51:q.look?.type==='Jugendlich'?58:65):0;
 release(p,dx,dy,length/t+drag*(ticks-1)/120,false,cross?'cross':'pass',r.long?height/t+215*(t+1/60):0);
 Object.assign(b,origin);
 pose(p,'shot',.32,dx,dy);
 Object.assign(b.delivery,{origin,target,z:height,to:q.id,ticks,remaining:ticks,finish:null,held:controls(),restart:r.corner?'corner':'goalKick'});
 if(!r.team)g.active=q.id;
 sfx('shot');
}

// A touchline restart freezes the clock until the ball leaves both hands.
function touchline(team,x,side){
 const b=g.ball,dir=team?-1:1;
 resetInput();g.chain=g.oneTwo=null;g.trail=[];g.duel.pressure=0;
 x=clamp(x,L+48,R-48);
 const y=side>0?B:T;
 const mates=g.players.filter(p=>p.team===team&&!p.gk).sort((a,b)=>dist(a,{x,y})-dist(b,{x,y}));
 const [thrower,near,far]=mates;
 for(const p of g.players){
  p.vx=p.vy=p.stun=p.slide=p.protect=p.actionT=p.skill=0;
  p.trap=0;p.action=p.feint=p.dive=p.touch=p.fall=null;
 }
 Object.assign(thrower,{x,y:y+side*7,dx:0,dy:-side});
 const inside=(d)=>clamp(x+dir*d,L+86,R-86);
 Object.assign(near,{x:inside(x*dir>CX*dir?-94:96),y:y-side*131});
 Object.assign(far,{x:inside(221),y:CY+side*52});
 for(const p of g.players.filter(u=>u.team!==team&&!u.gk)){
  const mark=p.i===0?near:p.i===1?far:thrower;
  p.x=clamp(mark.x+dir*(p.i===2?45:92),L+60,R-60);
  p.y=clamp(mark.y-side*(p.i===2?108:70),T+34,B-34);
 }
 Object.assign(b,{owner:null,delivery:null,vx:0,vy:0,spin:0,vz:0,power:0,lock:0});
 g.active=team?nearestDefender(near).id:thrower.id;
 g.throwIn={team,side,id:thrower.id,near:near.id,far:far.id,age:0,wind:0};
 g.msgTime=0;
}
// Follow the shoulder keyframes in arena3d. The ball radius stays constant
// while the reach scales with the model, including the youth kits.
function throwPath(u,type){
 const scale=type==='Kind'?.79:type==='Jugendlich'?.90:1;
 const ease=n=>n*n*(3-2*n);
 const back=ease(Math.min(1,u/.532)),forward=ease(Math.max(0,(u-.532)/.468));
 const y=(-.24-.30*back+1.18*forward)*scale;
 const z=(3.32-.07*back+.11*sin(Math.PI*forward))*scale+.27+(1-scale)*.11;
 return {reach:y/.045,height:(z-.36)/.045};
}
function placeInHands(p,r){
 const path=throwPath(r.wind/.44,p.look?.type);
 p.actionT=.78-r.wind;
 // Rotate the hands and the player together before releasing toward the selected teammate.
 const u=clamp(r.wind/.24,0,1),angle=(r.turn||0)*u*u*(3-2*u);
 p.actionDx=p.dx=sin(angle);p.actionDy=p.dy=-r.side*cos(angle);
 g.ball.x=p.x+p.dx*path.reach;g.ball.y=p.y+p.dy*path.reach;g.ball.z=path.height;
}
function chooseThrow(high){
 const r=g.throwIn;
 if(!r||g.out||r.wind||g.paused||g.done)return;
 const p=g.players.find(u=>u.id===r.id),q=g.players.find(u=>u.id===(high?r.far:r.near));
 r.turn=atan2(q.x-p.x,Math.abs(q.y-p.y));
 r.high=high;r.wind=.001;
}
function throwStep(dt){
 const r=g.throwIn,p=g.players.find(u=>u.id===r.id),b=g.ball;
 r.age+=dt;
 if((r.team||g.cfg.versus)&&!r.wind&&r.age>.88)chooseThrow(g.cfg.difficulty>0);
 if(!r.wind)return;
 r.wind=Math.min(.44,r.wind+dt);placeInHands(p,r);
 if(r.wind<.44)return;
 const q=g.players.find(u=>u.id===(r.high?r.far:r.near));
 const target={x:q.x,y:q.y};
 const dx=q.x-b.x,dy=q.y-b.y;
 const [nx,ny]=vec(dx,dy),length=hypot(dx,dy);
 const ticks=Math.round(60*(r.high?clamp(length/410,1.05,1.59):.61)),time=ticks/60;
 const speed=length/time+FIELDS[g.cfg.field].roll*.12*(ticks-1)/120;
 const cross=r.high&&!r.team;
 const z=cross?(q.look?.type==='Kind'?51:q.look?.type==='Jugendlich'?58:65):11;
 Object.assign(b,{vx:nx*speed,vy:ny*speed,vz:(z-b.z)/time+215*(time+1/60),owner:null,lock:.30,
  delivery:{team:p.team,kind:cross?'cross':'pass',from:p.id,to:q.id,origin:{x:p.x,y:p.y},
   target,z,banks:0,ticks,remaining:ticks,finish:null,thrown:true,sent:g.elapsed}});
 p.cool=.55;g.throwIn=null;g.msgTime=0;
 if(!r.team)g.active=q.id;
 if(cross)notify('FLANKE!',.48);
 sfx('lift');
}
function wingCross(p){
 return !g.cfg.drill&&g.cfg.format==='team'&&!g.oneTwo&&g.ball.owner===p.id&&
   R-p.x<(R-L)*.30&&Math.abs(p.y-CY)>(B-T)*.24&&!sprint&&!keys.shift;
}
function wallSide(p){
 if(!isDuel()||!FIELDS[g.cfg.field].wall)return 0;
 const [x,y]=controls();
 if(Math.abs(y)>.64&&Math.abs(x)<.76)return Math.sign(y);
 return Math.min(p.y-T,B-p.y)<146?(p.y<CY?-1:1):0;
}
// Unfold the pitch at the board and compensate for the different losses
// of normal and tangential speed at impact.
function mirrorLane(p,target,side){
 const edge=side<0?T:B;
 return edge+side*Math.abs(edge-target.y)*.94/FIELDS[g.cfg.field].wall-p.y;
}
function bankRun(p,side){
 const dir=p.team?-1:1,wall=side<0?T:B;
 const target={x:clamp(p.x+dir*152,L+32,R-32),y:clamp(p.y+side*32,T+55,B-55)};
 const dy=mirrorLane(p,target,side),dx=target.x-p.x;
 const travel=hypot(dx,dy),duration=clamp(hypot(dx,target.y-p.y)/175+.08,.62,1.03);
 const speed=clamp((travel-23)/duration+FIELDS[g.cfg.field].roll*duration*.58,150,1130);
 release(p,dx,dy,speed,false,'bank');
 Object.assign(g.ball.delivery,{to:p.id,target,held:controls(),side,wall});
 pose(p,'pass',.30,dx,dy);
 p.bankCD=3.6;
 const gap=Math.abs(p.y-wall);
 if(!p.team&&(sprint||keys.shift)&&gap<61&&Math.abs(dx)>115){
  const time=clamp(duration*.58,.35,.55);
  g.ball.delivery.run={age:0,time,start:p.y};
  p.moveSide=side;pose(p,'wall',time,1,0);sfx('lift');
  notify('WANDLAUF!',.65);return;
 }
 if(!p.team){g.destination=null;notify('BANDE & LAUF!',.65)}
 sfx('shot');
}
function boardHit(b,f){
 if(b.x<L||b.x>R){if(b.delivery)b.delivery.endBoard=true;b.x=clamp(b.x,L,R);b.vx*=-f.wall;b.vy*=.94}
 if(b.y<T||b.y>B){
  const edge=b.y<T?T:B;
  b.y=edge+(edge-b.y)*f.wall;b.vy*=-f.wall;b.vx*=.94;
 }
 if(b.delivery)b.delivery.banks++;
}
function fakeShot(){
 const p=getActive(),d=g.duel,[x,y]=strikeDirection(p);
 cancelShot();
 if(p.stun||p.slide||p.feint||d.fakeUntil>g.elapsed)return;
 d.fakeUntil=g.elapsed+.84;d.rush=null;
 pose(p,'fake',.43,x,y);p.brake=.14;
 d.cue={at:g.elapsed,x:p.x,y:p.y,dx:x,dy:y};
 notify('SCHUSSFINTE!',.50);
 sellFake(p,x,y);
}
// Everyone who has to react to a shot can fall for the feint: the keeper goes
// down in the faked corner, the nearest defender steps into the block. They
// remember it for a while, so the next charge has to be a real one.
function sellFake(p,x,y){
 const level=g.cfg.difficulty,keeper=g.players.find(u=>u.gk&&u.team!==p.team);
 const near=isDuel()?null:g.players.filter(u=>!u.gk&&u.team!==p.team&&u.stun<=0&&(u.x-p.x)*x+(u.y-p.y)*y>0)
  .sort((a,b)=>dist(a,p)-dist(b,p))[0];
 const aim=keeper&&x>.2?p.y+y/x*(keeper.x-p.x):NaN;
 const scared=keeper&&!keeper.dive&&dist(p,keeper)<345&&dist(p,keeper)>45&&Math.abs(aim-CY)<goalHalf()+34;
 const blocks=near&&dist(near,p)<104;
 if(!scared&&!blocks)return;
 const known=g.elapsed-(g.sawFake??-99)<tier([3,7,12],level);
 g.sawFake=g.elapsed;
 if(known){notify('FINTE DURCHSCHAUT!',.6);return}
 if(blocks){near.stun=tier([.62,.50,.38],level);near.vx*=.2;near.vy*=.2;pose(near,'block',near.stun,-x,-y)}
 if(scared)g.bite={id:keeper.id,from:p.id,at:g.elapsed+tier([.13,.17,.21],level),side:Math.sign(aim-keeper.y)||(p.y<CY?1:-1)};
}
const keeperBox=()=>isDuel()?118:172;
// A ball that lies free in front of the goal, or a back pass that runs out of
// steam, belongs to the keeper as long as nobody else gets there first.
function keeperRush(p,dt,gx,dir,v){
 const b=g.ball,d=b.delivery,pace=hypot(b.vx,b.vy),called=d?.to===p.id&&d.team===p.team;
 const was=p.rushing;p.rushing=false;
 if(g.cfg.drill||g.restart>0||b.owner!==null||b.z>30||p.dive&&p.actionT>0||d?.thrown||d?.kind==='cross')return false;
 if(!called&&(pace>190||d?.kind==='shot'&&pace>110||d?.kind==='pass'&&g.players.some(u=>u.id===d.to&&!u.gk&&dist(u,b)<150)))return false;
 const x=b.x+b.vx*.22,y=b.y+b.vy*.22,out=dir*(x-gx);
 if(out>(called?330:keeperBox()+70)||Math.abs(y-CY)>goalHalf()+(called?190:125))return false;
 const run=v*1.42,eta=hypot(x-p.x,y-p.y)/run;
 let rival=9,mate=9;
 for(const u of g.players){
  if(u===p||u.stun>0||u.fall)continue;
  const t=hypot(x-u.x,y-u.y)/Math.max(150,speed(u)*1.2);
  if(u.team!==p.team)rival=Math.min(rival,t);else mate=Math.min(mate,t);
 }
 if(eta>rival*(was?1.02:.86)||!called&&mate<eta*.62)return false;
 p.rushing=true;move(p,x,y,dt,run);
 const [nx,ny]=vec(b.x-p.x,b.y-p.y);if(nx||ny){p.dx=nx;p.dy=ny}
 return true;
}
function keeperBite(p,dir){
 const f=g.bite;
 if(f?.id!==p.id||g.elapsed<f.at)return false;
 g.bite=null;
 if(g.ball.owner!==f.from||p.dive)return false;
 const flight=.27;
 p.dive={type:'low',flight,plant:.07,start:p.y,travel:f.side*31,side:f.side,high:false,tilt:1.43,targetY:p.y+f.side*48,targetZ:6};
 pose(p,'dive',flight+tier([.74,.62,.50],g.cfg.difficulty),dir,0);p.vx=p.vy=0;p.dx=dir;p.dy=0;
 notify('TORWART LIEGT!',.6);flow('fake');
 return true;
}
function readWindup(p,me,d,level,dt,run){
 const f=d.cue;
 if(!f)return false;
 const age=g.elapsed-f.at;
 if(age<.10)return false;
 if(!f.commit){
  const x=p.x-f.x,y=p.y-f.y,along=x*f.dx+y*f.dy,side=y*f.dx-x*f.dy;
  if(along<24||along>178||Math.abs(side)>63||age>.24){d.cue=null;return false}
  const known=g.elapsed-d.sawFake<tier([1.3,4,8],level);
  d.sawFake=g.elapsed;d.rush=null;
  if(known){
   d.cue=null;d.pressure=Math.max(.22,d.pressure);
   notify('FINTE DURCHSCHAUT!',.52);return false;
  }
  f.commit=true;f.until=tier([.67,.57,.45],level);
  const jump=clamp(-side*1.52,-61,61)||(me.y<=CY?32:-32);
  f.tx=p.x-f.dx*28-f.dy*jump;f.ty=p.y-f.dy*28+f.dx*jump;
  pose(p,'block',f.until-.10,-f.dx,-f.dy);
 }
 if(age>f.until){d.cue=null;return false}
 move(p,f.tx,f.ty,dt,run*1.42);return true;
}
// Shared by preview, tap, double tap and held passes. Weigh angle first
// outside the dead zone. A distant straight option beats a nearby square one.
function receiver(p,cross=false,stick=controls()){
 const [ax,ay]=stick,m=hypot(ax,ay),directed=m>.19;
 const defenders=g.players.filter(u=>u.team!==p.team);
 let best=-Infinity,choice=null;
 for(const u of g.players){
  if(u===p||u.team!==p.team)continue;
  const dx=u.x-p.x,dy=u.y-p.y,d=Math.max(1,hypot(dx,dy));
  const cosine=directed?(ax*dx+ay*dy)/(m*d):0;
  // The own keeper is an outlet only when the stick clearly points there.
  if(u.gk&&(cross||cosine<.9||d<70||g.cfg.drill))continue;
  const space=clamp(laneSpace(p,u,defenders),0,100);
  const score=(directed?-Math.acos(clamp(cosine,-1,1))*390-Math.min(d,900)*.11+space*.16:
   cross?dx-.32*Math.abs(u.y-CY)+space*.23:dx*.41-d*.65+space*1.12)
   -(u.stun>0||u.fall?directed?90:295:0);
  if(score>best){best=score;choice=u}
 }
 return choice;
}
// Time to choose the next ball. Without input the keeper plays it alone.
function keeperWait(time,p){return p?.team||g.cfg.drill?time:time+.75}
function ownKeeper(){return g.cfg.drill?null:g.players.find(u=>u.gk&&!u.team)||null}
// While our keeper holds the ball, pass and shot decide what happens next.
function keeperHas(){const k=ownKeeper();return k&&g.ball.owner===k.id&&!g.deadBall&&!g.throwIn&&!g.out&&!g.cinematic&&!(k.dive&&k.actionT>.12)?k:null}
function keeperPlay(long){
 const k=keeperHas();if(!k)return false;
 const mates=g.players.filter(u=>!u.team&&!u.gk&&u.stun<=0&&!u.fall);
 const q=long?mates.sort((a,b)=>b.x-a.x)[0]:receiver(k)||mates[0];
 if(!q)return true;
 k.cool=.8;
 if(long){
  const b=g.ball,[nx,ny]=vec(q.x-k.x,q.y-k.y),x=k.x+nx*23,y=k.y+ny*23,length=Math.max(60,hypot(q.x-x,q.y-y));
  const ticks=Math.round(60*clamp(length/464,.72,1.54)),t=ticks/60;
  release(k,nx,ny,length/t+FIELDS[g.cfg.field].roll*.12*(ticks-1)/120,false,'pass',215*(t+1/60));
  Object.assign(b.delivery,{origin:{x,y},target:{x:q.x,y:q.y},z:0,to:q.id,ticks,remaining:ticks,finish:null,held:controls()});
  pose(k,'shot',.32,nx,ny);notify('ABSCHLAG!',.55);sfx('shot');
 }else sendPass(k,q);
 g.active=q.id;g.destination=null;return true;
}
// Pulling the stick back to the keeper turns the hook of 1+1 into a back pass.
function backPass(p){
 const k=isDuel()&&g.ball.owner===p.id?ownKeeper():null,[x,y]=controls(),m=hypot(x,y);
 if(!k||m<.45||dist(p,k)<90)return null;
 return (x*(k.x-p.x)+y*(k.y-p.y))/(m*dist(p,k))>.9?k:null;
}
function passStick(){
 const stick=controls(),h=g.passHold;
 if(!h)return stick;
 if(hypot(...stick)>.19){h.stick=stick;h.aimAt=g.elapsed}
 else if(h.stick&&g.elapsed-h.aimAt<.12)return h.stick;
 return stick;
}
function passPreview(){
 if(g.cfg.drill||g.cinematic||g.done||g.out||g.throwIn||g.deadBall||g.strike||shotHeld)return null;
 const keeper=keeperHas();if(keeper)return receiver(keeper)?.id;
 if(isDuel())return backPass(getActive())?.id??null;
 if(g.ball.owner!==g.active)return null;
 const p=getActive();
 if(g.tapPass)return g.tapPass.to;
 if(g.oneTwo?.to===p.id)return g.oneTwo.from;
 return receiver(p,wingCross(p)||(g.passHold?.age||0)>.16,passStick())?.id;
}
function playTap(through){
 const tap=g.tapPass;g.tapPass=null;
 if(!tap||g.active!==tap.id||g.ball.owner!==tap.id||g.strike||g.lastPlay)return;
 const q=g.players.find(u=>u.id===tap.to);
 if(q)sendPass(getActive(),q,through?0:tap.bank,through);
}
function passDown(){
 if(g?.lastPlay)return;
 if(g&&(g.out||g.strike?.id===g.active))return;

 if(!g||g.paused||g.done||g.restart>0||g.cinematic)return;
 if(g.deadBall){if(!g.deadBall.team)chooseKick(false);return}
 if(g.throwIn){if(!g.throwIn.team)chooseThrow(true);return}
 if(keeperPlay(false))return;
 if(shotHeld&&hold>=.10&&!g.cfg.drill&&g.ball.owner===g.active){fakeShot();return}
 takeKickoff();if(inFlight()){requestFinish('bicycle');return}if(g.passHold)return;
 if(g.tapPass){playTap(true);return}
 if(wingCross(getActive())){crossBall();return}
 if(g.cfg.drill||g.cfg.format!=='team'||g.ball.owner!==g.active||g.oneTwo||keys.shift||sprint){
  passAction();return;
 }
 g.passHold={id:g.active,age:0};passStick();
}
function passUp(){
 if(!g?.passHold)return;
 const id=g.passHold.id,stick=passStick();g.passHold=null;
 if(g.ball.owner===id&&g.active===id){
  if(g.time<=.25||sprint||keys.shift){passAction();return}
  const p=getActive(),q=receiver(p,false,stick),[x,y]=stick;
  if(!q)return;
  g.tapPass={id,to:q.id,at:g.elapsed,bank:passBoard(x,y)};
  pose(p,'passSet',.16,q.x-p.x,q.y-p.y);
 }
}
function passBoard(x,y){
 return FIELDS[g.cfg.field].wall&&g.cfg.control==='pro'&&Math.abs(y)>.8&&Math.abs(x)<.4&&!(keys.shift||sprint)?Math.sign(y):0;
}
function inFlight(){
 const f=g?.ball.delivery;
 return f?.kind==='cross'&&f.to===g.active?f:null;
}
function crossBall(){
 const p=getActive(),b=g.ball;
 if(p.id!==b.owner||g.cfg.format!=='team'||g.cfg.drill||g.paused||g.cinematic||g.done)return;
 const q=receiver(p,true,passStick());
 if(!q)return;
 // Target reachable open space. At tick N the descending ball will be
 // at heading height. Match the fixed-step integrator, including air drag.
 const behind=q.dx<-.44&&q.x>p.x+50,cutback=p.x>q.x+170&&Math.abs(p.y-CY)>125;
 const drive=q.vx>82&&q.x<R-230;
 const x=clamp(q.x+(behind?24:drive?131:cutback?58:105),L+42,R-83),y=clamp(q.y+(CY-q.y)*.45,q.y-58,q.y+58);
 const length=hypot(x-p.x,y-p.y);
 if(length<85){sendPass(p,q);return}
 const ticks=Math.round(60*clamp(length/460,.96,1.56)),time=ticks/60;
 const drag=FIELDS[g.cfg.field].roll*.12;
 const speed=(length-23)/time+drag*(ticks-1)/120;
 const high=q.look?.type==='Kind'?51:q.look?.type==='Jugendlich'?58:65;
 const z=cutback?Math.max(39,high-21):drive?46:high;
 const loft=z/time+215*(time+1/60);
 release(p,x-p.x,y-p.y,speed,false,'cross',loft);
 Object.assign(b.delivery,{to:q.id,target:{x,y},z,ticks,remaining:ticks,finish:null,behind,drive,cutback});
 g.destination=null;g.active=q.id;g.passHold=null;
 notify('FLANKE!',.45);sfx('shot');
}
const airKeys={header:'KOPF',plunge:'FLUGKOPF',volley:'VOLLEY',bicycle:'FALLRÜCK'};
// Every finish in the air has a run-up, a take-off, a flight and a landing.
// lead: ticks from the gather step to the ball, time: seconds until the player
// is back on both feet, land: seconds from the ball to the ground, go: pace
// through the air, back: distance behind the ball, z: height of the contact.
const AIR={
 header:{lead:23,time:.90,land:.28,go:125,back:9,z:61},
 plunge:{lead:24,time:1.28,land:.24,go:185,back:14,z:26},
 volley:{lead:26,time:1.16,land:.28,go:70,back:12,z:40},
 bicycle:{lead:30,time:1.30,land:.34,go:34,back:0,z:52}
};
const airLabels={header:'KOPFBALL!',plunge:'FLUGKOPFBALL!',volley:'SEITFALLZIEHER!',bicycle:'FALLRÜCKZIEHER!'};
// One optional second tap in the last eleven simulation frames of a
// self-set. Only the contact can award the boost, never the input itself.
function timeFinish(f){
 if(!f.self||f.timing)return;
 f.timing=f.remaining<=f.window?'perfect':'early';
 notify(f.timing==='perfect'?'PERFEKT!':'ZU FRÜH',.48);
}
function readCross(f){
 if(f.behind)return 'bicycle';
 if(f.drive)return 'plunge';
 if(f.cutback||f.z<=46)return 'volley';
 return 'header';
}
function requestFinish(move){
 const f=inFlight();
 if(!f||f.self||f.remaining<=1)return;
 // Allow a late manual correction while the automatic takeoff is still reversible.
 if(f.started){
  if(move==='auto'||f.manual||f.remaining<7)return;
  f.started=false;
 }
 // A manual gesture always outranks a later shot press.
 if(move==='auto'){
  if(f.manual)return;
  move=readCross(f);
 }else f.manual=true;
 f.finish=move;notify(airLabels[move],.85);meetAt(f);
 // The stick picks a point on the goal line, so a later contact keeps it.
 const from=f.base||f.target;f.aim=onward(from,strikeDirection({x:from.x,y:from.y,dx:1,dy:0}));
 if(f.base?.delay&&f.aim[0]>.2)f.aim=vec(R-f.target.x,from.y+f.aim[1]/f.aim[0]*(R-from.x)-f.target.y);
}
// A diving header waits for the ball to drop, an overhead kick takes it early.
// The flight itself never changes, only the moment on it.
function meetAt(f){
 const b=g.ball,a=AIR[f.finish],q=getActive();
 const base=f.base||(f.base={ticks:f.ticks,z:f.z,x:f.target.x,y:f.target.y,delay:0});
 const left=f.remaining-base.delay;
 if(left<16)return;
 const want=a.z*(q.look?.type==='Kind'?.80:q.look?.type==='Jugendlich'?.90:1);
 const [ux,uy]=vec(b.vx,b.vy),pace=Math.max(0,hypot(b.vx,b.vy)-FIELDS[g.cfg.field].roll*.12*left/60)/60;
 let n=0,z=base.z,fall=b.vz-430*left/60,x=base.x,y=base.y;
 while(z>want&&n<12){
  const nx=x+ux*pace,ny=y+uy*pace;
  if(nx>R-66||ny<T+16||ny>B-16)break;
  fall-=430/60;if(z+fall/60<20)break;
  z+=fall/60;x=nx;y=ny;n++;
 }
 base.delay=n;f.remaining=left+n;f.ticks=base.ticks+n;f.z=z;f.target={x,y};
}
function launch(p,f,a,ticks){
 const back=f.finish==='bicycle';
 pose(p,f.finish,a.time,back?-1:1,0);p.actionT=a.time-(a.lead-ticks)/60;
 p.contactAim={...f.target,z:f.z,time:a.lead/60,px:f.target.x-a.back,py:f.target.y};
}
// The runner arrives together with the ball: wait behind the spot, run in,
// take off at full pace and fly through the contact.
function meetCross(p,f,dt){
 const a=AIR[f.finish],go=a?a.go:130,x=f.target.x-(a?a.back:0)-p.x,y=f.target.y-p.y,d=hypot(x,y),t=Math.max(1,f.remaining)/60;
 if(a&&!f.started&&f.remaining<=a.lead&&p.stun<=0&&d<go*t+44){
  f.started=true;launch(p,f,a,f.remaining-1);
 }
 if(f.started&&p.action===f.finish&&p.stun<=0){
  // Airborne. Nothing but the take-off decides where the body goes.
  const v=Math.min(260,d/t);
  if(d>.5){p.vx=x/d*v;p.vy=y/d*v}else p.vx=p.vy=0;
  p.x+=p.vx*dt;p.y+=p.vy*dt;return;
 }
 const gap=d-go*Math.min(.85,Math.max(0,t-.10)),v=clamp(gap*10,0,speed(p)*1.12);
 steer(p,d>1?x/d*v:0,d>1?y/d*v:0,dt,11);
}
function crossContact(b,f){
 if(--f.remaining>0)return false;
 const q=getActive();
 if(q.stun>0||dist(b,q)>32||b.z>74||b.z<18){
  b.delivery=null;return false;
 }
 if(!f.started){
  // Cushion an unplayed cross rather than letting it fly through the receiver.
  give(q);pose(q,'chest',.32,1,0);energise(10);g.combos++;
  return true;
 }
 q.contactAim={x:b.x,y:b.y,z:b.z,time:AIR[f.finish].lead/60,px:q.x,py:q.y};
 if(g.cfg.drill==='aerial'){
  g.cleanFinish=f.finish===airLessons[g.drillCount];
  g.serveAgain=g.elapsed+1.18;
 }
 const volley=f.finish==='volley'||f.finish==='bicycle';
 const timed=f.self&&f.timing==='perfect';
 const speed={volley:773,bicycle:860,header:567,plunge:704}[f.finish]*(timed?1.16:1);
 const [nx,ny]=f.aim;
 const t=clamp((R-b.x)/(speed*Math.max(.1,nx)),.08,.88);
 b.vx=speed*nx;b.vy=speed*ny;b.vz=Math.min(34,(13-b.z)/t+215*t);
 b.last=q.id;b.from=q.x;b.lock=.37;b.spin=0;b.power=timed?.82:volley?.48:0;
 b.delivery={kind:'shot',finishType:f.finish,from:q.id,team:0,banks:0,sent:g.elapsed,timed:!!timed};
 q.impactSerial=q.actionSerial;g.shotCount++;g.combos++;g.trail=[];flow('air');
 accent(timed?'turbo':'air',q);
 energise((timed?25:17));
 g.impact=timed?.145:.10;shotImpact(speed);
 notify(timed?'TURBO!':airLabels[f.finish],.8);
 sfx(timed?'turbo':volley?'power':'shot');
 return true;
}
// Flow rewards variety in 3+1: every new idea in the same attack counts fully,
// repeating the last one only by a third. Losing the ball ends it.
const inFlow=()=>g.flow.n>=3&&g.elapsed<g.flow.until;
// Counted for both teams, shown after the final whistle.
function credit(p,what){if(what==='steals'&&p&&!p.team)taught('steal');if(p&&!g.cfg.drill){(p.tally??={})[what]=(p.tally[what]||0)+1}}
const worth={goals:5,assists:3,saves:2,steals:1,skills:1};
const worthNames={goals:['Tor','Tore'],assists:['Vorlage','Vorlagen'],saves:['Parade','Paraden'],steals:['Ballgewinn','Ballgewinne'],skills:['Trick','Tricks']};
function bestPlayer(){
 const won=Math.sign(g.score[0]-g.score[1]),value=p=>Object.entries(p.tally||{}).reduce((a,[k,n])=>a+n*worth[k],0)+(p.team===0?.1:0)+(p.i===0?.05:0);
 return g.players.filter(p=>!won||p.team===(won>0?0:1)).sort((a,b)=>value(b)-value(a))[0];
}
const mates60=['Nils','Aylin','Tarek','Mara','Pelle','Defne','Olli','Svea','Kemal','Rike','Jonte','Lale','Ivo','Greta','Matti','Selin','Bela','Ronja','Arda','Tilda','Enno','Yara','Piet','Hanna','Sami','Fritzi','Danilo'];
function playerName(p){
 if(p.team===0){
  if(p.i===0)return g.cfg.online?.names[0]||state.player.name;
  return ROSTER[(g.cfg.crew||state.roster)[p.gk?2:p.i-1]]?.name||'Nr. '+(p.i+1);
 }
 if(isDuel())return p.gk?tr('Torwart'):g.cfg.opponent||tr('KI');
 return g.club?p.i===0?g.club.star:mates60[clubs.indexOf(g.club)*3+p.i-1]:tr('Gegner')+' '+(p.i+1);
}
function tallyText(p){
 const list=Object.entries(p.tally||{}).sort((a,b)=>b[1]*worth[b[0]]-a[1]*worth[a[0]]).slice(0,2);
 return list.map(([k,n])=>n+' '+tr(worthNames[k][n>1?1:0])).join(', ');
}
function flow(kind){
 if(g.cfg.drill||g.cfg.format!=='team')return;
 const f=g.flow,before=inFlow();
 if(g.elapsed>=f.until)f.n=0;
 f.n=Math.min(6,f.n+(kind===f.last?.34:1));f.last=kind;f.until=g.elapsed+6.5;
 if(!before&&inFlow()){notify('IM FLOW!',.9);sfx('link')}
}
function energise(n){g.power=clamp(g.power+n*(inFlow()?1.4:1),0,100)}
function warm(n){if(g.club)g.rage=clamp(g.rage+n*tier([.6,.85,1],g.cfg.difficulty),0,100)}
function sendPass(p,q,bank=0,through=false){
 if(q.gk){bank=0;through=false}
 const back=g.oneTwo?.from===q.id&&g.oneTwo.to===p.id;
 const go=!through&&!back&&!bank&&!q.gk&&!p.gk&&(keys.shift||sprint)&&R-p.x>90;
 const t=clamp(dist(p,q)/610,.09,.48);
 const lead=through?clamp(dist(p,q)*.4,48,128):0;
 const pressure=Math.max(0,...g.players.filter(u=>u.team!==p.team&&!u.stun).map(u=>1-dist(u,p)/62));
 const error=(p.team===0&&inFlow()?.35:1)*pressure*clamp((99-p.stats[3])/55,.12,1)*(p.lean<0?-1:1)*Math.min(49,dist(p,q)*.13);
 const x=clamp(q.x+q.vx*t+lead,L+18,R-18),y=clamp(q.y+q.vy*t+lead*clamp(q.vy/265,-.35,.35),T+18,B-18);
 const heel=!bank&&!through&&dist(p,q)<250&&((x-p.x)*p.dx+(y-p.y)*p.dy)<-.65*dist(p,q);
 const wall=bank<0?T:B,aim=bank?wall+bank*Math.abs(y-wall)*.94/FIELDS[g.cfg.field].wall:y;
 const length=hypot(x-p.x,aim-p.y);
 const pace=through?clamp((length-23)/Math.max(.38,lead/175+.16)+45,235,870):heel?clamp(length*2.35,310,505):0;
 release(p,x-p.x,aim+error-p.y,pace|| (bank?clamp(length*2.15,500,1300):clamp(length*(1.55+p.stats[3]*.006),360,960)),false,'pass');
 if(heel)pose(p,'heelPass',.43,p.dx,p.dy);
 Object.assign(g.ball.delivery,{to:q.id,target:{x,y},held:controls(),through,heel,back,error});
 if(!q.gk)g.active=q.id;
 g.destination=null;
 if(go){
  const flank=p.y<=q.y?-1:1;
  g.oneTwo={from:p.id,to:q.id,until:g.elapsed+2.25,flank,queued:false,
   x:Math.min(R-42,p.x+330),y:clamp(p.y+flank*86,T+34,B-34)};
 }
 sfx('pass');notify(q.gk?'RÜCKPASS':p.gk?p.feet?'PASS':'ABWURF':through?'STEILPASS!':heel?'HACKENPASS!':back?'DOPPELPASS!':go?'PASS & LAUF!':'PASS',.55);
}
function fieldInput(e){
 if(g?.cfg.versus)return;
 if(g&&(g.out||g.strike?.id===g.active))return;

 if(!g||!window.Arena3D?.ready||g.done||g.paused||(g.cfg.drill&&g.cfg.drill!=='penalty')||g.restart>0||g.cinematic||e.button!==0)return;
 const pick=window.Arena3D.pick(g,e.clientX,e.clientY);
 if(!pick)return;
 if(g.cfg.drill==='penalty'){
  if(pick.goal&&g.ball.owner===g.active){
   g.spot={y:spotY(pick.y),z:spotZ(pick.height??g.spot?.z??14)};sfx('pass');
  }
  return;
 }
 takeKickoff();const p=getActive(),owns=g.ball.owner===p.id;
 if(inFlight()){if(pick.goal)requestFinish('header');return}
 if(g.deadBall){if(!g.deadBall.team&&pick.mate)chooseKick(pick.mate.id===g.deadBall.far);return}
 if(g.throwIn){if(!g.throwIn.team&&pick.mate)chooseThrow(pick.mate.id===g.throwIn.far);return}
 if(pick.mate){
  if(owns)sendPass(p,pick.mate);
  else{g.oneTwo=null;g.keepSelection=g.elapsed+(g.cfg.switching==='auto'?.8:3);g.active=pick.mate.id;g.destination=null;notify('WECHSEL',.4)}
 }else if(owns&&pick.goal){
  shotAction(pick.y);
 }else g.destination={id:p.id,x:clamp(pick.x,L+16,R-16),y:clamp(pick.y,T+16,B-16)};
}
$('webgl').addEventListener('pointerdown',fieldInput);
function cameraLabel(){
 const btn=$('cameraView'),practice=g.cfg.drill==='tricks',pro=g.cfg.control==='pro'&&(!g.cfg.drill||practice||g.cfg.drill==='aerial');
 $('shoot').hidden=practice||g.cfg.drill==='slalom';
 $('sprint').hidden=practice||g.cfg.drill==='penalty';
 $('match').classList.toggle('spot-kick',g.cfg.drill==='penalty');
 $('match').classList.toggle('practice',practice);
 $('skills').hidden=$('proTip').hidden=!pro;
 $('trick').hidden=pro||!!g.cfg.drill&&g.cfg.drill!=='tricks';
 $('controlTip').hidden=!!g.cfg.drill;
 $('match').classList.toggle('dual',pro);
 $('actionHint').textContent=tr(isDuel()?'X Haken/Rempeln · C Trick/Block · Shift Sprint/Jagen · P Pause':g.cfg.drill?'X Rempeln · C Trick · Shift Sprint · P Pause':'X Pass (halten für Flanke) · C Trick/Rempeln · Shift Sprint · P Pause');
 $('duelTip').hidden=!isDuel();$('comboTip').hidden=$('skillTip').hidden=pro||!!g.cfg.drill;
 $('giveAndGo').hidden=!!g.cfg.drill||g.cfg.format!=='team';
 $('touchTip').hidden=!!g.cfg.drill||!window.Arena3D?.ready;
 btn.hidden=!!g.cfg.drill||!!g.cfg.versus||!window.Arena3D?.ready;
 btn.textContent=tr(g.chase?'Seite':'Torblick');
 $('goalInfo').textContent=tr(g.chase?'Angriff nach vorn ↑':'Angriff nach rechts →');
}
$('cameraView').onclick=()=>{
 if(!g||g.paused||g.done||g.cfg.drill||!window.Arena3D?.ready)return;
 g.chase=!g.chase;g.destination=null;cameraLabel();render();
};
function passAction(){
 if(g?.lastPlay)return;
 if(g?.cfg.drill==='tricks')return;
 if(g&&(g.out||g.strike?.id===g.active))return;

 if(!g||g.paused||g.done||g.restart>0||g.cinematic)return;
 if(g.deadBall){if(!g.deadBall.team)chooseKick(false);return}
 if(g.throwIn){if(!g.throwIn.team)chooseThrow(true);return}
 if(keeperPlay(false))return;
 const p=getActive(),b=g.ball;if(!p)return;g.destination=null;
 if(wingCross(p)){crossBall();return}
 const carrier=g.players.find(q=>q.id===b.owner);
 if(g.cfg.drill==='tackle'){bump(p);return}
 if(g.cfg.drill)return;
 if(g.cfg.format==='duel'){
  if(g.juggle){g.juggle.landing=true;return}
  if(carrier&&carrier.team!==p.team)bump(p);else if(!carrier)block();
  else if(backPass(p))sendPass(p,ownKeeper());
  else if(wallSide(p)&&R-p.x>64&&!(p.bankCD>0))bankRun(p,wallSide(p));
  else trickAction('hook');return;
 }
 
 if(g.oneTwo?.to===p.id){
  if(carrier===p)sendPass(p,g.players.find(q=>q.id===g.oneTwo.from));
  else g.oneTwo.queued=true;
  return;
 }
 const own=g.players.filter(q=>q.team===0&&!q.gk&&q.id!==p.id);
 if(!own.length)return;
 if(carrier===p){
  sendPass(p,receiver(p),passBoard(...controls()));
 }else{
  const q=own.sort((a,b)=>dist(a,g.ball)-dist(b,g.ball))[0];
  g.keepSelection=g.elapsed+(g.cfg.switching==='auto'?.8:3);g.active=q.id;notify('WECHSEL',.5);
 }
}
// One chain belongs to one uninterrupted possession. The clock stops with play.
const linkWindow=1.38;
function liveChain(p){
 const c=g.chain;
 if(c&&(c.id!==p.id||g.ball.owner!==p.id||p.stun>0||g.elapsed>c.until))g.chain=null;
 return g.chain;
}
function linkMove(p,move,side){
 const prev=liveChain(p),moves=[...(prev?.moves||[]),move];
 g.chain={id:p.id,moves,side,until:g.elapsed+p.actionDuration+linkWindow,queued:null};
 if(prev){
  p.exitBurst=moves.length===3?.40:.24;
  g.combos++;energise((moves.length===2?7:12));
  sfx(moves.length===2?'link':'triple');
 }
}
function nextMove(c){
 return ['roulette','rainbow','elastic'].find(m=>!c.moves.includes(m));
}
// The same free-flight and foot contact as a teammate's cross. A defender
// can take the ball during the lift. The shot does not exist until contact.
function liftForFinish(p,bicycle,aim,raised=false){
 const b=g.ball,finish=bicycle?'bicycle':'volley';
 const air=AIR[finish],ticks=air.lead+(raised?0:bicycle?14:15),time=ticks/60;
 const target={x:clamp(p.x+32,L+22,R-17),y:p.y};
 const [nx,ny]=vec(target.x-b.x,target.y-b.y);
 const speed=dist(target,b)/time+FIELDS[g.cfg.field].roll*.12*(ticks-1)/120;
 const z=p.look?.type==='Kind'?51:p.look?.type==='Jugendlich'?58:65;
 const loft=(z-b.z)/time+215*(time+1/60);
 clearSkills();g.chain=g.destination=g.passHold=g.oneTwo=g.duel.rush=null;
 p.feint=p.touch=null;p.protect=p.skill=0;
 Object.assign(b,{owner:null,last:p.id,lock:time+.05,vx:nx*speed,vy:ny*speed,vz:loft,spin:0,power:0,
  delivery:{kind:'cross',self:true,window:11,z,team:0,from:p.id,to:p.id,ticks,remaining:ticks,target,finish,aim:onward(target,aim),banks:0}});
 if(raised){
  launch(p,b.delivery,air,ticks);
  b.delivery.started=true;
 }else pose(p,'scoop',bicycle?14/60:15/60,1,0);
 notify(airLabels[finish],.7);sfx('lift');
}
function comboShot(p,aimY){
 const c=liveChain(p);
 if(!c||c.moves.length<2||hold>=.32)return false;
 const aim=strikeDirection(p,aimY);
 if(p.actionT>0)c.queued={finish:true,aim};
 else liftForFinish(p,c.moves.length===3,aim);
 return true;
}
function advanceChain(p){
 const c=liveChain(p);
 if(!c?.queued||p.actionT>0)return;
 const q=c.queued;c.queued=null;
 if(q.finish)liftForFinish(p,c.moves.length===3,q.aim);
 else trickAction(q.variant,q.side);
}
function showChain(){
 const c=g.chain,box=$('chain'),n=c?.moves.length||0;
 box.hidden=!n||!!g.cinematic||g.done;
 const ready=n>=2&&!box.hidden;
 $('shoot').classList.toggle('chain-shot',ready&&!shotHeld);
 $('trick').classList.toggle('link-next',n>0&&n<3&&!box.hidden);
 if(box.hidden)return;
 const finish=n===3?'FALLRÜCK':'VOLLEY';
 if(ready&&!shotHeld)$('shoot').textContent=tr(finish);
 const next=c.queued?(c.queued.finish?finish:tricks[c.queued.variant]):n===3?'SCHUSS!':n===2?'TRICK / SCHUSS':'TRICK +';
 $('chainCount').textContent='×'+n;
 $('chainWord').textContent=tr(next);
 $('chainTrack').style.transform='scaleX('+clamp((c.until-g.elapsed)/linkWindow,0,1)+')';
 box.classList.toggle('maxed',n===3);box.classList.toggle('buffered',!!c.queued);
}
const tricks={...tricks35,chop:'CHOP!',hocus:'HOKUSPOKUS!',sombrero:'SOMBRERO!',around:'AROUND THE WORLD!',heel:'HACKENLUPFER!',reverse:'REVERSE ELASTICO!',pop:'CHIP!',scissors:'DOPPELTER ÜBERSTEIGER!',vcut:'V-CUT!',double:'DOPPEL-ELASTICO!',rainbow:'RAINBOW!',roulette:'ROULETTE!',elastic:'ELASTICO!',hook:'HAKEN!',nutmeg:'TUNNEL!',pull:'SOHLENZIEHER!',trick:'ÜBERSTEIGER!'};
// The same radial recognizer drives gamepads and the touch wheel.
// Crosses and defensive actions need the first edge, not the full path.
const strokes={touch:null,pad:null};
const sectorOf=(x,y)=>(Math.round(atan2(x,-y)*4/Math.PI)+8)%8;
const directions=['rainbow','nutmeg','elastic','roulette','pull','roulette','elastic','nutmeg'];
function cancelStroke(source){
 const s=strokes[source];
 if(g?.juggle?.source===source)g.juggle.landing=true;
 if(g?.pending?.source===source)g.pending=null;
 strokes[source]=null;
}
function clearSkills(){
 strokes.touch=strokes.pad=null;
 if(g){
  if(g.juggle){
   const p=getActive();
   if(p?.action==='juggle')p.actionT=0;
  }
  g.juggle=g.pending=null;
 }
}
const courses={artist:['chop','hocus','around'],freestyle:['reverse','sombrero','around'],start:['rainbow','elastic','pull'],advanced:['scissors','pop','nutmeg'],spin:['roulette','elastic','roulette']};
const cues={chop:'→ ↑',hocus:'→ ↓',reverse:'→ →',sombrero:'↑ ↓',around:'↑ →',heel:'↓ ↓',rainbow:'↑',elastic:'→',pull:'↓',pop:'↑ ↑',nutmeg:'↓ ↑',scissors:'← →',roulette:'↷'};
function exercise(){
 const lesson=g.cfg.lesson||'start';
 return (courses[lesson]||[])[Math.min(2,g.drillCount)]||(cues[lesson]?lesson:'rainbow');
}
// The first match explains itself: one thing at a time, only what fits the moment.
// The clock waits until everything has been tried once.
const lessons={
 run:['↔','Lauf mit dem Ball','Zieh den Stick in die Richtung, in die du willst.','stick'],
 pass:['P','Spiel einen Pass','Tippe PASS. Türkis zeigt, wer den Ball bekommt.','pass'],
 trick:['T','Lass einen aussteigen','Tippe TRICK, wenn ein Gegner vor dir steht.','trick'],
 sprint:['»','Zieh an','Halte SPRINT und lauf los. Das kostet Ausdauer.','sprint'],
 shoot:['S','Schieß aufs Tor','Halte SCHUSS kurz und lass los. Länger halten heißt fester.','shoot'],
 steal:['!','Hol dir den Ball','Lauf zum Gegner. TRICK rempelt, SCHUSS grätscht.','trick'],
 goal:['★','Mach ein Tor','Lauf nach vorn, zieh ab. Danach zählt die Zeit.','shoot']
};
function taught(what){
 const t=g?.teach;if(!t||t.done[what]||t.over)return;
 // A goal before the last lesson is a goal, but the lesson stays open.
 if(what!==t.now&&what!=='steal'&&what!=='goal')return;
 t.done[what]=true;t.ok=g.elapsed+1.05;t.was=what;sfx('link');
}
function teachStep(dt){
 const t=g.teach;if(!t||t.over)return false;
 if(g.cinematic||g.restart>0||g.deadBall||g.throwIn||g.out)return true;
 const me=getActive(),[x,y]=controls(),ours=g.players.some(p=>p.id===g.ball.owner&&!p.team),moving=me&&hypot(me.vx,me.vy)>45&&hypot(x,y)>.3;
 t.clock+=dt;
 if(t.now==='run'&&moving)t.ran+=dt;if(t.ran>1.1)taught('run');
 if(t.now==='sprint'&&moving&&(sprint||keys.shift))t.fast+=dt;if(t.fast>.7)taught('sprint');
 if(t.ok<=g.elapsed){
  const theirs=g.players.some(p=>p.id===g.ball.owner&&p.team);
  const next=['run','pass','trick','sprint','shoot','goal'].find(k=>!t.done[k]);
  if(theirs)t.now='steal';else if(ours||t.now==='steal'&&t.done.steal)t.now=next;
  // Nobody gets stuck here: after three minutes the match simply starts.
  if(!next||t.clock>180){t.over=true;t.now=null;state.guided=true;save();notify('Du hast es drauf! Jetzt zählt die Zeit.',2.2);return false}
 }
 return true;
}
function teachBox(box){
 const t=g.teach,ok=t&&t.ok>g.elapsed,key=t&&!t.over&&!g.cinematic&&!g.done?ok?t.was:t.now:null,l=lessons[key];
 for(const id of ['stick','pass','trick','sprint','shoot'])$(id).classList.toggle('teach',!!l&&!ok&&l[3]===id);
 box.hidden=!l;if(!l)return;
 box.dataset.result=ok?'ok':'ready';
 $('coachCue').textContent=ok?'✓':l[0];$('coachMove').textContent=tr(l[1]);$('coachHint').textContent=tr(ok?'Genau so!':l[2]);
}
function coach(){
 const box=$('coach');
 if(g.teach){teachBox(box);return}
 box.hidden=g.cfg.drill!=='tricks'||g.done;
 if(box.hidden)return;
 const correct=g.roundEnd>g.elapsed,again=g.retry>g.elapsed;
 const move=correct?g.lastMove:exercise(),cue=cues[move];
 $('demoStick').dataset.move=move;
 $('demoKeys').textContent=({chop:'L I',hocus:'L K',reverse:'L L',sombrero:'I K',around:'I L',heel:'K K',rainbow:'I',elastic:'L',pull:'K',pop:'I I',nutmeg:'K I',scissors:'J L',roulette:'R'})[move];
 box.dataset.result=correct?'ok':again?'again':'ready';
 $('coachCue').textContent=correct?'✓':cue;
 $('coachMove').textContent=tr(tricks[move])+'  '+Math.min(3,g.drillCount+(correct?0:1))+'/3';
 $('coachHint').textContent=correct?tr('Treffer!'):again?g.reason:tr(move==='roulette'?'R im Halbkreis drehen':cue.length>1?'R zweimal über die Mitte':'R kurz bewegen und loslassen');
 $('goalInfo').textContent=tr('Tricktraining');
 $('gameStatus').textContent=tr('Rechter Stick')+'  '+cue;
}
function drillGesture(variant){
 if(g.roundEnd)return false;
 const want=exercise();
 if(variant===want){g.retry=0;return true}
 g.reason=tr('Noch einmal')+(variant?' · '+tr(tricks[variant]):'');
 g.retry=g.elapsed+.85;
 return false;
}
function validStroke(s){
 return g&&s&&!g.out&&g.strike?.id!==g.active&&g.cfg.control==='pro'&&!g.paused&&!g.done&&!g.cinematic&&!g.deadBall&&!g.throwIn&&
  (!g.cfg.drill||g.cfg.drill==='tricks'&&!g.roundEnd)&&!g.restart&&g.ball.owner===s.id&&g.active===s.id;
}
function flushStroke(){
 const s=g.pending;g.pending=null;
 if(validStroke(s)&&!g.juggle&&!shotHeld)flick(s.x,s.y);
}
function singleOrPair(s){
 const a=g.pending;
 if(a&&validStroke(a)&&a.source===s.source&&s.at-a.at<=(g.cfg.drill==='tricks'?.29:.15)&&g.elapsed-a.at<=(g.cfg.drill==='tricks'?.48:.29)){
  const pair=a.sector*10+s.sector;
  const move=pair===20||pair===60?'chop':pair===24||pair===64?'hocus':pair===0?'pop':pair===4?'sombrero':pair===44?'heel':pair===22||pair===66?'reverse':
   pair===2||pair===6?'around':pair===40?'nutmeg':pair===26||pair===62?'scissors':null;
  if(move){
   g.pending=null;
   trickAction(move,Math.sign(s.x)||Math.sign(a.x));return;
  }
 }
 if(a)flushStroke();
 if(s.sector%2||g.chain){flick(s.x,s.y);return}
 // Briefly keep only the four directions which can start a two-flick move.
 const p=getActive();
 if(p.stun||p.slide||p.trickCD>0||shotHeld)return;
 if(!p.actionT)pose(p,'setTrick',.16);
 g.pending={source:s.source,id:s.id,sector:s.sector,x:s.x,y:s.y,at:g.elapsed};
}
function sampleStick(source,x,y){
 const r=hypot(x,y);
 let s=strokes[source];
 if(r<.31){
  strokes[source]=null;
  if(g?.juggle?.source===source)g.juggle.landing=true;
  if(validStroke(s)&&!s.done&&!g.juggle)singleOrPair(s);
  return;
 }
 if(r<.65||!g)return;
 const angle=atan2(y,x);
 if(!s){
  s=strokes[source]={source,x,y,sector:sectorOf(x,y),angle,id:g.active,at:g.elapsed,sweep:0,done:false};
  if(!validStroke(s)||inFlight()){
   s.done=true;flick(x,y);return;
  }
  takeKickoff();
  return;
 }
 if(s.done||!validStroke(s))return;
 const delta=atan2(sin(angle-s.angle),cos(angle-s.angle));
 s.angle=angle;
 // A jump across the centre is two flicks, never a semicircle.
 if(Math.abs(delta)>2.38){
  sampleStick(source,0,0);sampleStick(source,x,y);return;
 }
 s.sweep+=delta;
 if(Math.abs(s.sweep)>=2.57){
  g.pending=null;s.done=true;
  trickAction('roulette',Math.sign(s.sweep));
 }
}
function skillClock(p){
 const a=g.pending;
 if(a){
  const next=strokes[a.source],delay=g.cfg.drill==='tricks'?(next&&!next.done?.48:.29):next&&!next.done?.29:.15;
  if(!validStroke(a)||g.elapsed-a.at>delay)flushStroke();
 }
 for(const source of ['touch','pad']){
  const s=strokes[source];
  if(!s||s.done)continue;
  if(!validStroke(s)){s.done=true;continue}
  if(g.elapsed-s.at<.34||Math.abs(s.sweep)>.58)continue;
  s.done=true;
  if(g.juggle||shotHeld||p.stun>0||p.slide>0||p.actionT>0||p.trickCD>0||g.chain)continue;
  if(g.cfg.drill==='tricks'){g.reason=tr('Zu lange gehalten');g.retry=g.elapsed+.8;continue}
  g.juggle={source,id:p.id,age:0,count:1,side:Math.sign(s.x)||1,landing:false};
  p.touch=p.feint=null;g.destination=g.passHold=null;
  pose(p,'juggle',.68);p.moveSide=g.juggle.side;
  sfx('lift');
 }
}
// Alternating insteps. A release lets this arc finish before dribbling.
function keepUps(p,b,dt){
 const j=g.juggle;
 j.age+=dt;
 if(j.age>=.68){
  if(j.landing){
   p.actionT=0;p.trap=.21;p.trapSide=j.side;
   b.z=0;g.juggle=null;dribble(p,b,dt);return;
  }
  j.age-=.68;j.side*=-1;j.count++;if(g.cfg.duelMode==='freestyle'&&j.count%3===0)stylePoint(0,'juggle',1);
  pose(p,'juggle',.68);p.moveSide=j.side;
 }
 const u=j.age/.68,height=p.look?.type==='Kind'?38:p.look?.type==='Jugendlich'?44:49;
 const side=j.side*10*cos(Math.PI*u),forward=16+5*sin(Math.PI*u);
 placeTouch(b,p.x+forward*p.dx-side*p.dy,p.y+forward*p.dy+side*p.dx);
 b.z=4*height*u*(1-u);
}

function flick(x,y){
 if(g&&(g.out||g.strike?.id===g.active))return;

 if(!g||g.deadBall||g.cfg.control!=='pro'||(g.cfg.drill&&!['tricks','aerial'].includes(g.cfg.drill))||g.done||g.paused||g.cinematic||g.restart>0)return;
 // The gesture wheel is always screen relative, even in the side view.
 const sector=sectorOf(x,y);
 if(inFlight()){
  requestFinish(['plunge','plunge','volley','bicycle','bicycle','bicycle','volley','plunge'][sector]);return;
 }
 trickAction(directions[sector],Math.sign(x));
}
function trickAction(variant,direction){
 if(g?.cfg.duelMode==='tunnel'&&!variant)variant='nutmeg';
 if(g)g.tapPass=null;
 if(g?.lastPlay)return;
 if(g&&(g.out||g.strike?.id===g.active))return;

 if(!g||g.paused||g.done||g.restart>0||g.cinematic)return;
 if(g.throwIn||g.deadBall||g.juggle)return;
 if(g.cfg.drill==='tricks'&&!drillGesture(variant))return;
 g.pending=null;
 takeKickoff();if(inFlight()){requestFinish('volley');return}
 const p=getActive();if(!p)return;
 if(g.ball.owner!==p.id){if(isDuel())block();else if(!g.cfg.drill)bump(p);return}
 const c=liveChain(p);
 if((!c&&p.trickCD>0)||p.stun>0||(g.cfg.drill&&g.cfg.drill!=='tricks'))return;
 if(c&&(c.queued||shotHeld))return;
 if(c?.moves.length===3){notify('SCHUSS!',.44);return}
 if(c&&!variant)variant=nextMove(c);
 const ability=p.stats[4],hook=variant==='hook';
 const [dx,dy]=controls(),side=direction||(dy?Math.sign(dy):(p.y<CY?1:-1));
 const prize=settings.prizeMove;
 const special=!g.cfg.drill&&(sprint||keys.shift)&&(!variant||variant==='pull')&&state.street.cups.some(i=>boroughs[i].special===prize);
 if(special)variant=prize;
 const pull=variant==='pull'||(!variant&&dx<-.6&&!g.cfg.drill);
 const through=variant==='nutmeg'||(!variant&&dx>.65&&Math.abs(dy)<.42&&!g.cfg.drill&&g.players.some(u=>
   u.team===1&&!u.gk&&u.x>p.x&&u.x-p.x<99&&Math.abs(u.y-p.y)<35));
 let move=variant||(pull?'pull':through?'nutmeg':'trick');
 if(c){
  const last=c.moves[c.moves.length-1];
  if(move==='elastic'&&last==='pull')move='vcut';
  else if(move==='elastic'&&last==='elastic'&&side===-c.side)move='double';
  if(c.moves.includes(move)){notify('TRICK WECHSELN!',.45);return}
  if(p.actionT>0&&p.trickCD>0){c.queued={variant:move,side};return}
 }
 p.moveSide=side;taught('trick');
 const duration=({flickfire:.78,switchback:.68,orbit:.85,chop:.61,hocus:.82,reverse:.56,sombrero:.89,heel:.75,around:1.04,scissors:.66,pop:.76,roulette:.72,rainbow:.83,elastic:.55,vcut:.52,double:.60})[move]||(through?.54:pull?.48:.45);
 const axis=variant||dx||dy?[1,0]:[p.dx,p.dy];
 pose(p,move,duration,...axis);
 p.trickCD=Math.max(duration+.09,(g.cfg.control==='pro'?1.13:1.55)-(ability-40)*.012);
 const rivals=g.players.filter(q=>q.team===1&&!q.gk&&dist(p,q)<(isDuel()?(g.duel.rush?154:112):91)+(ability-40)*.5);
 let beaten=0,read=false;
 for(const q of rivals){
  // Each defender remembers only the most recent trick they actually faced.
  if(c&&q.stun>0){if(isDuel())q.stun=Math.max(q.stun,duration+.03);continue}
  if(!g.cfg.drill&&!isDuel()&&(q.x-p.x)*axis[0]+(q.y-p.y)*axis[1]<-28)continue;
  if(isDuel()&&(through||move==='pop')&&(q.x<p.x+12||Math.abs(q.y-p.y)>(through?31:49))){
   // A defender outside the ball's path can recover without being stunned.
   read=true;continue;
  }
  const last=q.readMove,level=g.cfg.difficulty;
  // Short, per-opponent memory catches an alternating two-trick loop.
  const history=(q.pattern||[]).filter(e=>g.elapsed-e.at<14);
  const predicted=history.filter(e=>e.move===move&&e.side===side).length>=2;
  q.pattern=[...history.slice(-4),{move,side,at:g.elapsed}];
  const repeat=!g.cfg.drill&&last&&last.move===move&&last.side===side&&
    last.from===p.id&&g.elapsed-last.at<(level>=2?18:12);
  const seen=repeat?last.seen+1:1;
  q.readMove={move,side,from:p.id,at:g.elapsed,seen};
  if(level>0&&(seen>=(level>=2?2:3)||predicted)&&q.stun<=0){
   // Try to close the predicted lane. The defender still has to get there.
   read=true;q.cover={until:g.elapsed+.36,side};continue;
  }
  q.stun=Math.max(duration+.14,(isDuel()?.65:.52)+(ability-40)*.013);
  // Better defenders get back up sooner, unless the trick met their challenge
  // or is part of a chain.
  if(!c&&isDuel()&&!g.cfg.drill&&!g.duel.rush)q.stun*=tier([1,.68,.76],level);
  const wrongFoot=!through&&!g.cfg.drill;
  if(wrongFoot){
   // Commit the defender to the fake, then let the planted leg brake.
   const fake=move==='pull'?1:move==='roulette'?.28:-.24;
   q.fall={dx:fake,dy:side*(['reverse','heel'].includes(move)?1:move==='pull'?-.23:-1),force:move==='scissors'?209:159};
  }
  if(wrongFoot)q.moveSide=-side;
  pose(q,through?'gate':wrongFoot?'stumble':'recoil',through?.48:wrongFoot?.64:.35,p.x-q.x,p.y-q.y);beaten++;
 }
 p.protect=beaten?Math.max(duration+.12,.48+(ability-40)*.011):.08;
 if(beaten)credit(p,'skills');
 p.skill=beaten?.30+(ability-40)*.006:.09;
 const ball=g.ball;
 const gate=move==='nutmeg'?rivals.find(q=>q.x>p.x&&Math.abs(q.y-p.y)<32):null;
 p.feint={x:axis[0],y:axis[1],side:side*(hook?1.78:through?.62:1.04),move,
  startX:ball.x-p.x,startY:ball.y-p.y,gate:gate?{x:gate.x,y:gate.y}:null};
 p.touch=null;
 if(isDuel()&&!read&&(beaten||g.cfg.duelMode==='freestyle'&&!rivals.length))
  queueBeat(p,move,!!beaten);
 if(!beaten&&c&&!read){
  linkMove(p,move,side);notify(tricks[move],.58);
  p.impactSerial=p.actionSerial;return;
 }
 if(!beaten){
  g.chain=null;
  notify(rivals.length?'FINTE DURCHSCHAUT!':variant?tricks[move]:'TRICK · Gegner näher heranlassen',.7);return;
 }
 const timed=isDuel()&&!!g.duel.rush;
 if(timed){
  for(const u of rivals)if(u.stun>0)u.stun=Math.max(u.stun,1.04);
  g.duel.rush=null;
 }
 if(!g.cfg.drill){linkMove(p,move,side);accent('skill',p,duration)}
 p.impactSerial=p.actionSerial;if(!c)sfx('trick');g.tricks++;flow('trick');energise(21);
 if(timed){
  energise(14);p.trickCD=Math.min(p.trickCD,duration+.08);
  notify('PERFEKT!',.68);g.impact=.12;
 }else{notify(tricks[move],.72);g.impact=.065}
 if(g.cfg.drill==='tricks'){
  g.drillCount++;g.lastMove=move;g.roundEnd=g.elapsed+duration+.38;
  accent('skill',p,duration);
 }
}
function checkDrill(){const d=DRILLS.find(d=>d.id===g.cfg.drill);if(g.drillCount>=d.goal){finish(true);return true}return false}
// End the replay at the back of the net, then let the ball rebound.
// These extra snapshots never feed back into the live physics.
function goalReplay(team){
 const dir=team?-1:1,edge=team?L:R,b=g.ball,last=replayFrame();
 const contact=dir*(b.x-edge)>=0&&dir*b.vx>0;
 const replay=[...g.replayFrames.slice(contact?-84:-36),last];
 if(!contact)return {replay};
 const z=Math.max(0,last.z),h=crossbar(),depth=22-10*clamp(z/h,0,1);
 const replayTime=clamp(replay.length/48,.95,1.76);
 // The ball reaches the net behind the line, then drives a wave away
 // from a fixed impact point. Keep the same seven-snapshot budget.
 const start=replayTime*(replay.length-1)/(replay.length+6);
 const force=clamp(Math.abs(b.vx)/950,.25,1),stretch=6+force*11;
 const y=clamp(last.y+b.vy*.023,CY-goalHalf()+6,CY+goalHalf()-6);
 for(let i=1;i<=7;i++){
  const t=i/7,u=clamp((t-.18)/.82,0,1);
  const x=edge+dir*(depth*Math.min(1,t/.18)+stretch*sin(Math.PI*pow(u,.74))-7*u*u);
  replay.push({...last,x,y:last.y+(y-last.y)*Math.min(1,t/.24),z:z*(1-t*t)});
 }
 // The broadcast clock starts only after the live ball has settled in the net.
 return {replay,replayTime,duration:replayTime+1.43,impact:{start,force,y,z},
  live:{t:0,duration:.72,edge,dir,x:b.x,y:b.y,z:b.z,depth,stretch}};
}
function scoreGoal(team){
 if(g.cfg.duelMode==='tunnel'){kickoff(1-team);notify('Nur Tunnel zählen',1.3);return}
 if(!team&&!g.cfg.drill&&g.ball.delivery?.finishType==='bicycle')g.overhead=true;
 if(g.cfg.drill){
 if(g.cfg.drill==='aerial'){
  if(!g.serveAgain)return;
  g.ball.vx=g.ball.vy=g.ball.vz=0;g.ball.delivery=null;g.ball.owner=null;
  g.serveAgain=g.elapsed+.60;g.restart=.58;
  if(g.cleanFinish){g.drillCount++;sfx('goal');notify('TREFFER '+g.drillCount,.68);if(checkDrill())return}
  else notify('Andere Technik',.65);
  return;
 }if(g.cfg.drill==='slalom'||g.cfg.drill==='tricks'||g.cfg.drill==='tackle'){resetDrill();return}if(team===0){
  if(g.drillRest>0)return;
  const b=g.ball;g.drillCount++;notify('TREFFER '+g.drillCount,1.5);sfx('goal');shotImpact(hypot(b.vx,b.vy));
  g.netHit={at:g.elapsed,y:b.y,z:b.z||0,force:clamp(hypot(b.vx,b.vy)/900,.3,1)};b.owner=null;b.delivery=null;b.power=0;
  restDrill('goal',1.9);return}else notify('Versuch wiederholen');resetDrill();return}const points=streetGoal(team);
 notify(g.cfg.duelMode==='battle'?'+'+points+' '+tr('Punkte'):goalWord(team),1.45);if(team===0&&g.cfg.format==='team'){energise(28);warm(26)}g.cinematic={type:'goal',team,t:0,duration:1.85,x:g.ball.x,...goalReplay(team),scorer:g.ball.delivery?.deflected?g.ball.delivery.from:g.ball.last};
 // In a team every other goal brings a mate over for a high five.
 if(g.cfg.format==='team'&&g.score[team]%2===1)g.cinematic.five=g.assist&&g.players.find(p=>p.id===g.assist.from&&p.team===team&&!p.gk&&p.id!==g.cinematic.scorer)?.id||g.players.find(p=>p.team===team&&!p.gk&&p.id!==g.cinematic.scorer)?.id;
 if(g.score[1]>g.score[0])g.trailed=true;
 if(!team){g.firstGoal??=g.elapsed;taught('goal')}
 {const by=g.players.find(p=>p.id===g.cinematic.scorer&&p.team===team),a=g.assist;credit(by,'goals');
  if(by&&a?.to===by.id&&g.elapsed-a.at<6)credit(g.players.find(p=>p.id===a.from&&p.team===team),'assists');g.assist=null}
 if(g.cinematic.replay?.length>5){
  g.goals.push({...g.cinematic,at:g.elapsed,score:g.score.slice(),live:null,replayTime:g.cinematic.replayTime||.95});
  if(g.goals.length>6)g.goals.shift();
 }
 g.ball.vx=g.ball.vy=g.ball.vz=0;g.powerFlash=0;resetInput();sfx('goal')}
// Velocity steering and alternating instep contacts adapted from KickMind's
// free match. One physics unit is .045 scene units, time is in seconds.
// Roles affect handling independently of the attributes the player allocated.
const handling={
 Allrounder:{turn:1,reach:1,push:1,weight:1,burst:1},
 Techniker:{turn:1.32,reach:1.03,push:.65,weight:.94,burst:.96},
 Sprinter:{turn:.9,reach:.98,push:1.25,weight:.96,burst:1.28},
 Abwehrchef:{turn:.94,reach:1.13,push:1,weight:1.26,burst:.92},
 Torjäger:{turn:1.04,reach:1,push:.88,weight:1.04,burst:1}
};
function profile(p){
 if(p.team||p.gk||g.cfg.drill||g.cfg.versus)return handling.Allrounder;
 return handling[roleName(p)];
}
const traction={grass:1,cage:1.04,ash:.79,hall:1.13};
function steer(p,vx,vy,dt,response){
 const prior=hypot(p.vx,p.vy),requested=hypot(vx,vy);
 const free=!g.cfg.drill&&!p.gk&&p.slide<=0&&p.stun<=0&&p.skill<=0&&!p.feint;
 let bend=0;
 if(free&&prior>15&&requested>10){
  const turn=profile(p).turn,scale=clamp(prior/205,0,1.3);
  const alignment=clamp((p.vx*vx+p.vy*vy)/(prior*requested),-1,1);
  bend=(p.vx*vy-p.vy*vx)/(prior*requested)*scale;
  // A cut bleeds forward speed. A full reversal plants the outside foot
  // before pushing off, instead of rotating the body in a single frame.
  if(p.id===g.active){
   response*=1+(traction[g.cfg.field]-1)*(1-alignment)*.5;
   if(g.ball.owner===p.id&&prior>188&&alignment<.12&&p.touch&&!p.touch.slip){
    const slip=clamp((prior-160)/105,.16,1.05)*(.95-alignment*.32)/(turn*traction[g.cfg.field]);
    p.touch.slip=clamp(.065+.074*slip,.08,.17);
    p.touch.skidX=p.vx*.48;p.touch.skidY=p.vy*.48;
    p.brake=.16;p.plant=Math.sign(bend)||Math.sign(sin(p.run))||1;
   }
  }
  if(isDuel()&&g.ball.owner!==p.id)response*=1+.39*(1-alignment);
  if(g.cfg.weather==='rain')response*=.89;
  response*=clamp(turn/(1+.70*(1-alignment)*scale),.51,1.4);
  if(alignment<-.48&&prior>95){
   p.brake=.16;
   p.plant=Math.sign(bend)||Math.sign(sin(p.run))||1;
  }
 }
 if(free&&p.id===g.active&&prior>15){
  const braking=clamp(1-requested/prior,0,1);
  const reverse=clamp(-(p.vx*vx+p.vy*vy)/(prior*Math.max(requested,1)),0,1);
  response*=1+.34*braking+.19*reverse;
 }
 const force=clamp((requested-prior)/184,-1,1);
 p.drive=(p.drive||0)+(force-(p.drive||0))*(1-exp(-dt*12));
 p.lean=(p.lean||0)+(bend-(p.lean||0))*(1-exp(-dt*11));
 if(free&&p.id===g.active&&requested>prior+12){
  response*=p.brake>0?profile(p).turn:.73+.27*clamp(prior/145,0,1);
 }
 const k=1-exp(-response*dt);
 p.vx+=(vx-p.vx)*k;p.vy+=(vy-p.vy)*k;
 const v=hypot(p.vx,p.vy);
 if(v<1){p.vx=p.vy=0;return}
 p.x+=p.vx*dt;p.y+=p.vy*dt;
 if(v>8&&requested>8){p.dx=p.vx/v;p.dy=p.vy/v}
 const stride=(p.look?.type==='Kind'?64:p.look?.type==='Jugendlich'?72:78)+Math.min(29,v*.13);
 p.gait=profile(p)===handling.Sprinter?1:profile(p)===handling.Abwehrchef?-1:0;
 p.run+=2*Math.PI*v*dt/(stride*(1+.052*p.gait));
}
function move(p,tx,ty,dt,v){
 const dx=tx-p.x,dy=ty-p.y,m=hypot(dx,dy),step=m<1?0:Math.min(v,m*6)/m;
 steer(p,dx*step,dy*step,dt,p.gk?18:11);
}
// A full sprint lasts about three seconds. Letting go, slowing down or
// passing the ball allows that player's reserve to recover.
function burst(p,dt,wants){
 if(g.cfg.drill)return wants?1.33:1;
 p.energy=clamp(p.energy+dt*(wants?-.32:.39),0,1);
 // With the ball and a defender on their feet nearby, a sprint in the duel is
 // only just the faster run. Full speed returns once the way is free.
 const marked=isDuel()&&p.id===g.active&&g.ball.owner===p.id&&g.players.some(u=>u.team!==p.team&&!u.gk&&u.stun<=0&&dist(u,p)<190);
 const gain=p.id===g.active?marked?.40:.59:.33;
 return wants?1+gain*profile(p).burst*Math.min(1,p.energy*3.5):1;
}
function advance(p,dt){
 p.sprinting=false;
 if(g.cfg.drill==='tricks'&&!p.feint){p.vx=p.vy=0;return}
 const f=inFlight();
 if(f){meetCross(p,f,dt);return}
 if(g.juggle?.id===p.id){
  if(g.ball.owner!==p.id){clearSkills()}
  else{
   const [dx,dy]=controls();
   const v=speed(p)*.28;
   steer(p,dx*v,dy*v,dt,18);return;
  }
 }
 if(p.action==='fake'&&p.actionT>.26){steer(p,0,0,dt,21);return}
 if(airLabels[p.action]&&p.actionT>.12){
  // Keep the momentum until the landing, then skid to a stop.
  const a=AIR[p.action];
  if(p.actionDuration-p.actionT>a.lead/60+a.land)steer(p,0,0,dt,p.action==='plunge'?6:12);
  else{p.x+=p.vx*dt;p.y+=p.vy*dt}
  return;
 }
 let [dx,dy]=controls();
 const b=g.ball,d=b.delivery;
 // A throw is aimed at the chosen player's feet. Hold that receiving
 // position only until the ball arrives. The next step uses live input.
 if(passToMe()&&(d.direct||shotHeld)||b.owner===null&&d?.thrown&&d.to===p.id&&g.elapsed-d.sent<=d.ticks/60+.04){
  move(p,d.target.x,d.target.y,dt,speed(p));return;
 }
 // The input held by the passer belongs to that player. Keep the receiver
 // on the intercept point until a new direction or a pitch tap takes over.
 if(b.owner===null&&b.delivery?.to===p.id&&b.delivery.held){
  const [x,y]=b.delivery.held;
  if(g.destination||hypot(dx-x,dy-y)>.32)b.delivery.held=null;
  else dx=dy=0;
 }
 if(g.destination&&g.destination.id!==p.id)g.destination=null;
 if(dx||dy)g.destination=null;
 if(g.destination){
  const u=g.destination,d=dist(p,u);
  if(d<13)g.destination=null;
  else{[dx,dy]=vec(u.x-p.x,u.y-p.y);const slow=Math.min(1,d/48);dx*=slow;dy*=slow}
 }else if(!dx&&!dy&&b.owner===null&&b.delivery?.to===p.id){
  // Let a pass run into space, with manual direction always taking priority.
  const goal=passSpent(b)?b:b.delivery.target,d=dist(p,goal);
  if(d>8){[dx,dy]=vec(goal.x-p.x,goal.y-p.y);dx*=Math.min(1,d/40);dy*=Math.min(1,d/40)}
 }
 if(b.owner===p.id&&['penalty','free'].includes(g.cfg.drill)){p.vx=p.vy=0;if(g.cfg.drill==='penalty')moveSpot(dt);return}
 const banked=b.delivery?.kind==='bank'&&b.delivery.from===p.id;
 if(banked&&d.run){
  const r=d.run;r.age+=dt;
  const t=clamp(r.age/r.time,0,1);
  const y=r.start+(d.wall-d.side*14-r.start)*sin(Math.PI*t);
  steer(p,176,clamp((y-p.y)*21,-240,240),dt,26);
  if(t===1)d.run=null;
  return;
 }
 const chasing=d?.kind==='push'&&d.from===p.id&&g.elapsed-d.sent<.67;
 if(chasing&&hypot(...controls())<.12)[dx,dy]=vec(b.x-p.x,b.y-p.y);
 const recovering=isDuel()&&b.owner!==p.id&&!banked&&!chasing;
 if(recovering&&!dx&&!dy&&!g.destination&&(sprint||keys.shift)){
  const carrier=g.players.find(u=>u.id===b.owner);
  const dest=carrier||b;
  const lead=carrier?clamp(dist(p,dest)/510,0,.4):.09;
  const x=clamp(dest.x+dest.vx*lead-(carrier?24:0),L+15,R-15),y=dest.y+dest.vy*lead;
  if(hypot(x-p.x,y-p.y)>7)[dx,dy]=vec(x-p.x,y-p.y);
 }
 const running=(sprint||keys.shift||chasing||d?.through&&d.to===p.id)&&!banked&&!p.feint&&p.stun<=0&&p.slide<=0&&(!g.destination||dist(p,g.destination)>54)&&!(shotHeld&&hold>.09);
 // Holding sprint alone drives the carrier forward in the facing direction.
 // Even a half-deflected stick chooses the heading at full sprint speed.
 if(running&&b.owner===p.id&&!dx&&!dy&&!shotHeld){dx=p.dx;dy=p.dy}
 const boost=burst(p,dt,running&&hypot(dx,dy)>.1);
 const fast=boost>1.05;
 if(fast){
  [dx,dy]=vec(dx,dy);
  p.sprinting=true;
 }
 let pace=speed(p)*(banked?1.18:boost);
 if(p.exitBurst>0&&b.owner===p.id&&!p.feint){
  pace*=1+.24*clamp(p.exitBurst/.17,0,1);
  p.exitBurst=Math.max(0,p.exitBurst-dt);
 }
 if(recovering&&g.duel.block>0){
  const w=g.duel.wind,op=g.players[1];
  if(w&&hypot(...controls())<.12&&p.x<op.x){
   const lane=w.y+(op.y-w.y)*clamp((p.x-L)/(op.x-L||1),0,1);
   dx=0;dy=clamp((lane-p.y)/24,-1,1);
  }
  pace*=.63;
 }
 if(p.slide>0){dx=p.actionDx;dy=p.actionDy;[dx,dy]=vec(dx,dy);pace=g.cfg.drill?175:skidSpeed(p)}
 if(p.feint&&p.actionT>0&&b.owner===p.id){
  const t=1-p.actionT/p.actionDuration,k=sin(Math.PI*t)*p.feint.side;
  dx=p.feint.x-p.feint.y*k;dy=p.feint.y+p.feint.x*k;
  [dx,dy]=vec(dx,dy);
  if(p.feint.move==='flickfire'){dx=t<.18?-.42:1;dy=k*.28;pace*=t<.27?.33:1.35}
  else if(p.feint.move==='switchback'){dx=t<.34?.41:1;dy=k*cos(2*Math.PI*t)*1.8;pace*=t<.5?.7:1.36}
  else if(p.feint.move==='orbit'){dx=.84;dy=-k*.9;pace*=t<.15?.46:1.14}
  else if(p.feint.move==='pull'){dx=-1;dy=0;pace*=t<.22?.28:.97}
  else if(p.feint.move==='roulette'){dx=.66;dy=k*1.04;pace*=.93}
  else if(p.feint.move==='around'){dx=.15;dy=.13*k;pace*=.55}
  else if(p.feint.move==='heel'){dx=.73;dy=-k*.81;pace*=t<.45?.45:1.30}
  else if(p.feint.move==='sombrero'){dx=t<.21?-.35:1;dy=k*.47;pace*=t<.30?.45:1.16}
  else if(p.feint.move==='chop'){
   dx=t<.44?.48:.76;dy=(t<.42?-.25:1.55)*k;pace*=t<.42?.57:1.27;
  }else if(p.feint.move==='hocus'){
   dx=t<.4?.12:.87;dy=-k*cos(Math.PI*t)*1.87;pace*=t<.55?.74:1.18;
  }
  else if(p.feint.move==='reverse'){dx=.78;dy=(t<.39?1:-1)*k*1.35}
  else if(p.feint.move==='elastic'){dx=.82;dy=(t<.29?-1:1)*k*1.44}
  else if(p.feint.move==='vcut'){dx=t<.28?-.7:.95;dy=p.moveSide*1.14*sin(Math.PI*t);pace*=t<.28?.56:1.16}
  else if(p.feint.move==='double'){dx=.78;dy=p.moveSide*sin(t*3*Math.PI)*1.48;pace*=t<.58?.82:1.28}
  else if(p.feint.move==='rainbow'){dx=1;dy=k*.24;pace*=t<.18?.37:1.18}
  else if(p.feint.move==='scissors'){
   dx=t<.63?.32:.84;dy=p.moveSide*(t<.63?-.25*sin(t*10):1.17);
   pace*=t<.63?.54:1.26;
  }
  else if(p.feint.move==='pop'){dx=1;dy=p.moveSide*sin(t*Math.PI)*.43;pace*=t<.18?.56:1.24}
  else if(p.feint.move==='nutmeg')pace*=1.17;
  else if(p.feint.move==='trick')pace*=t<.29?.53:1.12;
  if(p.team)dx=-dx;
 }else p.feint=null;
 if(g.cfg.versus&&duo[duoTurn].hold>.09&&!p.feint&&p.slide<=0&&b.owner===p.id){pace*=.35;p.sprinting=false}
 // Plant the standing foot while aiming. A quick tap keeps its momentum.
 if(shotHeld&&hold>.09&&!p.feint&&p.slide<=0&&b.owner===p.id){
  pace*=.22;p.sprinting=false;
  if(g.aimAngle!=null&&hypot(dx,dy)>.1){dx=cos(g.aimAngle);dy=sin(g.aimAngle)}
 }
 steer(p,dx*pace,dy*pace,dt,dx||dy?(fast?23:15):23);
}
// Between boot contacts the ball rolls on its own. Keep the velocity here
// separate from free-ball flight so the camera never treats a touch as a shot.
function placeTouch(b,x,y){
 const enclosed=g.cfg.drill||FIELDS[g.cfg.field].wall;
 // Only clip the long sides here. ballStep tests the end boards at the
 // exact crossing point so a dribble can enter either goal.
 b.x=g.cfg.drill?clamp(x,L+1,R-1):x;
 b.y=enclosed?clamp(y,T+1,B-1):y;
}
function dribble(p,b,dt){
 const pace=hypot(p.vx,p.vy),style=profile(p);
 const sprinting=pace>speed(p)*1.10,slow=pace<98;
 const previous=p.touch;
 if(previous?.slip>0){
  // Let the last touch keep travelling as the runner plants the outside boot.
  // Contest rules still apply. The other player must reach this exposed ball.
  previous.slip=Math.max(0,previous.slip-dt);
  const x=b.x+previous.skidX*dt,y=b.y+previous.skidY*dt;
  const length=Math.max(1,hypot(x-p.x,y-p.y)/55);
  placeTouch(b,p.x+(x-p.x)/length,p.y+(y-p.y)/length);
  previous.skidX*=.90;previous.skidY*=.90;
  b.z=0;p.toe=0;
  if(previous.slip<=0){p.touch=null;p.trap=.12;p.trapSide=-(p.plant||1)}
  return;
 }
 const change=previous?previous.dx*p.dx+previous.dy*p.dy:0;
 const age=previous?g.elapsed-previous.at:Infinity;
 const sideGuard=p.guard||0,close=slow||!!sideGuard||shotHeld&&p.id===g.active;
 const cadence=close?.145:sprinting?.34:.24;
 const stepDue=previous&&age>cadence*.78&&p.run-previous.phase>Math.PI*(sprinting?1.35:1);
 const refresh=!previous||stepDue||age>=cadence||change<.78||Math.abs(pace-previous.pace)>55||sideGuard!==previous.guard;
 if(refresh){
  const side=sideGuard||(p.trap>0?p.trapSide:0)||(pace<32?previous?.side||1:-(previous?.side||-1));
  const push=style.push*(g.cfg.weather==='rain'?1.09:1)*clamp((pace-68)/135,0,1.1);
  const surface=FIELDS[g.cfg.field];
  const outgoing=close?0:push*(sprinting?162:79)*clamp(1+(115-surface.roll)*.0016,.91,1.10);
  const curve=clamp((p.lean||0)*2,-1,1);
  const lateral=curve*(close?15:27);
  p.instep=curve*side;
  // A faster touch travels farther from the boot. Braking and turning
  // cut that travel short so a well-timed change of direction keeps control.
  p.touch={at:g.elapsed,phase:p.run,dx:p.dx,dy:p.dy,pace,guard:sideGuard,side,
   vx:p.vx+p.dx*outgoing-p.dy*lateral,vy:p.vy+p.dy*outgoing+p.dx*lateral,
   drag:1.75*outgoing/cadence+FIELDS[g.cfg.field].roll*.18,
   index:(previous?.index||0)+1};
 }
 const foot=p.touch,ageNow=g.elapsed-foot.at;
 p.boot=foot.side;p.toe=pace>32?clamp(1-ageNow/.135,0,1):0;
 const v=hypot(foot.vx,foot.vy),drag=1-Math.min(1,foot.drag*dt/(v||1));
 const near=p.trap>0?13+5*(1-p.trap/.21):close?16:19,lateral=foot.side*(sideGuard?15:close?8:6);
 const anchorX=p.x+p.dx*near-p.dy*lateral,anchorY=p.y+p.dy*near+p.dx*lateral;
 let x=b.x+foot.vx*dt,y=b.y+foot.vy*dt;
 foot.vx*=drag;foot.vy*=drag;
 // Cushion the first touch, then let the ball roll freely between strides.
 const forward=(x-p.x)*p.dx+(y-p.y)*p.dy;
 const cushion=p.trap>0||close||ageNow<.017||change<.78||forward<15;
 if(cushion){
  const k=1-exp(-(forward<12?31:close?23:17)*dt);
  x+=(anchorX-x)*k;y+=(anchorY-y)*k;
 }
 const r=hypot(x-p.x,y-p.y),limit=close?26:sprinting?52:35;
 if(r>limit){x=p.x+(x-p.x)*limit/r;y=p.y+(y-p.y)*limit/r}
 placeTouch(b,x,y);
 b.z=0;
}
// Coordinates relative to the entry direction. Fakes keep the ball still
// until the decisive touch. A signed flank mirrors the whole sequence.
const touches={
 flickfire:[[0,17,0],[.18,7,9],[.3,-4,-1],[.48,16,5],[.78,34,8],[1,20,2]],
 switchback:[[0,16,0],[.21,17,-14],[.46,6,9],[.68,19,21],[.83,20,-7],[1,23,-9]],
 orbit:[[0,17,0],[.18,8,-17],[.4,-12,-12],[.62,-10,14],[.8,12,17],[1,23,3]],
 chop:[[0,17,0],[.2,21,-4],[.4,6,-13],[.58,-2,7],[.78,11,26],[1,22,10]],
 hocus:[[0,16,-2],[.24,6,9],[.41,-9,16],[.58,-8,-14],[.76,9,24],[1,21,6]],
 reverse:[[0,16,2],[.16,15,12],[.36,14,20],[.56,14,2],[.75,18,-22],[1,21,-9]],
 around:[[0,18,0],[.15,14,5],[.47,12,3],[.79,14,4],[1,20,7]],
 heel:[[0,15,0],[.22,-16,5],[.43,-19,-12],[.68,14,-27],[1,23,-7]],
 sombrero:[[0,18,0],[.18,13,5],[.41,40,2],[.60,55,0],[.88,36,-4],[1,22,9]],
 trick:[[0,16,0],[.44,14,-1],[.62,13,1],[.84,20,19],[1,24,10]],
 scissors:[[0,16,0],[.30,14,-1],[.62,13,0],[.76,14,4],[.88,19,21],[1,23,12]],
 elastic:[[0,16,1],[.17,14,-6],[.34,13,-16],[.44,15,-13],[.59,17,5],[.78,20,21],[1,20,8]],
 double:[[0,15,2],[.19,15,15],[.40,13,-13],[.53,14,-16],[.73,15,16],[.84,19,22],[1,21,10]],
 vcut:[[0,18,0],[.16,15,-6],[.43,-3,-5],[.60,5,7],[.78,14,20],[1,22,10]],
 pull:[[0,20,0],[.22,15,-4],[.56,-8,-7],[.81,-21,2],[1,-19,7]],
 hook:[[0,17,2],[.37,12,-10],[.58,9,13],[.8,13,22],[1,18,14]],
 roulette:[[0,18,0],[.16,13,-5],[.32,2,-13],[.50,-11,-4],[.64,-5,9],[.82,11,15],[1,21,8]],
 rainbow:[[0,18,0],[.11,4,0],[.20,-10,1],[.30,-17,1],[.55,9,0],[.85,43,0],[1,24,5]],
 pop:[[0,17,0],[.13,15,4],[.34,32,1],[.61,46,-7],[.89,37,-3],[1,23,6]],
 nutmeg:[[0,17,0],[.14,16,0],[.48,59,-14],[.76,47,-25],[1,23,2]]
};
function trickTouch(p,b){
 const f=p.feint,path=touches[p.action];
 if(!path||!f)return false;
 const u=clamp(1-p.actionT/p.actionDuration,0,1),side=p.moveSide||1;
 let i=0;
 while(i+2<path.length&&u>path[i+1][0])i++;
 const a=path[i],c=path[i+1],before=path[i-1]||a,after=path[i+2]||c;
 const span=c[0]-a[0],t=(u-a[0])/span;
 const at=k=>{
  // Limit tangents at each reversal so the touch cannot overshoot the sideline.
  const slope=(l,m,r)=>(m[k]-l[k])*(r[k]-m[k])<=0?0:(r[k]-l[k])/(r[0]-l[0]);
  return a[k]+(c[k]-a[k])*t*t*(3-2*t)+span*t*(1-t)*((1-t)*slope(before,a,c)-t*slope(a,c,after));
 };
 let forward=at(1),across=at(2)*side;
 const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
 if(p.action==='roulette'){
  // Keep the sole between the ball and the defender as the hips pivot.
  const turn=-side*2*Math.PI*ease((u-.04)/.90);
  forward=13*cos(turn);across=-13*sin(turn);
  const exit=ease((u-.72)/.28);
  forward+=(21-forward)*exit;across+=(8*side-across)*exit;
 }
 const blend=ease(u/.16);
 let x=p.x+f.x*forward-f.y*across,y=p.y+f.y*forward+f.x*across;
 x+=(p.x+f.startX-x)*(1-blend);y+=(p.y+f.startY-y)*(1-blend);
 if(p.action==='nutmeg'&&f.gate){
  const k=ease((u-.10)/.30)*(1-ease((u-.5)/.48));
  y+=(f.gate.y-y)*k;
  x+=(f.gate.x+(u-.4)*203-x)*k;
 }
 const rainbow=p.action==='rainbow';
 const flight=clamp((u-(rainbow?.20:.13))/(rainbow?.73:.79),0,1);
 b.z=rainbow||p.action==='pop'?4*(rainbow?96:77)*flight*(1-flight):0;
 const loft={flickfire:[.22,.92,86],orbit:[.12,.86,13],around:[.11,.87,24],heel:[.26,.91,69],sombrero:[.15,.93,107]}[p.action];
 if(loft){
  const k=clamp((u-loft[0])/(loft[1]-loft[0]),0,1);
  b.z=4*k*(1-k)*loft[2];
 }
 placeTouch(b,x,y);
 return true;
}
function carry(p,b,dt){
 if(g.cfg.drill==='penalty'&&!p.gk){b.x=733;b.y=CY;b.z=0;return}
 if(g.cfg.drill==='tricks'&&!p.feint){b.x=p.x+17;b.y=p.y+4;b.z=0;return}
 if(g.juggle?.id===p.id){keepUps(p,b,dt);return}
 if(p.gk&&!g.cfg.drill&&!p.feet){
  // A ball on the ground is gathered first and then lifted to the chest.
  if(p.action==='smother'&&p.actionT>0){
   const t=p.actionDuration-p.actionT,up=clamp((t-.22)/.36,0,1),k=1-exp(-dt*16);
   b.x+=(p.x+p.dx*(17-7*up)-b.x)*k;b.y+=(p.y+p.dy*(17-7*up)-b.y)*k;b.z=24*up*up*(3-2*up);return;
  }
  const d=p.dive,drop=d?clamp((p.actionDuration-p.actionT-d.flight)/.28,0,1):0;
  b.x=p.x+(p.team?-1:1)*10;b.y=p.y+(d?d.side*12*(1-drop):0);
  b.z=d?Math.max(5,d.gloveZ*(1-drop)):24;return;
 }
 if(!g.cfg.drill&&!p.gk&&!p.slide&&!(p.feint&&p.actionT>0)){
  dribble(p,b,dt);
  if(p.receive){
   const u=clamp((g.elapsed-p.receive.start)/p.receive.duration,0,1);
   b.z=p.receive.height*(1-u*u);
   if(u>=1)p.receive=null;
  }
  return;
 }
 p.touch=null;p.toe=0;
 b.z=0;const pace=clamp(hypot(p.vx,p.vy)/190,0,1.35);
 const stride=sin(p.run);
 let forward=20+pace*(7+5*Math.abs(stride)),side=(p.team===0?1:-1)*(10+4*stride);
 if(p.feint&&p.actionT>0&&trickTouch(p,b))return;
 const k=1-exp(-dt*21);
 placeTouch(b,b.x+(p.x+p.dx*forward-p.dy*side-b.x)*k,b.y+(p.y+p.dy*forward+p.dx*side-b.y)*k);
}
function boundary(p){if(p.x<L+13||p.x>R-13)p.vx=0;if(p.y<T+13||p.y>B-13)p.vy=0;p.x=clamp(p.x,L+13,R-13);p.y=clamp(p.y,T+13,B-13)}
function speed(p){let n=125+p.stats[0]*1.3;if(!g.cfg.drill&&!p.gk)n*=.85;if(g.ball.owner===p.id)n*=.92;if(p.stun>0)n*=g.cfg.field==='ash'?.37:.55;if(p.slide>0)n*=1.6;if(p.skill>0)n*=1.53;if(p.team===0&&!p.gk&&inFlow())n*=1.04;if(p.team&&g.teach&&!g.teach.over)n*=.62;return n}
// Estimate clearance along each passing lane, including the receiver's first touch.
function laneSpace(p,q,opponents){
 const x=q.x-p.x,y=q.y-p.y,den=x*x+y*y||1;
 let space=140;
 for(const o of opponents){
  const u=clamp(((o.x-p.x)*x+(o.y-p.y)*y)/den,.12,1);
  space=Math.min(space,hypot(o.x-p.x-u*x,o.y-p.y-u*y));
 }
 return space;
}
// The computer knows its own pitch and avoids flat passes through water.
function crossesWater(p,q){
 return !!g.spots?.some(o=>{
  if(o.kind!=='puddle')return false;
  const x=q.x-p.x,y=q.y-p.y,u=clamp(((o.x-p.x)*x+(o.y-p.y)*y)/(x*x+y*y||1),0,1);
  return hypot((p.x+u*x-o.x)/o.rx,(p.y+u*y-o.y)/o.ry)<1;
 });
}
function choosePass(p,mates,opponents,dir){
 let best=null,score=-Infinity;
 for(const q of mates){
  if(q===p||q.gk)continue;
  const gap=laneSpace(p,q,opponents);
  if(gap<22)continue;
  const value=gap-(crossesWater(p,q)?55:0)+dir*(q.x-p.x)*.24-dist(q,p)*.09-(q.stun>0?35:0)+(q.star&&g.rage>=100?60:0);
  if(value>score){best=q;score=value}
 }
 return best;
}
// One-on-one: the defender jockeys between ball and goal. Possession
// changes from sustained pressure or an explicit challenge, never a dice roll.
// The defender shows the challenge, then commits to a line. After that
// decision a cut, even without the skill button, can leave them behind.
function pressLane(p,me,d,dt,level,run,gap){
 if(!d.rush){
  const closing=me.vx>46&&me.x<p.x;
  if(!closing||gap>122||gap<71||p.x-me.x<54||me.trickCD>0||
     g.elapsed<d.since+.42||g.elapsed<(d.nextRush||0)||me.actionT>0)return false;
  const wait=tier([.55,.44,.33],level);
  const bias=Math.sign(me.vy)||Math.sign(me.y-CY)||1;
  d.rush={wait,t:0,startY:me.y,vy:me.vy,x:me.x+Math.max(28,me.vx*wait),y:me.y+clamp(me.vy*wait,-31,31)+bias*(level<=0?14:7)};
  d.nextRush=g.elapsed+2.6;
  notify('JETZT VORBEI!',wait);
 }
 const r=d.rush;
 r.t+=dt;
 if(r.t<r.wait){
  // Load up, shifting weight over the outside boot.
  move(p,p.x+11,clamp(r.y,T+21,B-21),dt,run*.28);
  p.dx=-1;p.dy=0;
 }else if(r.t<r.wait+.31){
  if(!r.line){
   r.line=vec(Math.min(-30,r.x-p.x),r.y-p.y);
   pose(p,'poke',.4,...r.line);
  }
  steer(p,r.line[0]*run*1.54,r.line[1]*run*1.54,dt,20);
 }else{
  d.rush=null;
  if((gap>56||me.x>p.x+12)&&Math.abs(me.y-r.startY-r.vy*Math.min(r.t,.45))>24){
   p.stun=.47;p.moveSide=Math.sign(r.startY-me.y)||1;
   p.fall={dx:r.line?.[0]||-1,dy:r.line?.[1]||0,force:112};
   pose(p,'stumble',.47,-1,r.line?.[1]||0);
   if(me.x>p.x-38&&me.vx>0){
    energise(12);me.skill=.16;
    notify('AUSGETANZT!',.65);sfx('trick');
   }
  }
  return false;
 }
 return true;
}
// First point on the runner's way to goal that the defender reaches in time.
function cutOff(p,me,pace,late){
 const vx=Math.max(70,me.vx),reachY=CY+clamp(me.y-CY,-goalHalf()*.5,goalHalf()*.5);
 for(let t=.12;t<2.4;t+=.08){
  const x=me.x+vx*t,left=R-x;
  if(left<24)break;
  // Follow the present course first, then the bend towards the goal.
  const u=clamp((x-me.x)/Math.max(R-me.x,1),0,1);
  const y=clamp(lerpTo(me.y+me.vy*Math.min(t,.55),reachY,u*u),T+18,B-18);
  if(hypot(x+16-p.x,y-p.y)<=pace*Math.max(0,t-late)+10)return {x:x+16,y};
 }
 return {x:R-46,y:reachY};
}
function lerpTo(a,b,u){return a+(b-a)*u}
// A pass that was touched on its way or ran out of steam never arrives.
// Whoever waits for it has to go and get the ball.
function passSpent(b){
 const d=b.delivery;
 return d?.sent!=null&&(g.elapsed-d.sent>2.6||g.elapsed-d.sent>.3&&(b.z||0)<6&&hypot(b.vx,b.vy)<55);
}
function duelOpponent(p,dt){
 if(g.cfg.versus){asPlayer(1,q=>advance(q,dt));return}
 const b=g.ball,me=getActive(),d=g.duel,level=g.cfg.difficulty;
 if(p.feint&&(p.actionT<=0||p.action!==p.feint.move||b.owner!==p.id))p.feint=null;
 const age=g.elapsed-d.since,dx=me.x-p.x,dy=me.y-p.y,gap=hypot(dx,dy);
 const run=speed(p)*tier(b.owner===me.id?[.76,.93,1]:[.73,.84,.94],level)*(p.persona===0?1.05:1);
 if(g.cfg.duelMode==='keepers'&&g.players.some(u=>u.gk&&u.id===b.owner)){
  const outlet=b.owner===13;
  move(p,outlet?R-(R-L)*.37:L+(R-L)*.47,CY+(me.y>CY?-87:87),dt,run);return
 }
 if(p.stun>0){d.rush=null;move(p,p.x,p.y,dt,0);return}
 if(b.owner===null){
  d.rush=null;
  if(b.delivery?.kind==='bank'&&b.delivery.from===p.id&&!passSpent(b)){
   move(p,b.delivery.target.x,b.delivery.target.y,dt,run*1.25);return;
  }
  if(level>0&&b.delivery?.kind==='shot'&&b.delivery.team===0&&b.vx>180&&p.x>b.x+28){
   const reacted=g.elapsed-(b.delivery.sent??-1)>tier([.20,.12,.068],level);
   const hit=reacted&&shotAtPlane(b,p.x,.62);
   if(hit&&hit.time>.11&&hit.time<.62&&Math.abs(hit.y-p.y)<run*hit.time+12&&hit.z<34){
    if(hit.time<.26&&p.actionT<=0)pose(p,'block',.42,-1,0);
    move(p,p.x,hit.y,dt,run);return;
   }
  }
  const lead=Math.min(.3,dist(b,p)/(run+hypot(b.vx,b.vy)||1));
  move(p,clamp(b.x+b.vx*lead,L+16,R-16),clamp(b.y+b.vy*lead,T+16,B-16),dt,run);
  return;
 }
 if(b.owner===me.id){
  if(p.lag>g.elapsed){move(p,p.x,p.y,dt,run*.4);return}
  if(p.cover?.until>g.elapsed&&gap<130){
   move(p,me.x+31,me.y+26*p.cover.side,dt,run*1.14);return;
  }
  if(readWindup(p,me,d,level,dt,run))return;
  if(pressLane(p,me,d,dt,level,run,gap))return;
  // Against a runner cut off the way to the goal, never chase the heels.
  if((me.sprinting||dx>0)&&R-me.x>48){
   const spot=cutOff(p,me,run*burst(p,dt,true),tier([.30,.12,.05],level));
   if(spot&&gap>30){move(p,spot.x,spot.y,dt,run*burst(p,0,true));return}
  }
  // Recover on the diagonal instead of chasing a faster runner's heels.
  if(level>0&&dx>34&&gap>65&&R-me.x>65){
   const lane=CY+(me.y-CY)*.50;
   move(p,Math.min(R-29,me.x+88),lane,dt,run*burst(p,dt,true));return;
  }
  const patience=tier([3.05,2.48,1.91],level)*(p.persona===2?.79:1);
  const closing=age>patience||R-me.x<175;
  const screens=dx<0&&gap>55;
  const offset=closing?18:clamp((R-me.x)*.31,74,118);
  let tx=me.x+offset,ty=me.y*.84+CY*.16;
  if(closing&&gap<150){tx=me.x+14;ty=me.y+clamp(me.vy*.10,-12,12)}
  else if(!screens&&gap>55){tx=me.x+58;ty=me.y*.74+CY*.26}
  if(!closing&&screens&&gap<175&&!p.cover){
   const lane=clamp((R-tx)/(R-me.x||1),0,1);
   const lead=clamp(me.vy*tier([.04,.115,.17],level),-19,19);
   const wave=sin(age*3.1+level*.9);
   ty=CY+(me.y-CY)*lane+lead+(level<=0?17:8)*wave;
   tx+=wave*12;
  }
  if(p.cover?.until>g.elapsed){tx=me.x+26;ty=me.y+14*p.cover.side}
  if(d.wind)d.wind=null;
  move(p,clamp(tx,L+18,R-25),ty,dt,run*burst(p,dt,dx>20&&gap>56&&level>0));
  if(hypot(p.vx,p.vy)<30)[p.dx,p.dy]=vec(dx,dy);
  return;
 }
 // Give a newly dispossessed player a route back into the duel. A shot
 // requires an open lane, a plant and a visible wind-up, even after a steal.
 const toGoal=p.x-L;
 if(g.cfg.duelMode==='tunnel'){
  if(!p.trickCD&&gap<74&&dx< -16&&Math.abs(dy)<27&&me.protect<=0){
   pose(p,'nutmeg',.47,-1,0);p.trickCD=2.4;p.skill=.49;p.protect=.25;
   p.feint={move:'nutmeg',x:-1,y:0,side:1,startX:b.x-p.x,startY:b.y-p.y,gate:{x:me.x,y:me.y}};
   queueBeat(p,'nutmeg',true);
  }
  const go=p.action==='nutmeg'&&p.actionT>0;
  move(p,go?p.x-98:me.x+14,go?p.y+39:me.y,dt,run*(go?1.55:.93));return;
 }
 if(level>0&&FIELDS[g.cfg.field].wall&&!p.bankCD&&age>.72&&toGoal>232&&
    gap<140&&dx< -24&&Math.min(p.y-T,B-p.y)<153&&!d.wind&&!d.escape){
  bankRun(p,p.y<CY?-1:1);return;
 }
 // A clean first touch can be hit at once. Across the body or from the wing,
 // carry the ball inside first. No fixed possession timer.
 const toCentre=Math.abs(p.y-CY),behind=dx>18;
 const ready=dist(p,b)<32&&!p.trap&&!(p.action==='stumble'&&p.actionT>0)&&
  toGoal<tier([176,215,258],level)+(p.persona===2?32:0)&&pastLine(1,p.x+4)&&
  toCentre<Math.min(139,goalHalf()*.79+toGoal*.53)&&!p.skill;
 if(d.wind){
  // Let the striker take two final strides on a breakaway. A planted
  // shot after a turnover keeps the original recovery window.
  if(d.wind.running){
   const lane=clamp(d.wind.lane+(d.wind.lane-CY)*.16,CY-66,CY+66);
   move(p,L+55,lane,dt,run*.89);
  }
  else move(p,p.x,p.y,dt,0);
  [p.dx,p.dy]=vec(-toGoal,d.wind.y-p.y);
  d.wind.remaining-=dt;
  if(d.wind.remaining<=0){
   const error=(d.wind.bias||0)+(gap<55?.047:0)*Math.sign(dy);
   // The player cannot swivel freely after choosing a line. Blend the
   // original run-up with the angle at contact, according to technique.
   const now=atan2(d.wind.y-p.y,-toGoal);
   const chosen=atan2(d.wind.y-(d.wind.offset??p.y),L-(d.wind.origin??p.x));
   const delta=atan2(sin(chosen-now),cos(chosen-now));
   // The final touch may still be outside the stance. A cross-body finish
   // from an acute angle is harder than walking the ball straight in.
   const crossBody=clamp((p.y-d.wind.y)/Math.max(toGoal,60),-1,1);
   const skid=d.wind.running?Math.min(1,hypot(p.vx,p.vy)/105):0;
   const drag=crossBody*skid*(bigGoal()?.015:tier([.32,.25,.19],level));
   const angle=now+delta*tier([.85,.70,.53],level)+error-drag;
   aiStrike(p,cos(angle),sin(angle),bigGoal()?465+level*62:361+level*37);
   d.wind=null;p.cool=.55;
  }
  return;
 }
 if(ready){
  // Pick a lane using the defender's momentum, then commit during the wind-up.
  const future={x:me.x+me.vx*.12,y:me.y+me.vy*(.10+level*.075)};
  // With a keeper, play for the open corner. On a mini-goal there is no
  // benefit in trying to beat the post when the defender is behind us.
  const edge=goalHalf()*(bigGoal()?tier([.72,.80,.85],level):tier([.31,.38,.42],level));
  const keeper=g.players.find(u=>u.gk&&!u.team);
  const screens=keeper?[future,keeper]:[future];
  const open=side=>laneSpace(p,{x:L,y:CY+side*edge},screens);
  const margin=open(1)-open(-1);
  const side=Math.abs(margin)>3?Math.sign(margin):Math.sign(CY-me.y)||Math.sign(p.y-CY)||1;
  const y=CY+side*edge;
  const lane=laneSpace(p,{x:L,y},[me]);
  if(lane>32||toGoal<65||g.time<1.1||gap>118&&lane>21){
   const duration=tier([.58,.44,.33],level)+(behind?0:.09)+.15*clamp(Math.abs(p.vy)/150,0,1);
   d.wind={remaining:duration,duration,y,running:behind&&toGoal>112,lane:p.y,origin:p.x,offset:p.y,bias:footing(p,...vec(-toGoal,y-p.y))};notify('SCHUSS · BLOCKEN!',duration);return;
  }
 }
 // On the opponent's own restart, punish a straight charge. A defender
 // who holds their ground or closes the exit lane can meet the next touch.
 if(age>.50&&!d.restartAttack&&!d.escape&&gap<133&&dx< -24&&p.trickCD<=0&&toGoal>86&&
   (g.cfg.rival!=null||p.persona===1||g.cfg.duelMode==='freestyle'||g.cfg.duelMode==='battle'&&level>0)){
  d.escape={start:g.elapsed,lane:Math.sign(-dy)||1,y:p.y,width:100};p.trickCD=2.2;
 }
 if(d.escape||d.restartAttack&&(level>0||g.cfg.rival!=null)){
  if(!d.escape&&gap<146&&dx< -28&&me.vx>55&&age>.65){
   const lane=Math.abs(dy)>12?-Math.sign(dy):(g.score[0]%2?1:-1);
   g.attackNumber=(g.attackNumber||0)+1;
   const width=[146,105,167][(g.attackNumber-1)%3];
   d.escape={start:g.elapsed,lane,y:p.y,width};
   p.trickCD=2.2;
  }
  const exit=d.escape;
  if(exit){
   const t=g.elapsed-exit.start;
   if(t<.18){
    move(p,p.x-22,exit.y-34*exit.lane,dt,run*.64);return;
   }
   if(!exit.committed){
    const special=streetRival(g.cfg.rival)?.move;
    const move=special||['chop','rainbow','hook'][p.persona];
    exit.committed=true;pose(p,move,.41,-1,exit.lane);
    p.moveSide=exit.lane;p.touch=null;
    p.feint={move,x:-1,y:0,side:exit.lane,startX:b.x-p.x,startY:b.y-p.y};
    queueBeat(p,move,true);
    p.skill=.41;p.protect=.23;
   }
   if(t<.59){
    move(p,p.x-68,exit.y+exit.lane*exit.width,dt,run*1.52);return;
   }
   d.restartAttack=false;d.previousEscape=d.escape;d.escape=null;p.feint=null;
   if(dx>0&&gap>47)d.breakUntil=g.elapsed+(level>=2?2.05:1.80);
  }
  if(age>2.65)d.restartAttack=false;
 }
 if(g.elapsed<d.breakUntil&&p.x-L>170){
  move(p,L+68,CY,dt,run*burst(p,dt,true));return;
 }
 let tx=L+58,ty=CY+clamp((p.y-CY)*.44,-48,48);
 if(toGoal<122&&toCentre>goalHalf()*.65){tx=L+94;ty=CY}else if(age<.35){
  tx=p.x-68;ty=p.y+clamp((CY-p.y)*.45,-45,45);
 }else if(dx<12&&gap<139&&Math.abs(dy)<67&&toGoal>86){
  if(g.elapsed>=(p.cutUntil||0)){
   p.cutSide=Math.abs(p.y-CY)>100?Math.sign(CY-p.y):Math.sign(-dy)||1;
   p.cutUntil=g.elapsed+.52;
  }
  tx=p.x-78;ty=clamp(p.y+p.cutSide*116,T+42,B-42);
  if(level>0&&gap<76&&p.trickCD<=0){
   p.trickCD=3.6;p.protect=.14;pose(p,'hook',.38,-1,p.cutSide);
  }
 }
 move(p,tx,ty,dt,run*(age<.64?.44:1));
}
// Split the penetration and cancel only closing velocity. A planted
// defender has leverage, but a glancing collision still lets the runner pass.
function displaced(p,dt){
 const f=p.fall;
 if(!f)return false;
 if(!p.stun||g.ball.owner===p.id){p.fall=null;return false}
 const v=f.force*exp(-6*Math.max(0,p.actionDuration-p.actionT));
 p.vx=f.dx*v;p.vy=f.dy*v;p.x+=p.vx*dt;p.y+=p.vy*dt;
 return true;
}
function leapSlide(runner,tackler){
 if(runner.gk||runner.fall||runner.slide>0||runner.stun>0||g.ball.owner===runner.id||
   !tackler.slide||runner.actionT>0||hypot(runner.vx,runner.vy)<97)return;
 // Players crossing a sliding boot off the ball can hop it.
 pose(runner,'hurdle',.43);
}
function bodyContact(a,b){
 const gap=dist(a,b);
 if(!g.cfg.drill&&gap<49){
  leapSlide(a,b);leapSlide(b,a);
  if((a.action==='hurdle'&&a.actionT>.08&&b.slide)||(b.action==='hurdle'&&b.actionT>.08&&a.slide))return;
 }
 if(gap>=37)return;
 const opposed=a.team!==b.team&&!g.cfg.drill&&!a.gk&&!b.gk;
 const radius=opposed?(a.skill||b.skill||a.stun||b.stun?21:30+7*Math.min(a.press||0,b.press||0)):25;
 if(gap>=radius)return;
 const nx=gap?(a.x-b.x)/gap:1,ny=gap?(a.y-b.y)/gap:0;
 const mass=p=>profile(p).weight*(1+(p.stats[2]-50)*.005)*(p.guard?1.24:1);
 const fraction=opposed?mass(b)/(mass(a)+mass(b)):.5;
 const depth=(radius-gap)*.83;
 const closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
 a.x+=nx*fraction*depth;a.y+=ny*fraction*depth;
 b.x-=nx*(1-fraction)*depth;b.y-=ny*(1-fraction)*depth;
 if(opposed&&closing<0&&radius>21){
  const kick=-closing*.64;
  if(closing< -98&&(a.guard||b.guard)){
   const shield=a.guard?a:b,challenger=shield===a?b:a;
   const shove=Math.min(64,-closing*.23)*profile(shield).weight;
   challenger.vx+=(challenger===a?nx:-nx)*shove;
   challenger.vy+=(challenger===a?ny:-ny)*shove;
   challenger.brake=.16;
  }
  a.vx+=nx*kick*fraction;a.vy+=ny*kick*fraction;
  b.vx-=nx*kick*(1-fraction);b.vy-=ny*kick*(1-fraction);
  if(closing< -82){
   if(closing< -126&&(!g.collision||g.elapsed-g.collision.at>.34)){
    g.collision={x:(a.x+b.x)/2,y:(a.y+b.y)/2,at:g.elapsed,dx:nx,dy:ny,heavy:false};
    sfx('tackle');
   }
   a.shoulder=b.shoulder=.21;
   a.jolt=clamp(-closing*.005*fraction,.20,1);
   b.jolt=clamp(-closing*.005*(1-fraction),.20,1);
   a.brace=Math.sign(a.dx*ny-a.dy*nx)||1;
   b.brace=Math.sign(b.dy*nx-b.dx*ny)||-1;
  }
 }
 boundary(a);boundary(b);
}
function contest(dt){
 const d=g.duel,b=g.ball,holder=g.players.find(p=>p.id===b.owner);
 for(const u of g.players){u.guard=0;if(u!==holder)u.toe=0}
 d.shield=false;
 if(!holder||holder.gk){d.pressure=0;d.marker=null;return}
 const ours=holder.team===0;
 let marker=null,gap=Infinity;
 for(const u of g.players){
  if(u.team===holder.team||u.gk||u.stun>0||u.slide>0)continue;
  const r=dist(holder,u);
  if(r<gap){gap=r;marker=u}
 }
 if(!marker||gap>82){d.pressure=0;d.marker=null;return}
 if(d.marker!==marker.id||d.carrier!==holder.id)d.pressure=0;
 d.marker=marker.id;d.carrier=holder.id;
 const dx=marker.x-holder.x,dy=marker.y-holder.y;
 const back=(dx*holder.dx+dy*holder.dy)/(gap||1);
 const two=!!g.cfg.versus&&!marker.gk,manual=holder.id===g.active,canGuard=two?!duo[holder.team].sprint:!manual||!(sprint||keys.shift);
 const guard=back<-.24&&gap<68&&canGuard&&!holder.feint&&holder.stun<=0;
 if(guard){
  const side=holder.dx*dy-holder.dy*dx;
  holder.guard=Math.abs(side)<4?holder.touch?.side||1:-Math.sign(side);
  d.shield=manual;
 }
 const player=marker.id===g.active;
 const pressing=two?hypot(...duoStick(marker.team))>.09||duo[marker.team].sprint:!player||hypot(...controls())>.09||g.destination||d.block>0||sprint||keys.shift;
 const reach=(player&&d.block>0?63:ours&&!two?40:43)*profile(marker).reach;
 const exposed=dist(b,marker)<21&&dist(b,holder)>25;
 // A long push into the defender's committed boot knocks the ball sideways.
 // Nobody is awarded possession until they actually reach the loose ball.
 if(isDuel()&&ours&&d.rush?.line&&holder.protect<=0&&!holder.feint&&b.z<12&&
    back>.55&&Math.abs(holder.y-d.rush.startY)<20&&dist(b,marker)<23&&
    (exposed||holder.touch?.pace>175)){
  const side=Math.sign(b.y-marker.y)||1;
  g.chain=null;b.owner=null;b.delivery=null;b.last=marker.id;b.power=0;b.spin=0;
  b.vx=63;b.vy=side*202;b.vz=48;b.lock=.17;b.scramble=.13;
  d.rush=null;d.pressure=0;holder.touch=null;holder.toe=0;
  marker.stun=.29;marker.impactSerial=marker.actionSerial;
  g.impact=.058;g.destination=null;cancelShot();sfx('tackle');notify('BALL FREI!',.72);
  return;
 }
 // The opponent can crowd a juggling player and poke the descending ball.
 if(g.juggle&&gap<reach&&holder.protect<=0){
  d.pressure=clamp(d.pressure+dt*tier([.74,.94,1.21],g.cfg.difficulty),0,1);
  if(d.pressure>=1&&b.z<19){
   b.owner=null;b.delivery=null;b.last=marker.id;b.vx=-55;
   b.vy=(Math.sign(b.y-marker.y)||1)*151;b.vz=38;b.scramble=.13;b.lock=.17;
   clearSkills();holder.actionT=0;d.pressure=0;cancelShot();sfx('tackle');notify('BALL FREI!',.72);
  }
  return;
 }
 const close=pressing&&(gap<reach||exposed&&gap<reach+12)&&holder.protect<=0&&b.z<20;
 const seconds=two?holder.guard?1.1:.72:ours&&isDuel()&&holder.guard?tier([1.55,1.29,1.00],g.cfg.difficulty):ours?tier([1.32,1.04,.78],g.cfg.difficulty):player?.49:.86;
 const read=marker.cover?.until>g.elapsed;
 // Release pressure on a well-timed cut away from contact. A planted
 // attacker shielding the ball cannot be stripped through their back.
 if(holder.brake>0&&guard&&!exposed&&d.pressure>.24&&g.elapsed>(d.relief||0)){
  d.pressure*=.55;d.relief=g.elapsed+.85;
 }

 // A chaser directly behind a runner must get level with the ball.
 const rear=guard&&back<-.68&&gap>18&&!exposed;
 const rate=(guard?(player||two?(rear?.26:.83):.22):read?2.3:exposed?1.52:1)*profile(marker).weight/profile(holder).weight;
 // While both lean in, the body duel decides. Stealing takes longer.
 d.pressure=clamp(d.pressure+dt*(close?rate/seconds*(isDuel()&&(ours||two)?1-.5*(d.clinch||0):1):-2.7),0,1);
 if(d.pressure<1)return;
 credit(marker,'steals');give(marker);pose(holder,'recoil',.21,marker.x-holder.x,marker.y-holder.y);
 holder.stun=two?.22:ours?.14:.26;holder.feint=null;holder.guard=0;
 if(!ours){energise(13);notify('BALL EROBERT!',.52)}
 sfx('tackle');
}
// Body to body in the one-on-one. Both lean in, the stick decides who gives
// way, and a shove can be answered. d.push runs from -1 (the carrier wins) to
// 1 (the challenger wins). No dice: strength, direction and timing only.
function clinch(dt){
 const d=g.duel,b=g.ball;
 for(const u of g.players){u.press=Math.max(0,(u.press||0)-dt*5.5);u.thrust=Math.max(0,(u.thrust||0)-dt)}
 if(!isDuel())return;
 const held=sprint||keys.shift,tapped=held&&!d.sprintHeld;d.sprintHeld=held;
 const own=g.players.find(u=>u.id===b.owner),other=own&&g.players.find(u=>u.id===d.marker);
 const me=getActive();
 // Walking the ball, then a sudden sprint: the defender needs a moment.
 const two=!!g.cfg.versus,held2=two&&duo[1].sprint,tapped2=held2&&!d.sprintHeld2;d.sprintHeld2=held2;
 if(!two&&own&&own===me&&!shotHeld&&own.stun<=0){
  const near=other?dist(own,other):g.players.reduce((n,u)=>u.team!==own.team&&!u.gk?Math.min(n,dist(u,own)):n,999);
  if(tapped&&d.calm>.38&&near<165&&near>36&&!(d.burstCD>g.elapsed)){
   own.exitBurst=.34;d.burstCD=g.elapsed+1.7;d.rush=null;d.nextRush=Math.max(d.nextRush||0,g.elapsed+.7);
   const late=g.players.find(u=>u.team!==own.team&&!u.gk&&dist(u,own)===near);
   if(late){late.brake=.16;late.lag=g.elapsed+tier([.34,.24,.15],g.cfg.difficulty)}
   notify('ANTRITT!',.45);sfx('trick');
  }
  d.calm=hypot(own.vx,own.vy)<92&&!held?(d.calm||0)+dt:0;
 }else d.calm=0;
 const gap=own&&other?dist(own,other):999;
 const on=other&&!own.gk&&gap<(d.clinch>0?50:36)&&own.stun<=0&&other.stun<=0&&own.slide<=0&&other.slide<=0&&!own.feint&&!(own.skill>0)&&own.protect<=0&&!g.juggle&&!d.wind&&!(own===me&&shotHeld)&&!(d.clinchRest>g.elapsed);
 if(!on){d.clinch=Math.max(0,(d.clinch||0)-dt*6);if(!d.clinch){d.push=0;d.load=null;d.nextLoad=g.elapsed+.38;d.age=0}return}
 d.clinch=Math.min(1,(d.clinch||0)+dt*5);
 const nx=(other.x-own.x)/(gap||1),ny=(other.y-own.y)/(gap||1),level=g.cfg.difficulty;
 for(const [u,x,y] of [[own,nx,ny],[other,-nx,-ny]]){u.press=Math.max(u.press,d.clinch);u.pressX=x;u.pressY=y;u.pushed=u===own?d.push||0:-(d.push||0)}
 // Bodies stick a little: sideways speed is shared while both lean in.
 const tx=-ny,ty=nx,slip=(own.vx-other.vx)*tx+(own.vy-other.vy)*ty,grip=Math.min(1,dt*2.6*d.clinch)*.5;
 own.vx-=tx*slip*grip;own.vy-=ty*slip*grip;other.vx+=tx*slip*grip;other.vy+=ty*slip*grip;
 const power=u=>profile(u).weight*(1+(u.stats[2]-50)*.005);
 const mine=(u,x,y)=>{const [sx,sy]=two?duoStick(u.team):controls(),into=sx*x+sy*y;return hypot(sx,sy)<.12?(u.guard?.72:.5):.5+.5*Math.max(0,into)+(u.guard?.18:0)};
 const wave=.5+.28*sin(g.elapsed*2.7)+(level-1)*.10;
 const fo=power(own)*(two||own===me?mine(own,nx,ny):wave+(own.guard?.14:0)),fc=power(other)*(two||other===me?mine(other,-nx,-ny):wave);
 d.age=(d.age||0)+dt;
 d.push=clamp((d.push||0)*(1-dt*.3)+(fc-fo)*dt*(1.9+1.3*d.age),-1,1);
 // The computer winds up visibly before it shoves. Sprint answers it.
 const rival=own===me?other:own;
 if(two&&tapped2&&!(d.shoveCD2>g.elapsed)){shove(rival,me,.46);d.shoveCD2=g.elapsed+.62}
 if(!two&&!d.load&&g.elapsed>(d.nextLoad||0)){d.load={t:0,wait:tier([.52,.42,.33],level)};notify('GEGENHALTEN!',d.load.wait)}
 if(d.load){
  d.load.t+=dt;
  if(tapped&&d.load.t>.06){d.load=null;d.nextLoad=g.elapsed+1.5;d.push+=own===me?-.9:.9;me.shoulder=.21;rival.shoulder=.21;me.jolt=rival.jolt=.8;notify('GEKONTERT!',.5);sfx('tackle')}
  else if(d.load.t>=d.load.wait){d.load=null;d.nextLoad=g.elapsed+tier([1.3,1.0,.75],level);shove(rival,me,tier([.40,.52,.62],level))}
 }else if(tapped&&!(d.shoveCD>g.elapsed))shove(me,rival);
 if(Math.abs(d.push)<1)return;
 const won=d.push>0?other:own,lost=won===other?own:other,x=(lost.x-won.x)/(gap||1),y=(lost.y-won.y)/(gap||1),hard=Math.abs(won.vx*x+won.vy*y)>70||d.hard>g.elapsed;
 d.push=0;d.clinch=0;d.load=null;d.clinchRest=g.elapsed+1.15;d.pressure=0;d.rush=null;
 lost.stun=two?.5:lost===me?.40:hard?.74:.52;lost.feint=null;lost.guard=0;lost.fall={dx:x,dy:y,force:hard?170:120};lost.moveSide=Math.sign(x*lost.dy-y*lost.dx)||1;
 pose(lost,hard&&lost!==me?'tumble':'stumble',lost.stun,x,y);
 g.collision={x:(own.x+other.x)/2,y:(own.y+other.y)/2,at:g.elapsed,dx:x,dy:y,heavy:hard};g.impact=.045;sfx('tackle');
 if(lost===own){
  // The ball spills past the loser. Nobody owns it until somebody gets there.
  b.owner=null;b.delivery=null;b.last=won.id;b.power=0;b.spin=0;b.vx=x*92-y*46*lost.moveSide;b.vy=y*92+x*46*lost.moveSide;b.vz=26;b.lock=.16;b.scramble=.13;
  own.touch=null;g.chain=null;g.destination=null;cancelShot();notify('BALL FREI!',.7);
 }else{
  own.exitBurst=.3;own.protect=Math.max(own.protect||0,.3);
  if(own===me){energise(12);notify('WEGGEDRÜCKT!',.6)}
 }
}
function shove(p,q,force){
 const d=g.duel,x=q.x-p.x,y=q.y-p.y,m=hypot(x,y)||1;
 // Hammering the button only leans. A shove needs half a second of footing.
 const k=force??(d.shoveCD>g.elapsed?.12:.46);if(p===getActive())d.shoveCD=g.elapsed+.62;
 d.push=clamp((d.push||0)+(p.id===g.ball.owner?-k:k),-1,1);d.hard=g.elapsed+.3;
 q.vx+=x/m*64*k*2;q.vy+=y/m*64*k*2;p.shoulder=q.shoulder=.21;p.jolt=.55;q.jolt=clamp(k*1.7,.3,1);
 p.brace=Math.sign(p.dx*y-p.dy*x)||1;q.brace=-p.brace;
 // Both arms drive out from the lean. No separate pose takes over.
 p.thrust=.26;if(p.action==='bump')p.actionT=0;
 sfx('tackle');
}
function block(){
 const p=getActive(),d=g.duel;
 if(d.blockCD>0||p.stun>0)return;
 const op=g.players[1],wind=d.wind;
 // A block timed to the signal lasts through ball arrival, even on Easy.
 const flight=clamp((op.x-p.x)/(361+g.cfg.difficulty*37),0,.51);
 d.block=wind?Math.max(.54,wind.remaining+flight+.11):.54;
 d.blockCD=d.block+.40;
 pose(p,'block',d.block,1,0);notify('BLOCK!',.4);
}
// A single projection routine for outfield blocks and dives. Operate on a
// copy because some special shots change state at their first bounce.
function shotAtPlane(b,plane,seconds){
 const dir=Math.sign(plane-b.x);
 if(!dir||dir*b.vx<=0)return null;
 const f=FIELDS[g.cfg.field],pred={...b,delivery:{...b.delivery}};
 for(let i=0;i<Math.ceil(seconds*60);i++){
  const x=pred.x,y=pred.y,z=pred.z;
  integrateFlight(pred,f,1/60);
  if(dir*(pred.x-plane)>=0){
   const u=(plane-x)/(pred.x-x);
   const at=y+(pred.y-y)*u;
   if(at<T||at>B)return null;
   return {y:at,z:z+(pred.z-z)*u,time:(i+u)/60};
  }
  if(pred.y<T||pred.y>B){
   if(!f.wall)return null;
   boardHit(pred,f);
  }
  if(slowBall(pred,f,1/60)<1||pred.vx*dir<=0)return null;
 }
 return null;
}
function keeperDive(p,b,dir){
 if(p.dive?.contact!=null&&b.owner===null&&!b.delivery&&p.actionT>0&&p.actionDuration-p.actionT-p.dive.contact>.18){
  const reach=dist(p,b);
  if(reach<44&&b.z<15&&hypot(b.vx,b.vy)<160){
   p.dive=null;give(p);pose(p,'smother',.64,dir,0);p.cool=.89;
   notify('NACHGEFASST!',.6);sfx('catch');return true;
  }
 }
 if(p.dive&&p.action==='dive'&&p.actionT>0){
  const d=p.dive,t=p.actionDuration-p.actionT;
  const u=clamp((t-d.plant)/(d.flight-d.plant),0,1);
  // A planted foot, a committed push, then a short skid on landing.
  const land=clamp((t-d.flight)/.23,0,1);
  p.y=d.start+d.travel*(u*(1.60-.60*u)+.14*land*(2-land));
  p.vx=p.vy=0;p.dx=dir;p.dy=0;
  return true;
 }
 p.dive=null;
 if(b.owner!==null||b.vx*dir>=-150||b.delivery?.kind!=='shot'||b.delivery.team===p.team)return false;
 const eta=(p.x-b.x)/b.vx;
 if(eta<=0||eta>.54)return false;
 const pred=shotAtPlane(b,p.x,.40);
 if(!pred)return false;
 const time=pred.time;
 const diff=pred.y-p.y,gap=Math.abs(diff),high=pred.z>22;
 if(time>.39||Math.abs(pred.y-CY)>goalHalf()+20||pred.z>59)return false;
 if(gap<17&&!high)return false;
 const flight=clamp(time,.15,.39),side=Math.sign(diff)||1;
 const vertical=high&&gap<16,plant=Math.min(.09,flight*.25);
 const reach=(p.stats[2]*.69+55)*Math.max(0,flight-.065);
 const travel=side*clamp(gap-(vertical?5:24),0,reach);
 const type=vertical?'rise':high?'fly':'low';
 p.dive={type,flight,plant,start:p.y,travel,side,high,tilt:vertical?.10:high?1.13:1.43,
  targetY:pred.y,targetZ:pred.z};
 pose(p,'dive',flight+(vertical?.39:.57),dir,0);p.vx=p.vy=0;p.dx=dir;p.dy=0;
 return true;
}
function stopShot(p,b,speed){
 const d=p.dive,t=p.actionDuration-p.actionT;
 const reach=d?clamp((t-d.plant)/(d.flight-d.plant),0,1):0;
 if(d){
  const across=(b.y-p.y)*d.side;
  const span=d.type==='rise'?18:16+reach*19;
  if(t>d.flight+.16||Math.abs(b.x-p.x)>Math.max(9,Math.abs(b.vx)/120)||
    across>span||across< -12||b.z>(d.high?21+reach*34:25)||b.z<0)return false;
 }else if(dist(p,b)>21||b.z>42)return false;
 // The off-centre glove can be overpowered. Do not award the goal here:
 // the deflection can still hit a post or be cleared by a defender.
 if(b.delivery?.signature==='thunder'&&speed>735&&Math.abs(b.y-p.y)>11&&!g.cfg.drill){
  p.dive=null;p.flip=false;p.stun=.95;p.moveSide=Math.sign(b.y-p.y);
  p.fall={dx:Math.sign(b.vx),dy:p.moveSide*.12,force:335};
  pose(p,'tumble',.95,p.team?-1:1,0);p.blown=g.elapsed;
  b.vx*=.66;b.vy+=p.moveSide*43;b.vz=68;b.last=p.id;b.lock=.44;
  b.delivery.deflected=true;g.impact=.14;accent('power',p);sfx('boom');return true;
 }
 g.saved={id:p.id,from:b.delivery?.from,at:g.elapsed,dive:!!d};credit(p,'saves');
 if(d&&g.saves.length<4)g.clipAt=g.elapsed+.55,g.clipBy=p;
 const catchable=!b.power&&speed<=(d?492:700)*(g.cfg.weather==='rain'?.77:1)&&(!d||d.type==='rise'||Math.abs(b.y-p.y)<14);
 if(d){
  p.dive={...d,contact:t,gloveY:b.y,gloveZ:b.z};
  p.impactSerial=p.actionSerial;
 }
 if(d){accent('save',p,.48);g.impact=Math.max(g.impact||0,.085)}
 if(catchable){
  chanceGone(g.saved.from,p.id);g.saved=null;
  give(p);
  if(!d)pose(p,'save',.46,p.team?-1:1,0);
  p.cool=keeperWait(d?p.actionT+.26:.58,p);notify('GEHALTEN!',.7);sfx('catch');
 }else{
  if(!d)pose(p,'save',.46,p.team?-1:1,0);
  p.impactSerial=p.actionSerial;g.impact=.10;
  b.power=0;b.delivery=null;b.spin=0;b.last=p.id;b.lock=.44;
  const wide=d&&d.type!=='rise',side=wide?d.side:(Math.sign(b.y-CY)||1);
  b.vx=(p.team?-1:1)*clamp(speed*(wide?.33:.46),145,340);
  b.vy=side*(wide?263:167);b.vz=d?.high?107:59;b.z=Math.max(6,b.z);
  const punch=d?.high&&(speed>640||g.cfg.weather==='rain');
  if(punch){
   p.dive.punch=true;b.vz=154;b.vy=side*305;
   b.vx=(p.team?-1:1)*clamp(speed*.51,215,412);
  }
  notify(punch?'FAUSTABWEHR!':d?.type==='rise'?'SPRUNGPARADE!':'PARADE!',.85);sfx('glove');
 }
 // Let the entire jump play in shooting practice before resetting the ball.
 if(g.cfg.drill){g.keeperReset=Math.max(1.1,p.actionT+.25);g.players[0].mood={kind:'regret',way:0,at:g.elapsed+.15}}
 return true;
}
// Keep assignments for a possession, including when a dribbler zigzags
// across midfield. Pick again after a pass or a genuine switch of wings.
// Score and clock: 1 throws everyone forward, -1 protects the lead.
function urge(team){
 if(g.cfg.drill||isDuel()||g.overtime)return 0;
 const lead=g.score[team]-g.score[1-team],left=g.time/g.cfg.seconds;
 if(lead<0)return left<.40?1:0;
 return lead>0&&left<.28?-1:0;
}
function supportRun(p,owner,mates,opponents,dir){
 const push=urge(p.team),usual=p.team?g.cfg.rivalStyle===2?'attack':'balanced':g.cfg.tactic;
 const tactic=p.team||usual==='balanced'?push>0?'attack':push<0?'defense':usual:usual;
 const line=dir>0?R:L,length=R-L,width=B-T,remaining=Math.abs(line-owner.x);
 const runners=mates.filter(u=>u!==owner);
 const flank=Math.sign(owner.y-CY)||1;
 let pattern=g.runs?.[p.team];
 if(!pattern||pattern.owner!==owner.id||pattern.flank!==flank&&Math.abs(owner.y-CY)>.18*width){
  const rank=u=>u.x*dir+(u.job==='wing'?61:u.job==='finisher'?78:u.job==='stopper'?-37:0);
  const runner=runners.reduce((a,b)=>rank(a)>rank(b)?a:b,p);
  const first=Math.abs(owner.y-CY)<width*.13?-(Math.sign(runner.y-CY)||1):flank;
  pattern={owner:owner.id,runner:runner.id,flank:first,since:g.elapsed};
  (g.runs??=[])[p.team]=pattern;
 }
 const deep=pattern.runner===p.id;
 const box=clamp(1-(remaining-160)/340,0,1);
 const depth=(tactic==='attack'?.23:tactic==='defense'?.115:.178)*length;
 const lane=pattern.flank*(deep?-1:1);
 const lead=clamp(owner.vx*dir*.34,-38,75);
 let x=owner.x+dir*(deep?depth+lead:depth-length*.29+lead*.32);
 let y=CY+lane*width*(p.job==='wing'?.295:.24)+(owner.y-CY)*.18;
 if(p.job==='stopper'&&!deep)x-=dir*55;
 if(p.job==='creator'&&!deep)y-=lane*46;
 // A runner attacks the far post, the trailer stays open for the cutback.
 // The trailing runner cuts back into an empty pocket while the striker
 // bends around the last marker, keeping their passing lanes separate.
 const marker=opponents.find(o=>!o.gk&&Math.abs(o.x-x)<112&&Math.abs(o.y-y)<65);
 if(marker){y+=lane*57;x+=dir*(deep?38:-36)}
 const target=line-dir*(deep?108:276);
 x+=(target-x)*box;
 y+=(CY+lane*(deep?54:113)-y)*box;
 if(!deep&&Math.abs(owner.y-CY)>width*.30)y+=lane*32*(1-box);
 const bound=(x,y)=>({x:clamp(x,L+48,R-48),y:clamp(y,T+40,B-40)});
 let best=bound(x,y);
 const space=t=>{
  const eta=clamp(dist(t,owner)/425,.10,.65);
  const free=Math.min(80,...opponents.map(u=>hypot(t.x-u.x-u.vx*eta,t.y-u.y-u.vy*eta)));
  return Math.min(83,laneSpace(owner,t,opponents))-.56*(80-free);
 };
 // The winger is stopped on the flank: the trailing player overlaps on the free
 // side, outside if there is room, otherwise underneath.
 if(!deep&&!pattern.over&&push>=0&&g.elapsed-pattern.since>.45&&remaining>190&&Math.abs(owner.y-CY)>width*.15&&
    opponents.some(o=>!o.gk&&dist(o,owner)<128&&(o.x-owner.x)*dir>-14)){
  const out=Math.sign(owner.y-CY);
  pattern.over={id:p.id,until:g.elapsed+2,side:width/2-Math.abs(owner.y-CY)>118?out:-out};
 }
 const over=pattern.over?.id===p.id&&g.elapsed<pattern.over.until;
 if(over)best=bound(owner.x+dir*152,owner.y+pattern.over.side*91);
 else if(space(best)<44){
  let high=space(best);
  for(const [a,b] of [[0,94],[0,-94],[-85,47],[66,-54]]){
   const q=bound(x+dir*a,y+lane*b),score=space(q)-.16*hypot(a,b);
   if(score>high){best=q;high=score}
  }
 }
 if(!p.route||p.route.pattern!==pattern)p.route={pattern,...best};
 const route=p.route;
 route.x+=.105*(best.x-route.x);route.y+=.105*(best.y-route.y);
 return route;
}
function ai(p,dt){p.sprinting=false;if(isDuel()&&!p.gk)return duelOpponent(p,dt);const b=g.ball,owner=g.players.find(x=>x.id===b.owner),dir=p.team===0?1:-1;const opponents=g.players.filter(q=>q.team!==p.team),mates=g.players.filter(q=>q.team===p.team&&!q.gk),targetX=p.team===0?R:L;let tx=p.homeX,ty=p.homeY;let v=speed(p)*(p.team===1?(.72+eased(g.cfg.difficulty)*.11):.88);if(p.gk){if(keeperBite(p,dir)||keeperDive(p,b,dir))return;const gx=p.team===0?L+29:R-29;if(keeperRush(p,dt,gx,dir,v))return;tx=gx;ty=clamp(b.y,CY-goalHalf()+12,CY+goalHalf()-12);if(b.owner===p.id){const q=choosePass(p,mates,opponents,dir)||mates.reduce((a,x)=>!a||dist(x,p)<dist(a,p)?x:a,null);if(p.cool<=0){if(q)release(p,q.x-p.x,q.y-p.y,Math.max(270+p.stats[3]*1.4,isDuel()?Math.sqrt(2*FIELDS[g.cfg.field].roll*dist(p,q)+155*155):0),false,"pass");else release(p,dir,0,420);p.cool=.8}return}const eta=b.vx?(gx-b.x)/b.vx:0;
 if(!g.cfg.drill&&b.owner===null&&dir*b.vx<-90){
 if(eta>0&&eta<.6){const lead=clamp((p.stats[3]-30)/75,.2,.79);
  const target=b.delivery?.kind==='shot'?shotAtPlane(b,gx,.61):null;
  ty=clamp(b.y+((target?.y??(b.y+b.vy*eta))-b.y)*lead,CY-goalHalf()+8,CY+goalHalf()-8)}
 }
 if(owner&&!owner.gk&&owner.team!==p.team&&!g.cfg.drill){
  // Narrow the angle, but hold a line when the attacker is still wide.
  const approach=clamp(1-Math.abs(owner.x-gx)/235,0,1);
  tx+=dir*(p.stats[3]*.28+17)*approach;
  ty=CY+(ty-CY)*(.67+.33*approach);
 }
 if(b.owner===null&&Math.abs(b.x-gx)<75&&Math.abs(b.y-CY)<goalHalf()+25){tx=clamp(b.x,gx-18,gx+18);ty=clamp(ty,CY-goalHalf()+4,CY+goalHalf()-4)}if(!g.cfg.drill){
  if(b.owner===null&&dir*b.vx<0&&b.delivery?.kind==='shot'){
   tx=gx;
   // Small set step on long shots, no last-second tracking after take-off.
   ty=eta>.39?p.y+clamp(ty-p.y,-22,22):p.y;
  }else ty=CY+(ty-CY)*.63;
 }
 move(p,tx,ty,dt,v*1.14);p.dx=dir;p.dy=0;return}
if(g.cfg.drill){if(g.cfg.drill==='tackle'){if(owner===p){const t=g.elapsed-g.drillStarted;move(p,535+90*sin(t*.8),CY+115*sin(t*1.25),dt,82)}return}if(g.cfg.drill==='tricks'){p.vx=p.vy=0;return}return}
if(p.stun>0&&['tumble','recoil','gate'].includes(p.action)){move(p,p.x,p.y,dt,0);return}
if(g.oneTwo?.from===p.id){
  const run=g.oneTwo;
  const cut=clamp((g.elapsed-(run.until-2.25))/.55,0,1);
  const width=run.flank*(1-cut)*73;
  move(p,run.x,clamp(run.y+width,T+32,B-32),dt,speed(p)*burst(p,dt,p.stun<=0));return;
 }
 const push=urge(p.team),trait=p.team?g.club?.trait:null,style=p.team&&(g.club||g.cfg.career)?g.cfg.rivalStyle:null;
 const aggressive=style===0&&push>=0||p.team===1&&push>0;
 const passing=p.team&&(p.job==='creator'||style===1||push<0);
 const counter=style===2&&push<=0||p.team===1&&push<0;
 const danger=owner&&owner.team!==p.team&&dist(p,owner)<(aggressive?229:142);
 const breakaway=owner===p&&opponents.some(q=>!q.gk&&dist(q,p)<186);
 const run=p.team===1&&((p.job==='wing'&&owner?.team===1&&p.energy>.32)||(g.cfg.difficulty>0&&(danger||breakaway)&&p.energy>tier([1,.55,.28]))||aggressive&&danger||counter&&breakaway)&&p.stun<=0;
 v*=burst(p,dt,run);
if(b.owner===p.id){
 const remaining=Math.abs(targetX-p.x),level=g.cfg.difficulty;
 const keeper=opponents.find(q=>q.gk);
 const blocker=opponents.filter(q=>!q.gk&&dir*(q.x-p.x)>-8&&Math.abs(q.y-p.y)<62)
  .sort((a,b)=>dist(a,p)-dist(b,p))[0];
 const gap=blocker?dist(blocker,p):Infinity;
 // Run into a channel. Keep the chosen side until we are past the defender.
 if(gap<152){
  if(gap<(p.job==='creator'||trait==='skill'?121:97)&&level>0&&p.stun<=0&&p.trickCD<=0&&remaining>175){
   pose(p,'hook',.38,dir,p.cutSide||Math.sign(p.y-blocker.y)||1);
   p.protect=level>=2?.35:.23;p.trickCD=trait==='skill'?1.8:level>1?2.7:4.2;p.skill=.23;
  }
  if(!p.cutUntil||p.cutUntil<g.elapsed){
   p.cutSide=Math.abs(p.y-CY)>(B-T)*.27?Math.sign(CY-p.y):Math.sign(p.y-blocker.y)||(p.id%2?1:-1);
   p.cutUntil=g.elapsed+.58;
  }
  tx=p.x+dir*105;ty=clamp(p.y+p.cutSide*(101+level*14),T+32,B-32);
 }else{
  tx=targetX-dir*25;
  ty=CY+clamp(p.y-CY,-90,90)*clamp((remaining-145)/300,0,1);
 }
 if(p.star&&g.rage>=100&&p.cool<=0&&remaining<430&&remaining>90&&gap>46&&superShot(p,keeper))return;
 if(p.cool<=0&&remaining<245+level*24+(trait==='long'?80:0)+(push>0?35:0)&&Math.abs(p.y-CY)<goalHalf()+112){
  const side=keeper&&Math.abs(keeper.y-CY)>10?Math.sign(CY-keeper.y):Math.sign(CY-p.y)||1;
  const offset=side*goalHalf()*(.68+level*.045)+(rnd()-.5)*(28-level*8);
  const target={x:targetX,y:CY+offset};
  if(gap>100||remaining<104||laneSpace(p,target,opponents.filter(q=>!q.gk))>22){
   aiStrike(p,targetX-p.x,target.y-p.y,397+p.stats[1]*2.2+level*18,level<=0?0:136);p.cool=.7;return;
  }
 }
 const possession=g.elapsed-(p.received??g.elapsed);
 if(gap<(passing?282:139)&&p.cool<=0&&mates.length>1&&possession>(passing?.25:tier([.66,.47,.29],level))){
  const q=choosePass(p,mates,opponents,dir);
  if(q&&(gap<90||dir*(q.x-p.x)>34||possession>1.3)){
   const lead=Math.min(.38,dist(p,q)/620);
   const target={x:clamp(q.x+q.vx*lead,L+18,R-18),y:clamp(q.y+q.vy*lead,T+18,B-18)};
   release(p,target.x-p.x,target.y-p.y,clamp(dist(p,target)*1.9,345,760),false,'pass');
   Object.assign(b.delivery,{to:q.id,target});p.cool=.6;return;
  }
 }
}
else if(!owner&&b.delivery?.kind==='pass'&&b.delivery.team===p.team&&b.delivery.to!=null&&b.lock>0&&b.delivery.to!==p.id){
 // Passer follows through into space instead of chasing their own pass.
 tx=clamp(p.x+dir*68,L+22,R-22);ty=p.y+(p.y<CY?-40:40);v*=.55;
}
else if(!owner&&b.delivery?.to===p.id&&!passSpent(b)){
 tx=b.delivery.target.x;ty=b.delivery.target.y;
}
else if(!owner||owner.team!==p.team){const chaser=mates.filter(m=>m.id!==g.active||m.team!==0).sort((a,b)=>dist(a,bOwner())-dist(b,bOwner()))[0];if(p===chaser||g.cfg.format==='duel'){const lead=owner?clamp(dist(p,owner)/650,0,.24):Math.min(.32,dist(p,b)/Math.max(1,v+hypot(b.vx,b.vy)))*(.52+p.stats[3]*.005);
 tx=owner?owner.x+owner.vx*lead:clamp(b.x+b.vx*lead,L+14,R-14);
 ty=owner?owner.y+owner.vy*lead:clamp(b.y+b.vy*lead,T+14,B-14);
 if(owner&&p.job==='stopper'&&dist(p,owner)<78&&owner.protect<=0&&p.bumpCD<=0&&p.stun<=0&&g.cfg.difficulty>0){
  if(!g.juggle&&hypot(owner.vx,owner.vy)>60&&groundReach(b)&&dist(p,owner)<tier([20,27,33])){bump(p);return}
  tx=owner.x+dir*11;ty=owner.y+owner.vy*.14;
 }
 if(owner&&p.cover?.until>g.elapsed){
  tx=owner.x+24;ty=owner.y+p.cover.side*12;
  if(dist(p,owner)<32&&owner.protect<=0&&p.bumpCD<=0){bump(p);return}
 }
 if(owner&&!owner.gk&&p.team===1&&g.cfg.difficulty>=2&&p.slideCD<=0&&p.stun<=0&&owner.protect<=0&&
    dist(p,owner)<56&&dist(p,owner)>38&&dist(p,b)<28&&hypot(owner.vx,owner.vy)>170){slide(p);return}
 }else{
 const line=owner?owner.x:b.x;
 const homeGoal=p.team===0?L:R;
 const depth=clamp((line-homeGoal)*dir*(aggressive?.79:counter?.48:.63),64,(R-L)*(aggressive?.62:.48));
 const targets=opponents.filter(o=>!o.gk&&o!==owner).sort((a,b)=>a.y-b.y);
 const cover=mates.filter(u=>u!==chaser).sort((a,b)=>a.homeY-b.homeY);
 const rank=cover.indexOf(p);
 const mark=targets.length?targets[clamp(rank,0,targets.length-1)]:null;
 tx=homeGoal+dir*depth;
 ty=clamp(CY+(p.homeY-CY)*.45+(b.y-CY)*.21,T+30,B-30);
 // Good teams defend in pairs: one presses, the next one shuts the way to goal.
 const second=p.team===1&&g.cfg.difficulty>1&&owner&&!owner.gk&&dir*(owner.x-homeGoal)<(R-L)*.62&&
  cover.every(u=>u===p||dist(u,owner)>=dist(p,owner));
 if(second){
  const back=clamp(dist(owner,{x:homeGoal,y:CY})*.5,42,clamp(275-g.cfg.difficulty*72,58,200)),way=Math.atan2(CY-owner.y,homeGoal-owner.x);
  tx=owner.x+owner.vx*.22+cos(way)*back;ty=clamp(owner.y+owner.vy*.22+sin(way)*back,T+20,B-20);
 }else
 if(mark&&owner&&dir*(mark.x-homeGoal)<(R-L)*.56){
  const read=p.team===1?tier([.35,.53,.74],g.cfg.difficulty):.55;
  const laneX=mark.x+mark.vx*.17-dir*35;
  const laneY=mark.y+mark.vy*.17+(owner.y-mark.y)*.17;
  tx+=(laneX-tx)*read;ty+=(laneY-ty)*read;
 }
}}else{
 const lane=supportRun(p,owner,mates,opponents,dir);
 tx=lane.x;ty=lane.y;
 const over=lane.pattern.over;
 if((lane.pattern.runner===p.id||over?.id===p.id&&g.elapsed<over.until)&&Math.abs(tx-p.x)>(over?.id===p.id?40:110)&&p.energy>.22)v*=1.17;
}
move(p,tx,ty,dt,v)}
const bOwner=()=>g.players.find(x=>x.id===g.ball.owner)||g.ball;
function integrateFlight(b,f,dt){
 const d=b.delivery,kind=d?.signature;
 if(kind){
  d.age=(d.age||0)+dt;
  if(kind==='flash'&&!d.burst&&d.age>.125){d.burst=true;b.vx*=1.24;b.vy*=1.24}
  if(kind==='phantom')b.spin=d.age<.81?2.36*sin(32*d.age)*cos(11*d.age)+(d.age>.20&&d.age<.285?(b.vy<0?1:-1)*.84:0):0;
  if(kind==='Torjäger'&&d.age<.95)b.spin=1.44*cos(d.age*24);
 }
 if(b.spin){
  const a=b.spin*dt*(b.z>1?1:.2),vx=b.vx,vy=b.vy;
  b.vx=vx*cos(a)-vy*sin(a);b.vy=vx*sin(a)+vy*cos(a);
  b.spin*=exp(-dt*1.25);
 }
 b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(b.z>0||b.vz>0){
  b.vz-=(kind==='meteor'&&d.age>.16?1510:kind==='Abwehrchef'?(d.age<.20?430:1210):430)*dt;b.z+=b.vz*dt;
  if(b.z<=0){
   b.z=0;b.vz=Math.abs(b.vz)*f.bounce*(g.cfg.weather==='rain'?.74:1);
   if(kind==='quake'&&!d.skip){d.skip=true;b.vz=bigGoal()?174:119;b.vx*=1.17;b.vy*=1.17}
   if(kind==='Allrounder'&&!d.skip){d.skip=true;b.vz=bigGoal()?149:113}
   if(b.vz<22)b.vz=0;
   b.vx*=.93;b.vy*=.93;
  }
 }
}
// Puddles stop a rolling ball, worn holes in the clay make a fast one hop.
// Point-symmetric, so neither side gains. The guide, the keeper and the ball
// itself all pass through slowBall and therefore agree about them.
function groundSpots(cfg){
 if(cfg.drill||cfg.field==='hall')return [];
 const kind=cfg.weather==='rain'?'puddle':cfg.field==='ash'?'hole':null;
 if(!kind)return [];
 const w=R-L,h=B-T,layout=[[.17,-.27],[.31,.24],[.07,.36]].slice(0,cfg.format==='duel'?2:3);
 return layout.flatMap(([x,y],i)=>[1,-1].map(s=>({kind,x:CX+s*x*w,y:CY+s*y*h,rx:kind==='hole'?21:43+i*6,ry:kind==='hole'?16:27+i*3})));
}
const spotAt=(x,y)=>g.spots?.find(o=>((x-o.x)/o.rx)**2+((y-o.y)/o.ry)**2<1);
function groundTouch(b,n){
 const o=b.z>2||!g.spots?.length?null:spotAt(b.x,b.y);
 if(!o){if(b.z<=2)b.spot=null;return 0}
 if(b.spot!==o){
  b.spot=o;
  if(o.kind==='hole'&&n>250)b.vz=Math.min(108,n*.17);
  if(b===g.ball&&n>90){g.splash={x:b.x,y:b.y,at:g.elapsed,kind:o.kind};if(o.kind==='puddle')sfx('splash',b)}
 }
 return o.kind==='puddle'?640:0;
}
// Running through water or a worn hole is heard and, for the own player, felt.
function splashSteps(){
 for(const q of g.players){
  const o=(q.z||0)>3||hypot(q.vx,q.vy)<45?null:spotAt(q.x,q.y),stride=Math.floor((q.run||0)/Math.PI);
  if(o&&(q.wade!==o||stride!==q.wadeStep)){
   if(o.kind==='puddle')sfx('splash',q);
   if(q.id===g.active&&q.wade!==o)window.Haptics?.play('light');
   q.wadeStep=stride;
  }
  q.wade=o||null;
 }
}
function slowBall(b,f,dt){
 const n=hypot(b.vx,b.vy),wet=groundTouch(b,n),q=Math.max(0,n-(wet+f.roll*(g.cfg.weather==='rain'&&b.z<=1?.79:1)+(b.delivery?.brake||0))*dt*(b.z>1?.12:1));
 if(n){b.vx*=q/n;b.vy*=q/n}
 return q;
}
function ballStep(dt){const b=g.ball;let own=g.players.find(p=>p.id===b.owner);if(g.strike){
 if(own?.id===g.strike.id){strikeStep(own,b);return}
 cancelStrike();
}
const oldX=b.x,oldY=b.y,oldZ=b.z||0,f=FIELDS[g.cfg.field];
if(own){
 carry(own,b,dt);
 if(!g.cfg.drill&&own.team===0&&own.id!==g.active&&!own.gk)g.active=own.id;
 if(g.cfg.drill||own.gk||(b.x>L&&b.x<R&&b.y>=T&&b.y<=B))return;
}else{
 b.scramble=Math.max(0,(b.scramble||0)-dt);b.lock=Math.max(0,b.lock-dt);b.power=Math.max(0,b.power-dt);
 integrateFlight(b,f,dt);
 if(inFlight()&&crossContact(b,b.delivery))return;
}
// A carried touch, a loose ball and a shot use the same goal plane.
if(own)b.from=own.x;
const edge=b.x>=R&&oldX<=R&&b.x>oldX?R:b.x<=L&&oldX>=L&&b.x<oldX?L:null;
const u=edge===null?1:clamp((edge-oldX)/(b.x-oldX),0,1);
const y=oldY+(b.y-oldY)*u,z=oldZ+(b.z-oldZ)*u,side=Math.abs(y-CY),gh=goalHalf();
const end=edge!==null&&y>=T&&y<=B;
const goal=end&&side<gh-4&&z<crossbar()-3;
const frame=end&&((Math.abs(side-gh)<7&&z<crossbar()+7)||(side<gh+4&&Math.abs(z-crossbar())<=7));
if(own){
 if(!goal&&!frame){
  if(f.wall){b.x=clamp(b.x,L+1,R-1);return}
  if(b.x>=L&&b.x<=R&&b.y>=T&&b.y<=B)return;
 }
 // Keep the velocity of the last touch for the roll-out or post rebound.
 const vx=(b.x-oldX)/dt,vy=(b.y-oldY)/dt,scale=Math.max(1,hypot(vx,vy)/500);
 Object.assign(b,{owner:null,last:own.id,vx:vx/scale,vy:vy/scale,vz:clamp((b.z-oldZ)/dt,-220,220),lock:.18});
 own.touch=own.feint=null;clearSkills();
}
if(goal){
 const team=edge===R?0:1;
 if(!pastLine(team,b.from??b.x)){sfx('whistle');kickoff(1-team);notify('ZÄHLT NICHT · ZU WEIT WEG',1.4);return}
 scoreGoal(team);return;
}
if(frame){
 b.x=edge===R?R-8:L+8;b.vx*=-.64;
 if(Math.abs(side-gh)<7){
  // The inside and outside of the upright deflect in opposite directions.
  b.vy=b.vy*.78+Math.sign(y-CY)*clamp((side-gh)/7,-1,1)*Math.abs(b.vx)*.34;
  b.vz*=.72;
 }else{b.vy*=.82;b.vz=-Math.abs(b.vz)*.5}
 b.delivery=null;b.power=0;b.spin=0;notify('ALUMINIUM!',.8);sfx('post');chanceGone(b.last);return
}
if(end&&!f.wall&&!g.cfg.drill){
 outOfPlay('end',1-(g.players.find(p=>p.id===b.last)?.team??(edge===R?0:1)),edge,y);return
}
if(!f.wall&&!g.cfg.drill&&edge===null&&(b.x<L||b.x>R)&&b.y>=T&&b.y<=B){
 outOfPlay('end',1-(g.players.find(p=>p.id===b.last)?.team??(b.x>R?0:1)),b.x<L?L:R,b.y);return
}
if(b.x<L||b.x>R||b.y<T||b.y>B){if(f.wall){
 boardHit(b,f);if(b.delivery)b.delivery.bounced=g.elapsed;g.boardFlash={x:b.x,y:b.y,at:g.elapsed,force:hypot(b.vx,b.vy)};sfx('wall');notify('BANDE',.4)
}else{if(g.cfg.drill){notify('Daneben · neuer Versuch',1);if(['shot','free','penalty'].includes(g.cfg.drill)&&b.x>=R){b.delivery=null;restDrill('miss',1.1)}else resetDrill();return}const last=g.players.find(p=>p.id===b.last),team=last?1-last.team:0;outOfPlay('side',team,b.x,b.y<T?-1:1);return}}
const n=hypot(b.vx,b.vy),q=slowBall(b,f,dt);for(const p of g.players){if(p.fall||p.action==='hurdle'&&p.actionT>.08||b.scramble>0||b.lock>0&&p.id===b.last)continue;if(p.gk&&b.delivery?.kind==='shot'&&p.team!==b.delivery.team){
  if(stopShot(p,b,q))return;
  continue;
 }
 if(p.gk&&p.dive)continue;
 const covering=isDuel()&&p.team===1&&p.action==='block'&&p.actionT>0&&b.delivery?.team===0;
 const blocking=isDuel()&&p.id===g.active&&g.duel.block>0;
 if(covering&&b.z<34&&dist(p,b)<30){
  b.last=p.id;b.lock=.29;b.delivery=null;b.power=b.spin=0;b.vx*=-.34;
  b.vy=172*(Math.sign(b.y-p.y)||1);b.vz=66;p.impactSerial=p.actionSerial;
  notify('GEBLOCKT!',.56);sfx('tackle');return;
 }
 if(b.z>(blocking?55:p.gk?43:18))continue;
 const d=dist(p,b);
 if(d<19&&!g.cfg.drill&&!p.gk&&!blocking&&!p.slide&&b.delivery?.kind==='shot'&&
    b.delivery.team!==p.team&&q>470&&q<650&&(p.dx*b.vx+p.dy*b.vy)>-.42*q){
  const [nx,ny]=vec(b.x-p.x,b.y-p.y);
  const dot=Math.min(0,nx*b.vx+ny*b.vy);
  b.vx=(b.vx-1.42*dot*nx)*.42;b.vy=(b.vy-1.42*dot*ny)*.42;
  b.vz=63;b.lock=.13;b.scramble=.085;b.last=p.id;b.delivery=null;b.power=b.spin=0;
  pose(p,'recoil',.26,-nx,-ny);accent('save',p,.24);notify('ABPRALLER!',.56);sfx('post');return;
 }
 if(d<(blocking?47:p.gk?24+(p.stats[2]-50)*.10:20)){if(g.cfg.drill==='free'&&p.team===1&&!p.gk){notify('MAUER! Neuer Versuch',.9);resetDrill();return}
if(p.gk&&q>470&&b.power>0){if(d>11)continue;pose(p,"save",.45);b.last=p.id;b.power=0;b.delivery=null;b.vx*=-.42;b.vy=(b.y<p.y?-1:1)*180;b.x+=Math.sign(b.vx)*15;p.cool=.5;if(g.cfg.drill){resetDrill();return}notify("PARADE!",.7);return}if(q<650||p.gk||p.id===g.active){const own=p.gk&&g.players.find(u=>u.id===b.last)?.team===p.team,low=b.z<12;
 give(p);
 if(p.gk&&!g.cfg.drill){
  // A back pass is taken with the foot, and so is a ball outside the box.
  p.feet=low&&(own||Math.abs(p.x-(p.team?R:L))>keeperBox());p.rushing=false;
  if(p.feet){p.vx*=.35;p.vy*=.35;p.trap=.21;p.trapSide=Math.sign((b.y-p.y)*p.dx-(b.x-p.x)*p.dy)||1}
  else if(low&&q<330)pose(p,'smother',.64,b.x-p.x,b.y-p.y);
  else pose(p,'save',.4);
 }else if(p.gk&&!own)pose(p,'save',.4);
 if(p.gk&&!p.team)p.cool=keeperWait(p.cool>.3?p.cool:.45);if(p.gk&&g.cfg.drill){notify('Gehalten · neuer Versuch',.75);resetDrill()}return}else {b.delivery=null;b.last=p.id;b.lock=.12;b.vx*=-.34;b.vy*=-.34;b.x+=p.dx*8;b.y+=p.dy*8;return}}}
if(g.cfg.drill&&g.cfg.drill!=='tackle'&&b.owner===null&&q<40&&b.z<=1){resetDrill();notify('Neuer Versuch',.7);return}
if(n>245){g.trail.push({x:b.x,y:b.y,z:b.z,p:b.power>0,at:g.elapsed});if(g.trail.length>14)g.trail.shift()}else if(g.trail.length)g.trail.shift()}
function nearestDefender(target){
 return g.players.filter(q=>q.team===0&&!q.gk).reduce((a,b)=>dist(a,target)<dist(b,target)?a:b);
}
function helpDefend(){
 if(g.cfg.drill||g.cfg.format!=='team'||g.cfg.switching==='manual'||g.out||g.deadBall||g.throwIn||g.cinematic)return;
 if(g.cfg.switching==='auto'){
  const b=g.ball,current=getActive(),d=b.delivery;
  // Respect the selected receiver during our own pass, including crosses.
  const protectedPass=d?.team===0&&d.to===g.active&&
   (d.kind==='cross'||(d.kind==='pass'&&g.elapsed-(d.sent??g.elapsed)<1.6));
  if(g.elapsed<g.keepSelection||protectedPass||g.players.some(u=>u.team===0&&u.id===b.owner)){
   g.candidate=null;return;
  }
  let next=null,best=Infinity;
  for(const u of g.players){
   if(u.team||u.gk||u.stun>0||u.fall||u.slide>0)continue;
   const gap=dist(u,b);
   if(gap<best){best=gap;next=u}
  }
  if(!next||next===current){g.candidate=null;return}
  // Require a sustained advantage, with a larger margin for a directed run.
  // Never interrupt a run just because two defenders are almost level.
  const gap=dist(current,b),gain=gap-best;
  const unavailable=current.gk||current.stun>0||current.slide>0||current.fall;
  const running=!!g.destination||hypot(...controls())>.18;
  const age=g.elapsed-(g.autoPick?.at??-Infinity);
  const returning=next.id===g.autoPick?.from&&age<(running?1.45:1.2);
  const immediate=unavailable||best<32&&gain>78||gain>120&&age>=.65;
  if(!immediate){
   if(age<.65||returning||gain<(running?66:28)){
    g.candidate=null;return;
   }
   if(g.candidate?.id!==next.id)g.candidate={id:next.id,since:g.elapsed};
   if(g.elapsed-g.candidate.since<(running?.30:.20))return;
  }
  g.autoPick={from:current.id,at:g.elapsed};
  g.active=next.id;g.destination=g.candidate=g.oneTwo=null;
  return;
 }
 if(g.destination||g.elapsed<g.keepSelection)return;
 const o=g.players.find(q=>q.id===g.ball.owner);
 if(!o||o.team!==1||o.gk)return;
 const p=getActive(),d=dist(p,o);
 if(d<330||p.slide>0)return;
 const next=nearestDefender(o);
 if(dist(next,o)+165<d){g.active=next.id;g.keepSelection=g.elapsed+1.35}
}
// Keep the game camera on the actual impact. Only the ball and players
// already in motion advance here. No second goal or possession is possible.
function netFollow(c,dt){
 const n=c.live,b=g.ball;
 n.t=Math.min(n.duration,n.t+dt);
 const t=n.t/n.duration,hit=clamp(t/.18,0,1),spring=clamp((t-.18)/.82,0,1);
 const depth=n.depth+(sin(Math.PI*pow(spring,.74))*n.stretch-7*spring*spring);
 b.x=n.x+(n.edge+n.dir*depth-n.x)*hit;
 b.y=n.y+(c.impact.y-n.y)*Math.min(1,t/.24);
 b.z=Math.max(0,n.z*(1-t*t*2.7));
 for(const p of g.players){
  p.actionT=Math.max(0,p.actionT-dt);
  if(p.dive&&p.action==='dive'&&p.actionT>0)keeperDive(p,b,p.team?-1:1);
  else{
   p.vx*=exp(-dt*9);p.vy*=exp(-dt*9);
   p.x+=p.vx*dt;p.y+=p.vy*dt;boundary(p);
   p.run+=hypot(p.vx,p.vy)*dt*.061;
  }
 }
 if(n.t>=n.duration){c.live=null;g.trail=[]}
}
// At 0:00 only the action already underway can survive. An untouched
// lateral bank is still part of the shot, a return off the back wall isn't.
function shotInProgress(){
 const b=g.ball,d=b.delivery;
 if(g.strike)return b.owner===g.strike.id;
 if(g.duel?.wind&&b.owner===10)return true;
 if(b.owner!==null||!d)return false;
 if(d.kind==='cross')return !!d.finish&&d.remaining>0;
 if(d.kind!=='shot'||d.endBoard||d.banks>2)return false;
 return hypot(b.vx,b.vy)>9||b.z>1||b.vz>0;
}
function awaitFinish(dt){
 if(!g.lastPlay){
  if(g.cfg.drill||!shotInProgress()){finish(false);return false}
  g.lastPlay={age:0,settle:0};
 }
 const a=g.lastPlay;
 a.age+=dt;
 if(!shotInProgress()||a.age>=6){
  // Let a parry, catch, block or miss register before showing the score.
  a.settle+=dt;
  for(const p of g.players)p.actionT=Math.max(0,p.actionT-dt);
  if(a.settle>=.32)finish(false);
  return false;
 }
 return true;
}
// Both teams jog in from the touchline, clap hands in two rows and take up
// their places. A tap skips it. Reduced motion keeps the short opening.
const calm=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
// Whatever changes the course of a match must be the same on both devices.
const stepCalm=()=>g?.cfg.online?g.cfg.online.calm:calm();
function walkIn(){
 const c=g.cinematic;
 if(c?.type!=='intro'||!g.cfg.online&&!window.Arena3D?.ready||stepCalm()||g.cfg.drill||streetRival(g.cfg.rival))return;
 c.duration=3.5;
 c.walk=g.players.filter(p=>!p.gk).map(p=>{
  const side=p.team?1:-1,row=p.i;
  return {p,x:p.x,y:p.y,dx:p.dx,dy:p.dy,from:[CX+side*30,CY-190-row*56],meet:[CX+side*23,CY+(isDuel()?0:(1-row)*58)],face:-side};
 });
 walkStep(c,0);
}
function walkStep(c,dt){
 const t=c.t,u=clamp(t/1.45,0,1),v=clamp((t-2.15)/1.3,0,1);
 for(const w of c.walk){
  const p=w.p,ox=p.x,oy=p.y;
  if(t<2.15){p.x=w.from[0]+(w.meet[0]-w.from[0])*u;p.y=w.from[1]+(w.meet[1]-w.from[1])*u}
  else{const k=v*v*(3-2*v);p.x=w.meet[0]+(w.x-w.meet[0])*k;p.y=w.meet[1]+(w.y-w.meet[1])*k}
  const m=dt?hypot(p.x-ox,p.y-oy):0;
  p.run+=m*.069;p.sprinting=false;
  if(m>.35)[p.dx,p.dy]=vec(p.x-ox,p.y-oy);
  else if(t>1.4&&t<2.3){p.dx=w.face;p.dy=0}
  else if(v>.93){p.dx=w.dx;p.dy=w.dy}
  // The clap runs down the row.
  p.clap=clamp(1-Math.abs(t-1.74-p.i*.08)/.27,0,1);
 }
}
function walkEnd(c){
 for(const w of c.walk){Object.assign(w.p,{x:w.x,y:w.y,dx:w.dx,dy:w.dy,vx:0,vy:0,clap:0})}
 c.walk=null;
}
function skipIntro(){
 const c=g?.cinematic;
 if(c?.type!=='intro'||!c.walk||g.paused||c.t<.3||g.cfg.online)return false;
 c.t=c.duration;return true;
}
$('match').addEventListener('pointerdown',e=>{if(!e.target.closest?.('button'))skipIntro()});
function step(dt){
 if(!g||g.paused||g.done||g.cfg.versus&&!g.cfg.online&&upright?.matches)return;
 if(g.cfg.versus)duoStep(dt);
 g.elapsed+=dt;g.impact=Math.max(0,(g.impact||0)-dt);
 if(g.cinematic){
  const c=g.cinematic;
  if(c.live){netFollow(c,dt);return}
  c.t+=dt;
  if(c.walk&&c.t<c.duration)walkStep(c,dt);
  if(c.t<c.duration)return;
  if(c.walk)walkEnd(c);
  g.cinematic=null;
  if(c.type==='goal'){
   if(g.overtime||g.time<1/60||g.lastPlay){g.time=0;finish(false);return}
   kickoff(1-c.team);
  }
 if(c.type==='intro'&&!g.cfg.drill){
  g.liveMatch=true;g.awaitKick=true;g.restart=0;
 }
 return}
 if(g.lastPlay&&(g.out||g.deadBall||g.throwIn)){
  if(g.out&&g.out.t<.30)outStep(dt);else finish(false);
  return;
 }
 if(g.lastPlay&&!shotInProgress()){awaitFinish(dt);return}
 if(g.out){outStep(dt);return}
 if(g.deadBall){endLineStep(dt);return}
 if(g.throwIn){throwStep(dt);return}
 if(g.awaitKick){
  if(g.cfg.versus){
   // Online nobody can hold up the match by leaving the kick-off alone.
   const late=g.cfg.online&&(g.kickWait=(g.kickWait||0)+dt)>5;
   if(!late&&hypot(...duoStick(kicker()))<=.1)return;
   takeKickoff();
  }
  else if(g.destination||sprint||keys.shift||hypot(...controls())>.1)takeKickoff();
  else return;
 }
 for(const q of g.players)q.actionT=Math.max(0,(q.actionT||0)-dt);g.powerFlash=Math.max(0,(g.powerFlash||0)-dt);g.msgTime=Math.max(0,g.msgTime-dt);g.restart=Math.max(0,g.restart-dt);if(g.restart>0)return;if(g.drillRest>0){restStep(dt);return}if(g.keeperReset>0){
  g.keeperReset-=dt;
  for(const u of g.players)if(u.gk&&u.dive)keeperDive(u,g.ball,-1);
  if(g.ball.owner===null){integrateFlight(g.ball,FIELDS[g.cfg.field],dt);slowBall(g.ball,FIELDS[g.cfg.field],dt)}
  else if(g.ball.owner!==0){const k=g.players.find(u=>u.gk);g.ball.x=k.x-10;g.ball.y=k.y;g.ball.z=22}
  if(g.keeperReset<=0){g.players[0].mood=null;resetDrill()}
  return;
 }
 if(g.roundEnd&&g.elapsed>=g.roundEnd){
  g.roundEnd=0;if(checkDrill())return;
  clearSkills();setupDrill();g.accent=null;g.msgTime=0;
 }
 if(g.cfg.drill==='aerial'){
  if(g.serveAgain&&g.elapsed>=g.serveAgain){setupDrill();return}
  if(!g.serveAgain&&!inFlight()){g.serveAgain=g.elapsed+.58;notify('Neuer Versuch',.6)}
 }
 if(g.tackleReset){g.tackleReset=false;setupDrill();notify('Nächste Aktion: '+tackleLabel(),.9)}if(!teachStep(dt))g.time=Math.max(0,g.time-dt);
 if(!g.cfg.drill){
  if(g.time<=5&&g.time>0&&g.beat45!==Math.ceil(g.time)){
   g.beat45=Math.ceil(g.time);sfx('clutch');
  }
  const shot=g.ball.delivery?.kind==='shot';
  const threat=shot||g.duel?.wind||g.strike||g.accent&&g.elapsed-g.accent.at<.82;
  const mood=threat?2:g.time<10&&Math.abs(g.score[0]-g.score[1])<2?1:0;
  if(Math.ceil(g.time)%4===0&&g.time<(g.clap??1e9)-3){g.clap=g.time;window.SFX?.rally?.()}
  if(mood!==g.noise){g.noise=mood;window.SFX?.tension?.(mood)}
 }
 if(g.time<=0&&!awaitFinish(dt))return;if(g.oneTwo){
 const run=g.oneTwo;
 if(g.elapsed>=run.until||g.active!==run.to||(g.ball.owner!==run.to&&g.ball.delivery?.to!==run.to))g.oneTwo=null;
 else if(run.queued&&g.ball.owner===run.to)passAction();
}
if(isDuel()){
 const d=g.duel;d.block=Math.max(0,d.block-dt);d.blockCD=Math.max(0,d.blockCD-dt);
}
if(g.tapPass&&g.elapsed-g.tapPass.at>=.155)playTap(false);
if(g.passHold){
 g.passHold.age+=dt;
 if(g.ball.owner!==g.passHold.id||g.active!==g.passHold.id)g.passHold=null;
 else if(g.passHold.age>=.32)crossBall();
}
if(!g.pushed&&urge(1)>0){g.pushed=true;notify((g.club?g.club.name+' · ':'')+tr('ALLES NACH VORN!'),1.3)}
helpDefend();if(shotHeld){if(g.charger!==g.active)cancelShot();else{adjustAim(dt);hold=Math.min(.85,hold+dt)}}const p=getActive();if(!p){finish(false);return}for(const q of g.players)for(const k of ['trap','brake','bankCD','shoulder','stun','skill','slide','slideCD','bumpCD','trickCD','protect','cool'])q[k]=Math.max(0,(q[k]||0)-dt);
skillClock(p);advanceChain(p);if(g.strike?.id!==p.id&&!displaced(p,dt))advance(p,dt);
for(const q of g.players)if(q!==p){
 if(g.strike?.id===q.id||displaced(q,dt))continue;
 if(q.slide>0&&!g.cfg.drill){
  const [x,y]=vec(q.actionDx,q.actionDy),v=skidSpeed(q);
  steer(q,x*v,y*v,dt,16);
 }else ai(q,dt);
}
if(!g.cfg.drill)for(const tackler of g.players){
 if(g.cfg.field!=='hall'&&(tackler.slide>0||tackler.fall||tackler.dive&&tackler.actionT<.36))
  tackler.dirt=Math.min(1,(tackler.dirt||0)+dt*(g.cfg.field==='ash'?1.66:.64));
 if(tackler.slide<=0||tackler.impactSerial===tackler.actionSerial)continue;
 const carrier=g.players.find(u=>u.id===g.ball.owner);
 if(carrier&&carrier.team!==tackler.team&&!carrier.gk&&carrier.protect<=0&&groundReach(g.ball)&&bootLine(tackler,carrier,46))
  captureBall(tackler,carrier,'slide');
}for(const q of g.players)boundary(q);if(g.spots?.length)splashSteps();
for(let i=0;i<g.players.length;i++)for(let j=i+1;j<g.players.length;j++)bodyContact(g.players[i],g.players[j]);
if(!g.cfg.drill){
 const b=g.ball;
 if(!p.fall&&!(p.action==='hurdle'&&p.actionT>.08)&&b.owner===null&&groundReach(b)&&dist(p,b)<22&&b.lock<=0)give(p);
 contest(dt);clinch(dt);watchLine();
 if(isDuel())checkBeats();
 if(g.cfg.format==='team'){g.power=clamp(g.power+dt*.85,0,100);warm(dt*1.9)}}
if(!(g.cfg.drill==='aerial'&&g.serveAgain&&!g.ball.delivery))ballStep(dt);if(g.done)return;if(!g.cfg.drill&&!g.cinematic&&!g.out){g.replayFrames.push(replayFrame());if(g.replayFrames.length>84)g.replayFrames.shift()}keepSave();if(g.cfg.drill==='slalom')slalomStep(p);
for(const q of g.particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.t-=dt}g.particles=g.particles.filter(q=>q.t>0)}
// The fixed-step accumulator scales both the match clock and the physics.
function matchRate(){
 if(g.cfg.drill==='aerial'&&inFlight()?.remaining<40&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return .66;
 if(g.cfg.drill||g.cinematic||g.out)return 1;
 return {relaxed:.72,street:.85,classic:1}[g.cfg.tempo]||1;
}
$('pauseControl').onchange=()=>{
 const value=$('pauseControl').value;
 if(!g?.paused||g.done||g.cfg.drill||!allowed.control.includes(value))return;
 g.cfg.control=value;setControl(value);resetInput();cameraLabel();
};
$('pauseSwitch').onchange=()=>{
 const value=$('pauseSwitch').value;
 if(!g?.paused||g.done||g.cfg.drill||isDuel()||!allowed.switching.includes(value))return;
 $('switching').value=settings.switching=g.cfg.switching=value;
 g.keepSelection=0;g.autoPick=null;g.candidate=null;save();
};
$('pauseTempo').onchange=()=>{
 if(!g?.paused||g.done||g.cfg.drill||!allowed.tempo.includes($('pauseTempo').value))return;
 $('tempo').value=settings.tempo=g.cfg.tempo=$('pauseTempo').value;save();
};
// Rendering runs between two physics steps. Without this, any tempo other
// than 1 repeats whole frames and the match visibly stutters.
let before=null;
function remember(){
 const b=g.ball,c=g.cinematic;
 before={g,b,c,at:g.elapsed,t:c?.t,x:b.x,y:b.y,z:b.z||0,
  players:g.players.map(p=>({p,x:p.x,y:p.y,run:p.run,actionT:p.actionT,serial:p.actionSerial}))};
}
function renderBetween(k){
 const f=before;
 if(!f||f.g!==g||g.done||g.gallery){render();return}
 const undo=[],mix=(o,key,from,limit)=>{
  const to=o[key];
  if(!Number.isFinite(from)||!Number.isFinite(to)||Math.abs(to-from)>limit)return;
  undo.push([o,key,to]);o[key]=from+(to-from)*k;
 };
 // Restarts place players and ball. Those jumps are cuts, not movement.
 const near=(o,q)=>hypot(o.x-q.x,o.y-q.y)<40;
 mix(g,'elapsed',f.at,.1);
 if(f.c&&f.c===g.cinematic)mix(f.c,'t',f.t,.1);
 for(const q of f.players){
  const p=q.p;if(!near(p,q))continue;
  mix(p,'x',q.x,40);mix(p,'y',q.y,40);mix(p,'run',q.run,1);
  if(p.actionSerial===q.serial&&p.actionT<q.actionT)mix(p,'actionT',q.actionT,.1);
 }
 const b=g.ball,tip=g.trail[g.trail.length-1];
 if(f.b===b&&near(b,f)){
  const joined=tip&&tip.x===b.x&&tip.y===b.y;
  mix(b,'x',f.x,40);mix(b,'y',f.y,40);mix(b,'z',f.z,40);
  if(joined)for(const key of ['x','y','z'])if(Number.isFinite(tip[key])){undo.push([tip,key,tip[key]]);tip[key]=b[key]}
 }
 try{render()}finally{for(const [o,key,value] of undo)o[key]=value}
}
let lastShown=0,playing=false;
function loop(now){if(!g)return;if(g.paused||g.done){raf=0;return}controller();if(g.brief){if(device.buttons.some(Boolean)||hypot(device.x,device.y)>.3)closeBrief();last=now;render();raf=requestAnimationFrame(loop);return}const gap=now-last,delta=clamp(gap/1000,0,.2);last=now;if(!g.paused&&!g.done){const cross=inFlight();
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const read=g.duel?.rush;
 const peak=g.accent?.kind==='skill'&&g.elapsed-g.accent.at<g.accent.life*.72;
 // Slow motion belongs to one hero. Two people at one phone keep an even pace.
 const rate=reduced||g.cinematic||g.cfg.versus?1:g.impact>0?.38:read&&read.t<read.wait?.78:cross&&!cross.self&&cross.remaining<40?.49:cross&&cross.remaining<36?.57:peak?.81:1;
 if(g.cfg.online)window.Online.tick(delta);else{acc+=delta*rate*matchRate();while(acc>=1/60&&!g.done){remember();playing=true;try{step(1/60)}finally{playing=false}acc-=1/60}}}window.Diag?.frame(gap);
 // Saving power: the match runs at full speed, only every second picture is drawn.
 if(window.Arena3D?.quality!=='eco'||g.done||now-lastShown>=30){lastShown=now;renderBetween(acc*60)}if(g)raf=g.done?0:requestAnimationFrame(loop)}
const grain=Array.from({length:650},()=>[rnd()*W,rnd()*H,.5+rnd()*2,rnd()]);function line(x1,y1,x2,y2,color,width=2){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function circle(x,y,r,fill,stroke,w=2){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function drawPitch(){const f=FIELDS[g.cfg.field],id=g.cfg.field;ctx.fillStyle=id==='hall'?'#272f36':id==='cage'?'#263c40':id==='ash'?'#5c4135':'#253e2a';ctx.fillRect(0,0,W,H);ctx.fillStyle='#19291d';ctx.fillRect(L-6,T-6,R-L+12,B-T+12);ctx.fillStyle=f.color;ctx.fillRect(L,T,R-L,B-T);
ctx.save();ctx.beginPath();ctx.rect(L,T,R-L,B-T);ctx.clip();if(id==='grass'){for(let i=0;i<10;i++){ctx.fillStyle=i%2?'#ffffff09':'#0000000c';ctx.fillRect(L+i*(R-L)/10,T,(R-L)/10,B-T)}}else if(id==='hall'){for(let i=0;i<18;i++){ctx.fillStyle=i%2?'#ffffff08':'#0000000c';ctx.fillRect(L,T+i*(B-T)/18,R-L,(B-T)/18);line(L,T+i*(B-T)/18,R,T+i*(B-T)/18,'#ffffff0a',1)}}else for(const [x,y,r,a] of grain){ctx.fillStyle=a>.5?'#f1d0a625':'#21171229';ctx.fillRect(x,y,r,r)}
ctx.restore();const ink=id==='hall'?'#ffe34d':'#e9ebd2b8';ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(L,T,R-L,B-T);line(CX,T,CX,B,ink,3);circle(CX,CY,67,null,ink,3);circle(CX,CY,4,ink);for(const s of [-1,1]){const x=s===-1?L:R;const dir=-s;const boxH=g.cfg.format==='duel'?68:132,boxW=g.cfg.format==='duel'?65:125;ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(Math.min(x,x+dir*boxW),CY-boxH,boxW,boxH*2);circle(x+dir*(boxW+35),CY,3,ink);
const gh=goalHalf(),depth=27,xx=s===-1?x-depth:x;ctx.fillStyle='#ecf4e533';ctx.fillRect(xx,CY-gh,depth,gh*2);for(let z=CY-gh;z<=CY+gh;z+=12)line(xx,z,xx+depth,z,'#d7e5d78c',1);for(let z=xx;z<=xx+depth;z+=9)line(z,CY-gh,z,CY+gh,'#d7e5d78c',1);ctx.strokeStyle='#f0f3db';ctx.lineWidth=5;ctx.strokeRect(xx,CY-gh,depth,gh*2);circle(x,CY-gh,5,'#fff');circle(x,CY+gh,5,'#fff')}
if(f.wall){ctx.strokeStyle=id==='hall'?'#eeeecc':'#92acaf';ctx.lineWidth=9;ctx.strokeRect(L-6,T-6,R-L+12,B-T+12);for(let i=L;i<=R;i+=38){line(i,T-22,i,T-3,'#9badaf',3);line(i,B+3,i,B+22,'#9badaf',3)}if(id==='cage'){for(let i=L-15;i<R+10;i+=19){line(i,T-24,i+13,T-5,'#96a5a988',1);line(i,T-5,i+13,T-24,'#96a5a988',1);line(i,B+5,i+13,B+24,'#96a5a988',1);line(i,B+24,i+13,B+5,'#96a5a988',1)}}}
ctx.fillStyle='#ffffff86';ctx.font='900 13px system-ui';ctx.textAlign='left';ctx.fillText('ASCHEPLATZ  /  '+f.name.toUpperCase(),L,T-28);ctx.textAlign='right';ctx.fillText(g.cfg.drill?'TRAINING':'OFFLINE FOOTBALL',R,T-28);}
function drawPlayer(p){const isActive=p.id===g.active;const color=p.gk?(p.team===0?'#64bdf1':'#ffd66c'):p.team===0?(p.look.shirt||state.player.shirt):'#ec765e';const skin=p.look.skin||(p.team===1?'#c98e65':'#c6a37c');let scale=p.look.type==='Kind'?.79:p.look.type==='Jugendlich'?.89:1;let body=p.look.body==='Kräftig'?1.16:p.look.body==='Schlank'?.85:1;
ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#15201955';ctx.beginPath();ctx.ellipse(5,9,18*scale,9*scale,0,0,Math.PI*2);ctx.fill();if(isActive){circle(0,0,20,'#ffffff0d','#f6ff8b',3);ctx.fillStyle='#e2fd76';ctx.beginPath();ctx.moveTo(0,-29);ctx.lineTo(-7,-40);ctx.lineTo(7,-40);ctx.closePath();ctx.fill()}if(p.stun>0){circle(0,0,24,null,'#ffc079',2)}if(p.skill>0)circle(0,0,27,null,'#d3fd71',4);ctx.rotate(atan2(p.dy,p.dx));ctx.scale(scale,scale*body);const z=sin(p.run)*4;line(-5,-6,-17+z,-10,'#1c241e',8);line(-5,6,-17-z,10,'#1c241e',8);line(-15+z,-10,-20+z,-10,'#f5f2e7',4);line(-15-z,10,-20-z,10,'#f5f2e7',4);line(-3,-8,2,-14,skin,6);line(-3,8,2,14,skin,6);ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(-3,0,13,11,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#17211e88';ctx.lineWidth=1.5;ctx.stroke();circle(8,0,7,skin,'#261e17',1);ctx.fillStyle=p.look.hair||'#37271d';ctx.beginPath();ctx.arc(7,0,7,Math.PI/2,Math.PI*1.5);ctx.fill();if(p.look.appearance==='Mädchen / Frau')circle(2,-5,4,p.look.hair||'#37271d');ctx.restore();ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillStyle='#17231f';ctx.fillRect(p.x-10,p.y+18,20,13);ctx.fillStyle='#f9f8e8';ctx.fillText(p.gk?'TW':p.team===0&&p.i===0?'10':String(p.i+4),p.x,p.y+28)}
function targetLabels(rendered){
 const r=g.deadBall||g.throwIn;
 for(const long of [false,true]){
  const el=$(long?'longTarget':'shortTarget');
  const show=rendered&&r&&!g.out&&!r.team&&!r.wind&&!isDuel()&&!g.cinematic;
  const pt=show&&window.Arena3D?.targetPoint?.(g.players.find(p=>p.id===(long?r.far:r.near)));
  el.hidden=!pt;
  if(!pt)continue;
  el.style.left=clamp(pt.x,11,89)+'%';el.style.top=clamp(pt.y,13,91)+'%';
  const label=tr(long?(g.throwIn||r.corner?'FLANKE':'LANG'):'KURZ');
  if(el.textContent!==label)el.textContent=label;
 }
}
for(const long of [false,true])$(long?'longTarget':'shortTarget').onclick=()=>{
 if(!g||g.paused||g.done||g.cinematic||g.out)return;
 if(g.throwIn?.team===0)chooseThrow(long);
 else if(g.deadBall?.team===0)chooseKick(long);
};
// A replay viewer owns its own clock. Never re-enter match simulation,
// spend stamina, replay a league fixture or grant rewards a second time.
let galleryFrame=0;
function closeGallery(){
 if(!g?.gallery)return;
 cancelAnimationFrame(galleryFrame);galleryFrame=0;
 g.gallery=null;g.cinematic=null;
 $('filmControls').hidden=true;$('overlay').hidden=false;
 render();
}
function runGallery(now){
 const f=g?.gallery;if(!f)return;
 const c=g.cinematic;
 if(!f.still){
  c.t=Math.min(c.replayTime-.0001,c.t+clamp((now-f.last)/1000,0,.1)*f.rate);
  if(c.t>=c.replayTime-.00011)f.still=true;
 }
 if(f.still&&f.reel&&(f.wait=(f.wait||0)+clamp((now-f.last)/1000,0,.1))>=.45&&nextClip(f))return;
 f.last=now;
 $('filmToggle').textContent=f.still?'▶':'Ⅱ';
 $('filmSeek').value=Math.round(c.t/c.replayTime*1000);
 render();
 if(!f.still||f.reel)galleryFrame=requestAnimationFrame(runGallery);
}
function watchGoal(index){if(g?.done&&!g.ceremony&&g.goals[index])watchClip(g.goals[index])}
function watchClip(clip){
 cancelAnimationFrame(galleryFrame);
 g.gallery={last:performance.now(),rate:.65,still:false};
 g.cinematic={...clip,t:0,view:'sideline'};
 $('filmView').value='sideline';$('filmSpeed').value='.65';
 $('overlay').hidden=true;$('filmControls').hidden=false;
 runGallery(g.gallery.last);
}
$('filmView').onchange=()=>{
 if(!g?.gallery)return;
 g.cinematic.view=$('filmView').value;render();
};
$('filmSpeed').onchange=()=>{if(g?.gallery)g.gallery.rate=Number($('filmSpeed').value)};
$('filmToggle').onclick=()=>{
 if(!g?.gallery)return;
 const f=g.gallery;f.reel=null;
 if(g.cinematic.t>=g.cinematic.replayTime-.00011)g.cinematic.t=0;
 f.still=!f.still;cancelAnimationFrame(galleryFrame);
 f.last=performance.now();runGallery(f.last);
};
$('filmSeek').oninput=()=>{
 if(!g?.gallery)return;
 cancelAnimationFrame(galleryFrame);g.gallery.still=true;g.gallery.reel=null;
 g.cinematic.t=Number($('filmSeek').value)/1000*(g.cinematic.replayTime-.0001);
 runGallery(performance.now());
};
$('filmList').onclick=e=>{
 if(e.target.closest?.('[data-reel]')){watchReel();return}
 const b=e.target.closest?.('[data-clip]');
 if(b)watchGoal(+b.dataset.clip);
};
// A diving save becomes a clip of its own once the ball is away.
function keepSave(now=false){
 if(!g.clipAt||!now&&g.elapsed<g.clipAt)return;
 const p=g.clipBy,replay=g.replayFrames.slice(-66);g.clipAt=0;
 if(replay.length<24)return;
 g.saves.push({type:'goal',save:true,team:1-p.team,t:0,duration:1.85,scorer:p.id,replay,replayTime:clamp(replay.length/48,.6,1.4),score:g.score.slice(),at:g.elapsed});
}
const reel=()=>[...g.goals,...g.saves.slice(-3)].sort((a,b)=>a.at-b.at);
function watchReel(){
 if(!g?.done||g.ceremony)return;
 const clips=reel();if(!clips.length)return;
 watchClip(clips[0]);
 g.gallery.reel=clips;g.gallery.index=0;$('filmView').value=g.cinematic.view=clips[0].save?'sideline':'net';
}
function nextClip(f){
 if(!f.reel)return false;
 if(++f.index>=f.reel.length){closeGallery();return true}
 g.cinematic={...f.reel[f.index],t:0,view:['sideline','net','replay'][f.index%3]};
 $('filmView').value=g.cinematic.view;f.still=false;f.wait=0;
 return false;
}
// The winners celebrate at the centre circle before the result is shown.
// The match is already settled: skipping it changes nothing.
// The whistle gets its own moment: the pitch stands still, the score is up,
// then the ceremony or the result follows. A tap moves on.
function finalWhistle(){
 const match=g,el=$('finalWhistle');
 el.querySelector('span').textContent=g.score.join(' : ');
 el.hidden=false;$('overlay').hidden=true;$('match').classList.add('staged');
 g.whistle=setTimeout(()=>{if(g===match)whistleDone()},2100);
}
function whistleDone(){
 if(!g?.whistle)return false;
 clearTimeout(g.whistle);g.whistle=0;$('finalWhistle').hidden=true;$('match').classList.remove('staged');
 window.SFX?.scene?.('result');$('overlay').hidden=false;startCeremony();return true;
}
$('finalWhistle').onclick=whistleDone;
function startCeremony(){
 const won=Math.sign(g.score[0]-g.score[1]);
 if(g.cfg.drill||!won||!window.Arena3D?.ready||calm())return;
 const team=won>0?0:1,hero=g.best,c=state.career;
 const title=g.cfg.career&&c.done&&rank(c)[0].i===0&&team===0;
 g.out=g.throwIn=g.deadBall=g.strike=g.accent=null;g.trail=[];
 for(const p of g.players)Object.assign(p,{vx:0,vy:0,stun:0,slide:0,fall:null,dive:null,feint:null,actionT:0,action:null,mood:null,blown:null,sprinting:false});
 let n=0,m=0;
 for(const p of g.players){
  if(p===hero){p.x=CX;p.y=CY+18}
  else if(p.team===team){const k=n++;p.x=CX+(k%2?1:-1)*(42+k*9);p.y=CY-6-k*13}
  else{const k=m++;p.x=CX+(k%2?1:-1)*(118+k*24);p.y=CY-92-k*17;p.dx=k%2?.6:-.6;p.dy=-.8}
 }
 g.ball.owner=null;g.ball.x=CX+27;g.ball.y=CY+34;g.ball.z=g.ball.vx=g.ball.vy=g.ball.vz=0;
 g.cinematic={type:'final',team,scorer:hero.id,t:0,duration:g.podium?.win||title?5:3.6,cup:!!(g.podium?.win||title)};
 g.ceremony={last:performance.now()};$('overlay').hidden=true;
 if(!conceded(team))sfx('goal');
 galleryFrame=requestAnimationFrame(runCeremony);
}
function runCeremony(now){
 if(!g?.ceremony)return;
 const d=clamp((now-g.ceremony.last)/1000,0,.1);
 g.ceremony.last=now;g.elapsed+=d;g.cinematic.t+=d;
 if(g.cinematic.t>=g.cinematic.duration){closeCeremony();return}
 render();galleryFrame=requestAnimationFrame(runCeremony);
}
function closeCeremony(){
 if(!g?.ceremony)return false;
 cancelAnimationFrame(galleryFrame);galleryFrame=0;
 g.ceremony=g.cinematic=null;$('overlay').hidden=false;render();return true;
}
function filmList(){
 $('filmControls').hidden=true;
 $('filmList').hidden=!g.goals.length&&!g.saves.length;
 $('filmList').innerHTML=g.saves.length||g.goals.length>1?'<button data-reel="1">▶ '+tr('Highlights')+' · '+reel().length+'</button>':'';
 $('filmList').innerHTML+=g.goals.length?'<strong>'+tr('Tore ansehen')+'</strong><div>'+
  g.goals.map((v,i)=>'<button data-clip="'+i+'" class="'+(v.team?'away':'home')+'">'+v.score.join(' : ')+'</button>').join('')+'</div>':'';
}
$('skipGoal').onclick=()=>{
 if(closeCeremony())return;
 if(g?.gallery){closeGallery();return}
 if(!g||g.done||g.paused||g.cfg.online||g.cinematic?.type!=='goal'||g.cinematic.live)return;
 g.cinematic.live=null;g.cinematic.t=g.cinematic.duration;
 step(0);render();
};
// Most texts stay the same from one picture to the next. Writing them again
// would make Safari lay out and paint the strip sixty times a second.
function put(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text}
function render(){
 if(!g)return;g.passTarget=passPreview();renderStreetGame();g.renderCharge=shotHeld?clamp(hold/chargeTime(getActive()),0,1):0;g.guide=aimShown()?shotGuide(getActive()):null;g.mark=g.cfg.drill==='penalty'&&atSpot()?{x:R,...(g.spot||{y:CY,z:14})}:null;const rendered=window.Arena3D?.draw(g);targetLabels(rendered);
 if(g.cfg.versus)duoLabels();
 const cine=g.cinematic,card=$('cinematic'),goal=cine?.type==='goal';
 $('skipGoal').hidden=goal&&!!g.cfg.online||!(goal||cine?.type==='final')||!!cine?.live;
 $('match').classList.toggle('scored',goal&&!cine.live||g.out?.look?.left>0&&g.out.t>=.55);
 // Nothing to press while the teams walk in or celebrate.
 $('match').classList.toggle('staged',!!g.whistle||!!cine&&(!!cine.walk||cine.type==='final'));
 const heat=$('opponentLabel');
 heat.classList.toggle('heat',!!g.club);heat.classList.toggle('hot',!!g.club&&g.rage>=100);
 heat.style.setProperty('--heat',Math.round(g.rage||0)+'%');
 // Share the match clock, including stoppages and golden-goal periods.
 const t=Math.ceil(g.time),badge=$('countdown');
 const closing=t>0&&t<=5&&!g.cfg.drill&&!g.done&&!cine&&!g.gallery;
 badge.hidden=!closing;
 if(closing&&badge.textContent!==String(t)){
  badge.textContent=String(t);
  badge.dataset.beat=t%2?'odd':'even';
  badge.classList.toggle('urgent',t<=2);
 }
 card.classList.toggle('rival-intro',cine?.type==='intro'&&(g.cfg.rival!=null||!!g.club));
 card.hidden=!!cine?.live||!cine&&!(g.powerFlash>0);card.classList.toggle('power-only',!cine);card.classList.toggle('replay-only',!!(cine?.type==='goal'&&!cine.live&&cine.t<(cine.replayTime||.95)&&cine.replay?.length>5));card.classList.toggle('goal-celebration',!!(cine?.type==='final'||cine?.type==='goal'&&!(!cine.live&&cine.t<(cine.replayTime||.95)&&cine.replay?.length>5)));card.classList.toggle('intro-cinematic',cine?.type==='intro');if(!card.hidden){const title=cine?(cine.type==='final'?(cine.cup?'POKALSIEGER!':conceded(cine.team)?'NIEDERLAGE':'SIEG!'):cine.type==='intro'?'ANSTOSS!':!cine.live&&cine.t<(cine.replayTime||.95)&&cine.replay?.length>5?'TORSPUR':goalWord(cine.team)):(specials[g.special]||'KRAFTSCHUSS!');$('cineTitle').textContent=tr(title);$('cineKicker').textContent=tr(cine?.type==='goal'?(!cine.live&&cine.t<(cine.replayTime||.95)&&cine.replay?.length>5?'TORSPUR':'TORMOMENT'):'ASCHEPLATZ');$('cineDetail').textContent=tr(cine?.type==='goal'?(cine.score||g.score).join(' : '):'');}if(cine?.type==='final'){
  const p=g.players.find(u=>u.id===cine.scorer);
  $('cineKicker').textContent=tr('SPIELER DES SPIELS');$('cineDetail').textContent=playerName(p)+(tallyText(p)?' · '+tallyText(p):'');
 }
 if(cine?.type==='intro'&&g.club){
  $('cineTitle').textContent=g.club.name;
  $('cineKicker').textContent=tr('Kapitän')+' '+g.club.star+' · '+tr(superNames[g.club.super]);
  $('cineDetail').textContent=tr(g.club.note);
 }
 if(cine?.type==='intro'&&streetRival(g.cfg.rival)){
  const r=streetRival(g.cfg.rival);
  $('cineTitle').textContent=r.name;
  $('cineKicker').textContent=boroughs[r.zone].name+' · '+tr(g.cfg.tour?stages35[g.cfg.round]:'Rivale');
  $('cineDetail').textContent=tr(r.style)+' · '+tr(tricks[r.move]);
 }if(!rendered){
 if(g.chase||!$('cameraView').hidden){g.chase=false;cameraLabel()}
 const zoom=Math.min(870/(R-L),488/(B-T));
 ctx.save();ctx.fillStyle='#132a35';ctx.fillRect(0,0,W,H);ctx.translate(CX,CY);ctx.scale(zoom,zoom);ctx.translate(-CX,-CY);drawPitch();if(g.passTarget!=null){const u=g.players.find(o=>o.id===g.passTarget);if(u)circle(u.x,u.y,26,null,'#4dfff0',4)}if(g.cones){g.cones.forEach((c,i)=>{const on=c===nextCone();circle(c.x,c.y+(on?c.side*slalom.wide:0),on?16:12,on?'#ddff6e24':'#ffffff09',on?'#d4fc61':'#f3d9b477',2);ctx.fillStyle=c.ok?'#8abf66':c.ok===false?'#e2533d':'#ffb25d';ctx.beginPath();ctx.moveTo(c.x,c.y-13);ctx.lineTo(c.x-10,c.y+11);ctx.lineTo(c.x+10,c.y+11);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(c.x-6,c.y+1,12,3);ctx.font='900 12px system-ui';ctx.textAlign='center';ctx.fillText(i+1,c.x,c.y+26)})}
if(g.cfg.drill==='tackle'&&!g.done&&!g.tackleReset){const p=getActive(),o=g.players.find(q=>q.team===1);if(p&&o)circle(o.x,o.y,tacklePlan[g.drillCount]==='slide'?tackleReach(p):bumpReach(p),null,'#f1e7a999',2)}
for(const [i,l] of (g.lines||[]).entries())line(l,T,l,B,i?'#ff9a5c88':g.lineFree?'#d4fc61':'#55f0e0',4);for(const e of g.particles){ctx.globalAlpha=clamp(e.t,0,1);circle(e.x,e.y,3,'#d3a674')}ctx.globalAlpha=1;
const rf=cine?.type==='goal'&&!cine.live&&cine.t<(cine.replayTime||.95)&&cine.replay?.length>5?cine.replay[Math.min(cine.replay.length-1,Math.floor(cine.t/(cine.replayTime||.95)*cine.replay.length))]:null;const visiblePlayers=rf?.players?g.players.map(p=>({...p,...rf.players.find(q=>q.id===p.id)})):g.players;for(const p of visiblePlayers.slice().sort((a,b)=>a.y-b.y))drawPlayer(p);g.trail.forEach((p,i)=>{ctx.globalAlpha=(i+1)/g.trail.length*.45;circle(p.x,p.y,p.p?7:4,p.p?'#f7fa53':'#fff')});ctx.globalAlpha=1;const b=rf?{...g.ball,...rf,power:rf.p?1:0}:g.ball;circle(b.x+3,b.y+5,9,'#0e201f55');const lift=(b.z||0)*.62,by=b.y-lift;if(b.power>0)circle(b.x,by,13,'#fff56677');circle(b.x,by,8.5+(b.z||0)*.025,'#fff','#222b26',1.8);circle(b.x-2,by-1,3,'#252b23');circle(b.x+4,by+3,2,'#252b23');ctx.restore()}const b=g.ball;put('score',tr(g.cfg.drill?g.drillCount+' / '+DRILLS.find(d=>d.id===g.cfg.drill).goal:g.score[0]+' : '+g.score[1]));if(g.gallery)put('score',cine.score.join(' : '));put('time',tr(Math.floor(t/60)+':'+String(t%60).padStart(2,'0')));put('toast',tr(g.awaitKick?g.cfg.online&&kicker()!==g.cfg.online.me?'Gegner hat Anstoß':'Zum Anstoß bewegen':g.msgTime>0?g.message:''));$('powerBar').style.width=g.power+'%';$('sprint').style.setProperty('--energy',Math.round((getActive()?.energy??1)*100)+'%');$('shoot').style.setProperty('--charge',Math.round(g.renderCharge*100)+'%');$('shoot').classList.toggle('charging',shotHeld);const p=getActive(),own=b.owner===p?.id;if(p){const carrier=g.players.find(q=>q.id===b.owner),enemy=carrier&&carrier.team!==p.team;put('shoot',tr(g.cfg.drill==='tackle'?'GRÄTSCHE':own||b.owner===null&&groundReach(b)&&dist(b,p)<28?shotHeld?(powerReady(p)?'POWER!':'LADEN'):'SCHUSS':'GRÄTSCHE'));put('pass',tr(g.cfg.drill==='tackle'||enemy&&g.cfg.format==='duel'?'REMPELN':g.cfg.format==='duel'&&!g.cfg.drill?(own?'HAKEN':'BLOCK'):g.oneTwo?'ZURÜCK':own?'PASS':'WECHSEL'));put('trick',tr(isDuel()&&!own?'BLOCK':enemy&&!g.cfg.drill?'REMPELN':'TRICK'));
 const dual=g.cfg.control==='pro'&&(!g.cfg.drill||g.cfg.drill==='tricks'||g.cfg.drill==='aerial');
 $('pass').disabled=$('shoot').disabled=goal||!!g.out||!!(g.throwIn?.team||g.deadBall?.team||g.deadBall&&isDuel());
 $('sprint').disabled=goal||!!g.out||!!g.deadBall||!!g.throwIn;
 $('sprint').classList.toggle('running',!!p.sprinting&&!g.cinematic&&!g.throwIn);
 $('trick').hidden=goal||!!g.out||!!g.deadBall||!!g.throwIn||dual&&(own||!enemy)||!!g.cfg.drill&&g.cfg.drill!=='tricks';
 showChain();
 $('skills').classList.toggle('recovering',own&&p.trickCD>0&&!g.chain);
 const body=isDuel()&&g.duel?.clinch>.3&&!g.cinematic;
 put('sprint',tr(body?g.duel.load?'KONTERN':'SCHIEBEN':isDuel()&&!own?'JAGEN':'SPRINT'));
 $('sprint').classList.toggle('counter',!!(body&&g.duel.load));
 $('shoot').classList.toggle('danger',!!g.duel?.wind);
 $('trick').classList.toggle('danger',!!g.duel?.wind);
 const windowOpen=g.duel?.rush&&g.duel.rush.t<g.duel.rush.wait;
 $('trick').classList.toggle('counter',!!windowOpen);
 $('skills').classList.toggle('counter',!!windowOpen);
 $('trick').classList.toggle('available',own&&p.trickCD<=0&&g.players.some(u=>u.team===1&&!u.gk&&dist(u,p)<105));
 $('trick').style.setProperty('--ready',Math.round(100*(1-clamp((own?p.trickCD/1.53:isDuel()?g.duel.blockCD/.94:p.bumpCD/.65),0,1)))+'%');
 const f=!goal&&inFlight();
 if(wingCross(p))$('pass').textContent=tr('FLANKE');
 if(own&&wallSide(p)&&R-p.x>64&&!p.bankCD)$('pass').textContent=tr((sprint||keys.shift)&&Math.abs(p.y-(wallSide(p)<0?T:B))<61&&R-p.x>147?'WANDLAUF':'BANDE');
 if(own&&isDuel()&&FIELDS[g.cfg.field].wall&&(sprint||keys.shift)&&Math.abs(controls()[1])>.52)$('shoot').textContent=tr('BANDE');
 $('pass').classList.toggle('loading-cross',!!g.passHold);
 $('pass').style.setProperty('--loft',Math.min(100,Math.round((g.passHold?.age||0)*312.5))+'%');
 $('skills').classList.toggle('air-wheel',!!f&&!f.self);
 $('pass').classList.toggle('through-ready',!!g.tapPass);
 if(g.tapPass)$('pass').textContent=tr('STEIL');
 const timing=f?.self&&!f.timing&&f.remaining<=f.window;
 const airPick=f&&!f.self&&f.finish;
 $('shoot').classList.toggle('finish-ready',!!airPick&&!f.manual);
 $('pass').classList.toggle('finish-ready',airPick==='bicycle');
 $('sprint').classList.toggle('finish-ready',airPick==='plunge');
 $('shoot').classList.toggle('timed-shot',!!timing);
 $('shoot').classList.toggle('turbo-shot',f?.timing==='perfect');
 $('trick').classList.toggle('finish-ready',airPick==='volley');
 if(passToMe())$('shoot').textContent=tr('DIREKT');
 const bank=b.delivery?.kind==='bank'&&b.delivery.from===p.id?b.delivery:null;
 if(bank)$('shoot').textContent=tr(bank.direct?'BEREIT':g.elapsed-bank.bounced<=.18?'JETZT!':'DIREKT');
 $('shoot').classList.toggle('bank-ready',!!bank&&g.elapsed-bank.bounced<=.18&&!bank.direct);
 if(f?.self){
  $('trick').textContent=tr('TRICK');$('pass').textContent=tr(isDuel()?'HAKEN':'PASS');$('sprint').textContent=tr('SPRINT');
  $('shoot').textContent=tr(timing?'JETZT!':f.timing==='perfect'?'TURBO!':f.finish==='bicycle'?'FALLRÜCK':'VOLLEY');
 }else if(f){
  $('shoot').textContent=f.manual?'✓ '+tr('BEREIT'):tr(readCross(f)==='header'?'KOPF':'SCHUSS');$('trick').textContent=tr('VOLLEY');$('pass').textContent=tr('FALLRÜCK');$('sprint').textContent=tr('FLUGKOPF');
 }else if(g.passHold)$('pass').textContent=tr('FLANKE');
 const keeping=!!keeperHas();
 $('pass').classList.toggle('finish-ready',keeping||airPick==='bicycle');
 if(keeping){$('pass').textContent=tr('ABWURF');$('shoot').textContent=tr('ABSCHLAG')}
 else if(own&&backPass(p))$('pass').textContent=tr('RÜCKPASS');
 if(!g.cfg.drill){
  const d=g.duel;
  if(d.wind||body||d.pressure>.02&&(own||d.marker===p.id)){
   $('meterLabel').textContent=tr(d.wind?'SCHUSS':own?'DRUCK':'ZUGRIFF');
   $('powerBar').style.width=(100*(d.wind?1-d.wind.remaining/d.wind.duration:body?Math.max(d.pressure,.5+.5*(d.push||0)):d.pressure))+'%';
  }else put('meterLabel',!isDuel()&&inFlow()?'FLOW ×'+Math.floor(g.flow.n):tr(isDuel()?'STYLE':'POWER'));
  if(isDuel())put('goalInfo',tr(body&&g.duel.load?'Jetzt kontern!':body?'Schulter an Schulter':windowOpen?'Haken oder Trick':d.wind?'Jetzt blocken!':enemy?'Jagen halten':g.awaitKick?'Du hast Anstoß':d.shield?'Abgeschirmt':g.chase?'Angriff nach vorn ↑':'Angriff nach rechts →'));
 }if(['free','penalty'].includes(g.cfg.drill))$('goalInfo').textContent=tr('Frei zielen');else if(g.cfg.drill==='slalom'){$('goalInfo').textContent=tr('Runde')+' '+(g.run+1)+'/2'}else if(g.cfg.drill==='tackle')$('goalInfo').textContent=tr('Jetzt: '+(g.done?'GESCHAFFT':tackleLabel()));else if(!g.cfg.drill&&g.cfg.control==='pro'&&g.cfg.format==='team'&&FIELDS[g.cfg.field].wall)$('goalInfo').textContent=tr(own?'Bandenpass: Stick zur Bande + Pass':g.chase?'Angriff nach vorn ↑':'Angriff nach rechts →');put('gameStatus',tr(f?(airLabels[f.finish]||'Kopf oder Volley?'):isDuel()&&g.duel.wind?'Schuss droht':isDuel()&&enemy?'Gegner am Ball':p.stun>0?'Erholung '+p.stun.toFixed(1)+'s':g.cfg.drill==='slalom'?(nextCone()?nextCone().side<0?'← links vorbei':'rechts vorbei →':'Ab ins Ziel!'):g.cfg.drill?drillCue(own):own&&shotHeld?'Schuss laden':own&&p.guard?'Abgeschirmt':own?'Dein Ball':g.cfg.format==='duel'?'Tricks: '+g.tricks:'Spieler '+(p.i===0?10:p.i+4)));
 if(g.deadBall){
  const r=g.deadBall;
  $('goalInfo').textContent=tr(r.sideKick?'EINKICK':r.corner?'ECKBALL':'ABSTOSS');
  $('gameStatus').textContent=tr(r.team?'Gegner am Ball':isDuel()?'Dein Ball':'Kurz oder lang?');
  $('pass').textContent=tr('KURZ');$('shoot').textContent=tr(r.corner?'FLANKE':'LANG');
  $('toast').textContent=$('goalInfo').textContent+(g.cfg.versus?' · '+playerName(duoPlayer(r.team)):r.team?' · '+tr('KI'):'');
 }else if(g.throwIn){
  if(!g.throwIn.team){$('pass').textContent=tr('FLANKE');$('shoot').textContent=tr('KURZ')}
  $('goalInfo').textContent=tr(g.throwIn.team?'EINWURF · KI':'EINWURF');
  $('gameStatus').textContent=tr(g.throwIn.team?'Gegner am Ball':'Hoch oder kurz?');
  $('toast').textContent=tr(g.throwIn.team?'EINWURF · KI':'EINWURF');
 }else if(f&&!f.self)$('goalInfo').textContent=tr(dual?'R ↑ Flugkopf · ↔ Volley · ↓ Fallrück':'Schuss wählt passend zur Flanke');
 else if(isDuel()&&own&&shotHeld&&!g.chain)$('goalInfo').textContent=tr(hold<.22?'Kurz · wenig Kraft':hold<=.32?'Flach · präzise':'Hoher Schuss');
 if(own&&!g.juggle&&!g.deadBall&&!g.throwIn&&!g.chain&&(g.power>=90||g.cfg.drill==='shot')){
  $('goalInfo').textContent=tr(specials[equipped(p)]);
 }
 if(!g.cfg.drill&&own&&shotHeld&&hold>=.10)$('pass').textContent=tr('FINTE');
 const j=g.juggle,arc=strokes.touch||strokes.pad;
 $('skills').classList.toggle('juggling',!!j);
 put('skillKnob',j?String(j.count):'R');
 if(j&&!shotHeld){
  if(isDuel())$('pass').textContent=tr('STOPP');
  const ready=b.z>=21;
  $('shoot').textContent=tr(!ready?'SCHUSS':j.count>=3?'FALLRÜCK':'VOLLEY');
  $('shoot').classList.toggle('finish-ready',ready);
  $('gameStatus').textContent=tr('JONGLIEREN')+' ×'+j.count;
  $('goalInfo').textContent=tr(ready?'Jetzt abschließen!':'Ball hochspielen');
 }else if(own&&validStroke(arc)&&!arc.done&&!shotHeld){
  $('gameStatus').textContent=tr(tricks[directions[arc.sector]]);
 }
 if(f?.self){
  $('goalInfo').textContent=tr(f.timing==='perfect'?'PERFEKT!':f.timing?'ZU FRÜH':timing?'Jetzt Schuss antippen!':'Bei Grün erneut schießen');
 }else if(g.chain?.moves.length>=2&&!shotHeld)$('goalInfo').textContent=tr('Bei Grün erneut schießen');
 if(shotHeld&&g.strikeStyle){
  const style=g.strikeStyle;
  $('shoot').textContent=tr(style.y<-.26?'LUPFER':style.y>.26?'FLACH':'EFFET');
  $('goalInfo').textContent=tr(Math.abs(style.x)>.26?style.x<0?'Drall nach links':'Drall nach rechts':'Ohne Drall');
 }
 if(g.strike?.id===p.id)$('gameStatus').textContent=tr('Schuss');
 if(g.lastPlay&&!goal&&!g.done){
  $('gameStatus').textContent=tr('LETZTER SCHUSS');
  $('goalInfo').textContent=tr('Nachspielzeit');
 }
 if(goal){
  $('goalInfo').textContent=tr(cine.team?'Du hast Anstoß':'Gegner hat Anstoß');
  $('gameStatus').textContent=tr(!cine.live&&cine.t<(cine.replayTime||.95)&&cine.replay?.length>5?'TORSPUR':'TORMOMENT');
  $('toast').textContent='';
  if(cine.live){
   $('goalInfo').textContent=g.score.join(' : ');
   $('gameStatus').textContent=tr(goalWord(cine.team));
  }
 }
 coach();
 if(airPick&&!g.cfg.drill&&!g.cinematic){
  $('goalInfo').textContent=(f.manual?'✓ ':'')+tr('Gewählt')+' · '+tr(airKeys[airPick]);
 }
 if(g.cfg.drill==='aerial'&&!g.done){
  const target=airLessons[g.drillCount],cue=['Schuss','R ↑','R ↔','R ↓'][g.drillCount];
  $('gameStatus').textContent=tr(cue)+' · '+tr(airLabels[target]);
  $('goalInfo').textContent=airPick?(airPick===target?'✓ ':'✕ ')+tr('Gewählt')+' · '+tr(airKeys[airPick]):tr('Flanke')+' '+(g.drillCount+1)+'/4';
  $('meterLabel').textContent='TIMING';
  $('powerBar').style.width=(f?100*clamp(f.remaining/f.ticks,0,1):0)+'%';
 }
 const wait=!!own&&!shotHeld&&!!g.lines&&!pastLine(0,getActive().x);$('shoot').classList.toggle('line-wait',wait);
 if(wait)$('shoot').textContent=tr('ZUR LINIE');
 if(g.cfg.drill==='penalty'){
  const ready=atSpot();
  $('shoot').textContent=tr(shotHeld?'LADEN':'SCHUSS');
  $('shoot').disabled=!ready;
  $('meterLabel').textContent=tr('SCHUSS');
  $('powerBar').style.width=100*g.renderCharge+'%';
  $('gameStatus').textContent=tr('Elfmeterschießen');
  $('goalInfo').textContent=tr('Ziel wählen');
 }
 restartOverlay();
 if(g.guide){
  const at=g.guide.end;
  $('gameStatus').textContent=tr(!at?'Frei zielen':at.onTarget?'Aufs Tor':at.x===L?'Richtung eigenes Tor':at.z>=crossbar()-3?'Über das Tor':'Am Tor vorbei');
 }
 }}
function finish(success){if(!g||g.done)return;
 if(g.cfg.tour&&g.score[0]===g.score[1]){
  resetInput();g.time=25;g.lastPlay=null;g.overtime=true;g.extra=(g.extra||0)+1;
  g.cinematic=null;kickoff(g.extra%2);notify('Nächstes Tor gewinnt',2);return
 }
 // A preview counts once it has been played to the end. Quitting keeps it.
 if(g.trial){state.trials[g.trial]=true;save()}
 recordDay(success);
 if(g.cfg.versus);else if(g.cfg.drill?success:g.score[0]>g.score[1]){state.stars=Math.min(9999,state.stars+1);if(!g.cfg.drill)save()}
 const whistled=playing&&!g.cfg.drill;filmList();if(!whistled)window.SFX?.scene?.('result');g.done=true;$('pauseHelp').hidden=true;g.cinematic=null;sfx(g.cfg.drill?'whistle':'final');resetInput();const cfg=g.cfg;let title,text;if(cfg.drill){const d=DRILLS.find(d=>d.id===cfg.drill);title=success?'Training geschafft!':'Zeit abgelaufen';if(success){const id=cfg.trainingTarget,old=targetStats(id)[d.attr],trained=id==='own'?state.player.trained:state.rosterTrained[Number(id)];if(old<95)trained[d.attr]=Math.min(55,trained[d.attr]+1);const gain=targetStats(id)[d.attr]-old;const elapsed=clamp(cfg.seconds-g.time,0,d.sec),key=id+':'+d.id,previous=state.trainingRecords[key];const best=Math.min(elapsed,previous?.best??elapsed);state.trainingRecords[key]={best,passes:Math.min(Number.MAX_SAFE_INTEGER,(previous?.passes??0)+1)};const stored=save();text=targetName(id)+' · '+d.name+' · '+g.drillCount+'/'+d.goal+' · '+(gain?'+1 '+ATTR[d.attr]+(stored?' gespeichert':' für diese Sitzung'):'Attribut-Maximum erreicht')+' · '+tr(medal(elapsed,d))+' · '+tr('Zeit')+' '+elapsed.toFixed(1)+'s'}else text=g.drillCount+'/'+d.goal+' Ziele. Versuch es noch einmal.'}else{title=g.score[0]>g.score[1]?'Sieg!':g.score[0]===g.score[1]?'Unentschieden':'Niederlage';text=g.score[0]+' : '+g.score[1]+' · '+FIELDS[cfg.field].name+' · '+g.tricks+' erfolgreiche Tricks · '+g.combos+' '+tr('Kombinationen');if(isDuel()){
 const label=tr(rules35[cfg.duelMode][0]);
 text=label+' · '+g.score.join(' : ')+' · '+g.tricks+' '+tr('Tricks')+settleStreet();
}if(cfg.career&&leagueResult(g.score[0],g.score[1],g))text+=' · ★ '+tr('Spielziel erreicht')}if(cfg.story!=null)text=tr(text)+settleStory(success);$('overlayKicker').textContent=tr(cfg.drill?'TRAININGSERGEBNIS':'ABPFIFF');$('overlayTitle').textContent=tr(title);$('overlayText').textContent=tr(text);$('resume').textContent=tr('Zum Menü');$('exit').hidden=true;$('overlay').hidden=false;configureStreetResult();settleGoals(success);
 if(!cfg.drill){g.best=bestPlayer();const t=tallyText(g.best);$('bestPlayer').textContent=tr('Spieler des Spiels')+': '+playerName(g.best)+(t?' · '+t:'')}
 $('bestPlayer').hidden=!!cfg.drill;if(g.chapterDone)$('resume').textContent=tr('Weiter in der Geschichte')+' →';
 $('again').hidden=!!(cfg.story!=null||cfg.career||cfg.tour);
 if(whistled)finalWhistle();else startCeremony()}
function endGame(){if(!g)return;const online=g.cfg.online;if(online)window.Online.ended();$('drillBrief').hidden=true;if(g.whistle)clearTimeout(g.whistle);$('finalWhistle').hidden=true;$('match').classList.remove('staged');window.Diag?.end();cancelAnimationFrame(galleryFrame);g.ceremony=null;$('again').hidden=true;$('filmControls').hidden=true;window.SFX?.scene?.('menu');$('match').classList.remove('online','guest');const cfg=g.cfg,won=g.done&&g.score[0]>g.score[1],pod=g.podium;cancelAnimationFrame(raf);window.Arena3D?.end();g=null;resetInput();$('match').hidden=true;$('app').hidden=false;$('overlay').hidden=true;if(cfg.story!=null){const failed=state.street.story===cfg.story;page('play');enterTown();if(failed)townRoom('story');return}if(cfg.street){page('play');enterTown();return}if(cfg.yard||cfg.homeMatch){page('play');enterTown();townRoom(cfg.yard?'yard':'court');return}
 if(streetRival(cfg.rival)){
  tourHome();if(won&&(!cfg.tour||pod?.win))rivalCard(cfg.rival);
 }else page(cfg.career?'career':cfg.drill?'training':'play');
 if(online&&!window.Online.session.keep){renderSetup();quickStep('setup')}}
function pauseGame(){if(whistleDone()||closeCeremony())return;if(g?.gallery){closeGallery();return}if(!g||g.done)return;if(g.cfg.online){window.Online.menu();return}window.SFX?.scene?.(g.paused?'game':'pause');if(g.paused){g.paused=false;$('overlay').hidden=true;last=performance.now();acc=0;if(!raf)raf=requestAnimationFrame(loop);return}g.paused=true;$('controlRow').hidden=$('paceRow').hidden=!!g.cfg.drill;$('pauseControl').value=g.cfg.control;$('pauseTempo').value=g.cfg.tempo;$('switchRow').hidden=!!g.cfg.drill||isDuel();$('duoRow').hidden=!g.cfg.versus;if(g.cfg.versus)$('controlRow').hidden=true;$('pauseSwitch').value=g.cfg.switching;$('pauseHelp').hidden=false;resetInput();$('overlayKicker').textContent=tr('SPIELPAUSE');$('overlayTitle').textContent=tr('Durchatmen.');$('overlayText').textContent=tr('Das Spiel und der Timer sind pausiert.');$('resume').textContent=tr('Weiterspielen');$('exit').hidden=false;$('overlay').hidden=false}
$('briefGo').onclick=closeBrief;$('match').addEventListener('pointerdown',e=>{if(g?.brief&&e.target.closest?.('.controls'))closeBrief()},true);
// Leaving the app in the middle of a match pauses it.
function leaveMatch(){if(g&&!g.paused&&!g.done&&!g.cfg.online&&!g.gallery&&!g.brief)pauseGame()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)leaveMatch()});document.addEventListener('pause',leaveMatch,false);
// Safari on the iPad would enlarge the whole page under two thumbs.
for(const k of ['gesturestart','gesturechange'])document.addEventListener(k,e=>e.preventDefault(),{passive:false});
$('pause').onclick=pauseGame;$('resume').onclick=()=>{if(g?.done)endGame();else pauseGame()};$('exit').onclick=endGame;
// The same match once more, against the same opponent.
$('again').onclick=()=>{
 if(!g?.done)return;
 if(g.cfg.online){window.Online.again();return}
 const cfg={...g.cfg,guide:false};if(g.club)cfg.club=String(clubs.indexOf(g.club));
 endGame();startGame(cfg);
};
$('start').onclick=()=>onlinePick?window.Online.find():startGame({...settings,versus:twoPlayers});
$('stick').addEventListener('pointerdown',e=>{if(!g||g.paused)return;capture($('stick'),e);pad.id=e.pointerId;stick(e)});$('stick').addEventListener('pointermove',e=>{if(pad.id===null&&e.buttons&&g&&!g.paused)pad.id=e.pointerId;if(e.pointerId===pad.id)stick(e)});function stick(e){const r=$('stick').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,m=hypot(x,y),range=r.width*.34;pad.x=m<5?0:x/Math.max(range,m);pad.y=m<5?0:y/Math.max(range,m);$('knob').style.transform='translate('+pad.x*range+'px,'+pad.y*range+'px)'}for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('stick').addEventListener(ev,e=>{if(e.pointerId===pad.id){pad={x:0,y:0,id:null};$('knob').style.transform='none'}});
// Independent pointer captures let both thumbs steer at once. Returning
// through the dead zone arms the next gesture without lifting the thumb.
const wheel=$('skills'),cap=$('skillKnob');
let thumb=null;
function releaseWheel(){thumb=null;cap.style.transform='none'}
releasePointers.push(releaseWheel);
function onWheel(e){
 if(thumb!==e.pointerId)return;
 const r=wheel.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 const d=hypot(x,y),range=r.width*.34,k=range/Math.max(range,d);
 cap.style.transform='translate('+x*k+'px,'+y*k+'px)';
 sampleStick('touch',x/range,y/range);
}
wheel.addEventListener('pointerdown',e=>{
 if(!g||g.done||g.paused||wheel.hidden||thumb!==null)return;
 capture(wheel,e);thumb=e.pointerId;onWheel(e);
});
wheel.addEventListener('pointermove',onWheel);
for(const ev of ['pointerup','pointercancel','lostpointercapture'])wheel.addEventListener(ev,e=>{
 if(thumb!==e.pointerId)return;
 if(ev==='pointerup')sampleStick('touch',0,0);else cancelStroke('touch');
 releaseWheel();
});
function actionButton(id,down,up,cancel=up,resume){const el=$(id);let pointer=null;releasePointers.push(()=>{pointer=null});
 if(resume)el.addEventListener('pointermove',e=>{if(e.buttons&&g&&!g.paused&&!g.done&&(pointer===null||pointer===e.pointerId)&&resume()){pointer=e.pointerId;el.classList.add('active')}});
 el.addEventListener('pointerdown',e=>{if(!g||g.paused||g.done||pointer!==null)return;capture(el,e);pointer=e.pointerId;el.classList.add('active');down()});for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,e=>{if(pointer!==e.pointerId)return;pointer=null;el.classList.remove('active');if(ev==='pointerup')up?.();else cancel?.()});el.addEventListener('click',e=>{if(e.detail===0&&g&&!g.paused&&!g.done){down();up?.()}})}
// The shooting thumb shapes the ball while the left thumb keeps aiming.
// The dead zone leaves ordinary presses and power shots unchanged.
function shapeShot(x,y){
 if(!g||!shotHeld||g.ball.owner!==g.charger||g.cfg.drill||g.juggle)return;
 // Small horizontal drift on a vertical swipe should never bend a lob.
 const h=Math.abs(x)>.26?clamp(x,-1,1):0,v=Math.abs(y)>.26?clamp(y,-1,1):0;
 g.strikeStyle=h||v?{x:h,y:v}:null;
}
let shotPointer=null;
$('shoot').addEventListener('pointerdown',e=>{
 if(!shotPointer)shotPointer={id:e.pointerId,x:e.clientX,y:e.clientY};
});
$('shoot').addEventListener('pointermove',e=>{
 if(shotPointer?.id===e.pointerId)shapeShot((e.clientX-shotPointer.x)/58,(e.clientY-shotPointer.y)/65);
});
releasePointers.push(()=>{shotPointer=null});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('shoot').addEventListener(event,e=>{
 if(shotPointer?.id===e.pointerId)shotPointer=null;
});
function charge(){
 if(g)g.tapPass=null;
 if(g?.lastPlay)return;
 if(g&&(g.out||g.strike?.id===g.active))return;
if(!g||g.paused||g.done||g.restart>0||g.cinematic)return;const p=getActive(),b=g.ball;
 if(g.deadBall){if(!g.deadBall.team)chooseKick(true);return}
 if(g.throwIn){if(!g.throwIn.team)chooseThrow(false);return}
 if(keeperPlay(true))return;
 g.strikeStyle=null;takeKickoff();
 if(b.delivery?.kind==='bank'&&b.delivery.from===p.id){
  const d=b.delivery;
  if(!d.direct){
   prepareDirect(p,d);
   d.direct.timed=d.banks===1&&g.elapsed-d.bounced<=.18;
   notify(d.direct.timed?'PERFEKT!':'DIREKT!',.42);
  }
  return;
 }
 const air=inFlight();
 if(air){if(air.self)timeFinish(air);else requestFinish('auto');return}
 if(g.juggle&&b.z>=21){shotAction();return}
 if(g.chain)g.chain.queued=null;
 const incoming=passToMe();
 if(incoming){shotHeld=true;hold=0;g.charger=p.id;g.aimAngle=null;return}
 g.pending=null;
 if(resting())return;
 if(g.cfg.drill==='tricks')return;
 if(g.cfg.drill==='tackle'||(b.owner!==p.id&&!(b.owner===null&&groundReach(b)&&dist(b,p)<28))){slide(p);return}
 shotHeld=true;hold=0;g.charger=p.id;
 g.aimAngle=hypot(pad.x,pad.y,device.x,device.y)>.12?null:atan2(p.dy,p.dx)}
function fire(){if(!shotHeld)return;shotHeld=false;
 if(g&&g.charger===g.active&&passToMe()){
  prepareDirect(getActive(),passToMe());hold=0;g.aimAngle=null;return;
 }
 if(g&&g.charger===g.active&&(g.ball.owner===g.active||(g.ball.owner===null&&groundReach(g.ball)&&dist(g.ball,getActive())<28)))shotAction();
 hold=0;g.strikeStyle=g.aimAngle=null}function cancelShot(){shotHeld=false;hold=0;if(g)g.strikeStyle=g.aimAngle=null}actionButton('shoot',charge,fire,cancelShot);actionButton('pass',passDown,passUp,()=>{if(g)g.passHold=null});actionButton('trick',trickAction);function sprintDown(){
 if(!g||g.paused||g.done||g.lastPlay||g.out||g.cinematic||g.restart>0)return;
 if(inFlight()){requestFinish('plunge');return}
 sprint=true;
 const p=getActive(),at=g.elapsed;
 if(g.cfg.drill||g.deadBall||g.throwIn||g.ball.owner!==p.id||g.strike||shotHeld||p.stun||p.slide||p.feint||p.energy<.28)return;
 const prior=g.sprintTap;
 g.sprintTap={at,id:p.id};
 if(!prior||prior.id!==p.id||at-prior.at>.32||at-prior.at<.045||p.received>prior.at)return;
 g.sprintTap=null;
 // A long push takes the ball out of possession. Both players race
 // for the next touch. It can go out over either line.
 let [dx,dy]=controls();
 if(hypot(dx,dy)<.12){dx=p.dx;dy=p.dy}
 const [x,y]=vec(dx,dy);
 const pace=speed(p)*1.32+FIELDS[g.cfg.field].roll*.21;
 release(p,x,y,pace,false,'push',23);
 Object.assign(g.ball.delivery,{to:p.id,target:{x:p.x+x*156,y:p.y+y*156},launch:[x,y]});
 g.ball.lock=.19;p.energy-=.16;p.touch=null;
 pose(p,'push',.31,x,y);sfx('lift');notify('VORGELEGT!',.54);
}
// A goal or a restart clears the input, and during it a press counts for nothing.
// A thumb that stays on SPRINT takes over again, like the one on the stick.
const sprintOn=()=>!sprint&&!(g.cinematic||g.out||g.deadBall||g.throwIn||g.awaitKick||g.lastPlay||g.restart>0||inFlight())&&(sprint=true);
actionButton('sprint',sprintDown,()=>sprint=false,undefined,sprintOn);
window.addEventListener('keydown',e=>{
 if(g?.brief&&!g.paused&&!['Escape','p','P'].includes(e.key)){closeBrief();if(['Enter'].includes(e.key)){e.preventDefault();return}}
 if(!g)return;
 if(g.cfg.drill==='tricks'&&!g.paused&&!g.done&&!e.repeat){
  const gesture={i:[0,-1],j:[-1,0],l:[1,0],k:[0,1]}[e.key.toLowerCase()];
  if(gesture){sampleStick('pad',...gesture);sampleStick('pad',0,0);return}
  if(e.key.toLowerCase()==='r'){for(const pair of [[-1,0],[0,-1],[1,0],[0,0]])sampleStick('pad',...pair);return}
 }
if(g.cfg.versus&&!g.paused&&!g.done&&duoKey(e,true))return;
const k=e.key.toLowerCase();if((g.done||g.paused)&&k===' ')return;if([' ','arrowleft','arrowup','arrowright','arrowdown','w','a','s','d','x','c','shift','p','escape'].includes(k))e.preventDefault();else return;if(e.repeat)return;if(k==='p'||k==='escape'){pauseGame();return}if(g.paused||g.done)return;if(g.cfg.versus)return;keys[k]=true;if(k==='shift')sprintDown();if(k===' ')charge();if(k==='x')passDown();if(k==='c')trickAction()});window.addEventListener('keyup',e=>{if(!g)return;if(g.cfg.versus){duoKey(e,false);return}const k=e.key.toLowerCase();keys[k]=false;if(k==='shift')sprint=false;if(k==='x')passUp();if(k===' ')fire()});window.addEventListener('blur',()=>{if(g&&!g.cfg.online&&!g.paused&&!g.done)pauseGame()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&g&&!g.cfg.online&&!g.paused&&!g.done)pauseGame()});
window.addEventListener('aschelanguage',()=>{renderSetup();goalsTeaser();if(!$('goals').hidden)renderGoals();
 if($('play').dataset.step==='tour')tourBoard();
 if($('play').dataset.step==='town'){townStats();$('townPanel').hidden=true}
 const active=document.querySelector?.('.screen:not([hidden])');if(g)cameraLabel();if(active?.id==='training')renderTraining();if(active?.id==='career')renderCareer();if(active?.id==='team')renderPlayer();window.NativeStore?.refresh();window.Legal?.refresh();refreshSound()});
$('quality').value=window.Arena3D?.quality||'auto';
$('quality').onchange=()=>window.Arena3D?.setQuality($('quality').value);
// A switch shows its name on the left and its state on the right.
function showSwitch(id,name,on){
 const b=$(id);if(!b)return;
 b.innerHTML='<span>'+tr(name)+'</span> <b>'+tr(on?'Ein':'Aus')+'</b>';
 b.setAttribute?.('aria-pressed',String(!!on));
}
function refreshSound(){showSwitch('musicToggle','Menümusik',window.SFX?.music);showSwitch('soundToggle','Ton',window.SFX?.enabled)}
$('musicToggle').onclick=()=>{window.SFX?.setMusic(!window.SFX.music);refreshSound()};
{
 const el=$('hapticToggle'),show=()=>{el.hidden=!window.Haptics?.available;showSwitch('hapticToggle','Vibration',window.Haptics?.enabled)};
 el.onclick=()=>{window.Haptics?.set(!window.Haptics.enabled);show()};show();
 document.addEventListener('deviceready',show,false);window.addEventListener('aschelanguage',show);
}
if($('soundToggle')){$('soundToggle').onclick=()=>{window.SFX?.set(!window.SFX?.enabled);refreshSound()};refreshSound()}
function readable(data){
 if(typeof data!=='string')return false;
 try{return !!JSON.parse(data).career&&!!readSave(data)}catch{return false}
}
// A controller also works in the menus: stick or cross moves the frame, A
// chooses, B goes back, Start resumes. It polls only while one is connected.
const menuPad={buttons:[],dir:null,wait:0,timer:0};
function padTargets(){
 const root=scene?$('storyBox'):g?($('overlay').hidden?$('match'):$('overlay')):
  !$('townPanel').hidden&&$('play').dataset.step==='town'?$('townPanel'):$('app');
 return [...root.querySelectorAll('button,select,summary,input,a[href]')].filter(el=>!el.disabled&&el.getClientRects().length&&(el.tagName==='SUMMARY'||!el.closest('details:not([open])'))&&getComputedStyle(el).visibility!=='hidden'&&(!g||!$('overlay').hidden||el.id==='skipGoal'||el.id==='finalWhistle'));
}
function padMove(dx,dy){
 const list=padTargets(),from=document.activeElement;if(!list.length)return;
 let best=list[0],score=Infinity;
 if(list.includes(from)){
  best=from;const a=from.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;
  for(const el of list){
   if(el===from)continue;
   const b=el.getBoundingClientRect(),x=b.left+b.width/2-ax,y=b.top+b.height/2-ay,ahead=x*dx+y*dy;
   // Compare edges sideways, so that a wide button is close to all above it.
   const side=dy?Math.max(0,b.left-a.right,a.left-b.right)+Math.abs(x)*.15:Math.max(0,b.top-a.bottom,a.top-b.bottom)*2+Math.abs(y)*.6;
   if(ahead>4&&ahead+side*2<score){score=ahead+side*2;best=el}
  }
 }
 document.body.classList.add('pad-used');best.focus({preventScroll:true});best.scrollIntoView({block:'nearest'});
}
function padChoose(){
 const el=document.activeElement;
 if(!padTargets().includes(el)){padMove(0,0);return}
 if(el.tagName==='SELECT'){el.selectedIndex=(el.selectedIndex+1)%el.options.length;el.dispatchEvent(new Event('change'))}else el.click();
}
function menuPoll(now=performance.now()){
 let pad=null;try{pad=Array.from(navigator.getGamepads()).find(p=>p&&p.mapping==='standard')}catch{}
 if(!pad){clearInterval(menuPad.timer);menuPad.timer=0;return}
 const down=pad.buttons.map(b=>b.pressed),old=menuPad.buttons,hit=i=>down[i]&&!old[i];menuPad.buttons=down;
 if(g&&!g.paused&&!g.done)return;
 padHeld=down.slice();
 const x=pad.axes[0]||0,y=pad.axes[1]||0;
 const dir=down[12]||y<-.55?'0,-1':down[13]||y>.55?'0,1':down[14]||x<-.55?'-1,0':down[15]||x>.55?'1,0':null;
 if(dir&&(dir!==menuPad.dir||now>=menuPad.wait)){menuPad.wait=now+(dir===menuPad.dir?130:380);padMove(...dir.split(',').map(Number))}
 menuPad.dir=dir;
 if(hit(0))padChoose();
 else if(hit(1))goBack();
 else if(hit(9)&&g?.paused)pauseGame();
}
window.addEventListener('gamepadconnected',()=>{if(!menuPad.timer)menuPad.timer=setInterval(menuPoll,50)});
// One step back for the Android button. False means: leave the app.
function goBack(){
 if(g){if(whistleDone())return true;if(g.done&&!g.gallery)endGame();else pauseGame();return true}
 if(!$('legal').hidden){$('legalBack').onclick();return true}
 if(!$('settings').hidden){closeSettings();return true}
 if(!$('goals').hidden){page('play');return true}
 if($('play').hidden){page('play');return true}
 const step=$('play').dataset.step;
 if(step==='town'&&(scene||!$('townPanel').hidden||$('neighbourhood').classList.contains('in-course'))){enterTown();return true}
 if(!step||step==='home')return false;
 if(step==='tour'){leaveTour();return true}
 quickStep(step==='setup'?'pick':'home');return true;
}
window.AppPlatform={isNative:nativeMode,isFull,readable,back:goBack,restoreBackup(data){if(hadLocal||g||!readable(data))return false;try{localStorage.setItem(SAVE,data);state=load();settings=state.settings;for(const [k,v] of Object.entries(allowed))if(!v.includes(settings[k]))settings[k]=defaults().settings[k];initLeague();hadLocal=true;save();for(const [id,k] of [['club','club'],['weather','weather'],['signature','signature'],['difficulty','difficulty'],['duration','seconds'],['tempo','tempo'],['controlsMode','control'],['switching','switching'],['tactic','tactic'],['formation','formation'],['lineRule','line']])$(id).value=settings[k];showSettings();renderSetup();goalsTeaser();return true}catch{return false}},grant(){state.nativeFull=true;save();renderSetup();},refresh:renderSetup,openFull(){page('full')},save};
 // Headless instrumentation for reproducible simulation and QA. No network or purchase capability.
window.AscheplatzQA={placeTeams(){if(g?.cinematic?.walk)walkEnd(g.cinematic);if(g)g.cinematic=null},get game(){return g},get state(){return state},step,scoreGoal,startGame,endGame,slide,bump,release,give,finish,leagueResult,rank,render,setupDrill,checkDrill,shotAction,passAction,trickAction,pauseGame};

