// A small set of cut-paper shapes shared by the illustrations. Figures face
// right, with the origin at their feet. A negative size turns them to the left.
const StoryArt = (() => {
  const ink = '#382d27', cream = '#fff8df', white = '#fffdf1', red = '#bd4930', seal = '#9b3325';
  const gold = '#e6a539', lemon = '#ffda79', clay = '#ce7345', wood = '#995431', hair = '#53382c';
  const pine = '#31584b', jade = '#437665', sage = '#8ca574', lime = '#adc967', mint = '#c6d9ae';
  const sky = '#b9d8d6', blue = '#4b7780', navy = '#304f5a', lake = '#73afae', blush = '#e88668';
  function at(x, y, scale, art, rotation = 0) {
    return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale} ${Math.abs(scale)})">${art}</g>`;
  }
  const shape = (d, color) => `<path d="${d}" fill="${color}"/>`;
  const line = (d, color = ink, width = 3) => `<path d="${d}" stroke="${color}" stroke-width="${width}"/>`;
  const oval = (x, y, rx, ry, color) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"/>`;
  const dot = (x, y, r, color = ink) => oval(x, y, r, r, color);
  const box = (x, y, w, h, color, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const shade = (x, y, w) => oval(x, y, w, 10, '#40372421');
  const sparkle = (x, y, s, color = cream) => at(x, y, s, shape('M0-13Q1-1 10 0Q1 1 0 13Q-1 1-10 0Q-1-1 0-13', color));
  const rays = (x, y, s = 1) => at(x, y, s, line('M0-12V-31M15-7l11-15M-16-8l-10-14', seal, 5));
  const splash =
    shape('M-67 0Q-111-36-76-30Q-48-21-43-12Q-84-95-48-66Q-27-46-15-10L0-33Q10-7 25-24Q45-103 57-73Q64-62 44-22Q103-64 85-29L62 0', white) +
    dot(-97,-55,7,white) + dot(20,-70,6,white) + dot(92,-62,4,white);
  const cloud = shape('M-70 0Q-78-17-46-19C-47-54-1-62 11-27Q39-46 48-17Q71-15 70-1Q22 4-70 0', white);
  const birds = line('M0 0q11-3 18 8q3-13 15-15m8 24q9-2 14 5q3-10 12-11', navy, 3);
  const wind = line('M-13 0H138q30-3 18-22q-8-12-21 0M-16 15H67q22 2 13 16q-6 7-12 0M116 15h79', white, 5);
  const daisy = repeat(6, i => at(0,0,1,oval(0,-7,4,7,white),i*60)) + dot(0,0,5,gold);
  function twig(x, y, scale, color = jade) {
    return at(x,y,scale,line('M0 0Q-5-27-24-49', color, 3) +
      shape('M-3-12Q-35-12-32-30Q-13-30-3-12M-9-24Q-13-47 1-52Q8-37-9-24M-20-43Q-46-45-41-67Q-24-65-20-43M-2-6Q5-28 24-24Q19-5-2-6', color));
  }
  function tree(x, y, size, color = jade, fir = false) {
    return at(x, y, size,
      (fir ? shape('M0-181L-40-109L-24-112L-52-66L-32-68L-65-19Q0-8 65-22L33-69L51-66L24-111L38-109Z', color) :
        shape('M0-23C-96-21-61-93-48-104C-52-160 8-213 39-127C87-52 53-17 0-23', color)) +
      line('M0-1L-1-129M-1-71l-24-25M0-49l31-32M-1-99l17-18', pine, 6) +
      line('M-29-61l4 6M24-95l6-8M-13-125l-1-7', '#fff5b780', 4));
  }
  function meadow(color = '#d6e4cd', grass = '#b9c987', sun = 452) {
    return box(0,0,600,400,color) + dot(sun,83,45,lemon) + at(85,94,.94,cloud) + at(514,139,.8,cloud) +
      at(159,59,.77,birds) + shape('M0 236Q108 141 285 218T600 175V400H0', '#96b49b') +
      tree(59,269,1.1) + tree(125,256,.62,sage) + tree(542,252,1.24,sage) + tree(602,259,.98) +
      shape('M0 256Q158 213 305 260Q486 280 600 223V400H0', grass) +
      shape('M0 354Q220 304 377 357Q508 387 600 318V400H0', '#fff9b836') +
      repeat(19, i => at((i*79)%590,275+(i*57)%116,.6+i%4*.13,line('M0 0l-5-9M5 0l3-7', '#58744883', 3)));
  }
  const garden = twig(29,404,1.6) + twig(83,414,-1.1,pine) + twig(578,408,-1.65) + twig(521,409,1.04,sage) +
    at(83,354,.91,daisy) + at(124,382,.63,daisy) + at(502,352,1,daisy) + at(554,325,.74,daisy);
  function waves(y, color = lake) {
    return box(0,y,600,400-y,color) + repeat(24,i => at(i*137%615-15,y+12+i*53%(390-y),
      .5+i%4*.18,line('M0 0q16 5 36 0', i%3 ? '#fdfbe494' : '#2855645e', 4)));
  }
  const ripples = line('M-119 0h41M-69 0h133M72 0h43M-54 13h25m10 0h53m13 0h8', cream, 5);
  const reeds = twig(30,410,1.3) + line('M36 420Q70 337 63 266M51 423Q65 347 94 319',pine,5) +
    line('M63 266l-2-36M94 319l13-26',wood,12);
  const pond = meadow('#f7e6b1',mint,421) + waves(259);
  const bank = shape('M0 232Q132 203 282 264Q352 297 248 305H0',sage);
  const lily = shape('M0 0L-46-5C-8-28 70-4 39 8C0 21-71 12-46 0Z',jade) +
    shape('M7 2Q-16 1-23-14L-6-11Q-5-26 3-32L12-11L28-17Q23 0 7 2',cream) + dot(4,-7,5,gold);

  const hat = shape('M-53-1Q-52-49-36-55Q-13-63 27-60Q49-56 53-6Z', red) +
    shape('M-52-20Q0-11 51-21L55-3H-54',seal) + oval(0,-2,76,12,red) +
    line('M-37-37q1-10 13-11', '#ec8965',4) + at(33,-18,.86,daisy);
  const helmet = line('M-41 0Q13 147 46 1', ink, 4) +
    shape('M-55 8C-66-71 44-79 54-12L68-4L-53 12', gold) +
    line('M-56 10L65-3M-28-21l4-9M-10-26l3-10M8-27l2-10',seal,6);
  const kids = {
    sam: [jade, '#f5ba85', hair], ben: [red, '#be764b', ink], glen: [jade, '#e7a16b', ink],
    fran: [red, '#ffd09a', wood], beth: [clay, '#be764b', ink], kate: [red, '#fac187', hair],
    mike: [jade, '#bb704b', ink], jay: [blue, '#dc8754', ink], lee: [red, '#ffca95', hair]
  };
  function face(name, expression = '') {
    const [, skin, locks] = kids[name];
    const curls = ['ben', 'mike', 'beth'].includes(name);
    const tails = ['kate','fran','beth'].includes(name);
    const eye = expression === 'sleep' ? line('M-5 2q5 5 10 0') : oval(0,0,3.5,5,ink);
    const mouth = expression === 'oh' ? oval(21,18,5,6,ink) : line('M11 16q9 11 20-1', ink, 3);
    return (tails ? dot(-49,17,25,locks) + dot(47,11,19,locks) + dot(-45,-1,8,gold) : '') +
      dot(-5,-7,53,locks) + oval(3,0,48,48,skin) + dot(-42,6,12,skin) +
      shape('M-44 6Q-52-45-4-53Q42-54 51-14Q21-16 15-31Q9-17-10-16L-8-25Q-23-10-31-9L-33 6Z', locks) +
      (curls ? repeat(6,i=>dot(i*16-43,-23-(i%3)*6,18,locks)) : line('M-33-39q11-8 20-8M-33-28l9-6','#b272514d',4)) +
      oval(-16,11,10,6,blush) + oval(42,10,6,5,blush) + at(1,0,1,eye) + at(35,-2,1,eye) +
      line('M20 2l4 6-6 1',wood,2.4) + mouth;
  }
  function child(name, pose = '', hatType = '', expression = '') {
    const [shirt, skin] = kids[name];
    const sitting = ['sit', 'sleep', 'pat'].includes(pose);
    const running = pose === 'run';
    const arm = d => line(d,skin,14);
    const sleeve = d => line(d,shirt,22);
    const farArm = pose === 'wave' ? arm('M23-88Q71-74 79-127') + dot(79,-127,10,skin) + sleeve('M20-89l28 4') :
      ['pat', 'hold'].includes(pose) ? arm('M12-78L88-60') + sleeve('M17-79l30 7') : arm('M16-86l29 41') + sleeve('M16-86l15 19');
    const nearArm = ['pat','hold'].includes(pose) ? arm('M-23-79Q-9-40 59-52') + sleeve('M-23-81l10 20') + dot(60,-52,9,skin) :
      running ? arm('M-22-85l-43 31') + sleeve('M-21-85l-21 15') :
        arm('M-27-82l-5 43') + sleeve('M-27-86l-4 19');
    function leg(x, y, angle) {
      return at(x,y,1,line('M0 0L0 36',navy,19) + line('M0 24v10',cream,13) +
        shape('M-10 32H7Q26 30 21 45H-11Z',seal) + line('M-10 45h31',cream,4),angle);
    }
    const legs = running ? leg(-11,-46,54) + leg(15,-46,-38) :
      sitting ? leg(12,-40,-80) + leg(-15,-43,-68) : leg(-15,-46,7) + leg(14,-46,-8);
    return at(0, sitting ? 31 : 0, 1, legs + farArm +
      shape('M-33-40Q-39-93-13-104L16-104Q36-96 34-40Z',shirt) +
      line('M-28-81h55M-31-66h61M-31-51h64',cream,6) + line('M-15-102q13 18 32 0',gold,7) +
      nearArm + at(0,-144,1,face(name, expression || pose),sitting ? 8 : -4) +
      at(-2,-172,1,hatType === 'helmet' ? helmet : hatType === 'hat' ? hat : '',pose === 'tip' ? 22 : -7));
  }
  function dog(sleeping = false, pup = false) {
    const coat = pup ? cream : gold;
    const ear = pup ? gold : wood;
    const eyes = sleeping ? line('M26-87q5 7 11 0M58-89q5 7 11-1') : dot(32,-88,4) + dot(64,-90,4);
    return line('M-45-41Q-97-33-94-78',coat,20) + line('M-93-69l-1-10',cream,20) +
      oval(-9,-40,73,42,coat) + oval(30,-50,32,50,cream) +
      oval(-47,-7,26,10,ear) + oval(31,-7,19,10,coat) + oval(58,-7,19,10,coat) +
      line('M7-49q26 13 56-3',seal,10) + dot(48,-40,8,lemon) +
      oval(68,-90,23,32,ear) + oval(37,-88,52,46,coat) +
      shape('M-4-124C-46-119-37-28-4-49Q12-63 14-111Q13-127-4-124',ear) +
      line('M-19-96q-6 14 0 24',clay,4) + eyes + oval(56,-69,28,18,cream) +
      oval(57,-77,11,7,ink) + line('M57-70v5m-10 0q5 6 10 0q6 5 11-1') +
      (sleeping ? '' : shape('M52-62L64-63Q65-42 55-51Z',blush));
  }
  function cat(sleeping) {
    const eye = sleeping ? line('M-6-1q6 7 12 0') : oval(0,0,3.4,5,ink);
    return line('M-17-14Q-77-8-58-58',wood,14) + line('M-59-56l2-6',cream,14) +
      oval(-5,-28,37,32,clay) + shape('M-30-58L-24-107L0-87L26-86L46-104L49-52Z',clay) +
      oval(9,-61,41,31,clay) + line('M-5-87l3 9M9-89v12M23-86l-2 7',wood,5) +
      oval(12,-49,18,12,cream) + at(-4,-61,1,eye) + at(29,-62,1,eye) +
      shape('M6-56H18L12-50Z',ink) + line('M-16-51l-25-4M-15-46l-26 4M38-52l20-8M39-47l23 2',ink,2) +
      oval(-12,-6,13,7,cream) + oval(17,-6,13,7,cream);
  }
  const log = box(-88,-58,178,58,wood,20) + oval(72,-29,29,30,'#edb572') +
    line('M63-26q6-19 14-6t-5 19q-20-1-13-24q7-19 22-7M-69-43h56m-28 14h64m-92 14h65',clay,5) +
    twig(-39,-52,.59,pine);
  const hatBed = oval(0,-30,87,18,seal) + shape('M-65-29L-54 8Q0 23 54 8L65-29Z',red);
  function inHat(asleep) {
    return hatBed + at(-5,asleep ? 3 : -4,.96,cat(asleep),asleep ? -16 : 0) +
      shape('M-87-29Q-15-8 87-29Q84-9 58-10Q56 35-54 12L-60-10Q-76-11-87-29Z',red) +
      line('M-56-4q56 11 112 0',seal,9) + at(30,0,.85,daisy);
  }
  function sam(page) {
    const field = meadow('#f5dfa9', '#bcc987');
    const trunk = at(432,316,1.06,log);
    const kid = (x, pose = '', cap = '', expression = '') => shade(x,330,81) + at(x,329,1.15,child('sam',pose,cap,expression));
    const bounce = line('M30 306Q98 100 187 295Q301 22 394 272Q441 166 486 229',wood,3);
    const scenes = {
      cover: trunk + at(418,257,-1.21,cat()) + kid(225,'wave','hat') + sparkle(336,98,1.3),
      hat: kid(298,'wave','hat') + sparkle(402,110,1.3),
      tip: at(16,135,1.05,wind) + kid(315,'tip','hat','oh') + at(454,208,.85,wind),
      hop: '<g stroke-dasharray="6 13">' + bounce + '</g>' + at(383,236,1.12,hat,31) + at(88,143,1,wind),
      log: trunk + rays(335,236) + at(278,291,-1.03,hat,151) + at(45,237,.75,wind),
      run: trunk + kid(141,'run') + at(336,318,.95,hatBed) + shape('M306 290l5-27 24 28 21-26 4 25',clay),
      cat: trunk + kid(191,'sit','','oh') + at(357,308,1.19,inHat(false)) + rays(382,150),
      bed: trunk + kid(206,'pat','','sleep') + at(363,305,1.14,inHat(true))
    };
    return field + scenes[page] + garden;
  }
  function ben(page) {
    const room = box(0,0,600,400,'#e4c79f') + repeat(17,i=>box(i*39,0,4,255,'#fff3cf54')) +
      box(0,243,600,157,'#d8a774') + box(0,237,600,17,cream) +
      box(81,29,166,158,cream,13) + box(92,39,144,136,sky) + dot(182,90,33,lemon) + at(146,153,.69,cloud) +
      box(160,38,9,138,cream) + box(92,104,144,9,cream) + box(73,181,184,13,white,5) +
      twig(536,215,1.02,jade) + twig(538,213,-1.21,pine) + shape('M501 202H571L563 257H510Z',red) +
      oval(301,318,257,56,'#ae6245') + oval(301,316,238,46,'#de8b54');
    const cushion = oval(0,-34,134,43,blue) + oval(0,-34,111,26,navy);
    const front = shape('M-134-33Q-42 24 134-33L125 2Q0 52-128 0Z', lake) +
      repeat(11,i=>at(i*22-110,Math.round(14-Math.pow(i-5,2)*.74),1,line('M0 6l4-18',sky,7)));
    const bed = (x, content) => at(x,322,1,cushion + content + front);
    const big = at(-6,-19,1.25,dog());
    const small = at(-28,-103,-.59,dog(false,true));
    const boy = pose => at(151,318,1.18,child('ben',pose));
    const scenes = {
      cover: boy('pat') + at(358,314,-1.76,dog()) + at(435,329,-.69,dog(false,true)),
      dog: boy('wave') + at(390,317,-1.79,dog()),
      bed: at(173,300,1.24,dog()) + bed(394,''),
      pup: at(167,317,1.3,dog()) + bed(395,at(7,-16,-.77,dog(false,true))) + rays(402,148),
      fit: bed(387,at(30,-16,-.73,dog(false,true))) + at(165,316,1.55,dog(),7),
      sit: bed(302,big + small) + sparkle(451,162,1.65),
      ben: boy('sit') + bed(383,big + small),
      nap: bed(300,at(-81,-5,1,child('ben','sleep')) + at(49,-12,.97,dog(true)) + at(34,-81,-.55,dog(true,true)))
    };
    return room + scenes[page];
  }

  function frog(scarf = false, leap = false) {
    const eye = x => dot(x,-103,24,sage) + dot(x,-103,18,cream) + dot(x+4,-104,8,ink) + dot(x+6,-108,3,white);
    return (leap ? line('M-31-41l-38 44-24-3M32-41l22 38 25-2',sage,18) :
      oval(-39,-18,31,21,sage) + oval(39,-18,31,21,sage)) +
      oval(0,-43,49,43,'#87aa57') + oval(5,-34,33,32,'#dbe595') +
      line('M-28-45l6 36h-10M36-43l-7 35h10',lime,13) +
      (scarf ? line('M-28-51Q-84-61-91-32T-131-26',red,19) + line('M-35-55h79',seal,19) + line('M-124-36l-9 14M-111-32l-6 14',lemon,5) : '') +
      oval(1,-86,66,37,lime) + eye(-30) + eye(37) + line('M-32-81Q4-48 42-81',pine,4) +
      oval(-45,-79,9,5,blush) + oval(52,-80,8,5,blush) + dot(-4,-88,2,pine) + dot(12,-88,2,pine);
  }
  const slug = line('M15-55l-2-34M34-52l19-29',wood,6) + dot(12,-89,11,cream) + dot(54,-81,11,cream) +
    dot(15,-89,6) + dot(57,-81,6) +
    shape('M-80 0Q-76-25-43-26Q-10-31 1-56Q16-90 42-60T46-3Q18 7-80 0',gold) +
    line('M7-48q9 12 24 1') + line('M-1-33l45 7M-1-34l-35 18',jade,12) +
    dot(-47,-14,4,lemon) + dot(-28,-7,4,lemon);
  const sled = line('M-128 0H88Q153-4 135-57',red,11) + line('M-85-8v-26m143 0v26',wood,13) +
    box(-123,-44,230,15,seal,7) + box(-115,-53,223,11,clay,5) +
    line('M-97-41H57',gold,3) + dot(-85,-20,4,cream) + dot(58,-20,4,cream);
  function frogStory(page) {
    const snow = box(0,0,600,400,sky) + dot(174,91,49,cream) +
      shape('M0 155L67 83L111 127L247 47L360 145L453 74L600 160V300H0', '#91b4b1') +
      shape('M196 77L247 47L289 83L255 69L233 81L238 68M422 101L453 74L500 102L461 95L447 105L446 94', white) +
      tree(41,224,1.16,jade,true) + tree(114,234,.85,pine,true) + tree(538,250,1.3,jade,true) + tree(592,248,.8,pine,true) +
      shape('M0 210Q112 165 306 241T600 220V400H0', '#e3eeeb') +
      shape('M0 210Q258 273 600 306V400H0',white) +
      repeat(37,i=>dot(i*79%602,i*137%328,2+i%4,white)) +
      line('M52 303l83 14m-57-4 27 10M369 370l28 4m15 3 50 6M441 315l65 10',sky,4);
    const ride = at(-72,-53,.83,slug) + at(47,-52,-1.01,frog(true)) + sled;
    const drift = shape('M246 347Q336 233 405 287Q485 240 600 320V400H402Z', '#deeeea');
    const scenes = {
      cover: at(283,310,1.4,ride,8) + at(41,186,.69,wind) + sparkle(439,128,1.25),
      sled: at(181,272,1.3,frog(true)) + at(405,337,1.23,sled,10),
      slug: at(177,266,1.4,frog(true)) + at(421,299,-1.12,slug) + rays(398,160),
      fit: at(226,316,-1.35,sled) + at(184,249,1.22,frog(true)) + at(477,309,-1,slug),
      ride: at(310,341,1.34,ride),
      spin: at(302,268,-1.2,ride,-21) + line('M175 190C-22 295 596 397 536 216M63 251Q47 313 189 351',blue,4),
      plop: at(161,277,.87,at(-42,-52,.82,slug)+sled,9) + at(409,181,1.13,frog(true),177) + at(419,309,1.51,splash) + drift,
      tug: at(177,278,1.09,slug) + line('M207 228Q310 263 384 219',seal,16) + at(426,289,-1.28,frog(true),14) + drift,
      grin: at(280,333,1.48,at(-70,-52,.9,slug) + at(56,-52,-1.04,frog(true)) + sled) + sparkle(292,103,1.28)
    };
    return snow + scenes[page] + twig(35,418,1.31) + twig(559,408,-.86);
  }

  const lamp = line('M-15-53C-34-102 36-102 15-53',ink,5) + box(-22,-51,44,44,lemon,6) +
    shape('M-7-13Q-16-23 0-39Q17-20 5-13',white) + line('M-18-48v40M18-48v40',seal,4) +
    box(-27,-12,54,12,red,5) + shape('M-28-50L-17-66H18L29-50',red);
  function tent(flat = false) {
    const cloth = shape('M-142 0L-55-190H67L163-8L49 2Z', gold) +
      shape('M-142 0L-55-190L49 2Z',lemon) + shape('M-105 0L-54-136L14 0Z',pine) +
      line('M-54-187L49-2M66-187L162-7M-142-3l85-184',clay,6) +
      line('M-102-1l43-124-7 87L-102-1',cream,9) + line('M66-175l138 168M-51-179L-181 0',wood,3);
    return (flat ? at(0,0,1,'<g transform="scale(1 .16) skewX(-18)">'+cloth+'</g>') : cloth) +
      line('M-180 0l-7-23M201-6l8-23',ink,7);
  }
  function camp(page) {
    const night = page === 'rest';
    const forest = box(0,0,600,400,night ? navy : '#f3d6aa') +
      dot(435,79,45,night ? cream : '#f4a354') + (night ? repeat(18,i=>sparkle(i*57%596,i*111%200,.51)) : at(134,92,.92,birds)) +
      shape('M0 231L146 118L233 171L339 90L501 201L600 184V400H0',sage) +
      repeat(10,i=>tree(i*73-22,264,i===2 || i===7 ? 1.3 : .74+i%3*.17,i%2 ? pine : jade,true)) +
      shape('M0 277Q301 203 600 275V400H0',night ? jade : '#b3b677') +
      oval(313,321,277,60,night ? sage : '#d7b979');
    const boy = (x, pose) => at(x,322,.97,child('glen',pose));
    const girl = (x, pose) => at(x,325,-1.02,child('fran',pose));
    const gust = at(0,135,1.27,wind) + at(429,186,.9,wind) +
      repeat(7,i=>at(43+i*84,170+i*77%118,1,oval(0,0,18,6,i%2?red:gold),i*28));
    const pack = box(-38,-65,76,82,wood,15) + box(-42,-76,84,27,blue,10) + line('M-19-76v26M20-76v26',navy,7);
    const scenes = {
      cover: at(323,308,1.1,tent()) + at(450,328,-.85,child('fran','wave')) + at(177,335,.88,child('glen','sit')) + at(275,341,.92,lamp),
      camp: at(137,261,1,pack) + at(475,261,-1,pack) + boy(202,'wave') + girl(409,'run'),
      tent: at(252,310,1.15,tent()) + girl(453,'wave'),
      lamp: at(413,299,.85,tent()) + boy(204,'hold') + at(274,362,1.04,lamp),
      gust: at(310,306,1.12,'<g transform="skewX(-26)">'+tent()+'</g>') + gust,
      flat: gust + at(109,322,.97,child('glen','','','oh')) + at(492,325,-1.02,child('fran','','','oh')) + at(302,319,1.11,tent(true)),
      lift: at(315,284,1,'<g transform="scale(1 .76)">'+tent()+'</g>') + boy(100,'hold') + girl(523,'hold'),
      pegs: at(204,304,1,tent()) + girl(486,'pat') + at(390,277,1,line('M0 0L48 0',wood,8)+box(-13,-27,30,54,ink,4),26) + rays(365,246),
      rest: at(311,322,1.24,tent()) + at(189,329,.75,child('glen','sleep')) + at(297,337,-.76,child('fran','sleep')) + at(369,335,.84,lamp) + sparkle(383,247,1)
    };
    return forest + scenes[page] + garden;
  }

  function duck(swimming = false) {
    const legs = line('M-18-40v34h18M17-42v36h20',clay,10);
    return (swimming ? '' : legs) +
      shape('M-82-98Q-42-72 3-102Q46-121 59-76Q84-7-20-24Q-79-25-82-98',cream) +
      shape('M-52-74Q-23-47 0-73C34-88 44-40-13-39Q-48-43-52-74','#f2d8a1') +
      line('M-29-61q7 10 15 3m5-1q7 9 13 0',white,3) +
      dot(31,-126,52,cream) + shape('M66-127Q114-143 104-122Q92-100 66-110',clay) +
      shape('M64-127L108-131Q120-115 65-117',gold) +
      line('M28-167q-27-45-38-20M34-173q-5-35 10-29',cream,9) +
      dot(48,-138,6) + dot(50,-140,2,white) + oval(26,-119,12,7,blush) +
      line('M6-86q21 11 54-2',red,13) + shape('M9-85L-17-106L-24-71L11-86L6-54L32-63Z',seal) +
      (swimming ? at(0,-24,.92,ripples) : '');
  }
  const fish = shape('M-22-3Q-53-38-62-28L-54 0L-62 24Q-53 31-24 7M-14-15Q-10-43 13-34L21-16',red) +
    oval(4,0,41,24,clay) + line('M9-22q-9 22 0 44M-11-20q-10 21 0 39',lemon,8) +
    dot(25,-6,5) + line('M29 7q6 6 12 0',ink,2.2);
  const dish = shape('M-83-48L-54-5Q0 15 54-5L83-48','#cd665e') + oval(0,-47,83,16,'#f6a994') +
    oval(0,-46,69,10,sky) + repeat(6,i=>dot(i*21-52,-20,4,cream));
  function chip(page) {
    const bird = (x, angle = 0) => at(x,282,1.15,duck(),angle);
    const bowl = (angle = 0) => at(311,292,.93,dish,angle);
    const jumping = at(400,149,1.05,fish,-27);
    const scenes = {
      cover: at(210,303,1.3,duck(true)) + jumping + at(453,273,.65,splash) + sparkle(387,66,1.25),
      duck: bank + bird(179) + at(432,314,1.22,lily),
      dish: bank + bird(139) + bowl(),
      what: bank + bird(117,15) + bowl() + repeat(4,i=>dot(315+i%2*33,231-i*21,4+i*1.6,white)),
      fish: bank + bird(127) + bowl() + jumping + at(340,246,.43,splash),
      tip: bank + bird(119,14) + bowl(29) + at(403,277,.88,fish,29),
      splash: bank + bird(119) + bowl(32) + at(450,315,1.15,splash) + at(457,323,1.13,fish),
      swim: at(227,308,1.29,duck(true)) + at(410,317,1.18,fish,-10) + at(476,261,.74,lily)
    };
    return pond + scenes[page] + reeds + at(593,26,-.93,reeds) + at(142,362,.87,lily);
  }

  const chick = line('M-8-5v-19M7-5v-19',wood,5) + dot(0,-39,34,lemon) +
    shape('M25-52L50-43L26-35',clay) + dot(15,-51,4) + oval(-12,-31,16,11,gold) + dot(14,-38,5,blush) +
    line('M-5-71l-11-9M-4-70l1-12',gold,6);
  const shipHull = shape('M-170-86L173-86L124-15Q0 13-120-10Z',red) +
    line('M-171-85h345',seal,13) + line('M-135-45H139',cream,9) +
    repeat(5,i=>dot(i*49-96,-68,9,navy)+dot(i*49-96,-68,5,sky)) + ripples;
  const shipCabin = box(-105,-168,113,84,cream,5) + box(-121,-179,148,16,blue,5) +
    box(-95,-226,32,47,seal) + box(-100,-241,42,15,red,4) +
    repeat(3,i=>box(i*34-96,-150,22,34,blue,9)) +
    line('M-23-178v-81M-24-244h62',wood,6) +
    shape('M5-205Q13-227 10-231Q26-253 36-229L39-205',gold) + dot(22,-201,6,wood);
  function ship(page) {
    const deck = (pets = '', angle = 0) => at(323,312,1,shipCabin + pets + shipHull,angle);
    const pair = at(-43,-174,.92,chick) + at(87,-85,-.77,duck());
    const dogSwim = at(357,334,1.01,dog()) + at(350,317,1.09,ripples);
    const scenes = {
      cover: deck(pair) + at(32,188,.7,wind) + at(444,89,.84,birds),
      ship: bank + at(132,289,1.12,child('beth','wave')) + at(389,318,.98,shipCabin+shipHull),
      bell: deck(at(76,-81,1.22,chick)) + rays(347,53,.86),
      duck: deck(pair) + at(485,253,.54,splash),
      dog: deck(pair) + at(509,113,-.86,dog(),-18),
      tip: deck(pair,33) + at(201,293,1.24,splash) + at(446,306,1.87,splash),
      which: at(173,384,.95,duck(true)) + at(376,384,1.15,dog()) + waves(300) + at(389,306,1,ripples) + at(204,317,.74,ripples),
      swim: at(391,303,1.04,duck(true)) + at(188,316,.96,dog()) + waves(287) + at(398,292,1.1,ripples) + at(179,299,1,ripples),
      back: at(131,318,.76,duck(true)) + dogSwim + at(302,259,1.17,chick) + rays(305,121)
    };
    return meadow(sky,mint,132) + waves(226,blue) + scenes[page] + reeds;
  }

  function bike(flat = false, frame = red) {
    const wheel = oval(0,0,55,55,ink) + oval(0,0,46,46,cream) + oval(0,0,42,42,'#d5d7b9') +
      repeat(6,i=>at(0,0,1,line('M0-43V43',white,2),i*30)) + dot(0,0,9,navy);
    return at(-85,-55,1,wheel) + (flat ? '<g transform="translate(100 0) scale(1.14 .65)">'+at(0,-55,1,wheel)+'</g>' : at(100,-55,1,wheel)) +
      line('M-35-109L-85-55H4L72-116H-35L2-56M62-143L100' + (flat ? '-36' : '-55'),frame,10) +
      line('M-42-128l11 26M71-119l-9-32H40',ink,7) + line('M-62-132h37M27-151h21',wood,12) +
      dot(0,-55,16,navy) + line('M0-55l12 20h13',ink,6) + dot(95,-129,11,gold);
  }
  const pump = box(-13,-93,26,93,red,5) + box(-6,-123,12,35,navy) +
    line('M-32-124h64M-30 0h60',ink,12) + line('M10-6Q59-105 68-30',ink,6);
  function kate(page) {
    const track = meadow(page === 'home' ? '#f7cea0' : '#d4e6df',mint,443) +
      waves(210) + shape('M0 273Q201 244 600 275V400H0', '#b5c578') +
      shape('M0 300Q307 268 600 303V369Q400 331 0 369', '#edd3a1');
    const ride = (name, color) =>
      line('M-38-132L7-132L-13-75',navy,18) + line('M-12-76h14',seal,14) + bike(false,color) +
      line('M-43-130L2-101L12-48',navy,21) + line('M11-49h19',seal,15) +
      shape('M-66-133L-48-199L-4-196L-19-128Z',color) +
      line('M-52-179l42 5M-55-162l42 5M-60-145l41 5',cream,6) +
      line('M-38-178Q-7-147 34-153',kids[name][1],13) + line('M-40-181l26 16',color,21) +
      at(-16,-219,.83,face(name),9) + at(-12,-240,.85,helmet,7);
    const stone = shape('M-35 0Q-35-25-13-27Q27-38 34 0',navy) + line('M-20-15l14-4',sky,5);
    const stopped = at(311,333,.96,bike(true)) + at(152,315,1.1,child('kate','','helmet','oh'));
    const scenes = {
      cover: at(320,338,1.03,ride('kate',red)) + at(45,168,.81,wind) + sparkle(459,129,1.29,gold),
      bike: at(213,314,1.21,child('kate','wave','helmet')) + at(350,339,1.08,bike()),
      lake: at(223,318,1,ride('kate',red)) + at(443,242,.49,duck(true)),
      stone: at(147,325,.86,ride('kate',red)) + at(433,329,1.31,stone) + rays(438,254),
      flat: stopped + at(319,352,.83,stone) + rays(449,271,1.21),
      pump: at(182,316,.9,child('kate','','helmet')) + at(446,317,-1.22,child('mike','hold','helmet')) + at(349,329,1.04,pump),
      fix: at(411,320,.94,bike()) + at(191,320,1.03,child('kate','hold','helmet')) + at(263,326,.68,pump) + rays(488,174),
      home: box(437,140,109,91,cream) + shape('M419 146L493 88L563 146',red) + box(475,179,30,52,wood) +
        at(153,328,.88,ride('kate',red)) + at(406,310,.76,ride('mike',jade))
    };
    return track + scenes[page] + garden;
  }

  function mole(vole = false, icing = false) {
    const coat = vole ? '#b47043' : navy;
    const muzzle = vole ? '#f3bb88' : '#9aafb0';
    return oval(-11,-58,56,61,coat) + oval(-32,-5,24,10,ink) + oval(18,-5,24,10,ink) +
      oval(0,-44,36,36,muzzle) + oval(-45,-48,20,15,coat) + oval(28,-47,16,15,coat) +
      line('M-37-82Q-8-67 31-79',vole ? jade : red,15) +
      (vole ? dot(-28,-151,23,coat) + dot(-28,-151,14,blush) + dot(19,-157,18,coat) : '') +
      oval(-6,-123,62,48,coat) + shape('M-16-111Q-12-144 37-137L80-115Q61-82 4-87Z',muzzle) +
      oval(0,-123,5,6,ink) + dot(36,-129,4) + oval(-20,-110,10,6,blush) +
      line('M11-105q10 10 21 1M-25-115l-38-7M-30-105l-37 4',ink,2.3) + oval(75,-117,14,11,blush) +
      (icing ? dot(79,-123,10,cream) + dot(68,-113,6,white) : '');
  }
  const cake = oval(0,0,108,19,cream) + oval(0,-4,89,13,blue) + box(-78,-70,156,68,clay,10) +
    oval(0,-7,77,11,clay) + line('M-77-32q78 9 154 0',cream,11) +
    shape('M-78-70H78V-51Q75-36 60-57Q40-26 29-52Q10-38 0-53Q-17-28-31-53Q-52-27-58-56Q-83-36-78-70',white) +
    oval(0,-70,78,17,cream) + repeat(5,i=>dot(i*28-54,-69-(i%2)*14,11,red) + dot(i*28-57,-73-(i%2)*14,3,blush));
  const slice = box(-37,-51,74,51,clay,6) + line('M-32-44h64M-28-21h54',cream,12) + dot(3,-59,12,red);
  const steam = repeat(3,i=>at(i*42-40,0,1,line('M0 0C24-36-18-27 4-58',white,7)));
  function moleStory(page) {
    const fence = repeat(11,i=>at(i*60,268,1,shape('M-24 0v-110l24-26 24 26V0',cream))) + box(0,180,600,13,'#e3c99c') + box(0,237,600,12,'#e3c99c');
    const table = box(175,268,247,65,wood,13) + oval(299,269,124,21,'#e7b179') + line('M198 299v20M226 301v26M380 300v19',clay,8);
    const cook = at(144,329,1.26,mole());
    const friend = at(471,330,-1.18,mole(true,true));
    const treat = at(303,270,1,cake);
    const scenes = {
      cover: fence + table + at(212,327,1.5,mole()) + at(375,280,1.29,cake) + sparkle(340,98,1.46,red),
      bake: box(0,0,600,400,'#f2d3a1') + box(0,282,600,118,'#cc9969') + box(64,68,208,236,blue,15) +
        box(80,132,177,143,navy,14) + dot(116,101,12,cream) + dot(159,101,12,cream) + at(461,327,-1.44,mole()) + at(300,271,1.07,cake),
      hot: table + at(299,264,1.52,cake) + at(315,106,1,steam),
      gate: fence + table + treat + cook + at(292,156,.6,steam),
      nose: fence + table + oval(480,180,93,47,wood) + oval(390,189,21,17,blush) + treat + rays(384,135),
      vole: fence + table + treat + friend + rays(421,121,1.12),
      cut: fence + table + cook + friend + treat + line('M226 195l59 27',navy,7) + shape('M251 197L340 233L296 239L250 211',sky),
      bite: fence + table + at(162,312,1.14,mole()) + at(446,312,-1.14,mole(true,true)) +
        at(251,242,.96,slice) + at(361,242,-.96,slice) + sparkle(307,141,1.19,red)
    };
    return meadow('#f7dcba','#c5ce87') + scenes[page] + garden;
  }

  function boatStory(page) {
    const wet = ['rain','fill','cup'].includes(page);
    const weather = box(0,0,600,400,wet ? '#9fbebd' : '#c3ded3') +
      dot(471,85,48,lemon) + at(90,120,.95,cloud) + at(455,139,1.23,cloud) +
      (wet ? shape('M0 0H600V55Q549 113 471 76T284 67Q212 119 128 58Q56 91 0 51',blue) : at(121,68,1,birds)) +
      shape('M0 219Q90 130 283 237Q481 128 600 206V400H0',sage) + waves(226,wet ? blue : lake);
    const rain = repeat(60,i=>at(i*97%614,80+i*71%252,1,line('M0 0l-8 16','#fffdf1b3',3)));
    const sail = line('M0-43V-260',wood,8) + shape('M0-258L-65-243L0-226',red) +
      shape('M10-221Q110-176 139-88H10Z',jade) + shape('M-11-191L-106-95H-11Z',mint) +
      line('M22-194Q71-164 96-117H22Z',lime,5);
    const hull = shape('M-185-84Q-13-59 181-84L131-15Q104 12-140-7Z',red) +
      line('M-181-81Q-12-56 180-81',seal,13) + line('M-144-39q137 13 289-3',cream,9) +
      dot(115,-42,20,white) + dot(115,-42,10,red) + line('M115-61v8M115-31v7M96-42h8M126-42h7',seal,6);
    const team = at(-79,-61,.76,child('jay','sit')) + at(73,-61,-.78,child('lee','sit'));
    const cup = line('M20-30Q55-32 31-5L16-8',cream,7) + box(-25,-41,50,42,lemon,7) + oval(0,-41,25,8,cream);
    const scoop = line('M-51-40L2-6',ink,7) + shape('M-24-12L41-27Q31 35-24-12',gold);
    const boat = (y, detail, angle = 0) => at(294,y,1.13,sail + team + detail + hull + ripples,angle);
    const scenes = {
      cover: boat(337,'',-4) + at(513,287,.66,splash) + at(50,162,.56,wind),
      boat: bank + at(201,289,1,child('jay','hold')) + at(387,286,-1,child('lee','hold')) + at(301,310,.91,hull),
      sail: at(300,337,1.17,sail+hull+ripples),
      lake: boat(320,'') + at(487,163,.61,wind),
      rain: boat(326,'',8) + rain,
      fill: boat(356,oval(0,-73,171,17,lake) + line('M-133-77h100M45-77h49',cream,4),-5) + rain,
      cup: boat(347,at(-44,-102,-.82,scoop,17) + at(105,-105,.76,cup)) + rain,
      float: boat(325,at(-164,-89,1,scoop,-156) + at(152,-94,.87,cup,109)) + at(65,331,.64,splash) + at(526,316,.68,splash)
    };
    return weather + scenes[page];
  }

  const foxHead = shape('M-62-5L-62-76Q-58-90-15-49L24-47Q69-88 66-71L64-8Z',clay) +
    shape('M-49-60L-22-40L-46-27ZM53-57L27-39L51-23Z',wood) +
    oval(0,0,76,54,clay) + shape('M-79 5Q-27-7 13 30Q43-6 78 2Q63 62 0 56Q-50 58-79 5',cream) +
    oval(-16,3,5,7,ink) + oval(45,0,5,7,ink) + oval(17,25,10,7,ink) + line('M16 31v5l-7 3M16 36l7 3');
  function fox(lean = false, reach = false) {
    return shape('M-14-3C-164 37-131-65-177-80C-59-120-62-13-14-3',clay) +
      shape('M-177-80Q-143-89-117-76Q-144-60-122-42L-150-49Z',cream) +
      oval(-5,-48,56,52,clay) + oval(7,-45,29,41,cream) + oval(-21,-6,22,11,ink) +
      (reach ? line('M30-48Q59-19 123-24',clay,23) + dot(123,-24,12,ink) : oval(35,-7,18,9,ink)) +
      at(lean ? 44 : 8,-126,1,foxHead,lean ? 24 : 0);
  }
  function moon(page) {
    const stars = repeat(23,i => sparkle(i*127%602,i*59%184,.4+i%5*.13,lemon));
    const woods = box(0,0,600,400,navy) + stars +
      tree(17,248,1.12,pine,true) + tree(91,257,.74,pine,true) + tree(567,270,1.32,pine,true) +
      shape('M0 220Q142 165 282 227T600 218V400H0',jade) + waves(232,blue) +
      shape('M0 257Q156 231 290 268Q390 309 0 344Z',sage);
    const orb = dot(0,0,61,lime) + oval(-27,-14,15,21,'#bbd675') + dot(29,28,7,'#94b958') + dot(12,38,4,'#94b958');
    const green = at(407,253,1,orb) + at(402,302,.82,ripples);
    const feet = line('M-23 46l-12 24h-20M25 44l15 26h20',lime,13);
    const friend = at(190,298,1.02,fox());
    const scenes = {
      cover: at(230,311,1.14,fox()) + at(394,139,1.25,orb) + at(398,285,.81,ripples) + sparkle(481,73,1.49),
      moon: at(317,216,1.58,orb) + at(298,283,1.22,ripples) + sparkle(435,158,1.03),
      lean: at(170,295,1,fox(true)) + green,
      reach: at(198,301,1.14,fox(true,true)) + green + rays(325,211,.71),
      feet: friend + at(399,225,1,feet+orb) + at(404,302,.8,ripples),
      leap: friend + at(398,120,1.02,feet+orb,-18) + at(401,291,1.09,splash),
      frog: friend + at(401,298,1.4,lily) + at(403,281,-1.21,frog(false,true)),
      pals: at(213,312,.98,fox()) + at(378,301,-1.03,frog()) + dot(344,88,54,cream) +
        at(371,287,1.16,ripples) + sparkle(415,87,1.2)
    };
    return woods + scenes[page] + at(67,367,.93,lily) + at(519,350,.84,lily) + reeds;
  }

  const illustrators = {
    'sam-red-hat': sam, 'ben-big-dog': ben, 'frog-sled': frogStory, 'camp-trip': camp,
    'chip-duck': chip, 'big-ship': ship, 'kate-bike': kate, 'mole-cake': moleStory,
    'boat-rain': boatStory, 'green-moon': moon
  };

  // Repeating flecks give the flat colours a lightly printed surface.
  const grain = repeat(48, i => dot((i*17+i*i)%61,(i*29)%47,.54+i%4*.24,i%2 ? '#fffdf12d' : '#382d2714'));
  const escapeLabel = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function paint(book, page) {
    const scene = page ? page.illustration : 'cover';
    const id = 'grain-' + book.id + '-' + scene;
    const label = page ? `role="img" aria-label="${escapeLabel(page.alt)}"` : 'aria-hidden="true"';
    return `<svg class="painting" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" ${label}>
      <defs><pattern id="${id}" width="61" height="47" patternUnits="userSpaceOnUse">${grain}</pattern></defs>
      ${illustrators[book.id](scene)}
      <rect width="600" height="400" fill="url(#${id})"/>
    </svg>`;
  }
  return { paint };
})();
