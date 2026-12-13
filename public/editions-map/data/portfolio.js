// Directions and tags reuse existing marks so the two flowers keep their places.
const rootId = '@root';
const digital = 'section:345422856377';
const graphic = 'section:345422987449';
const product = 'update:8674852962489';
const web = 'update:8674855420089';
const speculative = 'update:15454871027897';
const brand = 'update:8674855354553';
const generative = 'update:15423108317369';
const editorial = 'update:8674856763577';

function thumbnail(key) {
  return './assets/portfolio/' + key + '.webp?v=7ca272e8';
}

const directions = [
  {id:digital, kind:'direction', title:'digital experiences', parentId:rootId, branch:'green'},
  {id:graphic, kind:'direction', title:'graphic systems', parentId:rootId, branch:'blue'}
];
const tags = [
  {id:product, kind:'tag', title:'Product interfaces', parentId:digital, thumb:thumbnail('tag-ux')},
  {id:web, kind:'tag', title:'Web design', parentId:digital, thumb:thumbnail('tag-interface')},
  {id:speculative, kind:'tag', title:'Speculative design', parentId:digital, thumb:thumbnail('tag-speculative')},
  {id:brand, kind:'tag', title:'Brand identity', parentId:graphic, thumb:thumbnail('tag-brand')},
  {id:generative, kind:'tag', title:'Generative graphics', parentId:graphic, thumb:thumbnail('tag-information')},
  {id:editorial, kind:'tag', title:'Editorial design', parentId:graphic, thumb:thumbnail('tag-editorial')}
];

function project(key, title, parentId, slug = key) {
  return {id:'project:' + key, kind:'project', title, slug, parentId, thumb:thumbnail(key)};
}

const projects = [
  project('uxtester', 'uxoffice®: uxtester', product),
  project('bull-user-echo', 'Bull User Echo', product),
  project('novoprotein-web', 'Novoprotein, Web', web),
  project('red-pack', 'The Red Pack', speculative, 'the-red-pack'),
  project('novoprotein-identity', 'Novoprotein, Visual Identity', brand),
  project('optech', 'Optech Museum', brand, 'optech-museum'),
  project('ldtx', 'LDTX', brand),
  project('uabb', 'Urban Interactions, UABB', generative, 'urban-interactions'),
  project('moon-zine', 'The Moon Zine', editorial, 'the-moon-zine'),
  project('john-cage', 'John Cage 4′33″', editorial)
];

// Only the parent tree supplies children, counts, and navigation paths.
const descendants = [...directions, ...tags, ...projects];
const edges = descendants.map(node => ({
  source:node.parentId, target:node.id, kind:node.kind === 'project' ? 'primary' : 'contains'
}));

// A straight connection is authored once. Either project can reveal a pair.
const relations = [
  ['project:red-pack', brand],
  ['project:bull-user-echo', graphic],
  ['project:uabb', product],
  ['project:optech', web],
  ['project:novoprotein-web', 'project:novoprotein-identity']
];

export const portfolio = {
  rootId,
  nodes:[{id:rootId, kind:'person', title:'Bocheng Meng'}, ...descendants],
  edges,
  relations:relations.map(([target,source]) => ({source, target, kind:'secondary'}))
};

export function routeKey(node) {
  return node.title.toLowerCase().replaceAll(' ', '-');
}

export function projectEntrance(project, page) {
  const skill = tags.find(item => item.id === project.parentId);
  const direction = directions.find(item => item.id === skill.parentId);
  // The shell may have cleaned the URL before the canvas loads. Only the
  // canonical entrance affects framing, even for old cross-tag bookmarks.
  const via = new URLSearchParams(page.location.search).get('via') ?? page.history.state?.via;
  return {direction, skill, fromMap:via === routeKey(skill)};
}
