// One browsing context for the map, the header, and every reading position.
// A case only owns the article, its chapter camera and their event listeners.
import {mountStack} from './study-stack.js?v=37ced10836';
import {mountDepth} from './depth.js?v=37ced10836';

const root = document.documentElement;
const shell = document.querySelector('.site-shell');
const trail = shell.querySelector('.shell-trail');
const frame = document.querySelector('.home-network');
const pages = JSON.parse(frame.dataset.projectPages);
const catalogue = JSON.parse(frame.dataset.catalogue);
// Resolve against the module, not the URL that pushState is about to change.
// This also keeps nested links inside a GitHub Pages repository mount.
const siteRoot = new URL('../',import.meta.url);
const projectURL = slug => new URL(pages[slug],siteRoot);
const paths = JSON.parse(trail.dataset.paths);
const name = trail.querySelector('.owner-name');
name.href = shell.querySelector('.owner-account').href = siteRoot.href;
const directionLink = trail.querySelector('[data-home-direction]');
const skillLink = trail.querySelector('[data-home-skill]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const documents = new Map();
const titleCrumb = trail.querySelector('.shell-project-title') || document.createElement('span');
titleCrumb.className = skillLink.className + ' shell-project-title';
let map, reader, serial = 0, pathKey, branchFx, departing;
let byId;

function currentSlug() {
  const path = location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  return Object.keys(pages).find(slug => projectURL(slug).pathname === path) ?? null;
}
function pathFromURL(url) {
  const {searchParams} = new URL(url);
  const key = searchParams.get('direction');
  const direction = Object.hasOwn(paths,key) && paths[key];
  let tag = searchParams.get('skill');
  if (['ux-design','interface-design'].includes(tag)) tag = 'product-interfaces';
  const skill = direction && Object.hasOwn(direction.skills,tag) && direction.skills[tag];
  return {direction, skill};
}
function pathURL(direction, skill) {
  const url = new URL(siteRoot);
  if (direction) url.searchParams.set('direction',direction.key);
  if (skill) url.searchParams.set('skill',skill.key);
  return url;
}
function renderLink(link, node, href, active = false) {
  if (href) link.href = href;
  link.hidden = !node;
  if (node && link.title !== node.title) {
    const count = document.createElement('sup');
    count.setAttribute('aria-hidden', 'true');
    count.textContent = node.count;
    link.title = node.title;
    link.replaceChildren(node.title,count);
  }
  if (node && active) link.setAttribute('aria-current',link === titleCrumb ? 'page' : 'location');
  else link.removeAttribute('aria-current');
}
function display({direction,skill}, study) {
  const url = pathURL(direction,skill);
  const key = study?.dataset.project || url.href;
  if (pathKey === key) return url;
  const changing = !!pathKey;
  pathKey = key;
  shell.toggleAttribute('data-case-topbar',!!study);
  name.toggleAttribute('data-home-root',!study);
  frame.toggleAttribute('data-project-hero',!!study);
  if (study) frame.dataset.currentProject = study.dataset.project;
  else delete frame.dataset.currentProject;
  if (!direction) name.setAttribute('aria-current','location');
  else name.removeAttribute('aria-current');
  renderLink(directionLink,direction,pathURL(direction),!skill);
  renderLink(skillLink,skill,url,!study);
  if (study) {
    const {title,count} = study.dataset;
    renderLink(titleCrumb,{title,count},null,true);
    trail.append(titleCrumb);
    document.title = title + ' · Bocheng Meng';
    if (changing && !reduced.matches)
      titleCrumb.animate([{opacity:0,translate:'-8px 0'},{}], {duration:320,easing:'cubic-bezier(.18,.78,.26,1)'});
  } else {
    titleCrumb.remove();
    document.title = 'Bocheng Meng · Portfolio';
  }
  trail.showCurrent();
  return url;
}

// Only preload inert markup. Do not run the chapter map or load its art on Home.
function article(slug) {
  if (!documents.has(slug)) {
    const text = fetch(projectURL(slug)).then(response => {
      if (!response.ok) throw Error('Missing case study: '+slug);
      return response.text();
    }).catch(error => { documents.delete(slug); throw error; });
    documents.set(slug,text);
  }
  return documents.get(slug);
}
function warm({skill}) {
  if (!skill || navigator.connection?.saveData) return;
  for (const {slug,navigation} of Object.values(catalogue))
    if (navigation.skill.key === skill.key) article(slug).catch(()=>{});
}
function ids({direction,skill}) {
  const d = map.nodes.find(n => n.kind === 'direction' && n.title === direction?.title);
  const s = map.nodes.find(n => n.kind === 'tag' && n.parentId === d?.id && n.title === skill?.title);
  return [d?.id??null,s?.id??null];
}
function currentPath(directionId,skillId) {
  const direction = Object.values(paths).find(d => d.title === byId.get(directionId)?.title);
  const skill = direction && Object.values(direction.skills).find(s => s.title === byId.get(skillId)?.title);
  return {direction,skill};
}
function branchMotion() {
  if (reduced.matches || reader || !frame.animate) return;
  branchFx?.cancel();
  branchFx = frame.animate([{filter:'blur(0)'},{filter:'blur(1.6px)'},{filter:'blur(0)'}],{duration:160,easing:'ease-out'});
}
function sync() {
  if (reader) return;
  const path = currentPath(map.direction,map.skill);
  const url = display(path);
  if (url.href === location.href) return;
  ++serial;
  history.pushState({},'',url);
  branchMotion();
  warm(path);
}
function teardown(animate) {
  if (!reader) return;
  const {study,life} = reader;
  const moving=animate && !reduced.matches;
  const opacity=Number(frame.style.opacity || 1);
  const y=scrollY;
  const ink=moving ? [...study.querySelectorAll(':scope > section > *')].map(el=>({
    el, rect:el.getBoundingClientRect()
  })).filter(({rect})=>rect.bottom>=-64 && rect.top<innerHeight) : [];
  if (moving) {
    const hero=study.querySelector('.case-hero');
    hero.style.height=hero.getBoundingClientRect().height+'px';
    study.style.setProperty('--branch-accent',getComputedStyle(study).getPropertyValue('--branch-accent'));
  }
  reader = null;
  life.abort();
  map?.leaveProject();
  root.removeAttribute('data-fitting');
  root.removeAttribute('data-from-map');
  delete root.dataset.branch;
  document.body.className = 'home-page';
  if (moving) {
    // Keep the last painted chapter in its own frame until it dissolves.
    // Reparenting the frame would reload it and reset the pinned index.
    departing=study;
    study.inert=true;
    study.setAttribute('aria-hidden','true');
    study.classList.add('departing');
    study.style.top=-y+'px';
    const timing={duration:280, easing:'cubic-bezier(.33,0,.49,1)',fill:'forwards'};
    for (const {el,rect} of ink) {
      const delta=rect.top-el.getBoundingClientRect().top;
      el.animate([{transform:'translateY('+delta+'px)'},{transform:'translateY('+(delta+52)+'px)'}],timing);
    }
    study.animate([{opacity:1},{opacity:0}],timing).finished.then(()=>{
      study.remove();
      if (departing===study) departing=null;
    },()=>study.remove());
    if (opacity<1)
      branchFx=frame.animate([{opacity,filter:'blur(7px)'},{opacity:1,filter:'blur(0)'}],
        {duration:390,easing:'cubic-bezier(.16,.58,.22,1)'});
  } else study.remove();
  scrollTo({top:0,behavior:'instant'});
}
function returnTo(path, reset=false, fromHistory=false) {
  ++serial;
  const leaving = !!reader;
  if (!fromHistory) reader?.study.reading?.rememberChapter();
  teardown(true);
  const url = display(path);
  if (!fromHistory && url.href !== location.href) history.pushState({},'',url);
  if (map) {
    map.restore(...ids(path));
    if (reset) map.resetView();
    if (!leaving && !fromHistory) branchMotion();
    if (leaving) frame.focus({preventScroll:true});
  }
  warm(path);
}
async function open(slug, {fromHistory=false, initial=null}={}) {
  const token = ++serial;
  const direct = !!initial;
  const project = catalogue[slug];
  if (!project) return;
  if (reader?.slug === slug) {
    reader.study.reading?.placeReader();
    return;
  }
  let study = initial;
  if (!study) {
    const template = document.createElement('template');
    try {
      template.innerHTML = await article(slug);
      study = template.content.querySelector('main[data-case-study]');
      if (study?.dataset.project !== slug) throw Error('Incorrect case study: '+slug);
    } catch (error) {
      documents.delete(slug);
      if (token === serial) {
        if (fromHistory) location.reload();
        else location.assign(projectURL(slug));
      }
      return;
    }
  }
  if (token !== serial) return;
  const path = project.navigation;
  const fromMap = !direct && !fromHistory || history.state?.via === path.skill.key ||
    new URLSearchParams(location.search).get('via') === path.skill.key;
  const animate = !direct && !reduced.matches && !location.hash && !history.state?.resume?.y;
  if (!fromHistory && !direct) {
    reader?.study.reading?.rememberChapter();
    history.pushState({via:path.skill.key},'',projectURL(slug));
  }
  if (reader) teardown(false);
  departing?.remove();
  departing=null;
  branchFx?.cancel();
  const life = new AbortController();
  reader = {study, life, slug};
  const nextMap=study.querySelector('[data-case-backdrop]');
  const nextSource=nextMap.getAttribute('src');
  if (animate) nextMap.removeAttribute('src');
  root.toggleAttribute('data-from-map',fromMap);
  root.setAttribute('data-fitting','');
  root.dataset.branch = path.direction.key === 'graphic-systems' ? 'blue' : 'green';
  document.body.className = 'case-page';
  display(path,study);
  if (!direct) frame.parentElement.append(study);
  const ready = mountStack(study,life.signal);
  const depth = mountDepth(study,frame,life.signal,animate);
  reader.depth = depth;
  if (map) {
    map.restore(...ids(path));
    map.enterProject(slug,depth,animate);
  }
  await ready;
  if (life.signal.aborted) return;
  depth.present();
  if (animate) {
    // Parsing a second renderer and opening its GPU context in the middle
    // of the flight can stall both cameras. Start as the branch settles,
    // or immediately on the first scroll, whichever comes first.
    const reveal=()=>{
      clearTimeout(timer);
      window.removeEventListener('scroll',reveal);
      if (!life.signal.aborted) nextMap.src=nextSource;
    };
    const timer=setTimeout(reveal,660);
    window.addEventListener('scroll',reveal,{passive:true,signal:life.signal});
    life.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
    if (scrollY>0) reveal();
  }
  if (!location.hash && !history.state?.resume?.y) study.focus({preventScroll:true});
}
function connect() {
  if (!frame.portfolioMapNavigation || map) return;
  map = frame.portfolioMapNavigation;
  byId = new Map(map.nodes.map(n => [n.id,n]));
  map.hasProjectPage = slug => Object.hasOwn(pages,slug);
  map.onChange = sync;
  map.onReturn = id => {
    if (!reader) return;
    const node = byId.get(id);
    if (node?.kind === 'project') return node.slug !== reader.slug && open(node.slug);
    if (node?.kind === 'direction') returnTo(currentPath(id));
    else if (node?.kind === 'tag') returnTo(currentPath(node.parentId,id));
    else if (id === '@root') returnTo({});
  };
  const slug = currentSlug();
  const path = slug ? catalogue[slug].navigation : pathFromURL(location.href);
  map.restore(...ids(path));
  if (reader) map.enterProject(reader.slug,reader.depth,false);
  if (!slug) warm(path);
}
shell.addEventListener('click',event => {
  const link = event.target.closest('a');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.altKey || event.shiftKey || link.target === '_blank' || link.origin !== location.origin) return;
  event.preventDefault();
  returnTo(pathFromURL(link.href),link.classList.contains('owner-account') || link.href === location.href);
});
window.addEventListener('message',event => {
  if (event.origin !== location.origin || event.source !== frame.contentWindow || !map) return;
  const {type,slug} = event.data ?? {};
  if (type !== 'portfolio:open-project' || !map.hasProjectPage(slug)) return;
  const node = map.nodes.find(n=>n.kind==='project' && n.slug===slug);
  if (node?.parentId === map.skill) open(slug);
});
window.addEventListener('popstate',() => {
  const slug = currentSlug();
  if (slug) open(slug,{fromHistory:true});
  else returnTo(pathFromURL(location.href),false,true);
});
window.addEventListener('pageshow',event => {
  if (event.persisted) reader?.depth?.refresh();
});
// Retain the existing quick soft-in for late pictures. An opaque backing
// underneath the picture remains at full strength even while decoding.
document.addEventListener('load',({target:img})=>{
  if (img.matches?.('.case-body img') && !reduced.matches && !document.hidden && !root.hasAttribute('data-fitting'))
    img.animate([{opacity:0},{}],{duration:140,easing:'ease-out'});
},true);

frame.addEventListener('portfolio:map-ready',connect);
const first = document.querySelector('main[data-case-study]');
if (first) {
  const slug = currentSlug();
  documents.set(slug,Promise.resolve(first.outerHTML));
  open(slug,{initial:first});
} else display(pathFromURL(location.href));
connect();
