(function(){
var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---- SOUND ----
   To use your own sounds, upload short files named m.wav, i.wav, l.wav, k.wav, button.wav
   next to index.html. Any file that exists replaces the built-in sound. */
var ac, samples = {};
['m','i','l','k','button'].forEach(function(n){
  fetch(n + '.wav').then(function(r){ return r.ok ? r.arrayBuffer() : null; })
    .then(function(b){ if(b) samples[n] = b; }).catch(function(){});
});
function note(a, freq, len, type, vol, drive){
  var o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if(drive){
    o.frequency.exponentialRampToValueAtTime(freq/2, t+len);
    var s = a.createWaveShaper(), c = new Float32Array(256);
    for(var i=0;i<256;i++){ c[i] = Math.tanh((i/128-1)*8); }
    s.curve = c; o.connect(s); s.connect(g);
  } else o.connect(g);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t+len);
  g.connect(a.destination); o.start(t); o.stop(t+len);
}
var NOTES = {m:523.25, i:659.25, l:783.99, k:987.77};
function play(name){
  var rate = 1; if(name === 'presave'){ name = 'pre'; rate = 2; }   /* presave = the button sound, one octave up */
  var A = window.AudioContext || window.webkitAudioContext; if(!A) return;
  ac = ac || new A(); ac.resume();
  var key = name === 'pre' ? 'button' : name;
  if(samples[key]){
    ac.decodeAudioData(samples[key].slice(0), function(buf){ var s = ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.connect(ac.destination); s.start(); });
  } else if(name === 'button') note(ac, 110, .7, 'sine', .18, true);
  else if(name === 'pre') note(ac, 220, .7, 'sine', .18, true);
  else note(ac, NOTES[name], .5, 'triangle', .25);
}
['m','i','l','k'].forEach(function(n, idx){
  var btn = document.querySelectorAll('h1 button')[idx];
  btn.addEventListener('click', function(){
    play(n);
    btn.classList.remove('boing'); void btn.offsetWidth; btn.classList.add('boing');
  });
});
document.getElementById('go').addEventListener('click', function(){ play('button'); });
document.getElementById('presave').addEventListener('click', function(){ play('presave'); });

var pre = document.getElementById('presave');
if(pre.getAttribute('href').indexOf('PASTE_') !== 0) pre.hidden = false;

/* ---- the logo on the seam: spins with scroll, two-tone, ---- */
(function(){
var wrap = document.getElementById('seam'), c = document.getElementById('spin'), g = c.getContext('2d');
var W, H, L, angle = 0, flips = 0, t = 0, seen = true, ready = false;
var img = new Image(), dark, light;
function tint(color){
  var o = document.createElement('canvas'); o.width = img.width; o.height = img.height;
  var q = o.getContext('2d'); q.drawImage(img,0,0); q.globalCompositeOperation = 'source-in';
  q.fillStyle = color; q.fillRect(0,0,o.width,o.height); return o;
}
function size(){
  var d = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight;
  L = document.getElementById('flip').offsetWidth; c.width = W*d; c.height = H*d; g.setTransform(d,0,0,d,0,0);
}
function seam(x){ return H/2 + Math.sin(x*.018 + t)*9 + Math.sin(x*.043 - t*1.7)*6; }
function side(top){
  var p = new Path2D(); p.moveTo(0, top ? 0 : H);
  for(var x=0;x<=W+8;x+=8) p.lineTo(x, seam(x));
  p.lineTo(W, top ? 0 : H); p.closePath(); return p;
}
function band(color, y){
  g.beginPath(); g.moveTo(0,y);
  for(var x=0;x<=W+8;x+=8) g.lineTo(x, seam(x));
  g.lineTo(W,y); g.fillStyle = color; g.fill();
}
function frame(){
  requestAnimationFrame(frame);
  if(!ready || !seen) return;
  t += still ? 0 : .025;
  var p = Math.max(0, Math.min(1, 1 - wrap.getBoundingClientRect().top / innerHeight));
  var goal = still ? 0 : p*Math.PI + flips*Math.PI;
  var step = (goal - angle)*.1; angle += step;
  var lh = L*img.height/img.width, cos = Math.cos(angle), sin = Math.sin(angle);
  g.clearRect(0,0,W,H);
  band('#F4F0E6', H/2 - 24); band('#140B1F', H/2 + 24);
  [[true,'#140B1F','#140B1F',dark],[false,'#B9A2FF','#F4F0E6',light]].forEach(function(s){
    g.save(); g.clip(side(s[0]));
    g.translate(W/2,H/2); g.rotate(angle); g.drawImage(s[3], -L/2, -lh/2, L, lh);
    g.restore();
  });
}
img.onload = function(){ dark = tint('#140B1F'); light = tint('#F4F0E6'); size(); ready = true; };
img.src = window.LOGO_SRC || 'logo.png';
addEventListener('resize', function(){ if(ready) size(); });

/* ---- sticker help page: logo spins, page wipes open from the logo ---- */
var help = document.getElementById('help'), vid = document.getElementById('vid'), hint = document.getElementById('helphint');
var helpOn = false, isOpen = false, pushed = false, root = document.documentElement;
var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function origin(){
  var r = document.getElementById('seam').getBoundingClientRect();
  return [innerWidth/2, Math.max(0, Math.min(innerHeight, r.top))];
}
function wipe(o, open, done){
  var R = Math.hypot(Math.max(o[0], innerWidth-o[0]), Math.max(o[1], innerHeight-o[1])) + 20;
  var from = 'circle(0px at '+o[0]+'px '+o[1]+'px)', to = 'circle('+R+'px at '+o[0]+'px '+o[1]+'px)';
  if(calm || !help.animate){ done(); return; }
  var a = help.animate([{clipPath: open ? from : to},{clipPath: open ? to : from}], {duration: 850, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'both'});
  a.onfinish = function(){ a.cancel(); done(); };
}
function showHelp(animated){
  if(isOpen) return; isOpen = true;
  if(!vid.getAttribute('src')){ vid.poster = 'stickers.jpg'; vid.src = 'stickers.mp4'; vid.load(); }
  var o = origin();
  root.classList.add('helping'); help.classList.add('open'); help.setAttribute('aria-hidden','false'); help.scrollTop = 0;
  if(animated){
    flips += 2;
    help.style.visibility = 'hidden';
    setTimeout(function(){ help.style.visibility = ''; wipe(o, true, function(){ document.getElementById('back').focus({preventScroll:true}); }); }, calm ? 0 : 380);
  }
}
function hideHelp(){
  if(!isOpen) return; isOpen = false; vid.pause();
  var o = origin();
  wipe(o, false, function(){ help.classList.remove('open'); help.setAttribute('aria-hidden','true'); root.classList.remove('helping'); });
  if(!calm){ help.classList.add('open'); setTimeout(function(){ flips -= 2; }, 300); }
}
function openHelp(){
  if(isOpen) return;
  history.pushState({help:1}, '', '#stickers'); pushed = true; showHelp(true);
}
function closeHelp(){
  if(!isOpen) return;
  if(pushed){ history.back(); } else { history.replaceState(null, '', location.pathname + location.search); hideHelp(); }
}
addEventListener('popstate', function(){
  if(location.hash === '#stickers' && helpOn && !isOpen) showHelp(false);
  else if(location.hash !== '#stickers' && isOpen){ pushed = false; hideHelp(); }
});
addEventListener('keydown', function(e){ if(e.key === 'Escape') closeHelp(); });
document.getElementById('back').addEventListener('click', closeHelp);
document.getElementById('flip').addEventListener('click', function(){ if(helpOn) openHelp(); else flips++; });
hint.addEventListener('click', openHelp);
/* only switch the help on once stickers.mp4 actually exists on the site */
fetch('stickers.mp4', {method:'HEAD'}).then(function(r){
  if(!r.ok) return;
  helpOn = true; hint.hidden = false;
  if(location.hash === '#stickers') showHelp(false);
}).catch(function(){});
if('IntersectionObserver' in window) new IntersectionObserver(function(es){ seen = es[0].isIntersecting; }).observe(c);
frame();
})();

/* the sub-bass basement */
var cv = document.getElementById('goo'), x = cv.getContext('2d'), w, h, mx = .5, on = false, raf = 0, t = 0;
function size(){ var d = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w*d; cv.height = h*d; x.setTransform(d,0,0,d,0,0); draw(); }
function draw(){
  x.clearRect(0,0,w,h);
  var cols = ['rgba(185,162,255,.22)','rgba(255,143,199,.22)','rgba(185,162,255,.10)'];
  for(var l=0;l<3;l++){
    x.beginPath(); x.moveTo(0,h);
    for(var i=0;i<=w+8;i+=8){
      var k = Math.max(0, 1 - Math.abs(i/w - mx)*3);
      var y = h*(.87 + l*.035) + Math.sin(i*.012 + t*(1+l*.4) + l*2)*26 + Math.sin(i*.09 - t*4)*(3 + k*30);
      x.lineTo(i,y);
    }
    x.lineTo(w,h); x.fillStyle = cols[l]; x.fill();
  }
}
function loop(){ t += .018; draw(); raf = on ? requestAnimationFrame(loop) : 0; }
addEventListener('resize', size);
addEventListener('pointermove', function(e){ mx = e.clientX / innerWidth; });
size();
if(!still && 'IntersectionObserver' in window){
  new IntersectionObserver(function(es){ on = es[0].isIntersecting; if(on && !raf) loop(); }).observe(cv);
}

/* ---- the cursor: swirls between milk vessels on every click ---- */
var cur = document.getElementById('cur');
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
  var csvg = cur.firstElementChild, vessels = ['carton','gallon','glass'], vi = 0;
  document.documentElement.classList.add('fancy');
  addEventListener('pointermove', function(e){ cur.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)'; cur.classList.add('on'); });
  document.documentElement.addEventListener('mouseleave', function(){ cur.classList.remove('on'); });
  addEventListener('pointerdown', function(e){
    var r = document.createElement('i'); r.className = 'ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.appendChild(r); setTimeout(function(){ r.remove(); }, 700);
    vi = (vi + 1) % vessels.length; var next = vessels[vi];
    if(still || !csvg.animate){ csvg.setAttribute('data-v', next); return; }
    setTimeout(function(){ csvg.setAttribute('data-v', next); }, 240);
    csvg.animate([{transform:'rotate(0) scale(1)'},{transform:'rotate(210deg) scale(.15)',offset:.48},{transform:'rotate(360deg) scale(1)'}], {duration:520, easing:'cubic-bezier(.45,0,.25,1)'});
  });
}

/* ---- social bubbles: only links you've pasted in show up, split evenly left/right ---- */
(function(){
  var L = document.querySelector('.bubs.l'), R = document.querySelector('.bubs.r'), n = 0;
  [].slice.call(document.querySelectorAll('#srcs a')).forEach(function(a){
    if(a.getAttribute('href').indexOf('PASTE_') === 0){ a.remove(); return; }
    a.style.setProperty('--t', (5.2 + (n % 3)*.9) + 's'); a.style.setProperty('--d', (-n*1.3) + 's');
    (n % 2 ? R : L).appendChild(a); n++;
  });
})();
})();
