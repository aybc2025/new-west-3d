// Balconies, parapets, doors, porches, chimneys and roof units, worked out from each building's shape, type and age.
// They are illustrative. Only the shape of the building underneath is measured.
const FLOOR=[2.9,2.8,2.75,3];
/** Eight numbers for each box: x, y, z (decimetres), turn (1/100 rad), length (1/10 m), depth and height (1/20 m), colour.
    Colours: 0 concrete, 1 glass railing, 2 brick, 3 metal, 4 dark, 5 white. */
export function decorate(list){
 const out=[],box=(x,y,z,a,l,d,h,c)=>out.push(Math.round(x*10),Math.round(y*10),Math.round(z*10),Math.round(a*100),Math.round(l*10),Math.max(1,Math.round(d*20)),Math.max(1,Math.round(h*20)),c);
 for(const b of list){const s=b.s,z=b.z/10,r0=b.t[0][0][0],seed=Math.abs(r0[0]*7919+r0[1]*104729)%1000/1000;
  // walls of a ring, anticlockwise: start, direction, length, outward normal
  const walls=r=>{let A=0;const n=r.length/2,o=[];for(let i=0;i<n;i++){const j=(i+1)%n;A+=r[i*2]*r[j*2+1]-r[j*2]*r[i*2+1]}
   for(let i=0;i<n;i++){const j=(i+1)%n,p=[r[i*2]/10,r[i*2+1]/10],q=[r[j*2]/10,r[j*2+1]/10],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1e-6,u=[(q[0]-p[0])/l,(q[1]-p[1])/l],k=A>0?1:-1;o.push({p,u,l,n:[u[1]*k,-u[0]*k],a:Math.atan2(u[1],u[0])})}return o};
  const on=(w,t,off)=>[w.p[0]+w.u[0]*t+w.n[0]*off,w.p[1]+w.u[1]*t+w.n[1]*off];
  if(s<=3)for(const[rs,lo,hi]of b.t){const h=(hi-lo)/10,fh=FLOOR[s];if(h<5.5||s===1&&seed<.35)continue;
   const W=walls(rs[0]).filter(w=>w.l>5.5).sort((p,q)=>q.l-p.l).slice(0,h>40?4:6),n=Math.max(1,Math.round(h/fh)),f=h/n;
   for(const w of W){const long=h>36,bays=long?1:Math.min(6,Math.max(1,Math.floor(w.l/7.2))),L=long?Math.min(w.l*.62,14):3.1;
    for(let k=lo?0:1;k<n;k++)for(let i=0;i<bays;i++){const t=w.l*(i+.5)/bays,zz=z+lo/10+k*f,c=on(w,t,.72),g=on(w,t,1.4);box(c[0],c[1],zz,w.a,L,1.45,.18,s===2?5:0);box(g[0],g[1],zz+.6,w.a,L,.06,1.02,1)}}}
  if(s<=6&&!b.r)for(const[rs,lo,hi]of b.t){if(hi-lo<30&&lo)continue;for(const w of walls(rs[0]))if(w.l>2.5){const c=on(w,w.l/2,-.12);box(c[0],c[1],z+hi/10+.35,w.a,w.l,.24,.7,s===4?2:s===6?3:0)}}
  const top=b.t[b.t.length-1];
  if(s<=6&&!b.r&&(b.a||0)>260){const r=top[0][0],n=r.length/2;let x=0,y=0;for(let i=0;i<n;i++){x+=r[i*2]/10/n;y+=r[i*2+1]/10/n}const w=walls(r).sort((p,q)=>q.l-p.l)[0],m=Math.min(4.5,w.l*.2);
   if(b.t.length===1)box(x,y,z+top[2]/10+1.2,w.a,m*1.6,m,2.4,3);if(w.l>22)box(x+w.u[0]*w.l*.22,y+w.u[1]*w.l*.22,z+top[2]/10+.7,w.a,2.6,2,1.4,3)}
  if(s>=7&&b.t.length===1){const W=walls(r0),w=W[b.f??0]||W[0],eave=b.t[0][2]/10;
   if(w.l>3.4){const t=w.l*(seed<.5?.3:.68),d=on(w,t,.05),p=on(w,t,.8),deep=1.5,porch=(b.yr||1950)<1945||seed>.55;box(d[0],d[1],z+1.4,w.a,.95,.1,2.05,seed<.3?2:seed<.7?4:5);box(p[0],p[1],z+.18,w.a,porch?2.9:1.7,deep,.36,0);
    if(porch&&eave>2.9){const g=on(w,t,.85);box(g[0],g[1],z+2.85,w.a,3.1,1.8,.16,4);for(const k of[-1.35,1.35]){const q=on(w,t+k,1.5);box(q[0],q[1],z+1.6,w.a,.16,.16,2.5,5)}}}
   if(b.r&&((b.yr||1950)<1975?seed<.75:seed<.25)){const c=b.r[0],x=(c[0]+c[2]+c[4]+c[6])/40,y=(c[1]+c[3]+c[5]+c[7])/40,ux=(c[2]-c[0])/10,uy=(c[3]-c[1])/10,k=(seed<.4?-1:1)*(b.r[3]?.12:.27),a=Math.atan2(uy,ux);box(x+ux*k-Math.sin(a)*.8,y+uy*k+Math.cos(a)*.8,z+b.r[2]/10+.15,a,.8,.7,1.8,2)}}}
 return out}
