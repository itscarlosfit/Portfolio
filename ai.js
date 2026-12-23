(() => {
  const find = selector => document.querySelector(selector);
  const pad = find('#drawing');
  const pen = pad.getContext('2d',{willReadFrequently:true});
  const neurons = find('#neurons').getContext('2d');
  const scores = find('#scores');
  const buffer = document.createElement('canvas');
  buffer.width = buffer.height = 14;
  const pixels = buffer.getContext('2d',{willReadFrequently:true});
  pixels.imageSmoothingQuality = 'high';
  let weights, example = true, drawing = false, scheduled = false;
  const size = pad.width;
  pen.lineWidth = 24;
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pen.strokeStyle = '#284ce7';

  // Match the scale and center of mass of the MNIST training images.
  function normalize() {
    const rgba = pen.getImageData(0,0,size,size).data;
    let x0=size,y0=size,x1=0,y1=0,sum=0,cx=0,cy=0;
    for (let i=0; i<size*size; i++) {
      const alpha = rgba[i*4+3];
      if (!alpha) continue;
      const x = i%size, y = Math.floor(i/size);
      x0=Math.min(x0,x); x1=Math.max(x1,x);
      y0=Math.min(y0,y); y1=Math.max(y1,y);
      sum+=alpha; cx+=alpha*x; cy+=alpha*y;
    }
    if (!sum) return null;
    const scale=10/Math.max(x1-x0+1,y1-y0+1);
    pixels.clearRect(0,0,14,14);
    pixels.drawImage(pad,7-cx/sum*scale,7-cy/sum*scale,size*scale,size*scale);
    const data=pixels.getImageData(0,0,14,14).data;
    return Float32Array.from({length:196},(_,i)=>data[4*i+3]/255);
  }

  function predict() {
    scheduled=false;
    if (!weights) return;
    const input=normalize();
    let offset=0;
    function layer(values,count) {
      const output=new Float32Array(count);
      for (let i=0;i<count;i++) {
        for (const v of values) output[i]+=weights[offset++]*v;
      }
      for (let i=0;i<count;i++) output[i]+=weights[offset++];
      return output;
    }
    const hidden=input ? layer(input,80).map(x=>Math.max(0,x)) : new Float32Array(80);
    const peak=Math.max(1,...hidden);
    neurons.clearRect(0,0,288,232);
    hidden.forEach((v,i)=>{
      neurons.fillStyle=`rgba(116,233,255,${.15+.85*Math.sqrt(v/peak)})`;
      neurons.beginPath();
      neurons.arc(14+29*(i%10),14+29*Math.floor(i/10),9,0,2*Math.PI);
      neurons.fill();
    });
    if (!input) {
      scores.textContent=t('Draw a digit to begin.');
      return;
    }
    const logits=layer(hidden,10);
    const max=Math.max(...logits);
    const exp=logits.map(x=>Math.exp(x-max));
    const total=exp.reduce((a,b)=>a+b,0);
    const top=Array.from(exp,(v,i)=>({digit:i,p:v/total})).sort((a,b)=>b.p-a.p).slice(0,3);
    scores.innerHTML=top.map(({digit,p})=>`<div>${digit}<i><b style="width:${100*p}%"></b></i>
      <span>${p.toLocaleString(document.documentElement.lang,{style:'percent',maximumFractionDigits:1})}</span></div>`).join('');
  }
  function schedule() {
    if (!scheduled) requestAnimationFrame(predict);
    scheduled=true;
  }
  function clear() {
    example=false;
    pen.clearRect(0,0,size,size);
    schedule();
  }
  pad.onpointerdown = event => {
    if (!event.isPrimary) return;
    if (example) clear();
    pad.setPointerCapture(event.pointerId);
    drawing=true;
    pen.beginPath();
    pen.moveTo(event.offsetX*size/pad.clientWidth,event.offsetY*size/pad.clientHeight);
    pad.onpointermove(event);
  };
  pad.onpointermove = event => {
    if (!drawing || !event.isPrimary) return;
    pen.lineTo(event.offsetX*size/pad.clientWidth,event.offsetY*size/pad.clientHeight);
    pen.stroke();
    schedule();
  };
  pad.onlostpointercapture=()=>{drawing=false};
  const samples=['M65 60 L210 60 L115 227','M94 90 L146 46 L146 236','M80 68 Q153 7 200 65 Q247 120 65 222 L220 222','M139 41 C32 40 32 242 139 242 C242 242 242 41 139 41'];
  let sample=0;
  find('#sample').onclick=()=>{
    clear();
    pen.stroke(new Path2D(samples[sample++%samples.length]));
    example=true;
  };
  find('#clear').onclick=clear;
  find('#sample').click();
  fetch('assets/digits.bin').then(r=>r.arrayBuffer()).then(data=>{
    weights=new Float32Array(data);
    if (weights.length!==16570) throw new Error('Invalid model size');
    predict();
  }).catch(()=>{weights=null; scores.textContent=t('Model unavailable. Please reload.');});

  const video=find('#vision video'), photo=find('#vision img');
  const overlay=find('.feed canvas'), result=find('#detected'), camera=find('#camera');
  let stream, detector, run=0;
  function loadScript(name) {
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='assets/vision/'+name;
      script.onload=resolve;
      script.onerror=reject;
      document.head.append(script);
    });
  }
  async function loadModel() {
    if (!window.tf) await loadScript('tf.min.js');
    if (window.WebAssembly && !window.tf.wasm) {
      try {
        await loadScript('tf-backend-wasm.min.js');
        window.tf.wasm.setWasmPaths(new URL('assets/vision/',location.href).href);
        await window.tf.setBackend('wasm');
      } catch {
        await window.tf.setBackend('cpu');
      }
    }
    if (!window.cocoSsd) await loadScript('coco-ssd.min.js');
    return window.cocoSsd.load({modelUrl:new URL('assets/vision/model.json',location.href).href});
  }
  function stop() {
    run++;
    stream?.getTracks().forEach(track=>track.stop());
    stream=null;
    video.srcObject=null;
    video.hidden=true;
    photo.hidden=false;
    overlay.width=0;
    camera.classList.remove('running');
    camera.textContent=t('Start camera');
    result.textContent='';
  }
  function paint(predictions,src) {
    overlay.width=src.videoWidth||src.naturalWidth;
    overlay.height=src.videoHeight||src.naturalHeight;
    const ctx=overlay.getContext('2d');
    const unit=overlay.width/320;
    ctx.lineWidth=2*unit;
    ctx.strokeStyle='#68ffca';
    ctx.font=`bold ${13*unit}px sans-serif`;
    const labels=predictions.map(item=>{
      const [x,y,w,h]=item.bbox;
      const text=t(item.class)+' '+Math.round(item.score*100)+'%';
      ctx.strokeRect(x,y,w,h);
      const width=ctx.measureText(text).width+12*unit;
      const left=Math.max(0,Math.min(x,overlay.width-width));
      const top=Math.max(0,y-22*unit);
      ctx.fillStyle='#68ffca';
      ctx.fillRect(left,top,width,22*unit);
      ctx.fillStyle='#121827';
      ctx.fillText(text,left+6*unit,top+16*unit);
      return text;
    });
    result.textContent=labels.join(' · ')||t('No objects detected.');
  }
  async function detect(live) {
    stop();
    const id=run;
    try {
      if (live) {
        camera.classList.add('running');
        camera.textContent=t('Stop camera');
        result.textContent=t('Waiting for camera permission…');
        const source=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640}},audio:false});
        if (id!==run) return source.getTracks().forEach(track=>track.stop());
        stream=source;
        video.srcObject=stream;
        video.hidden=false;
        photo.hidden=true;
        await video.play();
      } else await photo.decode();
      if (id!==run) return;
      result.textContent=t('Loading model…');
      detector ??= loadModel().catch(error=>{detector=null;throw error});
      const model=await detector;
      const input=live ? video : photo;
      while (id===run) {
        const objects=await model.detect(input,8,.5);
        if (id!==run) return;
        paint(objects,input);
        if (!live) break;
        await new Promise(resolve=>setTimeout(resolve,140));
      }
    } catch {
      if (id!==run) return;
      const unavailable=live && !stream;
      stop();
      result.textContent=t(unavailable ? 'Camera unavailable. Try the photo instead.' : 'Model unavailable. Please reload.');
    }
  }
  camera.onclick=()=>camera.classList.contains('running') ? stop() : detect(true);
  find('#photo').onclick=()=>detect(false);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) stop()});
  window.addEventListener('pagehide',stop);
  new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting && camera.classList.contains('running')) stop();
  }).observe(find('#vision'));
  const modes=document.querySelectorAll('.modes button');
  for (const button of modes) button.onclick=()=>{
    stop();
    for (const mode of modes) {
      mode.setAttribute('aria-pressed',mode===button);
      document.getElementById(mode.getAttribute('aria-controls')).hidden=mode!==button;
    }
  };
})();
