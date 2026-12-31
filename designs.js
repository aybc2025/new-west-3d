// The Narrow the Road street designs, fitted to any street. Pure functions, no 3D here.
// w = metres between property lines, k = metres between the curbs. Strips run left to right and add up to w.
// On 12th Street (w 19.80, k 13.04, sidewalks 3.71 and 3.05) they give exactly the campaign's designs.
export const KIND={sidewalk:['Sidewalk','#c9c2b2'],verge:['Grass verge','#8fa56a'],trees:['Trees','#6f9440'],flex:['Patios, loading','#c07a52'],parking:['Parking','#5b6064'],
 travel:['Traffic lane','#41464a'],buffer:['Buffer','#a3a7aa'],island:['Curb','#e6e2d8'],bike:['Bike lane','#1f9f7d'],median:['Median','#7f9a58']};
export const DESIGNS={
 a:{n:'Today'},
 b:{n:'Repaint',t:'Paint and posts. The curbs stay where they are.'},
 c:{n:'Great Street',t:'Wider sidewalks, two rows of trees, space for patios and loading.'},
 d:{n:'Transit corridor',t:'Bike lanes behind a curb, trees, lanes sized for buses. No street parking.'}};
const r2=v=>Math.round(v*100)/100;
/** Sidewalk widths today, left and right. 12th Street's were measured; elsewhere the space is split evenly. */
export const walks=(w,k,m)=>m===1?[r2((w-k)*3.71/6.76),r2((w-k)*3.05/6.76)]:[r2((w-k)/2),r2((w-k)/2)];

function repaint(w,k,m){
 const[l,r]=walks(w,k,m);let x;
 if(k>=15.4){const e=(k-15.4)/2,b=Math.min(.6,e),g=Math.min(.4,e-b),rest=e-b-g; // parking on both sides
  const half=[['bike',1.7+g],['buffer',.5+b],['parking',2.2],['travel',3.3+rest]];x=[...half,...half.slice().reverse()]}
 else if(k>=12.8){const e=k-13.04,b=Math.max(.3,.34+e/2);x=[['bike',1.7],['buffer',b],['travel',3.3],['travel',3.3],['parking',2.2],['buffer',k-12.2-b],['bike',1.7]]}
 else if(k>=10.2){const e=(k-10.2)/2,v=Math.min(.1,e),b=Math.min(.7,e-v),g=e-v-b;x=[['bike',1.6+g],['buffer',.3+b],['travel',3.2+v],['travel',3.2+v],['buffer',.3+b],['bike',1.6+g]]}
 else if(k>=7.6){const v=Math.min(3.3,(k-2.1)/2),b=k-2.1-2*v;x=[['travel',v],['travel',v],...(b>.02?[['buffer',b]]:[]),['parking',2.1]]}
 else return{needs:'7.6 m between the curbs'};
 return{x:[['sidewalk',l],...x,['sidewalk',r]],note:k<10.2?'There is no room for bike lanes between these curbs, so this narrows the lanes and keeps parking on one side.':k<12.8?'Bike lanes on both sides fit only without street parking.':k<15.4?'Parking stays on one side only.':'Parking fits on both sides.'}}
function great(w,cls){
 const lanes=[['travel',3.3],['travel',3.3]];
 if(w>=15.4){let s=(w-11.8)/2,t=1.5,f=2.2;if(s>4.5){const e=s-4.5;s=4.5;t+=Math.min(1,e);s+=Math.max(0,e-1)}
  return{x:[['sidewalk',s],['trees',t],...lanes,[cls?'flex':'parking',f],['trees',t],['sidewalk',s]],tag:cls?'':'Wider sidewalks and two rows of street trees.',note:cls?'One curb zone holds patios, loading and some parking.':'Parking stays on one side only.'}}
 if(w>=12.4){const v=Math.min(3.3,3+(w-12.4)/2),s=(w-3-2*v)/2;return{x:[['sidewalk',s],['trees',1.5],['travel',v],['travel',v],['trees',1.5],['sidewalk',s]],tag:'Two rows of street trees beside the sidewalks.',note:'This street is too narrow for patios as well as trees.'}}
 return{needs:'12.4 m between property lines'}}
function transit(w){
 if(w<17.4)return{needs:'17.4 m between property lines'};
 let s=(w-13.8)/2,t=1.2;if(s>4){const e=s-4;t+=Math.min(1.3,e);s=4+Math.max(0,e-1.3)}
 const half=[['sidewalk',s],['trees',t],['bike',1.8],['island',.6],['travel',3.3]];return{x:[...half,...half.slice().reverse()],note:''}}
/** The same for a divided street: g metres in the middle are a median, and stay. */
export function fitDivided(d,w,k,m,cls,g){const f=fit(d,w-g,k-g,m,cls);if(f.needs||g<.5)return f;
 const i=f.strips.findIndex((s,j)=>s.t==='travel'&&f.strips[j+1]?.t==='travel'),x=f.strips.slice();x.splice(i+1,0,{t:'median',w:g});let u=-w/2;return{...f,strips:x.map(s=>({t:s.t,w:s.w,a:u,b:u+=s.w}))}}
/** cls: 0 for a residential street, 1 or more for a busier one.
    {strips:[{t,w,a,b}], note} with a..b measured from the middle of the street, or {needs} when it does not fit. */
export function fit(d,w,k,m=0,cls=1){
 const[l,r]=walks(w,k,m),lane=Math.max(2.7,(k-(k>=10.2?4.8:k>=7.8?2.4:0))/2),pk=k>=10.2?[2.4,2.4]:k>=7.8?[0,2.4]:[0,0];
 const q=d==='b'?repaint(w,k,m):d==='c'?great(w,cls):d==='d'?transit(w):{x:[['sidewalk',l],['parking',pk[0]],['travel',lane],['travel',lane],['parking',pk[1]],['sidewalk',r]].filter(s=>s[1]>0),note:''};
 if(q.needs)return q;// where the curbs stay, a wide side is a normal sidewalk plus the grass beside the road
 if((d==='a'||d==='b')&&!m){const g=(s,i)=>s[1]>3.9?(i?[['verge',s[1]-1.8],['sidewalk',1.8]]:[['sidewalk',1.8],['verge',s[1]-1.8]]):[s];q.x=[...g(q.x[0],0),...q.x.slice(1,-1),...g(q.x[q.x.length-1],1)]}
 let u=-w/2;return{note:q.note,tag:q.tag,strips:q.x.map(([t,v])=>({t,w:v,a:u,b:u+=v}))}}
