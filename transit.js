// Today's SkyTrain and RapidBus lines, with the SkyTrain stations.
// transit.json: lines {n: name, c: colour, k: 'rail' or 'bus', l: lists of x, y, height, 1 where underground}, stations [name, x, y, height, 1 where underground]
import * as T from 'three';
const VS=`attribute vec4 side;varying float v,s,under;
void main(){vec3 p=position;float d=distance(cameraPosition,p),w=clamp(d*.0030,WMIN,34.);p.xy+=side.xy*side.z*w;p.z+=.3+d*.0012;v=side.z;s=side.w;under=ground;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`.replace('attribute vec4 side;','attribute vec4 side;attribute float ground;uniform float WMIN;');
const FS=`uniform vec3 c;uniform float a;varying float v,s,under;
void main(){if(under>.5&&fract(s/60.)>.6)discard;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.66,.74,abs(v))),a);
#include <colorspace_fragment>
}`;
export async function initTransit({S,button,key,redraw}){
 const r=await fetch('transit.json');if(!r.ok)throw Error('transit.json '+r.status);const D=await r.json(),root=new T.Group(),names=[],dots=[],P=new T.Vector3(),phone=Math.min(innerWidth,innerHeight)<600;S.add(root);
 const sprite=(draw,w,h,px,x,y,z,up,order)=>{const k=3,q=document.createElement('canvas');q.width=w*k;q.height=h*k;const g=q.getContext('2d');g.scale(k,k);draw(g);const t=new T.CanvasTexture(q);t.colorSpace=T.SRGBColorSpace;
  const o=new T.Sprite(new T.SpriteMaterial({map:t,sizeAttenuation:false,depthTest:false,depthWrite:false,transparent:true,fog:false,toneMapped:false}));o.userData={w:w*px,h:h*px};o.center.set(.5,up);o.position.set(x,y,z);o.renderOrder=order;root.add(o);return o};
 const pen=document.createElement('canvas').getContext('2d'),font='600 13px Overpass,"Segoe UI",sans-serif';await document.fonts?.load(font).catch(()=>{});pen.font=font;
 const tag=(t,c,ink,x,y,z,up,far)=>{const w=Math.ceil(pen.measureText(t).width)+14,o=sprite(g=>{g.fillStyle=c;g.beginPath();g.roundRect(0,0,w,20,4);g.fill();g.fillStyle=ink;g.font=font;g.textBaseline='middle';g.fillText(t,7,11)},w,20,1,x,y,z,up,22);names.push([o,far,w]);return o};
 for(const L of D.lines)for(const p of L.l){const n=p.length/4,pos=[],side=[],gr=[],ix=[];let s=0;
  for(let i=0;i<n;i++){const a=Math.max(0,i-1)*4,b=Math.min(n-1,i+1)*4,dx=p[b]-p[a],dy=p[b+1]-p[a+1],l=Math.hypot(dx,dy)||1,j=i*4;if(i)s+=Math.hypot(p[j]-p[j-4],p[j+1]-p[j-3]);
   for(const e of[-1,1]){pos.push(p[j],p[j+1],p[j+2]);side.push(dy/l,-dx/l,e,s);gr.push(p[j+3])}if(i<n-1)ix.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('side',new T.Float32BufferAttribute(side,4));g.setAttribute('ground',new T.Float32BufferAttribute(gr,1));g.setIndex(ix);
  // drawn twice: solid where it is in sight, faint where a building stands in front
  for(const[alpha,depth]of[[1,T.LessEqualDepth],[.3,T.GreaterDepth]]){const o=new T.Mesh(g,new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:{c:{value:new T.Color(L.c)},a:{value:alpha},WMIN:{value:L.k==='rail'?3:2.2}},transparent:true,depthWrite:false,depthFunc:depth,side:T.DoubleSide}));o.frustumCulled=false;o.renderOrder=L.k==='rail'?21:20;root.add(o)}
  if(L.k==='bus'&&s>900)for(let d=Math.min(700,s/2);d<s;d+=2200){let i=Math.min(n-1,Math.round(d/s*(n-1)))*4;tag(L.n,L.c,'#fff',p[i],p[i+1],p[i+2]+3,.5,6500)}}
 for(const[t,x,y,z]of D.stations){dots.push(sprite(g=>{g.beginPath();g.arc(9,9,7,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=3;g.strokeStyle='#10241f';g.stroke()},18,18,.8,x,y,z+2,.5,23));tag(t,'#10241fe0','#fff',x,y,z+2,-.55,phone?2600:4200)}
 const bus=D.lines.filter(l=>l.k==='bus').map(l=>l.n);
 key.replaceChildren(...[...D.lines.filter(l=>l.k==='rail').map(l=>[l.c,l.n]),...(bus.length?[[D.lines.find(l=>l.k==='bus').c,'RapidBus '+bus.join(', ')]]:[])].map(([c,t])=>{const s=document.createElement('span'),i=document.createElement('i');i.style.background=c;s.append(i,t);return s}));
 let quiet=false;const show=()=>{root.visible=api.on&&!quiet;redraw()};
 const api={on:true,set(v){api.on=v;button.setAttribute('aria-pressed',String(v));key.hidden=!v;show()},/** the time-lapse hides today's lines */hush(v){quiet=v;show()},
  /** keeps signs the same size on screen; call before each drawing */
  tick(cam,h){if(!root.visible)return;const u=2*Math.tan(cam.fov*Math.PI/360)/h;for(const o of root.children)if(o.isSprite)o.scale.set(o.userData.w*u,o.userData.h*u,1);// names: only the near ones, and none on top of another; from street level only very near ones
   const low=Math.min(1,Math.max(.2,cam.position.z/350)),put=[],W=h*cam.aspect;for(const[o,far,w]of names.map(n=>[...n,n[0].position.distanceTo(cam.position)]).sort((a,b)=>a[3]-b[3])){const d=o.position.distanceTo(cam.position);o.visible=false;if(d>far*low)continue;
    const v=P.copy(o.position).project(cam),x=(v.x+1)/2*W,y=(1-v.y)/2*h-(o.center.y<0?21:0);if(v.z>1||put.some(q=>Math.abs(q[0]-x)<(q[2]+w)/2+4&&Math.abs(q[1]-y)<24))continue;put.push([x,y,w]);o.visible=true}
   for(const o of dots)o.visible=o.position.distanceTo(cam.position)<14000*low}};
 button.onclick=()=>api.set(!api.on);button.hidden=false;api.set(true);return api}
