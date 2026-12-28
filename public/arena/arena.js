(function(){
'use strict';
const $=id=>document.getElementById(id);
const IDS='ABCDEFGHIJKL'.split(''),GROUPS=[IDS.slice(0,6),IDS.slice(6)];
const NICK=['Miftha & Ijjaz','Amjad & Muhaz','Fahim & Riyazul','Anaam & Shaji','Shazwin & Shifan','Thirani & Thiviyan','Ateeq & Asfer','Ishrath & Fahad','Aslam & Manasan','Shamique & Zayan','Nuzair & Asmil','Vijan & Naleef'];
const ROSTER=[['Mohideen Miftha','Ijjaz Maharoof'],['Amjad Siddique','Muhaz Mukthar'],['Fahim Fawnoon','Riyazul Muhammed'],['Anaam Nilar','Shaji'],['Shazwin','Shifan Samsudeen'],['Thirani Minupama','Thiviyan Sundaralingam'],['Ateeq Aslam','Asfer Aslam'],['Ishrath Raji','Tuan Fahad Azeez'],['Aslam Ziyad','Manasan Siva'],['Shamique Farook','Ahmed Zayan'],['Nuzair Niyas','Asmil'],['Vijan Pathirage','Naleef Salih']];
/* character art, in the roster PDF's order: [full body, head] */
const ART=[
 ["/arena/players/00-full.jpg","/arena/players/00-head.jpg"],
 ["/arena/players/01-full.jpg","/arena/players/01-head.jpg"],
 ["/arena/players/02-full.jpg","/arena/players/02-head.jpg"],
 ["/arena/players/03-full.jpg","/arena/players/03-head.jpg"],
 ["/arena/players/04-full.jpg","/arena/players/04-head.jpg"],
 ["/arena/players/05-full.jpg","/arena/players/05-head.jpg"],
 ["/arena/players/06-full.jpg","/arena/players/06-head.jpg"],
 ["/arena/players/07-full.jpg","/arena/players/07-head.jpg"],
 ["/arena/players/08-full.jpg","/arena/players/08-head.jpg"],
 ["/arena/players/09-full.jpg","/arena/players/09-head.jpg"],
 ["/arena/players/10-full.jpg","/arena/players/10-head.jpg"],
 ["/arena/players/11-full.jpg","/arena/players/11-head.jpg"],
 ["/arena/players/12-full.jpg","/arena/players/12-head.jpg"],
 ["/arena/players/13-full.jpg","/arena/players/13-head.jpg"],
 ["/arena/players/14-full.jpg","/arena/players/14-head.jpg"],
 ["/arena/players/15-full.jpg","/arena/players/15-head.jpg"],
 ["/arena/players/16-full.jpg","/arena/players/16-head.jpg"],
 ["/arena/players/17-full.jpg","/arena/players/17-head.jpg"],
 ["/arena/players/18-full.jpg","/arena/players/18-head.jpg"],
 ["/arena/players/19-full.jpg","/arena/players/19-head.jpg"],
 ["/arena/players/20-full.jpg","/arena/players/20-head.jpg"],
 ["/arena/players/21-full.jpg","/arena/players/21-head.jpg"],
 ["/arena/players/22-full.jpg","/arena/players/22-head.jpg"],
 ["/arena/players/23-full.jpg","/arena/players/23-head.jpg"]],PIC=[[7,1],[0,4],[12,11],[14,22],[21,2],[17,16],[9,13],[8,20],[6,10],[3,15],[19,23],[5,18]];
const COL=['#ffc43d','#ff8a2a','#ff6f97','#d08bff','#7ba6ff','#3fd0ee','#3fe0ac','#aaea4f','#ffe66b','#ffab99','#c3b4ff','#fff6ef'];
const groupOf=i=>i<6?1:2;
const mod=(n,m=12)=>((n%m)+m)%m,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let toastT;function toast(m){$('toast').textContent=m;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,4200)}

/* ---------- data ---------- */
const blank=()=>({nick:'',toss:0,players:[{n:'',p:''},{n:'',p:''}]});
function cleanTeam(d){const t=blank();if(!d)return t;t.nick=String(d.nick||'').slice(0,22);t.toss=+d.toss||0;(d.players||[]).slice(0,2).forEach((p,k)=>{t.players[k]={n:String(p&&p.n||'').slice(0,24),p:String(p&&p.p||'')}});return t}
const hosted=!!(window.claude&&window.claude.use);
let teams=IDS.map(blank),canWrite=!hosted,db=null,assets=null;
const KEY='ph12v2:base';
function loadLocal(){
 let s=null;try{s=JSON.parse(localStorage.getItem(KEY))||s;
  if(!s){const old=JSON.parse(localStorage.getItem('ph12:base'));if(old&&old.length===12)s={teams:old.map(p=>({players:p}))}}}catch(e){}
 if(s){teams=IDS.map((_,i)=>cleanTeam(s.teams&&s.teams[i]));}
}
function saveLocal(){try{localStorage.setItem(KEY,JSON.stringify({teams}))}catch(e){toast('This browser is out of storage. Your last change was not saved.')}}
const queue={};
function write(path,fn){queue[path]=(queue[path]||Promise.resolve()).then(fn).catch(e=>toast(e&&e.code==='not_granted'?'Only the organiser can change this.':'That did not save. Check your connection and try again.'))}
function putTeam(i){if(!hosted)return saveLocal();if(db)write('teams/'+IDS[i],()=>db.doc('teams/'+IDS[i]).set(JSON.parse(JSON.stringify(teams[i]))))}
async function connect(){
 const [d,u,a]=await Promise.all([window.claude.use('db'),window.claude.use('user'),window.claude.use('assets')]);
 assets=a;
 if(!d){toast('Team names and photos are not available in this view. Sign in to Claude to see them.');return}
 let edit=false;try{edit=!!(u&&await u.canEdit())}catch(e){}
 d.collection('teams').onSnapshot(s=>{const n=IDS.map(blank);s.docs.forEach(x=>{const i=IDS.indexOf(x.id);if(i>=0)n[i]=cleanTeam(x.data())});teams=n;db=d;canWrite=edit;refresh()},()=>toast('Updates stopped. Reload the page to reconnect.'));
}
const nickOf=i=>teams[i].nick||NICK[i];
const nameOf=(i,k)=>teams[i].players[k].n||ROSTER[i][k];
const names=i=>nameOf(i,0)+' and '+nameOf(i,1);
function src(p){return p.startsWith('data:image/')?p:/^[A-Za-z0-9_-]+$/.test(p)?'/_blob/'+p:''}
function face(i,k,head){const own=src(teams[i].players[k].p),u=own||ART[PIC[i][k]][head?1:0];
 return u?'<img src="'+(own?esc(own):u)+'" alt="'+esc(nameOf(i,k))+'">':'<svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="50" cy="50" r="21" fill="'+(k?'#fff6ef':COL[i])+'"/><path d="M10 125c0-34 17-48 40-48s40 14 40 48z" fill="'+(k?'#fff6ef':COL[i])+'"/></svg>'}

/* ---------- fixtures, table, playoffs ---------- */
const LIST=[];
const SLOTS=[["AF","BE","CD","AE","FD","BC","AD","EC","FB","AC","DB","EF","AB","CF","DE"],["GL","HK","IJ","GK","LJ","HI","GJ","KI","LH","GI","JH","KL","GH","IL","JK"]];
const clock=m=>((9+Math.floor(m/60))%12+1)+':'+String(m%60).padStart(2,'0');
for(let k=0;k<15;k++)SLOTS.forEach((g,gi)=>{const a=IDS.indexOf(g[k][0]),b=IDS.indexOf(g[k][1]);
 LIST.push({id:'g-'+IDS[a]+'-'+IDS[b],a,b,no:2*k+gi+1,round:k+1,time:clock(12*k),court:gi+1,label:'Match '+(2*k+gi+1)+', Group '+(gi+1)+', round '+(k+1)})});
function playoffs(){
 const f=(id,no,time,court,label,pa,pb)=>({id,no,time,court,label,a:null,b:null,pa,pb});
 return[f('q1',31,'1:04',1,'Qualifier 1','Group 1 winner','Group 2 winner'),f('el',32,'1:04',2,'Eliminator','Group 1 runner-up','Group 2 runner-up'),f('q2',33,'1:20',1,'Qualifier 2','Loser of Qualifier 1','Winner of Eliminator'),f('final',34,'1:36',1,'Final','Winner of Qualifier 1','Winner of Qualifier 2')];
}
const allMatches=()=>LIST.concat(playoffs()); /* match-number order */

/* ---------- sound ---------- */
let sound=true,ac;
function cue(f1,f2,len=.2){if(!sound)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.connect(g);g.connect(ac.destination);o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+len*.7);g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.start(t);o.stop(t+len+.02)}catch(e){}}
function flash(){const f=$('flash');f.classList.remove('go');f.offsetWidth;f.classList.add('go')}

/* ---------- scene ---------- */
const stage=$('stage'),cb=$('back').getContext('2d'),cs=$('sun').getContext('2d');
const inner=i=>'<span class="in"><span class="face">'+face(i,0,1)+'</span><span class="face">'+face(i,1,1)+'</span></span><em>'+IDS[i]+'</em>';
const discs=IDS.map((id,i)=>{const d=document.createElement('button');d.className='disc';d.style.setProperty('--c',COL[i]);d.setAttribute('aria-label','Open team '+id);d.onclick=e=>{if(e.detail===0)openTeam(i)};d.dataset.i=i;stage.appendChild(d);return d});
const painted=[];
function paint(){discs.forEach((d,i)=>{const h=inner(i);if(painted[i]!==h){d.innerHTML=h;painted[i]=h}})}
GROUPS.forEach((g,gi)=>{const row=document.createElement('div');row.className='grp';row.setAttribute('aria-label','Group '+(gi+1));g.forEach(id=>{const i=IDS.indexOf(id),b=document.createElement('button');b.textContent=id;b.dataset.i=i;b.style.setProperty('--c',COL[i]);b.setAttribute('aria-label','Open team '+id+', group '+(gi+1));b.onclick=()=>openTeam(i);row.appendChild(b)});$('picks').appendChild(row)});
const DEF=.46,LIM=Math.PI/3,STEP=Math.PI/6;
let W,H,cx,cy,R,D,S,rot=0,rotT=0,vel=0,tilt=DEF,tiltT=DEF,spin=!reduce,drag=null,intro=1,t=0,front=-1,sel=-1,speed=1;
function fit(c,ctx){const r=Math.min(2,devicePixelRatio||1);c.width=innerWidth*r;c.height=innerHeight*r;ctx.setTransform(r,0,0,r,0,0)}
function resize(){W=innerWidth;H=innerHeight;fit($('back'),cb);fit($('sun'),cs);
 cx=W/2;cy=H*(W<720?.44:.45);R=Math.min(W*.39,H*.41,520);D=clamp(Math.min(W*.2,H*.16),54,142);S=clamp(Math.min(W*.19,H*.13),46,146);
 discs.forEach(d=>{d.style.width=d.style.height=D+'px';d.style.setProperty('--d',D+'px')})}
addEventListener('resize',resize);resize();
function proj(x,y,z){const y2=y*Math.cos(tilt)+z*Math.sin(tilt),z2=z*Math.cos(tilt)-y*Math.sin(tilt),k=R*4.5/Math.max(R,R*4.5-z2),m=1-.3*clamp((Math.abs(tilt)-DEF)/(LIM-DEF),0,1)*(W>H?1:0);return{x:cx+x*k*m,y:cy+y2*k*m,z:z2,k:k*(.4+.6*m)}}
function path(c,pts){c.beginPath();pts.forEach((p,i)=>{const q=proj(p[0]*R,p[1]*R,p[2]*R);i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)})}
function court(){
 const w=1.2,l=1.75,k=l*7/22,y=.42,quad=(a,b,c,d)=>path(cb,[[a,y,c],[b,y,c],[b,y,d],[a,y,d],[a,y,c]]);
 quad(-w,w,-l,l);cb.fillStyle='rgba(40,0,10,.34)';cb.fill();cb.strokeStyle='rgba(255,246,239,.6)';cb.lineWidth=2;cb.stroke();
 quad(-w,w,-k,k);cb.fillStyle='rgba(255,196,61,.13)';cb.fill();cb.stroke();
 [[-l,-k],[k,l]].forEach(([a,b])=>{path(cb,[[0,y,a],[0,y,b]]);cb.stroke()});
 const h=.2,n=w*1.08;cb.strokeStyle='rgba(255,246,239,.22)';cb.lineWidth=1;
 for(let x=-n;x<=n+.001;x+=n/14){path(cb,[[x,y,0],[x,y-h,0]]);cb.stroke()}
 for(let j=1;j<4;j++){path(cb,[[-n,y-h*j/4,0],[n,y-h*j/4,0]]);cb.stroke()}
 cb.strokeStyle='#fff6ef';cb.lineWidth=3;path(cb,[[-n,y-h,0],[n,y-h,0]]);cb.stroke();
}
const holes=[...Array(34)].map((_,i)=>{const y=1-2*(i+.5)/34,r=Math.sqrt(1-y*y),a=i*2.39996;return[r*Math.cos(a),y,r*Math.sin(a)]});
const bits=[...Array(60)].map(()=>({a:Math.random()*6.283,r:1.25+Math.random()*1.5,y:(Math.random()-.5)*1.5,s:.6+Math.random()*1.8,v:.15+Math.random()*.4}));
function glow(c,x,y,r0,r1,stops){const g=c.createRadialGradient(x,y,r0,x,y,r1);stops.forEach(s=>g.addColorStop(s[0],s[1]));c.fillStyle=g;c.beginPath();c.arc(x,y,r1,0,6.2832);c.fill()}
function ball(c,x,y,s,a,tx){
 const g=c.createRadialGradient(x-s*.35,y-s*.38,s*.05,x,y,s);g.addColorStop(0,'#fffdf2');g.addColorStop(.35,'#ffe27a');g.addColorStop(.72,'#ffa01f');g.addColorStop(1,'#f4540c');
 c.fillStyle=g;c.beginPath();c.arc(x,y,s,0,6.2832);c.fill();
 const ca=Math.cos(a),sa=Math.sin(a),cT=Math.cos(tx),sT=Math.sin(tx);
 holes.forEach(([px,py,pz])=>{const x1=px*ca+pz*sa,z1=pz*ca-px*sa,y2=py*cT+z1*sT,z2=z1*cT-py*sT;if(z2<.12)return;
  c.save();c.translate(x+x1*s,y+y2*s);c.rotate(Math.atan2(y2,x1));c.fillStyle='rgba(196,44,0,'+(.3+.55*z2)+')';c.beginPath();c.ellipse(0,0,s*.105*z2,s*.105,0,0,6.2832);c.fill();c.strokeStyle='rgba(255,240,190,'+(.55*z2)+')';c.lineWidth=1.5;c.stroke();c.restore()});
}
function drawBits(f){const c=f?cs:cb;bits.forEach(b=>{const a=b.a+t*b.v,p=proj(Math.sin(a)*b.r*S,b.y*S,Math.cos(a)*b.r*S);if((p.z>0)!==f)return;c.fillStyle='rgba(255,222,160,'+(f?.85:.5)+')';c.beginPath();c.arc(p.x,p.y,b.s*p.k,0,6.2832);c.fill()})}
function draw(){
 cb.clearRect(0,0,W,H);court();
 glow(cb,cx,cy,0,S*3.4,[[0,'rgba(255,236,190,.7)'],[.2,'rgba(255,150,60,.4)'],[.5,'rgba(255,60,30,.14)'],[1,'rgba(255,40,20,0)']]);
 for(let i=0;i<3;i++){const p=reduce?(i+1)/4:(t*.22+i/3)%1;cb.strokeStyle='rgba(255,214,150,'+(.55*(1-p))+')';cb.lineWidth=1+2.5*(1-p);cb.beginPath();cb.arc(cx,cy,S*(1+p*1.7),0,6.2832);cb.stroke()}
 cb.strokeStyle='rgba(255,246,239,.3)';cb.lineWidth=2;path(cb,[...Array(97)].map((_,i)=>[Math.sin(i/96*6.2832)*intro,0,Math.cos(i/96*6.2832)*intro]));cb.stroke();
 drawBits(false);
 cs.clearRect(0,0,W,H);const s=S*(reduce?1:1+Math.sin(t*1.8)*.025);
 glow(cs,cx,cy,s*.9,s*1.45,[[0,'rgba(255,200,90,.7)'],[1,'rgba(255,120,30,0)']]);
 ball(cs,cx,cy,s,t*.35-rot*.6,tilt*.6+.25);drawBits(true);
}
function setFront(i){front=i;$('now').innerHTML='<b>'+esc(nickOf(i))+'</b>'+esc(names(i));$('picks').querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',+b.dataset.i===i))}
let last=performance.now();
function tick(now){
 requestAnimationFrame(tick);
 const dt=Math.min(.05,(now-last)/1000);last=now;
 const paused=!!document.querySelector('.sheet.open')||!$('intro').hidden;
 speed+=((paused||!spin?0:1)-speed)*Math.min(1,dt*4);
 if(!reduce)t+=dt*(paused?.3:1);
 if($('intro').hidden)intro+=(1-intro)*Math.min(1,dt*2.4);
 if(!drag){rotT+=vel*dt+.16*speed*dt;vel*=Math.pow(.08,dt);tiltT+=(clamp(tiltT,-LIM,LIM)-tiltT)*Math.min(1,dt*9)}
 const l=1-Math.pow(.0005,dt);rot+=(rotT-rot)*l;tilt+=(tiltT-tilt)*(drag?l:Math.min(1,dt*5));tilt=clamp(tilt,-LIM,LIM);
 if($('vs').classList.contains('open'))return;
 draw();
 let best=0,bz=-2;
 discs.forEach((d,i)=>{const a=i*STEP+rot-(1-intro)*3,p=proj(Math.sin(a)*R*intro,0,Math.cos(a)*R*intro),depth=(Math.cos(a)+1)/2,k=p.k*(.82+.18*depth)*(.2+.8*intro);
  d.style.transform='translate3d('+(p.x-D/2)+'px,'+(p.y-D/2)+'px,0) scale('+k+')';
  d.style.zIndex=Math.round(1000+p.z+(p.z>=0?1:-1));d.style.opacity=.55+.45*depth;
  d.style.boxShadow='0 10px 30px rgba(40,0,0,.5),0 0 '+Math.round(8+26*depth)+'px '+COL[i]+(depth>.6?'aa':'44');
  if(Math.cos(a)>bz){bz=Math.cos(a);best=i}});
 if(best!==front)setFront(best);
}

/* drag, momentum, tilt, tap */
stage.addEventListener('pointerdown',e=>{const d=e.target.closest('.disc');drag={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,lt:performance.now(),r:rotT,ti:tiltT,hit:d?+d.dataset.i:-1,moved:false};vel=0;stage.setPointerCapture(e.pointerId);stage.classList.add('drag')});
stage.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<8)return;drag.moved=true;
 const per=2.6/Math.max(360,W),now=performance.now();rotT=drag.r+dx*per;vel=clamp((e.clientX-drag.lx)*per/Math.max(.008,(now-drag.lt)/1000),-5,5);drag.lx=e.clientX;drag.lt=now;
 let v=drag.ti+dy*.006;if(Math.abs(v)>LIM)v=Math.sign(v)*(LIM+(Math.abs(v)-LIM)*.25);tiltT=v});
const up=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;stage.classList.remove('drag');if(performance.now()-d.lt>90)vel=0;if(!d.moved&&d.hit>=0&&e.type==='pointerup')openTeam(d.hit)};
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
stage.addEventListener('wheel',e=>{e.preventDefault();tiltT=clamp(tiltT+e.deltaY*.0016,-LIM,LIM)},{passive:false});

/* ---------- team view ---------- */
let openedAt=0,back=null,pick=null;
const screens={'#handbook':{title:'Handbook',open:()=>openBook()},'#teams':{title:'Who’s who',open:()=>openWho()}};
function fillTeam(){
 const i=sel;if(i<0)return;const g=groupOf(i)-1;
 $('team').style.setProperty('--c',COL[i]);
 $('hero').innerHTML='<div class="disc" style="--d:var(--d);--c:'+COL[i]+'">'+inner(i)+'</div>';
 $('tn').textContent='Team '+IDS[i];$('nick').value=nickOf(i);$('nick').readOnly=!canWrite;
 $('tg').textContent='Group '+(g+1)+'. Top two qualify.';
 const photoOk=canWrite&&(!hosted||assets);
 $('cardL').innerHTML='<div class="duo">'+[0,1].map(k=>'<div class="player"><button class="face" data-k="'+k+'" '+(photoOk?'':'disabled')+' aria-label="Change photo of '+esc(nameOf(i,k))+'">'+face(i,k)+'</button>'+'<label><b>Player '+(k+1)+'</b><textarea data-k="'+k+'" rows="2" maxlength="24" placeholder="'+esc(ROSTER[i][k])+'" '+(canWrite?'':'readonly')+'>'+esc(nameOf(i,k))+'</textarea></label></div>').join('')+'</div>';
 $('cardR').innerHTML='<h3>Who they face</h3>'+LIST.filter(M=>M.a===i||M.b===i).map(M=>{const o=M.a===i?M.b:M.a,res='Round '+M.round+', Ct '+M.court;
  return '<button class="opp" data-m="'+M.id+'" style="--c:'+COL[o]+'"><span class="pair"><span class="face">'+face(o,0,1)+'</span><span class="face">'+face(o,1,1)+'</span></span><span><b>'+esc(nickOf(o))+'</b><small>'+esc(names(o))+'</small></span><i>'+res+'</i></button>'}).join('');
}
function openTeam(i){
 const was=sel>=0;if(!was){back=document.activeElement;openedAt=performance.now()}
 if(was)discs[sel].classList.remove('sel');sel=i;vel=0;
 const want=-i*STEP;rotT=want+Math.round((rotT-want)/6.28318)*6.28318;
 fillTeam();discs[i].classList.add('sel');setFront(i);flash();
 if(!was){const from=discs[i].getBoundingClientRect(),el=$('team');el.scrollTop=0;el.classList.add('open');
  const h=$('hero');h.style.transition='none';h.style.transform='none';const to=h.getBoundingClientRect();
  h.style.transform='translate('+(from.left+from.width/2-to.left-to.width/2)+'px,'+(from.top+from.height/2-to.top-to.height/2)+'px) scale('+(from.width/to.width)+')';
  h.offsetWidth;h.style.transition='';h.style.transform='none';setTimeout(()=>$('team').querySelector('[data-close]').focus(),80)}
 cue(380,720);
}
function closeTeam(){if(sel<0)return;const d=discs[sel];sel=-1;d.classList.remove('sel');$('team').classList.remove('open');if(back&&back.focus)back.focus({preventScroll:true})}
function closeTop(){
 if($('vs').classList.contains('open'))$('vs').classList.remove('open','in');
 else if(sel>=0)closeTeam();
 else if(screens[location.hash])return goHome();
 else return;
 cue(520,280);
}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeTop);
$('team').addEventListener('click',e=>{if(performance.now()-openedAt<450)return;if(e.target===$('team')||['wrap','mid','bar'].some(c=>e.target.classList.contains(c)))closeTeam()});
$('prev').onclick=()=>openTeam(mod(sel-1));$('next').onclick=()=>openTeam(mod(sel+1));
$('cardR').onclick=e=>{const b=e.target.closest('.opp');if(b)openVs(b.dataset.m)};
$('cardL').onclick=e=>{const b=e.target.closest('button.face');if(b){pick={i:sel,k:+b.dataset.k};$('file').value='';$('file').click()}};
let typing;
function later(i){clearTimeout(typing&&typing.h);if(typing&&typing.i!==i)putTeam(typing.i);typing={i,h:setTimeout(()=>{typing=null;putTeam(i)},600)}}
$('cardL').addEventListener('input',e=>{if(!canWrite)return;teams[sel].players[+e.target.dataset.k].n=e.target.value;later(sel);setFront(sel)});
$('nick').addEventListener('input',e=>{if(!canWrite)return;teams[sel].nick=e.target.value;later(sel);setFront(sel)});
$('file').onchange=e=>{const f=e.target.files[0];if(!f||!pick)return;const url=URL.createObjectURL(f),im=new Image(),p=pick;
 im.onload=async()=>{const c=document.createElement('canvas');c.width=480;c.height=704;const s=Math.max(480/im.width,704/im.height),w=im.width*s,h=im.height*s;c.getContext('2d').drawImage(im,(480-w)/2,(704-h)*.25,w,h);URL.revokeObjectURL(url);
  try{let v;if(hosted){toast('Uploading photo');const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.84));v=(await assets.upload(blob)).id;$('toast').hidden=true}else v=c.toDataURL('image/jpeg',.82);
   teams[p.i].players[p.k].p=v;putTeam(p.i);refresh()}catch(err){toast('The photo did not upload. Try again.')}};
 im.onerror=()=>toast('That file could not be read as a picture. Choose a JPG or PNG.');im.src=url};

/* ---------- versus ---------- */
let vsId=null;
const sideHTML=(i,ph)=>i==null?'<div class="faces"><span class="face"></span><span class="face"></span></div><h3>To be decided</h3><p>'+esc(ph||'')+'</p>':'<div class="faces"><span class="face">'+face(i,0)+'</span><span class="face">'+face(i,1)+'</span></div><h3>'+esc(nickOf(i))+'</h3><p>Team '+IDS[i]+': '+esc(names(i))+'</p>';
function fillVs(){
 if(!vsId)return;const m=allMatches().find(x=>x.id===vsId),ca=m.a==null?'#8a5a60':COL[m.a],cbb=m.b==null?'#8a5a60':COL[m.b];
 $('vlabel').textContent=(m.id[0]==='g'?m.label:'Match '+m.no+', '+m.label)+', Court '+m.court;
 $('sa').style.setProperty('--c',ca);$('sb').style.setProperty('--c',cbb);$('sa').innerHTML=sideHTML(m.a,m.pa);$('sb').innerHTML=sideHTML(m.b,m.pb);
}
function openVs(id){vsId=id;const v=$('vs');v.classList.remove('in');fillVs();v.classList.add('open');v.scrollTop=0;v.offsetWidth;requestAnimationFrame(()=>v.classList.add('in'));setTimeout(()=>{if(v.classList.contains('open')){flash();cue(160,60,.45)}},480);cue(300,900,.35);setTimeout(()=>v.querySelector('[data-close]').focus(),60)}
const stepVs=d=>{const a=allMatches(),n=a.findIndex(x=>x.id===vsId);openVs(a[mod(n+d,a.length)].id)};
$('vPrev').onclick=()=>stepVs(-1);$('vNext').onclick=()=>stepVs(1);
/* ---------- who is who ---------- */
const nameTag=i=>'<span class="dot" style="--c:'+COL[i]+'"></span>'+esc(nickOf(i));
function fillWho(){
 $('who').innerHTML=GROUPS.map((g,gi)=>'<h3>Group '+(gi+1)+'</h3><div class="teams">'+g.map(x=>{const i=IDS.indexOf(x);
  return '<button class="tm" data-t="'+i+'" style="--c:'+COL[i]+'"><span class="tf"><span class="face">'+face(i,0,1)+'</span><span class="face">'+face(i,1,1)+'</span></span><span class="tn">Team '+x+'</span><b>'+esc(nickOf(i))+'</b><span>'+esc(names(i))+'</span><span class="pl">'+LIST.filter(m=>m.a===i||m.b===i).map(m=>{const o=m.a===i?m.b:m.a;return '<span><i>Round '+m.round+'</i><span>'+nameTag(o)+'</span><i>Court '+m.court+'</i></span>'}).join('')+'</span></button>'}).join('')+'</div>').join('');
}
function openWho(){fillWho();$('fix').classList.add('open');$('fix').scrollTop=0;setTimeout(()=>$('fix').querySelector('[data-close]').focus(),60)}
$('who').onclick=e=>{const b=e.target.closest('.tm');if(b)openTeam(+b.dataset.t)};

/* ---------- handbook ---------- */
function fillSchedule(){
 const cell=m=>'<button class="srow" data-m="'+m.id+'"><b>'+(m.no)+'</b> '+(m.a!=null&&m.b!=null?esc(nickOf(m.a))+' v '+esc(nickOf(m.b)):m.label)+'</button>';
 let h='<tr><th>Time</th><th>Court 1</th><th>Court 2</th></tr>';
 for(let k=0;k<15;k++)h+='<tr><td>'+LIST[2*k].time+'</td><td>'+cell(LIST[2*k])+'</td><td>'+cell(LIST[2*k+1])+'</td></tr>';
 const P=playoffs(),band=(t,x)=>'<tr class="q"><td>'+t+'</td><td colspan="2">'+x+'</td></tr>';
 h+=band('1:00','Group tables confirmed and playoff teams announced')+'<tr><td>1:04</td><td>'+cell(P[0])+'</td><td>'+cell(P[1])+'</td></tr><tr><td>1:20</td><td>'+cell(P[2])+'</td><td>Free</td></tr><tr><td>1:36</td><td>'+cell(P[3])+'</td><td>Free</td></tr>'+band('1:52','Prize giving; courts cleared by 2:00');
 $('sched').innerHTML=h;
}
function openBook(){fillSchedule();$('book').classList.add('open');$('book').scrollTop=0;setTimeout(()=>$('book').querySelector('[data-close]').focus(),60)}
$('book').addEventListener('click',e=>{const j=e.target.closest('[data-j]');if(j)return $(j.dataset.j).scrollIntoView({behavior:reduce?'auto':'smooth'});const s=e.target.closest('.srow');if(s)openVs(s.dataset.m)});

/* ---------- intro: the ball smashes in ---------- */
let introId,introTimers=[];
function endIntro(){const el=$('intro');if(el.hidden||el.style.opacity==='0')return;introTimers.forEach(clearTimeout);el.style.opacity=0;setTimeout(()=>{el.hidden=true;cancelAnimationFrame(introId);intro=0},450)}
function playIntro(){
 const el=$('intro'),c=$('ic'),x=c.getContext('2d');el.hidden=false;el.style.opacity=1;el.classList.remove('boom');fit(c,x);intro=0;
 const ox=W/2,oy=H*.44,r=Math.min(W,H)*.17,t0=performance.now();let hit=false;
 const shards=[...Array(90)].map(()=>{const a=Math.random()*6.283,v=200+Math.random()*900;return{vx:Math.cos(a)*v,vy:Math.sin(a)*v,s:4+Math.random()*16,a:Math.random()*6,c:['#ffc43d','#ff8a2a','#fff6ef','#2a0005'][Math.random()*4|0]}});
 cancelAnimationFrame(introId);
 (function f(n){const t=(n-t0)/1000;x.clearRect(0,0,W,H);
  if(t<.75){const q=t/.75,y=oy-(1-q*q)*H*.75;ball(x,ox+(1-q)*W*.35,y,r*(.4+.6*q),t*9,t*5)}
  else{if(!hit){hit=true;el.classList.add('boom');flash();cue(120,40,.6)}
   const u=t-.75;x.strokeStyle='rgba(255,214,150,'+Math.max(0,1-u)+')';x.lineWidth=8*Math.max(0,1-u);x.beginPath();x.arc(ox,oy,r+u*Math.max(W,H),0,6.2832);x.stroke();
   if(u<1.5)shards.forEach(s=>{x.save();x.translate(ox+s.vx*u,oy+s.vy*u+400*u*u);x.rotate(s.a+u*8);x.globalAlpha=Math.max(0,1-u/1.5);x.fillStyle=s.c;x.beginPath();x.moveTo(0,-s.s);x.lineTo(s.s,s.s*.6);x.lineTo(-s.s*.7,s.s);x.fill();x.restore()})}
  if(!el.hidden)introId=requestAnimationFrame(f)})(t0);
 introTimers=[setTimeout(endIntro,2700)];
}
$('intro').onclick=endIntro;$('bIntro').onclick=playIntro;

/* ---------- countdown, controls ---------- */
const START=Date.parse('2027-01-02T10:00:00+05:30');
function count(){const s=Math.floor((START-Date.now())/1000);
 $('count').textContent=s>0?'Starts in '+Math.floor(s/86400)+'d '+Math.floor(s%86400/3600)+'h '+Math.floor(s%3600/60)+'m '+s%60+'s':s>-14400?'Live now':'2 Jan 2027'}
function refresh(){
 paint();count();if(front>=0)setFront(front);
 const a=document.activeElement,busy=a&&/^(INPUT|TEXTAREA)$/.test(a.tagName);
 if(sel>=0&&!busy)fillTeam();
 if($('fix').classList.contains('open'))fillWho();
 if($('book').classList.contains('open'))fillSchedule();
 if($('vs').classList.contains('open')&&!busy)fillVs();
}
$('bSpin').textContent=spin?'Pause':'Play';
$('bSpin').onclick=()=>{spin=!spin;vel=0;$('bSpin').textContent=spin?'Pause':'Play'};
$('bSound').onclick=()=>{sound=!sound;$('bSound').textContent=sound?'Sound on':'Sound off'};
addEventListener('keydown',e=>{if(!$('intro').hidden)return endIntro();if(e.key==='Escape')return closeTop();if(/^(INPUT|TEXTAREA)$/.test(e.target.tagName)){if(e.key==='Enter'){e.preventDefault();e.target.blur()}return}
 const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
 if(d){e.preventDefault();$('vs').classList.contains('open')?stepVs(d):sel>=0?openTeam(mod(sel+d)):(rotT=(Math.round(rotT/STEP)-d)*STEP,vel=0)}
 else if(!document.querySelector('.sheet.open')&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();tiltT=clamp(tiltT+(e.key==='ArrowUp'?-.17:.17),-LIM,LIM)}});
if(!hosted)loadLocal();
refresh();setInterval(count,1000);requestAnimationFrame(tick);
/* ---------- menu: the address says which screen is open, so links, Back and Results all agree ---------- */
let shown='';
function showScreen(){
 const h=screens[location.hash]?location.hash:'';
 document.querySelectorAll('nav a').forEach(a=>{if(h&&a.hash===h)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.title=(h?screens[h].title+' | ':'')+'Pickle Hustlers';
 if(h===shown)return;
 $('vs').classList.remove('open','in');closeTeam();
 $('book').classList.remove('open');$('fix').classList.remove('open');
 shown=h;if(h){if(!$('intro').hidden)endIntro();screens[h].open()}
}
function goHome(){if(location.hash)history.pushState(null,'',location.pathname);cue(520,280);showScreen()}
addEventListener('popstate',showScreen);addEventListener('hashchange',showScreen);
$('bHome').onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();goHome()};
new ResizeObserver(()=>document.documentElement.style.setProperty('--head',document.querySelector('header').offsetHeight+'px')).observe(document.querySelector('header'));
showScreen();
/* The intro plays once per visit, not every time someone comes back from Results. */
let seen=false;try{seen=!!sessionStorage.getItem('ph:intro');sessionStorage.setItem('ph:intro','1')}catch(e){}
if(!shown&&!seen&&!reduce)playIntro();
if(hosted)connect();
})();
