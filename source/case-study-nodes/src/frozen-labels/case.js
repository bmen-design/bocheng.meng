import {createLabels} from './labels.js';

// Give the locked fitter the same selected direction and related work roles as
// the homepage. The case model owns chapter IDs and jump URLs.
export function createCaseLabels(container, {
  hubId, hubTitle, chapters, plainHub = false, onHover, onSelect, inputMethod, hrefFor
}) {
  const ordered = chapters.map((chapter,index)=>({...chapter,
    en:`${index+1}. ${chapter.en}`}));
  const entries = new Map(ordered.map(chapter => [chapter.id,chapter]));
  const labels = createLabels(container, {
    onHover, onSelect, inputMethod, immediate:true, caseMap:true,
    linkFor({id}) {
      const chapter = entries.get(id);
      if (!chapter) return null;
      return {section:chapter.section, href:hrefFor?.(id,chapter.section) || '#'+chapter.section,
        target:window.parent === window ? '_self' : '_parent'};
    }
  });
  container.querySelector('.map-label-layer:last-child').classList.add('case-map-labels');

  function render(nodes,width,height,state={}) {
    const byId = new Map(nodes.map(node => [node.id,node]));
    const hub = byId.get(hubId);
    const shown = [];
    if (hub) shown.push({...hub,kind:'direction',title:hubTitle||hub.title,count:chapters.length,
      opacity:hub.opacity??1,label:{opacity:1,interactive:false,count:chapters.length}});
    // The first paint creates native anchors in the authored reading order even
    // when the renderer supplies its node array in depth-sorted paint order.
    for (const chapter of ordered) {
      const node = byId.get(chapter.id);
      if (!node) continue;
      const current = state.activeId===node.id, hovered = state.hoverId===node.id;
      shown.push({...node,kind:'project',parentId:hubId,branchParent:hubId,branchChild:true,
        title:chapter.en,count:undefined,interactive:true,opacity:node.opacity??1,
        label:{opacity:node.captionReveal??1,interactive:true,related:true,current,hovered}});
    }
    labels.render(shown,width,height,plainHub ? null : hubId,null);
  }
  return {render,refreshHrefs:labels.refreshHrefs,visibleBounds:labels.visibleBounds,
    focusNode:labels.focusNode,captionSizes:labels.captionSizes};
}
