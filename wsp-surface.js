// An illustrative weight landscape. Cache the mesh and animate the edit path only.
(() => {
  const canvas = document.querySelector('#surface');
  const ctx = canvas.getContext('2d');
  const still = document.createElement('canvas');
  const g = still.getContext('2d');
  const toggle = document.querySelector('#motion');
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false, frame = 0, last = 0, phase = .54;
  const bell = t => Math.exp(-t*t);
  function height(x, z) {
    return 188 + 160*z + 10*Math.sin(.029*x+6*z) + 16*Math.sin(x*.014-10*z)
      - 98*bell((x-305+95*z)/93)*bell((z-.36)*3.4)
      - 174*bell((x-572-112*z)/117)*bell((z-.25)*3.4)
      - 93*bell((x-405-120*z)/123)*bell((z-.73)*4.6)
      - 58*bell((x-810+54*z)/97)*bell((z-.7)*5);
  }
  const path = [[261,.36],[315,.53],[402,.38],[509,.27],[616,.23]];
  const points = path.map(([x,z])=>[x,height(x,z)]);
  function point(t){
    const i = Math.min(3,Math.floor(t*4)), f=t*4-i;
    const [a,b,c,d]=[Math.max(0,i-1),i,i+1,Math.min(4,i+2)].map(j=>points[j]);
    return [0,1].map(j => b[j] + .5*f*(c[j]-a[j]+f*(2*a[j]-5*b[j]+4*c[j]-d[j]+f*(3*(b[j]-c[j])+d[j]-a[j]))));
  }
  function glow(context,x,y,r,color){
    const grad=context.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
    context.fillStyle=grad;context.fillRect(x-r,y-r,r*2,r*2);
  }
  function prepare(){
    const scale=Math.min(2.5,devicePixelRatio*1.4);
    still.width=canvas.width=Math.round(canvas.clientWidth*scale);
    still.height=canvas.height=Math.round(canvas.clientHeight*scale);
    const sx=canvas.width/900, sy=canvas.height/350;
    g.setTransform(sx,0,0,sy,0,0);
    ctx.setTransform(sx,0,0,sy,0,0);
    glow(g,285,172,205,'#0d776149');
    glow(g,610,161,222,'#3c4cb854');
    let seed=21;
    function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
    for(let x=42;x<900;x+=74)for(let y=34;y<340;y+=67){
      g.fillStyle='#aad6fc38';g.fillRect(x-3,y,7,1);g.fillRect(x,y-3,1,7);
    }
    for(let i=0;i<510;i++){
      const x=random()*900,y=random()*350;
      g.fillStyle='rgba(146,205,255,'+(random()*.52)+')';
      g.fillRect(x,y,1.3,1.3);
    }
    const color=g.createLinearGradient(125,0,810,0);
    ['#0eafa5','#44ffe0','#46d4ff','#7c93ff','#c78aff'].forEach((c,i)=>color.addColorStop(i/4,c));
    // Back-to-front projection with partial occlusion preserves the silhouette.
    const N=112;
    for(let j=0;j<=N;j++){
      const z=j/N;
      const opacity=Math.min(1,(1-z)*3.2,z*9+.09);
      const pts=[];
      for(let i=-36;i<232;i++){
        const x=i*4.3+(z-.5)*110, y=height(x,z);
        pts.push([x,y]);
      }
      g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.lineTo(980,410);g.lineTo(-60,410);
      g.fillStyle='#080f19';g.globalAlpha=.14*opacity;g.fill();
      g.strokeStyle=color;g.fillStyle=color;
      g.globalAlpha=(j%4===0?.53:.16)*opacity;
      g.lineWidth=j%4===0?.82:.6;
      g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.stroke();
      g.beginPath();
      if(j>0)for(let i=0;i<pts.length;i+=3){
        const [x,y]=pts[i];g.moveTo(x,y);g.lineTo(x-110/N,height(x-110/N,z-1/N));
      }
      g.globalAlpha=.24*opacity;g.lineWidth=.73;g.stroke();
      g.globalAlpha=opacity*.91;
      for(const [x,y] of pts){
        const d=(.5+random()*.75)*(1+bell((y-125)/70)*.45);
        g.fillRect(x-.5*d,y-.5*d,d,d);
      }
    }
    g.globalAlpha=1;
    // Connect discrete proposals with a dotted trajectory.
    g.beginPath();
    for(let k=0;k<=180;k++)g.lineTo(...point(k/180));
    g.strokeStyle='#ecfffc';g.setLineDash([4,5]);g.lineWidth=1.6;g.stroke();g.setLineDash([]);
    points.forEach(([x,y],i)=>{
      const main=i===0||i===4;
      glow(g,x,y,main?27:12,'#a8fffa');
      if(main){
        g.strokeStyle='#efffff8c';g.lineWidth=1;g.beginPath();g.arc(x,y,10,0,2*Math.PI);g.stroke();
        g.font='italic 21px Georgia';g.fillStyle='white';g.fillText(i?'W′':'W',x+13,y-15);
      }
      g.fillStyle='white';g.beginPath();g.arc(x,y,main?5:3,0,2*Math.PI);g.fill();
    });
    render();
  }
  function render(){
    ctx.clearRect(0,0,900,350);
    ctx.drawImage(still,0,0,900,350);
    const [x,y]=point(phase);
    glow(ctx,x,y,17,'white');
    ctx.fillStyle='white';ctx.beginPath();ctx.arc(x,y,3.9,0,2*Math.PI);ctx.fill();
  }
  function tick(now){
    if(now-last>40){phase=(phase+Math.min(80,now-last)/6500)%1;render();last=now}
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(visible&&!paused&&!document.hidden)frame=requestAnimationFrame(tick);
    toggle.setAttribute('aria-label',paused?'그림 움직임 재생':'그림 움직임 멈추기');
    toggle.innerHTML=paused?'<i data-icon="resume"></i>':'<i data-icon="pause"></i>';
    toggle.querySelector('i').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paused?'M7 4L20 12 7 20Z':'M8 5V19M16 5V19')+'"/></svg>';
  }
  toggle.onclick=()=>{paused=!paused;sync()};
  sync();
  document.addEventListener('visibilitychange',sync);
  new ResizeObserver(prepare).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
})();
