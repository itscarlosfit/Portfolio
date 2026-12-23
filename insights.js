// Optional GoatCounter site code (public subdomain). Empty disables all tracking.
const analyticsSite = '';

function recordEvent(name) {
  if (!analyticsSite || !/^[a-z0-9-]+$/.test(analyticsSite) ||
      location.hostname !== 'itscarlosfit.github.io' ||
      navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
  const endpoint = new URL('https://' + analyticsSite + '.goatcounter.com/count');
  endpoint.searchParams.set('p', name || '/Portfolio/');
  if (name) endpoint.searchParams.set('e','1');
  fetch(endpoint, {mode:'no-cors',credentials:'omit',keepalive:true,referrerPolicy:'no-referrer'}).catch(()=>{});
}
if (analyticsSite) {
  recordEvent();
  document.addEventListener('click', e => {
    if (e.target.closest('a[download]')) recordEvent('download-cv');
  });
}

// Use only public GitHub endpoints. Keep a small local snapshot for rate limits.
(() => {
  const area = document.querySelector('#github');
  const status = area.querySelector('#gh-status');
  const locale = spanish ? 'es-MX' : 'en-US';
  const date = value => new Date(value).toLocaleDateString(locale,{month:'short',day:'numeric',year:'numeric'});
  const colors = ['#3460f5','#12b79e','#9164ef','#f2ac37','#db5f78','#5fb4e7','#8c93a4'];
  const owner = 'itscarlosfit';
  const cache = 'github-public-v1';
  function display(data, source) {
    const entries = Object.entries(data.languages).sort((a,b)=>b[1]-a[1]);
    const bar = area.querySelector('#language-bar');
    const legend = area.querySelector('#legend');
    const recent = area.querySelector('#recent');
    bar.replaceChildren();
    legend.replaceChildren();
    recent.replaceChildren();
    entries.forEach(([lang,count],i)=>{
      const block=document.createElement('div');
      const label=document.createElement('span');
      block.style.flex=String(count);
      block.style.background=colors[i%colors.length];
      label.style.setProperty('--chip',colors[i%colors.length]);
      label.textContent=lang+' · '+count;
      bar.append(block);
      legend.append(label);
    });
    for (const repo of data.recent) {
      const link=document.createElement('a');
      const name=document.createElement('b');
      const when=document.createElement('time');
      link.href='https://github.com/'+owner+'/'+encodeURIComponent(repo.name);
      name.textContent=repo.name;
      when.dateTime=repo.pushed_at;
      when.textContent=date(repo.pushed_at);
      link.append(name,when);
      recent.append(link);
    }
    area.querySelector('#gh-total').textContent=data.count;
    area.querySelector('#gh-commits').textContent=data.commits ?? '—';
    area.querySelector('.gh-content').hidden=false;
    status.textContent=t(source)+' · '+date(data.asOf)+' · '+t('Language counts exclude forks and unclassified repositories.');
  }

  async function get(path) {
    const response=await fetch('https://api.github.com/'+path, {
      signal:AbortSignal.timeout(6500),credentials:'omit',referrerPolicy:'no-referrer'
    });
    if (!response.ok) throw new Error(response.status);
    return response.json();
  }
  async function fetchData() {
    const commits=get('search/commits?q=author%3A'+owner+'+is%3Apublic&per_page=1')
      .then(data=>data.incomplete_results ? null : data.total_count).catch(()=>null);
    const repos=[];
    for (let page=1;;page++) {
      const batch=await get('users/'+owner+'/repos?sort=pushed&per_page=100&page='+page);
      repos.push(...batch);
      if (batch.length<100) break;
    }
    const languages={};
    for (const repo of repos) {
      if (repo.language && !repo.fork) languages[repo.language]=(languages[repo.language]||0)+1;
    }
    const recent=repos.filter(r=>r.pushed_at).slice(0,3).map(({name,pushed_at})=>({name,pushed_at}));
    return {count:repos.length,commits:await commits,languages,recent,asOf:new Date().toISOString()};
  }

  async function load() {
    try {
      const data=JSON.parse(localStorage.getItem(cache));
      if (data && Date.now()-Date.parse(data.asOf)<900000) {
        display(data,'Cached GitHub data');
        return;
      }
    } catch {}
    try {
      display(await (await fetch('github.json')).json(),'Saved GitHub snapshot');
    } catch {
      status.textContent=t('Open GitHub to view activity.');
    }
    try {
      const live=await fetchData();
      display(live,'Updated from GitHub');
      localStorage.setItem(cache,JSON.stringify(live));
    } catch {
      // A failed API call leaves the labeled snapshot on screen.
    }
  }
  new IntersectionObserver(([entry],observer)=>{
    if (entry.isIntersecting) {
      observer.disconnect();
      load();
    }
  },{rootMargin:'650px'}).observe(area);
})();
