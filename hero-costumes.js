'use strict';

// Full illustrated outfits use the same animation grid as their original hero.
window.heroCostumes=(()=>{
  const sets=new Map([
    ['doggo',{cosmic:'Cosmic Ace',captain:'Captain Fetch'}],
    ['pandas',{moonshadow:'Moonshadow Cubs',dragon:'Dragon Festival Cubs'}]
  ]);
  const sheets=new Map();
  function name(kind,id){
    const set=sets.get(kind);
    return set && typeof id==='string' && Object.hasOwn(set,id) ? set[id] : undefined;
  }
  function sheet(kind,id,original){
    if(!name(kind,id))return original;
    if(!sheets.has(id)){
      const image=new Image();
      image.src='fighter-art/'+id+'.webp';
      sheets.set(id,image);
    }
    return sheets.get(id);
  }
  return {name,sheet,choices:kind=>Object.keys(sets.get(kind)||{})};
})();
