/* Lightweight local watercolor wind: static painted grain + time-based native motion.
   No layout reads per frame, no dependencies, no motion outside viewport/reduced-motion. */
(() => {
  const stage=document.querySelector('[data-breeze-hero]');
  const canvas=stage?.querySelector('.hero-breeze-canvas');
  if(!stage||!canvas)return;
  const ctx=canvas.getContext('2d',{alpha:true,desynchronized:true}); if(!ctx)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
  const W=1512,H=760, leaves=[
    [739,216,47,-.82,'#7f963c'],[958,154,49,-.55,'#8ba34b'],[680,350,42,-.58,'#78973c'],[848,500,40,.66,'#76923d'],[1010,407,46,-.65,'#8eaa60'],[1100,285,38,-.22,'#769744'],[1400,370,38,-.75,'#8aa75a'],[1300,620,42,-.61,'#7f9b4c'],[1160,590,34,-.54,'#72934b']
  ].map(([x,y,len,angle,color],i)=>({x,y,len,angle,color,phase:i*1.73,dx:0,dy:0,vx:0,vy:0,turn:0,vt:0}));
  const art=stage.querySelector('.hero-breeze-paint');let artReady=false;
  const impulses=[],MAX_RIPPLES=4,RIPPLE_LIFE=1.75,RIPPLE_SPEED=465,RIPPLE_BAND=82,FLOW_RATE=1.8;
  const near={x:0,y:0,weight:0};
  const qa=new URLSearchParams(location.search).has('breezeQA');let lastImpulse=-10,lastImpulseX=-1000,lastImpulseY=-1000,frameCount=0,falling=null,nextFall=2.2,fallCount=0,fallImpacts=0;
  let visible=false,running=false,raf=0,last=0,elapsed=0,view={sx:1,sy:1,ox:0,oy:0,w:1,h:1},bounds=null,dpr=1,pointer={x:0,y:0,active:false},pattern=null,resizePending=false;
  function pigmentPattern(){const p=document.createElement('canvas');p.width=p.height=64;const pc=p.getContext('2d');const image=pc.createImageData(64,64);let seed=78;for(let i=0;i<4096;i++){seed=(seed*1664525+1013904223)>>>0;let v=(seed>>>24)&255;image.data[i*4]=image.data[i*4+1]=image.data[i*4+2]=v>127?238:65;image.data[i*4+3]=12+Math.floor(Math.abs(v-128)*.23)}pc.putImageData(image,0,0);return ctx.createPattern(p,'repeat')}
  function resize(){resizePending=false;bounds=canvas.getBoundingClientRect();const w=Math.max(1,bounds.width),h=Math.max(1,bounds.height);dpr=Math.min(devicePixelRatio||1,1.35);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);if(innerWidth<=760){const s=Math.max(w/W,h/H);view={w,h,sx:s,sy:s,ox:(w-W*s)*.89,oy:h-H*s}}else{view={w,h,sx:w/W,sy:h/H,ox:0,oy:0}}pattern=pigmentPattern();draw(0);}
  function requestResize(){if(resizePending)return;resizePending=true;requestAnimationFrame(resize)}
  function point(event){if(!bounds)bounds=canvas.getBoundingClientRect();return {x:(event.clientX-bounds.left-view.ox)/view.sx,y:(event.clientY-bounds.top-view.oy)/view.sy}}
  function emit(x,y,strength=26,force=false){
    if(!running||reduce.matches||x<640||x>W+12||y<0||y>H)return;
    if(!force&&(elapsed-lastImpulse<.14||Math.hypot(x-lastImpulseX,y-lastImpulseY)<27))return;
    impulses.push({x,y,start:elapsed,strength});if(impulses.length>MAX_RIPPLES)impulses.shift();lastImpulse=elapsed;lastImpulseX=x;lastImpulseY=y;
  }
  function screen(event){let q=point(event);pointer.x=q.x;pointer.y=q.y;pointer.active=true;emit(q.x,q.y)}
  stage.addEventListener('pointerenter',e=>{bounds=canvas.getBoundingClientRect();if(fine.matches&&e.pointerType!=='touch'&&!reduce.matches)screen(e)},{passive:true});
  stage.addEventListener('pointermove',e=>{if(fine.matches&&e.pointerType!=='touch'&&!reduce.matches)screen(e)},{passive:true});
  stage.addEventListener('pointerdown',e=>{if(reduce.matches)return;bounds=canvas.getBoundingClientRect();let q=point(e);emit(q.x,q.y,34,true)},{passive:true});
  stage.addEventListener('pointerleave',()=>pointer.active=false,{passive:true});
  window.addEventListener('scroll',()=>{if(pointer.active)pointer.active=false},{passive:true});
  // One outward-travelling damped wave train per impulse. Field is zero outside
  // the finite annular front and is shared by the real painted texture and leaves.
  function field(x,y){let dx=0,dy=0;if(near.weight>.005){const vx=x-near.x,vy=y-near.y,dist=Math.hypot(vx,vy);if(dist<190){const force=near.weight*29*Math.pow(1-dist/190,1.35),inv=1/Math.max(18,dist);dx+=vx*inv*force;dy+=vy*inv*force;}};for(const p of impulses){const age=elapsed-p.start;if(age<0||age>RIPPLE_LIFE)continue;const vx=x-p.x,vy=y-p.y,dist=Math.hypot(vx,vy),front=age*RIPPLE_SPEED,delta=dist-front;if(Math.abs(delta)>RIPPLE_BAND*1.65)continue;const envelope=Math.exp(-.5*(delta/RIPPLE_BAND)**2)*Math.pow(1-age/RIPPLE_LIFE,1.15);const wave=Math.sin(delta*.059)*p.strength*envelope;const inv=1/Math.max(14,dist);dx+=vx*inv*wave;dy+=vy*inv*wave}return [Math.max(-31,Math.min(31,dx)),Math.max(-31,Math.min(31,dy))]}
  window.addEventListener('resize',requestResize,{passive:true});
  if('ResizeObserver'in window)new ResizeObserver(requestResize).observe(canvas);
  function ribbon(t,index){const a=Math.sin(t*.38+index*1.6)*7,b=Math.sin(t*.31+1.4+index)*5;ctx.beginPath();
    if(index===0){ctx.moveTo(1535,86);ctx.bezierCurveTo(1340,38+a,1240,126+b,1143,210+a);ctx.bezierCurveTo(1037,305+b,954,345+a,837,308+b);ctx.bezierCurveTo(753,282+b,704,354+a,761,429+b);ctx.bezierCurveTo(795,472,860,503+b,920,505);ctx.bezierCurveTo(832,474,786,427+a,804,382);ctx.bezierCurveTo(855,296+a,953,408+b,1080,330);ctx.bezierCurveTo(1238,226+a,1340,116+b,1535,146);ctx.closePath()}
    else{ctx.moveTo(1530,365);ctx.bezierCurveTo(1350,311+a,1240,377+b,1132,465+a);ctx.bezierCurveTo(1030,550+b,968,595+a,833,633+b);ctx.bezierCurveTo(684,668+a,562,665+b,401,648);ctx.bezierCurveTo(552,708,747,718+b,921,665+a);ctx.bezierCurveTo(1180,586+b,1290,421+a,1530,478);ctx.closePath()}
    const grad=ctx.createLinearGradient(650,690,1490,110);if(index===0){grad.addColorStop(0,'rgba(104,143,44,.03)');grad.addColorStop(.54,'rgba(113,153,49,.16)');grad.addColorStop(1,'rgba(143,177,76,.09)')}else{grad.addColorStop(0,'rgba(102,159,133,.04)');grad.addColorStop(.6,'rgba(29,109,91,.16)');grad.addColorStop(1,'rgba(99,165,144,.06)')};ctx.fillStyle=grad;ctx.fill();if(pattern){ctx.save();ctx.globalAlpha=.16;ctx.fillStyle=pattern;ctx.fill();ctx.restore()}}
  function thread(t){ctx.lineCap='round';ctx.lineWidth=1.5;ctx.strokeStyle='rgba(255,255,242,.6)';ctx.beginPath();const k=Math.sin(t*.27)*6;ctx.moveTo(1500,140);ctx.bezierCurveTo(1368,84+k,1264,160-k,1160,249);ctx.bezierCurveTo(1056,339+k,930,381-k,804,337);ctx.bezierCurveTo(720,307,638,341+k,667,402);ctx.stroke();ctx.beginPath();ctx.moveTo(1490,519);ctx.bezierCurveTo(1391,458-k,1310,469+k,1210,512);ctx.bezierCurveTo(1110,557,1030,632+k,914,658);ctx.bezierCurveTo(786,687-k,702,676,614,640);ctx.stroke()}
  function rounded(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();ctx.stroke()}
  function line(x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
  function motifs(t){ctx.save();ctx.strokeStyle='rgba(255,255,246,.86)';ctx.lineWidth=2;ctx.lineJoin='round';ctx.lineCap='round';const k=Math.sin(t*.31)*3;
    ctx.save();ctx.translate(1242,182+k);ctx.rotate(-.16+Math.sin(t*.19)*.012);rounded(0,0,155,96,11);line(10,22,143,22);[12,23,34].forEach(x=>{ctx.beginPath();ctx.arc(x,11,2,0,Math.PI*2);ctx.stroke()});rounded(13,33,56,48,3);line(14,34,68,80);line(68,34,14,80);[37,53,70].forEach((y,i)=>line(82,y,140-i*7,y));ctx.restore();
    ctx.save();ctx.translate(930,406-k);ctx.rotate(-.18+Math.sin(t*.22+1)*.015);rounded(0,0,106,119,12);[25,53,81].forEach((y,i)=>{ctx.beginPath();ctx.arc(15,y,6,0,Math.PI*2);ctx.stroke();line(29,y-4,86-i*5,y-4);line(29,y+4,74-i*3,y+4)});ctx.restore();
    ctx.save();ctx.translate(1202,552+k);ctx.rotate(-.17);rounded(0,0,82,32,16);ctx.beginPath();ctx.arc(28,15,7,0,Math.PI*2);ctx.stroke();line(34,21,39,26);rounded(92,0,54,32,16);[105,119,132].forEach(x=>{ctx.beginPath();ctx.arc(x,16,2,0,Math.PI*2);ctx.stroke()});ctx.restore();ctx.restore()}
  function leaf(l,t,dt,idx){const windX=Math.sin(t*.53+l.phase)*4.5,windY=Math.cos(t*.43+l.phase)*3.2;let tx=0,ty=0,ta=0;
    if(pointer.active&&!reduce.matches){let px=l.x+windX-pointer.x,py=l.y+windY-pointer.y;let distance=Math.hypot(px,py);if(distance<145){let force=Math.pow(1-distance/145,1.55)*42,inv=1/Math.max(14,distance);tx=px*inv*force;ty=py*inv*force;ta=(px<0?-.42:.42)*(force/42)}}
    const wv=field(l.x,l.y);tx+=wv[0]*1.35;ty+=wv[1]*1.35;ta+=Math.max(-.35,Math.min(.35,wv[0]*.026));
    const k=30,d=8.5; l.vx+=(k*(tx-l.dx)-d*l.vx)*dt;l.vy+=(k*(ty-l.dy)-d*l.vy)*dt;l.vt+=(k*(ta-l.turn)-d*l.vt)*dt;l.dx+=l.vx*dt;l.dy+=l.vy*dt;l.turn+=l.vt*dt;
    l.drawX=l.dx+wv[0]*.45;l.drawY=l.dy+wv[1]*.45;ctx.save();ctx.translate(l.x+windX+l.drawX,l.y+windY+l.drawY);ctx.rotate(l.angle+Math.sin(t*.48+l.phase)*.055+l.turn+wv[0]*.012);const len=l.len,w=len*.20,bend=l.turn*len*.22;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(len*.42,-w+bend,len,0);ctx.quadraticCurveTo(len*.44,w+bend,0,0);ctx.closePath();const g=ctx.createLinearGradient(0,-w,len,w);g.addColorStop(0,'rgba(100,134,48,.65)');g.addColorStop(.5,l.color);g.addColorStop(1,'rgba(138,162,83,.68)');ctx.globalAlpha=.82;ctx.fillStyle=g;ctx.fill();if(pattern){ctx.globalAlpha=.28;ctx.fillStyle=pattern;ctx.fill()};ctx.globalAlpha=.70;ctx.strokeStyle='#5e7938';ctx.lineWidth=.85;ctx.stroke();ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(len*.48,bend*.45,len*.92,0);ctx.stroke();ctx.restore()}
  // Native GPU texture sampling (not a 3D scene): continuous inverse water
  // displacement keeps the approved painted pigment and white motifs intact.
  let gpu=null,gpuFailed=false;
  function initGPU(){if(gpu||gpuFailed||!artReady)return;try{
    const surface=document.createElement('canvas'),gl=surface.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');
    const vertex=`attribute vec2 a_position; varying vec2 uv; void main(){gl_Position=vec4(a_position,0.0,1.0);uv=vec2(a_position.x*.5+.5,.5-a_position.y*.5);}`;
    const fragment=`precision highp float; varying vec2 uv; uniform sampler2D paint; uniform float clock; uniform vec4 nearPoint; uniform vec4 pulse[4]; uniform float still;
      vec2 field(vec2 p){vec2 d=vec2(0.0);vec2 n=p-nearPoint.xy;float r=length(n);if(nearPoint.z>.005&&r<190.0){d+=n/max(18.0,r)*nearPoint.z*29.0*pow(max(0.0,1.0-r/190.0),1.35);}
      for(int i=0;i<4;i++){vec4 q=pulse[i];if(q.z<0.0||q.z>1.75)continue;vec2 v=p-q.xy;float dist=length(v);float delta=dist-q.z*465.0;if(abs(delta)>135.3)continue;float e=exp(-.5*pow(delta/82.0,2.0))*pow(max(0.0,1.0-q.z/1.75),1.15);d+=v/max(14.0,dist)*sin(delta*.059)*q.w*e;}
      return clamp(d,vec2(-31.0),vec2(31.0));}
      void main(){vec2 p=vec2(660.0+uv.x*852.0,-2.0+uv.y*764.0);vec2 src=p-field(p);float f=clamp((src.x-660.0)/852.0,0.0,1.0);float w=(sin(clock*.38+f*4.8)*4.3+sin(clock*.22-f*5.2)*2.5)*(1.0-still);vec2 tex=vec2(f,clamp((src.y+2.0-w)/764.0,0.0,1.0));vec4 c=texture2D(paint,tex);float alpha=smoothstep(650.0,782.0,p.x);gl_FragColor=vec4(c.rgb,c.a*alpha);}`;
    function compile(type,code){const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader}
    const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const attr=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);gl.uniform1i(gl.getUniformLocation(program,'paint'),0);
    gpu={surface,gl,program,clock:gl.getUniformLocation(program,'clock'),near:gl.getUniformLocation(program,'nearPoint'),pulse:gl.getUniformLocation(program,'pulse[0]'),still:gl.getUniformLocation(program,'still'),data:new Float32Array(16)};surface.addEventListener('webglcontextlost',event=>{event.preventDefault();gpu=null;gpuFailed=true;stage.dataset.rippleRenderer='canvas-mesh'},false);stage.dataset.rippleRenderer='gpu-water';
  }catch{gpuFailed=true;stage.dataset.rippleRenderer='canvas-mesh'}}
  function drawGPUPaint(t){initGPU();if(!gpu)return false;const {surface,gl,data}=gpu;const w=Math.max(2,Math.round(852*view.sx*dpr)),h=Math.max(2,Math.round(764*view.sy*dpr));if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;}gl.viewport(0,0,w,h);for(let i=0;i<4;i++){const p=impulses[i],j=i*4;data[j]=p?.x||0;data[j+1]=p?.y||0;data[j+2]=p?elapsed-p.start:-1;data[j+3]=p?.strength||0}gl.uniform1f(gpu.clock,t);gl.uniform4f(gpu.near,near.x,near.y,near.weight,0);gl.uniform4fv(gpu.pulse,data);gl.uniform1f(gpu.still,reduce.matches?1:0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);ctx.drawImage(surface,660,-2,852,764);return true}
  function drawPaint(t){if(!artReady)return;if(drawGPUPaint(t))return;const sw=art.naturalWidth,sh=art.naturalHeight,strip=24;
    const base=x=>reduce.matches?0:Math.sin(t*.38+x*4.8)*4.3+Math.sin(t*.22-x*5.2)*2.5;
    if(!impulses.length&&near.weight<.005){for(let x=0;x<sw;x+=strip){const n=Math.min(strip,sw-x),f=x/sw,xx=660+f*852;ctx.drawImage(art,x,0,n,sh,xx,-2+base(f),n*852/sw+1.3,764)}}else{
      // Adaptively warp a small rectangular mesh around the active water front.
      // Draw the actual raster pigment, including its white wireframe illustrations;
      // smooth source-to-destination corner mapping preserves its original grain.
      const step=40,nx=Math.ceil(sw/step),ny=Math.ceil(sh/step),xx=[],yy=[],vectors=[];
      for(let i=0;i<=nx;i++)xx.push(Math.min(sw,i*step));for(let j=0;j<=ny;j++)yy.push(Math.min(sh,j*step));
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const f=xx[i]/sw,x=660+f*852,y=-2+yy[j]/sh*764+base(f),v=field(x,y);vectors.push([x+v[0],y+v[1],v[0],v[1]])}
      function triangle(vertices,origin,horizontal,vertical,x,y,w,h){
        const cx=(vertices[0][0]+vertices[1][0]+vertices[2][0])/3,cy=(vertices[0][1]+vertices[1][1]+vertices[2][1])/3;
        ctx.save();ctx.beginPath();for(let i=0;i<3;i++){const v=vertices[i],vx=v[0]-cx,vy=v[1]-cy,len=Math.max(1,Math.hypot(vx,vy)),px=v[0]+vx/len*.9,py=v[1]+vy/len*.9;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}ctx.closePath();ctx.clip();ctx.transform(horizontal[0],horizontal[1],vertical[0],vertical[1],origin[0],origin[1]);
        const x0=Math.max(0,x-1),y0=Math.max(0,y-1),x1=Math.min(sw,x+w+1),y1=Math.min(sh,y+h+1);ctx.drawImage(art,x0,y0,x1-x0,y1-y0,x0-x,y0-y,x1-x0,y1-y0);ctx.restore()
      }
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const a=vectors[j*(nx+1)+i],b=vectors[j*(nx+1)+i+1],c=vectors[(j+1)*(nx+1)+i],d=vectors[(j+1)*(nx+1)+i+1],w=xx[i+1]-xx[i],h=yy[j+1]-yy[j],x=xx[i],y=yy[j];
        const range=Math.max(Math.abs(a[2]-b[2]),Math.abs(a[2]-c[2]),Math.abs(a[2]-d[2]),Math.abs(a[3]-b[3]),Math.abs(a[3]-c[3]),Math.abs(a[3]-d[3]));
        if(range<.35){const left=(a[0]+c[0])*.5,right=(b[0]+d[0])*.5,top=(a[1]+b[1])*.5,bottom=(c[1]+d[1])*.5;ctx.drawImage(art,x,y,w,h,left-.5,top-.5,Math.max(1,right-left+1.4),Math.max(1,bottom-top+1.4));continue}
        const h1=[(b[0]-a[0])/w,(b[1]-a[1])/w],v1=[(c[0]-a[0])/h,(c[1]-a[1])/h],o2=[b[0]+c[0]-d[0],b[1]+c[1]-d[1]],h2=[(d[0]-c[0])/w,(d[1]-c[1])/w],v2=[(d[0]-b[0])/h,(d[1]-b[1])/h];triangle([a,b,c],a,h1,v1,x,y,w,h);triangle([b,d,c],o2,h2,v2,x,y,w,h)
      }
    }
    ctx.globalAlpha=1;ctx.save();ctx.globalCompositeOperation='destination-in';const fade=ctx.createLinearGradient(650,0,782,0);fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'rgba(0,0,0,1)');ctx.fillStyle=fade;ctx.fillRect(630,-30,920,820);ctx.restore()
  }
  function rings(){if(!impulses.length)return;ctx.save();ctx.beginPath();ctx.rect(665,0,850,760);ctx.clip();ctx.lineWidth=1.45;for(const p of impulses){const age=elapsed-p.start,r=age*RIPPLE_SPEED;if(age<0||age>RIPPLE_LIFE||r<7)continue;const alpha=.32*Math.min(1,p.strength/26)*Math.pow(1-age/RIPPLE_LIFE,1.5);ctx.strokeStyle=`rgba(255,255,242,${alpha})`;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.stroke();if(r>27){ctx.strokeStyle=`rgba(55,119,101,${alpha*.56})`;ctx.beginPath();ctx.arc(p.x,p.y,r-24,0,Math.PI*2);ctx.stroke()}}ctx.restore()}
  function fallingLeaf(){
    if(reduce.matches)return;
    if(!falling&&elapsed>=nextFall){fallCount++;const mobile=innerWidth<=760;falling={start:elapsed,x:mobile?1320:1125+(fallCount%2)*155,y:70,land:mobile?565:535,duration:3.0+(fallCount%2)*.35,len:29+(fallCount%2)*4,landed:false};}
    if(!falling)return;const f=falling,age=elapsed-f.start,u=Math.min(1,age/f.duration);let x=f.x+Math.sin(u*7.4)*30+u*44,y=f.y+(f.land-f.y)*(u*.72+u*u*.28),angle=-.9+Math.sin(u*8.4)*.68+u*.88,alpha=.84;
    if(u>=1){const a=age-f.duration;x=f.x+Math.sin(7.4)*30+44+a*8;y=f.land+Math.sin(a*5)*3*Math.exp(-a*.55);angle=-.02+Math.sin(a*4.2)*.22*Math.exp(-a*.6);if(!f.landed){f.landed=true;fallImpacts++;emit(x,y,11,true)}alpha=.84*Math.max(0,1-Math.max(0,a-1.6)/1.2);if(a>2.8){falling=null;nextFall=elapsed+5.8;return}}
    const wv=field(x,y);x+=wv[0]*.45;y+=wv[1]*.45;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;const len=f.len,w=len*.21;ctx.beginPath();ctx.moveTo(-len*.48,0);ctx.quadraticCurveTo(0,-w,len*.52,0);ctx.quadraticCurveTo(0,w,-len*.48,0);ctx.closePath();const g=ctx.createLinearGradient(-len*.5,-w,len*.5,w);g.addColorStop(0,'#7b9144');g.addColorStop(.58,'#b1bd6e');g.addColorStop(1,'#789845');ctx.fillStyle=g;ctx.fill();if(pattern){ctx.globalAlpha=alpha*.28;ctx.fillStyle=pattern;ctx.fill()}ctx.globalAlpha=alpha*.8;ctx.strokeStyle='#5e7938';ctx.lineWidth=.85;ctx.stroke();ctx.beginPath();ctx.moveTo(-len*.43,0);ctx.quadraticCurveTo(0,1,len*.45,0);ctx.stroke();ctx.restore()
  }
  function draw(dt){const follow=1-Math.exp(-dt*12);if(pointer.active&&near.weight<.005){near.x=pointer.x;near.y=pointer.y;}near.x+=(pointer.x-near.x)*follow;near.y+=(pointer.y-near.y)*follow;near.weight+=((pointer.active?1:0)-near.weight)*(1-Math.exp(-dt*7));const t=reduce.matches?0:elapsed*FLOW_RATE;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,view.w,view.h);ctx.translate(view.ox,view.oy);ctx.scale(view.sx,view.sy);drawPaint(t);ribbon(t,0);ribbon(t,1);rings();if(!artReady){thread(t);motifs(t)}leaves.forEach((l,i)=>leaf(l,t,dt,i));fallingLeaf();if(qa&&++frameCount%2===0){const samples=[[1320,220],[985,465],[1280,565]].map(([x,y])=>Math.hypot(...field(x,y)));const embedded=[[875,145],[925,222],[739,287],[704,450],[830,483],[1410,272],[1180,620]].map(([x,y])=>Math.hypot(...field(x,y)));stage.dataset.rippleQa=JSON.stringify({count:impulses.length,radius:impulses.length?(elapsed-impulses[0].start)*RIPPLE_SPEED:0,motifPx:samples,embeddedLeafPx:embedded,nativeLeafPx:leaves.map(l=>Math.hypot(l.drawX||0,l.drawY||0)),leafPx:Math.max(...leaves.map(l=>Math.hypot(l.drawX||0,l.drawY||0))),nearWeight:near.weight,fallState:falling?(falling.landed?'floating':'falling'):'idle',fallImpacts,t:elapsed});}if(!reduce.matches){stage.style.setProperty('--ribbon-x',`${Math.sin(t*.23)*4.2}px`);stage.style.setProperty('--ribbon-y',`${Math.cos(t*.24)*3.3}px`);stage.style.setProperty('--wash-x',`${Math.sin(t*.31+1.3)*8}px`);stage.style.setProperty('--wash-y',`${Math.cos(t*.45)*4}px`)}}
  function tick(now){if(!running)return;if(reduce.matches||!visible||document.hidden){sync();return}const dt=last?Math.min(.035,(now-last)/1000):.016;last=now;elapsed+=dt;while(impulses.length&&elapsed-impulses[0].start>RIPPLE_LIFE)impulses.shift();draw(dt);raf=requestAnimationFrame(tick)}
  function sync(){const should=visible&&!document.hidden&&!reduce.matches;if(should&&!running){running=true;last=0;stage.dataset.motionState='running';raf=requestAnimationFrame(tick)}else if(!should&&running){running=false;cancelAnimationFrame(raf);last=0;pointer.active=false;impulses.length=0;near.weight=0;stage.dataset.motionState='paused'}if(reduce.matches){impulses.length=0;near.weight=0;pointer.active=false;falling=null;nextFall=elapsed+2.2;stage.dataset.motionState='reduced';leaves.forEach(l=>{l.dx=l.dy=l.vx=l.vy=l.turn=l.vt=0});draw(0)}}
  if('IntersectionObserver'in window)new IntersectionObserver(e=>{visible=e.some(v=>v.isIntersecting);sync()},{rootMargin:'0px',threshold:.01}).observe(stage);else{visible=true;sync()}
  const ready=()=>{if(art.naturalWidth>0){artReady=true;stage.dataset.artReady='true';draw(0)}};if(art.complete)ready();else art.addEventListener('load',ready,{once:true});
  document.addEventListener('visibilitychange',sync);reduce.addEventListener('change',sync);fine.addEventListener('change',()=>pointer.active=false);resize();sync();
})();
