// Glossary: highlights technical terms; tap one → plain-English definition + "Ask Claude" (opens claude.ai with a prefilled prompt).
(function(){
const T=[
// [display name, regex source (case-insensitive), short definition]
['Seeded hash function','seeded hash(?: functions?)?','A function that takes numbers (like a pixel\'s x, y) plus a seed and scrambles them into a random-looking value. The same inputs always give the same output, so you get "random" detail that\'s repeatable and needs no stored data. Change the seed and you get a whole new variation.'],
['Seed','seed(?:ed|s)?','A starting number for a random generator. Same seed → exactly the same "random" result every time, which is how one number can describe a whole dungeon.'],
['Hash function','hash(?: functions?)?','A function that scrambles input numbers into a random-looking output. Same input always gives the same output, so you get repeatable randomness without storing anything.'],
['Random generator (PRNG)','mulberry32|PRNG|(?:fast )?random (?:number )?generator','A tiny formula that spits out a long stream of random-looking numbers from a seed. Not truly random, but repeatable, which is what games want.'],
['Procedural generation','procedural(?:ly)?(?: generation)?','Making content (textures, levels, sounds) with code and rules instead of drawing or recording it by hand.'],
['Value noise','value noise','Random values on a grid, smoothly blended between grid points. It looks like soft blurry blobs and is the simplest building block for natural textures.'],
['fBm (fractal noise)','fBm|fractal (?:Brownian motion|noise)|layered noise','Several layers of noise stacked: each layer is twice as detailed and half as strong. It gives clouds, dirt, rust and terrain.'],
['Octaves','octaves?','How many layers of noise fBm stacks. More octaves add finer detail on top.'],
['Voronoi / Worley noise','Voronoi(?: ?/ ?Worley)?(?: noise)?|Worley(?: noise)?','Scatter random points; each pixel finds its nearest point. You get cells, which make stones, scales, cracks and crystals.'],
['Seamless tiling','tiles? seamlessly|seamless(?:ly)?|tileable|tiling','A texture whose left/right and top/bottom edges match, so you can repeat it forever without visible seams.'],
['Albedo','albedo','The base color of a surface with no lighting or shadows baked in.'],
['Height map','height ?map|heightmap','A grayscale image where brightness means "how raised" each point is. Used to compute bumps.'],
['Normal map','normal ?maps?','An image whose RGB colors encode which way each pixel of a surface faces. It fakes bumpy detail on a flat surface so lighting reacts to it.'],
['Roughness / metalness','roughness|metalness','Material properties: roughness = how blurry vs. mirror-like reflections are; metalness = whether it reflects like metal.'],
['ORM map','ORM(?: map)?','One texture that packs Occlusion, Roughness and Metalness into its R, G and B channels to save memory.'],
['Emissive','emissive(?: (?:glow )?map)?','Parts of a material that glow by themselves (lava cracks, runes, screens) regardless of lighting.'],
['Baking','bak(?:e|es|ed|ing)','Computing something once ahead of time (like generating a texture) and storing the result, so it\'s fast to use later.'],
['PBR','PBR(?:-style)?|physically based','Physically Based Rendering: lighting math that imitates how real materials reflect light, using albedo, roughness and metalness.'],
['Shader','shaders?','A small program that runs on the graphics card (GPU) for every vertex or pixel. It decides shapes and colors.'],
['Vertex shader','vertex shader','The shader that positions each corner (vertex) of a 3D model on screen. It can also move vertices to animate, like waving banners.'],
['Fragment shader','fragment shader|pixel shader','The shader that decides the final color of every pixel.'],
['WebGL2','WebGL2?','The browser\'s built-in API for talking to the graphics card to draw 3D.'],
['Renderer','renderer','The code that turns a 3D scene (models, lights, camera) into the 2D image on your screen.'],
['Framebuffer','framebuffers?|render targets?','An off-screen image you can draw into. Used to render at low resolution or apply effects before showing it.'],
['Draw call','draw calls?','One "please draw this" command sent to the GPU. Each one has overhead, so fewer = faster.'],
['Batching','batch(?:ing|ed)|merged into one (?:big )?mesh','Merging many objects that share a material into one mesh so they draw in a single draw call.'],
['Instancing','instanc(?:ing|ed)|drawArraysInstanced','Drawing the same mesh many times in one call, each copy with its own position/rotation/color.'],
['Mesh','mesh(?:es)?','A 3D shape made of triangles (vertices + faces).'],
['Primitive shapes','primitives?(?: shapes)?','Basic shapes made in code (box, cylinder, sphere, cone, torus) that get combined into bigger props.'],
['Lathe','lathe','Making a 3D shape by spinning a 2D outline around an axis, like a pottery wheel. Good for vases, bowls and pillars.'],
['Torus','tor(?:us|i)','A donut shape.'],
['Uniform','uniforms?','A value passed from JavaScript to a shader that stays the same for a whole draw (like time or light position).'],
['Point light','point lights?','A light that shines in all directions from one point, like a lantern or candle.'],
['Spotlight','spot ?lights?','A light that shines in a cone in one direction, like a flashlight.'],
['Directional light','directional light','A light from infinitely far away with parallel rays, like the sun or moon.'],
['Shadow map','shadow maps?','A depth image rendered from the light\'s point of view. The main shader checks it to know whether a pixel is hidden from the light (in shadow).'],
['Depth cubemap','depth cubemap|cubemap','Six images arranged as a cube around a point. For a point light it stores the distance to the nearest surface in every direction, giving omnidirectional shadows.'],
['Omnidirectional shadows','omnidirectional shadows?','Shadows cast in every direction around a point light, not just one way.'],
['Ambient occlusion','ambient occlusion|\\bAO\\b','Darkening in creases, corners and cracks where light has a hard time reaching. It adds a lot of depth.'],
['Post-processing','post-process(?:ing)?(?: shader| chain)?','Effects applied to the finished 2D image after the 3D scene is drawn: bloom, color grading, dithering and so on.'],
['HDR','HDR','High Dynamic Range: colors brighter than "white" are allowed while rendering, so bright lights can glow and bloom correctly.'],
['Bloom','bloom','The soft glow that bleeds around bright lights.'],
['Tone mapping (ACES)','ACES(?: tonemap(?:ping)?)?|tone ?map(?:ping)?','Squeezing very bright HDR colors into the screen\'s normal range in a pleasing, film-like way. ACES is a popular curve.'],
['Color grading','colou?r grad(?:e|ing)','Shifting colors for mood. Here shadows are pushed blue and highlights warm, like in film.'],
['Vignette','vignette','Darkening toward the screen edges to pull your eye to the center.'],
['Film grain','film grain|grain','A subtle random noise over the image, like old film. It hides banding and adds texture.'],
['Gamma','gamma','A brightness curve that converts the math\'s linear light values into what screens and eyes expect.'],
['Posterize','posteriz(?:e|ed|ing|ation)','Reducing the number of color steps (e.g. 28 per channel), which creates visible bands. A retro look.'],
['Dithering (Bayer)','(?:8×8 )?Bayer(?: matrix| dither)?|dither(?:ing|ed)?','Hiding color banding by adding a fixed pattern of tiny offsets before rounding colors. The Bayer matrix is a classic ordered pattern with a crunchy retro feel.'],
['Nearest-neighbour upscaling','nearest[- ]neighbou?r|image-rendering: ?pixelated|pixelated','Scaling an image up without smoothing, so each low-res pixel becomes a crisp square block.'],
['Minify','minif(?:y|ied|ies)','Shrinking code by removing spaces and renaming variables to tiny names. Same behavior, fewer bytes.'],
['Deflate compression','deflate(?:-compresses| compression)?|gzip(?:ped)?','The standard compression used by .zip and gzip. It finds repeated patterns and stores them compactly.'],
['Base64 / base-91 encoding','base-?64|base-?91(?: style)?(?: encoding)?','Turning raw bytes into normal printable characters so binary data can live inside a text file like HTML.'],
['DecompressionStream','DecompressionStream','A browser built-in that unzips deflate/gzip data. No library needed.'],
['Generator function','generator functions?|function\\*','A function that can pause with yield and resume later. Used to split heavy work across frames so the page doesn\'t freeze.'],
['yield','yield','The keyword that pauses a generator function and hands control back until it\'s resumed.'],
['requestAnimationFrame','requestAnimationFrame','The browser function that calls your code right before each screen refresh, about 60 times a second. It\'s the heartbeat of the game loop.'],
['Render loop / game loop','render loop|game loop','Code that runs every frame: read input → update the game → draw the frame → repeat.'],
['Web Audio API','Web Audio(?: API)?','The browser\'s built-in sound engine for generating, filtering and mixing audio in real time.'],
['Oscillator','oscillators?','A sound source that produces a repeating wave (sine, square, sawtooth, triangle) at a given pitch.'],
['Sawtooth / square wave','sawtooth(?: waves?)?|square[- ]wave','Basic wave shapes. Sawtooth sounds buzzy and rich, square sounds hollow and retro, sine sounds pure.'],
['Detune','detuned?','Setting two sounds slightly off-pitch from each other. They slowly beat against each other and the sound "breathes".'],
['Low-pass filter','low-?pass(?: filter)?|band-?pass','A filter that removes high frequencies (low-pass) or keeps only a band (band-pass), making sounds darker or thinner.'],
['LFO','LFO','Low-Frequency Oscillator: a very slow wave used to automatically move a setting (like filter cutoff) over time.'],
['Envelope','(?:pitch )?envelope','How a sound changes over time: how fast it starts (attack) and fades (decay). A pitch envelope sweeps the pitch.'],
['Transient','transient','The sharp first few milliseconds of a sound (the "click" of a hit). It makes sounds feel punchy.'],
['Reverb / impulse response','reverb|impulse response','Reverb simulates a room\'s echoes. An impulse response is a recording (or here, a generated noise tail) of how a room echoes, applied with a ConvolverNode.'],
['ConvolverNode','ConvolverNodes?|convol(?:ver|ution)','The Web Audio node that applies an impulse response to a sound to make reverb.'],
['Hit-stop','hit-?stop','Freezing the game for a few milliseconds when a hit lands. It makes impacts feel heavy.'],
['Invincibility frames','invincibility(?: frames)?|i-frames','A short window (e.g. during a dash) where the player can\'t be hurt.'],
['Game feel','game feel','The moment-to-moment "juice" of controls and feedback (responsiveness, shake, sounds, pauses) that makes a game feel good.'],
['Orbit camera','orbit(?: camera)?','A camera that circles around a target as you drag the mouse.'],
];
const SKIP=new Set(['A','BUTTON','SCRIPT','STYLE','CODE','CANVAS','INPUT','LABEL','TEXTAREA','H1','H2','H3','H4','SELECT','IFRAME','SVG','KBD']);
const SKIPCLS=['gl-t','meta','who','steps','chips','tabs','top','lbl','ctl','stat','pipe','pn','keys','gl-pop','gl-drawer','card','copy','headnav','toc','cta','try'];
const parts=T.map((t,i)=>`(?<g${i}>${t[1]})`);
const RX=new RegExp(`(?<![\\w-])(?:${parts.join('|')})(?![\\w-])`,'gi');
function claudeURL(term,ctx){
 let q=`I'm an artist learning game development (beginner at JavaScript). I'm reading a breakdown of a browser game where every texture, model, sound and level is generated by code. Please explain "${term}" in simple terms:\n1. What it is, with an everyday analogy\n2. Why game devs use it\n3. A tiny JavaScript example I can paste into the browser console to see it working`;
 if(ctx)q+=`\n\nHere's where I saw it: "${ctx}"`;
 return 'https://claude.ai/new?q='+encodeURIComponent(q);
}
function skipEl(el){for(let e=el;e&&e!==document.body;e=e.parentElement){if(SKIP.has(e.tagName)&&!(e.tagName==='PRE'))return true;if(e.tagName==='PRE'&&!e.classList.contains('p'))return true;if(e.classList&&SKIPCLS.some(c=>e.classList.contains(c)))return true}return false}
// scan(root, seen): wrap the first occurrence of each term inside root (seen = Set shared across a section)
function scan(root,seen=new Set()){
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeValue.trim()&&!skipEl(n.parentElement)?1:2});
 const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
 for(const n of nodes){
  const s=n.nodeValue;RX.lastIndex=0;let m,last=0,frag=null;
  while((m=RX.exec(s))){
   const gi=+Object.keys(m.groups).find(k=>m.groups[k]!==undefined).slice(1);
   if(seen.has(gi))continue;seen.add(gi);
   frag=frag||document.createDocumentFragment();
   frag.appendChild(document.createTextNode(s.slice(last,m.index)));
   const sp=document.createElement('span');sp.className='gl-t';sp.dataset.g=gi;sp.textContent=m[0];sp.tabIndex=0;sp.setAttribute('role','button');
   frag.appendChild(sp);last=m.index+m[0].length;
  }
  if(frag){frag.appendChild(document.createTextNode(s.slice(last)));n.parentNode.replaceChild(frag,n)}
 }
}
function context(el){
 const blk=el.closest('p,li,pre,blockquote,td,.note,.callout')||el.parentElement;
 let t=(blk.textContent||'').replace(/\s+/g,' ').replace(/\bcopy(ied ✓)?$/,'').trim();
 const i=t.indexOf(el.textContent);if(t.length>220){const a=Math.max(0,i-100);t=(a?'…':'')+t.slice(a,a+220)+'…'}return t;
}
let pop=null;
function close(){if(pop){pop.remove();pop=null}}
function open(el){
 close();const t=T[+el.dataset.g];
 pop=document.createElement('div');pop.className='gl-pop';
 pop.innerHTML=`<div class="gl-h"><b></b><button class="gl-x" aria-label="close">✕</button></div><p></p><a class="gl-ask" target="_blank" rel="noopener">✳ Ask Claude to explain it ↗</a><small>Opens claude.ai in a new tab with the question filled in, including the sentence where you saw this word.</small>`;
 pop.querySelector('b').textContent=t[0];pop.querySelector('p').textContent=t[2];
 pop.querySelector('.gl-ask').href=claudeURL(t[0],context(el));
 pop.querySelector('.gl-x').onclick=close;
 document.body.appendChild(pop);
 if(innerWidth>620){const r=el.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight;
  let x=Math.min(Math.max(10,r.left+r.width/2-pw/2),innerWidth-pw-10),y=r.bottom+8;if(y+ph>innerHeight-10)y=r.top-ph-8;
  pop.style.left=x+'px';pop.style.top=Math.max(60,y)+'px'}
}
document.addEventListener('click',e=>{const t=e.target.closest('.gl-t');if(t){e.preventDefault();open(t);return}if(pop&&!e.target.closest('.gl-pop'))close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();drawer&&drawer.classList.remove('on')}if(e.key==='Enter'&&document.activeElement.classList.contains('gl-t'))open(document.activeElement)});
addEventListener('scroll',()=>{if(pop&&innerWidth>620)close()},{passive:true});
// glossary drawer: every term in one list
let drawer=null;
function buildDrawer(){
 const b=document.createElement('button');b.className='gl-fab';b.innerHTML='📚 <span>Terms</span>';document.body.appendChild(b);
 drawer=document.createElement('div');drawer.className='gl-drawer';
 drawer.innerHTML=`<div class="gl-dh"><b>📚 Glossary</b><input placeholder="search terms…"><button class="gl-x">✕</button></div><div class="gl-list"></div>`;
 const list=drawer.querySelector('.gl-list'),inp=drawer.querySelector('input');
 const render=()=>{const q=inp.value.toLowerCase();list.innerHTML='';T.map((t,i)=>[t,i]).sort((a,b)=>a[0][0].localeCompare(b[0][0])).forEach(([t])=>{if(q&&!(t[0]+' '+t[2]).toLowerCase().includes(q))return;
  const d=document.createElement('div');d.className='gl-item';d.innerHTML='<b></b><p></p><a target="_blank" rel="noopener">✳ Ask Claude ↗</a>';d.querySelector('b').textContent=t[0];d.querySelector('p').textContent=t[2];d.querySelector('a').href=claudeURL(t[0]);list.appendChild(d)})};
 inp.oninput=render;render();
 b.onclick=()=>{drawer.classList.add('on');close()};drawer.querySelector('.gl-x').onclick=()=>drawer.classList.remove('on');
 document.body.appendChild(drawer);
}
window.Glossary={scan,count:T.length};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',buildDrawer);else buildDrawer();
})();
