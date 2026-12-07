// One already-open direction in the original portfolio hierarchy. Each authored
// chapter occupies its own native tag slot.
const {title, hubId, chapters} = JSON.parse(document.getElementById('case-content').textContent);
const rootId = '@root';
const hub = {id:hubId, kind:'direction', title, parentId:rootId};
const leaves = chapters.map(chapter => ({
  id:chapter.id, kind:'tag', parentId:hubId, title:chapter.en
}));
export const portfolio = {
  rootId,
  nodes:[{id:rootId, kind:'person', title:''}, hub, ...leaves],
  edges:[hub, ...leaves].map(node => ({source:node.parentId, target:node.id, kind:'contains'}))
};
