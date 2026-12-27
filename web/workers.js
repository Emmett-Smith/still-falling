/* Two background workers: one moves the catalogue and looks for close passes, one forecasts falls. */
const SKY_WORKER=`
let E,S,n,prim,jd0,scan=0,gen=0;
onmessage=ev=>{const m=ev.data;
  if(m.load){gen=m.gen;E=E||openEngine(m.engine);if(S)E.free(S);S=E.load(m.el);n=S.n;prim=m.prim;jd0=m.jd;scan++;postMessage({gen,ready:n})}
  if(m.key!==undefined){const rv=E.at(S,jd0,m.key/86400),er=E.i32(S.er,n),o=new Float32Array(6*n);for(let k=0;k<n;k++){if(er[k])o[6*k]=1e6;else for(let c=0;c<6;c++)o[6*k+c]=rv[6*k+c]}postMessage({gen,key:m.key,rv:o},[o.buffer])}
  if(m.scan){const my=++scan;let t=m.scan[0],end=m.scan[1];const go=()=>{if(my!==scan)return;const t1=Math.min(end,t+300),t0=performance.now(),p=E.screen(S,prim,jd0,0,t,t1,5).filter(p=>p.kms>.2);postMessage({gen,passes:p,from:t,to:t1,end,ms:performance.now()-t0});t=t1;if(t<end)setTimeout(go,0)};setTimeout(go,0)}
}`;
const FALL_WORKER=`
let E;onmessage=ev=>{const m=ev.data;E=E||openEngine(m.engine);const d=E.falls(m.M,m.start,m.Tc,m.tend);postMessage({id:m.id,d},[d.buffer])}`;
function makeWorker(code){return new Worker(URL.createObjectURL(new Blob([openEngine.toString()+"\n"+code],{type:"text/javascript"})))}
