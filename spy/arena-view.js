// The covers are illustrations. Every arena, character and moving object is drawn in-game.
function makeArenaView(canvas, mode) {
  const scale=1.5;
  const W=960,H=480;
  const layer=document.createElement('canvas');
  layer.width=canvas.width=W*scale;
  layer.height=canvas.height=H*scale;
  const cx=canvas.getContext('2d');
  let c=layer.getContext('2d');
  c.scale(scale,scale);
  cx.scale(scale,scale);
  const dark='#08142d',white='#fff',gold='#ffcf4d';
  const colors=['#42f6c2','#ff8841'];
  const shadows=['#068f90','#c84121'];
  const tau=Math.PI*2;

  function paint(fill,stroke,w=3) {
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}
  }
  function rect(x,y,w,h,fill,r=0,stroke,line) {
    c.beginPath();c.roundRect(x,y,w,h,r);paint(fill,stroke,line);
  }
  function dot(x,y,r,fill,stroke,w) {
    c.beginPath();c.arc(x,y,r,0,tau);paint(fill,stroke,w);
  }
  function path(points,color,stroke,w) {
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(color)c.closePath();
    paint(color,stroke,w);
  }
  function line(points,stroke,w=3){path(points,null,stroke,w);}
  function text(label,x,y,size,color=white,edge=dark) {
    c.font=`700 ${size}px Space, sans-serif`;
    c.textAlign='center';c.textBaseline='middle';
    if(edge){c.strokeStyle=edge;c.lineWidth=5;c.strokeText(label,x,y);}
    c.fillStyle=color;c.fillText(label,x,y);
  }
  function sky(...stops) {
    const fill=c.createLinearGradient(0,0,0,H);
    stops.forEach((v,i)=>fill.addColorStop(i/(stops.length-1),v));
    rect(0,0,W,H,fill);
  }
  let seed=79;
  function random() {seed=seed*16807%2147483647;return seed/2147483647;}
  function stars() {
    for(let j=0;j<145;j++)dot(random()*W,random()*H,random()*1.7+.3,'#d9efffa8');
  }
  function grid(gap,color) {
    for(let y=0;y<=480;y+=gap)line([0,y,W,y],color,1);
    for(let x=0;x<=960;x+=gap)line([x,0,x,H],color,1);
  }
  function skyline() {
    sky('#34246c',mode==='hoops'?'#fd684d':'#b53896','#ffb76b','#172247');
    stars();
    dot(490,204,97,'#ffdc85');
    for(let i=0;i<6;i++)rect(370,213+i*14,240,2+i,'#fa8472');
    for(let n=0;n<3;n++){
      for(let x=-6;x<W;){
        const w=random()*72+26;
        const top=120+n*80+random()*142+67*Math.sin(Math.PI*x/W);
        const color=['#59336e','#332454','#101934'][n];
        if(random()<.45) {
          rect(x+w*.37,top-12,w*.36,16,color);
          line([x+w/2,top-3,x+w/2,top-45],color);
          dot(x+w/2,top-45,2,'#ff7c86');
        }
        rect(x,top,w,H-top,color);
        for(let a=x+6;a<x+w-7;a+=12)for(let y=top+9;y<H;y+=16){
          if(random()>.63)rect(a,y,6,8,random()>.6?'#ffa07e85':'#bf94f468');
        }
        x+=w+2;
      }
    }
  }
  function palm(x,dir) {
    c.save(); c.translate(x,340); c.scale(dir,1);
    path([0,0,18,0,3,-81,12,-175,-1,-175,-11,-80],'#804047');
    for(let i=0;i<9;i++) {
      c.save();c.translate(4,-175);c.rotate(i*.63-2.1);
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(52,-44,101,2);c.quadraticCurveTo(70,-9,0,8);
      paint(i%2?'#08665c':'#0b8971');c.restore();
    }
    c.restore();
  }

  function background() {
    switch(mode){
      case 'tag':
      case 'hoops':
        skyline();break;
      case 'gems':
        sky('#080f31','#164570','#148eaf','#06284f');stars();
        for(let i=0;i<103;i++){
          const x=random()*W;
          const y=i%3?480:0;
          const tip=y+(y?-1:1)*(random()*143+36);
          path([x-42,y,x,tip,x+38,y],'#08204c');
          path([x,tip,x+12,y,x+38,y],i%2?'#24578a':'#145080');
        }
        break;
      case 'ship':
      case 'race':
        sky('#0b0c36','#281d61','#0b245d','#071530');
        stars();
        c.save(); c.translate(715,104);c.rotate(-.27);
        c.beginPath();c.ellipse(0,0,113,27,0,0,tau);paint(null,'#d787ff66',10);
        dot(0,0,65,'#6644ba');dot(-11,-14,48,'#8a58d9');
        c.beginPath();c.ellipse(0,0,113,27,0,0,Math.PI);paint(null,'#f9acffad',9);
        c.restore();
        dot(89,655,285,'#126bb2','#3de0fb',6);
        dot(110,676,288,'#15367e');
        if(mode==='ship') {
          c.setLineDash([10,11]);line([480,0,480,H],'#d9ffff40',3);c.setLineDash([]);
        } else rect(0,237,W,6,'#76ddff77');
        break;
      case 'soccer':
        sky('#0254ab','#48caff','#f9e86c');
        for(const x of [85,875]){
          line([x,69,x,270],'#345184',12);
          rect(x-54,65,108,50,'#2d4c85',5);
          for(let i=0;i<5;i++) for(let j=0;j<2;j++)dot(x-40+i*20,80+j*19,8,white);
        }
        for(let i=0;i<=96;i++){
          const top=165+103*Math.sin(i*Math.PI/96);
          rect(i*10,top,11,240,'#113f7a');
          for(let j=0;j<18;j++)dot(i*10,top+5+j*8,3,['#3288c1','#56abeb','#ffb532','#bc4784'][Math.floor(random()*4)]);
        }
        rect(0,365,W,85,'#228853');
        for(let i=0;i<11;i++)rect(i*98,365,49,78,'#43ad54');
        for(const x of [0,902]){
          for(let i=0;i<6;i++)line([x+i*11,284,x+i*11,444],'#cce8ff99',2);
          for(let i=0;i<14;i++)line([x,284+i*12,x+58,284+i*12],'#cce8ff99',2);
          rect(x,284,58,160,'#12244d55',0,white,7);
        }
        break;
      case 'volley':
        sky('#139fe1','#60dbf3','#d7fdec');
        dot(702,105,54,'#fff7b2');
        for(let i=0;i<28;i++)dot(random()*960,160+random()*50,random()*39+6,'#ffffff5e');
        path([0,305,140,213,278,322,430,256,820,310,940,225,960,322,0,322],'#2995a8');
        rect(0,304,W,110,'#008fbe');rect(0,350,W,55,'#20d2d1');
        for(let i=0;i<94;i++)rect(random()*960,308+random()*93,random()*82,2,'#fff8',1);
        rect(0,391,W,89,'#f7cc74');palm(46,1);palm(908,-1);
        rect(474,277,12,170,'#792c41',4,dark);
        rect(469,272,22,14,white,3,dark);
        break;
      case 'hockey':
        sky('#092654','#241950','#092654');grid(24,'#7586ff19');
        rect(13,13,934,454,null,24,'#498ffc',5);
        rect(6,6,948,468,null,31,'#a6fdff',2);
        line([480,14,480,466],'#ea7dda',4);
        dot(480,240,88,null,'#80bfee',4);dot(480,240,8,'#80bfee');
        for(const i of [0,1]){
          c.save();c.translate(960*i,240);
          c.beginPath();c.arc(0,0,154,0,tau);paint(null,colors[i]+'99',3);
          rect(-22,-88,44,176,colors[i],10);
          c.restore();
        }
        break;
      case 'trails':
        sky('#070c2c','#25164a','#080b29');grid(20,'#dd77ff2a');
        rect(1,1,958,478,null,0,'#db6ae9',4);
        break;
      case 'reflex':
        sky('#161543','#61215b','#d85251');
        for(let i=0;i<36;i++){
          c.save(); c.translate(480,190);c.rotate(i*tau/36);
          path([0,0,630,-32,630,32],'#ff964512');c.restore();
        }
        rect(0,386,960,94,'#161332');grid(60,'#ffffff08');
        break;
    }
    if(mode==='tag'||mode==='gems'){
      for(const [x,y,w] of Arena.platforms) {
        rect(x,y,w,y===444?52:20,dark,6,'#090d23',3);
        rect(x,y,w,6,mode==='gems'?'#5afaff':'#ff88ca',3);
        for(let j=x+10;j<x+w-16;j+=22)rect(j,y+11,10,3,'#39447a');
      }
    } else if(mode==='hoops'||mode==='soccer'||mode==='volley'){
      const ground={hoops:'#89354d',soccer:'#13623c',volley:'#dc9246'}[mode];
      rect(0,444,W,36,ground);rect(0,444,W,5,'#fffbe3');
      for(let i=0;i<75;i++) rect(random()*W,453+random()*27,random()*33,3,'#fff2');
    }
  }

  function bot(x,y,i,dir,stride,flash=false) {
    const color=colors[i], shade=shadows[i];
    c.save();c.translate(x,y);c.scale(dir,1);c.rotate(stride*.06);
    for(const side of [-1,1]){
      const dx=side*(10+stride*7);
      line([side*8,8,dx,21],dark,10);
      rect(dx-7,17-Math.abs(stride)*3,17,11,shade,5,dark,3);
    }
    rect(-15,-7,31,27,color,10,dark,4);
    rect(-11,10,23,6,shade,3);
    dot(3,8,4,dark);
    dot(-19-stride*6,7,8,color,dark);
    dot(flash?32:18+stride*6,flash?4:8,8,color,dark);
    rect(-25,-32,50,38,shade,17,dark,4);
    rect(-24,-31,47,31,color,14);
    rect(-15,-25,41,26,'#07162b',12,dark,2);
    for(const px of [-3,15])rect(px,-19,6,13,white,3);
    dot(-22,-10,6,shade,dark,2);
    line([-15,-27,-7,-29],'#fff9',3);
    c.restore();
  }

  function rock(x,y) {
    path([x-30,y-5,x-18,y-25,x+15,y-28,x+30,y-5,x+23,y+17,x+4,y+28,x-29,y+16],'#897b9c',dark,4);
    dot(x-13,y+4,9,'#504666');dot(x+9,y-9,7,'#594862');dot(x+14,y+12,4,'#d3a9a4');
    line([x-22,y-17,x-15,y-23,x+9,y-24],'#edcfc1',4);
  }

  function gas(x,y,r) {
    dot(x-r*.7,y+2,r*.7,'#74db22');
    dot(x+r*.69,y+4,r*.6,'#b3f82b');
    dot(x,y-4,r,'#bcfc38');
    dot(x-3,y-r*.6,r*.52,'#eaff64');
  }
  function ship(p,i,s) {
    c.save();c.translate(p.x,p.y);c.scale(mode==='ship'?p.face:1,1);
    if(p.shield) c.globalAlpha=.66+.3*Math.sin(28*s.age);
    if(mode==='race' && p.cooldown>1.35) {
      for(let j=0;j<4;j++)gas(-57-j*26,Math.cos(s.age*22+j)*6,20-j*3);
    }
    path([-31,-10,-62,0,-31,11],gold);
    path([-15,2,-33,-29,-13,-29,12,-4,37,0,-15,29,-34,29],shadows[i],dark,4);
    dot(-4,-9,24,'#82c9ff',dark,4);
    dot(-1,-10,16,colors[i],dark,2);
    rect(-9,-20,24,15,dark,7);
    rect(-3,-17,4,8,white,2);rect(7,-17,4,8,white,2);
    path([-40,-6,23,-5,47,5,20,15,-30,15],colors[i],dark,4);
    path([8,-3,18,-3,26,12,17,12],white);
    rect(-43,-7,9,20,gold,4,dark,2);
    rect(-34,34,68,6,dark,3);
    rect(-34,34,68*(1-p.cooldown/(mode==='race'?2:.42)),6,p.cooldown?'#bafa47':colors[i],3);
    c.restore();
  }

  function ball(x,y,r,rotation,kind) {
    c.save();c.translate(x,y);c.rotate(rotation);
    dot(0,0,r,kind==='soccer'?white:kind==='volley'?gold:'#fc7932',dark,3);
    c.clip();
    if(kind==='soccer'){
      for(let i=0;i<5;i++){
        c.rotate(tau/5);
        path([-8,-r,0,-r+6,8,-r],dark);
        line([0,-r+4,0,-7],dark,1.5);
      }
      path([0,-9,9,-3,5,8,-5,8,-9,-3],dark);
    } else if(kind==='volley') {
      for(let i=0;i<3;i++){
        c.rotate(tau/3);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(10,-5,5,-26);
        c.lineTo(-7,-26);c.quadraticCurveTo(3,-18,0,0);paint('#1657b9');
      }
    } else {
      line([-r,0,r,0],dark,2);line([0,-r,0,r],dark,2);
      for(const k of [-1,1])dot(k*22,0,14,null,dark,2);
    }
    c.restore();
  }

  function action(s) {
    if(mode==='ship'||mode==='race'){
      for(let j=0;j<50;j++){
        const x=960-((j*317+s.age*140)%960);
        rect(x,j*193%480,12,1,'#bcd9ff77');
      }
      for(const b of s.shots)gas(b.x,b.y,17);
      s.players.forEach((p,i)=>{
        if(mode==='race'){
          const offset=p.x-p.distance;
          for(const r of s.rocks) if(!r.hit[i] && r.x+offset>-34 && r.x+offset<993)rock(r.x+offset,r.y+i*240);
          if(offset+Arena.finish<960){
            for(let a=0;a<2;a++) for(let n=0;n<16;n++)rect(offset+Arena.finish+a*15,i*240+n*15,15,15,(n+a)%2?dark:white);
          }
          rect(17,16+i*240,926,6,'#090e23',3);
          rect(17,16+i*240,926*p.distance/Arena.finish,6,colors[i],3);
          text('P'+(i+1),41,46+i*240,16,colors[i]);
        }
        ship(p,i,s);
      });
    } else if(mode==='trails') {
      for(const [x,y,i] of s.trail){
        rect(x-10,y-10,20,20,shadows[i],1);
        rect(x-8,y-8,16,16,colors[i],3);
      }
      s.players.forEach((p,i)=>{
        c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(p.dy,p.dx));
        path([-11,-11,15,0,-11,11],colors[i],white,3);c.restore();
      });
    } else if(mode==='hockey') {
      s.trail.forEach(([x,y],n)=>dot(x,y,4+n*.8,'#ffd25531'));
      s.players.forEach((p,i)=>{
        dot(p.x,p.y,34,shadows[i],dark,4);
        dot(p.x,p.y-3,31,colors[i]);
        dot(p.x,p.y-3,24,null,shadows[i]);
        dot(p.x,p.y-5,16,colors[i],shadows[i],5);
        dot(p.x-6,p.y-11,3,white);
      });
      dot(s.ball.x,s.ball.y,17,gold,dark,3);
      dot(s.ball.x,s.ball.y,11,null,'#fff3b0');
    } else if(mode==='reflex'){
      const ready=s.age>=s.goTime;
      for(const [i,p] of s.players.entries()) {
        c.save(); c.translate(p.x,p.y); c.scale(2.8,2.8);
        bot(0,0,i,p.face,Math.sin(s.age*4)*.36);c.restore();
        rect(p.x-87,402,174,21,dark,7);
        rect(p.x-72,374,144,35,colors[i],14,dark,5);
      }
      dot(480,187,107,dark,'#ffd591',6);
      dot(480,187,90,ready?'#50f3a1':'#dc3545');
      text(ready?'GO!':'WAIT',480,189,49);
    } else {
      if(mode==='gems'){
        const {x,y}=s.gem;
        const v=y+Math.sin(s.age*5)*5;
        dot(x,v,31,'#ffafff42');
        path([x-22,v-4,x-10,v-16,x+10,v-16,x+22,v-4,x,v+20],'#ff38ba',white);
        path([x-10,v-4,x,v+19,x+10,v-4],'#ff96e4');
        line([x-20,v-4,x+20,v-4],white,2);
      }
      if(mode==='hoops')line([480,0,480,444],'#ffffff55');
      for(const [i,p] of s.players.entries()){
        const stride=p.jumps ? .8 : Math.sin(s.age*18)*Math.min(1,Math.abs(p.vx)/200);
        if(p.shield) dot(p.x,p.y,40,null,colors[i],4);
        if(p.flash && mode==='soccer') dot(p.x,p.y,64,'#fff2',colors[i],4);
        bot(p.x,p.y,i,p.face,stride,p.flash);
        if(mode==='tag' && s.it===i){
          const y=Math.max(17,p.y-57);
          rect(p.x-23,y-13,46,26,gold,6,dark,2);
          text('IT',p.x,y+1,18,dark,null);
        }
        if(mode==='hoops') {
          const dir=i?-1:1, rim=p.x+dir*(145+235*p.aim);
          rect(rim+dir*39-5,104,10,105,white,4,dark);
          for(let n=0;n<7;n++)line([rim-33+n*11,188,rim-24+n*8,236],white,2);
          for(let n=0;n<4;n++)line([rim-33+n*3,194+n*14,rim+33-n*3,194+n*14],white,2);
          const x0=i*480+78;
          rect(x0,52,324,16,dark,6);
          rect(x0+324*p.aim-30,52,60,16,'#6aff99',4);
          rect(x0+324*(1-Math.abs(1-p.charge))-4,45,8,30,white,3,dark,2);
          if(p.ball)ball(p.ball.x,p.ball.y,15,p.ball.t*10,mode);
          else ball(p.x+dir*22,363,15,p.charge,mode);
          rect(rim-38,183,76,8,colors[i],3,dark,2);
        }
      }
      if(mode==='soccer'||mode==='volley')ball(s.ball.x,s.ball.y,s.ball.r,s.ball.spin,mode);
    }
  }

  c.lineJoin='round';background();
  c=cx;c.lineJoin='round';
  return (s,countdown=0)=>{
    c.drawImage(layer,0,0,W,H);
    action(s);
    for(const f of s.fx) {
      c.globalAlpha=Math.min(1,f.life*5);
      dot(f.x,f.y,2+f.life*8,colors[f.color]||f.color);
    }
    c.globalAlpha=1;
    if(s.wait>0 || countdown>0) {
      rect(0,0,W,H,'#030a2670');
      text(countdown>0 ? Math.ceil(countdown) : s.message,480,240,countdown?92:54);
    }
  };
}
