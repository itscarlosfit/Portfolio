const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);

// Draw a stack of contour lines behind the portrait.
const terrain = $('.terrain');
for (let i = 0; i < 38; i++) {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const y = 192 + i * 5;
  line.setAttribute('d', `M0 ${y + 60} C120 ${-180 + i * 16}, 180 ${580 - i * 8}, 335 ${y}
    C490 ${12 + i * 8}, 555 ${13 + i * 17}, 680 ${y - 75}`);
  terrain.append(line);
}

const theme = $('#theme');
function syncTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  theme.setAttribute('aria-pressed', dark);
  theme.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
}
syncTheme();
theme.onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  syncTheme();
  localStorage.setItem('theme', root.dataset.theme);
};

const menu = $('#menu');
function showMenu(open) {
  $('#nav').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => showMenu(!$('#nav').classList.contains('open'));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
function syncSection() {
  const current = [...$$('main section')].reverse().find(s => s.getBoundingClientRect().top < 130);
  for (const link of $$('#nav a')) {
    if (link.hash === '#' + current?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', syncSection, {passive:true});
syncSection();

async function loadList(name, target, render) {
  try {
    const response = await fetch(name + '.json');
    if (!response.ok) throw new Error(response.status);
    const items = await response.json();
    render(items.map(item => spanish && item.es ? {...item,...item.es} : item));
  } catch (error) {
    console.error(name, error);
    $(target).textContent = t('Unable to load this section. Please refresh the page.');
  }
}

const icons = {
  Python:'python', TypeScript:'typescript', JavaScript:'javascript', 'C++':'cplusplus',
  Swift:'swift', Pandas:'pandas', NumPy:'numpy', 'scikit-learn':'scikitlearn', OpenCV:'opencv',
  'Google Cloud':'googlecloud', Supabase:'supabase', 'Cloudflare Workers AI':'cloudflare',
  React:'react', 'React Native':'react', 'Node.js':'nodejs', Git:'git', GitHub:'github'
};
function skill(item) {
  const icon = icons[item];
  const image = icon ? `<img src="assets/icons/${icon}.svg" alt="">` : '';
  return `<span class="tag">${image}${t(item)}</span>`;
}
const tags = items => `<span class="tags">${items.map(skill).join('')}</span>`;
for (const group of $$('[data-skills]')) {
  group.innerHTML = group.dataset.skills.split(',').map(skill).join('');
}

loadList('projects', '#cards', projects => {
  function render(filter) {
    const visible = projects.filter(p => filter === 'all' || p.category.includes(filter));
    $('#cards').replaceChildren(...visible.map(p => {
      const card = document.createElement('button');
      card.className = 'card';
      card.setAttribute('aria-haspopup', 'dialog');
      card.innerHTML = `
        <span class="cover">${projectCover(p)}
          <svg aria-hidden="true"><use href="#arrow"/></svg>
        </span>
        <strong>${p.title}</strong>
        <span class="description">${p.description}</span>
        ${tags(p.tags.slice(0,3))}
        <span class="read-case">${t('View case study')}</span>`;
      card.onclick = () => showProject(p);
      return card;
    }));
  }
  for (const button of $$('[data-study]')) {
    button.onclick=()=>{
      const selected=projects.find(p=>p.title===button.dataset.study);
      if (selected) showProject(selected);
    };
  }
  const featured = $('#featured');
  const fit = projects.find(p => p.url === featured.href);
  if (fit) {
    $('[data-fit]').onclick=()=>{
      guide.close();
      showProject(fit);
      const diagram=$('.architecture');
      diagram.open=true;
      diagram.querySelector('summary').focus();
      diagram.scrollIntoView({block:'center'});
    };
    const phone = $('.handset img');
    const controls = $$('.screen-controls button');
    let index = 0;
    function switchScreen(delta) {
      index = (index + fit.screens.length + delta) % fit.screens.length;
      const [, title, description] = fit.screens[index];
      phone.src = screenPath(fit.screens[index]);
      phone.alt = description;
      $('.screen-controls span').textContent = title + ' · ' + (index+1) + ' / ' + fit.screens.length;
    }
    controls[0].onclick = () => switchScreen(-1);
    controls[1].onclick = () => switchScreen(1);
    switchScreen(0);
    $('#explore-fit').onclick = () => showProject(fit);
    featured.setAttribute('aria-haspopup', 'dialog');
    featured.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      showProject(fit);
    };
  }
  render('all');
  const filters = $$('.filters button');
  for (const filter of filters) {
    filter.onclick = () => {
      for (const button of filters) button.setAttribute('aria-pressed', filter === button);
      render(filter.dataset.filter);
    };
  }
});

const screenPath = screen => `assets/projects/banafit/${screen[0]}.webp`;

function projectCover(p) {
  if (!p.screens) return `<img src="${p.image}" alt="" loading="lazy">`;
  return `<span class="phones">
    <img src="${screenPath(p.screens[1])}" alt="" loading="lazy">
    <img src="${p.image}" alt="" loading="lazy">
  </span>`;
}

function showGallery(screens) {
  const gallery = document.createElement('div');
  gallery.className = 'gallery';
  gallery.innerHTML = `
    <div class="device"><img alt="" draggable="false"></div>
    <div class="pager">
      <button aria-label="Previous screenshot">←</button>
      <div aria-live="polite"></div>
      <button aria-label="Next screenshot">→</button>
    </div>`;
  translatePage(gallery);
  const image = gallery.querySelector('img');
  const caption = gallery.querySelector('.pager div');
  let index = 0;
  function go(step) {
    index = (index + step + screens.length) % screens.length;
    const screen = screens[index];
    image.src = screenPath(screen);
    image.alt = screen[2];
    caption.textContent = `${index + 1} / ${screens.length}  ·  ${screen[1]}`;
    // Warm the next screen without loading all eight on the landing page.
    new Image().src = screenPath(screens[(index + 1) % screens.length]);
  }
  gallery.querySelector('button:first-child').onclick = () => go(-1);
  gallery.querySelector('button:last-child').onclick = () => go(1);
  $('#project').onkeydown = event => {
    if (event.key === 'ArrowRight') go(1);
    if (event.key === 'ArrowLeft') go(-1);
  };
  let start;
  image.onpointerdown = event => {
    start = event.clientX;
    image.setPointerCapture(event.pointerId);
  };
  image.onpointerup = event => {
    const distance = event.clientX - start;
    if (Math.abs(distance) > 35) go(distance < 0 ? 1 : -1);
  };
  go(0);
  return gallery;
}

function showProject(p) {
  const content = $('#projectContent');
  content.innerHTML = `
    <div class="case-copy">
      ${p.screens ? '<small>iOS preview · Pre-release</small>' : ''}
      <h3 id="projectTitle">${p.title}</h3>
      ${p.study.map((paragraph,i) => `<h4>${t(['Challenge','Approach','Outcome'][i])}</h4><p>${paragraph}</p>`).join('')}
      ${tags(p.tags)}
      ${p.demo ? '<video controls playsinline preload="metadata" src="' + p.demo + '"></video>' : ''}
      ${p.github ? '<a class="btn" href="' + p.github + '">View on GitHub</a>' : ''}
      ${p.url ? '<a class="btn" href="' + p.url + '">Visit BanaCode</a>' : ''}
    </div>`;
  if (p.interactive === 'maze') {
    const demo = document.createElement('button');
    demo.className = 'btn primary launch-maze';
    demo.textContent = t('Train agent');
    demo.onclick = () => {
      $('#project').close();
      const tab = $('[aria-controls="maze"]');
      tab.click();
      tab.focus({preventScroll:true});
      $('#ai').scrollIntoView();
    };
    content.querySelector('.case-copy').append(demo);
  }
  translatePage(content);
  if (p.screens) {
    content.prepend(showGallery(p.screens));
    content.querySelector('.tags').after(architecture());
  }
  recordEvent('project-'+p.title.toLowerCase());
  $('#project').showModal();
  $('#project').scrollTop = 0;
}
$('#project').onclose = () => {
  $('#project').onkeydown = null;
  $('#projectContent').replaceChildren();
};
for (const dialog of $$('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  };
}

loadList('education', '#degrees', degrees => {
  $('#degrees').innerHTML = degrees.map(d => `
    <article>
      <div class="degree"><svg aria-hidden="true"><use href="#cap"/></svg><div><h3>${t(d.title)}</h3><span class="period">${t(d.period)}</span></div></div>
      <div><b>${d.institution}</b><p>${t(d.description)}</p></div>
    </article>`).join('');
});

loadList('certifications', '#credentials', credentials => {
  $('#credentials').innerHTML = credentials.map(c => {
    const training = c.date === 'progress';
    const linkText = c.url.includes('/certificate/') ? 'View certificate' : 'Course page';
    return `<article>
      <div><h3>${c.title}</h3>${c.platform} · ${t(training ? 'In progress' : c.date)}
        <p><a href="${c.url}">${t(linkText)}</a></p>
      </div>
      <div><img loading="lazy" src="${c.badge}" alt="">${tags(c.skills)}</div>
    </article>`;
  }).join('');
});

loadList('courses', '#subjects', courses => {
  const select = $('#semester');
  const years = [...new Set(courses.map(course => course.year))].reverse();
  for (const year of years) select.add(new Option(t(year),year));
  select.value = years[0];
  function courseLink(c) {
    const repo = c.repo || c.related;
    if (!repo) return '';
    const label = t(c.related ? 'Related code' : 'Course project');
    return `<a class="repo-link" href="https://github.com/itscarlosfit/${repo}">
      <svg aria-hidden="true"><use href="#github-icon"/></svg>${label}</a>`;
  }
  function render() {
    const displayed = select.value ? [select.value] : years;
    $('#subjects').innerHTML = displayed.map(year =>
      `<div class="semester-group">
        ${select.value ? '' : '<h4>' + t(year) + '</h4>'}
        ${courses.filter(c => c.year === year).map(c =>
          `<article><h3>${t(c.name)}</h3>
            <div>${t(c.description)}${c.skills ? tags(c.skills) : ''}${courseLink(c)}</div>
          </article>`).join('')}
      </div>`).join('');
  }
  select.onchange = render;
  render();
});

$('#contactForm').onsubmit = async e => {
  e.preventDefault();
  const form = e.currentTarget;
  const button = form.querySelector('button');
  const status = form.querySelector('output');
  button.disabled = true;
  status.textContent = t('Sending…');
  try {
    const response = await fetch(form.action, {
      method:'POST', body:new FormData(form), headers:{Accept:'application/json'}
    });
    if (!response.ok) throw new Error(response.status);
    recordEvent('contact-sent');
    location.href = 'thanks.html';
  } catch {
    status.textContent = t('Could not send. Please try again or email me directly.');
    button.disabled = false;
  }
};

const guide = $('#nano-guide');
const search = $('#command');
const choices = [...$$('.shortcuts a,.shortcuts button')];
const normalized = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function filterCommands() {
  for (const choice of choices) {
    choice.hidden=!normalized(choice.textContent).includes(normalized(search.value.trim()));
  }
  $('.shortcuts p').hidden=choices.some(choice=>!choice.hidden);
}
function openGuide() {
  search.value='';
  filterCommands();
  guide.showModal();
  guide.scrollTop=0;
  if (matchMedia('(pointer:fine)').matches) search.focus({preventScroll:true});
}
$('#nano').onclick=$('#ask').onclick=openGuide;
search.oninput=filterCommands;
document.addEventListener('keydown',event=>{
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase()==='k') {
    event.preventDefault();
    if (guide.open) guide.close();
    else if (!$('dialog[open]')) openGuide();
  }
});
guide.addEventListener('keydown',event=>{
  const options=choices.filter(choice=>!choice.hidden);
  if (!options.length) return;
  if (event.key==='Enter' && event.target===search) {
    event.preventDefault();
    options[0].click();
  }
  if (event.key==='ArrowDown' || event.key==='ArrowUp') {
    event.preventDefault();
    const items=[search,...options];
    const index=Math.max(0,items.indexOf(event.target));
    items[(index+(event.key==='ArrowDown' ? 1 : -1)+items.length)%items.length].focus();
  }
});
for (const link of $$('.shortcuts a')) link.onclick=()=>guide.close();
for (const button of $$('[data-recruiter]')) {
  button.onclick=()=>{
    guide.close();
    $('#recruiter').showModal();
    $('#recruiter').scrollTop=0;
    recordEvent('recruiter-view');
  };
}

function architecture() {
  const flow = document.createElement('details');
  flow.className='architecture';
  flow.innerHTML=`
    <summary>${t('Explore the architecture')}</summary>
    <div class="flow">
      <button aria-pressed="true">React Native</button>
      <svg><use href="#down"/></svg>
      <button aria-pressed="false">Supabase Edge Functions</button>
      <svg><use href="#down"/></svg>
      <div><button aria-pressed="false">${t('Plan rules')}</button>
      <button aria-pressed="false">Gemini</button>
      <button aria-pressed="false">Workers AI</button></div>
    </div>
    <p role="status"></p>`;
  const descriptions=[
    'The iOS and Android app brings workouts, food logs and coaching into one interface.',
    'Authenticated functions check access and limit requests before calling cloud services.',
    'Fixed rules calculate workouts and nutrition targets so the same inputs produce consistent plans.',
    'Gemini explains the plan in natural language. The rules keep control of the targets.',
    'Cloudflare Workers AI generates images, which are stored in Supabase Storage.'
  ];
  const buttons=[...flow.querySelectorAll('button')];
  buttons.forEach((button,index)=>{
    button.onclick=()=>{
      for (const other of buttons) other.setAttribute('aria-pressed',other===button);
      flow.querySelector('p').textContent=t(descriptions[index]);
    };
  });
  buttons[0].click();
  return flow;
}
