// The regional transport plan, as a soft layer on the ground.
// Traced from the maps in TransLink's "Transport 2050: 10-Year Priorities" (2022): Map 2 RapidBus, Map 3 Reliable and
// Fast Transit Network, Map 5 Regional Cycling Network. The maps were lined up with this model by the shape of the river.
// TransLink calls these lines illustrative, and one of its map lines is about 200 m wide here, so treat them as areas, not streets.
import * as T from 'three';
export const PLAN={
 bike:{c:'#00c2c7',t:'Main bike routes, by 2050',l:[[[-2210,-740],[-1800,-440],[-820,390],[-650,560],[-440,690],[180,1220],[1110,2050],[1430,2070],[1430,2330],[2050,2330]],[[-1400,2730],[-1210,2480],[-1120,2270],[-650,1820],[-440,1970],[180,1220],[940,310],[1350,260]],[[2050,3590],[2050,2730],[2070,2100],[1770,1580],[1750,950],[1350,260]],[[-2950,610],[-2890,-420],[-2570,-780],[-2210,-740],[-1720,-590],[-1250,-330],[-910,-350],[-630,-590],[-480,-890],[-10,-990],[410,-930],[670,-540],[1350,260]],[[1350,260],[2070,-80]],[[-2360,-840],[-1820,-1650],[-2230,-1860],[-2330,-2330],[-2820,-2550],[-2800,-3440]],[[-2210,-740],[-2530,-1010],[-2950,-1250]]]},
 bus:{c:'#b13be0',t:'RapidBus from New Westminster Station to Brentwood',l:[[[-2760,3360],[-1670,2350],[-740,1370],[-240,880],[260,420],[810,-110]]]},
 brt:{c:'#2f7bff',t:'Bus Rapid Transit along Marine Way to 22nd Street Station',l:[[[-4520,-520],[-3690,-640],[-2600,-830]]]}};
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
 const make=()=>{const c=document.createElement('canvas'),W=c.width=2048,H=c.height=Math.round(W*ext[3]/ext[2]),x=c.getContext('2d'),m=W/ext[2];x.lineCap=x.lineJoin='round';
  for(const k of['bike','brt','bus']){x.strokeStyle=PLAN[k].c;for(const[w,a]of[[200,.18],[150,.22],[100,.3]]){x.globalAlpha=a;x.lineWidth=w*m;x.beginPath();for(const l of PLAN[k].l)l.forEach((p,i)=>x[i?'lineTo':'moveTo']((p[0]-ext[0])*m,H-(p[1]-ext[1])*m));x.stroke()}}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const mat=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  const ground=new T.Mesh(land.geometry,mat),river=new T.Mesh(new T.PlaneGeometry(ext[2],ext[3]).translate(ext[0]+ext[2]/2,ext[1]+ext[3]/2,.9),mat);
  group=new T.Group();group.add(ground,river);S.add(group)};
 key.replaceChildren(...Object.values(PLAN).map(v=>{const s=document.createElement('span'),i=document.createElement('i');i.style.background=v.c;s.append(i,v.t);return s}),Object.assign(document.createElement('p'),{textContent:'From TransLink’s 10-Year Priorities (2022). Areas are approximate. The exact streets are not decided, and funding is intended, not guaranteed.'}));
 const api={on:false,set(v){api.on=v;if(v&&!group)make();if(group)group.visible=v;button.setAttribute('aria-pressed',String(v));key.hidden=!v;redraw()}};
 button.onclick=()=>api.set(!api.on);button.hidden=false;return api}
