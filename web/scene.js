/* The 3D view. Everything is drawn relative to whatever the camera follows, so metres and thousands of km both work. */
const Scene=(()=>{
  const cv=document.getElementById("gl"),r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});r.setClearColor(0,0);
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.01,2e5),T=new THREE.TextureLoader(),V3=THREE.Vector3;
  const day=T.load(EARTH.day),night=T.load(EARTH.night);day.anisotropy=8;
  const sun={value:new V3(1,0,0)},eu={day:{value:day},night:{value:night},sun};
  const frag=`varying vec2 u;varying vec3 n,e;uniform sampler2D day,night;uniform vec3 sun;
  void main(){vec3 N=normalize(n);float s=dot(N,sun),f=1.-max(dot(N,normalize(e)),0.);vec3 d=pow(texture2D(day,u).rgb,vec3(.8))*1.25;float g=texture2D(night,u).r;
  float lit=smoothstep(-.12,.3,s);vec3 dark=d*vec3(.07,.085,.2)+vec3(.012,.018,.07)+vec3(1.,.74,.4)*pow(g,1.6)*1.5;vec3 c=mix(dark,d*(.32+.9*max(s,0.)),lit);
  c+=vec3(1.,.42,.2)*.07*exp(-pow((s-.03)/.08,2.));float rim=pow(f,3.2);c=mix(c,mix(vec3(.2,.28,.75),vec3(.5,.74,1.),lit),rim*.7);gl_FragColor=vec4(c,1.);}`;
  const vert=`varying vec2 u;varying vec3 n,e;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);e=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const geo=new THREE.SphereGeometry(6371,192,96);geo.rotateX(Math.PI/2);geo.rotateZ(0);
  const earth=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:eu,vertexShader:vert,fragmentShader:frag}));sc.add(earth);
  /* the air: a shell seen edge on, warm at the bottom */
  const airM=new THREE.ShaderMaterial({uniforms:{sun,c:{value:new V3()}},transparent:true,depthWrite:false,side:THREE.BackSide,
    vertexShader:`varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:`varying vec3 w;uniform vec3 sun,c;void main(){vec3 d=normalize(w-cameraPosition),o=c-cameraPosition;float t=dot(o,d);vec3 p=o-d*t;float h=length(p)-6371.;if(h<-5.||t<0.)discard;vec3 N=normalize(-p);float s=smoothstep(-.35,.25,dot(N,sun));
    float x=max(h,0.);vec3 col=vec3(1.,.55,.3)*exp(-x/14.)*1.1+vec3(.55,.8,1.)*exp(-x/45.)*.9+vec3(.3,.38,1.)*exp(-x/170.)*.5;float a=clamp(max(max(col.r,col.g),col.b),0.,1.)*(.25+.75*s);gl_FragColor=vec4(col/max(max(col.r,col.g),max(col.b,.001)),a);}`});
  const air=new THREE.Mesh(new THREE.SphereGeometry(7100,128,64),airM);sc.add(air);
  /* stars */
  {const N=1400,p=new Float32Array(N*3),c=new Float32Array(N);let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let k=0;k<N;k++){const z=2*R()-1,a=R()*TAU,q=Math.sqrt(1-z*z);p.set([q*Math.cos(a)*9e4,q*Math.sin(a)*9e4,z*9e4],3*k);c[k]=.15+.6*R()**4}
   const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("b",new THREE.BufferAttribute(c,1));const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`attribute float b;varying float v;void main(){v=b;vec4 q=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=q.xyww*vec4(1.,1.,.99999,1.);gl_PointSize=1.4+b*2.2;}`,fragmentShader:`varying float v;void main(){gl_FragColor=vec4(.8,.84,1.,v*(1.-smoothstep(.3,.5,length(gl_PointCoord-.5))));}`}));m.frustumCulled=false;m.renderOrder=-1;sc.add(m)}
  const dotF=`varying vec4 c;void main(){float d=length(gl_PointCoord-.5);float a=1.-smoothstep(.34,.5,d);if(a<.02)discard;gl_FragColor=vec4(c.rgb,c.a*a);}`;
  function dots(n,extra,vs,uni){const g=new THREE.BufferGeometry(),A={position:new THREE.BufferAttribute(new Float32Array(3*n),3)};for(const k in extra)A[k]=new THREE.BufferAttribute(new Float32Array(extra[k]*n),extra[k]);for(const k in A){A[k].setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,A[k])}
    const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,vertexShader:vs,fragmentShader:dotF}));m.frustumCulled=false;sc.add(m);return{m,A,g}}
  const px={value:1};
  /* the wreck: position worked out on the page, already relative */
  const wreck=dots(D.n,{col:4,size:1},`attribute vec4 col;attribute float size;uniform float px;varying vec4 c;void main(){c=col;vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=size*px;}`,{px});
  /* the catalogue: two moments a minute apart, joined by a smooth curve on the graphics card */
  const cat=dots(NOW.n,{v0:3,p1:3,v1:3,col:4,size:1},`attribute vec3 v0,p1,v1;attribute vec4 col;attribute float size;uniform float px,x,span,big;uniform vec3 at;varying vec4 c;void main(){c=col;float y=x*x,z=y*x;vec3 p=(2.*z-3.*y+1.)*position+(z-2.*y+x)*span*v0+(3.*y-2.*z)*p1+(z-y)*span*v1;if(position.x>5e5||p1.x>5e5)p=vec3(1e8);vec4 q=viewMatrix*vec4(p-at,1.);gl_Position=projectionMatrix*q;gl_PointSize=size*px*big;}`,{px,x:{value:0},span:{value:60},at:{value:new V3()},big:{value:1}});cat.m.visible=false;
  /* sparks where a piece burns up */
  const NS=400,spark=dots(NS,{col:4,size:1},`attribute vec4 col;attribute float size;uniform float px;varying vec4 c;void main(){c=col;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=size*px;}`,{px});let sk=0;const live=[];
  function burn(p){live.push({p:[p[0],p[1],p[2]],t:0});if(live.length>NS)live.shift()}
  const line=(n,color,op)=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(3*n),3).setUsage(THREE.DynamicDrawUsage));const l=new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:op,depthWrite:false}));l.frustumCulled=false;l.visible=false;sc.add(l);return l};
  const rings=[line(361,0xffcf5c,.55),line(361,0xff7a66,.55)],tracks=[line(2,0xffcf5c,.8),line(2,0xff7a66,.8)],gapL=line(2,0xffffff,.95),picked=line(361,0xffffff,.8);
  function setLine(l,pts,o){const a=l.geometry.attributes.position,n=pts.length/3;for(let k=0;k<n;k++)for(let c=0;c<3;c++)a.array[3*k+c]=pts[3*k+c]-o[c];a.needsUpdate=true;l.geometry.setDrawRange(0,n);l.visible=true}
  /* the two satellites, to scale, in metres */
  const M=(c,s=.4,m=.35)=>new THREE.MeshStandardMaterial({color:c,roughness:s,metalness:m}),box=(w,h,d,m)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
  const iri=new THREE.Group(),cos=new THREE.Group();
  {const gold=M(0xe2b04a,.35,.6),cell=M(0x2c3f9e,.3,.5),sil=M(0xd8dcea,.25,.7);const bus=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,4,3),gold);bus.rotation.x=Math.PI/2;iri.add(bus);
   for(let k=0;k<3;k++){const a=k*TAU/3+Math.PI/6,p=box(.86,.05,1.88,sil),g=new THREE.Group();p.position.set(0,1.05,0);p.rotation.x=.7;g.add(p);g.rotation.z=a;g.position.z=-1.9;iri.add(g)}
   for(const s of[-1,1]){const w=box(.9,3.3,.04,cell);w.position.set(0,s*2.6,1.5);iri.add(w);const j=box(.06,1,.06,sil);j.position.set(0,s*.8,1.5);iri.add(j)}
   const body=new THREE.Mesh(new THREE.CylinderGeometry(1,1,3,28),cell);body.rotation.x=Math.PI/2;cos.add(body);const cap=new THREE.Mesh(new THREE.CylinderGeometry(1.02,1.02,.35,28),sil);cap.rotation.x=Math.PI/2;cap.position.z=1.6;cos.add(cap);const cap2=cap.clone();cap2.position.z=-1.6;cos.add(cap2);const boom=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,9,8),sil);boom.rotation.x=Math.PI/2;boom.position.z=6;cos.add(boom);const tip=new THREE.Mesh(new THREE.SphereGeometry(.28,16,12),sil);tip.position.z=10.6;cos.add(tip)}
  for(const g of[iri,cos]){g.scale.setScalar(.001);g.visible=false;sc.add(g)}
  const key=new THREE.DirectionalLight(0xdfe6ff,2.6),warm=new THREE.DirectionalLight(0xffb27a,1.6);sc.add(key,warm,new THREE.AmbientLight(0x8d9be0,1.1));sc.add(key.target,warm.target);
  const flash=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,map:(()=>{const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d"),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,"#fff");q.addColorStop(.18,"#fff3cf");q.addColorStop(.45,"rgba(255,160,90,.4)");q.addColorStop(1,"rgba(255,110,80,0)");g.fillStyle=q;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})()}));flash.visible=false;sc.add(flash);

  const C={dir:[.5,-.8,.35],up:[0,0,1],dist:21000,at:[0,0,0],shift:[0,0]};let w=1,h=1;
  function resize(){const b=cv.getBoundingClientRect();w=b.width;h=b.height;const q=Math.min(devicePixelRatio||1,2);r.setPixelRatio(q);r.setSize(w,h,false);px.value=q*Math.min(1.15,Math.max(.8,h/800));cam.aspect=w/h}
  addEventListener("resize",resize);resize();
  function draw(dt){
    const o=C.at,z=C.dist*(w<700?1.35:1);cam.position.set(C.dir[0]*z,C.dir[1]*z,C.dir[2]*z);cam.up.set(...C.up);cam.lookAt(0,0,0);cam.near=Math.max(z*.02,.002);cam.far=2.5e5;
    cam.setViewOffset(w,h,-C.shift[0]*w,-C.shift[1]*h,w,h);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    earth.position.set(-o[0],-o[1],-o[2]);air.position.copy(earth.position);airM.uniforms.c.value.copy(earth.position);cat.m.material.uniforms.at.value.set(...o);
    key.position.copy(cam.position).normalize().add(new V3(...C.up).multiplyScalar(.7));warm.position.copy(cam.position).normalize().multiplyScalar(-.7).add(new V3(C.dir[1],-C.dir[0],0));
    const A=spark.A;let k=0;for(let j=live.length-1;j>=0;j--){const s=live[j];s.t+=dt;if(s.t>.9){live.splice(j,1);continue}const q=s.t/.9;A.position.array.set([s.p[0]-o[0],s.p[1]-o[1],s.p[2]-o[2]],3*k);A.col.array.set([1,.62-.25*q,.3-.2*q,(1-q)],4*k);A.size.array[k]=6+9*q;k++}
    spark.g.setDrawRange(0,k);for(const n in A)A[n].needsUpdate=true;
    r.render(sc,cam)}
  const v=new V3();function project(p){v.set(p[0]-C.at[0],p[1]-C.at[1],p[2]-C.at[2]);const d=v.clone().sub(cam.position).length();
    /* hidden behind Earth? */
    const e=earth.position,cp=cam.position,dx=v.x-cp.x,dy=v.y-cp.y,dz=v.z-cp.z,ex=e.x-cp.x,ey=e.y-cp.y,ez=e.z-cp.z,L=Math.hypot(dx,dy,dz),t=(ex*dx+ey*dy+ez*dz)/L,b=ex*ex+ey*ey+ez*ez-t*t,hid=t>0&&t<L&&b<6371*6371;v.project(cam);return{x:(v.x+1)/2*w,y:(1-v.y)/2*h,ok:v.z<1&&!hid,d}}
  return{cv,sc,cam,C,sun,earth,wreck,cat,burn,rings,tracks,gapL,picked,setLine,iri,cos,flash,draw,project,resize,size:()=>[w,h],r};
})();
