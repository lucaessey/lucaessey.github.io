// Arcade simulation. Positions are in a 960 × 480 arena. Each tick is 1/120 s.
const Arena = (() => {
  const dt = 1/120;
  const floor = 444;
  const finish = 6000;
  const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const platforms = [
    [0,floor,960], [68,325,210], [682,325,210],
    [365,255,230], [155,148,140], [665,148,140]
  ];
  const games = {
    tag: {
      title:'Rooftop Tag', summary:'Pass the tag before time runs out.', seconds:45,
      rules:'The player marked IT must catch the other robot. Touch to pass the tag. Spend the most time free to win!',
      move:'side', button:'Jump', tip:'Double jump to reach the rooftops.'
    },
    ship: {
      title:'Fartship', summary:'Stink-cloud battles and boost races.', target:5,
      rules:'Dodge the stink clouds and blast your rival. Your ship faces their side. Score five hits to win.',
      move:'all', button:'Fire', tip:'Hold fire for a steady stream of gas.'
    },
    race: {
      title:'Fartship', rules:'Dodge asteroids and fire your fart booster when the tank fills. First ship to the finish line wins.',
      move:'vertical', button:'Boost', tip:'P1 flies on top. P2 flies below.'
    },
    soccer: {
      title:'Turbo Soccer', summary:'Jump, kick and score on your rival.', sport:true, target:3,
      rules:'Put the ball into your opponent’s goal three times. Jump to head it or kick when it’s close.',
      move:'jump', button:'Kick', tip:'Move toward the ball to kick harder.'
    },
    volley: {
      title:'Beach Volley', summary:'Keep the ball off your sand.', sport:true, target:5,
      rules:'Bump the ball over the net and land it on the other side. First to five points wins.',
      move:'side', button:'Jump', tip:'Jump into the ball for a bigger hit.'
    },
    hockey: {
      title:'Air Hockey', summary:'Bank the puck off the walls.', sport:true, target:5,
      rules:'Move your striker around your half. Hit the puck through the gap in the opposite wall five times.',
      move:'all', tip:'Hit a moving puck head-on for speed.'
    },
    hoops: {
      title:'Street Hoops', summary:'Time your shots to sink baskets.', sport:true, seconds:45,
      rules:'Hold Shoot to charge. Release inside the green zone to sink a basket. Most baskets in 45 seconds wins.',
      button:'Shoot', tip:'The green zone moves after each basket.'
    },
    gems: {
      title:'Gem Rush', summary:'Race through the crystal cavern.', target:9,
      rules:'Race to the glowing gem. Each pickup sends it to a new spot. Grab nine gems before your rival!',
      move:'side', button:'Jump', tip:'Jump twice to reach the highest gems.'
    },
    trails: {
      title:'Circuit Clash', summary:'Trap your rival in a trail of light.', target:3,
      rules:'Steer clear of walls and both light trails. Your bike always moves forward. Survive three rounds to win.',
      move:'all', tip:'Turn at right angles. No reversing.'
    },
    reflex: {
      title:'Quick Tap', summary:'Fastest fingers win the showdown.', target:5,
      rules:'Wait for green, then hit Tap first. Jump the gun and your rival gets the point. First to five wins.',
      button:'Tap', tip:'Release between rounds. Watch for GO!'
    }
  };

  function reset(s) {
    s.round++;
    s.age = 0;
    s.players = [0,1].map(i => ({
      x:155+650*i, y:floor-28, vx:0, vy:0, face:1-2*i, jumps:0,
      cooldown:0, shield:0, flash:0, distance:0, charge:0
    }));
    s.ball = {x:480,y:147,vx:0,vy:0,r:23,spin:0};
    s.shots = [];
    s.trail = [];
    const [p,q] = s.players;
    const direction = s.round%2 ? 1 : -1;
    switch (s.mode) {
      case 'tag':
        s.it = s.random() < .5 ? 0 : 1;
        break;
      case 'gems':
        s.gem = {x:480,y:210};
        break;
      case 'ship':
        p.y = q.y = 240;
        break;
      case 'race':
        p.x=q.x=110;
        p.y=120; q.y=360;
        s.rocks = Array.from({length:14},(_,i) => ({x:680+372*i,y:48+s.random()*144,hit:[false,false]}));
        break;
      case 'volley':
        p.x=240; q.x=720;
        Object.assign(s.ball,{x:480-direction*240,y:72,r:24});
        break;
      case 'hockey':
        p.y=q.y=240;
        Object.assign(s.ball,{x:480,y:240,vx:direction*300,vy:105,r:17});
        break;
      case 'hoops':
        s.players.forEach((player,i) => {
          player.x=98+764*i;
          player.aim=.56;
        });
        break;
      case 'trails':
        p.x=130; q.x=830; p.y=q.y=250;
        p.dx=1; q.dx=-1; p.dy=q.dy=0;
        s.occupied=new Set();
        s.ticks=0;
        break;
      case 'reflex':
        p.x=220; q.x=740; p.y=q.y=300;
        s.goTime=1.4+s.random()*2.7;
        break;
    }
  }

  function create(mode, random=Math.random) {
    const s = {mode,random,score:[0,0],time:0,wait:0,round:0,winner:null,
      last:[{},{}], message:'', fx:[], sound:''};
    reset(s);
    return s;
  }

  function burst(s, x,y, color, count=12) {
    for(let i=0;i<count;i++) {
      const a=i/count*Math.PI*2, v=90+(i%4)*50;
      s.fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.36,color});
    }
  }

  function score(s,i,resetRound=true,reason='') {
    if (i!==-1) s.score[i]++;
    s.sound='score';
    if (i!==-1 && s.score[i] >= games[s.mode].target) s.winner=i;
    else if (resetRound) {
      s.wait=1.15;
      s.message=reason || (i===-1 ? 'Draw!' : `P${i+1} scores!`);
    }
  }

  function move(p,c,speed) {
    const length=Math.max(1, Math.hypot(c.x,c.y));
    p.vx=c.x*speed/length;
    p.vy=c.y*speed/length;
    p.x+=p.vx*dt; p.y+=p.vy*dt;
  }

  function run(s,p,c,i) {
    const platformer = s.mode==='tag' || s.mode==='gems';
    const speed = platformer && s.it===i ? 370 : 320;
    p.vx += (c.x*speed-p.vx)*.23;
    if(c.x) p.face=Math.sign(c.x);
    const jump = c.up || (s.mode!=='soccer' && c.press);
    if (jump && p.jumps < (platformer ? 2 : 1)) {
      p.vy=-680; p.jumps++;
      s.sound='jump';
      burst(s,p.x,p.y+23,i,6);
    }
    p.x=clamp(p.x+p.vx*dt,28,932);
    if (s.mode==='volley') p.x = i ? Math.max(p.x,518) : Math.min(p.x,442);
    const previous=p.y+28;
    p.vy+=1600*dt;
    p.y+=p.vy*dt;
    if(p.y<30){p.y=30;p.vy=0;}
    if(p.vy>=0) {
      for(const [x,y,w] of platformer ? platforms : [platforms[0]]) {
        if (p.x>=x-8 && p.x<=x+w+8 && previous<=y && p.y+28>=y) {
          p.y=y-28;p.vy=0;p.jumps=0;
          return;
        }
      }
      if(!p.jumps) p.jumps=1;
    }
  }

  function chase(s,controls) {
    s.players.forEach((p,i)=>run(s,p,controls[i],i));
    if(s.mode==='tag') {
      const [a,b]=s.players;
      s.score[1-s.it]+=dt;
      if(!a.shield && !b.shield && dist(a,b)<54) {
        const runner=s.players[s.it];
        runner.shield=1.4;
        s.it=1-s.it;
        s.sound='hit';
        burst(s,runner.x,runner.y,'#ffdf67');
      }
    } else {
      for (const [i,p] of s.players.entries()) {
        if(dist(p,s.gem)>46) continue;
        score(s,i,false);
        burst(s,s.gem.x,s.gem.y,'#ff75dc');
        const locations = [[130,275],[830,275],[480,210],[202,100],[758,100],[300,395],[660,395]];
        const choices=locations.filter(([x,y])=>dist({x,y},s.gem)>280);
        const [x,y]=choices[Math.floor(s.random()*choices.length)];
        s.gem={x,y};
        break;
      }
    }
  }

  function battle(s,controls) {
    s.players.forEach((p,i)=>{
      move(p,controls[i],320);
      p.x=clamp(p.x,i?532:50,i?910:428);
      p.y=clamp(p.y,47,433);
      if (controls[i].a && !p.cooldown) {
        p.cooldown=.42;
        s.shots.push({x:p.x+40*p.face,y:p.y,vx:465*p.face,owner:i});
        s.sound='fart';
      }
    });
    s.shots=s.shots.filter(b=>{
      b.x+=b.vx*dt;
      const p=s.players[1-b.owner];
      if (dist(p,b)<47 && !p.shield) {
        p.shield=.85;
        burst(s,p.x,p.y,'#c1ff39',16);
        score(s,b.owner,false);
        return false;
      }
      return b.x>0 && b.x<960;
    });
    // The last two projectiles can hit on the same tick.
    if(s.winner!==null) decide(s);
  }

  function race(s,controls) {
    s.players.forEach((p,i)=>{
      const c=controls[i];
      p.y=clamp(p.y+c.y*285*dt,240*i+49,240*i+191);
      if(c.a && !p.cooldown && !p.shield) {
        p.cooldown=2;
        s.sound='fart';
      }
      const speed=p.shield?65:p.cooldown>1.35?490:220;
      p.distance+=speed*dt;
      p.x=110+Math.max(0,p.distance-finish+740);
      for(const rock of s.rocks) {
        if(!p.shield && !rock.hit[i] && Math.hypot(rock.x-p.distance,rock.y+i*240-p.y)<55) {
          rock.hit[i]=true;
          p.shield=.76; p.cooldown=Math.min(p.cooldown,1.35);
          burst(s,p.x,p.y,'#ffcc88'); s.sound='hit';
        }
      }
      s.score[i]=Math.min(100,Math.floor(p.distance/finish*100));
    });
    if(s.score.includes(100)) decide(s);
  }

  function limitSpeed(b,max) {
    const ratio=Math.max(1,Math.hypot(b.vx,b.vy)/max);
    b.vx/=ratio; b.vy/=ratio;
  }

  function bounce(s,p,r,restitution) {
    const b=s.ball;
    const d=dist(p,b);
    if (d>=r+b.r) return;
    const nx=d ? (b.x-p.x)/d : 0;
    const ny=d ? (b.y-p.y)/d : -1;
    b.x=p.x+nx*(r+b.r); b.y=p.y+ny*(r+b.r);
    const approaching=(b.vx-p.vx)*nx+(b.vy-p.vy)*ny;
    if(approaching>=0) return;
    const kick=(1+restitution)*approaching;
    b.vx-=kick*nx; b.vy-=kick*ny;
    if(Math.abs(approaching)>65) s.sound='hit';
    return true;
  }

  function field(s,controls) {
    const volley=s.mode==='volley';
    const b=s.ball;
    b.vy+=dt*(volley?890:1200);
    b.x+=b.vx*dt; b.y+=b.vy*dt;
    b.spin+=b.vx*dt/b.r;
    b.vx*=.999;
    s.players.forEach((p,i)=>{
      const c=controls[i];
      run(s,p,c,i);
      if(!volley && c.press && !p.cooldown) {
        p.cooldown=.32; p.flash=.16;
        if(dist(p,b)<92) {
          b.vx=(i?-1:1)*(560+Math.abs(p.vx)*.6);
          b.vy=-390;
          s.sound='hit'; burst(s,b.x,b.y,i,7);
        }
      } else if(bounce(s,p,30,.72)) {
        if(volley) {
          b.vx=clamp((i?-1:1)*285+p.vx*.65+(b.x-p.x)*3,-600,600);
          b.vy=p.vy<0?-745:-625;
        } else {
          b.vx+=p.vx*.36+(i?-1:1)*55;
          if(b.y>floor-80) b.vy=Math.min(-235,b.vy);
        }
      }
    });
    limitSpeed(b,880);
    if(volley && Math.abs(b.x-480)<b.r+6 && b.y>277-b.r) {
      if(b.y<277 && b.vy>0) {
        b.y=277-b.r; b.vy*=-.68;
      } else {
        const side=b.x<480?-1:1;
        b.x=480+side*(b.r+6);
        b.vx=side*Math.max(65,Math.abs(b.vx)*.78);
      }
    }
    if (b.y<b.r) {b.y=b.r;b.vy=Math.abs(b.vy)*.8;}
    if (b.y>floor-b.r) {
      if(volley) return score(s,b.x<480?1:0);
      b.y=floor-b.r; b.vy=-Math.abs(b.vy)*.72; b.vx*=.97;
    }
    if (b.x<b.r || b.x>960-b.r) {
      if(!volley && b.y>294) return score(s,b.x<480?1:0);
      b.x=clamp(b.x,b.r,960-b.r); b.vx*=-.87;
    }
  }

  function hockey(s,controls) {
    const b=s.ball;
    b.x+=b.vx*dt; b.y+=b.vy*dt;
    s.players.forEach((p,i)=>{
      move(p,controls[i],435);
      p.x=clamp(p.x,i?515:48,i?912:445);
      p.y=clamp(p.y,48,432);
      if(bounce(s,p,32,1)) burst(s,b.x,b.y,i,5);
    });
    limitSpeed(b,880);
    if (b.y<31 || b.y>449) {b.vy*=-1;b.y=clamp(b.y,31,449);}
    if (b.x<31 || b.x>929) {
      if(Math.abs(b.y-240)<88) return score(s,b.x<480?1:0);
      b.vx*=-1; b.x=clamp(b.x,31,929);
    }
    if(Math.abs(b.vx)<75) b.vx=(Math.sign(b.vx)||1)*75;
    s.trail.push([b.x,b.y]);
    if(s.trail.length>16) s.trail.shift();
  }

  const rims=[.56,.73,.46,.66,.8,.52];
  function hoops(s,controls) {
    s.players.forEach((p,i)=>{
      const c=controls[i];
      const dir=i?-1:1;
      if(p.ball) {
        const b=p.ball;
        b.t+=dt;
        b.x+=b.vx*dt;
        b.y=363-811*b.t+635*b.t*b.t;
        if(b.t>=1 && !b.checked) {
          b.checked=true;
          const hoop=p.x+dir*(145+235*p.aim);
          if(Math.abs(b.x-hoop)<=22) {
            score(s,i,false);
            burst(s,hoop,187,i);
            b.vx=0;
            b.x=hoop;
            p.flash=.42;
          } else if(Math.abs(b.x-hoop)<55) b.vx*=-.5;
        }
        if(b.t>1.38) {
          p.ball=null;
          p.aim=rims[s.score[i]%rims.length];
        }
      } else if(c.a) {
        p.charge+=dt*1.1;
        if(p.charge>2) p.charge-=2;
      } else if(p.charge>0) {
        const power=1-Math.abs(1-p.charge);
        p.ball={x:p.x+dir*22, y:363, t:0, vx:dir*(123+235*power)};
        p.charge=0; s.sound='jump';
      }
    });
  }

  function trails(s,controls) {
    s.players.forEach((p,i)=>{
      const c=controls[i];
      if(c.x && !p.dx) p.turn=[Math.sign(c.x),0];
      if(c.y && !p.dy) p.turn=[0,Math.sign(c.y)];
    });
    if(++s.ticks<Math.max(8,14-Math.floor(s.age/6))) return;
    s.ticks=0;
    const hit=s.players.map((p,i)=>{
      s.occupied.add(p.y*1000+p.x);
      s.trail.push([p.x,p.y,i]);
      if(p.turn) {[p.dx,p.dy]=p.turn;p.turn=null;}
      p.x+=p.dx*20;p.y+=p.dy*20;
      return p.x<0 || p.x>960 || p.y<0 || p.y>480;
    });
    const [a,b]=s.players;
    for(const [i,p] of s.players.entries()) hit[i] ||= s.occupied.has(p.y*1000+p.x) || dist(a,b)===0;
    if(hit[0]||hit[1]) score(s,hit[0]&&hit[1]?-1:hit[0]?1:0);
  }

  function reflex(s,controls) {
    if(s.age>=s.goTime && s.age-dt<s.goTime) s.sound='go';
    const hits=controls.map(c=>c.press);
    if(!hits.some(Boolean)) return;
    const first=hits[0]?0:1;
    if(hits.every(Boolean)) score(s,-1);
    else if(s.age<s.goTime) score(s,1-first,true,`P${first+1} too early!`);
    else score(s,first,true,`P${first+1} · ${Math.round((s.age-s.goTime)*1000)} ms`);
  }

  function decide(s) {
    const [a,b]=s.score;
    s.winner=Math.abs(a-b)<.0001?-1:a>b?0:1;
  }

  const update={tag:chase,gems:chase,ship:battle,race,soccer:field,volley:field,hockey,hoops,trails,reflex};
  function step(s,inputs) {
    s.sound='';
    if(s.winner!==null) return;
    const controls=inputs.map((c,i)=>({
      ...c,press:c.a && !s.last[i].a,up:c.y<0 && !(s.last[i].y<0)
    }));
    s.last=inputs.map(c=>({...c}));
    s.fx=s.fx.filter(f=>{
      f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=400*dt;f.life-=dt;
      return f.life>0;
    });
    if(s.wait>0) {
      s.wait-=dt;
      if(s.wait<=0) reset(s);
      return;
    }
    s.time+=dt; s.age+=dt;
    for(const p of s.players) {
      for(const key of ['cooldown','shield','flash']) p[key]=Math.max(0,p[key]-dt);
    }
    update[s.mode](s,controls);
    const seconds=games[s.mode].seconds;
    if(seconds && s.time>=seconds-1e-8) decide(s);
    if(s.winner!==null) s.sound='win';
  }
  return {create,step,games,dt,platforms,floor,finish};
})();
if(typeof module!=='undefined') module.exports=Arena;
