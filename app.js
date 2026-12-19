const planets=[
 ['Sun','Star','#ffbc67','Our journey begins at the star that holds the solar system together.','Hydrogen nuclei fuse into helium in the core, releasing the energy that lights our sky. Sunlight takes about eight minutes to reach Earth.',1392700],
 ['Mercury','Rocky planet','#dfc9ae','The smallest planet races around the Sun in just 88 Earth days.','Ice hides inside polar craters where sunlight never reaches the floor.',4879,57.9,88],
 ['Venus','Rocky planet','#ffc685','A world of golden clouds with a surface hot enough to melt lead.','A thick carbon dioxide atmosphere traps heat. Venus turns so slowly that one rotation takes longer than a trip around the Sun.',12104,108.2,224.7],
 ['Earth','Rocky planet','#8bdcff','Our ocean world. The only planet known to support life.','Liquid water covers about 71% of Earth’s surface. Its magnetic field helps shield the atmosphere from the solar wind.',12742,149.6,365.25],
 ['Mars','Rocky planet','#ff936d','A rust-red desert with ancient river valleys and towering volcanoes.','Olympus Mons rises more than 20 kilometres above its surroundings. Iron minerals in the dust give Mars its red colour.',6779,227.9,687],
 ['Jupiter','Gas giant','#ffd3a5','The largest world in our solar system, wrapped in bands of racing clouds.','The Great Red Spot is a vast storm. Jupiter spins once in just under ten hours, the shortest day of any planet.',139820,778.5,4333],
 ['Saturn','Gas giant','#f1d19c','A pale gold giant surrounded by countless fragments of ice and rock.','The rings span hundreds of thousands of kilometres, yet much of the main ring system is only tens of metres thick.',116460,1434,10759],
 ['Uranus','Ice giant','#9ff2ed','A blue-green ice giant that rolls around the Sun on its side.','Its axis tilts about 98 degrees. Near the poles, a single summer brings roughly 21 Earth years of continuous daylight.',50724,2871,30687],
 ['Neptune','Ice giant','#91adff','Beyond the reach of the naked eye, a deep blue world of supersonic winds.','Winds can exceed 2,000 kilometres per hour. Neptune completed its first full orbit since its 1846 discovery in 2011.',49244,4495,60190]
];
const $=selector=>document.querySelector(selector);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const world=$('#world'),gl=$('#world').getContext('webgl',{alpha:true,premultipliedAlpha:false});
let current=0,longitude=0,latitude=.1,drag=null,frame=0;
const images=planets.map(([name])=>{
 const img=new Image();
 img.src=name.toLowerCase()+'.webp';
 return img;
});
function setup(){
 const program=gl.createProgram();
 function compile(type,source){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);
 }
 compile(gl.VERTEX_SHADER,'attribute vec2 pos; varying vec2 uv; void main(){uv=pos;gl_Position=vec4(pos,0.,1.);}');
 compile(gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec2 uv;
 uniform sampler2D photo;
 uniform vec2 spin;
 uniform float rings,solar;
 uniform vec3 tint;
 uniform float earth;
 void main(){
  vec2 p=uv*mix(1.49,2.12,rings);
  float r=length(p);
  float edge=max(0.,r-1.);
  vec3 light=normalize(vec3(.91,.34,.17-earth*.41));
  float halo=.55*exp(-edge*35.)+.14*exp(-edge*8.);
  vec4 col=vec4(tint,halo*clamp(.65-p.x*.45+p.y*.2,.05,1.));
  vec3 air=mix(tint,vec3(.06,.63,1.),earth);
  if(earth>.5) col=vec4(air,.62*exp(-edge*22.)+.13*exp(-edge*9.));
  if(r<1.){
   vec3 n=vec3(p,sqrt(1.-r*r));
   vec3 q=n;
   q.xy=mat2(.957,-.29,.29,.957)*q.xy;
   q.yz=mat2(cos(spin.y),sin(spin.y),-sin(spin.y),cos(spin.y))*q.yz;
   vec2 tex=vec2(fract(.5+atan(q.x,q.z)/6.283185+spin.x),.5-asin(clamp(q.y,-1.,1.))/3.141593);
   vec3 base=texture2D(photo,tex).rgb;
   float bright=smoothstep(-.17,.7,dot(n,light));
   float rim=pow(1.-n.z,3.)*(.22+.75*bright);
   col=vec4(base*(.15+1.03*bright)+air*(rim+earth*.48*pow(1.-n.z,2.)),1.);
  }
  if(solar>.5){
   float rays=.82+.12*sin(atan(p.y,p.x)*59.+spin.x*25.)+.06*sin(atan(p.y,p.x)*143.);
   if(r<1.) col=vec4(col.rgb*.25+texture2D(photo,vec2(fract(.5+atan(p.x,sqrt(1.-r*r))/6.283185+spin.x),.5-asin(p.y)/3.14159)).rgb*1.15+vec3(.24,.08,.01),1.);
   else col=vec4(1.,.47,.09,(.8*exp(-edge*20.)+.32*exp(-edge*7.))*rays);
  }
  if(rings>.5){
   vec2 s=mat2(.94,-.342,.342,.94)*p;
   float d=length(vec2(s.x,s.y*3.7));
   if(d>1.16 && d<1.94 && (r>1. || s.y<0.)){
    float bands=.72+.13*cos(190.*d)+.1*sin(60.*d);
    if(d>1.67 && d<1.72)bands*=.08;
    col=vec4(vec3(.92,.81,.67)*bands,.94);
   }
  }
  gl_FragColor=col;
 }`);
 gl.linkProgram(program);gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'pos');
 gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const uniform=name=>gl.getUniformLocation(program,name);
 const spin=uniform('spin'),solar=uniform('solar'),rings=uniform('rings'),tint=uniform('tint');
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 let loaded=-1;
 return ()=>{
  const img=images[current];
  if(!img.naturalWidth){gl.clear(gl.COLOR_BUFFER_BIT);return;}
  if(loaded!==current){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
   gl.uniform1f(solar,current===0?1:0);
   gl.uniform1f(uniform('earth'),current===3?1:0);
   gl.uniform1f(rings,current===6?1:0);
   gl.uniform3fv(tint,planets[current][2].slice(1).match(/../g).map(x=>parseInt(x,16)/255));
   loaded=current;
  }
  gl.uniform2f(spin,longitude+yaw,latitude+pitch);gl.drawArrays(gl.TRIANGLES,0,3);
 };
}
let draw;
try{if(gl)draw=setup()}catch(error){console.warn(error)}
if(!draw){
 world.hidden=true;$('#fallback').hidden=false;
 draw=()=>{$('#fallback').style.backgroundPosition=((longitude+yaw)*100)+'% center'};
}
function resize(){
 const size=Math.round(Math.min(1700,$('#globe').clientWidth*devicePixelRatio));
 if(size){world.width=world.height=size;gl?.viewport(0,0,size,size)}
 const stars=$('#stars'),ctx=stars.getContext('2d');
 stars.width=innerWidth;stars.height=innerHeight;
 for(let i=0;i<innerWidth*innerHeight/160;i++){
  ctx.fillStyle='rgba(195,221,255,'+(.07+Math.random()**3*.68)+')';
  ctx.beginPath();ctx.arc(Math.random()*innerWidth,Math.random()*innerHeight,Math.random()**6*.89+0.27,0,Math.PI*2);ctx.fill();
 }
 draw();
}
// Representative natural satellites. Sizes and periods are compressed for viewing.
const satellites=[
 [],[],[],[['Moon',11.5,'#c5c2be']],
 [['Phobos',5,'#ad8a71'],['Deimos',3.6,'#d8b694']],
 [['Io',5,'#f6ce64'],['Europa',4.5,'#f2d9ae'],['Ganymede',7,'#998979'],['Callisto',6,'#9f9a95']],
 [['Enceladus',3.6,'#d7f4ff'],['Rhea',4.3,'#bbc2d1'],['Titan',8,'#e7a74b'],['Iapetus',4,'#af9c86']],
 [['Miranda',3,'#b2abac'],['Ariel',4,'#bac8da'],['Umbriel',4,'#858195'],['Titania',5,'#cbbdb3'],['Oberon',5,'#ae9d94']],
 [['Proteus',3.5,'#a6a6ac'],['Triton',7,'#decaca'],['Nereid',3,'#afbcd1']]
];
let moons=[],yaw=0,pitch=0,aimX=0,aimY=0,coast=0,orbitTime=0;
function loadMoons(){
 for(const moon of moons)moon.remove();
 moons=satellites[current].map(([name,size,color],index)=>{
  const moon=document.createElement('div');
  moon.className='satellite';
  moon.title=name;
  moon.setAttribute('role','img');
  moon.setAttribute('aria-label',name);
  moon.style.width=size+'%';
  moon.style.backgroundColor=color;
  if(current===3)moon.classList.add('lunar');
  if(current===4)moon.style.borderRadius='43% 56% 39% 65%';
  globe.append(moon);
  return moon;
 });
}
function tick(time){
 const dt=Math.min(60,time-frame);frame=time;
 if(!$('#planet').hidden&&!traveling&&current!==0){
  const follow=1-Math.exp(-dt/180);
  yaw+=(aimX-yaw)*follow;
  pitch+=(aimY-pitch)*follow;
  if(!reduce.matches){
   orbitTime+=dt;
   if(!drag){
    longitude+=dt*(.000018+coast);
    coast*=Math.exp(-dt/410);
   }
  }
  moons.forEach((moon,i)=>{
   const direction=moon.title==='Triton'?-1:1;
   const angle=i*2.4+.17+direction*orbitTime*.000105/(1+i*.46)+yaw*6.283;
   const radius=moons.length===1?43:36+i*10/(moons.length-1);
   const depth=Math.sin(angle);
   const tilt=.32+.12*i+pitch+latitude*.45;
   moon.style.left=(50+radius*Math.cos(angle))+'%';
   moon.style.top=(50+radius*depth*Math.sin(tilt))+'%';
   moon.style.zIndex=depth*Math.cos(tilt)>0?'2':'0';
  });
  draw();
 }
 requestAnimationFrame(tick);
}
const rail=$('#rail'),dialog=$('dialog');
function showMap(visible){
 $('#planet').hidden=visible;$('#map').hidden=!visible;
 $('#explore').setAttribute('aria-pressed',!visible);
 $('#system').setAttribute('aria-pressed',visible);
 if(!visible)resize();
}
let traveling=false, destination=0, speed=1, progress=0;
const panel=$('#flightPanel'),vista=$('#vista'),horizon=$('#horizon');
// Project the same sightline at rest and at the start of a flight.
// Compress orbital distances so each world stays selectable along the flight axis.
const bearings=[0,0,-.9,.88,-.62,.53,-.40,.28,-.09];
const depths=[0,1,1.3,1.62,2.08,2.6,3.3,4.2,5.3];
function sightline(index){
 const phone=innerWidth<=760;
 const height=vista.clientHeight;
 const width=vista.clientWidth;
 const depth=depths[index];
 const x=50+bearings[index]*(phone?40:23)/Math.sqrt(depth);
 const y=phone?19+59/depth:1+69/depth;
 const size=Math.min(height*(phone?.198:.36),width*(phone?.316:.19));
 return [x,y,Math.max(phone?23:28,size/depth)];
}
const targets=planets.map(([name],i)=>{
 const node=document.createElement('button');
 node.className='target';
 node.style.zIndex=String(10-i);
 node.style.setProperty('--light',planets[i][2]);
 node.style.setProperty('--depth',1/(depths[i]||1));
 node.innerHTML='<span class="mini '+(i===6?'ring':'')+'" style="background-image:url('+images[i].src+')"></span><span>'+name+'</span>';
 node.onclick=()=>visit(i);
 $('#targets').append(node);
 return node;
});
vista.addEventListener('pointermove',event=>{
 if(traveling||reduce.matches||event.pointerType!=='mouse')return;
 const rect=vista.getBoundingClientRect();
 vista.style.setProperty('--look-x',((.5-(event.clientX-rect.left)/rect.width)*34)+'px');
 vista.style.setProperty('--look-y',((.5-(event.clientY-rect.top)/rect.height)*18)+'px');
});
function place(node,x,y,size,opacity){
 node.style.left=x+'%';
 node.style.top=y+'%';
 node.style.setProperty('--diameter',size+'px');
 node.style.opacity=opacity;
}
function launchView(){
 vista.hidden=current!==0;
 $('#planet').classList.toggle('launch',current===0);
 if(current)return;
 horizon.style.transform='';
 horizon.hidden=false;
 targets.forEach((node,i)=>{
  node.hidden=i===0;
  if(i)place(node,...sightline(i),1);
 });
}
const dust=Array.from({length:420},()=>[Math.random()*Math.PI*2,Math.random(),.4+Math.random()]);
const trails=$('#trails'),ink=trails.getContext('2d');
function starMotion(position,velocity){
 const w=trails.width,h=trails.height;
 ink.clearRect(0,0,w,h);
 ink.strokeStyle='rgba(192,223,255,'+Math.min(.85,velocity)+')';
 ink.beginPath();
 for(const [angle,seed,depth] of dust){
  const radius=((seed+position*depth*.24)%1)**2;
  const dx=Math.cos(angle)*w*.78,dy=Math.sin(angle)*h*.8;
  const x=w*.5+dx*radius,y=h*.45+dy*radius;
  ink.moveTo(x,y);
  ink.lineTo(x+dx*velocity*.085*radius,y+dy*velocity*.085*radius);
 }
 ink.stroke();
}
function setSpeed(value){
 speed=value;
 document.querySelectorAll('#speeds button:not(#skip)').forEach((b,i)=>b.setAttribute('aria-pressed',i+1===speed));
}
document.querySelectorAll('#speeds button:not(#skip)').forEach((b,i)=>b.onclick=()=>setSpeed(i+1));
function finish(){
 traveling=false;
 panel.hidden=true;
 $('#planet').classList.remove('flying');
 ink.clearRect(0,0,trails.width,trails.height);
 arrive(destination);
}
$('#skip').onclick=finish;
function fly(i){
 destination=i;
 traveling=true;
 progress=0;
 setSpeed(1);
 panel.hidden=false;
 vista.hidden=false;
 horizon.hidden=current!==0 && i!==0;
 $('#planet').classList.add('flying');
 $('#destination').textContent=planets[current][0]+'  →  '+planets[i][0];
 trails.width=innerWidth;trails.height=innerHeight;
 const direction=Math.sign(i-current);
 const legs=Math.abs(i-current);
 const duration=2900+legs*1180;
 let last=performance.now();
 function advance(now){
  if(!traveling||destination!==i)return;
  progress=Math.min(1,progress+Math.min(80,now-last)*speed/duration);
  last=now;
  if(progress>=1){finish();return}
  const t=progress*progress*(3-2*progress);
  $('#distance').value=t;
  const position=t*legs;
  starMotion(position,Math.sin(progress*Math.PI)*Math.sqrt(speed));
  horizon.style.transform='translateY('+(current===0?position:legs-position)*250+'%)';
  targets.forEach((node,index)=>{
   const z=(index-current)*direction-position;
   node.hidden=index===0 || z<-.4 || (index-current)*direction<0 || (index-i)*direction>0 && current!==0;
   if(node.hidden)return;
   const [x,y,initial]=sightline(index);
   const target=index===i;
   const pan=Math.min(1,position*1.35);
   const approach=pan*pan*(3-2*pan);
   const depth=1/Math.max(.14,z+.48);
   const lateral=target?0:(bearings[index]||.8)*37;
   const px=50+lateral*depth;
   const py=43+(target?0:19*depth);
   const blend=current===0?approach:1;
   const diameter=Math.min(innerWidth,innerHeight)*.25*depth;

   place(node,x+(px-x)*blend,y+(py-y)*blend,initial+(diameter-initial)*blend,Math.min(1,(z+.4)*3,(index-i)*direction>0?1-approach:1));
  });
  requestAnimationFrame(advance);
 }
 advance(last);
}
function visit(i){
 if(i<0||i>=planets.length)return;
 if(traveling){
  if(i===destination)return;
  destination=i;finish();return;
 }
 if(i!==current && !reduce.matches && !$('#planet').hidden)fly(i);
 else arrive(i);
}
function arrive(i){
 if($('#planet').hidden)showMap(false);
 current=i;
 yaw=pitch=aimX=aimY=coast=0;
 loadMoons();
 launchView();
 resize();
 $('#prev').disabled=i===0;
 $('#next').disabled=i===8;
 $('#details').lastChild.textContent=i?' Planet details':' Sun details';
 $('.hint').textContent=i===8?'Scroll up to return':'Scroll down to '+planets[i+1][0]+' · Move or drag to rotate';
 $('.sky-label').textContent=i?'Planet profile':'Star profile';
 const [name,type,accent,desc]=planets[current];
 document.documentElement.style.setProperty('--accent',accent);
 $('#type').textContent=!i?'View from the Sun':type+'  /  '+['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth'][current-1]+' from the Sun';
 $('h1').textContent=name;$('h1').classList.toggle('long',name.length>5);
 $('#intro').textContent=i?desc:'Select a world or scroll to fly forward.';
 $('#fallback').style.backgroundImage='url('+images[current].src+')';
 world.setAttribute('aria-label','Rotating '+name);
 longitude=current===3?.06:0;latitude=.1;
 [...rail.children].forEach((b,j)=>b.toggleAttribute('aria-current',j===current));
 const selected=rail.children[current];
 selected.setAttribute('aria-current','true');
 rail.scrollLeft=selected.offsetLeft-rail.offsetLeft+(selected.clientWidth-rail.clientWidth)/2;
 if(!reduce.matches){
  $('#copy').animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'});
 }
 draw();
}
planets.forEach(([name],i)=>{
 const button=document.createElement('button');
 button.innerHTML='<span class="mini '+(i===6?'ring':'')+'" style="background-image:url('+images[i].src+')"></span>'+name;
 button.onclick=()=>visit(i);rail.append(button);
 if(!i){$('.sun').onclick=()=>visit(0);return}
 const ring=document.createElement('i'),distance=i*11.5;
 ring.style.width=ring.style.height=distance+'%';
 const point=button.cloneNode(true),a=[.4,3.35,1.15,4.45,2.68,5.84,2.02,5.2][i-1];
 point.style.left=(50+Math.cos(a)*distance/2)+'%';
 point.style.top=(50+Math.sin(a)*distance/2)+'%';
 point.onclick=()=>visit(i);$('#paths').append(ring,point);
});
$('#details').onclick=()=>{
 const [name,,, ,fact,diameter,distance,year]=planets[current];
 $('#name').textContent=name;$('#fact').textContent=fact;
 $('dl').innerHTML=[['Mean diameter',diameter.toLocaleString()+' km'],['Mean distance to Sun',distance.toLocaleString()+' million km'],['Orbital period',year.toLocaleString()+' Earth days']].map(([key,val])=>'<div><dt>'+key+'</dt><dd>'+val+'</dd></div>').join('');
 $('#nasa').href='https://science.nasa.gov/'+(current===3?'earth/':'solar-system/planets/'+name.toLowerCase()+'/');
 if(current===0){
  $('dl').innerHTML='<div><dt>Diameter</dt><dd>1.39 million km</dd></div><div><dt>Star type</dt><dd>Yellow dwarf</dd></div>';
  $('#nasa').href='https://science.nasa.gov/sun/';
 }
 if(current){
  const names=satellites[current].map(([name])=>name);
  $('#fact').textContent+=' '+(names.length?'Moons shown: '+names.join(', ')+'. Sizes and orbits are illustrative.':'This planet has no natural moons.');
 }
 dialog.showModal();
};
$('#close').onclick=()=>dialog.close();
$('#prev').onclick=()=>visit(current-1);$('#next').onclick=()=>visit(current+1);
$('#system').onclick=()=>{if(traveling)finish();showMap(true)};$('#explore').onclick=()=>showMap(false);
$('.logo').onclick=()=>visit(0);
let lastTravel=-1000,scrollAmount=0;
window.addEventListener('wheel',e=>{
 if(traveling||dialog.open||$('#planet').hidden||e.ctrlKey||e.target.closest('footer')||innerHeight<document.body.scrollHeight)return;
 e.preventDefault();
 if(performance.now()-lastTravel<1250)return;
 scrollAmount+=e.deltaY*(e.deltaMode?20:1);
 if(Math.abs(scrollAmount)>34){visit(current+Math.sign(scrollAmount));scrollAmount=0;lastTravel=performance.now()}
},{passive:false});
window.onkeydown=e=>{
 if(dialog.open)return;
 if(traveling && ['1','2','3'].includes(e.key))setSpeed(Number(e.key));
 if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();
  if(!traveling)visit(current+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1));
 }
 if(e.key==='Escape')showMap(false);
};
const globe=$('#globe');
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||drag||traveling||!current||dialog.open||reduce.matches||$('#planet').hidden)return;
 aimX=Math.atan((e.clientX/innerWidth-.5)*5)/(2*Math.PI);
 aimY=Math.atan((e.clientY/innerHeight-.5)*4);
});
globe.onpointerdown=e=>{
 if(drag)return;
 coast=0;
 drag=e;globe.setPointerCapture(e.pointerId)};
globe.onpointermove=e=>{
 if(!drag||drag.pointerId!==e.pointerId)return;
 const change=(drag.clientX-e.clientX)/globe.clientWidth;
 coast=Math.max(-.0015,Math.min(.0015,change/Math.max(8,e.timeStamp-drag.timeStamp)));
 longitude+=change;
 latitude=Math.max(-1.5,Math.min(1.5,latitude+(e.clientY-drag.clientY)*.009));drag=e;
};
globe.onlostpointercapture=e=>{
 if(drag && e.timeStamp-drag.timeStamp>90)coast=0;
 drag=null;
};
let touch;
$('#planet').addEventListener('touchstart',e=>{touch=globe.contains(e.target)?null:e.touches[0]},{passive:true});
$('#planet').addEventListener('touchend',e=>{
 if(!touch||traveling)return;
 const end=e.changedTouches[0],dy=touch.clientY-end.clientY;
 if(Math.abs(dy)>45 && Math.abs(dy)>Math.abs(touch.clientX-end.clientX))visit(current+Math.sign(dy));
 touch=null;
});
let audio;
$('#audio').onclick=async()=>{
 if(!audio){
  audio=new AudioContext();
  for(const hz of [73.42,110,146.83,220.25]){
   const tone=audio.createOscillator(),gain=audio.createGain();
   tone.frequency.value=hz;gain.gain.value=.022;
   tone.connect(gain).connect(audio.destination);tone.start();
  }
  await audio.resume();
 }else if(audio.state==='running')await audio.suspend();else await audio.resume();
 const playing=audio.state==='running';
 $('#audio b').textContent=playing?'Sound on':'Sound off';$('#audio').setAttribute('aria-pressed',playing);
};
window.addEventListener('resize',()=>{resize();if(!traveling)launchView()});
const startAt=planets.findIndex(([name])=>name.toLowerCase()===location.hash.slice(1).toLowerCase());
arrive(Math.max(0,startAt));
requestAnimationFrame(tick);
