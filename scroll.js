// Scroll provides the animation clock. No timers, pinned scroll position or
// wheel handlers, so keyboard navigation and browser scroll remain native.
import { PerspectiveCamera, Vector3, Matrix4, Euler } from './assets/vendor/three-camera.js';

const camera = new PerspectiveCamera(36, 1, .1, 20);
camera.position.z = 5;
camera.updateMatrixWorld();
const matrix = new Matrix4(), rotation = new Matrix4();
const point = new Vector3();
const {sin, cos, PI} = Math;
const clamp = n => Math.min(1, Math.max(0, n));
const smooth = n => n*n*(3-2*n);

function prepare(canvas, angles, zoom = 1) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const dpr = Math.min(2, devicePixelRatio);
  if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  camera.aspect = w / h;
  camera.zoom = Math.min(1,w/h)*zoom;
  camera.updateProjectionMatrix();
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  matrix.multiply(rotation.makeRotationFromEuler(angles));
  const project = (x,y,z) => {
    point.set(x,y,z).applyMatrix4(matrix);
    return [(1+point.x)*w/2,(1-point.y)*h/2];
  };
  return {ctx, project, w, h};
}

// Project the layers of a conceptual network, moving a pulse along each edge.
function network(canvas, t) {
  const {ctx,project,w,h} = prepare(canvas, new Euler(t*1.35-.6, .72-t*1.42, -.19),.92);
  const layers = [4,7,9,7,3].map((size,i) => Array.from({length:size}, (_,j) => {
    const a = j*2*PI/size + i*.37;
    const radius = [.57,.86,1,.86,.52][i];
    return project((i-2)*.62, sin(a)*radius, cos(a)*radius*.65);
  }));
  const color = ctx.createLinearGradient(w*.1,0,w*.9,0);
  color.addColorStop(0,'#69e8ff');
  color.addColorStop(.5,'#758cff');
  color.addColorStop(1,'#e299ff');
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const signals = [];
  layers.slice(1).forEach((layer,i) => {
    layers[i].forEach(([x,y],j) => layer.forEach(([a,b],k) => {
      ctx.moveTo(x,y);
      ctx.lineTo(a,b);
      if ((j+k)%4 === 0) {
        const f = (t*3 + i*.33 + j*.9 + k*.13)%1;
        signals.push([x+(a-x)*f,y+(b-y)*f]);
      }
    }));
  });
  ctx.globalAlpha = .37;
  ctx.stroke();
  ctx.globalAlpha = 1;
  const radius = Math.min(w,h)*.013;
  ctx.fillStyle = 'white';
  for (const [x,y] of signals) {
    ctx.beginPath();
    ctx.arc(x,y,1.35,0,PI*2);
    ctx.fill();
  }
  for (const [x,y] of layers.flat()) {
    ctx.fillStyle = '#101840';
    ctx.beginPath();
    ctx.arc(x,y,radius,0,PI*2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ecfaff';
    ctx.beginPath();
    ctx.arc(x,y,radius*.5,0,PI*2);
    ctx.fill();
  }
}

function graph(canvas,t) {
  const {ctx,project} = prepare(canvas,new Euler(.52+t*.32, t*1.9-.6,0,'XYZ'),.87);
  // World Y is up, and the plotted domain spans [-π,π] on each axis.
  for (let direction=0; direction<2; direction++) {
    ctx.lineWidth = direction ? .9 : 1.5;
    for (let i=0;i<=36;i++) {
      const a = i/18-1;
      ctx.strokeStyle = `hsla(${237-68*a},96%,74%,${direction ? .46 : .94})`;
      ctx.beginPath();
      for (let j=0;j<=72;j++) {
        const b = j/36-1;
        const x = direction ? a : b, y = direction ? b : a;
        ctx.lineTo(...project(x*1.18,.62*sin(PI*x)*cos(PI*y),y*1.18));
      }
      ctx.stroke();
    }
  }
}

function knot(canvas,t) {
  const {ctx,project} = prepare(canvas,new Euler(t*1.3-.8,t*2-1,.32),1.15);
  ctx.strokeStyle = getComputedStyle(canvas).color;
  ctx.globalAlpha = .72;
  for (let i=0;i<21;i++) {
    ctx.beginPath();
    for (let j=0;j<=150;j++) {
      const a = j*PI/75;
      const r = .77+.28*cos(3*a)+.18*cos(i*.3);
      ctx.lineTo(...project(r*cos(2*a), r*sin(2*a), .47*sin(3*a)+.18*sin(i*.3)));
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function setupScroll(updateHero) {
  const hero = document.querySelector('#home');
  const meter = document.querySelector('.scroll-meter');
  const spark = hero.querySelector('.spark');
  const cards = document.querySelector('#cards');
  const scenes = [...document.querySelectorAll('.scene')];
  const roles = [...document.querySelectorAll('.roles article')];
  const art = document.querySelector('.artwork');
  const signature = document.querySelector('.signature');
  const desktop = matchMedia('(min-width:761px)');
  const phones = [...document.querySelectorAll('.devices img')];
  const renderers = [network, null, graph];
  let enabled = false, scheduled = false;

  function update() {
    scheduled = false;
    const height = innerHeight;
    const inView = box => box.bottom >= 0 && box.top <= height;
    const progress = box => enabled ? clamp((height-box.top)/(height+box.height)) : .5;
    const heroBox = hero.getBoundingClientRect();
    const stage = art.getBoundingClientRect();
    const sceneBoxes = scenes.map(s => s.getBoundingClientRect());
    const roleBoxes = roles.map(r => r.getBoundingClientRect());
    const end = signature.getBoundingClientRect();
    const cardsTop = cards.getBoundingClientRect().top;
    const coverBoxes = [...cards.children].map(c => [c.firstElementChild,c.offsetTop,c.offsetLeft]);
    const total = document.documentElement.scrollHeight - height;

    meter.style.transform = 'scaleX('+clamp(scrollY/Math.max(total,1))+')';
    const departure = enabled ? clamp((83-heroBox.top)/heroBox.height) : 0;
    spark.style.transform = 'rotate('+(14+departure*190)+'deg)';
    updateHero(departure);
    // Offset each column's entry without moving its clickable area.
    for (const [cover,top,left] of coverBoxes) {
      const y = cardsTop + top;
      const entry = enabled ? smooth(clamp((height-y-left*.045)/(height*.26))) : 1;
      cover.style.transform = entry===1 ? '' :
        `perspective(900px) translateY(${(1-entry)*36}px) rotateX(${(1-entry)*24}deg) scale(${.94+.06*entry})`;
    }

    const center = stage.top+stage.height*.5;
    const blend = enabled ? Math.min(165,stage.height*.38) : 1;
    const transitions = roleBoxes.slice(1).map(box =>
      smooth(clamp((center-box.top)/blend+.5)));
    const opacity = [1-transitions[0],transitions[0]-transitions[1],transitions[1]];
    scenes.forEach((scene,i) => {
      const alpha = desktop.matches ? opacity[i] : 1;
      scene.style.opacity = alpha;
      if (!alpha || !inView(sceneBoxes[i])) return;
      const t = progress(desktop.matches ? roleBoxes[i] : sceneBoxes[i]);
      if (renderers[i]) {
        renderers[i](scene.querySelector('canvas'),t);
      } else {
        phones.forEach((img,k) => {
          const side = k-1;
          const turn = (t-.5)*58;
          img.style.transform = `translateX(${side*(72+10*sin(PI*t))}%) translateY(${side*turn*.45}%)
            rotateY(${turn-side*16}deg) rotateZ(${side*12+turn*.24}deg) scale(${side ? .84 : 1})`;
        });
      }
    });
    if (inView(end)) knot(signature,progress(end));
  }

  function request() {
    if (!scheduled) requestAnimationFrame(update);
    scheduled = true;
  }
  window.addEventListener('scroll',request,{passive:true});
  window.addEventListener('resize',request);
  new ResizeObserver(request).observe(document.body);
  new MutationObserver(request).observe(cards,{childList:true});
  document.querySelector('#theme').addEventListener('click',request);
  return active => {
    enabled = active;
    request();
  };
}
