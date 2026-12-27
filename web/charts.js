/* The two charts: every piece's height as a thread, and the count of pieces down. */
const T0=-20,T1=(()=>{return(Date.UTC(2027,0,1)-Date.UTC(2009,1,10,16,56))/864e5})();
const dayOf=y=>(Date.UTC(y,0,1)-Date.UTC(2009,1,10,16,56))/864e5;
function fitCanvas(c){const q=Math.min(devicePixelRatio||1,2),b=c.getBoundingClientRect();const w=Math.round(b.width*q),h=Math.round(b.height*q);const ch=c.width!==w||c.height!==h;if(ch){c.width=w;c.height=h}return{g:c.getContext("2d"),w:b.width,h:b.height,q,ch}}
const Threads=(()=>{
  const c=document.getElementById("threads"),L=0,B=24,TOP=6;let base=null,W=0,H=0;
  const X=(t,w)=>L+(t-T0)/(T1-T0)*(w-L),Y=(h,H)=>TOP+(1150-h)/(1150-150)*(H-B-TOP);
  function build(w,h,q){base=document.createElement("canvas");base.width=w*q;base.height=h*q;const g=base.getContext("2d");g.scale(q,q);g.lineWidth=.8;g.save();g.beginPath();g.rect(0,0,w,h-B);g.clip();
    for(const p of D.pieces){g.beginPath();g.strokeStyle=p.party?"rgba(255,122,102,.17)":"rgba(255,207,92,.24)";const R=D.R;g.moveTo(X(0,w),Y(R.a[p.at]-RE,h));for(let j=p.at;j<p.at+p.len;j++)g.lineTo(X(R.t[j],w),Y(R.a[j]-RE,h));if(p.down>=0){const s=R.t[p.at+p.len-1],cur=p.cur;for(let f=.2;f<1;f+=.16)g.lineTo(X(s+(p.down-s)*f,w),Y(sizeAt(p,s+(p.down-s)*f)-RE,h));g.lineTo(X(p.down,w),h-B);p.cur=cur}g.stroke()}
    g.restore();W=w;H=h}
  function draw(t,sel){const{g,w,h,q}=fitCanvas(c);if(!w)return;if(!base||W!==w||H!==h)build(w,h,q);g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);const x=X(Math.max(T0,Math.min(T1,t)),w);
    g.globalAlpha=1;g.save();g.beginPath();g.rect(0,0,x*q,c.height);g.clip();g.drawImage(base,0,0);g.restore();g.globalAlpha=.38;g.save();g.beginPath();g.rect(x*q,0,c.width,c.height);g.clip();g.drawImage(base,0,0);g.restore();g.globalAlpha=1;g.scale(q,q);
    g.fillStyle="#c9caf5";g.font="600 14px Atk,sans-serif";for(let y=2010;y<2027;y++){if(w<700&&y%4)continue;const x=X(dayOf(y),w);g.fillText(y,x+3,h-6);g.fillStyle="#c9caf540";g.fillRect(x,h-B,1,B);g.fillStyle="#c9caf5"}
    for(const k of[400,800]){g.fillStyle="#c9caf530";g.fillRect(0,Y(k,h),w,1);g.fillStyle="#c9caf5";const s=k+" km up";g.fillText(s,w-g.measureText(s).width-4,Y(k,h)-5)}
    if(sel){const R=D.R;g.strokeStyle="#fff";g.lineWidth=2.2;g.beginPath();for(let j=sel.at;j<sel.at+sel.len;j++){const a=X(R.t[j],w),b=Math.max(2,Y(R.a[j]-RE,h));j===sel.at?g.moveTo(a,b):g.lineTo(a,b)}g.stroke();if(sel.down>=0){const s=R.t[sel.at+sel.len-1],cur=sel.cur;g.lineWidth=1.3;g.beginPath();for(let f=0;f<=1;f+=.05){const y=Y(sizeAt(sel,s+(sel.down-s)*Math.min(f,.999))-RE,h);f?g.lineTo(X(s+(sel.down-s)*f,w),y):g.moveTo(X(s,w),y)}g.lineTo(X(sel.down,w),h-B);g.stroke();sel.cur=cur}}
    g.fillStyle="#fff";g.fillRect(x-1,0,2,h-B+4);g.beginPath();g.arc(x,h-B+4,6,0,7);g.fill()}
  return{c,draw,at:px=>T0+(px-L)/(c.clientWidth-L)*(T1-T0),reset(){base=null}};
})();
/* count down over time: real (line) and forecast (dots) */
function countChart(c,real,fc,t,hold){
  const{g,w,h,q}=fitCanvas(c);g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,w,h);const L=0,B=22,a0=dayOf(2009)+30,X=d=>(d-a0)/(T1-a0)*w,m=Math.max(real.length,fc?fc.filter(x=>x<T1).length:0)*1.04,Y=v=>h-B-v/m*(h-B-16);
  g.font="600 14px Atk,sans-serif";g.fillStyle="#595c8c";for(const v of[500,1000]){g.fillStyle="#1a1c4b22";g.fillRect(0,Y(v),w,1);g.fillStyle="#595c8c";g.fillText(v.toLocaleString("en")+(v===1000?" down":""),0,Y(v)-4)}
  for(const y of[2011,2015,2019,2023]){g.fillText(y,X(dayOf(y))-2,h-4)}
  const path=(s,to)=>{let k=0;g.beginPath();g.moveTo(X(dayOf(2011)+31),Y(0));for(;k<s.length&&s[k]<=to;k++){g.lineTo(X(s[k]),Y(k));g.lineTo(X(s[k]),Y(k+1))}g.lineTo(X(Math.min(to,T1)),Y(k));g.stroke();return k};
  let nf=0;if(fc){g.strokeStyle="#d0432c";g.lineWidth=3;g.setLineDash([1,5]);g.lineCap="round";nf=path(fc,T1-5);g.setLineDash([])}
  g.strokeStyle="#1a1c4b";g.lineWidth=2.6;g.lineCap="butt";const n=t>dayOf(2011)+31?path(real,Math.min(t,T1-5)):0;if(t>dayOf(2011)+31){g.fillStyle="#1a1c4b";g.beginPath();g.arc(X(Math.min(t,T1-5)),Y(n),4.5,0,7);g.fill()}
  return{n,nf}}
function pieceChart(c,p,curve){
  const{g,w,h,q}=fitCanvas(c);g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,w,h);const R=D.R,B=22,pts=[];for(let j=p.at;j<p.at+p.len;j++)pts.push([R.t[j],R.a[j]-RE]);const top=Math.max(...pts.map(x=>x[1]))+40,X=d=>(d-T0)/(T1-T0)*w,Y=v=>10+(top-v)/top*(h-B-10);
  g.font="600 14px Atk,sans-serif";g.fillStyle="#595c8c";for(const y of[2011,2015,2019,2023])g.fillText(y,X(dayOf(y))-2,h-4);for(let v=200;v<top;v+=top>1300?800:top>700?400:200){g.fillStyle="#1a1c4b22";g.fillRect(0,Y(v),w,1);g.fillStyle="#595c8c";g.fillText(v.toLocaleString("en")+" km",0,Y(v)-4)}
  if(curve){g.strokeStyle="#d0432c";g.lineWidth=3;g.lineCap="round";g.setLineDash([1,5]);g.beginPath();let on=false;for(const[d,v]of curve){if(d>T1)break;on?g.lineTo(X(d),Y(Math.max(v,0))):g.moveTo(X(d),Y(v));on=true;if(v<=120)break}g.stroke();g.setLineDash([])}
  g.strokeStyle="#1a1c4b";g.lineWidth=2.6;g.beginPath();pts.forEach(([d,v],k)=>k?g.lineTo(X(d),Y(v)):g.moveTo(X(d),Y(v)));g.stroke();if(p.down>=0){const x=X(p.down),y=h-B;g.fillStyle="#1a1c4b";g.beginPath();g.arc(x,y,5,0,7);g.fill();g.font="600 14px Atk,sans-serif";const s="fell";g.fillText(s,x>w-50?x-34:x+9,y-7)}}
