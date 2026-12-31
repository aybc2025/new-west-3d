// "Redesign a street": pick a street or a block, lay a Narrow the Road design on it, compare with today.
import * as T from 'three';
import {KIND,DESIGNS,fitDivided} from './designs.js';
import {nearPlan} from './plan.js';
const $=s=>document.querySelector(s),el=(t,a={},...k)=>{const e=document.createElement(t);for(const i in a)i.startsWith('on')?e[i]=a[i]:a[i]!==false&&a[i]!=null&&e.setAttribute(i,a[i]===true?'':a[i]);e.append(...k.filter(x=>x!=null));return e};
const CLS=['Residential street','Collector street','Main road'],LONG={W:['West','East'],N:['North','South']};

export async function initRedesign({S,cam,C,R,sun,ter,land,treeSets,treeKind,city,go,redraw,opened,regional}){
 const data=await fetch('streets.json').then(r=>{if(!r.ok)throw Error('streets.json '+r.status);return r.json()}),N=data.names;
 // ---------- ground height, on the same triangles as the terrain mesh
 const Z=ter.z,tz=(x,y)=>{const f=Math.max(0,Math.min(ter.w-1.001,(x-ter.x)/ter.s)),g=Math.max(0,Math.min(ter.h-1.001,(ter.y-y)/ter.s)),i=f|0,j=g|0,u=f-i,v=g-j,a=j*ter.w+i,b=a+1,c=a+ter.w,d=c+1;
  return(u+v<1?Z[a]+(Z[b]-Z[a])*u+(Z[c]-Z[a])*v:Z[d]+(Z[c]-Z[d])*(1-u)+(Z[b]-Z[d])*(1-v))/10};
 // ---------- blocks
 const B=data.b.map((b,i)=>{const p=[];for(let k=0;k<b[11].length;k+=2)p.push([b[11][k]/10,b[11][k+1]/10]);let s=0;const S_=[0];for(let k=1;k<p.length;k++)S_.push(s+=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));
  const o={i,n:N[b[0]],c:b[1],w:b[2],k:b[3],m:b[4],ow:b[5],x0:b[6].map(q=>N[q]),x1:b[7].map(q=>N[q]),t0:b[8],t1:b[9],side:b[10],g:b[12]||0,p,S:S_,L:s};
  if(o.t0+o.t1>s-12)o.t0=o.t1=Math.max(0,(s-12)/2);const m=at(o,s/2);o.mid=[m[0],m[1]];o.id=(Math.round(m[0]/3+city.ids[0])*city.ids[1]+Math.round(m[1]/3+city.ids[0])).toString(36);return o});
 function at(b,s){let i=1;while(i<b.S.length-1&&b.S[i]<s)i++;const a=b.p[i-1],c=b.p[i],l=b.S[i]-b.S[i-1]||1,k=(s-b.S[i-1])/l;return[a[0]+(c[0]-a[0])*k,a[1]+(c[1]-a[1])*k,(c[0]-a[0])/l,(c[1]-a[1])/l]}
 // points every few metres with a smoothed direction: [x, y, right-hand normal x, y]
 const line=(b,s0,s1,step=3)=>{const n=Math.max(2,Math.ceil((s1-s0)/step)),o=[];for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,q=at(b,s),e=at(b,Math.max(0,s-5)),f=at(b,Math.min(b.L,s+5)),l=Math.hypot(f[0]-e[0],f[1]-e[1])||1;o.push([q[0],q[1],(f[1]-e[1])/l,-(f[0]-e[0])/l,s])}return o};
 const by=new Map();for(const b of B)by.has(b.n)?by.get(b.n).push(b):by.set(b.n,[b]);
 const byId=new Map(B.map(b=>[b.id,b]));

 // ---------- drawing
 class Bag{constructor(){this.p=[];this.c=[]}
  quad(a,b,c,d,h){this.p.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<6;i++)this.c.push(h.r,h.g,h.b)}
  mesh(f,op){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
   const nn=new Float32Array(this.p.length);for(let i=2;i<nn.length;i+=3)nn[i]=1;g.setAttribute('normal',new T.BufferAttribute(nn,3));
   const o=new T.Mesh(g,new(op?T.MeshBasicMaterial:T.MeshLambertMaterial)({vertexColors:true,side:T.DoubleSide,transparent:!!op,opacity:op||1,depthWrite:!op,polygonOffset:true,polygonOffsetFactor:-f,polygonOffsetUnits:-f*2}));o.receiveShadow=!op;return o}}
 const col=new Map(),C_=h=>{if(!col.has(h))col.set(h,new T.Color(h));return col.get(h)};
 const ribbon=(B_,L,a,b,h,c)=>{const P=L.map(q=>[a,b].map(u=>{const x=q[0]+q[2]*u,y=q[1]+q[3]*u;return[x,y,tz(x,y)+h]}));for(let i=1;i<P.length;i++)B_.quad(P[i-1][0],P[i-1][1],P[i][1],P[i][0],C_(c))};
 const root=new T.Group(),lines=new T.Group(),sel=new T.Group(),gone=new T.Group();S.add(root,lines,sel,gone);lines.visible=sel.visible=false;gone.visible=false;
 // small props, one shared shape each
 const part=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),k=C_(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
 const join=l=>{const g=new T.BufferGeometry();for(const k of['position','normal','color'])g.setAttribute(k,new T.Float32BufferAttribute(l.flatMap(q=>Array.from(q.attributes[k].array)),3));return g};
 const box=(w,l,h,x,y,z,c)=>part(new T.BoxGeometry(w,l,h).translate(x,y,z),c);
 const cone=(r,h,z,c)=>part(new T.ConeGeometry(r,h,8).rotateX(Math.PI/2).translate(0,0,z),c);
 const SHAPE={car:join([box(1.8,4.4,.75,0,0,.65,'#fff'),box(1.6,2.3,.55,0,-.2,1.28,'#2a3036')]),
  bus:join([box(2.5,12,2.5,0,0,1.6,'#f3f4f4'),box(2.54,11.4,.9,0,0,2,'#22282d'),box(2.54,12.04,.4,0,0,.7,'#2d5c94')]),
  patio:join([cone(1.35,.6,2.5,'#fff'),box(.08,.08,2.3,0,0,1.2,'#444'),box(.9,.9,.08,0,0,.75,'#6b4a35')]),
  post:join([box(.14,.14,.9,0,0,.45,'#fff')]),
  bike:join([box(.1,1.6,.6,0,0,.45,'#23282d'),box(.42,.3,.8,0,0,1.3,'#fff')])};
 const PAINT={car:['#e9eaea','#2d3135','#8b9298','#7f1f1f','#24446b','#c8c9c6'],patio:['#e8b83a','#d9e2dc','#c65b3c'],bike:['#d9552b','#2a5fa8','#e6b422'],bus:['#fff'],post:['#fff']};
 const solid=new T.MeshLambertMaterial({vertexColors:true});
 const M=new T.Matrix4(),V=new T.Vector3(),col3=new T.Color(),rnd=i=>(i*9301+49297)%233280/233280;

 // ---------- what has been chosen: block -> {d, w, k}
 const picks=new Map();let street=null,block=null,cmp=false,pos=.5,on=false;
 const picked=()=>street?(block?[block]:by.get(street)):[];
 const wk=b=>{const p=picks.get(b);return[p?.w??b.w,p?.k??b.k,p&&(p.w!=null||p.k!=null)?0:b.m]};
 const mid=(b,w,k)=>b.g?Math.max(0,Math.min(b.g,k-8,w-16)):0;
 const plan=(b,d)=>{const[w,k,m]=wk(b);return fitDivided(d,w,k,m===3?0:m,b.c,mid(b,w,k))};

 function clear(g){for(const o of g.children){o.geometry.userData.keep||o.geometry.dispose();o.dispose?.();if(o.material!==solid&&!o.material.userData.keep)o.material.dispose()}g.clear()}
 function build(){
  clear(root);const low=new Bag,mark=new Bag,X={car:[],bus:[],patio:[],post:[],bike:[],tree:[]};
  for(const[b,p]of picks){const f=plan(b,p.d);if(f.needs)continue;const[w,k,m]=wk(b),L=line(b,b.t0,b.L-b.t1),len=L[L.length-1][4]-L[0][4],n0=b.i*37;
   const put=(kind,u,gap,first,flip,skip)=>{let i=0;for(let s=first;s<len-3;s+=gap,i++){if(skip&&skip(i))continue;const q=at(b,b.t0+s),x=q[0]+q[3]*u,y=q[1]-q[2]*u;X[kind].push([x,y,tz(x,y),Math.atan2(-q[2],q[3])+(flip?Math.PI:0),n0+i*7+Math.round(u*10)])}};
   const st=f.strips,cut=p.d==='b';let nb=0;st.forEach((s,i)=>{const c=(s.a+s.b)/2,right=c>0;
    if(!(cut&&(s.t==='sidewalk'||s.t==='verge')))ribbon(low,L,s.a,s.b,.12,KIND[s.t][1]);
    const nx=st[i+1];if(nx){const raised=t=>t==='sidewalk'||t==='trees'||t==='island'||t==='verge'||t==='median',u=s.b;
     if(raised(s.t)!==raised(nx.t))ribbon(mark,L,u-.15,u+.15,.16,'#eeece4');
     else if(s.t==='travel'&&nx.t==='travel')for(let j=1;j<L.length;j+=1)ribbon(mark,[L[j-1],L[j]],u-.11,u+.11,.16,'#f0c22e');
     else if(!raised(s.t)&&!raised(nx.t))ribbon(mark,L,u-.08,u+.08,.16,'#fff')}
    if(s.t==='median'){if(s.w>=2.5)put('tree',c,12,8)}
    else if(s.t==='trees')put('tree',c,9,4+(i%2)*3);
    else if(s.t==='parking')put('car',c,6.6,5,!right,j=>rnd(n0+j*13+i)>.72);
    else if(s.t==='flex')put('patio',c,3.4,5,false,j=>j%7>3),put('car',c,23.8,22,!right);
    else if(s.t==='buffer'&&s.w<.9&&st[i-1]?.t!=='parking'&&nx?.t!=='parking'&&(st[i-1]?.t==='bike'||nx?.t==='bike'))put('post',c,5,3);
    else if(s.t==='bike')put('bike',c,41,12+(nb++)*17,!right);
    else if(s.t==='travel'){put('car',c,58,right?16:38,!right);if(b.c>0&&right)put('bus',c,190,len>90?62:len/2)}})}
  if(low.p.length){const a=low.mesh(6),c=mark.mesh(9);a.renderOrder=1;c.renderOrder=2;root.add(a,c)}
  for(const kind in SHAPE){const l=X[kind];if(!l.length)continue;SHAPE[kind].userData.keep=true;const o=new T.InstancedMesh(SHAPE[kind],solid,l.length);l.forEach((q,i)=>{M.makeRotationZ(q[3]).setPosition(q[0],q[1],q[2]+.12);o.setMatrixAt(i,M);o.setColorAt(i,C_(PAINT[kind][Math.abs(q[4])%PAINT[kind].length]))});o.castShadow=o.receiveShadow=true;o.frustumCulled=false;root.add(o)}
  if(X.tree.length){const[g,m]=treeKind[0];g.userData.keep=m.userData.keep=true;const o=new T.InstancedMesh(g,m,X.tree.length);X.tree.forEach((q,i)=>{const r=rnd(Math.abs(q[4])+3),h=6.5+r*1.6;M.makeRotationZ(r*6.28).scale(V.set(h*.6,h*.6,h)).setPosition(q[0],q[1],q[2]);o.setMatrixAt(i,M);o.setColorAt(i,col3.setRGB(.85+r*.2,.95+r*.1,.8))});o.castShadow=true;o.frustumCulled=false;root.add(o)}
  hideTrees();save();redraw(true)}

 // trees that stand where the street changes move to `gone`, which shows only on the "today" side
 let hidden=[],counted=0;const cell=new Map(),count=()=>{for(;counted<treeSets.length;counted++){const{ms,data}=treeSets[counted],c=[0,0];for(let i=0;i<data.length;i+=5){const k=data[i+4],j=c[k]++,q=(data[i]>>6)+'_'+(data[i+1]>>6);cell.has(q)||cell.set(q,[]);cell.get(q).push([data[i],data[i+1],ms[k],j,k])}}};
 function hideTrees(){count();for(const[o,j,m]of hidden)o.setMatrixAt(j,m);const old=hidden;hidden=[];clear(gone);const off=new T.Matrix4().makeScale(0,0,0),seen=new Set(),l=[[],[]]; // by kind of tree
  for(const[b,p]of picks){const f=plan(b,p.d);if(f.needs)continue;const[w,k]=wk(b),r=p.d==='b'?k/2:w/2;
   for(const q of line(b,b.t0,b.L-b.t1))for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const t of cell.get(((q[0]>>6)+a)+'_'+((q[1]>>6)+c))||[]){if(seen.has(t)||Math.hypot(t[0]-q[0],t[1]-q[1])>r+.8)continue;seen.add(t);const m=new T.Matrix4();t[2].getMatrixAt(t[3],m);l[t[4]].push(m);hidden.push([t[2],t[3],m])}}
  for(const[o,j]of hidden)o.setMatrixAt(j,off);
  for(const[o]of[...old,...hidden])o.instanceMatrix.needsUpdate=true;
  l.forEach((a,k)=>{if(!a.length)return;const[g,q]=treeKind[k];g.userData.keep=q.userData.keep=true;const o=new T.InstancedMesh(g,q,a.length);a.forEach((m,i)=>o.setMatrixAt(i,m));o.castShadow=true;o.frustumCulled=false;gone.add(o)})}

 // yellow lines on every street that can be picked, left out where a street is chosen or redesigned
 const span=new Map();let all=null;
 function drawLines(){if(!lines.children.length){const g=new Bag;for(const b of B){const n=g.p.length;ribbon(g,line(b,Math.min(b.t0,8),b.L-Math.min(b.t1,8),B.length>3000?10:3),-1.6,1.6,B.length>3000?1:.5,'#ffc400');span.set(b,[n,g.p.length])}all=new Float32Array(g.p);lines.add(g.mesh(1,.9))}
  const a=lines.children[0].geometry.attributes.position;a.array.set(all);for(const b of[...picks.keys(),...picked()])a.array.fill(0,...span.get(b));a.needsUpdate=true}
 function outline(){if(on)drawLines();clear(sel);const g=new Bag;for(const b of picked()){const[w,k]=wk(b),L=line(b,b.t0,b.L-b.t1);if(picks.has(b)&&!plan(b,picks.get(b).d).needs)continue;ribbon(g,L,-k/2-.3,-k/2+1.1,.6,'#ffc400');ribbon(g,L,k/2-1.1,k/2+.3,.6,'#ffc400')}if(g.p.length)sel.add(g.mesh(1,1))}

 // ---------- panel
 const names=[...by.keys()].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
 const list=el('datalist',{id:'rd-names'},...names.map(n=>el('option',{value:n})));
 const find=el('input',{id:'rd-street',type:'search',list:'rd-names',placeholder:'Type a street name','aria-label':'Street',autocomplete:'off'});
 const part_=el('select',{id:'rd-block','aria-label':'Part of the street'});
 const tabs=el('div',{class:'row',id:'rd-designs',role:'group','aria-label':'Design'},...Object.entries(DESIGNS).map(([k,d])=>el('button',{type:'button','data-d':k,onclick:()=>choose(k)},d.n)));
 const say=el('p',{id:'rd-say','aria-live':'polite'}),bar=el('div',{id:'rd-bar'}),ends=el('div',{id:'rd-ends'}),src=el('p',{id:'rd-src'});
 const num=(id,min,max)=>el('input',{id,type:'range',min,max,step:.1});const rw=num('rd-w',10,32),rk=num('rd-k',6,24),ow=el('output',{for:'rd-w'}),ok=el('output',{for:'rd-k'});
 const reset=el('button',{type:'button',id:'rd-reset',onclick:()=>{for(const b of picked()){const p=picks.get(b);if(p){delete p.w;delete p.k}}own=null;after()}},'Reset widths');
 const adjust=el('details',{id:'rd-adjust'},el('summary',{},'Change the widths'),el('div',{class:'rd-sl'},el('label',{for:'rd-w'},'Property line to property line'),ow,rw,el('label',{for:'rd-k'},'Between the curbs today'),ok,rk));
 const btn=(t,f,a={})=>el('button',{type:'button',onclick:f,...a},t);
 const cmpB=btn('Compare with today',()=>{cmp=!cmp;if(cmp)pos=innerWidth<900?.5:.5+290/innerWidth;ui();redraw()},{'aria-pressed':'false'}),link=btn('Copy link',async()=>{try{await navigator.clipboard.writeText(location.href);link.textContent='Link copied'}catch{link.textContent='Copy the address bar'}setTimeout(()=>link.textContent='Copy link',2200)});
 const clr=btn('Remove all',()=>{picks.clear();after()}),acts=el('div',{class:'row',id:'rd-acts'},btn('From above',()=>view(false)),btn('Along the street',()=>view(true)),cmpB,clr,link);
 const tot=el('p',{id:'rd-tot'});
 const nearT=el('span'),nearB=el('button',{type:'button',onclick:()=>{regional.set(!regional.on);ui()}}),near=el('div',{id:'rd-near'},nearT,nearB);
 const body=el('div',{id:'rd-body'},tabs,say,bar,ends,src,near,adjust,reset,acts);
 const box_=el('section',{id:'rd',hidden:true,'aria-label':'Redesign a street'},el('div',{class:'rd-head'},el('h2',{},'Redesign a street'),btn('Done',()=>open(false),{id:'rd-done'})),el('div',{class:'rd-pick'},find,part_),list,body,tot);
 $('#panel').prepend(box_);
 const openB=el('button',{id:'rd-open',type:'button',onclick:()=>open(true)},'Redesign a street');$('#hood').after(openB);
 const div=el('button',{id:'rd-div',type:'button',role:'slider',hidden:true,'aria-label':'Compare today, on the left, with the design','aria-valuemin':0,'aria-valuemax':100}),tl=el('span',{class:'rd-tag',hidden:true},'Today'),tr=el('span',{class:'rd-tag',hidden:true},'Redesigned');
 div.innerHTML='<svg viewBox="0 0 22 22" width="22" height="22" fill="none" stroke="#10241f" stroke-width="2.4" aria-hidden="true"><path d="M7 5l-6 6 6 6M15 5l6 6-6 6"/></svg>';$('#view').after(div,tl,tr);
 let own=null; // widths moved before a design is chosen

 const m2=v=>v.toFixed(2)+' m',m1=v=>(Math.round(v*10)/10).toFixed(1)+' m';
 function choose(d){let miss=0;for(const b of picked()){if(d==='a'){picks.delete(b);continue}const o=picks.get(b)||{...(own||{})};o.d=d;picks.set(b,o);if(plan(b,d).needs)miss++}after()}
 function after(){build();outline();ui()}
 const label=b=>{const a=b.x0[0],c=b.x1[0];return a&&c?`${a} to ${c}`:a||c?`${a||c} to the end`:'Whole length'};
 function select(n,b,fly){street=n;block=b||null;own=null;find.value=n||'';
  part_.replaceChildren(...(n?[el('option',{value:''},by.get(n).length>1?`Whole street (${by.get(n).length} blocks)`:'Whole street'),...(by.get(n).length>1?by.get(n).slice().sort((p,q)=>p.side==='W'?p.mid[1]-q.mid[1]:p.mid[0]-q.mid[0]).map(q=>el('option',{value:q.id},label(q))):[])]:[]));
  part_.value=b?b.id:'';part_.hidden=!n;outline();ui();if(n&&fly)view(false);redraw()}
 function bounds(){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of picked())for(const p of q.p){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}return[(a+b)/2,(c+d)/2,Math.hypot(b-a,d-c)]}
 function view(low){if(!street)return;const l=picked(),b=block||l.reduce((p,q)=>Math.hypot(q.mid[0]-bounds()[0],q.mid[1]-bounds()[1])<Math.hypot(p.mid[0]-bounds()[0],p.mid[1]-bounds()[1])?q:p);
  if(low){const s0=Math.max(0,Math.min(b.t0,b.L*.2)),a=at(b,s0),far=at(b,Math.min(b.L,s0+75)),bend=far[2]*a[2]+far[3]*a[3]<.9,e=bend?at(b,Math.min(b.L,s0+25)):far,k=bend?0:12,z=tz(a[0],a[1])+(bend?6:9);const o=b.g?b.g/2+3:0;go([a[0]-a[2]*k+a[3]*o,a[1]-a[3]*k-a[2]*o,z],[e[0]+e[3]*o,e[1]-e[2]*o,Math.min(tz(e[0],e[1])+2,z-3)],true)}
  else{let[x,y,r]=bounds();if(r>2200){x=b.mid[0];y=b.mid[1];r=1100} // a long street: its middle, not the whole city
   const d=Math.max(110,r*(cam.aspect<1?1.3:.75)),q=at(b,b.L/2);go([x-q[2]*d*.62+q[3]*d*.25,y-q[3]*d*.62-q[2]*d*.25,tz(x,y)+d*.75],[x,y,tz(x,y)],true)}}

 // the block whose widths the panel shows: the longest one; in a big city, the longest of the most common kind
 const typical=l=>{if(B.length>3000){const s={},k=q=>q.c+(q.g?'d':'');for(const q of l)s[k(q)]=(s[k(q)]||0)+q.L;const t=Object.keys(s).sort((a,c)=>s[c]-s[a])[0];l=l.filter(q=>k(q)===t)}return l.slice().sort((p,q)=>q.L-p.L)[0]};
 function ui(){
  openB.hidden=on;$('#rd').hidden=!on;body.hidden=!street;document.body.classList.toggle('rd-on',on);
  const l=picked(),b=block||typical(l),ds=new Set(l.map(q=>picks.get(q)?.d||'a')),d=ds.size===1?[...ds][0]:null;
  for(const k of tabs.children)k.setAttribute('aria-pressed',String(k.dataset.d===d));
  if(b){const show=d||'a',f=plan(b,show),no=l.filter(q=>picks.get(q)&&plan(q,picks.get(q).d).needs),[w,k]=wk(b);
   say.textContent=!d?'The blocks of this street have different designs. Pick one to use it on all of them, or choose a block.'
    :f.needs?`${DESIGNS[d].n} does not fit here. It needs at least ${f.needs}, and this ${block?'block':'street'} has ${/curbs/.test(f.needs)?m1(k):m1(w)}.`
    :d==='a'?'This is the street today. Pick a design to see it on the ground.':`${f.tag||DESIGNS[d].t} ${f.note}${no.length?` It does not fit on ${no.length} of ${l.length} blocks, which stay as they are.`:''}`;
   const changed=picks.get(b)&&(picks.get(b).w!=null||picks.get(b).k!=null)||own;
   bar.replaceChildren(...(f.needs||!d?[]:f.strips.map(s=>{const n=KIND[s.t][0];return el('div',{style:`flex:${s.w} 1 0;background:${KIND[s.t][1]};color:${/^(travel|parking|bike)$/.test(s.t)?'#fff':'#10241f'}`,title:`${n}, ${m2(s.w)}`},el('b',{},s.w<1?'':b.m&&!changed?String(+s.w.toFixed(2)):s.w.toFixed(1)),el('span',{},Math.max(...n.split(' ').map(q=>q.length))*6.2>s.w/w*(bar.clientWidth||366)?'':n))})));
   bar.setAttribute('role','img');bar.setAttribute('aria-label',f.needs?'':f.strips.map(s=>`${KIND[s.t][0]} ${m2(s.w)}`).join(', '));
   ends.replaceChildren(...(f.needs||!d?[]:[el('span',{},LONG[b.side][0]+' side'),el('span',{},m2(w)),el('span',{},LONG[b.side][1]+' side')]));
   src.textContent=(changed?'Widths you set yourself.':b.m===1?'Street width measured in the City’s map.':b.m===2?'Street width measured from City parcel and road maps.':b.m===3?`${CLS[b.c]}. From City maps: ${m1(w)} between property lines. ${b.g?`The roadways and the ${m1(mid(b,w,k))} median are estimated from the map.`:`The ${m1(k)} between curbs is assumed.`}`:`${CLS[b.c]}. The widths are assumed, not measured: ${m1(w)} between property lines, ${m1(k)} between curbs.`)+(!block&&l.some(q=>Math.abs(wk(q)[0]-w)>.15||wk(q)[1]!==k)?' Widths differ from block to block; this is '+(B.length>3000?'a typical':'the longest')+' block.':'')+(d==='a'?' Lanes and parking are typical, not surveyed.':'')+(b.ow?' Traffic runs one way here today; the designs show two-way traffic.':'');
   const R_=l.map(q=>q.near??=nearPlan(q.p)),hit=k=>R_.some(o=>o[k]==='along')?'along':R_.some(o=>o[k])?'across':'',what=block?'block':'street';
   const say2=[],has=(k,t)=>{const g=plan(b,k);return!g.needs&&g.strips.some(q=>q.t===t)},over=[];
   for(const k in city.plan){const v=city.plan[k],h=hit(k);if(h==='along'&&!v.pass)say2.push(`TransLink’s regional plan shows ${v.near} around here, running the same way as this ${what}. The exact street is not decided.`
     +(k==='bike'?has('d','bike')||has('b','bike')?` ${[has('b','bike')&&'Repaint',has('d','bike')&&'Transit corridor'].filter(Boolean).join(' and ')} would add bike lanes.`:'':v.lanes&&!plan(b,'d').needs?' Transit corridor has lanes sized for buses, but no bus-only lanes.':''));
    else if(h)over.push(v.near)}
   if(over.length&&!say2.length)say2.push(`TransLink’s regional plan shows ${over.join(' and ').replace(/ and (?=.* and )/,', ')} passing near this ${what}.`);
   near.hidden=!say2.length||!regional;nearT.textContent=say2.join(' ')+' ';nearB.textContent=regional?.on?'Hide the regional plan':'Show it on the map';
   src.className=changed||b.m&&b.m<3?'':'est';rw.max=Math.max(32,Math.ceil(b.w));rk.max=Math.max(24,Math.ceil(b.k));rw.value=own?.w??w;rk.value=own?.k??k;ow.textContent=m1(+rw.value);ok.textContent=m1(+rk.value);reset.hidden=!own&&!l.some(q=>picks.get(q)?.w!=null);adjust.hidden=d==='a'||!d}
  const len=[...picks].filter(([q,p])=>!plan(q,p.d).needs).reduce((a,[q])=>a+q.L,0),ns=new Set([...picks.keys()].map(q=>q.n)).size;
  tot.textContent=!street?'Type a street, or tap one of the yellow lines on the map.':picks.size?`Redesigned so far: ${len>=950?(len/1000).toFixed(1)+' km':Math.round(len)+' m'} on ${ns} ${ns===1?'street':'streets'}.`:'';
  tot.hidden=!tot.textContent;clr.hidden=!picks.size;cmpB.hidden=!picks.size;link.hidden=!picks.size||top!==self;if(!picks.size)cmp=false;
  cmpB.setAttribute('aria-pressed',String(cmp));const vis=on&&cmp;div.hidden=tl.hidden=tr.hidden=!vis;place();lines.visible=on&&!cmp;sel.visible=on&&!cmp}
 find.onchange=()=>{const q=find.value.trim().toLowerCase(),n=names.find(x=>x.toLowerCase()===q)||names.filter(x=>x.toLowerCase().startsWith(q)).sort((a,c)=>B.length>3000?by.get(c).length-by.get(a).length:0)[0]||names.find(x=>x.toLowerCase().includes(q))||names.find(x=>x.toLowerCase()===ordinal(q));if(q&&n)select(n,null,true);else if(q){say.textContent='';tot.hidden=false;tot.textContent=`No street called “${find.value.trim()}” here. Divided roads and very short blocks are left out.`}};
 find.onkeydown=e=>{if(e.key==='Enter')find.onchange()};
 // "12th st" -> "twelfth street"
 function ordinal(q){const O='zeroth first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' '),m=q.match(/^(e(?:ast)? )?(\d+)(?:st|nd|rd|th)?(?: (st|ave|street|avenue)\.?)?$/);if(!m||!O[m[2]])return'';const p=(m[1]?'east ':'')+O[m[2]]+' ';return names.map(n=>n.toLowerCase()).find(n=>n.startsWith(p+(m[3]?(m[3][0]==='s'?'street':'avenue'):'')))||''}
 part_.onchange=()=>select(street,part_.value?byId.get(part_.value):null,true);
 let wait;const slide=()=>{if(+rk.value>+rw.value-2.4)document.activeElement===rk?rw.value=+rk.value+2.4:rk.value=+rw.value-2.4;const v={w:+rw.value,k:+rk.value};for(const b of picked()){const p=picks.get(b);if(p)Object.assign(p,v)}clearTimeout(wait);wait=setTimeout(after,60);ow.textContent=m1(v.w);ok.textContent=m1(v.k)};rw.oninput=rk.oninput=slide;

 function open(v){on=v;if(v){opened();drawLines()}aim();C.minDistance=v?25:90;cam.near=v?2:8;cam.updateProjectionMatrix();if(!v&&cam.position.distanceTo(C.target)<90)cam.position.sub(C.target).setLength(95).add(C.target);ui();redraw(true);if(v&&!matchMedia('(pointer:coarse)').matches)find.focus({preventScroll:true})}

 // on a wide screen the panel covers the left, so the picture is centred in the rest
 function aim(){const w=innerWidth,h=R.domElement.clientHeight;if(on&&w>=900&&!document.body.classList.contains('folded'))cam.setViewOffset(w,h,-290,0,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix()}
 // ---------- compare divider
 function place(){const w=innerWidth,h=R.domElement.clientHeight;div.style.left=pos*w+'px';div.style.height=h+'px';div.setAttribute('aria-valuenow',Math.round(pos*100));tl.style.right=(1-pos)*w+26+'px';tr.style.left=pos*w+26+'px'}
 const move=p=>{pos=Math.max(.03,Math.min(.97,p));place();redraw()};let drag=false;
 div.onpointerdown=e=>{drag=true;div.setPointerCapture(e.pointerId);e.preventDefault()};div.onpointermove=e=>{if(drag)move(e.clientX/innerWidth)};div.onpointerup=div.onpointercancel=()=>drag=false;
 div.onkeydown=e=>{const k={ArrowLeft:-.03,ArrowRight:.03}[e.key];if(k){move(pos+k);e.preventDefault()}};
 addEventListener('resize',()=>{aim();place()});new ResizeObserver(()=>{aim();place();redraw()}).observe(R.domElement);

 // ---------- keep the choices in the address, so a link opens the same streets
 function save(){if(top!==self)return;const s=[...picks].map(([b,p])=>p.d+b.id+(p.w!=null?`-${Math.round(p.w*10)}-${Math.round(p.k*10)}`:'')).join('.');history.replaceState(null,'',s?'#s='+s:location.pathname+location.search)}
 function load(){const h=location.hash.match(/^#s=([\w.-]{1,40000})$/);if(!h)return;let f=null;for(const t of h[1].split('.')){const m=t.match(/^([bcd])([0-9a-z]+)(?:-(\d{2,3})-(\d{2,3}))?$/),b=m&&byId.get(m[2]);if(!b)continue;const p={d:m[1]};if(m[3]){p.w=Math.max(10,Math.min(60,m[3]/10));p.k=Math.max(6,Math.min(56,p.w-2.4,m[4]/10))}picks.set(b,p);f=f||b}
  if(f){open(true);build();select(f.n,by.get(f.n).every(b=>picks.has(b))?null:f,true)}}

 const ray=new T.Raycaster();let today=null;
 ui();setTimeout(load,0);
 return{
  /** a tap while redesigning: picks the nearest block. True when the tap was used. */
  tap(nx,ny){if(!on)return false;ray.setFromCamera(new T.Vector2(nx,ny),cam);const h=ray.intersectObjects(land)[0];if(!h)return true;const{x,y}=h.point;let best=null,bd=Math.max(16,h.distance*.02);
   for(const b of B){if(Math.abs(b.mid[0]-x)>b.L/2+40||Math.abs(b.mid[1]-y)>b.L/2+40)continue;for(let i=1;i<b.p.length;i++){const a=b.p[i-1],c=b.p[i],X=c[0]-a[0],Y=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*X+(y-a[1])*Y)/(X*X+Y*Y||1))),d=Math.hypot(x-a[0]-X*t,y-a[1]-Y*t);if(d<bd){bd=d;best=b}}}
   if(best)select(best.n,best,false);return true},
  get on(){return on},
  /** more trees have arrived: hide the ones on redesigned streets */
  trees(){if(picks.size)hideTrees()},
  /** draws the frame; with the divider on, today on the left and the designs on the right */
  render(){const w=innerWidth,h=R.domElement.clientHeight;if(!(on&&cmp)){R.render(S,cam);return}
   // each side keeps its own shadow map, redrawn only when the light or the street changed
   const fresh=R.shadowMap.needsUpdate||!today,half=()=>{R.shadowMap.needsUpdate=fresh;R.render(S,cam)},main=sun.shadow.map;
   const x=Math.round(pos*w);R.setScissorTest(true);R.setScissor(0,0,x,h);root.visible=false;gone.visible=true;sun.shadow.map=today;half();today=sun.shadow.map;
   R.setScissor(x,0,w-x,h);root.visible=true;gone.visible=false;sun.shadow.map=main;half();R.setScissorTest(false)}}}
