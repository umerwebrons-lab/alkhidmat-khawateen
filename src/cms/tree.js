// Operations on a page layout: a list of blocks where "columns" blocks hold further lists.
// A place in the layout is { parent: null | columnsBlockId, col: number, index: number }.

const clone = (v) => JSON.parse(JSON.stringify(v));

/** The list at a container (root or one column of a columns block). */
function listAt(doc, parent, col) {
  if (!parent) return doc.blocks;
  const owner = findBlock(doc, parent);
  return owner?.props?.cols?.[col]?.blocks || null;
}

export function findBlock(doc, id, blocks = doc.blocks) {
  for (const b of blocks || []) {
    if (b.id === id) return b;
    for (const c of b.props?.cols || []) {
      const hit = findBlock(doc, id, c.blocks);
      if (hit) return hit;
    }
  }
  return null;
}

/** Where a block sits. */
export function locate(doc, id, blocks = doc.blocks, parent = null, col = 0) {
  const index = (blocks || []).findIndex((b) => b.id === id);
  if (index >= 0) return { parent, col, index };
  for (const b of blocks || []) {
    for (let i = 0; i < (b.props?.cols || []).length; i++) {
      const hit = locate(doc, id, b.props.cols[i].blocks, b.id, i);
      if (hit) return hit;
    }
  }
  return null;
}

export function updateBlock(doc, id, fn) {
  const next = clone(doc);
  const b = findBlock(next, id);
  if (b) fn(b);
  return next;
}

export function removeBlock(doc, id) {
  const next = clone(doc);
  const at = locate(next, id);
  if (at) listAt(next, at.parent, at.col).splice(at.index, 1);
  return next;
}

export function insertBlock(doc, block, place) {
  const next = clone(doc);
  const list = (place && listAt(next, place.parent, place.col)) || next.blocks;
  const index = place && place.index != null ? Math.min(place.index, list.length) : list.length;
  list.splice(index, 0, block);
  return next;
}

/** Move a block to a new place (used by drag and drop and the arrows). */
export function moveBlock(doc, id, place) {
  const at = locate(doc, id);
  if (!at) return doc;
  // a columns block cannot go inside itself
  if (place.parent && (place.parent === id || findBlock({ blocks: [findBlock(doc, id)] }, place.parent))) return doc;
  const block = clone(findBlock(doc, id));
  let next = removeBlock(doc, id);
  let index = place.index;
  if (at.parent === place.parent && at.col === place.col && at.index < index) index -= 1;
  next = insertBlock(next, block, { ...place, index });
  return next;
}

export function shift(doc, id, dir) {
  const at = locate(doc, id);
  if (!at) return doc;
  const list = listAt(doc, at.parent, at.col);
  const to = at.index + dir;
  if (to < 0 || to >= list.length) return doc;
  return moveBlock(doc, id, { parent: at.parent, col: at.col, index: dir > 0 ? to + 1 : to });
}

/** Change how many columns a columns block has, keeping every block (extra columns merge into the last). */
export function setColumnCount(doc, id, count) {
  return updateBlock(doc, id, (b) => {
    const cols = b.props.cols || [];
    if (count > cols.length) {
      while (cols.length < count) cols.push({ blocks: [] });
    } else {
      const extra = cols.splice(count).flatMap((c) => c.blocks || []);
      cols[count - 1].blocks.push(...extra);
    }
    b.props.cols = cols;
    b.props.count = count;
  });
}

export const countBlocks = (blocks = []) => blocks.reduce((n, b) => n + 1 + (b.props?.cols || []).reduce((m, c) => m + countBlocks(c.blocks), 0), 0);
