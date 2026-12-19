'use strict';
const SIZE=600, EDGE=24, SPEED=192, LOOP=10, SAMPLE=1/30, ENERGY_DRAIN=5.2;
const $=id=>document.getElementById(id);
let muted=false,best=0;try{best=Number(localStorage.getItem('pastself-best'))||0}catch{}
// Visual-only polygon helper: collision radii and game rules stay unchanged.
function poly(g,points,color,alpha=1){g.fillStyle(color,alpha);g.beginPath();g.moveTo(...points[0]);for(const pt of points.slice(1))g.lineTo(...pt);g.closePath();g.fillPath();}
const fmt=n=>String(Math.floor(n)).padStart(4,'0'), clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
$('best').textContent=fmt(best);
let audio;
function beep(freq=440,dur=.12,type='sine',volume=.1){
  if(muted)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);g.gain.setValueAtTime(volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+dur)}catch{}
}
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'SOUND OFF':'SOUND ON';if(!muted)beep(530)};
let toastTimer;
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1600)}
class PastSelf extends Phaser.Scene{
 constructor(){super('past');this.activeRun=false;this.keys={};}
 create(){
  this.art=this.add.graphics();this.input.keyboard.addCapture(['UP','DOWN','LEFT','RIGHT','W','A','S','D','SPACE']);
  this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
  this.touch=null;this.resetState();
  this.input.on('pointerdown',p=>{if(!this.activeRun)return;this.touch={id:p.id,x:p.x,y:p.y,vx:0,vy:0};this.stick(p.x,p.y,0,0)});
  this.input.on('pointermove',p=>{if(!this.touch||p.id!==this.touch.id)return;let x=p.x-this.touch.x,y=p.y-this.touch.y,l=Math.hypot(x,y);this.touch.vx=l>5?x/Math.max(36,l):0;this.touch.vy=l>5?y/Math.max(36,l):0;this.stick(this.touch.x,this.touch.y,this.touch.vx*27,this.touch.vy*27)});
  this.input.on('pointerup',()=>this.clearTouch());this.input.on('pointerupoutside',()=>this.clearTouch());
  window.addEventListener('blur',()=>this.clearTouch());document.addEventListener('visibilitychange',()=>this.clearTouch());
  $('start').onclick=()=>this.startRun();$('retry').onclick=()=>{this.startRun()};$('home').onclick=()=>{this.activeRun=false;this.resetState();this.paint();$('over').classList.add('hidden');$('menu').classList.remove('hidden')};
  if(matchMedia('(pointer:coarse)').matches)$('controlHint').textContent='画面をドラッグして移動';
  this.paint();this.refresh();
 }
 resetState(){this.x=300;this.y=300;this.t=0;this.energy=100;this.score=0;this.gems=0;this.echoes=[];this.record=[{x:this.x,y:this.y}];this.nextSample=SAMPLE;this.gem={x:450,y:180};this.sparks=[];this.trail=[];this.flash=0;this.gain=null;$('energyGain').style.opacity='0';$('game-area').classList.remove('hit');this.clearTouch();}
 startRun(){if(this.activeRun)return;this.resetState();this.activeRun=true;$('menu').classList.add('hidden');$('over').classList.add('hidden');$('toast').classList.remove('show');this.spawnGem();this.refresh();beep(620,.15);toast('エネルギーを集めろ！')}
 clearTouch(){this.touch=null;$('stick').style.display='none'}
 stick(x,y,dx,dy){const d=$('stick');d.style.display='block';d.style.left=x/SIZE*100+'%';d.style.top=y/SIZE*100+'%';d.firstElementChild.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))'}
 spawnGem(){let bestPos={x:90,y:90},bestDist=-1;for(let i=0;i<80;i++){const p={x:Phaser.Math.Between(46,554),y:Phaser.Math.Between(46,554)};let d=Math.hypot(p.x-this.x,p.y-this.y);if(d<125)continue;let clearance=Math.min(d,...this.echoes.map(e=>Math.hypot(p.x-e.x,p.y-e.y)));if(clearance>bestDist){bestPos=p;bestDist=clearance}if(clearance>150)break;}this.gem=bestPos}
 end(reason){if(!this.activeRun)return;this.activeRun=false;this.clearTouch();$('energyGain').style.opacity='0';if(reason.includes('過去の自分'))$('game-area').classList.add('hit');beep(120,.4,'triangle',.16);$('finalScore').textContent=fmt(this.score);$('finalTime').textContent=this.t.toFixed(1)+'s';$('reason').textContent=reason;let record=this.score>best;if(record){best=this.score;try{localStorage.setItem('pastself-best',String(best))}catch{}$('best').textContent=fmt(best)}$('newBest').textContent=record?'NEW BEST!':'BEST SCORE '+fmt(best);$('over').classList.remove('hidden');$('toast').classList.remove('show');}
 update(_,ms){if(!this.activeRun)return;const dt=Math.min(ms/1000,.05);if(document.hidden)return;let vx=(this.keys.D.isDown||this.keys.RIGHT.isDown?1:0)-(this.keys.A.isDown||this.keys.LEFT.isDown?1:0),vy=(this.keys.S.isDown||this.keys.DOWN.isDown?1:0)-(this.keys.W.isDown||this.keys.UP.isDown?1:0);if(this.touch){vx=this.touch.vx;vy=this.touch.vy}let l=Math.hypot(vx,vy);if(l>1){vx/=l;vy/=l}
 const prev={x:this.x,y:this.y,t:this.t};this.t+=dt;this.x=clamp(this.x+vx*SPEED*dt,EDGE,SIZE-EDGE);this.y=clamp(this.y+vy*SPEED*dt,EDGE,SIZE-EDGE);
 while(this.nextSample<=this.t+1e-8){let k=clamp((this.nextSample-prev.t)/dt,0,1),p={x:prev.x+(this.x-prev.x)*k,y:prev.y+(this.y-prev.y)*k};this.record.push(p);
 if(this.record.length===301){this.echoes.push({path:this.record,x:this.record[0].x,y:this.record[0].y,born:this.nextSample});this.record=[p];this.flash=.42;beep(250,.25,'triangle');toast('ECHO '+this.echoes.length+' — 分身出現');}
 this.nextSample+=SAMPLE;}
 for(const e of this.echoes){let pos=((this.t-e.born)%LOOP+LOOP)%LOOP*30,i=Math.floor(pos),r=pos-i,a=e.path[i],b=e.path[Math.min(i+1,300)];e.x=a.x+(b.x-a.x)*r;e.y=a.y+(b.y-a.y)*r;e.phase=pos/30;}
 this.energy=Math.max(0,this.energy-dt*ENERGY_DRAIN);
 if(Math.hypot(this.x-this.gem.x,this.y-this.gem.y)<25){for(let i=0;i<14;i++){let a=i*Math.PI*2/14;this.sparks.push({x:this.gem.x,y:this.gem.y,vx:Math.cos(a)*130,vy:Math.sin(a)*130,life:.45});}this.gems++;const before=this.energy;this.energy=Math.min(100,this.energy+33);this.gain={x:this.gem.x,y:this.gem.y,life:.85,amount:Math.ceil(this.energy-before)};this.spawnGem();beep(760);this.time.delayedCall(70,()=>{if(this.activeRun)beep(1040,.08)});}
 this.score=Math.floor(this.t*10)+this.gems*100;this.flash=Math.max(0,this.flash-dt);
 this.trail.push({x:this.x,y:this.y});if(this.trail.length>18)this.trail.shift();
 this.sparks=this.sparks.filter(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;return s.life>0});
 if(this.gain){this.gain.life-=dt;const d=$('energyGain');d.textContent='+'+this.gain.amount+' ENERGY';d.style.left=clamp(this.gain.x,82,518)/SIZE*100+'%';d.style.top=clamp(this.gain.y-25-(.85-this.gain.life)*36,32,570)/SIZE*100+'%';d.style.opacity=String(clamp(this.gain.life/.23,0,1));if(this.gain.life<=0)this.gain=null;}
 this.refresh();this.paint();if(this.energy<=0){this.end('エネルギーが尽きた。');return;}for(const e of this.echoes){if(this.t-e.born>.85 && e.phase>.15 && Math.hypot(this.x-e.x,this.y-e.y)<20){this.end('過去の自分に触れてしまった。');return;}}
 }
 refresh(){$('time').textContent=this.t.toFixed(1).padStart(4,'0');$('score').textContent=fmt(this.score);$('echo').textContent=String(this.echoes.length).padStart(2,'0');$('energyText').textContent=Math.ceil(this.energy)+'%';$('bar').style.width=this.energy+'%';$('bar').style.background=this.energy<25?'#fb7185':'#48d9f4'}
 paint(){const g=this.art;g.clear();g.fillStyle(0x0d1322);g.fillRect(0,0,SIZE,SIZE);
 g.lineStyle(1,0x26354b,.43);for(let i=24;i<SIZE;i+=24){g.lineBetween(i,0,i,SIZE);g.lineBetween(0,i,SIZE,i)}
 g.lineStyle(2,0x344769,.8);g.strokeRoundedRect(13,13,574,574,12);g.lineStyle(4,0x52e1f4,.55);
 for(const [x,y,dx,dy] of [[16,16,1,1],[584,16,-1,1],[16,584,1,-1],[584,584,-1,-1]]){g.lineBetween(x,y,x+24*dx,y);g.lineBetween(x,y,x,y+24*dy)}
 for(const e of this.echoes){
  const x=e.x,y=e.y,pulse=Math.sin(this.t*7+e.born)*2;
  g.lineStyle(1.6,0xb28aff,.23);let path=e.path;for(let i=0;i<path.length-5;i+=6)g.lineBetween(path[i].x,path[i].y,path[i+3].x,path[i+3].y);
  g.fillStyle(0xd15cff,.11);g.fillCircle(x,y,31+pulse);g.lineStyle(1.6,0xec65b3,.35);g.strokeCircle(x,y,25+pulse);
  // Pointed ears, ghost tail and red angry eyes make the enemy readable at a glance.
  const silhouette=[[-18,-5],[-21,-24],[-7,-15],[0,-18],[7,-15],[21,-24],[18,-5],[21,6],[16,18],[8,13],[0,22],[-8,13],[-16,18],[-21,6]].map(([dx,dy])=>[x+dx,y+dy]);
  poly(g,silhouette,0xf1bbff);poly(g,silhouette.map(([px,py])=>[x+(px-x)*.86,y+(py-y)*.86]),0x8836d8);
  g.fillStyle(0x421b6c);g.fillCircle(x,y+1,12);
  poly(g,[[x-15,y-7],[x-3,y-1],[x-3,y+6],[x-15,y+2]],0xff575f);
  poly(g,[[x+15,y-7],[x+3,y-1],[x+3,y+6],[x+15,y+2]],0xff575f);
  g.lineStyle(2,0xffb8b0,1);g.lineBetween(x-13,y-5,x-5,y-1);g.lineBetween(x+13,y-5,x+5,y-1);
  g.lineStyle(2.5,0x18092c);g.lineBetween(x-3,y+11,x+3,y+11);
 }
 for(let i=0;i<this.trail.length;i++){let p=this.trail[i];g.fillStyle(0x52e1f4,i/this.trail.length*.17);g.fillCircle(p.x,p.y,3+i/this.trail.length*6)}
 const a=this.t*5,x=this.gem.x,y=this.gem.y,pulse=Math.sin(a)*3;
 g.fillStyle(0xfacc15,.13);g.fillCircle(x,y,34+pulse);g.lineStyle(2,0xfacc15,.6);g.strokeCircle(x,y,27+pulse);
 g.fillStyle(0xffe789);g.fillRoundedRect(x-7,y-23,14,7,2);g.fillRoundedRect(x-14,y-18,28,36,5);
 g.fillStyle(0xe5a916);g.fillRoundedRect(x-11,y-15,22,30,3);g.lineStyle(1.5,0xfff3a6,1);g.strokeRoundedRect(x-14,y-18,28,36,5);
 poly(g,[[x+2,y-13],[x-7,y+2],[x-1,y+2],[x-4,y+13],[x+9,y-4],[x+2,y-4]],0x624007);
 g.lineStyle(2,0xfff5b1,.95);for(const [dx,dy] of [[-25,-19],[24,19]]){const s=3+Math.sin(a+dx)*2;g.lineBetween(x+dx-s,y+dy,x+dx+s,y+dy);g.lineBetween(x+dx,y+dy-s,x+dx,y+dy+s);}
 g.fillStyle(0x48d9f4,.1);g.fillCircle(this.x,this.y,25);g.fillStyle(0x48d9f4,.23);g.fillCircle(this.x,this.y,17);g.fillStyle(0x55e2f6);g.fillCircle(this.x,this.y,13);g.lineStyle(2,0xf2fdff,1);g.strokeCircle(this.x,this.y,13);g.fillStyle(0xefffff);g.fillCircle(this.x,this.y,3);
 for(const s of this.sparks){g.fillStyle(0xfbd979,s.life/.45);g.fillCircle(s.x,s.y,3)}
 let remaining=1-(this.t%LOOP)/LOOP;g.fillStyle(0x242b43);g.fillRoundedRect(130,8,340,3,2);g.fillStyle(0xa78bfa);g.fillRoundedRect(130,8,340*remaining,3,2);
 if(this.flash>0){g.fillStyle(0xa346ff,this.flash*.23);g.fillRect(0,0,SIZE,SIZE);g.lineStyle(7,0xc29aff,this.flash*2);g.strokeRect(4,4,592,592)}
 }
}
const game=new Phaser.Game({type:Phaser.AUTO,width:SIZE,height:SIZE,parent:'game',backgroundColor:'#0d1322',render:{antialias:true},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:PastSelf,input:{touch:{capture:true}}});

