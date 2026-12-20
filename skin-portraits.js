'use strict';

// The profile, wardrobe, and store share the roster pose. Only the arena uses
// a moving fighter sheet. Use embedded sources on file:// for readable pixels.
window.skinPortraits=(()=>{
  const images=new Map();
  function source(file) {
    if(!images.has(file)){
      const image=new Image();
      image.src=window.localPortraitImages?.[file]||'hero-art/'+file;
      images.set(file,image);
    }
    return images.get(file);
  }
  const masks=new Map();
  function silhouette(kind){
    if(masks.has(kind))return masks.get(kind);
    const rows=window.portraitSpans[kind];
    if(!rows)return null;
    const mask=document.createElement('canvas');
    mask.width=mask.height=512;
    const g=mask.getContext('2d');
    rows.forEach((row,y)=>{
      for(let i=0;i<row.length;i+=2)g.fillRect(row[i],y,row[i+1]-row[i],1);
    });
    masks.set(kind,mask);
    return mask;
  }
  function paint(canvas,kind,id,size=192,stage=false) {
    const winter=id==='winter' && (kind==='gummy'||kind==='tank');
    const card=document.querySelector('[data-hero="'+kind+'"] .roster-portrait');
    const costume=window.heroCostumes.name(kind,id);
    const image=costume?source(id+'.webp'):winter?source(stage?'holiday-stage.png':'holiday-portraits.png'):
      kind==='glass'?source('glass.png'):kind==='unicorse'||kind==='pandas'||kind==='doggo'?card:source(kind+'.jpg');
    canvas.dataset.kind=kind;
    canvas.dataset.outfit=id;
    const render=()=>{
      if(!image.naturalWidth||canvas.dataset.kind!==kind||canvas.dataset.outfit!==id)return;
      canvas.width=canvas.height=size;
      const g=canvas.getContext('2d');
      g.imageSmoothingQuality='high';
      if(winter){
        const w=image.naturalWidth/2;
        g.drawImage(image,kind==='tank'?w:0,0,w,image.naturalHeight,0,0,size,size);
        return;
      }
      if(kind==='glass'){
        g.drawImage(image,137,15,980,980,0,0,size,size);
        if(id!=='classic'){
          const cut=document.createElement('canvas');
          glassMan.paint(cut,id,800);
          // Invert the lobby cutout transform onto the original hat.
          g.drawImage(cut,(128/.84-137)*size/980,(15/.84-15)*size/980,
            800/.84*size/980,800/.84*size/980);
        }
        return;
      }
      g.drawImage(image,0,0,size,size);
      if(costume||id==='classic'||kind==='pandas')return;
      const layer=document.createElement('canvas');
      layer.width=layer.height=size;
      const ink=layer.getContext('2d');
      ink.drawImage(canvas,0,0);
      window.mayhemPass.tint(layer,kind,id);
      ink.globalCompositeOperation='destination-in';
      if(kind==='unicorse'){
        const mask=document.createElement('canvas');
        mask.width=mask.height=80;
        mask.getContext('2d').drawImage(unicorse.frame({},false),1,-9,80,80);
        ink.imageSmoothingEnabled=false;
        ink.drawImage(mask,0,0,size,size);
      }else{
        const mask=silhouette(kind);
        if(mask)ink.drawImage(mask,0,0,size,size);
      }
      g.drawImage(layer,0,0);
    };
    if(image.naturalWidth)render();
    else{
      canvas.width=canvas.height=size;
      image.addEventListener('load',render,{once:true});
    }
  }
  return {paint,source};
})();
