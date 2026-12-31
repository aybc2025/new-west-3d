// The regional transport plan, as a soft layer on the ground.
// Each city's folder has its own lines, traced from the maps in TransLink's "Transport 2050: 10-Year Priorities" (2022).
import * as T from 'three';
let PLAN={};
const NEAR=200; // metres
/** Which plan routes pass within reach of a line of [x, y] points: {bike:'along'|'across', …} */
export function nearPlan(p){const o={};
 for(const k in PLAN)for(const l of PLAN[k].l)for(let i=1;i<l.length;i++){const[a,b]=[l[i-1],l[i]],X=b[0]-a[0],Y=b[1]-a[1],L=X*X+Y*Y;
  for(let j=1;j<p.length;j++){const x=(p[j-1][0]+p[j][0])/2,y=(p[j-1][1]+p[j][1])/2,t=Math.max(0,Math.min(1,((x-a[0])*X+(y-a[1])*Y)/L));if(Math.hypot(x-a[0]-X*t,y-a[1]-Y*t)>NEAR)continue;
   const u=p[j][0]-p[j-1][0],v=p[j][1]-p[j-1][1],same=Math.abs(u*X+v*Y)>.86*Math.hypot(u,v)*Math.sqrt(L);if(same)o[k]='along';else o[k]??='across'}}
 return o}

/** lines: {kind: {c: colour, t: name, near: name in a sentence, l: lines}}, up to four kinds; land: the terrain meshes; ext: [x, y, width, height] that their texture coordinates cover */
export function initPlan({lines,S,land,ext,button,key,redraw}){
 let group=null;PLAN=lines;const kinds=Object.keys(PLAN);
 // The texture holds the distance to each route (red, green and blue, in the order of the lines; a fourth has its own texture) and, in alpha, where the dashes fall.
 // The lines are drawn from it at a steady width on screen, so they stay slim both close up and far away.
 const make=()=>{const W=ext[2]>9000?Math.min(innerWidth,innerHeight)<600?3072:4096:2048,H=Math.round(W*ext[3]/ext[2]),m=W/ext[2],d=new Uint8Array(W*H*4).fill(255),d4=new Uint8Array(kinds.length>3?W*H:1).fill(255),best=new Float32Array(W*H).fill(1e9),far=70,dash=110;
  kinds.forEach((k,c)=>{for(const l of PLAN[k].l){let s=0;for(let i=1;i<l.length;i++){const[a,b]=[l[i-1],l[i]],X=b[0]-a[0],Y=b[1]-a[1],L=Math.hypot(X,Y);
   const lim=(v,n)=>Math.max(0,Math.min(n-1,Math.round(v))),x0=lim((Math.min(a[0],b[0])-far-ext[0])*m,W),x1=lim((Math.max(a[0],b[0])+far-ext[0])*m,W),y0=lim((Math.min(a[1],b[1])-far-ext[1])*m,H),y1=lim((Math.max(a[1],b[1])+far-ext[1])*m,H);
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=ext[0]+(x+.5)/m-a[0],py=ext[1]+(y+.5)/m-a[1],t=Math.max(0,Math.min(1,(px*X+py*Y)/(L*L))),q=Math.hypot(px-X*t,py-Y*t);if(q>far)continue;const o=y*W+x;
    if(c<3)d[o*4+c]=Math.min(d[o*4+c],q/far*255);else d4[o]=Math.min(d4[o],q/far*255);if(q<best[o]){best[o]=q;d[o*4+3]=Math.abs(((s+t*L)/dash)%1*2-1)*255}}
   s+=L}}});
  const t=new T.DataTexture(d,W,H);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;const t4=new T.DataTexture(d4,kinds.length>3?W:1,kinds.length>3?H:1,T.RedFormat);t4.unpackAlignment=1;t4.minFilter=t4.magFilter=T.LinearFilter;t4.needsUpdate=true;const colour=i=>({value:new T.Color(PLAN[kinds[i]]?.c||'#000')});
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
   uniforms:{f:{value:t},f4:{value:t4},c0:colour(0),c1:colour(1),c2:colour(2),c3:colour(3)},
   vertexShader:'varying vec2 u;varying float z;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',
   fragmentShader:`uniform sampler2D f,f4;uniform vec3 c0,c1,c2,c3;varying vec2 u;varying float z;
void main(){vec4 q=texture2D(f,u);vec3 d=q.rgb*${far}.;float w=clamp(z*.0032,3.5,20.),e=max(w*.16,.8),o=w+max(w*.4,1.5);
 float n=d.r;vec3 c=c0;if(d.g<n){n=d.g;c=c1;}if(d.b<n){n=d.b;c=c2;}float r=texture2D(f4,u).r*${far}.;if(r<n){n=r;c=c3;}
 float on=smoothstep(.34,.42,q.a),line=1.-smoothstep(w-e,w,n),edge=1.-smoothstep(o-e,o,n);
 float a=edge*on;if(a<.01)discard;gl_FragColor=vec4(mix(vec3(1.),c,line),a*.95);
 #include <colorspace_fragment>
}`});
  const ground=land.map(o=>new T.Mesh(o.geometry,mat)),river=new T.Mesh(new T.PlaneGeometry(ext[2],ext[3]).translate(ext[0]+ext[2]/2,ext[1]+ext[3]/2,.9),mat);
  group=new T.Group();group.add(...ground,river);S.add(group)};
 key.replaceChildren(...Object.values(PLAN).map(v=>{const s=document.createElement('span'),i=document.createElement('i');i.style.background=v.c;s.append(i,v.t);return s}),Object.assign(document.createElement('p'),{textContent:'Drawn along the closest likely streets. TransLink has not decided the exact ones.'}));
 const api={on:false,set(v){api.on=v;if(v&&!group)make();if(group)group.visible=v;button.setAttribute('aria-pressed',String(v));key.hidden=!v;redraw()}};
 button.onclick=()=>api.set(!api.on);button.hidden=false;return api}
