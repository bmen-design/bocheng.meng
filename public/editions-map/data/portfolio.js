// Directions and tags reuse existing marks so the two flowers keep their places.
const rootId = '@root';
const digital = 'section:345422856377';
const graphic = 'section:345422987449';
const ux = 'update:8674851356857';
const ui = 'update:8674852962489';
const systems = 'update:8674847621305';
const ai = 'update:8674855420089';
const speculative = 'update:15454871027897';
const brand = 'update:8674855354553';
const information = 'update:15423108317369';
const editorial = 'update:8674856763577';

function thumbnail(key) {
  return './assets/portfolio/' + key + '.webp';
}

const directions = [
  {id:digital, kind:'direction', title:'digital experiences', parentId:rootId},
  {id:graphic, kind:'direction', title:'graphic systems', parentId:rootId}
];
const tags = [
  {id:ux, kind:'tag', title:'UX design', parentId:digital, thumb:thumbnail('tag-ux')},
  {id:ui, kind:'tag', title:'Interface design', parentId:digital, thumb:thumbnail('tag-interface')},
  {id:systems, kind:'tag', title:'Design systems', parentId:digital, thumb:thumbnail('tag-systems')},
  {id:ai, kind:'tag', title:'AI-assisted workflows', parentId:digital, thumb:thumbnail('novoprotein-identity')},
  {id:speculative, kind:'tag', title:'Speculative design', parentId:digital, thumb:thumbnail('tag-speculative')},
  {id:brand, kind:'tag', title:'Brand identity', parentId:graphic, thumb:thumbnail('tag-brand')},
  {id:information, kind:'tag', title:'Information design', parentId:graphic, thumb:thumbnail('tag-information')},
  {id:editorial, kind:'tag', title:'Editorial design', parentId:graphic, thumb:thumbnail('tag-editorial')}
];

function project(key, title, primary, secondary, slug = key) {
  return {
    id:'project:' + key, kind:'project', title, slug,
    thumb:thumbnail(key),
    primary, secondary, defaultTagId:primary[0]
  };
}

// The first primary tag is the default entrance. Every listed tag is browsable.
const projects = [
  project('novoprotein-web', 'Novoprotein, Web', [ui], [brand, systems, ux]),
  project('novoprotein-identity', 'Novoprotein, Visual Identity', [brand], [ai]),
  project('uxtester', 'uxoffice®: uxtester', [ui, systems, ux], []),
  project('bull-user-echo', 'Bull User Echo', [ui, information], [ux, systems]),
  project('red-pack', 'The Red Pack', [speculative], [ui, brand, ux], 'the-red-pack'),
  project('uabb', 'Urban Interactions, UABB', [information, brand], [ui, ux], 'urban-interactions'),
  project('optech', 'Optech Museum', [brand], [ui, information], 'optech-museum'),
  project('moon-zine', 'The Moon Zine', [editorial], [information], 'the-moon-zine'),
  project('ldtx', 'LDTX', [brand], []),
  project('john-cage', 'John Cage 4′33″', [editorial], [])
];

const edges = [...directions, ...tags].map(node => ({
  source:node.parentId, target:node.id, kind:'contains'
}));
for (const node of projects) {
  for (const kind of ['primary', 'secondary']) {
    for (const source of node[kind]) edges.push({source, target:node.id, kind});
  }
}

export const portfolio = {
  rootId,
  nodes:[{id:rootId, kind:'person', title:'Bocheng Meng'}, ...directions, ...tags, ...projects],
  edges
};
