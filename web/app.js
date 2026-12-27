const $=s=>document.querySelector(s),el=(t,a={},...k)=>{const e=document.createElement(t);for(const n in a)n.startsWith("on")?e.addEventListener(n.slice(2),a[n]):n==="html"?e.innerHTML=a[n]:e.setAttribute(n,a[n]);e.append(...k);return e};
const App=(()=>{
  const {W,R,pieces,cross,dot,len}=D,CR=W.cr,ms=t=>(t+CR-2440587.5)*864e5,smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,x)=>a+(b-a)*x,norm=v=>{const l=len(v);return v.map(x=>x/l)},still=matchMedia("(prefers-reduced-motion:reduce)").matches;
  const E=openEngine(ENGINE),C=Scene.C,S={mode:"crash",t:0,play:true,rate:1,s:0,sel:null,sun:"noaa",flux:120};
  const END=(Date.UTC(2026,11,26)-ms(0))/864e5,num=n=>n.toLocaleString("en");

  /* ---------- the wreck ---------- */
  const nW=D.n,abs=new Float64Array(3*nW),old=new Float64Array(3*nW),WA=Scene.wreck.A,up=new Uint8Array(nW).fill(1);let fast=false,ts=0,snap=1;
  const COL=[[1,.81,.36],[1,.48,.4]],common=D.whole.map(w=>drift(w.a,w.e,w.i).O),tmp=[0,0,0],CAP=.012;
  function moveWreck(t,dt,rate){
    const go=rate>CAP*1.5;if(go!==fast){fast=go;ts=t;if(!go){old.set(abs);snap=0}}
    snap=Math.min(1,snap+dt*2);const near=smooth(9000,2000,C.dist),sel=S.sel;
    for(let k=0;k<nW;k++){const p=pieces[k];let a=sizeAt(p,t);const c=COL[p.party],hit=sel&&sel.k===k;
      if(!a){if(up[k]){up[k]=0;if(S.play&&fast&&S.mode==="years")Scene.burn(abs.subarray(3*k,3*k+3))}WA.size.array[k]=0;abs[3*k]=1e9;continue}
      up[k]=1;let e,i,O,w,M,n;
      if(t<3){const f=p.f,d=drift(f.a,f.e,f.i);e=f.e;i=f.i;O=f.O+d.O*t;w=f.w+d.w*t;M=f.M+d.M*t;n=d.n;a=f.a}
      else{const j=p.cur;e=R.e[j];i=R.i[j];const d=drift(a,e,i),q=t-R.t[j];O=R.O[j]+d.O*q;w=R.w[j]+d.w*q;M=R.M[j]+drift(R.a[j],e,i).M*q;n=d.n}
      if(fast){p.ph+=n*Math.min(rate,CAP)*dt;M=p.ph;O-=common[p.party]*(t-ts)}else p.ph=M;
      if(a*(1-e)<RE+90)e=0;
      place(a,e,i,O,w,M,abs,3*k);if(snap<1)for(let c=0;c<3;c++)abs[3*k+c]=mix(old[3*k+c]>1e8?abs[3*k+c]:old[3*k+c],abs[3*k+c],smooth(0,1,snap));
      WA.size.array[k]=hit?11:3.1+near*2.2;WA.col.array[4*k]=hit?1:c[0];WA.col.array[4*k+1]=hit?1:c[1];WA.col.array[4*k+2]=hit?1:c[2];WA.col.array[4*k+3]=hit?1:.92;
    }
    const o=C.at,P=WA.position.array;for(let k=0;k<3*nW;k++)P[k]=abs[k]-o[k%3];for(const k in WA)WA[k].needsUpdate=true}

  /* ---------- two satellites meeting: used for the 2009 crash and for today's close calls ---------- */
  const pair={S:null,jd:0,jf:0,fix:[0,0,0]};
  function openPair(els,jd,jf,meet){if(pair.S)E.free(pair.S);pair.S=E.load(els.flat());pair.jd=jd;pair.jf=jf;pair.fix=[0,0,0];const q=E.at(pair.S,jd,jf);if(meet)pair.fix=[0,1,2].map(c=>q[c]-q[6+c]);pair.kms=Math.hypot(q[3]-q[9],q[4]-q[10],q[5]-q[11])}
  function pairAt(s){const q=E.at(pair.S,pair.jd,pair.jf+s/86400);return{a:[q[0],q[1],q[2]],b:[0,1,2].map(c=>q[6+c]+pair.fix[c]),va:[q[3],q[4],q[5]],vb:[q[9],q[10],q[11]]}}
  function orbitLine(l,k,jd,jf){const p=[],per=TAU/Math.sqrt(MU/7200**3);let q0=E.at(pair.S,jd,jf),r=Math.hypot(q0[6*k],q0[6*k+1],q0[6*k+2]),v2=q0[6*k+3]**2+q0[6*k+4]**2+q0[6*k+5]**2,a=1/(2/r-v2/MU),T=TAU*Math.sqrt(a**3/MU);for(let i=0;i<=360;i++){const q=E.at(pair.S,jd,jf+T*i/360/86400);p.push(q[6*k]+(k?pair.fix[0]:0),q[6*k+1]+(k?pair.fix[1]:0),q[6*k+2]+(k?pair.fix[2]:0))}l.pts=p}
  function pose(g,p,v){const o=C.at,z=norm(p),x=norm(v),y=norm(cross(z,x)),x2=cross(y,z);g.position.set(p[0]-o[0],p[1]-o[1],p[2]-o[2]);g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...x2),new THREE.Vector3(...y),new THREE.Vector3(...z)))}

  /* ---------- tags over the picture ---------- */
  const tagBox=$("#tags"),tags={};function tag(k,p,text,color,dx=12,left=false){let d=tags[k];if(!d){d=tags[k]=el("div");tagBox.append(d)}if(!p){d.style.display="none";return}const q=Scene.project(p);if(!q.ok){d.style.display="none";return}d.style.display="";if(d.textContent!==text)d.textContent=text;d.style.color=color;d.style.transform=`translate(${Math.round(left?q.x-dx-d.offsetWidth:q.x+dx)}px,${Math.round(q.y-11)}px)`}
  const say=t=>{const l=$("#line");if(l.textContent!==t)l.textContent=t},far=km=>km>=100?num(Math.round(km))+" km":km>=1?km.toFixed(1)+" km":Math.max(1,Math.round(km*1000))+" m";

  /* ---------- camera ---------- */
  let userZoom=1,turn=[0,0],goal=null;
  function rot(v,k,a){const c=Math.cos(a),s=Math.sin(a),d=dot(k,v)*(1-c),x=cross(k,v);return[0,1,2].map(i=>v[i]*c+x[i]*s+k[i]*d)}
  function ease(v,g,f){return norm(v.map((x,i)=>x+(g[i]-x)*f))}
  function applyTurn(){if(turn[0]||turn[1]){C.dir=rot(C.dir,C.up,-turn[0]);const side=norm(cross(C.up,C.dir)),d=rot(C.dir,side,-turn[1]);if(Math.abs(dot(d,C.up))<.985)C.dir=d;turn=[0,0]}}
  const sunAt=t=>{const n=t+CR-2451545,L=(280.46+.9856474*n)*RAD,g=(357.528+.9856003*n)*RAD,l=L+(1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=23.439*RAD;return[Math.cos(l),Math.cos(e)*Math.sin(l),Math.sin(e)*Math.sin(l)]};
  const gst=t=>((280.46061837+360.98564736629*(t+CR-2451545))%360)*RAD;let spin=gst(0),lastRate=0;
  function sky(t,dt,rate){if(rate>CAP*1.5)spin+=TAU*Math.min(rate,CAP)*dt;else spin=gst(t);Scene.earth.rotation.z=spin;if(rate<=.5)Scene.sun.value.set(...sunAt(t))}

  /* ---------- 1. the crash ---------- */
  const crashDir=(()=>{const u=norm(W.rc),v=norm(W.rv[0].slice(3)),r=norm(W.rv[1].slice(3).map((x,i)=>x-W.rv[0][3+i])),s=norm(cross(r,u));return norm(u.map((x,i)=>.4*x+.9*s[i]+.1*r[i]))})(),wideDir=norm([W.rc[0]*.2+W.rc[1],W.rc[1]*.2-W.rc[0],6500]);
  const HIT=8,DONE=19;
  function tauOf(s){return s<HIT?-62*Math.pow(1-s/HIT,3.6):.004*(Math.exp(1.55*(s-HIT))-1)}
  const words=t=>t<1?(t*1000).toFixed(0)+" milliseconds":t<90?t.toFixed(t<10?1:0)+" seconds":t<5400?Math.round(t/60)+" minutes":t<172800?(t/3600).toFixed(0)+" hours":Math.round(t/86400)+" days";
  function startCrash(){S.mode="crash";S.s=0;S.play=true;S.sel=null;userZoom=1;openPair(W.crash,CR0,CRF,true);orbitLine(Scene.rings[0],0,CR0,CRF);orbitLine(Scene.rings[1],1,CR0,CRF);C.dir=crashDir.slice();C.up=norm(W.rc);S.t=0;view()}
  const CR0=2454872.5,CRF=CR-2454872.5;
  function crashFrame(dt){
    if(S.play)S.s+=dt;const s=S.s,tau=tauOf(s),t=tau/86400;S.t=t;
    let foc;
    if(tau<0){const q=pairAt(tau),gap=Math.hypot(...q.a.map((x,i)=>x-q.b[i]));foc=q.a.map((x,i)=>(x+q.b[i])/2);C.dist=(gap*1.55+.024)*userZoom;C.at=foc;
      for(const[g,p,v]of[[Scene.iri,q.a,q.va],[Scene.cos,q.b,q.vb]]){g.visible=C.dist<4;pose(g,p,v)}
      const lab=Math.max(16,Math.min(150,5.2/C.dist*1e-3*1300));const L=C.dist*1.2/7.5;Scene.setLine(Scene.tracks[0],[...q.a.map((x,i)=>x-q.va[i]*L),...q.a],C.at);Scene.setLine(Scene.tracks[1],[...q.b.map((x,i)=>x-q.vb[i]*L),...q.b],C.at);
      tag("a",q.a,"Iridium 33, working","#ffcf5c",lab);tag("b",q.b,"Cosmos 2251, dead","#ff9a8b",lab,true);
      say(`${far(gap)} apart, closing at ${pair.kms.toFixed(1)} km every second`);Scene.flash.visible=false;Scene.wreck.m.visible=false}
    else{Scene.iri.visible=Scene.cos.visible=false;Scene.tracks.forEach(l=>l.visible=false);tag("a");tag("b");Scene.wreck.m.visible=true;
      const f=D.whole[0],d=drift(f.a,f.e,f.i);place(f.a,f.e,f.i,f.O+d.O*t,f.w+d.w*t,f.M+d.M*t,tmp,0);const wide=smooth(4500,16000,C.dist/userZoom),z=Math.max(.045,.3*tau),cap=24500;C.dist=Math.min(cap,z*(1+smooth(2,16,tau)*52))*userZoom;
      const g2=D.whole[1],d2=drift(g2.a,g2.e,g2.i),m2=[0,0,0];place(g2.a,g2.e,g2.i,g2.O+d2.O*t,g2.w+d2.w*t,g2.M+d2.M*t,m2,0);const half=.5*smooth(4,24,tau);foc=tmp.map((x,i)=>mix(x,m2[i],half)*(1-wide));C.at=foc;if(s>HIT+3.5&&!goal){const k=smooth(HIT+3.5,DONE-3,s);C.dir=ease(C.dir,wideDir,k*dt*2.2);C.up=ease(C.up,[0,0,1],k*dt*2.6)}
      const q=s-HIT,fl=Scene.flash;fl.visible=q<1.6;fl.position.set(W.rc[0]-C.at[0],W.rc[1]-C.at[1],W.rc[2]-C.at[2]);if(q<1.6){fl.scale.setScalar(C.dist*(.25+1.1*Math.sqrt(q)));fl.material.opacity=Math.max(0,1-q/1.6)**1.6}
      say(tau<.02?"16:55:59.8 UTC, 10 February 2009":`${words(tau)} after the crash`)}
    C.shift=C.dist>6000?shiftWide:[0,0];moveWreck(Math.max(t,1e-9),dt,0);rings(t,smooth(1500,8000,C.dist));sky(t,dt,0);
    if(s>=DONE)go("years",true)}
  function rings(t,a){Scene.rings.forEach((l,k)=>{l.visible=a>.02;if(l.visible){Scene.setLine(l,l.pts,C.at);l.material.opacity=.45*a}})}

  /* ---------- 2. the wreckage ---------- */
  const speeds=[[1/86400*60,"1 min"],[.0417,"1 hour"],[30,"1 month"],[122,"4 months"]];let yRate=122,shiftWide=[-.012,-.1];const fitShift=()=>shiftWide=innerWidth<861?[0,.1]:[-.012,-.1];fitShift();addEventListener("resize",fitShift);
  function yearsFrame(dt){
    const rate=S.play?yRate:0;S.t+=rate*dt;if(S.t>=END){S.t=END;if(S.play){S.play=false;deck()}}
    C.at=[0,0,0];C.dist+=(24500*userZoom-C.dist)*Math.min(1,dt*5);C.up=ease(C.up,[0,0,1],Math.min(1,dt*3));if(S.play&&!still)C.dir=rot(C.dir,[0,0,1],dt*.05);C.shift=shiftWide;
    Scene.rings.forEach(l=>l.visible=false);moveWreck(S.t,dt,rate);sky(S.t,dt,rate);
    const p=S.sel;if(p&&up[p.k]){const pts=[],j=p.cur,d=drift(R.a[j],R.e[j],R.i[j]);let O=R.O[j]+d.O*(S.t-R.t[j]),w=R.w[j]+d.w*(S.t-R.t[j]);if(fast)O-=common[p.party]*(S.t-ts);const a=sizeAt(p,S.t);for(let i=0;i<=360;i+=2){place(a,R.e[j],R.i[j],O,w,i*RAD,tmp,0);pts.push(...tmp)}Scene.setLine(Scene.picked,pts,C.at);tag("a",abs.subarray(3*p.k,3*p.k+3),`${num(Math.round(a-RE))} km up`,"#fff",14)}else{Scene.picked.visible=false;tag("a")}
    let n=0;for(let k=0;k<nW;k++)n+=up[k];const b=nW-n;say(S.t<900&&!b?"":`${num(b)} of ${num(nW)} known pieces have fallen`)}

  /* ---------- 3. today ---------- */
  const N=(()=>{const b=D.bytes(NOW.el),v=new DataView(b.buffer),n=NOW.n,el=new Float64Array(9*n),id=new Uint32Array(n);for(let k=0;k<n;k++){const o=k*36,u=j=>v.getUint32(o+4*j,true),d=u(1)/2e6,w=Math.floor(d);id[k]=u(0);el.set([NOW.base+w,d-w,u(2)/1e8,u(3)/1e8,u(4)/1e6,u(5)/1e6,u(6)/1e6,u(7)/1e6,v.getFloat32(o+32,true)],9*k)}return{n,el,id,kind:D.bytes(NOW.kind),names:null,at:Date.parse(NOW.at.replace("Z",":00Z"))}})();
  new Response(new Blob([D.bytes(NOW.names)]).stream().pipeThrough(new DecompressionStream("gzip"))).text().then(t=>{N.names=t.split("\n");if(S.mode==="now")panel()});
  const partyOf=new Map(pieces.map(p=>[p.id,p.party])),CA=Scene.cat.A,U=Scene.cat.m.material.uniforms;
  function paint(){for(let k=0;k<N.n;k++){const q=N.kind[k],c=q===3?COL[partyOf.get(N.id[k])||0]:q===0?[.62,.86,1]:q===1?[.74,.66,1]:[.55,.58,.88];CA.col.array.set([...c,q===3?1:q===0?.85:.6],4*k);CA.size.array[k]=q===3?3.6:q===0?2.3:1.9}CA.col.needsUpdate=CA.size.needsUpdate=true}
  let gen=0,skyW=null,nowS=0,nowRate=60,keys=[],asked=-1,passes=[],scanned=0,scanMs=0,watch=null,ready=false,lastList=0;const jdNow=()=>N.at/864e5+2440587.5;
  function startSky(){ready=false;keys=[];asked=-1;passes=[];scanned=0;scanMs=0;nowS=0;if(!skyW){skyW=makeWorker(SKY_WORKER);skyW.onmessage=ev=>{const m=ev.data;if(m.gen!==gen)return;if(m.ready){ready=true;skyW.postMessage({scan:[0,3600]})}if(m.key!==undefined)keys.push(m);if(m.passes){passes.push(...m.passes);scanned=m.to;scanMs+=m.ms;if(S.mode==="now")panel()}}}
    skyW.postMessage({load:1,gen:++gen,engine:ENGINE,el:N.el,jd:jdNow(),prim:N.kind.map((q,k)=>N.active?N.active[k]:q===0?1:0)});paint()}
  function nowFrame(dt){
    let rate=nowRate;
    if(watch){const w=watch;w.s+=S.play?dt:0;const T=6,q=(w.s-T)/T,tau=Math.sign(q)*w.lead*Math.pow(Math.abs(q),3.2);nowS=w.p.t+tau;rate=0;if(w.s>2*T){w.s=2*T;S.play=false;if(!w.done){w.done=true;deck()}}
      const z=pairAt(tau),gap=Math.hypot(...z.a.map((x,i)=>x-z.b[i])),mid=z.a.map((x,i)=>(x+z.b[i])/2);C.at=mid;C.dist=Math.max(w.p.km*2.6,gap*1.5,.02)*userZoom;const L=C.dist*1.2/7.5;Scene.setLine(Scene.tracks[0],[...z.a.map((x,i)=>x-z.va[i]*L),...z.a],mid);Scene.setLine(Scene.tracks[1],[...z.b.map((x,i)=>x-z.vb[i]*L),...z.b],mid);Scene.setLine(Scene.gapL,[...z.a,...z.b],mid);
      for(const[k,p,c]of[["a",z.a,"#ffcf5c"],["b",z.b,"#ff9a8b"]])tag(k,p,name(k==="a"?w.p.a:w.p.b),c,14,k==="b");pairDots(z.a,z.b);const now=Math.abs(tau)<.02?"now":`${words(Math.abs(tau))} ${tau<0?"before":"after"}`;say(`${far(gap)} apart, ${now==="now"?"at the closest":now+" the closest point"}`)}
    else{if(S.play)nowS+=rate*dt;C.at=[0,0,0];C.dist+=(24500*userZoom-C.dist)*Math.min(1,dt*4);C.up=ease(C.up,[0,0,1],Math.min(1,dt*3));if(S.play&&!still)C.dir=rot(C.dir,[0,0,1],dt*.03);tag("a");tag("b");Scene.tracks.forEach(l=>l.visible=false);Scene.gapL.visible=false;Scene.wreck.m.visible=false;say("");if(nowS-lastList>60){lastList=nowS;panel()}if(ready&&scanned-nowS<1800&&scanned&&!scanning){scanning=true;skyW.postMessage({scan:[scanned,scanned+3600]});setTimeout(()=>scanning=false,4000)}}
    C.shift=watch?(innerWidth<861?[0,.1]:[0,-.03]):innerWidth<861?[0,.1]:[-.012,-.05];U.big.value=C.dist<3000?1.9:1;
    /* keep two moments a minute apart on the graphics card */
    const k0=Math.floor(nowS/60)*60;if(ready)for(const k of[k0,k0+60,k0+120])if(asked<k||k<asked-200){asked=k;skyW.postMessage({key:k})}
    const A=keys.find(k=>k.key===k0),B=keys.find(k=>k.key===k0+60);if(A&&B&&U.k0!==k0){U.k0=k0;const g=(a,rv,c)=>{const x=a.array;for(let k=0;k<N.n;k++){x[3*k]=rv[6*k+c];x[3*k+1]=rv[6*k+c+1];x[3*k+2]=rv[6*k+c+2]}a.needsUpdate=true};g(CA.position,A.rv,0);g(CA.v0,A.rv,3);g(CA.p1,B.rv,0);g(CA.v1,B.rv,3)}if(keys.length>5)keys=keys.filter(k=>k.key>=k0-60&&k.key<k0+400);
    U.x.value=(nowS-k0)/60;Scene.cat.m.visible=U.k0===k0||(U.k0===k0-60&&(U.x.value+=1,true));S.t=jdNow()-CR+nowS/86400;sky(S.t,dt,0)}
  let scanning=false;
  function pairDots(a,b){Scene.wreck.m.visible=true;WA.size.array.fill(0);for(const[k,p,c]of[[0,a,[1,.81,.36]],[1,b,[1,.48,.4]]]){for(let i=0;i<3;i++)WA.position.array[3*k+i]=p[i]-C.at[i];WA.col.array.set([...c,1],4*k);WA.size.array[k]=13}for(const k in WA)WA[k].needsUpdate=true}
  const nice=s=>s.replace(/\s*\[.\]$/,"").replace(/ R\/B.*/," rocket body").replace(/ DEB.*/," fragment").replace(/\b([A-Z]{4,})\b/g,m=>/^(COSMOS|STARLINK|IRIDIUM|FENGYUN|ONEWEB|METEOR|KUIPER|DELTA|TITAN|THORAD|AGENA|ARIANE|OBJECT|YAOGAN|JILIN|TIANQI|QIANFAN|FALCON|ATLAS|FLOCK|LEMUR|UNKNOWN)$/.test(m)?m[0]+m.slice(1).toLowerCase():m),name=k=>N.names?nice(N.names[k]):"";
  function openPass(p){watch={p,s:0,lead:45};userZoom=1;S.play=true;openPair([Array.from(N.el.subarray(9*p.a,9*p.a+9)),Array.from(N.el.subarray(9*p.b,9*p.b+9))],jdNow(),p.t/86400,false);const z=pairAt(0),u=norm(z.a),r=norm(z.va.map((x,i)=>x+z.vb[i]+.001)),s=norm(cross(u,r));C.up=u;C.dir=norm(u.map((x,i)=>.5*x+.8*s[i]-.35*r[i]));view()}
  async function fresh(b){b.disabled=true;b.textContent="Getting orbits";try{
      const get=async q=>{const r=await fetch("https://celestrak.org/NORAD/elements/gp.php?"+q+"&FORMAT=csv");if(!r.ok)throw 0;return(await r.text()).trim().split(/\r?\n/).slice(1).map(l=>l.split(","))},A=await get("GROUP=active"),O=(await Promise.all(["NAME=DEB","NAME=R/B"].map(get))).flat(),m=new Map();
      for(const[L,act]of[[O,0],[A,1]])for(const c of L){const id=+c[11],d=Date.parse(c[2]+"Z")/864e5+2440587.5,w=Math.floor(d-.5)+.5;m.set(id,{id,n:c[0],k:act?0:partyOf.has(id)?3:/R\/B/.test(c[0])?1:2,e:[w,d-w,+c[3],+c[4],+c[5],+c[6],+c[7],+c[8],+c[14]]})}
      const L=[...m.values()].slice(0,NOW.n);if(L.length<5000)throw 0;N.n=L.length;N.el=new Float64Array(L.flatMap(x=>x.e));N.id=Uint32Array.from(L,x=>x.id);N.kind=Uint8Array.from(L,x=>x.k);N.names=L.map(x=>x.n);N.at=Date.now();N.fresh=true;U.k0=null;Scene.cat.g.setDrawRange(0,N.n);watch=null;startSky();view()
    }catch{b.textContent="CelesTrak sends these every two hours. Try later.";setTimeout(()=>{b.disabled=false;b.textContent="Get today's orbits"},4000)}}

  /* ---------- the panel ---------- */
  const scored=pieces.filter(p=>p.start>=0),realDown=scored.filter(p=>p.down>=0).map(p=>p.down).sort((a,b)=>a-b),fallW=makeWorker(FALL_WORKER),runs={},M=new Float64Array(scored.length*4),st=new Float64Array(scored.length);scored.forEach((p,k)=>{M.set([p.m[0],p.m[1],p.m[2],p.m[3]*1.1],4*k);st[k]=p.start+CR-W.jd0;p.q=k});
  function settle(id,day){const r=runs[id]={days:day,sorted:Array.from(day).filter(isFinite).sort((a,b)=>a-b)};r.down=r.sorted.filter(x=>x<END).length;r.right=scored.filter((p,k)=>(day[k]<END)===(p.down>=0)).length/scored.length;const miss=scored.map((p,k)=>p.down>=0?Math.abs(Math.min(day[k],END+7300)-p.down)/365.25:-1).filter(x=>x>=0).sort((a,b)=>a-b);r.miss=miss[miss.length>>1]}
  /* the two scored runs come ready made; anything else is worked out here */
  for(const k of["noaa","real"])settle(k,new Float32Array(D.bytes(W.days[k]).buffer));
  function airFor(key){const s=W.sun;if(key==="real")return airHeat(s.real,s.kr);const f=s.noaa.slice(),k=s.kn;if(key!=="noaa")for(let i=Math.floor((CR+dayOf(2011)+31-W.jd0)/30.4375);i<f.length;i++)f[i]=+key;return airHeat(f,k)}
  function forecast(key){if(!runs[key]){runs[key]={wait:true};fallW.postMessage({id:key,engine:ENGINE,M,start:st,Tc:airFor(key),tend:26*365})}return runs[key].days?runs[key]:null}
  fallW.onmessage=ev=>{const{id,d}=ev.data,day=scored.map((p,k)=>d[k]<0?Infinity:p.start+d[k]);settle(id,day);if(S.mode==="years")panel()};
  const key=()=>S.sun==="own"?String(S.flux):S.sun;let shown=null;
  const when=t=>new Date(ms(t)).toLocaleDateString("en-US",{month:"short",year:"numeric",timeZone:"UTC"});
  function panel(){const P=$("#panel");
    if(S.mode==="crash"){P.replaceChildren();return}
    if(S.mode==="now"){
      if(watch){const p=watch.p;P.replaceChildren(el("h2",{},`${far(p.km)} apart`),el("p",{},`${name(p.a)} and ${name(p.b)} pass at ${p.kms.toFixed(1)} km every second.`),el("p",{},"Public orbits can be off by a kilometre, so treat this as a near thing, not a warning."),el("button",{class:"plain",onclick(){watch.s=0;watch.done=false;S.play=true;deck()}},"Watch again")," ",el("button",{class:"plain",onclick(){watch=null;C.dir=norm([.6,-.7,.35]);S.play=true;userZoom=1;view()}},"Back to all"));return}
      const seen=new Set(),L=passes.filter(p=>p.t>nowS&&p.t<nowS+3600).sort((a,b)=>a.km-b.km).filter(p=>{const f=k=>name(k).split(/[- ]/)[0],s=[p.a,p.b].sort().join();if(seen.has(s))return false;seen.add(s);return true}),cl=t=>new Date(N.at+t*1e3).toISOString().slice(11,16);
      const top=L.slice(0,6);P.replaceChildren(el("h2",{},scanned?`${num(L.length)} close calls in the next hour`:"Checking every pair"),el("p",{},`${num(N.n)} tracked objects, and these pairs pass within 5 km. Pick one of the closest to watch.`),...top.map(p=>el("button",{class:"pass",onclick(){openPass(p)}},el("span",{},el("b",{},far(p.km)),el("b",{},cl(p.t)+" UTC")),el("small",{},`${name(p.a)} and ${name(p.b)}`))),el("p",{},N.fresh?"Orbits fetched just now.":"Orbits saved 26 December 2026."),el("button",{class:"plain",onclick(e){fresh(e.currentTarget)}},"Get today's orbits"));return}
    const p=S.sel;
    if(p){const who=p.party?"Cosmos 2251":"Iridium 33",r=forecast("noaa"),r2=forecast("real"),d=r&&p.start>=0?r.days[p.q]:null,c=el("canvas",{style:"height:180px"});
      const kids=[el("h2",{},p.id===24946||p.id===22675?`What's left of ${who}`:`Piece ${p.id} of ${who}`),el("p",{},p.down>=0?`Fell ${new Date(ms(p.down)).toLocaleDateString("en-US",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}.`:"Still up there."),c];
      if(p.start>=0){kids.push(el("div",{class:"key"},el("span",{html:"<i></i>tracked height"}),el("span",{html:'<i class="d"></i>2011 forecast'})));if(d!==null)kids.push(el("p",{},d<T1+1e4&&isFinite(d)?`In 2011 I'd have said ${when(d)}.`:"In 2011 I'd have said decades more."));if(r2&&d!==null)kids.push(el("p",{},`With the Sun as it turned out: ${isFinite(r2.days[p.q])&&r2.days[p.q]<END+9000?when(r2.days[p.q]):"decades more"}.`))}
      else kids.push(el("p",{},"Too little tracking by February 2011 to forecast."));
      const nx=W.outlook.next.find(x=>x.id===p.id);if(nx)kids.push(el("p",{},el("b",{},`I now expect it around ${new Date(nx.day+"T00:00Z").toLocaleDateString("en-US",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}.`)));
      kids.push(el("button",{class:"plain",onclick(){S.sel=null;panel()}},"Back to all pieces"));P.replaceChildren(...kids);
      let curve=null;if(p.start>=0){const ds=[];for(let x=0;x<6000;x+=30)ds.push(x);curve=E.shrink([p.m[0],p.m[1],p.m[2],p.m[3]*1.1],st[p.q],airFor("noaa"),ds).map((a,k)=>[p.start+ds[k],a?a-RE:0])}pieceChart(c,p,curve);shown=null;return}
    const r=forecast(key());
    if(!shown||!P.contains(shown.c)){const c=el("canvas",{style:"height:190px"}),h=el("h2"),s=el("p"),o=el("div",{class:"opts"}),range=el("input",{type:"range",min:70,max:220,step:10,value:S.flux,oninput(e){S.flux=+e.target.value;S.sun="own";clearTimeout(S.w);S.w=setTimeout(panel,120)}}),lab=el("label",{},"Set the Sun yourself: quiet to stormy",range);
      shown={c,h,s,o,range};P.replaceChildren(h,s,c,el("div",{class:"key"},el("span",{html:"<i></i>really fell"}),el("span",{html:'<i class="d"></i>worked out from 2011 orbits'})),el("p",{class:"ask"},"Which Sun should the forecast use?"),o,lab,el("p",{style:"color:var(--soft)"},"Click any piece to see its own forecast."))}
    const opt=(k,t)=>{const q=forecast(k);return el("button",{"aria-pressed":S.sun===k,onclick(){S.sun=k;panel()}},t,el("b",{},q?num(q.down)+" down":"")) };shown.o.replaceChildren(opt("noaa","NOAA's 2010 forecast"),opt("real","The real one"));
    shown.r=r;shown.h.textContent=r?`Forecast ${num(r.down)} down by now. Really ${num(realDown.length)}.`:"Working out every fall";shown.s.textContent=r?`${num(scored.length)} pieces, ${(100*r.right).toFixed(0)}% called right. Typical miss ${r.miss<1?Math.round(r.miss*12)+" months":r.miss.toFixed(1)+" years"}.`:"";drawCount()}
  function drawCount(){if(S.mode==="years"&&!S.sel&&shown)countChart(shown.c,realDown,shown.r?.sorted,S.t)}

  /* ---------- controls ---------- */
  function deck(){$("#play").textContent=S.play?"Pause":S.mode==="crash"&&S.s>=DONE||S.mode==="years"&&S.t>=END?"Play again":"Play";const sp=$("#speed");sp.replaceChildren();
    const L=S.mode==="years"?speeds.map(([r,n])=>[r,n]):S.mode==="now"&&!watch?[[1,"Real time"],[60,"1 min"],[600,"10 min"]]:[];const cur=S.mode==="years"?yRate:nowRate;for(const[r,n]of L)sp.append(el("button",{"aria-pressed":cur===r,"aria-label":n==="Real time"?n:n+" a second",onclick(){S.mode==="years"?yRate=r:nowRate=r;S.play=true;deck()}},n==="Real time"?n:n+"/s"));
    $("#threads").style.display=S.mode==="now"?"none":"";$("#stage").style.setProperty("--deck",$("#deck").offsetHeight+"px")}
  function view(){for(const b of document.querySelectorAll("nav button"))b.setAttribute("aria-current",b.dataset.go===S.mode);const n=S.mode==="now";Scene.cat.m.visible=n;if(n)Scene.wreck.m.visible=!!watch;else Scene.wreck.m.visible=true;Scene.iri.visible=Scene.cos.visible=false;Scene.flash.visible=false;Scene.picked.visible=false;Scene.tracks.forEach(l=>l.visible=false);Scene.gapL.visible=false;Scene.rings.forEach(l=>l.visible=false);tag("a");tag("b");shown=null;panel();deck()}
  function go(m,flow){if(m==="crash")return startCrash();if(m==="years"){S.mode="years";S.play=true;userZoom=1;if(!flow){S.t=S.t>10&&S.t<END?S.t:13;C.dir=wideDir.slice();C.up=[0,0,1];C.dist=24500}yRate=122;up.fill(1);view()}if(m==="now"){S.mode="now";S.play=true;S.sel=null;watch=null;userZoom=1;C.dir=norm([.6,-.7,.35]);C.up=[0,0,1];if(!ready&&!skyW)startSky();view()}}
  for(const b of document.querySelectorAll("nav button"))b.onclick=()=>go(b.dataset.go);
  $("#play").onclick=()=>{if(S.mode==="years"&&S.t>=END&&!S.play){S.t=13;up.fill(1)}if(watch&&watch.done){watch.s=0;watch.done=false}S.play=!S.play;deck()};
  const G=Scene.cv,ptr=new Map();let moved=0,pinch=0;
  G.onpointerdown=e=>{ptr.set(e.pointerId,[e.clientX,e.clientY]);G.setPointerCapture(e.pointerId);moved=0;goal=1};
  G.onpointermove=e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);if(ptr.size===1){turn[0]+=dx*.0055;turn[1]+=dy*.0055}else{const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d}};
  G.onpointerup=G.onpointercancel=e=>{ptr.delete(e.pointerId);pinch=0;if(moved<6&&e.type==="pointerup"&&S.mode==="years"){const p=pick(e);if(p||S.sel){S.sel=p;panel()}}};
  const zoom=f=>userZoom=Math.min(3,Math.max(.36,userZoom*f));G.addEventListener("wheel",e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0012))},{passive:false});
  function pick(e){const b=G.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let best=null,bd=18;for(const p of pieces){if(!up[p.k])continue;const q=Scene.project([abs[3*p.k],abs[3*p.k+1],abs[3*p.k+2]]);if(!q.ok)continue;const d=Math.hypot(q.x-x,q.y-y);if(d<bd){bd=d;best=p}}return best}
  const th=Threads.c;let drag=false;const seek=e=>{const t=Math.min(END,Math.max(0,Threads.at(e.clientX-th.getBoundingClientRect().left)));if(S.mode!=="years"){S.t=t;go("years");}S.t=t;S.play=false;deck()};
  th.onpointerdown=e=>{drag=true;th.setPointerCapture(e.pointerId);seek(e)};th.onpointermove=e=>drag&&seek(e);th.onpointerup=th.onpointercancel=()=>drag=false;th.onkeydown=e=>{const d={ArrowRight:60,ArrowLeft:-60}[e.key];if(d&&S.mode==="years"){S.t=Math.min(END,Math.max(0,S.t+d));S.play=false;deck();e.preventDefault()}};
  addEventListener("keydown",e=>{if(e.key===" "&&e.target===document.body){e.preventDefault();$("#play").click()}});
  addEventListener("resize",()=>{shown=null;panel();deck()});

  /* ---------- the results table ---------- */
  {const F=W.final,rows=[["Mine, with NOAA's 2010 Sun","forecast",1],["Same, but an average Sun","average sun"],["Same drag for every piece","same drag"],["Straight line","straight line"],["Not a forecast: the real Sun","real sun"]];$("#table").append(el("table",{},el("tr",{},...["","Called right, down or up","Typical miss","Down by now"].map(t=>el("th",{},t))),...rows.map(([n,k,u])=>el("tr",u?{class:"us"}:{},el("td",{},n),el("td",{},(100*F[k].right).toFixed(1)+"%"),el("td",{},F[k].miss>20?"over 20 years":F[k].miss<1?(F[k].miss*12).toFixed(0)+" months":F[k].miss.toFixed(1)+" years"),el("td",{},num(F[k].said_down)))),el("tr",{},el("td",{},"What happened"),el("td"),el("td"),el("td",{},num(F.fell)))),el("p",{},`An average Sun got more pieces right than NOAA's forecast did (${(100*F["average sun"].right).toFixed(1)}% against ${(100*F.forecast.right).toFixed(1)}%), though its typical miss was longer. Knowing each piece's own drag is what matters most.`))}

  {const O=W.outlook,day=d=>new Date(d+"T00:00Z").toLocaleDateString("en-US",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});$("#nextp").textContent=`${num(O.up)} pieces are still being tracked. I expect ${O.by[2027]} of them down by the end of 2027 and ${O.by[2035]} by the end of 2035. These should go first.`;
    $("#next").append(el("table",{},el("tr",{},...["Piece","From","Height now","Should fall around"].map(t=>el("th",{},t))),...O.next.slice(0,8).map(x=>el("tr",{},el("td",{},el("button",{class:"link",onclick(){go("years");S.t=END;S.play=false;S.sel=pieces.find(p=>p.id===x.id);view();scrollTo({top:0,behavior:still?"auto":"smooth"})}},String(x.id))),el("td",{},x.party?"Cosmos 2251":"Iridium 33"),el("td",{},x.km+" km"),el("td",{},day(x.day))))))}
  let hold=false,last=0,tick=0;function frame(now){if(hold)return;const dt=Math.min(.05,(now-last)/1000||.016);last=now;step(dt);requestAnimationFrame(frame)}
  function step(dt){applyTurn();if(S.mode==="crash")crashFrame(dt);else if(S.mode==="years")yearsFrame(dt);else nowFrame(dt);Scene.draw(dt);tick++;
    if(S.mode!=="now"){Threads.draw(S.t,S.sel);if(tick%6===0)drawCount()}
    const d=new Date(ms(S.t)),x=S.mode==="years"&&yRate>1?d.toLocaleDateString("en-US",{month:"long",year:"numeric",timeZone:"UTC"}):d.toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"})+(S.mode==="now"||S.mode==="years"?", "+d.toISOString().slice(11,16)+" UTC":"");const e=$("#date");if(e.textContent!==x)e.textContent=x}
  startCrash();document.fonts.ready.then(()=>{Threads.reset();shown=null;panel();deck()});if(still){S.s=DONE;}requestAnimationFrame(frame);
  return{S,C,step,hold(){hold=true},go,openPass,passes:()=>passes,runs,scored,N,stats:()=>({scanned,scanMs,n:passes.length,ready}),seek(t){S.t=t},crashTo(s){S.s=s;S.play=false},sel(id){S.sel=pieces.find(p=>p.id===id);panel()},pieces,END,abs};
})();
window.App=App;
