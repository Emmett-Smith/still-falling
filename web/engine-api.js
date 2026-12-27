/* Loads the compiled C (orbit model, close-pass search, fall forecast). Used by the page and by its workers. */
function openEngine(b64){
  const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),x=new WebAssembly.Instance(new WebAssembly.Module(bin),{}).exports;x._initialize();
  const f64=(p,n)=>new Float64Array(x.memory.buffer,p,n),u8=(p,n)=>new Uint8Array(x.memory.buffer,p,n),i32=(p,n)=>new Int32Array(x.memory.buffer,p,n),SZ=x.sat_size();
  const E={x,f64,u8,i32};
  /* el: flat list of 9 numbers per object */
  E.load=el=>{const n=el.length/9,p=x.malloc(el.length*8);f64(p,el.length).set(el);const s=x.malloc(SZ*n);x.sats_load(s,p,n);x.free(p);return{s,n,rv:x.malloc(48*n),er:x.malloc(4*n)}};
  E.at=(S,jd,jf)=>{x.sats_at(S.s,S.n,jd,jf,S.rv,S.er);return f64(S.rv,6*S.n)};
  E.free=S=>{x.free(S.s);x.free(S.rv);x.free(S.er)};
  E.screen=(S,prim,jd,jf,a,b,lim,max=60000)=>{const p=x.malloc(S.n),o=x.malloc(32*max);u8(p,S.n).set(prim);const n=Math.min(max,x.screen(S.s,S.n,p,jd,jf,a,b,lim,o,max)),out=[];const I=i32(o,n*8),D=f64(o,n*4);for(let k=0;k<n;k++)out.push({a:I[k*8],b:I[k*8+1],t:D[k*4+1],km:D[k*4+2],kms:D[k*4+3]});x.free(p);x.free(o);return out};
  let air=false;
  /* days until each piece falls (-1: later than tend). M: a,e,i(deg),B per piece; start: days after 2000 */
  E.falls=(M,start,Tc,tend)=>{if(!air){x.air_init();air=true}const p=x.malloc(Tc.length*8);f64(p,Tc.length).set(Tc);const z=x.malloc(16),n=start.length,out=new Float64Array(n);for(let k=0;k<n;k++)out[k]=x.decay(M[4*k],M[4*k+1],M[4*k+2]*Math.PI/180,M[4*k+3],start[k],p,Tc.length,z,0,z,tend);x.free(p);x.free(z);return out};
  /* size of one orbit (km) at each asked day */
  E.shrink=(m,start,Tc,days)=>{if(!air){x.air_init();air=true}const p=x.malloc(Tc.length*8),q=x.malloc(days.length*8),a=x.malloc(days.length*8);f64(p,Tc.length).set(Tc);f64(q,days.length).set(days);x.decay(m[0],m[1],m[2]*Math.PI/180,m[3],start,p,Tc.length,q,days.length,a,days[days.length-1]+1);const r=Array.from(f64(a,days.length));x.free(p);x.free(q);x.free(a);return r};
  return E;
}
/* sunlight and magnetic index by month -> temperature of the thin upper air */
function airHeat(f,k){const n=f.length,T=new Float64Array(n);for(let i=0;i<n;i++){const s=(f[Math.max(0,i-1)]+f[i]+f[Math.min(n-1,i+1)])/3;T[i]=379+3.24*s+1.3*(f[i]-s)+28*k[i]+.03*Math.exp(k[i])}return T}
if(typeof module!=="undefined")module.exports={openEngine,airHeat};
