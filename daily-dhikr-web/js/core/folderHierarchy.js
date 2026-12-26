/**
 * Port of FolderHierarchy.kt for nested custom folders and cycle prevention.
 */
export function childFoldersOf(folders, parentMap, parentId) {
  return folders.filter((f) => {
    const p = parentMap[String(f.id)];
    if (parentId == null) return p == null || !folders.some((x) => x.id === p);
    return Number(p) === Number(parentId);
  });
}

export function ancestorIdsOf(folderId, parentMap) {
  const seen = new Set();
  let cur = Number(folderId);
  while (Number.isFinite(cur) && !seen.has(cur)) {
    seen.add(cur);
    const parent = parentMap[String(cur)];
    if (parent == null) break;
    cur = Number(parent);
  }
  seen.delete(Number(folderId));
  return seen;
}

export function descendantIdsOf(folderId, folders, parentMap) {
  const result = new Set();
  const queue = [Number(folderId)];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const f of folders) {
      if (Number(parentMap[String(f.id)]) === cur && !result.has(f.id)) {
        result.add(f.id);
        queue.push(f.id);
      }
    }
  }
  return result;
}

export function wouldCreateCycle(folderId, candidateParentId, folders, parentMap) {
  if (candidateParentId == null) return false;
  if (Number(folderId) === Number(candidateParentId)) return true;
  const desc = descendantIdsOf(folderId, folders, parentMap);
  return desc.has(Number(candidateParentId));
}
