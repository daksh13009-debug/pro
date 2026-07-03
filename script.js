/* ============================================================
   script.js (UPDATED)
   Fixes:
   - NO button dodge now guarantees it avoids overlapping YES
   - YES click handler hardened to avoid exceptions preventing celebration
   - Small click feedback added for YES
   - Defensive checks and comments
   ============================================================ */

(() => {
  // Elements
  const loader = document.getElementById('loader');
  const loadingPercent = document.getElementById('loadingPercent');
  const page1 = document.getElementById('page1');
  const page2 = document.getElementById('page2');
  const typingLine = document.getElementById('typingLine');
  const ringStage = document.getElementById('ring-stage');
  const jewelryBox = document.querySelector('.jewelry-box');
  const yesBtn = document.getElementById('yesBtn');
  const noBtn = document.getElementById('noBtn');
  const mainHeart = document.getElementById('mainHeart');
  const canvas = document.getElementById('canvas-effects');
  const fireworksCanvas = document.getElementById('canvas-fireworks');
  const floatingHeartsLayer = document.getElementById('floating-hearts');
  const rosePetalsLayer = document.getElementById('rose-petals');
  const sparklesLayer = document.getElementById('sparkles');
  const musicToggle = document.getElementById('musicToggle');
  const customCursor = document.getElementById('custom-cursor');
  const loveCounter = document.getElementById('loveCounter');
  const floatingEmojis = document.getElementById('floatingEmojis');
  const shareBtn = document.getElementById('shareBtn');

  // Sizes
  let W = innerWidth, H = innerHeight;
  const dpr = Math.max(1, window.devicePixelRatio || 1);

  // Audio (WebAudio synth)
  let audioCtx = null, masterGain = null, isPlaying = false;
  function initAudio(){
    if(audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0;
    masterGain.connect(audioCtx.destination);

    const o1 = audioCtx.createOscillator();
    const o2 = audioCtx.createOscillator();
    o1.type = 'sine'; o2.type = 'triangle';
    o1.frequency.value = 220; o2.frequency.value = 440;
    const g1 = audioCtx.createGain(); g1.gain.value = 0.07;
    const g2 = audioCtx.createGain(); g2.gain.value = 0.03;
    const lfo = audioCtx.createOscillator(); lfo.frequency.value = 0.12;
    const lfoGain = audioCtx.createGain(); lfoGain.gain.value = 20;
    lfo.connect(lfoGain);
    lfoGain.connect(o1.frequency);
    lfo.start();

    const delay = audioCtx.createDelay(); delay.delayTime.value = 0.9;
    const fb = audioCtx.createGain(); fb.gain.value = 0.25;
    delay.connect(fb);
    fb.connect(delay);

    o1.connect(g1); o2.connect(g2);
    g1.connect(delay); g2.connect(delay);
    delay.connect(masterGain);

    o1.start(); o2.start();
  }

  // play/pause toggle
  musicToggle.addEventListener('click', async () => {
    if(!audioCtx) initAudio();
    if(!isPlaying){
      try { await audioCtx.resume(); } catch(e){}
      if(masterGain) {
        masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
        masterGain.gain.linearRampToValueAtTime(0.08, audioCtx.currentTime + 0.8);
      }
      isPlaying = true;
      musicToggle.classList.add('playing');
      musicToggle.setAttribute('aria-pressed', 'true');
    } else {
      if(masterGain) {
        masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
        masterGain.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.8);
        setTimeout(()=>{ if(audioCtx) audioCtx.suspend(); }, 900);
      }
      isPlaying = false;
      musicToggle.classList.remove('playing');
      musicToggle.setAttribute('aria-pressed', 'false');
    }
  });

  /* --------------------------
     Loader
     -------------------------- */
  function runLoader(){
    let pct = 0;
    const int = setInterval(()=>{
      pct += Math.random()*8 + 4; pct = Math.min(100, pct);
      loadingPercent.textContent = Math.floor(pct) + '%';
      if(pct >= 100){
        clearInterval(int);
        setTimeout(()=> {
          loader.style.transition = 'opacity .9s ease';
          loader.style.opacity = '0';
          setTimeout(()=> loader.remove(), 900);
          initBackgroundEffects();
          startIntroSequence();
        }, 600);
      }
    }, 220);
  }

  /* --------------------------
     Typing effect
     -------------------------- */
  const typingPhrases = [
    "I wrote your name in my heart... and it fits perfectly.",
    "Every day is sweeter with you.",
    "I can't imagine a life without your smile.",
    "So, will you make me the luckiest person alive?"
  ];
  function typeText(element, text, speed = 45){
    return new Promise(resolve=>{
      element.textContent = '';
      let i=0;
      const t = setInterval(()=> {
        element.textContent += text.charAt(i++) || '';
        if(i++ >= text.length){
          clearInterval(t); setTimeout(resolve, 600);
        }
      }, speed);
    });
  }
  async function runTypingLoop(){
    while(true){
      for(const p of typingPhrases){
        await typeText(typingLine, p, 28);
        await new Promise(r=>setTimeout(r, 900));
        typingLine.style.opacity = '0';
        await new Promise(r=>setTimeout(r, 320));
        typingLine.style.opacity = '1';
        typingLine.textContent = '';
      }
    }
  }

  /* --------------------------
     Ring / Jewelry box
     -------------------------- */
  function showRingAnimation(){
    return new Promise(resolve=>{
      jewelryBox.classList.add('animate');
      setTimeout(()=> jewelryBox.classList.add('jewelry-open'), 700);
      spawnSparklesAtCenter();
      setTimeout(()=> resolve(), 1600);
    });
  }

  /* --------------------------
     Background Effects (canvas)
     -------------------------- */
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resizeCanvas(){
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);

    fireworksCanvas.width = W * dpr;
    fireworksCanvas.height = H * dpr;
    fireworksCanvas.style.width = W + 'px';
    fireworksCanvas.style.height = H + 'px';
    fireworksCanvas.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
  }
  addEventListener('resize', resizeCanvas);

  function initBackgroundParticles(){
    particles = [];
    for(let i=0;i<8;i++){
      particles.push({
        type:'blob', x: Math.random()*W, y: Math.random()*H,
        vx:(Math.random()-0.5)*0.12, vy:(Math.random()-0.2)*0.08,
        size: 80 + Math.random()*140, hue: 320 + Math.random()*80, alpha: 0.05 + Math.random()*0.08
      });
    }
  }

  function spawnSparklesAtCenter(){
    for(let i=0;i<24;i++){
      particles.push({
        type:'spark',
        x: W/2 + (Math.random()-0.5)*90,
        y: H/2 + (Math.random()-0.5)*40,
        vx: (Math.random()-0.5)*6, vy: (Math.random()-0.9)*-6,
        life: 40 + Math.random()*50,
        size: 1 + Math.random()*3,
        color: `hsl(${320 + Math.random()*40} 80% ${60 + Math.random()*10}%)`
      });
    }
  }

  function drawParticles(){
    ctx.clearRect(0,0,W,H);
    const g = ctx.createLinearGradient(0,0,W,H);
    g.addColorStop(0, 'rgba(255,230,245,0.06)');
    g.addColorStop(1, 'rgba(230,235,255,0.06)');
    ctx.fillStyle = g;
    ctx.fillRect(0,0,W,H);

    for(let i=particles.length-1;i>=0;i--){
      const p = particles[i];
      if(p.type === 'blob'){
        p.x += p.vx; p.y += p.vy;
        if(p.x < -200) p.x = W + 200;
        if(p.x > W + 200) p.x = -200;
        ctx.beginPath();
        const grd = ctx.createRadialGradient(p.x, p.y, p.size*0.05, p.x, p.y, p.size);
        grd.addColorStop(0, `hsla(${p.hue}deg 80% 90% / ${p.alpha})`);
        grd.addColorStop(1, `hsla(${p.hue}deg 70% 62% / 0)`);
        ctx.fillStyle = grd;
        ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
        ctx.fill();
      } else if(p.type === 'spark'){
        p.x += p.vx; p.y += p.vy;
        p.life--;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life/80);
        ctx.fillRect(p.x, p.y, p.size, p.size);
        ctx.globalAlpha = 1;
        if(p.life <= 0) particles.splice(i,1);
      } else if(p.type === 'heart'){
        p.x += p.vx; p.y += p.vy; p.vy += 0.06;
        p.rotation += p.vr;
        ctx.save();
        ctx.translate(p.x,p.y);
        ctx.rotate(p.rotation);
        ctx.scale(p.s, p.s);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.bezierCurveTo(10, -30, 40, -20, 0, 30);
        ctx.bezierCurveTo(-40, -20, -10, -30, 0, -10);
        ctx.fill();
        ctx.restore();
        if(p.y > H + 40) particles.splice(i,1);
      }
    }
  }

  let rafId = null;
  function animateLoop(){
    drawParticles();
    rafId = requestAnimationFrame(animateLoop);
  }

  function initBackgroundEffects(){
    resizeCanvas();
    initBackgroundParticles();
    if(!rafId) animateLoop();
    spawnFloatingDOMHearts(12);
    spawnRosePetals(22);
  }

  /* --------------------------
     Floating DOM Hearts
     -------------------------- */
  function spawnFloatingDOMHearts(n=8){
    const frag = document.createDocumentFragment();
    for(let i=0;i<n;i++){
      const el = document.createElement('div');
      el.className = 'f-heart';
      const size = 18 + Math.random()*32;
      el.style.position = 'absolute';
      el.style.left = (Math.random()*90)+'%';
      el.style.top = (Math.random()*80)+'%';
      el.style.fontSize = size+'px';
      el.style.opacity = 0.65 + Math.random()*0.25;
      el.style.color = `rgba(255,${120+Math.round(Math.random()*80)},${140+Math.round(Math.random()*40)},0.95)`;
      el.style.transform = `translateY(0) rotate(${Math.random()*60-30}deg)`;
      el.textContent = '❤';
      el.style.pointerEvents = 'none';
      frag.appendChild(el);
      (function(e){
        const vy = 0.2 + Math.random()*0.6;
        let t = Math.random()*300;
        setInterval(()=> {
          t += 1;
          e.style.transform = `translateY(${Math.sin(t/40)*6 - (t/20)%200}px) rotate(${Math.sin(t/120)*12}deg)`;
        }, 90);
      })(el);
    }
    floatingHeartsLayer.appendChild(frag);
  }

  /* --------------------------
     Rose Petals DOM falling
     -------------------------- */
  function spawnRosePetals(n=20){
    const frag = document.createDocumentFragment();
    const colors = ['#ffdfe6','#ffecec','#ffd6e9','#fff0f4'];
    for(let i=0;i<n;i++){
      const p = document.createElement('div');
      p.className = 'petal';
      const size = 12 + Math.random()*28;
      p.style.position = 'absolute';
      p.style.left = (Math.random()*100)+'%';
      p.style.top = (-Math.random()*40)+'%';
      p.style.width = size+'px';
      p.style.height = Math.max(10, size*0.6)+'px';
      p.style.background = colors[Math.floor(Math.random()*colors.length)];
      p.style.borderRadius = '40% 60% 40% 60%';
      p.style.transform = `rotate(${Math.random()*360}deg)`;
      p.style.opacity = 0.85;
      p.style.pointerEvents = 'none';
      frag.appendChild(p);
      (function(el){
        let x = parseFloat(el.style.left);
        let y = parseFloat(el.style.top);
        let rot = Math.random()*360;
        const speed = 0.2 + Math.random()*0.6;
        const sway = (Math.random()*2 -1)*0.5;
        function step(){
          y += speed;
          x += Math.sin((y/40))*sway;
          rot += (Math.random()*2-1)*2;
          el.style.left = (x%120)+'%';
          el.style.top = y+'%';
          el.style.transform = `rotate(${rot}deg)`;
          if(y > 120){ x = Math.random()*100; y = -8 - Math.random()*30; }
          requestAnimationFrame(step);
        }
        step();
      })(p);
    }
    rosePetalsLayer.appendChild(frag);
  }

  /* --------------------------
     Heart Trail (cursor) & custom cursor
     -------------------------- */
  document.addEventListener('mousemove', (e) => {
    if(customCursor) {
      customCursor.style.left = e.clientX + 'px';
      customCursor.style.top = e.clientY + 'px';
      const ch = customCursor.querySelector('.cursor-heart');
      ch && (ch.style.transform = 'scale(1.05)');
      setTimeout(()=> ch && (ch.style.transform = 'scale(0.9)'), 70);
    }
    spawnHeart(e.clientX, e.clientY, true);
  });
  document.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if(t) {
      if(customCursor) {
        customCursor.style.left = t.clientX + 'px';
        customCursor.style.top = t.clientY + 'px';
      }
      spawnHeart(t.clientX, t.clientY, true);
    }
  }, {passive:true});

  function spawnHeart(x,y,small=false){
    particles.push({
      type:'heart',
      x: x + (Math.random()-0.5)*18,
      y: y + (Math.random()-0.5)*18,
      vx: (Math.random()-0.5)*2, vy: (Math.random()-1.5)*2,
      vr: (Math.random()-0.5)*0.12,
      rotation: Math.random()*6,
      s: small ? 0.08 + Math.random()*0.12 : 0.16 + Math.random()*0.22,
      color: `hsl(${320 + Math.random()*20} 80% ${60 + Math.random()*6}%)`
    });
  }

  /* --------------------------
     NO Button: impossible to click (guaranteed avoid YES)
     -------------------------- */
  function intersects(a,b){
    return !(b.left > a.right || b.right < a.left || b.top > a.bottom || b.bottom < a.top);
  }

  function moveNoButton(){
    const btn = noBtn;
    const rect = btn.getBoundingClientRect();
    const yesRect = yesBtn.getBoundingClientRect();
    const maxAttempts = 120;
    let attempts = 0;
    // try to find a position that does not overlap YES and is inside viewport
    while(attempts++ < maxAttempts){
      const newX = Math.random() * (window.innerWidth - rect.width - 12);
      const newY = Math.random() * (window.innerHeight - rect.height - 12);
      const candidate = { left: newX, top: newY, right: newX + rect.width, bottom: newY + rect.height };
      // require a minimum distance from YES center
      const yesCenterX = yesRect.left + yesRect.width/2;
      const yesCenterY = yesRect.top + yesRect.height/2;
      const candCenterX = candidate.left + rect.width/2;
      const candCenterY = candidate.top + rect.height/2;
      const dx = candCenterX - yesCenterX;
      const dy = candCenterY - yesCenterY;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if(dist < Math.max(yesRect.width, yesRect.height) * 1.4) continue;
      // ensure not overlapping
      if(!intersects(candidate, yesRect)){
        btn.style.position = 'fixed';
        btn.style.left = newX + 'px';
        btn.style.top = newY + 'px';
        btn.style.transition = 'left .02s linear, top .02s linear';
        return;
      }
    }
    // fallback: if no good position found, place it near an edge farthest from YES
    const edgeX = yesRect.left < window.innerWidth/2 ? window.innerWidth - rect.width - 12 : 12;
    const edgeY = yesRect.top < window.innerHeight/2 ? window.innerHeight - rect.height - 12 : 12;
    btn.style.position = 'fixed';
    btn.style.left = edgeX + 'px';
    btn.style.top = edgeY + 'px';
    btn.style.transition = 'left .02s linear, top .02s linear';
  }

  function handlePointerMove(e){
    const r = noBtn.getBoundingClientRect();
    const mx = (e.clientX !== undefined) ? e.clientX : (e.touches && e.touches[0] && e.touches[0].clientX) || 0;
    const my = (e.clientY !== undefined) ? e.clientY : (e.touches && e.touches[0] && e.touches[0].clientY) || 0;
    const dx = Math.abs((r.left + r.width/2) - mx);
    const dy = Math.abs((r.top + r.height/2) - my);
    const dist = Math.sqrt(dx*dx + dy*dy);
    // if pointer within threshold, move immediately
    if(dist < 120){
      // move within under 20ms (style transition is short)
      moveNoButton();
    }
  }

  document.addEventListener('mousemove', handlePointerMove);
  document.addEventListener('touchstart', (e) => handlePointerMove(e), {passive:true});
  noBtn.addEventListener('mouseenter', moveNoButton);
  noBtn.addEventListener('click', (e)=> { e.preventDefault(); e.stopImmediatePropagation(); moveNoButton(); });

  // ensure initial placement doesn't hide YES
  window.addEventListener('load', () => setTimeout(moveNoButton, 60));
  window.addEventListener('resize', () => setTimeout(moveNoButton, 80));

  /* --------------------------
     YES Button: celebrate & transition (hardened)
     -------------------------- */
  function spawnConfetti(centerX, centerY, count=28){
    for(let i=0;i<count;i++){
      particles.push({
        type:'spark',
        x: centerX + (Math.random()-0.5)*30,
        y: centerY + (Math.random()-0.5)*30,
        vx: (Math.random()-0.5)*8,
        vy: (Math.random()-1.5)*-8,
        life: 60 + Math.random()*40,
        size: 2 + Math.random()*5,
        color: `hsl(${Math.random()*360} 80% 60%)`
      });
    }
  }

  function spawnHeartExplosion(centerX, centerY, count=32){
    for(let i=0;i<count;i++){
      particles.push({
        type:'heart',
        x: centerX,
        y: centerY,
        vx: (Math.random()-0.5)*8,
        vy: (Math.random()-1.8)*-8,
        vr: (Math.random()-0.5)*0.3,
        rotation: Math.random()*6,
        s: 0.18 + Math.random()*0.26,
        color: `hsl(${320 + Math.random()*40} 80% ${60 + Math.random()*8}%)`
      });
    }
  }

  async function yesClicked(e){
    try {
      yesBtn.disabled = true;
      // immediate click feedback
      yesBtn.style.transition = 'transform .18s ease';
      yesBtn.style.transform = 'scale(0.92)';
      setTimeout(()=> yesBtn.style.transform = 'scale(1)', 260);

      const r = yesBtn.getBoundingClientRect();
      const cx = r.left + r.width/2;
      const cy = r.top + r.height/2;
      spawnHeartExplosion(cx, cy, 36);
      spawnConfetti(cx, cy, 48);
      flashScreen();
      burstRosePetals(24);
      incrementLoveCounter(1);

      await new Promise(r=>setTimeout(r, 1200));
      transitionToPage2();
    } catch (err) {
      // fail gracefully: still perform transition
      console.error('yesClicked error', err);
      try { transitionToPage2(); } catch(e){}
    }
  }

  yesBtn.addEventListener('click', async (e) => {
    // ensure user initiated audio before starting music
    try {
      if(!audioCtx) initAudio();
      if(!isPlaying && audioCtx && masterGain){
        try {
          await audioCtx.resume();
        } catch(e){}
        masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
        masterGain.gain.linearRampToValueAtTime(0.08, audioCtx.currentTime + 0.6);
        isPlaying = true; musicToggle.classList.add('playing'); musicToggle.setAttribute('aria-pressed','true');
      }
    } catch(err){
      // don't block the rest of the flow if audio fails
      console.warn('audio init error (non-fatal)', err);
    }
    yesClicked(e);
  });

  function incrementLoveCounter(by=1){
    const current = parseInt(loveCounter.textContent) || 0;
    loveCounter.textContent = current + by;
  }

  /* --------------------------
     Visual effects helpers
     -------------------------- */
  function flashScreen(){
    const f = document.createElement('div');
    f.style.position = 'fixed'; f.style.inset = '0'; f.style.zIndex = 9999;
    f.style.background = 'radial-gradient(circle at 50% 40%, rgba(255,255,255,0.9), rgba(255,240,245,0.2) 30%, rgba(255,255,255,0) 60%)';
    f.style.pointerEvents = 'none'; f.style.opacity = '0'; f.style.transition = 'opacity .18s ease';
    document.body.appendChild(f);
    requestAnimationFrame(()=> f.style.opacity = '1');
    setTimeout(()=> f.style.opacity = '0', 160);
    setTimeout(()=> f.remove(), 520);
  }

  function burstRosePetals(n=20){
    for(let i=0;i<n;i++){
      const p = document.createElement('div');
      p.className = 'petal';
      const size = 12 + Math.random()*28;
      p.style.position = 'fixed';
      p.style.left = (window.innerWidth/2 + (Math.random()-0.5)*140) + 'px';
      p.style.top = (window.innerHeight/2 + (Math.random()-0.5)*40) + 'px';
      p.style.width = size+'px';
      p.style.height = Math.max(10, size*0.6)+'px';
      p.style.background = ['#ffdfe6','#ffecec','#ffd6e9','#fff0f4'][Math.floor(Math.random()*4)];
      p.style.borderRadius = '40% 60% 40% 60%';
      p.style.transform = `rotate(${Math.random()*360}deg)`;
      p.style.opacity = 0.95;
      p.style.zIndex = 9996;
      document.body.appendChild(p);
      const vx = (Math.random()-0.5)*6;
      const vy = -6 - Math.random()*6;
      let x = parseFloat(p.style.left), y = parseFloat(p.style.top), rot = Math.random()*360;
      const lifetime = 160 + Math.random()*120;
      let t=0;
      function step(){
        x += vx*0.9; y += vy*0.9; vy += 0.2; rot += 4;
        p.style.left = x + 'px'; p.style.top = y + 'px';
        p.style.transform = `rotate(${rot}deg)`;
        t++;
        if(t > lifetime || y > window.innerHeight+100){ p.remove(); return; }
        requestAnimationFrame(step);
      }
      step();
    }
  }

  /* --------------------------
     Transition & Fireworks (unchanged)
     -------------------------- */
  function transitionToPage2(){
    page1.style.transition = 'opacity .9s cubic-bezier(.2,.9,.2,1), transform .9s .02s cubic-bezier(.2,.9,.2,1)';
    page1.style.opacity = '0';
    page1.style.transform = 'scale(.96) translateY(-20px)';
    fireworksCanvas.classList.remove('hidden');
    startFireworks(8000);
    setTimeout(()=> {
      page1.classList.add('hidden');
      page2.classList.remove('hidden');
      page2.style.opacity = '0';
      page2.style.transform = 'scale(.98)';
      requestAnimationFrame(()=> {
        page2.style.transition = 'opacity 1s ease, transform 1s ease';
        page2.style.opacity = '1';
        page2.style.transform = 'scale(1)';
      });
    }, 900);
  }

  const fctx = fireworksCanvas.getContext('2d');
  function startFireworks(duration=8000){
    fireworksCanvas.width = window.innerWidth * (window.devicePixelRatio || 1);
    fireworksCanvas.height = window.innerHeight * (window.devicePixelRatio || 1);
    const W = window.innerWidth, H = window.innerHeight;
    let rockets = [], particlesF = [];
    const start = performance.now();

    function spawnRocket(){
      rockets.push({
        x: Math.random()*W*0.8 + W*0.1,
        y: H + 20,
        vx: (Math.random()-0.5)*2,
        vy: -8 - Math.random()*7,
        targetY: H*0.55 - Math.random()*200,
        hue: Math.floor(Math.random()*360)
      });
    }

    function update(){
      const now = performance.now();
      fctx.clearRect(0,0,W,H);
      if(Math.random() < 0.06) spawnRocket();

      for(let i=rockets.length-1;i>=0;i--){
        const r = rockets[i];
        r.x += r.vx; r.y += r.vy;
        r.vy += 0.12;
        fctx.beginPath();
        fctx.fillStyle = `rgba(255,255,255,0.06)`;
        fctx.fillRect(r.x-1, r.y, 2, 6);
        if(r.y <= r.targetY){
          const count = 16 + Math.floor(Math.random()*36);
          for(let j=0;j<count;j++){
            const angle = Math.random()*Math.PI*2;
            const speed = 1 + Math.random()*6;
            particlesF.push({
              x: r.x, y: r.y,
              vx: Math.cos(angle)*speed,
              vy: Math.sin(angle)*speed,
              life: 40 + Math.random()*60,
              hue: (r.hue + Math.random()*80 - 40 + 360) % 360,
              size: 1 + Math.random()*3
            });
          }
          rockets.splice(i,1);
        }
      }

      for(let i=particlesF.length-1;i>=0;i--){
        const p = particlesF[i];
        p.x += p.vx; p.y += p.vy;
        p.vy += 0.06; p.vx *= 0.995;
        p.life--;
        const alpha = Math.max(0, p.life/90);
        fctx.beginPath();
        fctx.fillStyle = `hsla(${p.hue}deg 80% 60% / ${alpha})`;
        fctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
        fctx.fill();
        if(Math.random() < 0.02){
          fctx.beginPath();
          fctx.fillStyle = `rgba(200,180,200,0.06)`;
          fctx.arc(p.x+Math.random()*6-3, p.y+Math.random()*6-3, 8, 0, Math.PI*2);
          fctx.fill();
        }
        if(p.life <= 0) particlesF.splice(i,1);
      }

      if(now - start < duration || particlesF.length > 0 || rockets.length > 0){
        requestAnimationFrame(update);
      } else {
        fireworksCanvas.classList.add('hidden');
        fctx.clearRect(0,0,W,H);
      }
    }
    update();
  }

  /* --------------------------
     Confetti for share
     -------------------------- */
  function spawnShareConfetti(){
    for(let i=0;i<80;i++){
      const el = document.createElement('div');
      el.className = 'confetti';
      el.style.position = 'fixed';
      el.style.left = (window.innerWidth/2 + (Math.random()-0.5)*200) + 'px';
      el.style.top = (window.innerHeight/2 + (Math.random()-0.5)*20) + 'px';
      el.style.width = (6 + Math.random()*8)+'px';
      el.style.height = (10 + Math.random()*12)+'px';
      el.style.background = `hsl(${Math.random()*360} 80% 60%)`;
      el.style.transform = `rotate(${Math.random()*360}deg)`;
      el.style.zIndex = 9997;
      el.style.borderRadius = '2px';
      document.body.appendChild(el);
      let vy = 2 + Math.random()*6, vx = (Math.random()-0.5)*6, rot = Math.random()*6;
      let y = parseFloat(el.style.top), x = parseFloat(el.style.left);
      function step(){
        y += vy; x += vx; rot += 6;
        el.style.top = y + 'px'; el.style.left = x + 'px'; el.style.transform = `rotate(${rot}deg)`;
        vy += 0.12;
        if(y > window.innerHeight+60){ el.remove(); return; }
        requestAnimationFrame(step);
      }
      step();
    }
  }

  if(shareBtn) shareBtn.addEventListener('click', () => {
    spawnShareConfetti();
    if(navigator.share){
      navigator.share({
        title: 'She said YES! 💖',
        text: 'We said YES! Check out this little cinematic proposal.',
        url: location.href
      }).catch(()=>{});
    } else {
      navigator.clipboard && navigator.clipboard.writeText(location.href);
      shareBtn.textContent = 'Link Copied ✨';
      setTimeout(()=> shareBtn.textContent = 'Share the Love ✨', 1600);
    }
  });

  /* --------------------------
     Intro orchestration
     -------------------------- */
  async function startIntroSequence(){
    runTypingLoop();
    ringStage.style.opacity = '0';
    ringStage.style.transition = 'opacity .6s ease';
    setTimeout(()=> ringStage.style.opacity = '1', 200);
    await showRingAnimation();
    mainHeart.classList.add('reveal');
    spawnSparklesAtCenter();
    moveNoButton();
  }

  function spawnSmallSparkles(n=12){
    for(let i=0;i<n;i++){
      particles.push({
        type:'spark',
        x: W/2 + (Math.random()-0.5)*90,
        y: H/2 + (Math.random()-0.5)*90,
        vx: (Math.random()-0.5)*2,
        vy: (Math.random()-1.2)*-2,
        life: 40 + Math.random()*80,
        size: 1 + Math.random()*3,
        color: `hsl(${300 + Math.random()*60} 80% 68%)`
      });
    }
  }

  /* --------------------------
     Initialize everything
     -------------------------- */
  function init(){
    resizeCanvas();
    spawnSmallSparkles(18);
    runLoader();
    initBackgroundEffects();
  }
  init();

  // Expose limited debug helpers
  window._proposal = { moveNoButton };

})();