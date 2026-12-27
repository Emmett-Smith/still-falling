/* Unpacks wreck.js and now.js, and places each piece of the wreck at any moment. */
const MU=398600.4418,RE=6378.137,TAU=2*Math.PI,RAD=Math.PI/180;
const D=(()=>{
  const bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
  const W=WRECK,rb=bytes(W.rec).buffer,V=new DataView(rb),NR=rb.byteLength/32,R={t:new Float64Array(NR)};
  for(const k of"aeiOwM")R[k]=new Float64Array(NR);
  for(let r=0;r<NR;r++){R.t[r]=V.getFloat64(r*32,true);let c=8;for(const k of"aeiOwM"){R[k][r]=V.getFloat32(r*32+c,true)*(k==="a"||k==="e"?1:RAD);c+=4}}
  const P=new Float64Array(bytes(W.pcs).buffer),C=W.cols,n=W.n,pieces=[];
  for(let k=0;k<n;k++){const p=P.subarray(k*C,k*C+C);pieces.push({k,id:p[0],party:p[1],at:p[2],len:p[3],down:p[4],kicked:p[5],dv:[p[6],p[7],p[8]],m:[p[9],p[10],p[11],p[12]],start:p[13]})}
  /* first days: a free flight from the crash point with each piece's own kick */
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a));
  function elements(r,v){const h=cross(r,v),R0=len(r),q=cross(v,h).map((x,c)=>x/MU-r[c]/R0),e=len(q),a=1/(2/R0-dot(v,v)/MU),i=Math.acos(h[2]/len(h)),O=Math.atan2(h[0],-h[1]),n1=[Math.cos(O),Math.sin(O),0],n2=cross(h.map(x=>x/len(h)),n1),w=Math.atan2(dot(q,n2),dot(q,n1)),u=Math.atan2(dot(r,n2),dot(r,n1)),f=u-w,E=2*Math.atan(Math.sqrt((1-e)/(1+e))*Math.tan(f/2));return{a,e,i,O,w,M:E-e*Math.sin(E)}}
  for(const p of pieces){const rv=W.rv[p.party],v=[0,1,2].map(c=>rv[3+c]+p.dv[c]);p.f=elements(W.rc,v);if(!(p.f.e<.3)||p.f.a*(1-p.f.e)<6400)p.f=elements(W.rc,rv.slice(3));p.cur=p.at;p.ph=0}
  const whole=W.rv.map(rv=>elements(W.rc,rv.slice(3)));
  return{W,R,pieces,n,elements,whole,cross,dot,len,bytes};
})();
/* slow turning of an orbit from Earth's bulge, radians a day */
function drift(a,e,i){const n=Math.sqrt(MU/(a*a*a))*86400,q=1.5*.00108263*(6378.137/(a*(1-e*e)))**2*n,c=Math.cos(i),s2=1-c*c;return{n,O:-q*c,w:q*(2-2.5*s2),M:n+q*Math.sqrt(1-e*e)*(1-1.5*s2)}}
function place(a,e,i,O,w,M,o,k){M%=TAU;let E=M+e*Math.sin(M);for(let j=0;j<3;j++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),cw=Math.cos(w),sw=Math.sin(w),X=x*cw-y*sw,Y=x*sw+y*cw,cO=Math.cos(O),sO=Math.sin(O),ci=Math.cos(i),si=Math.sin(i);o[k]=X*cO-Y*ci*sO;o[k+1]=X*sO+Y*ci*cO;o[k+2]=Y*si}
/* size of piece p's orbit t days after the crash; 0 once it is down */
function sizeAt(p,t){
  const R=D.R;if(p.down>=0&&t>=p.down)return 0;let j=p.cur;const end=p.at+p.len-1;if(t<R.t[j])j=p.at;while(j<end&&R.t[j+1]<=t)j++;p.cur=j;
  if(t<=R.t[p.at])return R.a[p.at];
  if(j<end){const f=(t-R.t[j])/(R.t[j+1]-R.t[j]);return R.a[j]+f*(R.a[j+1]-R.a[j])}
  if(p.down>=0){const T=Math.max(p.down-R.t[end],1),f=Math.min(1,(t-R.t[end])/T),lo=RE+130;return lo+(Math.max(R.a[end],lo)-lo)*Math.pow(1-f,.42)}
  return R.a[end];
}
if(typeof module!=="undefined")module.exports={D,drift,place,sizeAt};
