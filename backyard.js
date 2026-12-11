'use strict';

// All coordinates below are in the same world space as movement and cover.
const backyard = (() => {
  const pictures = {};
  const patches = new WeakMap();
  let leafShadow, ground, fairGround;
  const option = document.getElementById('backyardArt');
  const fairOption = document.getElementById('fairArt');
  const fairPictures = {};
  const streetPictures = {};
  function loadImages(target, directory, files) {
    for (const file of files) {
      const image = new Image();
      image.src = directory + '/' + file;
      target[file.split('.')[0]] = image;
    }
  }
  loadImages(pictures, 'backyard-art', ['yard.jpg','grass.png','timber-wide.png','timber-tall.png']);
  loadImages(streetPictures, 'neighborhood-art', ['block-party.jpg','wall-wide.webp','wall-tall.webp']);
  loadImages(fairPictures, 'fairgrounds-art', ['fair.jpg','booth.png']);
  function loaded(images) {
    return Object.values(images).every(image => image.complete && image.naturalWidth);
  }
  function ready() {
    if (selected === 2) return loaded(streetPictures) && pictures.grass.complete && pictures.grass.naturalWidth > 0;
    if (selected === 0) return option.checked && loaded(pictures);
    return selected === 1 && fairOption.checked && loaded(pictures) && loaded(fairPictures);
  }

  function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width);
    canvas.height = Math.ceil(height);
    return canvas;
  }

  function makePatch(rect) {
    const [x, y, w, h] = rect;
    const tufts = [];
    const columns = Math.ceil(w / 23), rows = Math.ceil(h / 15);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const seed = grassRandom(col + x, row + y, 12);
        const width = w / columns * (1.32 + .28 * seed);
        tufts.push({
          x: x + (col + .5) * w / columns + (seed - .5) * 8 + (row % 2 - .5) * 4,
          y: y + (row + 1) * h / rows + (seed - .5) * 7,
          w: width, h: 25 + seed * 10, flip: seed > .5 ? -1 : 1,
          phase: seed * 6.28, bend: 0
        });
      }
    }
    const pad = 48;
    const still = surface(w + 2 * pad, h + 2 * pad);
    const c = still.getContext('2d');
    c.translate(pad - x, pad - y);
    paintLeaves(c, tufts);
    const patch = {tufts, still, x: x - pad, y: y - pad, last: time};
    patches.set(rect, patch);
    return patch;
  }

  function leaf(c, t) {
    c.save();
    c.translate(t.x, t.y);
    c.transform(t.flip, 0, -t.bend / t.h, 1, 0, 0);
    c.drawImage(pictures.grass, -t.w / 2, -t.h, t.w, t.h);
    c.restore();
  }

  function paintLeaves(c, tufts) {
    if (!leafShadow) {
      leafShadow = surface(pictures.grass.width, pictures.grass.height);
      const s = leafShadow.getContext('2d');
      s.drawImage(pictures.grass, 0, 0);
      s.globalCompositeOperation = 'source-in';
      s.fillStyle = '#324018';
      s.fillRect(0, 0, leafShadow.width, leafShadow.height);
    }
    c.save();
    c.globalAlpha = .25;
    for (const t of tufts) {
      c.save();
      c.translate(t.x, t.y);
      c.transform(t.flip, 0, -.40 - t.bend / t.h, -.38, 0, 0);
      c.drawImage(leafShadow, -t.w / 2, -t.h, t.w, t.h);
      c.restore();
    }
    c.restore();
    for (const t of tufts) leaf(c, t);
  }

  function drawPatch(rect, actors) {
    const [x, y, w, h] = rect;
    const patch = patches.get(rect) || makePatch(rect);
    const dt = Math.max(0, Math.min(.16, time - patch.last));
    patch.last = time;
    const nearby = actors.filter(a => a && a.x > x - 36 && a.x < x+w+36 && a.y > y-35 && a.y < y+h+35);
    let moving = false;
    for (const t of patch.tufts) {
      let target = 0;
      for (const a of nearby) {
        const dx = t.x - a.x, dy = t.y - a.y;
        const influence = Math.max(0, 1 - Math.hypot(dx, dy * .85) / 40);
        target += influence * (Math.sign(dx || 1) * 10 + Math.sin(time * 5 + t.phase) * 2);
      }
      t.bend += (Math.max(-14, Math.min(14, target)) - t.bend) * (1 - Math.exp(-10 * dt));
      moving ||= Math.abs(t.bend) > .14;
    }
    if (moving) paintLeaves(ctx, patch.tufts);
    else ctx.drawImage(patch.still, patch.x, patch.y);
  }

  function drawBlockParty() {
    // Map the open street to the playable area; props on the sidewalks frame the arena.
    const art = streetPictures['block-party'];
    const scale = Math.max(map.width / (art.width*.73), map.height / (art.height*.73));
    const width = art.width*scale, height = art.height*scale;
    ctx.fillStyle = '#685848';
    ctx.fillRect(-map.width,-map.height,3*map.width,3*map.height);
    ctx.drawImage(art,(map.width-width)/2,(map.height-height)/2,width,height);
    const actors = player ? [player,...enemies,...allies] : [];
    for (const rect of map.grass) drawPatch(rect,actors);
    for (const [x,y,w,h] of map.walls) {
      const art = streetPictures[w>h ? 'wall-wide' : 'wall-tall'];
      rr(x+4,y+6,w,h,5,'#3a2a284a');
      ctx.drawImage(art,x,y,w,h);
    }
  }

  function floor() {
    if (selected === 2) { drawBlockParty(); return; }
    // The inner picket edges in the painted plate enclose the playable rectangle.
    const margin = 160;
    if (selected === 0 && !ground) {
      ground = surface(map.width + 2 * margin, map.height + 2 * margin);
      const c = ground.getContext('2d'), image = pictures.yard;
      const sx = [0, 22, 57, 1479, 1511, image.width], sy = [0, 128, 935, image.height];
      const dx = [0, margin-41, margin, map.width+margin, map.width+margin+41, map.width+2*margin], dy = [0, margin, map.height+margin, map.height+2*margin];
      for (let row=0; row<3; row++) for (let col=0; col<sx.length-1; col++) {
        c.drawImage(image, sx[col], sy[row], sx[col+1]-sx[col], sy[row+1]-sy[row],
          dx[col], dy[row], dx[col+1]-dx[col], dy[row+1]-dy[row]);
      }
    }
    ctx.fillStyle = selected === 1 ? '#35243c' : '#678741';
    ctx.fillRect(-map.width, -map.height, map.width * 3, map.height * 3);
    if (selected === 1) {
      // Match the inside of the painted fence to the walkable field.
      if (!fairGround) {
        fairGround = surface(map.width+2*margin,map.height+2*margin);
        const c = fairGround.getContext('2d'), plate = fairPictures.fair;
        // Fit both carnival landmarks inside the opening camera view.
        const sx = [0,70,980,1467,plate.width], dx = [0,margin,margin+810*map.width/1600,margin+map.width,map.width+2*margin];
        const sy = [0,240,949,plate.height], dy = [0,margin,margin+map.height,map.height+2*margin];
        for (let row=0;row<3;row++) for (let col=0;col<4;col++) {
          c.drawImage(plate,sx[col],sy[row],sx[col+1]-sx[col],sy[row+1]-sy[row],
            dx[col],dy[row],dx[col+1]-dx[col],dy[row+1]-dy[row]);
        }
      }
      ctx.drawImage(fairGround,-margin,-margin);
    } else {
      ctx.drawImage(ground, -margin, -margin);
    }
    const actors = player ? [player, ...enemies, ...allies] : [];
    for (const rect of map.grass) drawPatch(rect, actors);
    for (const rect of map.walls) {
      const [x,y,w,h] = rect;
      if (selected === 1 && rect === map.walls[0]) {
        drawBooth(rect);
        continue;
      }
      rr(x+5, y+8, w, h, 5, 'rgba(41,57,19,.25)');
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 5);
      ctx.clip();
      ctx.drawImage(w > h ? pictures['timber-wide'] : pictures['timber-tall'], x, y, w, h);
      ctx.restore();
    }
  }

  function drawBooth([x,y,w,h]) {
    const height = w * fairPictures.booth.height / fairPictures.booth.width;
    ctx.drawImage(fairPictures.booth, x, y+h-height, w, height);
  }

  function foreground(actor) {
    if (selected === 1) {
      const [x,y,w,h] = map.walls[0];
      if (actor.y < y && actor.y > y+h-w-12 && actor.x > x-65 && actor.x < x+w+65) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(actor.x-65,actor.y-140,130,156);
        ctx.clip();
        drawBooth(map.walls[0]);
        ctx.restore();
      }
    }
    for (const rect of map.grass) {
      const [x,y,w,h] = rect;
      if (actor.x < x-25 || actor.x > x+w+25 || actor.y < y-20 || actor.y > y+h+12) continue;
      const patch = patches.get(rect);
      if (!patch) continue;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(actor.x, actor.y-5, 33, 20, 0, 0, Math.PI*2);
      ctx.clip();
      for (const t of patch.tufts) {
        if (Math.abs(t.x-actor.x)<58 && t.y>=actor.y-4 && t.y<actor.y+38) leaf(ctx,t);
      }
      ctx.restore();
    }
  }

  function drawRough(rect,actors) {
    if(pictures.grass.complete && pictures.grass.naturalWidth)drawPatch(rect,actors);
    else drawGrassPatch(rect,false);
  }

  return {ready, floor, foreground, drawRough};
})();
