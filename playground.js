// Three.js supplies the perspective camera and transforms. Canvas strokes keep
// the projected curves crisp on devices without hardware accelerated WebGL.
import { PerspectiveCamera, Vector3, Matrix4, Euler } from './assets/vendor/three-camera.js';

import { setupScroll } from './scroll.js';

const portrait = document.querySelector('.portrait');
const lab = document.querySelector('#lab');
const launch = document.querySelector('#launch');
const motion = document.querySelector('#motion');
const play = document.querySelector('#play');
const speed = document.querySelector('#speed');
const hero = document.querySelector('.waves');
const sculpture = document.querySelector('#sculpture');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const camera = new PerspectiveCamera(36, 1, 0.1, 20);
camera.position.z = 5;
camera.updateMatrixWorld();
const point = new Vector3();
const transform = new Matrix4();
const angles = new Euler();
const rotation = new Matrix4();
const {sin, cos, PI} = Math;
const tau = 2 * PI;
let departure = 0;
const enableScroll = setupScroll(progress => {
  departure = progress;
});
let form = 'wave';
let time = 0;
let paused = reduced.matches;
let visible = false;
let pitch = 0, yaw = 0;
let tiltX = 0, tiltY = 0;
let lastFrame = 0, frame = 0;
let dirty = true;

// Each line is indexed by v. Sampling u along each line creates a surface.
function surface(kind, u, v, t) {
  const a = u * tau;
  if (kind === 'knot') {
    const r = .69 + .27 * cos(3*a) + .19 * cos(PI*v);
    const z = .43 * sin(3*a) + .19 * sin(PI*v + .3*sin(t));
    return point.set(r*cos(2*a), r*sin(2*a), z);
  }
  if (kind === 'bloom') {
    const petal = cos(6*a + v * 2 + t * .45);
    const r = (.87 + .29 * petal) * cos(v * 1.54);
    return point.set(r*cos(a), r*sin(a), .76*sin(v*1.54) + .18*petal);
  }
  const x = (u - .5) * 5.4;
  const phase = x * 2.65 + .65*sin(t*.7) + v*.7;
  return point.set(x,
    .39*sin(phase) + .12*x + v*(.56 + .16*cos(x*3-t)),
    .37*cos(phase + t*.3) + v*.29);
}

function render(canvas) {
  const interactive = canvas === sculpture;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h) return;
  const ratio = w / h;
  const kind = interactive ? form : 'wave';
  const count = interactive ? 60 : 37;
  const samples = interactive ? 200 : 85;
  const zoom = !interactive ? 1 : Math.min(1, ratio) * (kind === 'wave' ? .45 : 1.03);
  camera.aspect = ratio;
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
  if (interactive) {
    angles.set(pitch + .32*sin(time*.64), yaw + time*.28, .23);
  } else {
    angles.set(tiltY*.22 + departure*1.9, tiltX*.09 - departure*.65, .025*sin(time*.8) + departure*.42);
  }
  transform.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  transform.multiply(rotation.makeRotationFromEuler(angles));
  ctx.clearRect(0,0,w,h);
  ctx.lineWidth = w / canvas.clientWidth * (interactive ? 1.18 : 1.05);
  ctx.lineJoin = 'round';
  if (!interactive) ctx.strokeStyle = getComputedStyle(canvas).color;
  for (let line = 0; line < count; line++) {
    const v = line / (count-1) * 2 - 1;
    if (interactive) ctx.strokeStyle = `hsla(${218 + v*61 + sin(time*.35)*18},100%,73%,.83)`;
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      surface(kind, i / samples, v, time).applyMatrix4(transform);
      ctx.lineTo((point.x + 1)*w*.5, (1 - point.y)*h*.5);
    }
    ctx.stroke();
  }
}

function draw(now) {
  frame = 0;
  if (document.hidden || (!lab.open && !visible)) {
    lastFrame = 0;
    return;
  }
  const elapsed = now - lastFrame;
  if (dirty || elapsed >= (lab.open ? 15 : 32)) {
    if (!paused && lastFrame) time += Math.min(elapsed, 65) / 1000 * Number(speed.value);
    lastFrame = now;
    render(lab.open ? sculpture : hero);
    dirty = false;
  }
  if (!paused) frame = requestAnimationFrame(draw);
}

function refresh() {
  dirty = true;
  if (!frame) frame = requestAnimationFrame(draw);
}

const resize = new ResizeObserver(entries => {
  for (const {target, contentRect} of entries) {
    const scale = Math.min(devicePixelRatio, 2);
    target.width = Math.round(contentRect.width * scale);
    target.height = Math.round(contentRect.height * scale);
  }
  refresh();
});
resize.observe(hero);
resize.observe(sculpture);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  refresh();
}).observe(portrait);
document.addEventListener('visibilitychange', refresh);
document.querySelector('#theme').addEventListener('click', refresh);

function setPaused(value) {
  paused = value;
  enableScroll(!paused && !reduced.matches);
  play.textContent = window.t(paused ? 'Play' : 'Pause');
  motion.setAttribute('aria-label', window.t(paused ? 'Play animation' : 'Pause animation'));
  motion.querySelector('path').setAttribute('d', paused ? 'M6 4l13 8-13 8Z' : 'M8 5v14M16 5v14');
  if (paused) tilt(0,0);
  refresh();
}
play.onclick = motion.onclick = () => setPaused(!paused);
reduced.addEventListener('change', e => setPaused(e.matches));

function tilt(x, y) {
  tiltX = x;
  tiltY = y;
  portrait.style.setProperty('--tilt-x', -y*7 + 'deg');
  portrait.style.setProperty('--tilt-y', x*10 + 'deg');
}
portrait.onpointermove = e => {
  if (paused || reduced.matches || e.pointerType !== 'mouse') return;
  const box = portrait.getBoundingClientRect();
  tilt((e.clientX-box.left)/box.width*2-1, (e.clientY-box.top)/box.height*2-1);
};
portrait.onpointerleave = () => tilt(0,0);

launch.onclick = () => {
  lab.showModal();
  sculpture.focus({preventScroll:true});
  refresh();
};
lab.addEventListener('close', refresh);
for (const button of lab.querySelectorAll('[data-form]')) {
  button.onclick = () => {
    lab.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', false);
    button.setAttribute('aria-pressed', true);
    form = button.dataset.form;
    pitch = yaw = 0;
    refresh();
  };
}
let dragX, dragY;
sculpture.onpointerdown = e => {
  dragX = e.clientX;
  dragY = e.clientY;
  sculpture.setPointerCapture(e.pointerId);
};
sculpture.onpointermove = e => {
  if (!sculpture.hasPointerCapture(e.pointerId)) return;
  yaw += (e.clientX - dragX) * .012;
  pitch += (e.clientY - dragY) * .012;
  dragX = e.clientX;
  dragY = e.clientY;
  refresh();
};
sculpture.onkeydown = e => {
  const arrow = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if (!arrow) return;
  e.preventDefault();
  yaw += arrow[0]*.2;
  pitch += arrow[1]*.2;
  refresh();
};
setPaused(paused);
portrait.querySelector('.scene-tools').hidden = false;
portrait.classList.add('live');
