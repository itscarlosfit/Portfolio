// Browser version of itscarlosfit/RL-Labyrinth. One action per direction,
// with a 10% learning rate, 0.9 discount and 20% exploration.
(() => {
  const board = document.querySelector('#board');
  const feedback = document.querySelector('#feedback');
  const train = document.querySelector('#train');
  const shuffle = document.querySelector('#shuffle');
  const runs = document.querySelector('#runs');
  const steps = document.querySelector('#steps');
  const side = 8;
  const goal = side*side-1;
  const walls = new Set([2,5,9,10,13,17,20,23,27,28,30,33,38,41,43,44,46,49,52,54,57]);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let episodes = 0, timer;
  const q = Array.from({length:goal+1},()=>new Float32Array(4));

  function move(cell,action) {
    if (action===2 && cell%side===0 || action===3 && cell%side===side-1) return cell;
    const next=cell+[-side,side,-1,1][action];
    return next<0 || next>goal || walls.has(next) ? cell : next;
  }

  // Check only reachability. The route shown below comes from learned values.
  function connected() {
    const seen = new Set([0]);
    for (const cell of seen) {
      for (let a=0;a<4;a++) seen.add(move(cell,a));
    }
    return seen.has(goal);
  }

  function episode() {
    let cell=0;
    for (let step=0;step<256 && cell!==goal;step++) {
      const values=q[cell];
      const action=Math.random()<.2 ? Math.floor(Math.random()*4) : values.indexOf(Math.max(...values));
      const next=move(cell,action);
      const reward=next===cell ? -10 : next===goal ? 100 : -1;
      values[action]+=.1*(reward+.9*Math.max(...q[next])-values[action]);
      cell=next;
    }
  }

  function paint() {
    const path=new Set();
    let cell=0;
    while (cell!==goal && !path.has(cell)) {
      path.add(cell);
      const values=q[cell];
      cell=move(cell,values.indexOf(Math.max(...values)));
    }
    const success=episodes>0 && cell===goal;
    for (let i=0;i<=goal;i++) {
      const tile=board.children[i];
      tile.classList.toggle('path',success && path.has(i));
      tile.classList.toggle('explored',!!episodes && q[i].some(v=>v!==0));
      if (i!==0 && i!==goal) tile.setAttribute('aria-pressed',walls.has(i));
    }
    runs.textContent=episodes+' / 500';
    steps.textContent=success ? String(path.size) : '—';
    return success;
  }

  function reset() {
    clearTimeout(timer);
    episodes=0;
    q.forEach(row=>row.fill(0));
    train.disabled=false;
    feedback.textContent='';
    paint();
  }
  function batch() {
    const count=reduced.matches ? 500 : 10;
    for (let i=0;i<count && episodes<500;i++) {
      episode();
      episodes++;
    }
    const found=paint();
    if (episodes<500) timer=setTimeout(batch,42);
    else {
      train.disabled=false;
      feedback.textContent=found ? t('Goal reached! Change the walls and train again.') : t('No route learned. Try training again.');
    }
  }

  for (let i=0;i<=goal;i++) {
    const tile=document.createElement('button');
    tile.type='button';
    if (i===0 || i===goal) {
      tile.disabled=true;
      tile.textContent=i===0 ? '●' : '★';
      tile.setAttribute('aria-label',t(i===0 ? 'Start' : 'Goal'));
    } else {
      tile.setAttribute('aria-label',t('Wall')+' '+(1+Math.floor(i/side))+', '+(1+i%side));
      tile.onclick=()=>{
        if (walls.has(i)) walls.delete(i);
        else walls.add(i);
        reset();
      };
    }
    board.append(tile);
  }
  train.onclick=()=>{
    reset();
    if (!connected()) {
      feedback.textContent=t('The goal is blocked. Remove a wall to open a path.');
      return;
    }
    train.disabled=true;
    feedback.textContent=t('Training…');
    batch();
  };
  shuffle.onclick=()=>{
    // Only keep a random wall if a path to the goal remains.
    walls.clear();
    const cells=Array.from({length:goal-1},(_,i)=>i+1);
    while (walls.size<21 && cells.length) {
      const [cell]=cells.splice(Math.floor(Math.random()*cells.length),1);
      walls.add(cell);
      if (!connected()) walls.delete(cell);
    }
    reset();
  };
  reset();
})();
