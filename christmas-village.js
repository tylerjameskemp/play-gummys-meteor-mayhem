'use strict';
const christmasVillage = (() => {
  const calendar = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'numeric',day:'numeric'});
  function season(now = Date.now()) {
    const [month,day,year] = calendar.format(now).split('/').map(Number);
    return month === 12 && day <= 26 ? year : 0;
  }
  // Keep the same world coordinates for the art tour and the playable arena.
  const walls = [
    // Outer cottages and market stalls, clockwise from the north-west.
    [0,0,341,218],[57,213,135,30],[493,0,538,152],[558,147,94,27],
    [1147,0,389,191],[1250,186,286,49],[1337,220,142,32],
    [1305,324,231,328],[1294,538,54,72],
    [1245,750,291,274],[1310,724,190,49],
    [503,846,511,178],[680,827,155,42],[0,759,316,265],[179,811,164,75],
    [0,319,217,341],[191,525,64,80],
    // Stepped outlines around the three inner roofs, the sleigh and the tree.
    [449,271,138,132],[494,250,121,95],[463,381,62,40],[583,301,53,48],
    [941,264,135,138],[906,298,46,55],[992,392,68,32],
    [450,600,152,90],[489,557,73,57],[482,681,79,39],
    [965,614,106,84],[690,457,157,115],[715,413,106,54],[715,564,106,24],
    // Candy cane lights have solid bases, leaving the snow lanes open.
    ...[[370,154],[606,163],[1173,149],[241,456],[1293,456],[674,351],[1010,489],
        [603,729],[941,726],[368,892],[601,892],[927,894],[1170,895]].map(([x,y])=>[x-10,y-14,20,23])
  ];
  const arena={name:'Abandoned Christmas Village',sub:'CHRISTMAS EVENT',icon:'🎄',width:1536,height:1024,
    viewFraction:.65,ground:'#aabbe4',walls,
    grass:[[418,433,98,43],[418,543,97,30],[1030,438,92,38],[1032,544,84,34],[625,715,93,43],[813,716,103,40],[616,250,98,39],[821,251,90,37],[584,388,70,54],[873,393,65,53],[589,570,66,54],[884,575,65,55]]};
  const gates=[[395,45],[1094,46],[54,274],[1480,282],[55,700],[1465,699],[437,960],[1094,968]];
  const spawns=[[767,681],[689,665],[845,665],[740,764],[800,763],[756,619],[792,634],[702,629],[860,687],[777,795]];
  return {arena,gates,spawns,season};
})();
