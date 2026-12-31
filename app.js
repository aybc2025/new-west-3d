import * as T from 'three';
import {MapControls} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/MapControls.js';
import {decorate} from './decor.js';
const $=s=>document.querySelector(s),phone=Math.min(innerWidth,innerHeight)<600;
const ROOT=new URL('.',import.meta.url).href,CITIES=[['nw','New Westminster',''],['van','Vancouver','vancouver/']];
/** Draws one city. The city object holds its texts, camera places and data files; see city.js in each city's folder. */
export async function start(city){
document.body.insertAdjacentHTML('afterbegin',((nav)=>`<canvas id="view" aria-label="3D model of ${city.name}. Drag to move, pinch or scroll to zoom, two fingers or right-drag to turn."></canvas>
<header id="top"><h1>${city.name} in 3D</h1>${nav}<div id="find"><input id="q" type="search" placeholder="Find an address or building" autocomplete="off" aria-label="Find an address or building"><div id="hits"></div></div></header>
<section id="card" hidden aria-live="polite"><button id="x" aria-label="Close"><svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" stroke-width="2"><path d="M3 3l12 12M15 3L3 15"/></svg></button><h2></h2><dl></dl><p></p></section>
<section id="panel">
<select id="hood" aria-label="Neighbourhood"><option value="">Go to a neighbourhood</option></select>
<button id="transit" type="button" aria-pressed="true" hidden>SkyTrain and RapidBus</button>
<button id="plan" type="button" aria-pressed="false" hidden>Regional plan</button>
<div id="transkey" hidden></div>
<div id="plankey" hidden></div>
<div class="row" id="places" aria-label="Views"></div>
<div class="row" id="modes" aria-label="Colour buildings by"><button data-m="photo" aria-pressed="true">Natural</button><button data-m="year" aria-pressed="false">Year built</button><button data-m="height" aria-pressed="false">Height</button><button data-m="storeys" aria-pressed="false">Storeys</button><button id="season">June 21</button></div>
<div id="key"></div>
<div id="sun"><label for="t">Sun</label><input id="t" type="range" min="6" max="21" step="0.25" value="15"><span id="clock"></span></div>
<details><summary>${city.summary}</summary><p>${city.about}</p></details>
</section>
<button id="fold" type="button" aria-expanded="true" aria-controls="panel"><span>Hide panel</span><svg width="16" height="10" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M2 2l6 6 6-6"/></svg></button>
<div id="zoom"><button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button></div>`)('<nav id="cities" aria-label="City">'+CITIES.map(([k,n,p])=>k===city.key?`<b aria-current="page">${n}</b>`:`<a href="${ROOT+p}">${n}</a>`).join('')+'</nav>'));
const fail=e=>{$('#msg').textContent='The model could not load: '+(e?.message||e)+'. Reload to try again.'};
try{
// ---------- load with real progress
const big=!!city.tiles,sizes=city.files,ground=big?['ground.jpg']:['ground00.jpg','ground01.jpg','ground10.jpg','ground11.jpg','ground_dt.jpg'];
const total=Object.values(sizes).reduce((a,b)=>a+b)*1000;let got=0;
async function get(f){const r=await fetch(/^(facade|trees\.png)/.test(f)?ROOT+f:f);if(!r.ok)throw Error(f+' '+r.status);const rd=r.body.getReader(),c=[];for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);got+=value.length;const bar=$('#bar i');if(bar)bar.style.width=Math.min(100,got/total*100)+'%'}const b=new Blob(c,{type:/jpg|png/.test(f)?'image/'+(f.endsWith('jpg')?'jpeg':'png'):'application/json'});return /jpg|png/.test(f)?createImageBitmap(b):/bin$/.test(f)?b.arrayBuffer():JSON.parse(await b.text())}
const file={};await Promise.all(Object.keys(sizes).map(async f=>file[f]=await get(f)));
const ter=file['terrain.json'],facC=file['facades.jpg'],facM=file['facademask.png'],treeImg=file['trees.png'],bridges=file['bridges.json'],water=file['water.json'],hoods=file['hoods.json'];
$('#msg').textContent='Raising '+city.count+' buildings';await new Promise(r=>setTimeout(r,30));
// ---------- scene
const R=new T.WebGLRenderer({canvas:$('#view'),antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,phone?1.75:2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=T.ACESFilmicToneMapping;
const S=new T.Scene();S.background=new T.Color('#c9d5d8');S.fog=new T.Fog('#c9d5d8',...city.fog);
const cam=new T.PerspectiveCamera(45,1,8,city.fog[1]*1.6);cam.up.set(0,0,1);
const hemi=new T.HemisphereLight('#dfe9f2','#8b8873',1.5);hemi.position.set(0,0,1);S.add(hemi);
const sun=new T.DirectionalLight('#fff',3);sun.castShadow=true;sun.shadow.mapSize.set(phone?2048:4096,phone?2048:4096);sun.shadow.bias=-.0006;S.add(sun,sun.target);
const C=new MapControls(cam,R.domElement);C.maxPolarAngle=1.5;C.minDistance=90;C.maxDistance=city.far;C.enableDamping=true;C.dampingFactor=.12;
// ---------- terrain
const canvasTex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const G=phone?3072:4096,EXT=city.ext,DT=city.centre||[0,0,1,1],muted={value:0},now={value:9999};
const base=big?canvasTex(G,Math.round(G*EXT[3]/EXT[2]),x=>x.drawImage(file['ground.jpg'],0,0,x.canvas.width,x.canvas.height)):canvasTex(G,G,x=>ground.slice(0,4).forEach((f,i)=>x.drawImage(file[f],(i&1)*G/2,(i>>1)*G/2,G/2,G/2)));
const none=new T.DataTexture(new Uint8Array(4),1,1);none.needsUpdate=true;
const fine=big?none:canvasTex(G,Math.round(G*.88),x=>x.drawImage(file['ground_dt.jpg'],0,0,G,Math.round(G*.88)));
// time-lapse: a building is folded away before its year, then rises. aq = year built, ground height
const RISE='float up=clamp(now-aq.x,0.,1.);if(up<=0.)transformed=vec3(0.,0.,-900.);else if(up<1.)transformed.z=mix(aq.y,transformed.z,up);';
function grid(i0,i1,j0,j1,ext,tex,over){
 const nx=i1-i0+1,ny=j1-j0+1,p=new Float32Array(nx*ny*3),uv=new Float32Array(nx*ny*2),ix=new Uint32Array((nx-1)*(ny-1)*6);let k=0,q=0;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=ter.x+i*ter.s,y=ter.y-j*ter.s;p[k*3]=x;p[k*3+1]=y;p[k*3+2]=ter.z[j*ter.w+i]/10;uv[k*2]=(x-ext[0])/ext[2];uv[k*2+1]=(y-ext[1])/ext[3];k++}
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;ix.set([c,d,b,c,b,a],q);q+=6}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals();
 const m=new T.MeshLambertMaterial({map:tex,polygonOffset:over,polygonOffsetFactor:0,polygonOffsetUnits:-4});
 m.onBeforeCompile=s=>{s.uniforms.mut=muted;s.fragmentShader='uniform float mut;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 ${over?'if(diffuseColor.r+diffuseColor.g+diffuseColor.b<.012||vMapUv.x<.002||vMapUv.x>.998||vMapUv.y<.002||vMapUv.y>.998)discard;':''}
 float gy=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb*.9,vec3(gy*.55+.28),mut);`)};m.customProgramCacheKey=()=>'g'+over;
 const o=new T.Mesh(g,m);o.receiveShadow=true;S.add(o);return o}
// a big city: one square of ground for each tile, all sharing the same corners. A sharper photo is laid on the near ones.
const TS=city.tiles?.size||0,tileKey=(x,y)=>Math.floor((x-ter.x)/TS)+'_'+Math.floor((ter.y-y)/TS);
function squares(tiles){const w=ter.w,h=ter.h,n=TS/ter.s,p=new Float32Array(w*h*3),nn=new Float32Array(w*h*3),uv=new Float32Array(w*h*2);
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){const x=ter.x+i*ter.s,y=ter.y-j*ter.s;p.set([x,y,ter.z[k]/10],k*3);uv.set([(x-EXT[0])/EXT[2],(y-EXT[1])/EXT[3]],k*2);
  const dx=(ter.z[k+(i<w-1?1:0)]-ter.z[k-(i?1:0)])/10/(ter.s*2),dy=(ter.z[k-(j?w:0)]-ter.z[k+(j<h-1?w:0)])/10/(ter.s*2),l=Math.hypot(dx,dy,1);nn.set([-dx/l,-dy/l,1/l],k*3)}
 const P=new T.BufferAttribute(p,3),N=new T.BufferAttribute(nn,3),U=new T.BufferAttribute(uv,2),out=[];
 for(let b=0;b*n<h-1;b++)for(let a=0;a*n<w-1;a++){const ix=[],i1=Math.min(w-1,(a+1)*n),j1=Math.min(h-1,(b+1)*n);let lo=1e9,hi=-1e9;
  for(let j=b*n;j<j1;j++)for(let i=a*n;i<i1;i++){const q=j*w+i,c=q+w,z=ter.z[q]/10;lo=Math.min(lo,z);hi=Math.max(hi,z);ix.push(c,c+1,q+1,c,q+1,q)}
  const g=new T.BufferGeometry();g.setAttribute('position',P);g.setAttribute('normal',N);g.setAttribute('uv',U);g.setIndex(new T.BufferAttribute(new Uint32Array(ix),1));
  const x0=ter.x+a*TS,y1=ter.y-b*TS;g.boundingSphere=new T.Sphere(new T.Vector3(x0+TS/2,y1-TS/2,(lo+hi)/2),Math.hypot(TS*.71,(hi-lo)/2+30));
  const near={tex:{value:none},has:{value:0},box:{value:new T.Vector4(x0,y1-TS,TS,TS)}},m=new T.MeshLambertMaterial({map:base});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{mut:muted,ntex:near.tex,nhas:near.has,nbox:near.box});s.fragmentShader='uniform float mut,nhas;uniform sampler2D ntex;uniform vec4 nbox;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 if(nhas>.5)diffuseColor.rgb=texture2D(ntex,(vMapUv*vec2(${EXT[2]}.,${EXT[3]}.)+vec2(${EXT[0]}.,${EXT[1]}.)-nbox.xy)/nbox.zw).rgb;
 float gy=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb*.9,vec3(gy*.55+.28),mut);`)};m.customProgramCacheKey=()=>'sq';
  const o=new T.Mesh(g,m);o.receiveShadow=true;S.add(o);const k=a+'_'+b;out.push(o);
  tiles.set(k,{k,x:x0+TS/2,y:y1-TS/2,z:(lo+hi)/2,near,all:[],city:[],rest:[],mesh:{},meta:city.tiles.list[k]})}
 return out}
const tiles=new Map(),land=big?squares(tiles):[grid(0,ter.w-1,0,ter.h-1,EXT,base,false)];
if(!big){const i0=Math.floor((DT[0]-ter.x)/ter.s),i1=Math.ceil((DT[0]+DT[2]-ter.x)/ter.s),j0=Math.floor((ter.y-DT[1]-DT[3])/ter.s),j1=Math.ceil((ter.y-DT[1])/ter.s);land.push(grid(i0,i1,j0,j1,DT,fine,true))}
const ring=a=>{const o=[];for(let i=0;i<a.length;i+=2)o.push(new T.Vector2(a[i]/10,a[i+1]/10));return o};
{const m=new T.MeshPhongMaterial({color:'#566c68',specular:'#7d8f8c',shininess:60,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});for(const p of water){const s=new T.Shape(ring(p[0]));s.holes=p.slice(1).map(h=>new T.Path(ring(h)));const o=new T.Mesh(new T.ShapeGeometry(s),m);o.position.z=.7;o.receiveShadow=true;S.add(o)}}
// ---------- buildings
// facade sheet: 10 styles, 4 bays by 4 floors each; mask marks where the wall colour applies
const fac=(()=>{const n=512,c=document.createElement('canvas');c.width=n;c.height=n*10;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(facM,0,0);const m=x.getImageData(0,0,n,n*10).data;x.drawImage(facC,0,0);const d=x.getImageData(0,0,n,n*10).data;for(let i=0;i<d.length;i+=4)d[i+3]=m[i];
 const t=new T.DataArrayTexture(new Uint8Array(d.buffer),n,n,10);t.format=T.RGBAFormat;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t})();
const FH=[2.9,2.8,2.75,3,3.7,3.7,5,2.7,2.7,4],BW=[3,3.4,3.6,3.3,2.5,3,5,3,3.2,4];
const cc=new Map(),rgb=h=>{if(!cc.has(h)){const c=new T.Color(h);cc.set(h,[c.r*255,c.g*255,c.b*255])}return cc.get(h)};
/** One mesh for a list of buildings. at[i]..at[i+1] are the corners of building i. In a light mesh, low buildings lose their windows. */
function build(list,{light,near}={}){
 const P=[],A=[],I=[],K=[],at=new Uint32Array(list.length+1);let n=0,bi=0; // K: 0 wall, 1 roof
 const v=(x,y,z,u,h,l,k)=>{P.push(x,y,z);A.push(u,h,l);K.push(k);return n++};
 const band=(a,c,z0,z1,u0,u1,v0,v1,l,k)=>{const p=v(a.x,a.y,z0,u0,v0,l,k),q=v(c.x,c.y,z0,u1,v0,l,k),s=v(c.x,c.y,z1,u1,v1,l,k),t=v(a.x,a.y,z1,u0,v1,l,k);I.push(p,q,s,p,s,t)};
 const gable=(b,z,rl)=>{let c=ring(b.r[0]);if(T.ShapeUtils.isClockWise(c))c=[c[1],c[0],c[3],c[2]];const e=z+b.r[1]/10,g=z+b.r[2]/10;
   const m=new T.Vector2();c.forEach(p=>m.addScaledVector(p,.25));c=c.map(p=>p.clone().sub(m).multiplyScalar(1+.8/Math.max(1,p.distanceTo(m))).add(m));
   const a=c[0].clone().add(c[3]).multiplyScalar(.5),d=c[1].clone().add(c[2]).multiplyScalar(.5),L=a.distanceTo(d),w=c[0].distanceTo(c[3]),un=d.clone().sub(a).divideScalar(L);
   if(b.r[3]){const s=Math.min(w/2,L*.42);a.addScaledVector(un,s);d.addScaledVector(un,-s)}
   const q=(p,h,k)=>v(p.x,p.y,h,0,0,k?rl:-1,k),k=b.r[3]?1:0;let i=[q(c[0],e,1),q(c[1],e,1),q(d,g,1),q(a,g,1)];I.push(i[0],i[1],i[2],i[0],i[2],i[3]);i=[q(c[2],e,1),q(c[3],e,1),q(a,g,1),q(d,g,1)];I.push(i[0],i[1],i[2],i[0],i[2],i[3]);
   I.push(q(c[1],e,k),q(c[2],e,k),q(d,g,k),q(c[3],e,k),q(c[0],e,k),q(a,g,k))};
 for(const b of list){at[bi++]=n;const z=b.z/10;b.h=b.h||Math.max(...b.t.map(t=>t[2]),b.r?b.r[2]:0)/10;const rl=big?(near?-2:-1):b.c?-2:-1;
  if(light&&b.h<14&&b.t.length===1){const[rs,,hi]=b.t[0];let R_=rs.map(ring);R_=R_.map((r,i)=>T.ShapeUtils.isClockWise(r)===(i===0)?r.reverse():r);const z1=z+hi/10;
   for(const r of R_){const o=n,m=r.length;for(const a of r)v(a.x,a.y,z-2.5,0,0,-1,0);for(const a of r)v(a.x,a.y,z1,0,0,-1,0);for(let i=0;i<m;i++){const j=(i+1)%m;I.push(o+i,o+j,o+m+j,o+i,o+m+j,o+m+i)}}
   if(!b.r){const o=n;for(const r of R_)for(const a of r)v(a.x,a.y,z1,0,0,rl,1);for(const f of T.ShapeUtils.triangulateShape(R_[0],R_.slice(1)))I.push(o+f[0],o+f[1],o+f[2])}
   else gable(b,z,rl);continue}
  for(const[rs,lo,hi,sx]of b.t){
   let R_=rs.map(ring);R_=R_.map((r,i)=>T.ShapeUtils.isClockWise(r)===(i===0)?r.reverse():r);
   const st=b.i?(sx??b.s):-1,k=sx===undefined?0:2;let z0=lo?z+lo/10:z-2.5;const z1=z+hi/10;
   for(const r of R_)for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length];let zz=z0;if(st<0){band(a,c,zz,z1,0,0,0,0,-1,k);continue}
    if(zz<z){band(a,c,zz,z,0,0,0,0,-1,k);zz=z}const l=a.distanceTo(c),fh=hi/10/Math.max(1,Math.round(hi/10/FH[st]))*4,o=i*2%4/4,uu=(q,s)=>l<BW[q]*.55?.004:Math.max(1,Math.round(l/BW[q]))/4;
    if(b.g&&zz<z+4&&z+4<z1-1){band(a,c,zz,z+4,o,o+uu(9),0,.25,9,k);zz=z+4}
    band(a,c,zz,z1,o,o+uu(st),(zz-z)/fh,(z1-z)/fh,st,k)}
   const o=n;for(const r of R_)for(const a of r)v(a.x,a.y,z1,0,0,rl,1);for(const f of T.ShapeUtils.triangulateShape(R_[0],R_.slice(1)))I.push(o+f[0],o+f[1],o+f[2])}
  if(b.r)gable(b,z,rl)}
 at[bi]=n;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('aw',new T.BufferAttribute(new Float32Array(A),3));g.setAttribute('color',new T.BufferAttribute(new Uint8Array(n*3),3,true));g.setIndex(new T.BufferAttribute(n<65536?new Uint16Array(I):new Uint32Array(I),1));
 const m=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{mut:muted,now,fac:{value:fac},t0:{value:base},t1:near?near.tex:{value:fine},tb:near?near.box:{value:new T.Vector4(...DT)},hb:near?near.has:{value:1}});s.vertexShader='attribute vec3 aw;attribute vec2 aq;uniform float now;varying float fresh;varying vec3 vw;varying vec2 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvw=aw;wp=position.xy;fresh=now>5000.?0.:1.-smoothstep(1.,5.,now-aq.x);'+RISE);
  s.fragmentShader='precision highp sampler2DArray;varying float fresh;varying vec3 vw;varying vec2 wp;uniform float mut;uniform sampler2DArray fac;uniform sampler2D t0,t1;uniform vec4 tb;uniform float hb;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec4 fc=texture(fac,vec3(vw.x,-vw.y,max(0.,floor(vw.z+.5))));vec2 ua=(wp-vec2(${EXT[0]}.,${EXT[1]}.))/vec2(${EXT[2]}.,${EXT[3]}.),ub=(wp-tb.xy)/tb.zw;
  vec3 ra=texture2D(t0,ua).rgb,rb=texture2D(t1,ub).rgb;
  if(vw.z>-.5){vec3 real=fc.rgb*mix(vec3(1.),diffuseColor.rgb,fc.a),flat_=diffuseColor.rgb*mix(.62,1.,fc.a);diffuseColor.rgb=mix(real,flat_,mut);}
  else if(vw.z<-1.5&&mut<.5${big&&!city.photoRoofs?'&&false':''}){bool in1=hb>.5&&ub.x>0.&&ub.x<1.&&ub.y>0.&&ub.y<1.&&rb.r+rb.g+rb.b>.012;diffuseColor.rgb=in1?rb:ra;}
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),fresh*.4);`)};
 const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;
 o.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});o.customDepthMaterial.onBeforeCompile=s=>{s.uniforms.now=now;s.vertexShader='attribute vec2 aq;uniform float now;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+RISE)};
 m.customProgramCacheKey=()=>'b';o.K=new Uint8Array(K);o.list=list;o.at=at;P.length=A.length=I.length=K.length=0;return o} // the shader hook keeps this scope alive, so empty the working lists
// what is in the model: city buildings with a record, the rest, and the meshes that show them now
const own=[],shown={city:[],rest:[]};let quiet=false; // quiet: the time-lapse hides what has no year
const put=(kind,o)=>{shown[kind].push(o);S.add(o);o.visible=kind==='city'||!quiet;paint(o,kind==='city'?shade_:'photo');lapse?.on&&lapse.ready(o)};
const drop=(kind,o)=>{shown[kind].splice(shown[kind].indexOf(o),1);S.remove(o);o.geometry.dispose();o.material.dispose();o.customDepthMaterial.dispose()};
const YB=[[1914,'Before 1914','#3b1f5c'],[1946,'1914 to 1945','#2f5d8c'],[1970,'1946 to 1969','#1f9088'],[1990,'1970 to 1989','#6cc067'],[2010,'1990 to 2009','#e6cf3f'],[9999,'2010 on','#f08a24']];
const HB=[[6,'Under 6 m','#e5ecd2'],[12,'6 to 12 m','#a9d3a4'],[25,'12 to 25 m','#56ab9d'],[50,'25 to 50 m','#2b7796'],[90,'50 to 90 m','#38427f'],[999,'Over 90 m','#3a1450']];
const SB=[[2,'1','#fbe3c0'],[3,'2','#f6b98a'],[4,'3','#ea8a6c'],[7,'4 to 6','#cf5a6b'],[13,'7 to 12','#9c3b78'],[25,'13 to 24','#642c74'],[999,'25 or more','#2e1a54']];
// storeys: the recorded number, or else an estimate from the measured height, fitted to buildings that have a number (houses by the middle of the roof)
// a recorded number that cannot fit the measured height (over 8 m or under 2 m for each storey) is not used
const known=b=>b.fl&&(b.new||!(b.h>14&&b.h/b.fl>8||b.h/b.fl<2))?b.fl:0,storeys=b=>known(b)||(b.sf??=Math.max(1,Math.round(b.s===7||b.s===8?((b.r?(b.r[1]+b.r[2])/20:b.h)+.4)/3.85:(b.h-2.1)/2.85)));
const LEGEND={year:['Year built',[...YB,[0,'No record','#b9bbb6']]],height:['Height',HB],storeys:['Storeys',SB]};
function paint(o,mode){const c=o.geometry.attributes.color,a=c.array;o.list.forEach((b,i)=>{let w,r;
 if(!b.i){w=rgb('#d3d0c8');r=rgb('#dedcd4')}
 else if(mode==='photo'){w=rgb('#'+b.w);r=rgb(big&&b.c?'#'+b.c:'#a3a19b')}
 else if(mode==='year')w=r=rgb(b.yr?YB.find(y=>b.yr<y[0])[2]:'#b9bbb6');
 else if(mode==='storeys'){const n=storeys(b);w=r=rgb(SB.find(y=>n<y[0])[2])}
 else w=r=rgb(HB.find(y=>b.h<y[0])[2]);
 for(let k=o.at[i];k<o.at[i+1];k++){const q=o.K[k]===1?r:o.K[k]===2&&mode==='photo'?rgb('#c4c5c2'):w;a[k*3]=q[0];a[k*3+1]=q[1];a[k*3+2]=q[2]}});c.needsUpdate=true}
let shade_='photo';
// ---------- balconies, parapets, porches, chimneys and roof units, drawn near the camera
let lapse,plan,transit;const small=[],partMat=[new T.MeshLambertMaterial({color:'#fff'}),new T.MeshPhongMaterial({color:'#9fb4b8',transparent:true,opacity:.5,shininess:90})],partCol=['#cfcdc6','#fff','#8b4534','#8f9294','#3c3834','#f1efe8'].map(c=>new T.Color(c)),cube=new T.BoxGeometry(1,1,1);
/** p: eight numbers for each box; l: where the ones to draw start */
function boxes(p,l,glass){const M=new T.Matrix4(),X=new T.Vector3(),o=new T.InstancedMesh(cube,partMat[+glass],l.length);let x=0,y=0;l.forEach((i,j)=>{M.makeRotationZ(p[i+3]/100).scale(X.set(p[i+4]/10,p[i+5]/20,p[i+6]/20)).setPosition(p[i]/10,p[i+1]/10,p[i+2]/10);o.setMatrixAt(j,M);if(!glass)o.setColorAt(j,partCol[p[i+7]]);x+=p[i]/10;y+=p[i+1]/10});
 o.castShadow=!glass;o.receiveShadow=true;o.computeBoundingSphere();o.visible=false;S.add(o);const e=[o,x/l.length,y/l.length];small.push(e);return e}
const reach=phone?1100:2000;function near_(){const p=cam.position,z=Math.max(0,p.z-60);for(const[o,x,y]of small)o.visible=!lapse?.on&&Math.hypot(p.x-x,p.y-y,z)<(big?1e9:reach)}
if(!big){const bld=file['buildings.json'],parts=file['parts.json'],by=new Map();own.push(...bld.filter(b=>b.i));put('city',build(own));put('rest',build(bld.filter(b=>!b.i)));
 for(let i=0;i<parts.length;i+=8){const k=Math.floor(parts[i]/4000)+'_'+Math.floor(parts[i+1]/4000)+(parts[i+7]===1?'g':'s');by.has(k)||by.set(k,[]);by.get(k).push(i)}
 for(const[k,l]of by)boxes(parts,l,k.endsWith('g'))}
// ---------- bridges
{const P=[],N=[];const mat=new T.MeshLambertMaterial({color:'#b9b6ae',side:T.DoubleSide,flatShading:true}),lines=[];
 const quad=(a,b,c,d)=>P.push(...a,...b,...c,...a,...c,...d);
 const box=(a,b,w)=>{a=new T.Vector3(...a);b=new T.Vector3(...b);const g=new T.BoxGeometry(w,w,a.distanceTo(b)),o=new T.Mesh(g,mat);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),b.sub(a).normalize());o.castShadow=true;S.add(o)};
 const hz=(x,y)=>{const i=Math.round((x-ter.x)/ter.s),j=Math.round((ter.y-y)/ter.s);return(ter.z[j*ter.w+i]??0)/10};
 const near=(set,x,y)=>{let m=1e9,z=0;for(const b of set)for(let i=0;i<b.p.length;i+=3){const d=(b.p[i]-x)**2+(b.p[i+1]-y)**2;if(d<m){m=d;z=b.p[i+2]}}return z};
 for(const b of bridges){const p=b.p,n=p.length/3,e=[];for(let i=0;i<n;i++){const j=Math.max(0,i-1),k=Math.min(n-1,i+1),dx=p[k*3]-p[j*3],dy=p[k*3+1]-p[j*3+1],l=Math.hypot(dx,dy)||1,s=b.w/2;const x=p[i*3],y=p[i*3+1],z=p[i*3+2],sx=dy/l*s,sy=-dx/l*s;e.push([[x-sx,y-sy,z],[x+sx,y+sy,z],[x+sx,y+sy,z-1.5],[x-sx,y-sy,z-1.5]])}
  for(let i=0;i<n-1;i++)for(let k=0;k<4;k++)quad(e[i][k],e[i][(k+1)%4],e[i+1][(k+1)%4],e[i+1][k]);
  if(!b.n)for(let i=3;i<n;i+=6){const x=p[i*3],y=p[i*3+1],z=p[i*3+2],h=hz(x,y);if(z-h>4&&h>-2&&!city.noPiers?.(b,x,y)){const s=1.1,t=z-1.4;for(const[a,c]of[[[-s,0],[s,0]],[[0,-s],[0,s]]])quad([x+a[0],y+a[1],h-1],[x+c[0],y+c[1],h-1],[x+c[0],y+c[1],t],[x+a[0],y+a[1],t])}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));const o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=true;S.add(o);
 function tower(x,y,top,vx,vy,half,dz,ends,sp,set){const l=Math.hypot(vx,vy);vx/=l;vy/=l;const sx=vy,sy=-vx;
  for(const g of[-1,1]){box([x+sx*g*half,y+sy*g*half,-3],[x+sx*g*half,y+sy*g*half,dz],6);box([x+sx*g*half,y+sy*g*half,dz],[x+sx*g*half*.55,y+sy*g*half*.55,top],4.5)}
  box([x-sx*half,y-sy*half,dz-4],[x+sx*half,y+sy*half,dz-4],4);box([x-sx*half*.6,y-sy*half*.6,top-12],[x+sx*half*.6,y+sy*half*.6,top-12],4);
  for(const[s,L]of ends){const n=Math.floor(L/sp);for(let i=1;i<=n;i++){const q=[x+vx*s*L*i/n,y+vy*s*L*i/n],z=near(set,...q);for(const g of[-1,1])lines.push(x+sx*g*half*.6,y+sy*g*half*.6,top-3-(n-i)*(top-dz)*.45/n,q[0]+sx*g*half*.85,q[1]+sy*g*half*.85,z)}}}
 for(const[x,y,top,vx,vy,half,dz,ends,sp,which]of city.towers||[])tower(x,y,top,vx,vy,half,dz,ends,sp,bridges.filter(which));
 // suspension bridge: two towers, two main cables and their hangers
 for(const{a,b,top,deck,half,back,sag,which}of city.suspension||[]){const set=bridges.filter(which),L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L,sx=uy,sy=-ux;
  for(const p of[a,b]){for(const g of[-1,1])box([p[0]+sx*g*half,p[1]+sy*g*half,-3],[p[0]+sx*g*half*.8,p[1]+sy*g*half*.8,top],4.5);for(const z of[deck-5,(deck+top)/2,top-3])box([p[0]-sx*half,p[1]-sy*half,z],[p[0]+sx*half,p[1]+sy*half,z],3)}
  for(const g of[-1,1]){let q=null;for(let s=-back[0];s<=L+back[1];s+=13){const x=a[0]+ux*s+sx*g*half*.9,y=a[1]+uy*s+sy*g*half*.9,d=near(set,x,y),t=s/L,z=s<0?top+(top-d-2)*s/back[0]:s>L?top-(top-d-2)*(s-L)/back[1]:top-4*sag*t*(1-t);if(q)lines.push(...q,x,y,z);lines.push(x,y,z,x,y,Math.min(z,d));q=[x,y,z]}}}
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lines,3));S.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:'#e9e8e2',transparent:true,opacity:.75})))}
// ---------- trees
const treeSets=[];let treeKind;{
 const tt=canvasTex(512,512,x=>x.drawImage(treeImg,0,0));
 // each tree: three crossed pictures plus one seen from above, taken from the Blender trees
 const tree=(k,top)=>{const p=[],u=[],ix=[],nn=[],v0=k?0:.5;const q=(pts,a)=>{const o=p.length/3;pts.forEach((w,i)=>{p.push(...w);nn.push(0,0,1);u.push(a/2+.004+(i===1||i===2?.492:0),v0+.004+(i>1?.492:0))});ix.push(o,o+1,o+2,o,o+2,o+3)};
  for(let i=0;i<3;i++){const c=Math.cos(i*1.047)*.52,s=Math.sin(i*1.047)*.52;q([[-c,-s,-.02],[c,s,-.02],[c,s,1.02],[-c,-s,1.02]],0)}q([[-.52,-.52,top],[.52,-.52,top],[.52,.52,top],[-.52,.52,top]],1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g};
 treeKind=[tree(0,.62),tree(1,.3)].map(g=>{const m=new T.MeshLambertMaterial({map:tt,alphaTest:.35,side:T.DoubleSide});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return[g,m]})}
/** trees: x, y, ground height in decimetres, height, kind; five numbers for each */
function plant(trees,cull){const n=trees.length/5,cnt=[0,0];for(let i=0;i<n;i++)cnt[trees[i*5+4]]++;
 const ms=treeKind.map(([g,m],k)=>{const o=new T.InstancedMesh(g,m,cnt[k]);o.castShadow=true;o.receiveShadow=false;o.frustumCulled=!!cull;return o});
 const M=new T.Matrix4(),c=new T.Color(),k=[0,0],V=new T.Vector3();for(let i=0;i<n;i++){const x=trees[i*5],y=trees[i*5+1],z=trees[i*5+2],h=trees[i*5+3],t=trees[i*5+4],r=(i*9301+49297)%233280/233280,w=!t&&h>17?h*.66:h;M.makeRotationZ(r*6.28).scale(V.set(w,w,h)).setPosition(x,y,z/10);ms[t].setMatrixAt(k[t],M);c.setRGB(.78+r*.3,.82+r*.2,.75+r*.12);ms[t].setColorAt(k[t]++,c)}
 ms.forEach(o=>{if(!o.count)return;if(cull)o.computeBoundingSphere();o.visible=!quiet;S.add(o)});const set={ms,data:trees};treeSets.push(set);return set}
if(!big)plant(file['trees.json']);
// ---------- sun, from date and hour
const seasons=[['June 21',172],['March 20',79],['Dec 21',355]];let sea=0,dirty=true,lastT=new T.Vector3(1e9,0,0),lastD=0;const sd=new T.Vector3();
function setSun(){const hr=+$('#t').value,d=seasons[sea][1],B=2*Math.PI*(d-81)/364,eq=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B),dec=23.45*Math.PI/180*Math.sin(2*Math.PI*(284+d)/365),lat=city.lat*Math.PI/180;
 const st=hr+(4*(city.lon+105)+eq)/60,H=(st-12)*15*Math.PI/180;
 sd.set(-Math.cos(dec)*Math.sin(H),Math.sin(dec)*Math.cos(lat)-Math.cos(dec)*Math.cos(H)*Math.sin(lat),Math.sin(dec)*Math.sin(lat)+Math.cos(dec)*Math.cos(H)*Math.cos(lat));
 const e=sd.z,k=T.MathUtils.smoothstep(e,-.02,.3);sun.intensity=e>0?.6+2.7*k:0;sun.color.set('#ff9a55').lerp(new T.Color('#fff4e2'),k);hemi.intensity=.4+1.9*T.MathUtils.smoothstep(e,-.12,.35);
 const bg=new T.Color('#3a4a5e').lerp(new T.Color('#c9d5d8'),T.MathUtils.smoothstep(e,-.1,.25));S.background=bg;S.fog.color=bg;
 const m=Math.round(hr*60),h=Math.floor(m/60);$('#clock').textContent=((h+11)%12+1)+':'+String(m%60).padStart(2,'0')+(h<12?' am':' pm');lastD=0;dirty=true}
function shadow(){const d=cam.position.distanceTo(C.target);if(lastT.distanceTo(C.target)<d*.08&&Math.abs(d-lastD)<d*.12)return;lastT.copy(C.target);lastD=d;const r=T.MathUtils.clamp(d*.95,350,4200),k=sun.shadow.camera;sun.target.position.copy(C.target);sun.position.copy(C.target).addScaledVector(sd,6000);k.left=k.bottom=-r;k.right=k.top=r;k.near=500;k.far=11000;k.updateProjectionMatrix();sun.shadow.normalBias=r/900;R.shadowMap.needsUpdate=true}
// ---------- camera moves
const PL=city.places;
let fly=null,VH=innerHeight;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function go(p,t){p=new T.Vector3(...p);t=new T.Vector3(...t);if(cam.aspect<1)p.sub(t).multiplyScalar(1.15).add(t);if(calm){cam.position.copy(p);C.target.copy(t);dirty=true;return}fly={p0:cam.position.clone(),t0:C.target.clone(),p,t,s:performance.now()}}
$('#places').append(...PL.map(([n,p,t])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{outline();go(p,t)};return b}));
// zoom buttons: closer to, or further from, what the camera looks at
{const[a,b]=$('#zoom').children,zoom=k=>{const p=(fly?.p||cam.position).clone(),t=(fly?.t||C.target).clone(),v=p.clone().sub(t),d=T.MathUtils.clamp(v.length()*k,C.minDistance,C.maxDistance);p.copy(t).add(v.setLength(d));if(calm){cam.position.copy(p);C.target.copy(t);dirty=true;return}fly={p0:cam.position.clone(),t0:C.target.clone(),p,t,s:performance.now(),d:350}};a.onclick=()=>zoom(.62);b.onclick=()=>zoom(1.6)}
// the panel can be put away, to see more of the map
$('#fold').onclick=()=>{const v=document.body.classList.toggle('folded');$('#fold').setAttribute('aria-expanded',String(!v));$('#fold span').textContent=v?'Show panel':'Hide panel';if(v)document.body.append($('#key'));else $('#sun').before($('#key'));size();dispatchEvent(new Event('resize'))};
// neighbourhoods, from the city's boundary map
const edge=new T.Group();S.add(edge);const edgeMat=new T.MeshBasicMaterial({color:'#ffb31a',side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-40});
function outline(h){edge.children.forEach(o=>o.geometry.dispose());edge.clear();$('#hood').value=h?h.n:'';if(h)for(const l of h.l){const p=[],ix=[],n=l.length/3;for(let i=0;i<n;i++){const j=i*3,a=Math.max(0,i-1)*3,b=Math.min(n-1,i+1)*3,dx=l[b]-l[a],dy=l[b+1]-l[a+1],q=Math.hypot(dx,dy)||1,w=innerWidth<900?8:4,sx=dy/q*w,sy=-dx/q*w;p.push(l[j]-sx,l[j+1]-sy,l[j+2],l[j]+sx,l[j+1]+sy,l[j+2]);if(i<n-1)ix.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);edge.add(new T.Mesh(g,edgeMat))}dirty=true}
$('#hood').append(...hoods.map(h=>{const o=document.createElement('option');o.value=o.textContent=h.n;return o}));
$('#hood').onchange=e=>{const h=hoods.find(k=>k.n===e.target.value);if(!h)return outline();outline(h);const d=Math.max(420,h.r*(innerWidth<900?1.95:1.35));go([h.x+d*.25,h.y-d*1.05,h.z+d*.75],[h.x,h.y-h.r*.1,h.z])};
C.addEventListener('change',()=>dirty=true);C.addEventListener('start',()=>fly=null);
// ---------- tap a building
const hl=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:'#ffb31a',transparent:true,opacity:.55,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,side:T.DoubleSide}));S.add(hl);
const nice=s=>s.toLowerCase().replace(/(^|[\s(/-])[a-z]/g,m=>m.toUpperCase());
function show(b){if(!b){$('#card').hidden=true;hl.visible=false;dirty=true;return}
 const o=shown.city.find(o=>o.list===(big?b.T.mesh.on:own)||o.list.includes(b)),i=o.list.indexOf(b),ix=o.geometry.index.array,src=o.geometry.attributes.position.array,lb=v=>{let l=0,h=ix.length/3;while(l<h){const m=l+h>>1;ix[m*3]<v?l=m+1:h=m}return l*3},cut=ix.slice(lb(o.at[i]),lb(o.at[i+1])),p=new Float32Array(cut.length*3);cut.forEach((q,k)=>{p[k*3]=src[q*3];p[k*3+1]=src[q*3+1];p[k*3+2]=src[q*3+2]});
 hl.geometry.dispose();hl.geometry=new T.BufferGeometry();hl.geometry.setAttribute('position',new T.BufferAttribute(p,3));hl.frustumCulled=false;hl.visible=true;
 $('#card h2').textContent=b.nm?nice(b.nm):b.ad?nice(b.ad):'Building';const row=[];if(b.nm&&b.ad)row.push(['Address',nice(b.ad)]);row.push(['Height',b.h.toFixed(b.new?0:1)+' m']);row.push(['Storeys',known(b)||'About '+storeys(b)]);if(b.yr)row.push(['Built',b.yr]);if(b.un)row.push(['Homes',b.un]);if(b.st)row.push(['Strata lots',b.st]);if(b.her)row.push(['Heritage','Yes']);
 $('#card dl').replaceChildren(...row.flatMap(([k,v])=>{const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=k;d.textContent=v;return[t,d]}));
 $('#card p').textContent=b.new===2?'Newer than the LiDAR. Height from records; tower outline is estimated.':b.new?'Newer than the LiDAR. Height from records.':b.ub?'Under a bridge, where the LiDAR could not see it. Height and storeys are estimated.':'Height measured by LiDAR.'+(known(b)?'':' Storeys estimated from it.');$('#card').hidden=false;dirty=true}
$('#x').onclick=()=>show();const ray=new T.Raycaster();let dn;
R.domElement.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY,e.isPrimary]});R.domElement.addEventListener('pointerup',e=>{if(!dn||!e.isPrimary||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>6)return;$('#hits').replaceChildren();
 if(plan?.tap(e.clientX/innerWidth*2-1,1-e.clientY/VH*2))return;
 ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/VH*2),cam);const at=h=>{const t=h.object.at;let l=0,r=t.length-1;while(r-l>1){const m=l+r>>1;t[m]<=h.face.a?l=m:r=m}return h.object.list[l]},h=ray.intersectObjects(shown.city);show(lapse?.on?h.slice(0,40).map(at).find(b=>lapse.shows(b)):h[0]&&at(h[0]))});
// ---------- search
const plain=s=>big?s.toLowerCase().replace(/\bwest\b/g,'w').replace(/\beast\b/g,'e').replace(/\bstreet\b/g,'st').replace(/\bavenue\b/g,'av').replace(/\bave\b/g,'av').replace(/\bdrive\b/g,'dr').replace(/\broad\b/g,'rd'):s.toLowerCase();
const names=[],index=l=>{for(const b of l)if(b.ad||b.nm)names.push([plain((b.ad||'')+' '+(b.nm||'')),b])};if(!big)index(own);
$('#q').oninput=e=>{const q=plain(e.target.value.trim());const r=q.length<2?[]:names.filter(n=>n[0].startsWith(q)).concat(names.filter(n=>!n[0].startsWith(q)&&n[0].includes(q)).sort((a,b)=>big?!!b[1].nm-!!a[1].nm:0)).slice(0,5);
 $('#hits').replaceChildren(...r.map(([,b])=>{const k=document.createElement('button');k.textContent=[b.ad&&nice(b.ad),b.nm&&nice(b.nm)].filter(Boolean).join(', ');k.onclick=()=>{const x=b.t[0][0][0][0]/10,y=b.t[0][0][0][1]/10,z=b.z/10+b.h/2,d=Math.max(260,b.h*3.4);$('#hits').replaceChildren();$('#q').blur();show(b);const lo=innerWidth<900?d*.16:0;go([x+d*.35,y-d,z+d*.65-lo],[x,y,z-lo])};return k}));if(q.length>1&&!r.length){const p=document.createElement('button');p.disabled=true;p.textContent='No match';$('#hits').append(p)}};
$('#q').onkeydown=e=>{if(e.key==='Enter')$('#hits button:not(:disabled)')?.click()};
// ---------- controls
function mode(m){shade_=m;document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));shown.city.forEach(o=>paint(o,m));muted.value=m==='photo'?0:1;
 const G_=LEGEND[m];$('#key').replaceChildren(...(G_?[Object.assign(document.createElement('b'),{textContent:G_[0]})]:[]),...(G_?.[1]||[]).map(([,t,c])=>{const s=document.createElement('span'),i=document.createElement('i');i.style.background=c;s.append(i,t);return s}),...(m==='storeys'?[Object.assign(document.createElement('p'),{textContent:'Estimated from height where there is no record.'})]:[]));size()}
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>mode(b.dataset.m));
$('#season').onclick=()=>{sea=(sea+1)%3;$('#season').textContent=seasons[sea][0];setSun()};$('#t').oninput=setSun;
function size(){const w=innerWidth,h=innerHeight,p=$('#panel').offsetHeight;document.documentElement.style.setProperty('--ph',p+'px');document.documentElement.style.setProperty('--kh',(document.body.classList.contains('folded')&&$('#key').offsetHeight?$('#key').offsetHeight+10:0)+'px');const vh=w<900?h-p:h;VH=vh;$('#view').style.height=vh+'px';R.setSize(w,vh,false);cam.aspect=w/vh;cam.updateProjectionMatrix();dirty=true}
addEventListener('resize',size);const po=new ResizeObserver(size);po.observe($('#panel'));
mode('photo');setSun();cam.position.set(...city.from[0]);C.target.set(...city.from[1]);const f=PL[0];go(f[1],f[2]);
// ---------- a big city comes in tiles: first a light version of everything, then windows, small parts, trees and sharp ground near the camera
const FAR=phone?{full:650,parts:500,trees:1500,photo:1100}:{full:1200,parts:900,trees:3200,photo:2200};let busy=0,later=0;const soon=()=>{later||=setTimeout(()=>{later=0;dirty=true},400)};const wait=[],loads=phone?3:5;
const cue=(p,f)=>{wait.push([p,f]);next()},next=()=>{while(busy<loads&&wait.length){wait.sort((a,b)=>a[0]()-b[0]());const[,f]=wait.shift();busy++;f().catch(e=>console.error(e)).finally(()=>{busy--;soon();next()})}};
const away=t=>Math.hypot(Math.max(0,Math.abs(cam.position.x-t.x)-TS/2),Math.max(0,Math.abs(cam.position.y-t.y)-TS/2),Math.max(0,cam.position.z-t.z-40));
const swap=(t,kind,l,op)=>{const old=t.mesh[kind];if(l.length){t.mesh[kind]=build(l,{near:t.near,...op});put(kind,t.mesh[kind])}else t.mesh[kind]=null;if(old)drop(kind,old)};
async function raise(t){const l=await get(city.tiles.dir+t.k+'.json');for(const b of l){b.T=t;(b.i?t.city:t.rest).push(b)}own.push(...t.city);index(t.city);t.mesh.on=t.city;swap(t,'city',t.city,{light:true});if(!phone)swap(t,'rest',t.rest,{light:true});t.up=true}
function detail(){let one=!fly;for(const t of tiles.values()){const d=away(t);if(!t.meta)continue;
  if(t.up&&one&&!t.full&&d<FAR.full&&!lapse?.on){t.full=true;swap(t,'city',t.city);swap(t,'rest',t.rest);one=false;dirty=true}
  else if(t.full&&d>FAR.full*1.7){t.full=false;swap(t,'city',t.city,{light:true});if(phone)swap(t,'rest',[]);else swap(t,'rest',t.rest,{light:true})}
  if(t.up&&one&&!t.parts&&d<FAR.parts&&!lapse?.on){const p=decorate(t.city),s=[],g=[];for(let i=0;i<p.length;i+=8)(p[i+7]===1?g:s).push(i);t.parts=[s.length&&boxes(p,s,false),g.length&&boxes(p,g,true)].filter(Boolean);one=false;dirty=true}
  else if(t.parts&&d>FAR.parts*1.7){for(const e of t.parts){small.splice(small.indexOf(e),1);S.remove(e[0]);e[0].dispose()}t.parts=null}
  if(t.meta.t&&!t.trees&&d<FAR.trees){t.trees=1;cue(()=>away(t)+400,async()=>{const v=new Uint16Array(await get(city.tiles.dir+t.k+'.bin')),n=v.length/4,a=new Float32Array(n*5),x0=t.x-TS/2,y0=t.y-TS/2;for(let i=0;i<n;i++)a.set([x0+v[i*4]/10,y0+v[i*4+1]/10,v[i*4+2]-100,(v[i*4+3]&32767)/10,v[i*4+3]>>15],i*5);t.trees=plant(a,true);plan?.trees();lastD=0})}
  if(t.trees?.ms)t.trees.ms.forEach(o=>o.visible=!quiet&&d<FAR.trees*1.15);
  if(t.meta.g&&!t.photo&&d<FAR.photo){t.photo=1;cue(()=>away(t)+200,async()=>{const i=await get(city.tiles.dir+t.k+'.jpg'),x=canvasTex(i.width,i.height,c=>c.drawImage(i,0,0));i.close();t.near.tex.value=x;t.near.has.value=1;t.photo=x})}
  else if(t.photo?.isTexture&&d>FAR.photo*1.8){t.near.has.value=0;t.near.tex.value=none;t.photo.dispose();t.photo=null}}}
let done=Promise.resolve();
if(big){const l=[...tiles.values()].filter(t=>t.meta),t0=new T.Vector3(...PL[0][1]),far=t=>Math.hypot(t.x-t0.x,t.y-t0.y);l.sort((a,b)=>far(a)-far(b));
 const first=l.slice(0,phone?8:16),rest=l.slice(first.length);await Promise.all(first.map(raise));
 done=new Promise(ok=>{let n=rest.length;if(!n)ok();rest.forEach(t=>cue(()=>away(t),()=>raise(t).finally(()=>{lastD=0;if(!--n)ok()})))})}
R.setAnimationLoop(t=>{lapse?.tick(t);if(fly){const k=Math.min(1,(performance.now()-fly.s)/(fly.d||1600)),e=1-(1-k)**3;cam.position.lerpVectors(fly.p0,fly.p,e);C.target.lerpVectors(fly.t0,fly.t,e);dirty=true;if(k===1)fly=null}
 C.update();if(dirty){dirty=false;if(big)detail();near_();shadow();transit?.tick(cam,VH);plan?plan.render():R.render(S,cam)}});
R.render(S,cam);$('#load').style.opacity=0;setTimeout(()=>$('#load').remove(),450);window.__ok=1;window.__go=go;
// ---------- redesign a street; the city works without it if it cannot load
let regional=null;const redraw=shade=>{if(shade)lastD=0;dirty=true};
import('./transit.js').then(m=>m.initTransit({S,button:$('#transit'),key:$('#transkey'),redraw})).then(t=>{transit=t;t.hush(!!lapse?.on)}).catch(e=>console.error('The transit lines are unavailable:',e));
import('./plan.js').then(m=>{regional=m.initPlan({S,lines:city.plan,land,ext:EXT,button:$('#plan'),key:$('#plankey'),redraw})}).catch(e=>console.error('The regional plan is unavailable:',e)).then(()=>import('./redesign.js')).then(m=>m.initRedesign({regional,S,cam,C,R,sun,ter,land,go,treeSets,treeKind,city,opened(){show();outline()},redraw})).then(p=>{plan=p;window.__plan=p;dirty=true}).catch(e=>console.error('Street redesign is unavailable:',e));
done.then(()=>import('./lapse.js')).then(m=>{let before;lapse=m.initLapse({S,meshes:shown.city,list:own,first:city.lapse.first,view:city.lapse.view,now,bands:YB,calm,go,redraw,opened(){show();outline()},hide(v){quiet=v;transit?.hush(v);shown.rest.forEach(o=>o.visible=!v);treeSets.forEach(t=>t.ms.forEach(o=>o.visible=!v))},colour(v){if(v){before=shade_;mode('year')}else mode(before)}});window.__lapse=lapse}).catch(e=>console.error('The time-lapse is unavailable:',e));
}catch(e){fail(e);console.error(e)}}
