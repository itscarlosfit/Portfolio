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
    render(await response.json());
  } catch (error) {
    console.error(name, error);
    $(target).textContent = 'Unable to load ' + name + '. Please refresh the page.';
  }
}

const tags = items => '<span class="tags">' + items.map(item =>
  `<span class="tag">${item}</span>`).join('') + '</span>';

loadList('projects', '#cards', projects => {
  function render(filter) {
    const visible = projects.filter(p => filter === 'all' || p.category.includes(filter));
    $('#cards').replaceChildren(...visible.map(p => {
      const card = document.createElement('button');
      card.className = 'card';
      card.setAttribute('aria-haspopup', 'dialog');
      card.innerHTML = `
        <span class="cover"><img src="${p.image}" alt="" loading="lazy">
          <svg aria-hidden="true"><use href="#arrow"/></svg>
        </span>
        <strong>${p.title}</strong>
        <span class="description">${p.description}</span>
        ${tags(p.tags.slice(0,3))}`;
      card.onclick = () => showProject(p);
      return card;
    }));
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

function showProject(p) {
  $('#projectContent').innerHTML = `
    <h3 id="projectTitle">${p.title}</h3>
    <p>${p.details}</p>
    ${p.extra ? '<p>' + p.extra + '</p>' : ''}
    ${p.illustration ? '<p><small>Cover image is a concept illustration.</small></p>' : ''}
    ${tags(p.tags)}
    ${p.demo ? '<video controls playsinline preload="metadata" src="' + p.demo + '"></video>' : ''}
    ${p.github ? '<a class="btn" href="' + p.github + '">View on GitHub ↗</a>' : ''}`;
  $('#project').showModal();
}
$('#project').onclose = () => $('#projectContent').replaceChildren();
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
      <div><h3>${d.title}</h3>${d.period}</div>
      <div><b>${d.institution}</b><p>${d.description}</p></div>
    </article>`).join('');
});

loadList('certifications', '#credentials', credentials => {
  $('#credentials').innerHTML = credentials.map(c => {
    const training = c.date === 'progress';
    const linkText = c.url.includes('/certificate/') ? 'View certificate' : 'Course page';
    return `<article>
      <div><h3>${c.title}</h3>${c.platform} · ${training ? 'In progress' : c.date}
        <p><a href="${c.url}">${linkText} ↗</a></p>
      </div>
      <div><img loading="lazy" src="${c.badge}" alt="">${tags(c.skills)}</div>
    </article>`;
  }).join('');
});

loadList('courses', '#subjects', courses => {
  const select = $('#semester');
  for (const year of new Set(courses.map(c => c.year))) select.add(new Option(year, year));
  function render() {
    $('#subjects').innerHTML = courses.filter(c => !select.value || c.year === select.value)
      .map(c => `<article><div><h3>${c.name}</h3>${c.year}</div>
        <div>${c.description}${tags(c.skills)}</div></article>`).join('');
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
  status.textContent = 'Sending…';
  try {
    const response = await fetch(form.action, {
      method:'POST', body:new FormData(form), headers:{Accept:'application/json'}
    });
    if (!response.ok) throw new Error(response.status);
    location.href = 'thanks.html';
  } catch {
    status.textContent = 'Could not send. Please try again or email me directly.';
    button.disabled = false;
  }
};

$('#ask').onclick = () => $('#chat').showModal();
$('#chat form').onsubmit = async e => {
  e.preventDefault();
  const input = $('#chat input');
  const button = $('#chat form button');
  const message = input.value.trim();
  if (!message || button.disabled) return;
  const question = document.createElement('p');
  question.className = 'question';
  question.textContent = message;
  const answer = document.createElement('p');
  answer.textContent = 'Thinking…';
  $('#messages').append(question, answer);
  answer.scrollIntoView();
  input.value = '';
  button.disabled = true;
  try {
    const response = await fetch('https://portfolio-backend-t6dn.onrender.com/chat', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({message}), signal:AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error(response.status);
    const data = await response.json();
    if (!data.reply) throw new Error('Missing reply');
    answer.textContent = data.reply;
  } catch {
    answer.textContent = 'Nami is unavailable. Please use the contact form or email Carlos.';
  } finally {
    button.disabled = false;
    if ($('#chat').open) answer.scrollIntoView({block:'nearest'});
  }
};
