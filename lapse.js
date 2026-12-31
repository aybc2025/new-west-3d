// Time-lapse: buildings rise in the year they were built, from the City's building records.
// It can only show buildings that still stand, and leaves out those with no recorded year.
import * as T from 'three';
const $=s=>document.querySelector(s),el=(t,a={},...k)=>{const e=document.createElement(t);for(const i in a)i.startsWith('on')?e[i]=a[i]:a[i]!==false&&e.setAttribute(i,a[i]);e.append(...k);return e};
const ICON={play:'M5 3l12 7-12 7z',pause:'M4 3h4.5v14H4zM11.5 3H16v14h-4.5z'};

/** meshes: what is drawn now; list: every building with a record; first: the opening year; view: where the camera goes;
    now: shader uniform with the year on show; hide(on): hides what has no year; colour(on): switches the year colours */
export function initLapse({S,meshes,list,first:FIRST,view,now,bands,calm,hide,colour,go,opened,redraw}){
 const years=list.filter(b=>b.yr).map(b=>b.yr).sort((a,b)=>a-b),LAST=years[years.length-1],none=list.length-years.length,n=v=>v.toLocaleString('en-CA');
 const upto=y=>{let l=0,h=years.length;while(l<h){const m=l+h>>1;years[m]<=y?l=m+1:h=m}return l};
 let on=false,playing=false,at=FIRST,last=0,shade=0,speed=1;
 // year and ground height of every corner, so that the graphics card can raise the walls
 function ready(o){if(o.geometry.attributes.aq)return;const a=new Float32Array(o.geometry.attributes.position.count*2);o.list.forEach((b,j)=>{for(let i=o.at[j];i<o.at[j+1];i++){a[i*2]=b.yr||5000;a[i*2+1]=b.z/10}});o.geometry.setAttribute('aq',new T.BufferAttribute(a,2))}
 // from far away a house is smaller than a pixel, so each building also gets a dot, which fades out close up; a new one starts larger
 let dots=null;function dot(){const l=list.filter(b=>b.yr),n_=l.length,p=new Float32Array(n_*3),c=new Float32Array(n_*3),y=new Float32Array(n_),k=new T.Color();
  l.forEach((b,i)=>{const r=b.t[0][0][0],m=r.length/2;let x=0,q=0;for(let j=0;j<r.length;j+=2){x+=r[j];q+=r[j+1]}p.set([x/m/10,q/m/10,b.z/10+3],i*3);k.set(bands.find(v=>b.yr<v[0])[2]);c.set([k.r,k.g,k.b],i*3);y[i]=b.yr});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('yr',new T.BufferAttribute(y,1));
  dots=new T.Points(g,new T.ShaderMaterial({vertexColors:true,uniforms:{now,dpr:{value:1}},
   vertexShader:'attribute float yr;uniform float now,dpr;varying vec3 vc;void main(){vc=color;vec4 v=modelViewMatrix*vec4(position,1.);float d=-v.z,age=now-yr,s=smoothstep(1800.,4500.,d)*(3.+3.*(1.-smoothstep(1.,6.,age)));if(age<=0.||s<.8){gl_Position=vec4(0.,0.,-9.,1.);gl_PointSize=0.;return;}gl_Position=projectionMatrix*v;gl_Position.z-=.0004*gl_Position.w;gl_PointSize=s*dpr;}',
   fragmentShader:'varying vec3 vc;void main(){gl_FragColor=vec4(vc,1.);\n#include <colorspace_fragment>\n}'}));dots.frustumCulled=false;dots.onBeforeRender=r=>dots.material.uniforms.dpr.value=r.getPixelRatio();S.add(dots)}
 const btn=(t,f,a={})=>el('button',{type:'button',onclick:f,...a},t);
 const year=el('output',{id:'tl-year',for:'tl-t'}),count=el('span',{id:'tl-count'}),slider=el('input',{id:'tl-t',type:'range',min:FIRST,max:LAST,step:1,'aria-label':'Year'});
 const STEP=5,bins=Array.from({length:Math.floor((LAST-FIRST)/STEP)+1},(_,i)=>upto(FIRST+i*STEP+STEP-1)-(i?upto(FIRST+i*STEP-1):0)),top=Math.max(...bins);
 const bars=el('div',{id:'tl-bars','aria-hidden':'true'},...bins.map((v,i)=>el('i',{style:`height:${v?Math.max(4,v/top*100):0}%;background:${bands.find(b=>FIRST+i*STEP<b[0])[2]}`})));
 const pic=k=>`<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
 const play=btn('',()=>{if(!playing&&at>=LAST)at=FIRST;playing=!playing;last=performance.now();ui();redraw()},{id:'tl-play'}),pace=btn('',()=>{speed=(speed+1)%3;ui()},{id:'tl-speed'});
 const box=el('section',{id:'tl','aria-label':'Building time-lapse'},
  el('div',{class:'rd-head'},el('h2',{},'Building time-lapse'),btn('Done',()=>open(false))),
  el('div',{id:'tl-top'},year,count),el('div',{id:'tl-scale'},bars,slider,el('div',{id:'tl-ends'},el('span',{},String(FIRST)),el('span',{},'Bars: buildings by year built'),el('span',{},String(LAST)))),
  el('div',{class:'row'},play,pace),
  el('p',{},`Only buildings that still stand are shown, so lost ones are missing. ${n(none)} without a recorded year are left out. Streets and bridges are today’s.`));
 box.hidden=true;$('#panel').prepend(box);
 const openB=btn('',()=>open(true),{id:'tl-open'});openB.innerHTML=pic('play')+'Time-lapse';$('#places').prepend(openB);
 function set(v){at=Math.max(FIRST,Math.min(LAST,v));const y=Math.floor(at);now.value=at+1;year.textContent=y;const c=upto(y);count.textContent=`${n(c)} of ${n(years.length)} buildings`;slider.value=y;[...bars.children].forEach((b,i)=>b.classList.toggle('off',FIRST+i*STEP>y))}
 function ui(){play.innerHTML=pic(playing?'pause':'play')+(playing?'Pause':at>=LAST?'Play again':'Play');pace.textContent='Speed: '+['slow','normal','fast'][speed]}
 slider.oninput=()=>{playing=false;set(+slider.value);ui();redraw(true)};
 function open(v){if(v===on)return;on=v;playing=v;box.hidden=!v;document.body.classList.toggle('tl-on',v);
  if(!dots&&v)dot();if(dots)dots.visible=v;
  if(v){meshes.forEach(ready);opened();set(FIRST);last=performance.now();go(...view)}else now.value=9999;
  hide(v);colour(v);ui();redraw(true)}
 return{get on(){return on},/** gives a new mesh its years */ready,/** is this building up yet? */shows:b=>!on||(b.yr&&b.yr<=at),
  /** moves time on; call once a frame */
  tick(t){if(!on||!playing)return;const dt=Math.min(.1,(t-last)/1000);if(calm&&t-last<700)return;last=t;
   set(calm?Math.floor(at)+5:at+dt*[4,8,16][speed]);if(at>=LAST){playing=false;ui()}
   const s=!playing||t-shade>220;if(s)shade=t;redraw(s)}}}
