// DOM references used across the script
const preview = document.getElementById('preview');
const inputText = document.getElementById('inputText');
const generateBtn = document.getElementById('generate');
const clearBtn = document.getElementById('clearBtn');
const effectSelect = document.getElementById('effect');
const durationInput = document.getElementById('duration');
const durationVal = document.getElementById('durationVal');
const intensityInput = document.getElementById('intensity');
const intensityVal = document.getElementById('intensityVal');
const easingSelect = document.getElementById('easing');
const fontSelect = document.getElementById('fontSelect');
const songsList = document.getElementById('songsList');
const limitToggle = document.getElementById('limitToggle');
const maxChars = document.getElementById('maxChars');

// Generate preview for CSS-based effects (DOM tokens). Hides placeholder and applies selected effect.
function generate(){
  // if a three.js preset is active, we still clear placeholder; three scenes are started by their buttons
  try{ stopThree(); }catch(e){}
  if(!preview) return;
  preview.innerHTML = '';
  let text = (inputText && inputText.value) ? inputText.value : '';
  if(!text) text = 'Esempio';
  if(limitToggle && limitToggle.checked && maxChars && maxChars.value){
    const m = parseInt(maxChars.value) || 300;
    if(text.length > m) text = text.slice(0, m);
  }

  const cont = document.createElement('div');
  cont.className = 'kt-root';
  const effect = effectSelect ? effectSelect.value : 'rotate3d';
  cont.classList.add('kt-container', 'effect-' + effect);
  // CSS vars from controls
  const dur = durationInput && durationInput.value ? durationInput.value : 1;
  const inten = intensityInput && intensityInput.value ? intensityInput.value : 1;
  const easing = easingSelect && easingSelect.value ? easingSelect.value : 'ease-in-out';
  cont.style.setProperty('--kt-duration', dur + 's');
  cont.style.setProperty('--kt-intensity', inten);
  cont.style.setProperty('--kt-easing', easing);

  // Build tokenized lines preserving spaces/newlines
  const lines = String(text).split('\n');
  let idx = 0;
  lines.forEach((ln, li)=>{
    const word = document.createElement('div');
    word.className = 'kt-word';
    // split preserving whitespace
    const tokens = ln.split(/(\s+)/);
    tokens.forEach(tok=>{
      if(/\s+/.test(tok)){
        const sp = document.createElement('span'); sp.className = 'kt-char'; sp.dataset.space = '1'; sp.textContent = tok; sp.style.setProperty('--i', idx); idx++; word.appendChild(sp);
      } else {
        for(const ch of tok){ const el = document.createElement('span'); el.className='kt-char'; el.textContent = ch; el.style.setProperty('--i', idx); idx++; word.appendChild(el); }
      }
    });
    cont.appendChild(word);
    // preserve visual newline
    if(li < lines.length - 1){ const br = document.createElement('div'); br.style.height = '0.4em'; cont.appendChild(br); }
  });

  // apply selected font
  if(fontSelect && fontSelect.value) cont.style.fontFamily = fontSelect.value;

  preview.appendChild(cont);
}

function startThreeParticles(){
  stopThree();
  const THREE = window.THREE;
  const w = Math.max(400, preview.clientWidth), h = Math.max(240, preview.clientHeight);
  const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true }); renderer.setSize(w,h); renderer.setPixelRatio(window.devicePixelRatio||1);
  preview.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, w/h, 1, 2000); camera.position.z = Math.max(400, Math.min(900, h));

  // render text to canvas texture
  const text = (inputText && inputText.value) ? inputText.value.trim() : 'Esempio';
  const lines = text.split('\n').slice(0,20);
  const baseFont = Math.max(24, Math.min(120, Math.floor(w / Math.max(8, Math.max(...lines.map(l=>l.length||1))))));
  const ratio = window.devicePixelRatio || 1;
  const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d');
  ctx.font = `bold ${baseFont}px Arial`;
  let maxW = 0; lines.forEach(l=>{ maxW = Math.max(maxW, ctx.measureText(l).width); });
  const pad=20; canvas.width = Math.ceil((maxW+pad*2)*ratio); canvas.height = Math.ceil((lines.length*baseFont*1.1+pad*2)*ratio);
  ctx.scale(ratio,ratio); ctx.font = `bold ${baseFont}px Arial`; ctx.fillStyle='white'; ctx.textAlign='center'; ctx.textBaseline='middle';
  lines.forEach((ln,i)=> ctx.fillText(ln, (canvas.width/ratio)/2, pad + (i+0.5)*(baseFont*1.1)));
  const tex = new THREE.CanvasTexture(canvas); tex.needsUpdate=true;

  const geom = new THREE.PlaneGeometry(canvas.width/ratio, canvas.height/ratio, 64, 32);
  // displace vertices for animation
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent:true });
  const mesh = new THREE.Mesh(geom, mat); scene.add(mesh);
  // center and scale to fit
  const fitScale = Math.min((w*0.8)/(canvas.width/ratio), (h*0.8)/(canvas.height/ratio)); mesh.scale.set(fitScale, fitScale, 1);

  threeState = { renderer, scene, camera, animId:null };
  let last = performance.now();
  function anim(now){
    const dt = (now-last)*0.001*threeSpeed; last = now;
    if(!threePaused){
      // apply simple vertex displacement based on intensity slider for particles effect
      const intensity = parseFloat(intensityInput ? intensityInput.value : 1);
      const pos = geom.attributes.position;
      for(let i=0;i<pos.count;i++){
        const ix=i*3;
        pos.array[ix+2] = Math.sin(now*0.002 + i)*intensity*4;
      }
      pos.needsUpdate = true;
    }
    renderer.render(scene,camera);
    threeState.animId = requestAnimationFrame(anim);
  }
  threeState.animId = requestAnimationFrame(anim);
}

generateBtn.addEventListener('click', generate);
clearBtn.addEventListener('click', ()=>{inputText.value=''; preview.innerHTML = '<div class="placeholder">Anteprima: premi "Genera" per vedere l\'effetto qui.</div>'});

// keyboard: Ctrl+Enter to generate
document.addEventListener('keydown', (e)=>{
  if((e.ctrlKey||e.metaKey) && e.key === 'Enter') generate();
});

// update UI values
if(durationInput && durationVal){
  durationInput.addEventListener('input', ()=>{ durationVal.textContent = parseFloat(durationInput.value).toFixed(1) + 's'; });
}
if(intensityInput && intensityVal){
  intensityInput.addEventListener('input', ()=>{ intensityVal.textContent = parseFloat(intensityInput.value).toFixed(1); });

  // live update generated preview CSS vars and three.js speed
  durationInput.addEventListener('input', ()=>{
    const roots = document.querySelectorAll('.kt-root');
    roots.forEach(r=> r.style.setProperty('--kt-duration', parseFloat(durationInput.value).toFixed(1) + 's'));
    // also update durationVal
    if(durationVal) durationVal.textContent = parseFloat(durationInput.value).toFixed(1) + 's';
  });
  intensityInput.addEventListener('input', ()=>{
    const roots = document.querySelectorAll('.kt-root');
    roots.forEach(r=> r.style.setProperty('--kt-intensity', parseFloat(intensityInput.value)));
    if(intensityVal) intensityVal.textContent = parseFloat(intensityInput.value).toFixed(1);
    // update three.js animation speed when active
    try{ threeSpeed = parseFloat(intensityInput.value) || 1.0; }catch(e){}
  });
}

// populate presets from server
async function loadPresets(){
  try{
    const res = await fetch('/api/presets');
    const list = await res.json();
    const presetArea = document.getElementById('presets');
    if(presetArea){
    // preserve any three.js preset wrappers already added
    const preserved = Array.from(presetArea.querySelectorAll('.threejs-wrap'));
    presetArea.innerHTML = '';
    preserved.forEach(n=>presetArea.appendChild(n));
      list.forEach(p=>{
        const btn = document.createElement('div');
        btn.className = 'preset-thumb';
        btn.textContent = p.name;
        btn.addEventListener('click', ()=>{
            // remove placeholder immediately when a preset is clicked
            try{ if(preview) preview.innerHTML = ''; }catch(e){}
          // apply preset values to controls
          effectSelect.value = p.effect;
          durationInput.value = p.duration; durationVal.textContent = p.duration + 's';
          intensityInput.value = p.intensity; intensityVal.textContent = p.intensity;
          easingSelect.value = p.easing;
          document.getElementById('camPersp').value = p.perspective || 1000;
          document.getElementById('camRX').value = p.camRX || 0;
          document.getElementById('camRY').value = p.camRY || 0;
          // highlight using .active (clear siblings)
          Array.from(presetArea.children).forEach(ch=>ch.classList.remove('active'));
          btn.classList.add('active');
          // auto-generate preview after applying preset
          try{ generate(); }catch(e){ console.warn('generate failed', e); }
        });
        presetArea.appendChild(btn);
      });
    }
  }catch(e){ console.warn('Could not load presets', e); }
}

loadPresets();

// --- Three.js presets integration ---
let threeLoaded = false;
let threeScript = null;
let threeState = { renderer:null, scene:null, camera:null, animId:null };

function loadThree(callback){
  if(threeLoaded){ callback(); return; }
  threeScript = document.createElement('script');
  threeScript.src = 'https://unpkg.com/three@0.160.0/build/three.min.js';
  threeScript.onload = ()=>{ threeLoaded = true; callback(); };
  threeScript.onerror = ()=>{ console.warn('Could not load three.js'); };
  document.head.appendChild(threeScript);
}

function stopThree(){
  try{
    if(threeState.animId) cancelAnimationFrame(threeState.animId);
    if(threeState.renderer){ threeState.renderer.dispose(); if(threeState.renderer.domElement && threeState.renderer.domElement.parentNode) threeState.renderer.domElement.parentNode.removeChild(threeState.renderer.domElement); }
  }catch(e){console.warn(e)}
  threeState = { renderer:null, scene:null, camera:null, animId:null };
}

function startThreeParticles(){
  // SpaceType generator: render each visible character as a textured plane
  stopThree();
  const THREE = window.THREE;
  const w = Math.max(480, preview.clientWidth), h = Math.max(320, preview.clientHeight);
  const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true });
  renderer.setSize(w,h); renderer.setPixelRatio(window.devicePixelRatio||1);
  preview.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, w/h, 0.1, 5000);
  camera.position.z = Math.max(600, Math.min(1500, h));

  const text = (inputText && inputText.value) ? inputText.value.trim() : 'Esempio';
  const lines = text.split('\n').slice(0, 50);
  const baseFont = Math.max(18, Math.min(140, Math.floor(w / Math.max(6, Math.max(...lines.map(l=>l.length||1))))));
  const dpi = window.devicePixelRatio || 1;

  const group = new THREE.Group(); scene.add(group);
  const meshes = [];
  const gap = baseFont * 0.9;
  for(let yi=0; yi<lines.length; yi++){
    const ln = lines[yi];
    for(let xi=0; xi<ln.length; xi++){
      const ch = ln[xi];
      if(ch === ' ') continue; // skip spaces
      const cvs = document.createElement('canvas'); const ctx = cvs.getContext('2d');
      cvs.width = Math.ceil(baseFont * 1.4 * dpi);
      cvs.height = Math.ceil(baseFont * 1.4 * dpi);
      ctx.scale(dpi, dpi);
      ctx.clearRect(0,0,cvs.width, cvs.height);
      ctx.fillStyle = 'white';
      const fontFamily = (fontSelect && fontSelect.value) ? fontSelect.value.split(',')[0] : 'Arial';
      ctx.font = `bold ${baseFont}px ${fontFamily}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ch, cvs.width/(2*dpi), cvs.height/(2*dpi));
      const tex = new THREE.CanvasTexture(cvs); tex.needsUpdate = true;
      const geom = new THREE.PlaneGeometry(cvs.width/dpi, cvs.height/dpi);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
      const mesh = new THREE.Mesh(geom, mat);
      const x = (xi - ln.length/2) * gap;
      const y = -(yi - lines.length/2) * gap;
      mesh.position.set(x, y, (Math.random()-0.5)*40);
      mesh.userData.base = mesh.position.clone();
      group.add(mesh);
      meshes.push(mesh);
    }
  }

  // fit to preview
  const bbox = new THREE.Box3().setFromObject(group);
  const boxSize = bbox.getSize(new THREE.Vector3());
  const fitScale = Math.min((w*0.75)/Math.max(1, boxSize.x), (h*0.75)/Math.max(1, boxSize.y));
  group.scale.set(fitScale, fitScale, fitScale);

  threeState = { renderer, scene, camera, animId: null };
  let last = performance.now();
  function anim(now){
    const dt = (now - last) * 0.001; last = now;
    if(!threePaused){
      const intensity = parseFloat(intensityInput ? intensityInput.value : 1);
      const speed = 1 / (parseFloat(durationInput ? durationInput.value : 1) || 1);
      for(let i=0;i<meshes.length;i++){
        const m = meshes[i];
        const t = now*0.001*speed + i*0.02;
        const amp = 20 * Math.min(3, intensity);
        m.position.z = m.userData.base.z + Math.sin(t) * amp;
        m.rotation.x = Math.sin(t*1.1) * 0.15 * intensity;
        m.rotation.y = Math.cos(t*0.9) * 0.15 * intensity;
      }
    }
    renderer.render(scene, camera);
    threeState.animId = requestAnimationFrame(anim);
  }
  threeState.animId = requestAnimationFrame(anim);
}

function startThreeWave(){
  stopThree();
  const THREE = window.THREE;
  const w = Math.max(480, preview.clientWidth), h = Math.max(320, preview.clientHeight);
  const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true }); renderer.setSize(w,h); renderer.setPixelRatio(window.devicePixelRatio||1);
  preview.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, w/h, 0.1, 2000); camera.position.z = 600;

  // textured plane with ripple driven by mouse
  const text = (inputText && inputText.value) ? inputText.value.trim() : 'Esempio';
  const lines = text.split('\n').slice(0,20);
  const baseFont = Math.max(24, Math.min(120, Math.floor(w / Math.max(8, Math.max(...lines.map(l=>l.length||1))))));
  const ratio = window.devicePixelRatio || 1;
  const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d'); ctx.font = `bold ${baseFont}px Arial`;
  let maxW=0; lines.forEach(l=>{ maxW = Math.max(maxW, ctx.measureText(l).width); }); const pad=20; canvas.width = Math.ceil((maxW+pad*2)*ratio); canvas.height = Math.ceil((lines.length*baseFont*1.1+pad*2)*ratio);
  ctx.scale(ratio,ratio); ctx.font = `bold ${baseFont}px Arial`; ctx.fillStyle='white'; ctx.textAlign='center'; ctx.textBaseline='middle'; lines.forEach((ln,i)=> ctx.fillText(ln, (canvas.width/ratio)/2, pad + (i+0.5)*(baseFont*1.1)));
  const tex = new THREE.CanvasTexture(canvas); tex.needsUpdate=true;
  const geom = new THREE.PlaneGeometry(canvas.width/ratio, canvas.height/ratio, 128, 64);
  const mat = new THREE.MeshBasicMaterial({ map:tex, transparent:true });
  const mesh = new THREE.Mesh(geom, mat); scene.add(mesh);
  mesh.scale.set(Math.min((w*0.8)/(canvas.width/ratio), (h*0.8)/(canvas.height/ratio)), Math.min((w*0.8)/(canvas.width/ratio), (h*0.8)/(canvas.height/ratio)), 1);
  threeState = { renderer, scene, camera, animId:null };
  let last = performance.now();
  const mouse = {x:0,y:0}; window.addEventListener('mousemove', (e)=>{ const r=renderer.domElement.getBoundingClientRect(); mouse.x = (e.clientX-r.left-r.width/2); mouse.y = (e.clientY-r.top-r.height/2); });
  function anim(now){ const dt=(now-last)*0.001*threeSpeed; last=now; if(!threePaused){ const intensity = parseFloat(intensityInput?intensityInput.value:1); const pos=geom.attributes.position; for(let i=0;i<pos.count;i++){ const ix=i*3; const vx = pos.array[ix], vy=pos.array[ix+1]; pos.array[ix+2] = Math.sin((vx+now*0.002)*0.01*intensity + (mouse.x*0.002))*6*intensity; } pos.needsUpdate=true; } renderer.render(scene,camera); threeState.animId=requestAnimationFrame(anim); } threeState.animId=requestAnimationFrame(anim);
}

function startThreeIcosa(){
  stopThree();
  const THREE = window.THREE;
  const w = Math.max(480, preview.clientWidth), h = Math.max(320, preview.clientHeight);
  const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true }); renderer.setSize(w,h); renderer.setPixelRatio(window.devicePixelRatio||1);
  preview.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, w/h, 0.1, 2000); camera.position.z = 700;

  // textured plane with subtle flow displacement driven by intensity
  const text = (inputText && inputText.value) ? inputText.value.trim() : 'Esempio';
  const lines = text.split('\n').slice(0,20);
  const baseFont = Math.max(24, Math.min(120, Math.floor(w / Math.max(8, Math.max(...lines.map(l=>l.length||1))))));
  const ratio = window.devicePixelRatio || 1;
  const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d'); ctx.font = `bold ${baseFont}px Arial`;
  let maxW=0; lines.forEach(l=>{ maxW = Math.max(maxW, ctx.measureText(l).width); }); const pad=20; canvas.width = Math.ceil((maxW+pad*2)*ratio); canvas.height = Math.ceil((lines.length*baseFont*1.1+pad*2)*ratio);
  ctx.scale(ratio,ratio); ctx.font = `bold ${baseFont}px Arial`; ctx.fillStyle='white'; ctx.textAlign='center'; ctx.textBaseline='middle'; lines.forEach((ln,i)=> ctx.fillText(ln, (canvas.width/ratio)/2, pad + (i+0.5)*(baseFont*1.1)));
  const tex = new THREE.CanvasTexture(canvas); tex.needsUpdate=true;
  const geom = new THREE.PlaneGeometry(canvas.width/ratio, canvas.height/ratio, 128, 64);
  const mat = new THREE.MeshBasicMaterial({ map:tex, transparent:true });
  const mesh = new THREE.Mesh(geom, mat); scene.add(mesh);
  mesh.scale.set(Math.min((w*0.8)/(canvas.width/ratio), (h*0.8)/(canvas.height/ratio)), Math.min((w*0.8)/(canvas.width/ratio), (h*0.8)/(canvas.height/ratio)), 1);
  threeState = { renderer, scene, camera, animId:null };
  let last = performance.now();
  function anim(now){ const dt=(now-last)*0.001*threeSpeed; last=now; if(!threePaused){ const intensity=parseFloat(intensityInput?intensityInput.value:1); const pos=geom.attributes.position; for(let i=0;i<pos.count;i++){ const ix=i*3; pos.array[ix+2] = Math.sin((i+now*0.001)*0.01*intensity)*8; } pos.needsUpdate=true; } renderer.render(scene,camera); threeState.animId=requestAnimationFrame(anim); }
  threeState.animId=requestAnimationFrame(anim);
}

// create threejs preset buttons in UI
function addThreePresets(){
  const presetArea = document.getElementById('presets');
  if(!presetArea) return;
  const names = [ ['Three Particles', startThreeParticles], ['Three Wave', startThreeWave], ['Three Icosa', startThreeIcosa] ];
  names.forEach(n=>{
    const bwrap = document.createElement('div'); bwrap.className='threejs-wrap'; bwrap.style.display='flex'; bwrap.style.flexDirection='column'; bwrap.style.alignItems='stretch'; bwrap.style.gap='6px';
    const b = document.createElement('div'); b.className='preset-thumb threejs-preset'; b.textContent = n[0];
    b.addEventListener('click', ()=>{
  // clear placeholder and any DOM preview
  try{ if(preview) preview.innerHTML = ''; }catch(e){}
  Array.from(presetArea.children).forEach(ch=>{ ch.classList.remove('active'); });
  b.classList.add('active');
  loadThree(()=>{ n[1](); });
    });
    bwrap.appendChild(b);
    presetArea.appendChild(bwrap);
  });
}

addThreePresets();

// preload three.js to reduce latency
loadThree(()=>{ console.log('three preloaded'); });

// small HUD for three controls (pause/resume, speed)
const hud = document.createElement('div'); hud.id='threeHUD'; hud.style.position='absolute'; hud.style.right='16px'; hud.style.top='16px'; hud.style.zIndex='1200'; hud.style.display='none'; hud.style.gap='8px'; hud.style.alignItems='center';
const pauseBtn = document.createElement('button'); pauseBtn.textContent='Pause'; pauseBtn.style.padding='6px 8px';
const speedInput = document.createElement('input'); speedInput.type='range'; speedInput.min='0.1'; speedInput.max='3'; speedInput.step='0.1'; speedInput.value='1'; speedInput.style.width='100px';
hud.appendChild(pauseBtn); hud.appendChild(speedInput);
preview.appendChild(hud);

let threePaused = false; let threeSpeed = 1.0;
pauseBtn.addEventListener('click', ()=>{
  threePaused = !threePaused; pauseBtn.textContent = threePaused ? 'Resume' : 'Pause';
  if(threePaused && threeState.animId) cancelAnimationFrame(threeState.animId);
  else if(!threePaused && threeState.renderer){ /* resume by restarting the scene's anim loop if necessary */ }
});
speedInput.addEventListener('input', ()=>{ threeSpeed = parseFloat(speedInput.value||1); });

// when starting any three scene, show HUD; when stopping, hide it
const _origStartThreeParticles = startThreeParticles;
startThreeParticles = function(){ hud.style.display='flex'; _origStartThreeParticles(); };
const _origStartThreeWave = startThreeWave;
startThreeWave = function(){ hud.style.display='flex'; _origStartThreeWave(); };
const _origStartThreeIcosa = startThreeIcosa;
startThreeIcosa = function(){ hud.style.display='flex'; _origStartThreeIcosa(); };

// when stopping three, hide HUD
const _origStopThree = stopThree;
stopThree = function(){ try{ hud.style.display='none'; }catch(e){}; _origStopThree(); };

// load songs list and wire buttons
async function loadSongs(){
  try{
    const res = await fetch('/api/songs');
    const list = await res.json();
    if(songsList){
      songsList.innerHTML = '';
      list.forEach(s=>{
        const btn = document.createElement('div');
        btn.className = 'preset-thumb';
        btn.textContent = s.title;
        btn.addEventListener('click', async ()=>{
          // load full song into editor and preview
          const r = await fetch('/api/song/'+s.id);
          const data = await r.json();
          if(data){
            inputText.value = data.content || '';
            const st = document.getElementById('songTitle');
            const sc = document.getElementById('songContent');
            const saveBtn = document.getElementById('saveSong');
            if(st) st.value = data.title || '';
            if(sc) sc.value = data.content || '';
            if(saveBtn) saveBtn.dataset.id = data.id;
            // set active styling for the clicked song and clear siblings
            if(songsList){ Array.from(songsList.children).forEach(ch=>ch.classList.remove('active')); btn.classList.add('active'); }
            // auto-generate preview after loading song (skip if this was triggered from the text area itself)
            try{ generate(); }catch(e){ console.warn('generate failed', e); }
          }
        });
        songsList.appendChild(btn);
      });
    }
  }catch(e){ console.warn('Could not load songs', e); }
}

loadSongs();

// --- song editor wiring: Salva / Nuovo ---
const songTitle = document.getElementById('songTitle');
const songContent = document.getElementById('songContent');
const saveSongBtn = document.getElementById('saveSong');
const newSongBtn = document.getElementById('newSong');

async function saveSong(){
  if(!saveSongBtn) return;
  const id = saveSongBtn.dataset.id ? parseInt(saveSongBtn.dataset.id) : null;
  const title = songTitle ? songTitle.value.trim() : '';
  const content = songContent ? songContent.value : '';
  if(!title){ alert('Inserisci un titolo per la canzone'); return; }
  try{
    const res = await fetch('/api/song', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({id, title, content})
    });
    const data = await res.json();
    if(data && data.ok){
      saveSongBtn.dataset.id = data.id;
      await loadSongs();
      console.log('Song saved', data.id);
    } else {
      console.warn('Failed saving song', data);
      alert('Errore salvataggio canzone');
    }
  }catch(e){ console.error(e); alert('Errore salvataggio'); }
}

if(saveSongBtn) saveSongBtn.addEventListener('click', saveSong);
if(newSongBtn) newSongBtn.addEventListener('click', ()=>{
  if(songTitle) songTitle.value = '';
  if(songContent) songContent.value = '';
  if(saveSongBtn) delete saveSongBtn.dataset.id;
});

// tabs
document.querySelectorAll('.tab').forEach(tab=>{
  tab.addEventListener('click', ()=>{
    document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
    tab.classList.add('active');
    document.querySelectorAll('.tab-content').forEach(tc=>tc.classList.add('hidden'));
    document.getElementById(tab.dataset.tab).classList.remove('hidden');
  });
});

// font selector: apply font family when generating
if(fontSelect){
  fontSelect.addEventListener('change', ()=>{
    // preview font will be applied on next generate
  });
}
