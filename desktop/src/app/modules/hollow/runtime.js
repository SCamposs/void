// Generated from void-hollow by scripts/export-mind.mjs. Do not edit the snapshot.
// Coordinates follow the 32-unit H02 drawing. Each pose is rasterized at its own resolution.
const Hollow = (() => {
  const violet = ['#000000','#0D0E20','#1D2141','#363E70','#57679F','#8DA1D4','#C3D3F2','#F3F7FC']
  const glacial = ['#000000','#101116','#22252E','#414754','#697180','#9DA8BA','#D1DAE9','#F3F7FC']
  const mix = (a,b,p) => a + (b-a)*p
  const clamp = x => Math.max(0,Math.min(1,x))
  const ease = x => x*x*(3-2*x)

  const states = ['idle','listen','drowsy','think','reply','sleep']
  const weights = name => states.map(state=>Number(state===name))
  function blend(from,to,progress) {
    const fraction = ease(clamp(progress))
    return from.map((value,i)=>mix(value,to[i],fraction))
  }
  function motion(t, posture, still=false, wake=0) {
    const w = typeof posture==='number' ? blend(weights('idle'),weights('listen'),posture) : posture
    const [idle,p,drowsy,think,reply,sleep] = w
    const clock = still ? 0 : t
    const cycle = t % 34
    const blink = Math.max(...[3.2,10.6,10.99,20.4,28.2].map(at => clamp(1-Math.abs(cycle-at)/.125)))
    const kick = (t+1.8)%15
    return {
      w, p, drowsy, think, reply, sleep, wake: still ? 0 : wake,
      gesture: Math.sin(clock*3.7)*reply,
      satellite: 1.15 + .53*Math.sin(clock*1.26),
      lift: still ? 0 : .62*(1-Math.cos(t*2*Math.PI/6.4))/2,
      blink: still ? 0 : blink*(1-sleep),
      angle: -.24*p + .32*sleep - .12*think - .08*reply + .05*drowsy + (still ? 0 : .022*Math.sin(t*.79)),
      arc: still ? 0 : .19*Math.sin(t*.66),
      swing: still || kick>5 ? 0 : Math.sin(kick*Math.PI/5)**2*Math.sin(kick*4.1)*1.95*(idle+p+reply)
    }
  }

  // Compare local tangents, including across the angle wrap and in reverse.
  function anticipate(walk, sample, time, direction=1) {
    const ahead = seconds => {
      const delta = direction*(walk.angle-sample(time+seconds).angle)
      return ease(clamp(Math.sin(delta)/.74))
    }
    const free = (1-walk.focus)*(1-(walk.seat||0))
    walk.gaze = free*ahead(.94)
    walk.lean = free*ahead(.57)
    // The front foot takes the weight as angular velocity falls back to zero.
    const past = sample(Math.max(0,time-.32)).angle
    const braking = direction*(past-2*walk.angle+sample(time+.32).angle)
    const settle = free*ease(clamp(braking/.45))
    walk.settle = settle
    walk.bob += 1.65*settle
  }

  // A passing pointer changes the eyes only. Never steer the route or wake the agent.
  function pointer(surface) {
    let target, until=0, x=0, y=0
    const host=surface || window
    function clear() { target=undefined; x=y=0 }
    function move(e) {
      if(e.pointerType==='touch' || e.buttons) return clear()
      const rect=surface?.getBoundingClientRect()
      target=rect ? [(e.clientX-rect.left)*surface.width/rect.width,
        (e.clientY-rect.top)*surface.height/rect.height] : [e.clientX,e.clientY]
      until=performance.now()+850
    }
    function glance(pose,px,py,angle,mirror,size,dt) {
      const w=pose.walk
      if(!w || w.focus || w.air || pose.sleep) return clear()
      if(performance.now()>until) target=undefined
      let tx=0,ty=0
      if(target) {
        const dx=(target[0]-px)/size, dy=(target[1]-py)/size
        const u=mirror*(dx*Math.cos(angle)+dy*Math.sin(angle))
        const v=dy*Math.cos(angle)-dx*Math.sin(angle)+.58
        const distance=Math.hypot(u,v)
        const strength=ease(clamp((3-distance)/1.6))/Math.max(.55,distance)
        tx=u*strength;ty=v*strength
      }
      const follow=1-Math.exp(-dt*10)
      x+=follow*(tx-x);y+=follow*(ty-y)
      const free=(1-w.gaze)*(1-w.turn)*(1-w.settle)
      w.lookX=x*free;w.lookY=y*free
      pose.angle+=.11*w.lookX
      pose.curiosity=Math.max(pose.curiosity||0,.38*Math.hypot(w.lookX,w.lookY))
    }
    host.addEventListener('pointermove',move)
    host.addEventListener('pointerleave',clear)
    window.addEventListener('blur',clear)
    function dispose(){
      host.removeEventListener('pointermove',move)
      host.removeEventListener('pointerleave',clear)
      window.removeEventListener('blur',clear)
    }
    return {glance,dispose}
  }

  const expressive = ['#000000','#101116','#252338','#494568','#756EB0','#A49CDF','#D3CAFF','#F3F7FC']
  function tint(a,b,t) {
    const channels=[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t)))
    return '#'+channels.map(n=>n.toString(16).padStart(2,'0')).join('')
  }
  function draw(ctx, size, pose, tone='violet') {
    const {w,p,lift,blink,angle,arc,swing,drowsy,think,reply,sleep,gesture,satellite,wake} = pose
    const feeling = clamp(.27*p+.88*think+.38*reply+.75*wake+(pose.curiosity||0))
    const dim = clamp(.32*drowsy+.68*sleep)
    const palette = tone==='mood' ? glacial.map((color,i)=>
      tint(tint(color,expressive[i],feeling),glacial[Math.max(0,i-2)],dim)) :
      tone==='glacial' ? glacial : violet
    const arcLight = tone==='mood' ? tint(tint(glacial[7],glacial[5],dim), '#B5A2FF',clamp(feeling+p*.22)) : palette[7]
    const walk = pose.walk
    const gaze = walk?.gaze || 0, lean = walk?.lean || 0
    const scale = size/32
    const px = 1/scale
    const pad = Math.ceil(scale*2)
    const canvas = ctx.canvas
    if (canvas.width !== size+2*pad) canvas.width = canvas.height = size+2*pad
    ctx.clearRect(0,0,canvas.width,canvas.height)
    const seat = pad + Math.round(size*27/32)
    const cos = Math.cos(angle-.26*gaze), sin = Math.sin(angle-.26*gaze)
    const orbit = angle*.7 + arc + lean*.22 - (walk?.settle||0)*.16
    const ax = Math.cos(orbit), ay = Math.sin(orbit)
    const turnX=pose.watch?.headX || 0, turnY=pose.watch?.headY || 0
    const shoulder=pose.watch?.lean || 0
    const cx = (walk ? 1.2-1.7*walk.focus+lean*2.9 : -1.18*p+1.5*sleep-.65*think-.6*reply)+turnX*(walk ? 1.1 : 2.35)
    const cy = (walk ? 13.5+walk.bob : 14-Math.round(lift*scale)*px-.55*p+1.55*drowsy+1.3*sleep-.42*reply)+(turnY>0 ? .45 : 1.35)*turnY
    function dot(i,j,c) {
      ctx.fillStyle = c===8 ? arcLight : palette[tone!=='mood' && c>=3 && c<=6 ? Math.max(3,c-Math.round(sleep)) : c]
      ctx.fillRect(i,j,1,1)
    }
    // Back layer, head and lid. Quantize the eye line per column so it stays continuous.
    for(let i=pad; i<size+pad; i++) {
      const x = (i-pad+.5)*px-16
      const dx = x-cx
      const eyeY = (3.5+(pose.watch ? (pose.watch.y>0 ? 1.45 : 4.35)*pose.watch.y : 3.6*(walk?.lookY||0))-3.7*gaze-.45*p+.24*blink+dx*(Math.abs(angle-.26*gaze)<.03 ? 0 : sin)+.65*drowsy-.65*reply)/cos
      const eyeX = Math.abs(dx*cos+eyeY*sin-.5*p-(walk ? 2.35*(1-walk.focus)+1.45*gaze+(pose.watch ? 3.55*pose.watch.x : 3.25*(walk.lookX||0)) : 3.55*(pose.watch?.x||0)))
      const curve = (.82*sleep+.28*drowsy)*Math.max(0,1-Math.abs(eyeX-3.35)/1.65)
      const row = pad+Math.floor((cy+eyeY+curve)*scale)
      for(let j=0;j<size+pad;j++) {
        const y = (j-pad+.5)*px
        const dy = y-cy
        const r = Math.sqrt(dx*dx+dy*dy)
        let c = -1
        if (r<=10) {
          c = r>10-Math.max(.65,px) ? 3 : 0
          const light = (dx*sin-dy*cos)/10
          if(light>0) {
            const d=10-r
            if(d<4.8*light+.5) c=2
            if(d<2.85*light+.55) c=4
            if(d<1.75*light+.35) c=5
            if(d<1.25*light+.15) c=6
            if(d<1.1*light && light>.81) c=7
          }
          if(sleep>.5 && c===7) c=6
          if(eyeX>=1.7 && eyeX<5 && j>=row && j<row+Math.max(sleep>.5 || drowsy>.5 ? 2 : 1,Math.round(size/48)) && blink<.72)
            c = blink>.34 ? 4 : sleep>.5 ? 6 : drowsy>.65 ? 6 : 7
        } else if (y<cy) {
          const u = dx*ax+dy*ay
          if(Math.abs(u)<5.9-2*sleep && (u< -2.1 || u>-.85) &&
             Math.abs(r-12.75)<Math.max(.47,px*.54)) c = Math.abs(u)>4 ? 6 : 8
        } else if(walk) {
          const torso = (x-lean*(28-y)*.37)**2/16+((y-24.4-walk.bob*.65)/4.75)**2
          if(torso<1) c=torso>.62 ? 3 : 1
        } else if(j<seat) {
          const body = (x-shoulder*(28-y)*.27)**2/20+((y-24+lift*.4)/4.1)**2
          if(body<1) c=body>.6 ? 4 : x< -2 ? 2 : 1
        }
        if(wake>.05 && Math.abs(r-12.75)<Math.max(.4,px*.53) && dy<8 && c<0)
          c = 2+Math.round(5*wake)
        if(c>=0) dot(i,j,c)
      }
    }
    // Independently articulated limbs with dark separation at overlaps.
    function limb(x1,y1,x2,y2,arm) {
      const dx=x2-x1, dy=y2-y1
      for(let i=pad+Math.floor(scale*3);i<pad+scale*29;i++) {
        for(let j=pad+Math.floor(scale*15);j<canvas.height;j++) {
          const u=(i-pad+.5)*px-16-x1, v=(j-pad+.5)*px-y1
          const q=clamp((u*dx+v*dy)/(dx*dx+dy*dy || 1))
          const d=(u-q*dx)**2+(v-q*dy)**2
          if(d<4.1) dot(i,j,d>=2.85 ? 0 : d<.94 ? (arm && sleep<.5 ? 3:2) : v-q*dy<-.4 ? 5 : 4)
        }
      }
    }
    if(walk) {
      const {stride,bob,air,turn,focus,seat:rest=0}=walk
      // Foot travels backwards at ground speed during stance, then lifts on return.
      for(const side of [-1,1]) {
        const phase=(stride+(side<0 ? .5 : 0))%1
        const q=Math.max(0,phase*2-1)
        const forward=phase<.5 ? 1-4*phase : 2*ease(q)-1
        const x=mix(forward*4.3+side*.6,side*1.95,focus)
        const y=30.35-2.35*Math.sin(Math.PI*q)*(1-focus)-air*(side<0 ? 3 : 1.6)
        limb(side,26.8+bob,x,y,false)
        limb(x,y,x+1.1,y,false)
      }
      const swing=Math.cos(2*Math.PI*stride)*3.25*(1-focus)
      limb(2.6+lean*2,23+bob,4+swing*.5+turn*2+lean*3+(walk.settle||0)*2,26.7+bob+turn-air*5-lean*2,true)
      limb(-1.5+lean*2,23+bob,mix(-2.6-swing-air*2,1.3,rest),mix(26.7+bob-air*4,22.2,rest),true)
      return pad+size-Math.round(rest*5*scale)
    }
    // Each row follows the H02 poses A–F. Blend joint positions, never whole images.
    const joint = (...values)=>values.reduce((sum,v,i)=>sum+w[i]*v,0)
    const foot = swing-.55*think
    limb(joint(2.9,1.9,1.65,1.2,1.9,1.8),26,
         joint(2.35,1.9,1.65,2.25,2.2,1.8)+foot,29.55-.14*swing*swing,false)
    if(w[0]<.99) {
      limb(joint(-1.8,-1.8,-1.65,1.6,-1.8,-1.8),joint(25.4,25.4,25,25,25.4,25.5),
           joint(-1.8,-1.8,-1.65,-2.4,-1.8,-1.8)-swing*.55,
           joint(25.4,29.75,29,28,29.75,29.75),false)
      limb(joint(2.55,3.35,4,3.4,3.1,4),joint(23.4,23.4,24.9,23.5,23,25.4),
           joint(2.6,5.2,.8,4.1,8.6,-.3)+gesture*.45,
           joint(24.6,25.7,23,25.7,20.2,25.2)+gesture,true)
    }
    limb(joint(-2.35,-3.35,-4,-3.8,-3.5,-4.2)+shoulder,
         joint(24.65,23.65,24.9,25.2,23.8,25.5)-.24*lift,
         joint(1.3,-5.2,-.8,-3.1,-5.1,1.2),
         joint(22.2,25.7,23,20.4,25.8,25)-.3*lift+2.4*Math.max(0,turnY),true)
    if(think>.15) {
      const radius=1.48*think
      for(let k=0;k<4;k++) {
        const a=satellite-k*.18
        const x=Math.round(pad+(16+cx+12.75*Math.sin(a))*scale)
        const y=Math.round(pad+(cy-12.75*Math.cos(a))*scale)
        const n=k===0 ? Math.max(1,Math.round(radius*scale)) : 0
        for(let j=-n;j<=n;j++) {
          const half=n-Math.abs(j)
          dot(x+half,y+j,k===0 ? 8 : 7-k)
          if(half) dot(x-half,y+j,k===0 ? 8 : 7-k)
        }
      }
    }
    return seat
  }
  return {motion, anticipate, pointer, draw, states, weights, blend}
})()
// Autonomous choices on a network of safe resting spots.
// Every edge is traversable in either direction, including ballistic jumps.
const Wander = (() => {
  const smooth=v=>v*v*(3-2*v)
  function create(random=Math.random, network, habits) {
    const {stops,links,sheltered}=network
    let node=0, previous=-1, route, elapsed=0, clock=0, phase, duration
    let fatigue=0, curiosity=.55+random()*.4, stride=0, nap=false, focus=0, waiting=0
    let point=network.point, mirror=1, wake=-10, wakingFrom=0
    const visits=stops.map(()=>0)
    function enter(name,seconds) {
      phase=name
      duration=seconds
      elapsed=0
    }
    const range=(low,high)=>low+random()*(high-low)
    const fondness=i=>habits && network.spots[i] ? habits.weight(network.spots[i]) : 0
    function attraction(i) {
      // A divider is reached via a landing where Hollow cannot sit.
      if(network.through?.(i)) return fondness(i+1)
      return fondness(i)
    }
    function choose() {
      const choices=network.through?.(node) ? links[node].filter(e=>e.to!==previous) : links[node]
      const scores=choices.map(edge=>
        (edge.to===previous ? .16 : 1)/(1+visits[edge.to]*2*curiosity)*
        (sheltered(edge.to) ? 1.4 : 1)*(1+4*attraction(edge.to))/(1+edge.duration*fatigue*.45))
      let ticket=random()*scores.reduce((a,b)=>a+b)
      route=choices.find((_,i)=>(ticket-=scores[i])<=0) || choices.at(-1)
      mirror=route.sign
      enter('walk',route.duration)
    }
    function arrive() {
      point={...point,air:0,turn:0}
      previous=node
      node=route.to
      // Recent visits fade. A tiring climb makes a quiet ledge more attractive.
      for(let i=0;i<visits.length;i++) visits[i]*=.58
      visits[node]++
      fatigue=Math.min(1,fatigue+duration*range(.055,.1)+.055)
      curiosity=Math.max(0,curiosity-range(.12,.34))
      if(network.through?.(node)) return choose()
      const shelter=sheltered(node) ? .13 : 0
      const stopChance=Math.min(1,.18+.42*(1-curiosity)+.36*fatigue+shelter+.32*fondness(node))
      nap=fatigue>=1 || (fatigue>.42 && random()<fatigue**2+shelter)
      if(network.seat?.(node) || nap || random()<stopChance) enter('sit',.65)
      else if(random()<.45) enter('look',range(.9,2.6))
      else choose()
    }
    function advance() {
      switch(phase) {
        case 'walk': arrive(); break
        case 'look': choose(); break
        case 'sit':
          enter('idle',nap ? range(1,2.6) : range(2.2,7.5)+3*fondness(node))
          if(habits && network.spots[node]) habits.rest(network.spots[node])
          break
        case 'idle':
          curiosity=range(.62,1)
          fatigue=Math.max(0,fatigue-duration*.009)
          if(nap) enter('drowsy',1.6)
          else enter('stand',.65)
          break
        case 'drowsy': enter('sleep',range(5,11)); break
        case 'sleep': awaken(); break
        case 'wake': enter('stand',.65); break
        case 'stand': choose(); break
      }
    }
    function awaken() {
      fatigue=0
      curiosity=range(.75,1)
      wakingFrom=phase==='sleep' ? smooth(Math.min(1,elapsed/.8)) : 0
      nap=false
      wake=clock
      enter('wake',1.1)
    }
    function listen(active) {
      waiting=active ? 3.2 : 0
      if(active && (phase==='sleep'||phase==='drowsy')) awaken()
    }
    function tick(dt) {
      clock+=dt
      if(phase==='wake' && clock-wake>.7) wakingFrom=0
      if(waiting>0 && point.air<.001) {
        waiting=Math.max(0,waiting-dt)
        focus=Math.min(1,focus+dt*3)
        return
      }
      if(focus>0) {
        focus=Math.max(0,focus-dt*3)
        return
      }
      elapsed=Math.min(duration,elapsed+dt)
      if(phase==='walk') {
        point=route.sample(elapsed)
        stride+=dt*(network.stridesPerSecond ?? 72/25.8)
      }
      if(elapsed>=duration) advance()
    }
    function view() {
      const u=smooth(elapsed/duration)
      const seat=phase==='walk' || phase==='look' ? 0 : phase==='sit' ? u : phase==='stand' ? 1-u : 1
      const sleep=phase==='wake' ? wakingFrom*(1-smooth(Math.min(1,(clock-wake)/.7))) : phase==='sleep' ? smooth(Math.min(1,elapsed/.8)) : 0
      const drowsy=phase==='drowsy' ? u : phase==='sleep' ? 1-sleep : 0
      const w=[1-drowsy-sleep,0,drowsy,0,0,sleep]
      const pose=Hollow.motion(clock,Hollow.blend(w,Hollow.weights('listen'),focus),
        false,Math.sin(Math.PI*Math.min(1,clock-wake)))
      const active=phase==='walk'
      if(seat<1) {
        const still=phase==='look' ? 1 : Math.max(focus,seat)
        pose.walk={...point,stride,focus:still,seat,
          bob:(.55*Math.cos(stride*4*Math.PI)+point.air*.6)*(1-still)}
        if(active) Hollow.anticipate(pose.walk,t=>route.sample(Math.min(t,duration)),elapsed,mirror)
        pose.angle=(phase==='look' ? -.22*Math.sin(u*Math.PI) : .055-.14*point.air)-.32*focus
        pose.arc+=.25*point.turn
        pose.blink*=1-focus
      }
      const action=focus>.1 ? 'Escutando' : active ?
        (point.air ? 'Saltando' : point.turn ? 'Virando' : 'Andando') :
        ({look:'Observando',sit:'Sentando',idle:'Contemplando',drowsy:'Cochilando',sleep:'Dormindo',wake:'Acordando',stand:'Levantando'})[phase]
      return {point,pose,mirror,seat,action,phase,node,focus,
        fatigue,curiosity,place:active ? point.label : stops[node][0]}
    }
    choose()
    return {tick,listen,view}
  }
  return {create}
})()
// Coordinates are relative to the host's measured safe rectangle. Start on its lower edge.
function perimeter(width,height,dock,size,ledges=[]) {
  const radius=size
  const horizontal=width-2*radius
  const vertical=height-2*radius
  if(horizontal<2*size || vertical<size || dock<=radius || dock>=width-radius)
    throw new RangeError('Insufficient walking space')
  const quarter=Math.PI*radius/2
  const half=horizontal+vertical+2*quarter
  const length=2*half
  const speed=1.45*size
  function sample(distance) {
    let d=(distance+length)%length
    let x=radius,y=height,angle=0
    for(const span of [horizontal,vertical,horizontal,vertical]) {
      const travel=Math.min(span,d)
      x+=Math.cos(angle)*travel
      y+=Math.sin(angle)*travel
      d-=travel
      if(d<=0) break
      const arc=Math.min(d,quarter)
      const next=angle-arc/radius
      x+=radius*(Math.sin(angle)-Math.sin(next))
      y+=radius*(Math.cos(next)-Math.cos(angle))
      angle=next
      d-=arc
      if(d<=0) break
    }
    return {x,y,angle,air:0,turn:Math.abs(Math.sin(2*angle)),label:'edge'}
  }
  const right=horizontal+quarter+vertical/2
  const stops=[dock-radius,right,half+horizontal*.33,half+horizontal*.67,
    half+right,length+horizontal*.24]
  const spots=['dock','right','upperRight','upperLeft','left','lowerLeft']
  const links=stops.map(()=>[])
  stops.forEach((start,i)=>{
    const j=(i+1)%stops.length
    const end=j===0 ? stops[0]+length : stops[j]
    const duration=(end-start)/speed
    links[i].push({to:j,duration,sign:1,sample:t=>sample(start+t*speed)})
    links[j].push({to:i,duration,sign:-1,sample:t=>sample(end-t*speed)})
  })
  // Each measured divider has a landing and a sheltered seat. The eclipse
  // keeps the crossing invisible when content separates two safe surfaces.
  const seats=new Set(), landings=[]
  function jump(a,b) {
    // Constant vertical acceleration, with the apex just over the higher ledge.
    const apex=Math.min(a.y,b.y)-size*.38
    const g=size*32
    const rise=Math.sqrt(2*(a.y-apex)/g)
    const duration=rise+Math.sqrt(2*(b.y-apex)/g)
    const sign=Math.sign(b.x-a.x) || 1
    const flight=t=>t<=0 ? a : t>=duration ? b : ({x:a.x+(b.x-a.x)*t/duration,y:apex+g*(t-rise)**2/2,
      angle:0,turn:0,air:Math.sin(Math.PI*t/duration),label:'jump'})
    return {duration,sign,flight}
  }
  for(const {left,right,y,id,launch,column,destination} of ledges) {
    const start=links.length, end=start+1
    const onLine=x=>({x,y,angle:0,air:0,turn:0,label:id})
    const base=sample(stops[0])
    const crossing=t=>({...(t<.4 ? base : onLine(left)),opacity:Math.abs(1-t/.4)})
    const run=Math.abs(left-dock)/speed
    const sign=launch ? Math.sign(left-dock)||1 : 1
    const hop=jump({...base,x:left},onLine(left))
    const travel=launch ? run+hop.duration : .8
    const flight=launch ? t=>t<run ? {...base,x:dock+sign*t*speed} : hop.flight(t-run) : crossing
    const duration=(right-left)/speed
    stops.push(left,right)
    spots.push(null,destination || id)
    seats.add(end)
    links[0].splice(1,0,{to:start,duration:travel,sign,sample:flight})
    links.push([{to:0,duration:travel,sign:-sign,sample:t=>flight(travel-t)},
      {to:end,duration,sign:1,sample:t=>onLine(left+t*speed)}],
      [{to:start,duration,sign:-1,sample:t=>onLine(right-t*speed)}])
    if(column!==undefined){
      for(const other of landings){
        if(other.column!==column || Math.abs(other.y-y)>size*4 || Math.abs(right-other.x)>size*.2) continue
        const hop=jump(other,onLine(right))
        links[other.node].push({to:end,duration:hop.duration,sign:hop.sign,sample:hop.flight})
        links[end].push({to:other.node,duration:hop.duration,sign:-hop.sign,sample:t=>hop.flight(hop.duration-t)})
      }
      landings.push({...onLine(right),node:end,column})
    }
  }
  return {stops,links,spots,point:sample(stops[0]),sheltered:i=>i===0||i===5||seats.has(i),
    seat:i=>seats.has(i),through:i=>i>=6 && !seats.has(i),
    stridesPerSecond:speed/(size*8.6/16)}
}
export { Hollow, Wander, perimeter }
