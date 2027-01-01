// Draws the heading out of text characters: lit from a moving light, with depth,
// over faint drifting contour lines. The real heading stays in the page for
// screen readers, search engines and anyone without JavaScript.
(function(){
  var cv=document.querySelector('canvas'),c=cv.getContext('2d'),h1=document.querySelector('h1');
  if(!c)return;
  var still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  var RAMP=" `:;^=L/isCZObQ#",EDGE='-/|\\',G=RAMP+EDGE,LV=28,SX=3,SY=4;
  var W,H,dpr,cw,ch,cols,rows,atlas,groups,fs,box,note,m=document.createElement('canvas'),mc=m.getContext('2d',{willReadFrequently:true});
  var front,back,lx=.3,ly=.2,tx=null,ty=null,mx=-9e9,my=-9e9,heat=0;

  function mix(a,b,t){return [0,1,2].map(function(i){return Math.round(a[i]+(b[i]-a[i])*t)})}
  function tone(v){ // 0 dark blue, 1 white
    return v<.2?mix([22,26,38],[46,56,88],v/.2):v<.5?mix([46,56,88],[104,128,196],(v-.2)/.3):v<.75?mix([104,128,196],[190,196,222],(v-.5)/.25):mix([190,196,222],[255,255,255],(v-.75)/.25);
  }
  // every character in every brightness, drawn once and then stamped
  function build(){
    atlas=document.createElement('canvas');atlas.width=G.length*cw;atlas.height=LV*ch;var a=atlas.getContext('2d');
    a.font='600 '+ch*.86+'px ui-monospace,SFMono-Regular,Menlo,Consolas,"DejaVu Sans Mono",monospace';a.textBaseline='middle';a.textAlign='center';
    var s=Math.min(1.15,cw/a.measureText('M').width);
    for(var l=0;l<LV;l++){a.fillStyle='rgb('+tone(l/(LV-1))+')';
      for(var g=1;g<G.length;g++){a.save();a.beginPath();a.rect(g*cw,l*ch,cw,ch);a.clip();a.translate((g+.5)*cw,(l+.54)*ch);a.scale(s,1);a.fillText(G[g],0,0);a.restore()}}
  }
  function size(){
    dpr=Math.min(devicePixelRatio||1,2.5);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    fs=parseFloat(getComputedStyle(h1).fontSize);
    // small enough that every letter stroke is several characters wide
    cw=Math.max(4,Math.round(Math.max(3,Math.min(7.5,fs/42))*dpr));ch=Math.round(cw*1.75);
    cols=Math.ceil(cv.width/cw);rows=Math.ceil(cv.height/ch);m.width=cols*SX;m.height=rows*SY;
    front=new Float32Array(cols*rows);back=new Float32Array(cols*rows);
    var r=document.createRange();groups=[h1,document.querySelector('.price')].map(function(el){
      var g={fs:parseFloat(getComputedStyle(el).fontSize),l:[]},w=document.createTreeWalker(el,4),n,b=el.getBoundingClientRect();
      while(n=w.nextNode())for(var i=0;i<n.data.length;i++){if(!n.data[i].trim())continue;r.setStart(n,i);r.setEnd(n,i+1);var q=r.getBoundingClientRect();g.l.push({s:n.data[i],x:q.left,y:q.top+q.height/2,w:q.width})}
      g.x=b.left;g.y=b.top;g.h=b.height;g.w=Math.max.apply(0,g.l.map(function(l){return l.x+l.w}))-b.left;
      mc.font='700 '+g.fs+'px Instrument,system-ui,sans-serif';var m0=mc.measureText('x'),up=m0.fontBoundingBoxAscent||g.fs*.97,dn=m0.fontBoundingBoxDescent||g.fs*.25;
      g.l.forEach(function(l){l.y+=(up-dn)/2});return g});
    box=groups[0];
    var p=document.querySelector('p');r.selectNodeContents(p);note=r.getBoundingClientRect();
    build();
  }
  // the heading drawn tiny, one small block of pixels per character cell
  // ex, ey: how far to smear it, which gives the letters their side walls
  function mask(turn,tilt,ex,ey){
    var kx=SX*dpr/cw,ky=SY*dpr/ch,sx=Math.cos(turn*1.4);
    mc.setTransform(1,0,0,1,0,0);mc.fillStyle='#000';mc.fillRect(0,0,m.width,m.height);mc.fillStyle=mc.strokeStyle='#fff';mc.lineJoin='round';
    groups.forEach(function(g){
      var X=g.x+g.w/2,Y=g.y+g.h/2,n=ex||ey?5:0;mc.font='700 '+g.fs+'px Instrument,system-ui,sans-serif';mc.lineWidth=g.fs*(g===box?.022:.03);
      for(var k=n?1:0;k<=n;k++){var q=n?k/n*g.fs:0;
        mc.setTransform(kx*sx,ky*turn*.10,kx*tilt,ky,kx*(X-X*sx-Y*tilt+ex*q),ky*(-X*turn*.10+ey*q));
        g.l.forEach(function(l){mc.fillText(l.s,l.x,l.y);mc.strokeText(l.s,l.x,l.y)})}
    });
  }
  function read(out){
    var d=mc.getImageData(0,0,m.width,m.height).data,w=m.width;
    for(var y=0;y<rows;y++)for(var x=0;x<cols;x++){var s=0;for(var j=0;j<SY;j++)for(var i=0;i<SX;i++)s+=d[((y*SY+j)*w+x*SX+i)*4];out[y*cols+x]=s/(255*SX*SY)}
  }
  function hash(x,y){var n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296}
  function noise(x,y){var i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);var a=hash(i,j),b=hash(i+1,j),p=hash(i,j+1),q=hash(i+1,j+1);return a+(b-a)*f+(p-a)*g+(a-b-p+q)*f*g}
  function stamp(g,v,x,y){var l=Math.max(0,Math.min(LV-1,Math.round(v*(LV-1))));c.drawImage(atlas,g*cw,l*ch,cw,ch,x*cw,y*ch,cw,ch)}

  function draw(t,intro){
    var turn=.16*Math.sin(t*.55)+(lx-.5)*.16,tilt=-.05*Math.sin(t*.55+.5)-(lx-.5)*.05;
    mask(turn,tilt,0,0);read(front);
    mask(turn,tilt,.055*Math.sin(t*.55+.3)+.02+(lx-.5)*.05,.045+.02*Math.cos(t*.43)+(ly-.5)*.03);read(back);
    c.fillStyle='#05060a';c.fillRect(0,0,cv.width,cv.height);
    var F=front,B=back,px=cw/dpr,py=ch/dpr,band=((t*.17)%1.5-.25)*(box.w+box.h),tick=Math.floor(t*7);
    for(var y=0;y<rows;y++)for(var x=0;x<cols;x++){
      var i=y*cols+x,f=F[i],X=x*px,Y=y*py,r=hash(x,y);
      var near=Math.exp(-((X-mx)*(X-mx)+(Y-my)*(Y-my))/(fs*fs*.16))*heat;
      if(intro<1.3&&r*.5+(X-box.x)/box.w*.8>intro){if(f>.5&&r*.5+(X-box.x)/box.w*.8<intro+.25)stamp(2+(hash(x+tick*7,y)*12|0),.35,x,y);continue}
      if(f>.5){
        var l=x?F[i-1]:0,R=x<cols-1?F[i+1]:0,u=y?F[i-cols]:0,d=y<rows-1?F[i+cols]:0;
        // light: top left of the heading is bright, falling to blue, plus a sweep and the pointer
        var u1=(X-box.x)/box.w,v1=Math.min(1,(Y-box.y)/box.h),s=(X-box.x)+(Y-box.y)*.6-band,lit=.90-.24*u1-.24*v1+.5*Math.exp(-s*s/(fs*fs*.35))+.55*near;
        lit+=(noise(X/fs*3.2+t*.35,Y/fs*3.2-t*.22)-.5)*.42;
        if(l<.5||R<.5||u<.5||d<.5){
          var gx=(R-l)/px,gy=(d-u)/py;if(!gx&&!gy)gy=1;
          var a=(Math.atan2(gx,gy)*180/Math.PI+360)%180; // direction the edge runs in
          stamp(RAMP.length+(a<24||a>156?0:a<76?1:a<104?2:3),Math.max(.8,lit+.3),x,y);
        }else{
          lit=Math.max(.36,Math.min(1,lit));var j=hash(x+(hash(y,x+Math.floor(t*3+r*9))<.3?tick:0),y*3);
          stamp(Math.max(4,Math.min(15,Math.round(3.4+lit*11.4+(j-.5)*3+near*(j-.5)*9))),lit,x,y);
        }
      }else if(B[i]>.45)stamp(3+(hash(x,y+Math.floor(t*2+r*5))*3|0),.27+.12*r+.3*near,x,y);
      else if(f<.12&&!(X>note.left-20&&X<note.right+20&&Y>note.top-14&&Y<note.bottom+10)){
        // contour lines of a slowly shifting landscape
        var n=noise(X/190+t*.05,Y/190-t*.03)*.72+noise(X/80-t*.04,Y/80+7)*.28,z=Math.abs((n*6.5)%1-.5);
        if(z<.075+near*.1)stamp(z<.02?(r<.12?4:3):z<.05?2:1,.10+.10*noise(X/260+9,Y/260-t*.08)+.45*near,x,y);
      }
    }
  }
  var t0=0,last=0,T=6;
  function tick(now){
    requestAnimationFrame(tick);if(document.hidden||now-last<30)return;
    var dt=Math.min(.1,(now-(last||now))/1000);last=now;T+=dt;t0+=dt;
    if(tx!=null){lx+=(tx-lx)*Math.min(1,dt*5);ly+=(ty-ly)*Math.min(1,dt*5)}
    heat*=Math.exp(-dt*.5);draw(T,t0*.95);
  }
  addEventListener('pointermove',function(e){if(!e.clientX&&!e.clientY)return;tx=e.clientX/W;ty=e.clientY/H;mx=e.clientX;my=e.clientY;heat=1},{passive:true});
  addEventListener('pointerdown',function(e){mx=e.clientX;my=e.clientY;heat=1},{passive:true});
  addEventListener('resize',function(){size();if(still)draw(6,9)});
  document.fonts.load('700 100px Instrument').then(function(){size();document.body.className='on';if(still)draw(6,9);else requestAnimationFrame(tick)});
})();
