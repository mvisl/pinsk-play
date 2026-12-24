// The release loader authenticates both blobs before applying byte offsets.
// Slice the base blob so large embedded assets never become a JS string.
export function applyReleasePatch(base, patch, expectedRevision) {
 if (patch?.baseRevision !== expectedRevision || patch?.baseBytes !== base.size ||
     !Array.isArray(patch.edits) || !patch.edits.length || patch.edits.length > 64) {
  throw Error('Обновление не подходит к загруженной версии');
 }
 const parts=[];
 let offset=0;
 for (const edit of patch.edits) {
  const {start,end,text}=edit??{};
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      start<offset || end<start || end>base.size || typeof text!=='string') {
   throw Error('Неверные данные обновления');
  }
  parts.push(base.slice(offset,start),text);
  offset=end;
 }
 parts.push(base.slice(offset));
 return new Blob(parts,{type:'text/html;charset=utf-8'});
}
