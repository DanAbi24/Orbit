const planets=[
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
let current=2,longitude=0,latitude=.1,drag=null,frame=0;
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
 uniform float rings;
 uniform vec3 tint;
 void main(){
  vec2 p=uv*mix(1.49,2.12,rings);
  float r=length(p);
  float edge=max(0.,r-1.);
  vec3 light=normalize(vec3(-.82,.48,.43));
  float halo=.55*exp(-edge*35.)+.14*exp(-edge*8.);
  vec4 col=vec4(tint,halo*clamp(.65-p.x*.45+p.y*.2,.05,1.));
  if(r<1.){
   vec3 n=vec3(p,sqrt(1.-r*r));
   vec3 q=n;
   q.xy=mat2(.957,-.29,.29,.957)*q.xy;
   q.yz=mat2(cos(spin.y),sin(spin.y),-sin(spin.y),cos(spin.y))*q.yz;
   vec2 tex=vec2(fract(.5+atan(q.x,q.z)/6.283185+spin.x),.5-asin(clamp(q.y,-1.,1.))/3.141593);
   vec3 base=texture2D(photo,tex).rgb;
   float bright=smoothstep(-.17,.7,dot(n,light));
   float rim=pow(1.-n.z,3.)*(.22+.75*bright);
   col=vec4(base*(.095+1.13*bright)+rim*tint,1.);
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
 const spin=uniform('spin'),rings=uniform('rings'),tint=uniform('tint');
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 let loaded=-1;
 return ()=>{
  const img=images[current];
  if(!img.naturalWidth)return;
  if(loaded!==current){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
   gl.uniform1f(rings,current===5?1:0);
   gl.uniform3fv(tint,planets[current][2].slice(1).match(/../g).map(x=>parseInt(x,16)/255));
   loaded=current;
  }
  gl.uniform2f(spin,longitude,latitude);gl.drawArrays(gl.TRIANGLES,0,3);
 };
}
let draw;
try{if(gl)draw=setup()}catch(error){console.warn(error)}
if(!draw){
 world.hidden=true;$('#fallback').hidden=false;
 draw=()=>{$('#fallback').style.backgroundPosition=(longitude*100)+'% center'};
}
function resize(){
 const size=Math.round(Math.min(1700,$('#globe').clientWidth*devicePixelRatio));
 if(size){world.width=world.height=size;gl?.viewport(0,0,size,size)}
 const stars=$('#stars'),ctx=stars.getContext('2d');
 stars.width=innerWidth;stars.height=innerHeight;
 for(let i=0;i<innerWidth*innerHeight/970;i++){
  ctx.fillStyle='rgba(195,221,255,'+Math.random()*.74+')';
  ctx.beginPath();ctx.arc(Math.random()*innerWidth,Math.random()*innerHeight,Math.random()**4+0.32,0,Math.PI*2);ctx.fill();
 }
 draw();
}
function tick(time){
 const dt=Math.min(60,time-frame);frame=time;
 if(!$('#planet').hidden){
  if(!drag&&!reduce.matches)longitude+=dt*.000018;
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
function visit(i){
 if($('#planet').hidden)showMap(false);
 current=(i+8)%8;
 const [name,type,accent,desc]=planets[current];
 document.documentElement.style.setProperty('--accent',accent);
 $('#type').textContent=type+'  /  '+['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth'][current]+' from the Sun';
 $('h1').textContent=name;$('h1').classList.toggle('long',name.length>5);
 $('#intro').textContent=desc;
 $('#fallback').style.backgroundImage='url('+images[current].src+')';
 world.setAttribute('aria-label','Rotating '+name);
 longitude=current===2?.06:0;latitude=.1;
 [...rail.children].forEach((b,j)=>b.toggleAttribute('aria-current',j===current));
 const selected=rail.children[current];
 selected.setAttribute('aria-current','true');
 rail.scrollLeft=selected.offsetLeft-rail.offsetLeft+(selected.clientWidth-rail.clientWidth)/2;
 if(!reduce.matches){
  $('#copy').animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'});
  $('#globe').animate([{opacity:.1,scale:.67},{opacity:1,scale:1}],{duration:720,easing:'cubic-bezier(.18,.8,.22,1)'});
 }
 draw();
}
planets.forEach(([name],i)=>{
 const button=document.createElement('button');
 button.innerHTML='<span class="mini '+(i===5?'ring':'')+'" style="background-image:url('+images[i].src+')"></span>'+name;
 button.onclick=()=>visit(i);rail.append(button);
 const ring=document.createElement('i'),distance=(i+1)*11.5;
 ring.style.width=ring.style.height=distance+'%';
 const point=button.cloneNode(true),a=[.4,3.35,1.15,4.45,2.68,5.84,2.02,5.2][i];
 point.style.left=(50+Math.cos(a)*distance/2)+'%';
 point.style.top=(50+Math.sin(a)*distance/2)+'%';
 point.onclick=()=>visit(i);$('#paths').append(ring,point);
});
$('#details').onclick=()=>{
 const [name,,, ,fact,diameter,distance,year]=planets[current];
 $('#name').textContent=name;$('#fact').textContent=fact;
 $('dl').innerHTML=[['Mean diameter',diameter.toLocaleString()+' km'],['Mean distance to Sun',distance.toLocaleString()+' million km'],['Orbital period',year.toLocaleString()+' Earth days']].map(([key,val])=>'<div><dt>'+key+'</dt><dd>'+val+'</dd></div>').join('');
 $('#nasa').href='https://science.nasa.gov/'+(current===2?'earth/':'solar-system/planets/'+name.toLowerCase()+'/');
 dialog.showModal();
};
$('#close').onclick=()=>dialog.close();
$('#prev').onclick=()=>visit(current-1);$('#next').onclick=()=>visit(current+1);
$('#system').onclick=()=>showMap(true);$('#explore').onclick=()=>showMap(false);
$('.logo').onclick=()=>visit(2);
let lastTravel=-1000,scrollAmount=0;
window.addEventListener('wheel',e=>{
 if(dialog.open||$('#planet').hidden||e.ctrlKey||e.target.closest('footer')||innerHeight<document.body.scrollHeight)return;
 e.preventDefault();
 if(performance.now()-lastTravel<800)return;
 scrollAmount+=e.deltaY*(e.deltaMode?20:1);
 if(Math.abs(scrollAmount)>34){visit(current+Math.sign(scrollAmount));scrollAmount=0;lastTravel=performance.now()}
},{passive:false});
window.onkeydown=e=>{
 if(dialog.open)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')visit(current+(e.key==='ArrowRight'?1:-1));
 if(e.key==='Escape')showMap(false);
};
const globe=$('#globe');
globe.onpointerdown=e=>{drag=e;globe.setPointerCapture(e.pointerId)};
globe.onpointermove=e=>{
 if(!drag||drag.pointerId!==e.pointerId)return;
 longitude-=(e.clientX-drag.clientX)/globe.clientWidth;
 latitude=Math.max(-1.5,Math.min(1.5,latitude+(e.clientY-drag.clientY)*.006));drag=e;
};
globe.onlostpointercapture=()=>{drag=null};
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
window.addEventListener('resize',resize);resize();visit(2);requestAnimationFrame(tick);
