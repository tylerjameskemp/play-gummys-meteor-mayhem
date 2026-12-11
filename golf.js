'use strict';

const golfCourse = (() => {
  const art = new Image();
  art.src = 'golf-art/overhead.jpg';

  // Collision outlines were traced on a 1000 × 625 copy of the approved course.
  const wallShapes = [
    [[0,0],[1000,0],[1000,146],[980,140],[973,109],[953,77],[922,51],[864,28],[135,28],[96,51],[75,78],[55,117],[33,140],[19,159],[0,173]],
    [[0,154],[20,150],[15,207],[15,499],[23,523],[43,560],[76,587],[116,602],[888,602],[924,588],[955,560],[973,527],[984,502],[984,142],[1000,142],[1000,625],[0,625]],
    [[443,168],[441,182],[434,194],[424,204],[411,211],[397,213],[383,211],[370,204],[360,194],[353,182],[351,168],[353,154],[360,142],[370,132],[383,125],[397,123],[411,125],[424,132],[434,142],[441,154]],
    [[313,163],[355,163],[355,180],[313,180]],
    [[439,163],[481,163],[481,180],[439,180]],
    [[682,472],[680,486],[673,498],[663,508],[650,515],[636,517],[622,515],[609,508],[599,498],[592,486],[590,472],[592,458],[599,446],[609,436],[622,429],[636,427],[650,429],[663,436],[673,446],[680,458]],
    [[552,467],[594,467],[594,484],[552,484]],
    [[678,467],[720,467],[720,484],[678,484]]
  ];
  const roughShapes = [
    [[283,103],[300,107],[308,118],[297,147],[240,163],[228,163],[217,157],[219,141],[230,129],[256,123],[263,114]],
    [[626,61],[646,66],[655,83],[637,95],[620,99],[606,112],[559,110],[544,99],[547,88],[562,75],[579,69],[619,67]],
    [[869,185],[888,192],[895,202],[894,216],[887,226],[860,241],[823,249],[799,248],[790,242],[794,225],[800,219],[819,216],[842,193]],
    [[128,278],[141,278],[158,288],[159,311],[149,322],[133,324],[107,344],[71,346],[64,332],[86,295],[105,283]],
    [[311,338],[328,344],[341,361],[366,366],[372,375],[369,389],[339,402],[317,400],[307,394],[263,393],[263,374],[279,367],[296,344]],
    [[703,358],[711,358],[719,369],[718,380],[706,391],[671,397],[655,407],[631,412],[629,417],[609,410],[602,401],[607,384],[622,372],[646,363],[681,364]],
    [[173,488],[193,488],[210,501],[237,503],[243,510],[242,524],[216,537],[214,542],[187,542],[177,530],[143,526],[137,518],[138,505],[147,496]],
    [[499,516],[521,522],[529,534],[528,554],[514,569],[502,574],[460,571],[441,577],[424,577],[412,569],[413,554],[422,545],[467,534],[484,520]],
    [[866,495],[878,497],[897,512],[894,529],[885,538],[873,545],[847,543],[828,552],[814,552],[801,545],[807,524],[830,515],[853,497]]
  ];

  function layout(width, height) {
    const region = vertices => arenaRegion(vertices, width / 1000, height / 625);
    return { walls: wallShapes.map(region), grass: roughShapes.map(region) };
  }

  // Coordinates are measured on the painted course. The axle sits on the
  // near stone wall, below the eaves. Project a vertical wheel into this view.
  function windmill(x, y, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#5f3a22';
    ctx.fillRect(-5, -12, 10, 13);
    ctx.fillStyle = '#cb9c5e';
    ctx.fillRect(-4, -12, 3, 12);
    ctx.scale(1, .46);
    ctx.rotate(angle);
    ctx.lineJoin = 'round';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#594026';
      ctx.fillRect(-4, -78, 8, 78);
      ctx.fillStyle = '#d39a52';
      ctx.fillRect(-3, -77, 4, 74);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#633a22';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-3, -78);
      ctx.lineTo(17, -78);
      ctx.lineTo(12, -29);
      ctx.lineTo(-3, -29);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.strokeStyle = '#ffce72';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      for (let y = -68; y <= -40; y += 12) {
        ctx.beginPath(); ctx.moveTo(-2, y); ctx.lineTo(13, y + 3); ctx.stroke();
      }
    }
    ctx.restore();
    ctx.fillStyle = '#6a4228';
    ctx.beginPath(); ctx.ellipse(x, y+1, 8, 6, 0, 0, 2*Math.PI); ctx.fill();
    ctx.fillStyle = '#ffc44f';
    ctx.beginPath(); ctx.ellipse(x, y, 5, 3.6, 0, 0, 2*Math.PI); ctx.fill();
  }

  function floor() {
    if (art.naturalWidth) {
      ctx.drawImage(art, 0, 0, map.width, map.height);
    } else {
      ctx.fillStyle = '#94c250';
      ctx.fillRect(0, 0, map.width, map.height);
      for (const [areas, color] of [[map.grass, '#58872d'], [map.walls, '#b9966f']]) {
        ctx.fillStyle = color;
        for (const area of areas) {
          ctx.beginPath();
          area.outline.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.save();
    ctx.scale(map.width / 1585, map.height / 992);
    const phase = .55 + time * .72;
    windmill(629, 338, phase, '#d94736');
    windmill(1008, 819, phase + Math.PI / 3, '#308fca');
    ctx.restore();
  }

  return { layout, floor };
})();
