// The regional transport plan, as a soft layer on the ground.
// Traced from the maps in TransLink's "Transport 2050: 10-Year Priorities" (2022): Map 2 RapidBus, Map 3 Reliable and
// Fast Transit Network, Map 5 Regional Cycling Network. The maps were lined up with this model by the shape of the river.
// TransLink calls these lines illustrative, and a line on its map is about 200 m wide here, so they are drawn dashed:
// they show the area, not the street. Riverside stretches that fell in the water were moved onto the bank.
import * as T from 'three';
export const PLAN={
 bike:{c:'#00c2c7',t:'Main bike routes',l:[[[-2210,-740],[-1800,-440],[-820,390],[-650,560],[-440,690],[180,1220],[1110,2050],[1430,2070],[1430,2330],[2050,2330]],[[-1400,2730],[-1210,2480],[-1120,2270],[-650,1820],[-440,1970],[180,1220],[940,310],[1350,260]],[[2050,3590],[2065,2135],[2025,2025],[1790,1605],[1765,1485],[1755,1125],[1690,900],[1350,260]],[[-2950,610],[-2880,-410],[-2615,-730],[-2515,-770],[-2215,-735],[-1810,-620],[-1700,-575],[-1275,-350],[-1160,-335],[-980,-345],[-870,-385],[-645,-585],[-495,-820],[-280,-880],[205,-880],[680,-515],[1350,260]],[[1350,260],[2070,-80]],[[-2360,-840],[-1820,-1650],[-2230,-1860],[-2330,-2330],[-2820,-2550],[-2800,-3440]],[[-2210,-740],[-2530,-1010],[-2950,-1250]]]},
 bus:{c:'#b13be0',t:'RapidBus to Brentwood',l:[[[-2760,3360],[-1670,2350],[-740,1370],[-240,880],[260,420],[810,-110]]]},
 brt:{c:'#2f7bff',t:'Marine Way rapid bus',l:[[[-4520,-520],[-3690,-640],[-2600,-830]]]}};
const NEAR=200; // metres
/** Which plan routes pass within reach of a line of [x, y] points: {bike:'along'|'across', …} */
export function nearPlan(p){const o={};
 for(const k in PLAN)for(const l of PLAN[k].l)for(let i=1;i<l.length;i++){const[a,b]=[l[i-1],l[i]],X=b[0]-a[0],Y=b[1]-a[1],L=X*X+Y*Y;
  for(let j=1;j<p.length;j++){const x=(p[j-1][0]+p[j][0])/2,y=(p[j-1][1]+p[j][1])/2,t=Math.max(0,Math.min(1,((x-a[0])*X+(y-a[1])*Y)/L));if(Math.hypot(x-a[0]-X*t,y-a[1]-Y*t)>NEAR)continue;
   const u=p[j][0]-p[j-1][0],v=p[j][1]-p[j-1][1],same=Math.abs(u*X+v*Y)>.86*Math.hypot(u,v)*Math.sqrt(L);if(same)o[k]='along';else o[k]??='across'}}
 return o}

/** land: the terrain mesh; ext: [x, y, width, height] that its texture coordinates cover */
export function initPlan({S,land,ext,button,key,redraw}){
 let group=null;
 // The texture holds the distance to each route (red bike, green RapidBus, blue Marine Way) and, in alpha, where the dashes fall.
 // The lines are drawn from it at a steady width on screen, so they stay slim both close up and far away.
 const make=()=>{const W=1024,H=Math.round(W*ext[3]/ext[2]),m=W/ext[2],d=new Uint8Array(W*H*4).fill(255),best=new Float32Array(W*H).fill(1e9),far=70,dash=110;
  ['bike','bus','brt'].forEach((k,c)=>{for(const l of PLAN[k].l){let s=0;for(let i=1;i<l.length;i++){const[a,b]=[l[i-1],l[i]],X=b[0]-a[0],Y=b[1]-a[1],L=Math.hypot(X,Y);
   const lim=(v,n)=>Math.max(0,Math.min(n-1,Math.round(v))),x0=lim((Math.min(a[0],b[0])-far-ext[0])*m,W),x1=lim((Math.max(a[0],b[0])+far-ext[0])*m,W),y0=lim((Math.min(a[1],b[1])-far-ext[1])*m,H),y1=lim((Math.max(a[1],b[1])+far-ext[1])*m,H);
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=ext[0]+(x+.5)/m-a[0],py=ext[1]+(y+.5)/m-a[1],t=Math.max(0,Math.min(1,(px*X+py*Y)/(L*L))),q=Math.hypot(px-X*t,py-Y*t);if(q>far)continue;const o=y*W+x;
    d[o*4+c]=Math.min(d[o*4+c],q/far*255);if(q<best[o]){best[o]=q;d[o*4+3]=Math.abs(((s+t*L)/dash)%1*2-1)*255}}
   s+=L}}});
  const t=new T.DataTexture(d,W,H);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
   uniforms:{f:{value:t},c0:{value:new T.Color(PLAN.bike.c)},c1:{value:new T.Color(PLAN.bus.c)},c2:{value:new T.Color(PLAN.brt.c)}},
   vertexShader:'varying vec2 u;varying float z;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',
   fragmentShader:`uniform sampler2D f;uniform vec3 c0,c1,c2;varying vec2 u;varying float z;
void main(){vec4 q=texture2D(f,u);vec3 d=q.rgb*${far}.;float w=clamp(z*.0045,5.,26.),e=max(w*.16,.8),o=w+max(w*.4,1.5);
 float n=d.r;vec3 c=c0;if(d.g<n){n=d.g;c=c1;}if(d.b<n){n=d.b;c=c2;}
 float on=smoothstep(.34,.42,q.a),line=1.-smoothstep(w-e,w,n),edge=1.-smoothstep(o-e,o,n);
 float a=edge*on;if(a<.01)discard;gl_FragColor=vec4(mix(vec3(1.),c,line),a*.95);
 #include <colorspace_fragment>
}`});
  const ground=new T.Mesh(land.geometry,mat),river=new T.Mesh(new T.PlaneGeometry(ext[2],ext[3]).translate(ext[0]+ext[2]/2,ext[1]+ext[3]/2,.9),mat);
  group=new T.Group();group.add(ground,river);S.add(group)};
 key.replaceChildren(...Object.values(PLAN).map(v=>{const s=document.createElement('span'),i=document.createElement('i');i.style.background=v.c;s.append(i,v.t);return s}),Object.assign(document.createElement('p'),{textContent:'Approximate. TransLink has not decided the exact streets.'}));
 const api={on:false,set(v){api.on=v;if(v&&!group)make();if(group)group.visible=v;button.setAttribute('aria-pressed',String(v));key.hidden=!v;redraw()}};
 button.onclick=()=>api.set(!api.on);button.hidden=false;return api}
