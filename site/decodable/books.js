// The brackets are print marks, never part of the text read aloud. At stage 4
// the two marks in a word are the ends of a single split digraph, e.g. b[i]k[e].
const Storybooks = (() => {
  const stages = [
    { zh: '短元音', en: 'Short Vowels', patterns: 'a · e · i · o · u' },
    { zh: '辅音连缀', en: 'Consonant Blends', patterns: 'fr · sl · st · mp · nt' },
    { zh: '字母组合', en: 'Digraphs', patterns: 'sh · ch · th · wh · ck · ng' },
    { zh: '魔法 e', en: 'Magic E', patterns: 'a_e · i_e · o_e · u_e' },
    { zh: '元音组合', en: 'Vowel Teams', patterns: 'ee · ea · ai · ay · oa · oo' }
  ];
  const sightWords = new Set(('the a is in on to and i it of he she we me be my no go so was his has said you are for do into see look like little all one two they her here there what want come some have love put from by or').split(' '));

  const books = [
    {
      id: 'sam-red-hat', stage: 1, title: 'Sam and the Red Hat',
      summary: '一顶红帽子，成了谁的小床？',
      focus: ['Sam', 'red', 'hat', 'cat'],
      pages: [
        ['hat', 'S[a]m has a r[e]d h[a]t.', '山姆戴着一顶鲜红的帽子。'],
        ['tip', 'The h[a]t t[i]ps.', '风吹来，帽子歪到了一边。'],
        ['hop', 'H[o]p, h[o]p, h[o]p!', '红帽子一路蹦过草地。'],
        ['log', 'The h[a]t h[i]ts a l[o]g.', '帽子撞到一段圆木，翻了过来。'],
        ['run', 'S[a]m r[u]ns to the l[o]g.', '山姆跑向圆木，帽子里露出两只小耳朵。'],
        ['cat', 'A c[a]t is in the h[a]t!', '一只小猫坐在帽子里，抬头看着山姆。'],
        ['bed', 'S[a]m p[a]ts the c[a]t. The h[a]t is a b[e]d.', '山姆轻轻摸摸小猫，小猫在帽子里睡着了。']
      ]
    },
    {
      id: 'ben-big-dog', stage: 1, title: "Ben's Big Dog",
      summary: '小小的狗窝，能挤下几个好朋友？',
      focus: ['Ben', 'big', 'dog', 'pup'],
      pages: [
        ['dog', 'B[e]n has a b[i]g d[o]g.', '本和大狗依偎在一起。'],
        ['bed', 'The d[o]g has a b[e]d.', '大狗有个带条纹的软窝。'],
        ['pup', 'A p[u]p is in the b[e]d!', '一只小狗已经占了软窝。'],
        ['fit', 'C[a]n the b[i]g d[o]g f[i]t?', '大狗试着把一只爪子放进去。'],
        ['sit', 'The p[u]p s[i]ts on the d[o]g.', '大狗趴进软窝，小狗坐上它的背。'],
        ['ben', 'C[a]n B[e]n f[i]t?', '本在软窝旁蹲下来。'],
        ['nap', 'Y[e]s! B[e]n and the d[o]gs n[a]p.', '本和两只狗挤在软窝里打盹。']
      ]
    },
    {
      id: 'frog-sled', stage: 2, title: 'Frog on a Sled',
      summary: '雪橇打了个转，小蛞蝓来帮忙。',
      focus: ['Frog', 'sled', 'Slug', 'drift'],
      pages: [
        ['sled', '[Fr]og has a red [sl]ed.', '青蛙带着红雪橇来到雪坡上。'],
        ['slug', '[Fr]og [sp]ots a [sl]ug.', '雪路旁有一只戴围巾的小蛞蝓。'],
        ['fit', 'Can [Sl]ug fit?', '小蛞蝓打量着雪橇上的空位。'],
        ['ride', 'Hop on, [Sl]ug!', '两个伙伴一前一后坐上了雪橇。'],
        ['spin', 'The [sl]ed [sl]ips and [sp]ins!', '红雪橇在坡上转起了圈。'],
        ['plop', '[Pl]op! [Fr]og la[nd]s in a [dr]i[ft].', '青蛙一头栽进雪堆。'],
        ['tug', '[Sl]ug he[lp]s [Fr]og.', '小蛞蝓拉着围巾，把青蛙从雪里拉出来。'],
        ['grin', '[Fr]og and [Sl]ug [gr]in.', '两个伙伴坐回雪橇上，咧嘴笑了。']
      ]
    },
    {
      id: 'camp-trip', stage: 2, title: 'The Camp Trip',
      summary: '一阵风刮倒了帐篷，怎么办？',
      focus: ['camp', 'tent', 'gust', 'flat'],
      pages: [
        ['camp', '[Gl]en and [Fr]an ca[mp].', '格伦和弗兰背着行囊来露营。'],
        ['tent', '[Fr]an has a te[nt].', '弗兰搭起一顶黄色帐篷。'],
        ['lamp', '[Gl]en has a la[mp].', '格伦拎着一盏小提灯。'],
        ['gust', 'A gu[st] hits the te[nt].', '一阵风卷起落叶，帐篷被吹歪了。'],
        ['flat', '[Fl]ap, [fl]ap! The te[nt] is [fl]at.', '帐篷瘪了，两个孩子面面相觑。'],
        ['lift', '[Gl]en and [Fr]an li[ft] the te[nt].', '两人合力把帐篷支起来。'],
        ['pegs', '[Fr]an taps in the pegs.', '弗兰用小木槌敲紧地钉。'],
        ['rest', 'The te[nt] [st]a[nd]s! [Gl]en and [Fr]an re[st].', '夜幕降临，两人在稳稳的帐篷里休息。']
      ]
    },
    {
      id: 'chip-duck', stage: 3, title: 'Chip the Duck',
      summary: '小鸭把一条鱼送回池塘。',
      focus: ['Chip', 'duck', 'dish', 'fish'],
      pages: [
        ['duck', '[Ch]ip is a du[ck].', '小鸭奇普站在池塘边。'],
        ['dish', '[Ch]ip has a pink di[sh].', '奇普面前摆着一只粉红的深盘子。'],
        ['what', 'What is in the di[sh]?', '奇普低头一看，水面冒出一串泡泡。'],
        ['fish', 'A fi[sh]! The fi[sh] flips.', '一条小鱼从盘子里跃起。'],
        ['tip', '[Ch]ip tips the di[sh].', '奇普用嘴把盘子往池塘里倾斜。'],
        ['splash', 'Spla[sh]! The fi[sh] is in the pond.', '小鱼落进池塘，溅起水花。'],
        ['swim', '[Ch]ip swims wi[th] the fi[sh].', '奇普和小鱼并排游过睡莲。']
      ]
    },
    {
      id: 'big-ship', stage: 3, title: 'The Big Ship',
      summary: '大船翻了，小鸡找到了一艘新船。',
      focus: ['ship', 'chick', 'rings', 'which'],
      pages: [
        ['ship', 'Be[th] has a big [sh]ip.', '贝丝在湖边展示她的大玩具船。'],
        ['bell', 'A bell ri[ng]s. A [ch]i[ck] hops on.', '小铃铛响了，小鸡跳上甲板。'],
        ['duck', 'A du[ck] jumps on.', '小鸭也跳上了船。'],
        ['dog', '[Th]en the dog jumps on!', '大狗腾空一跃，也想上船！'],
        ['tip', 'Spla[sh]! The [sh]ip tips.', '小船翻了，三个伙伴都落进水里。'],
        ['which', '[Wh]i[ch] pet can swim?', '水花散去，水面上冒出了小脑袋。'],
        ['swim', 'The du[ck] swims. The dog swims.', '鸭子和大狗都游了起来。'],
        ['back', 'The [ch]i[ck] is on the dog!', '小鸡稳稳地坐在大狗的背上。']
      ]
    },
    {
      id: 'kate-bike', stage: 4, title: "Kate's Bike Ride",
      summary: '车胎瘪了，凯特还能骑回家吗？',
      focus: ['Kate', 'bike', 'tube', 'home'],
      pages: [
        ['bike', 'K[a]t[e] has a red b[i]k[e].', '凯特戴着头盔，扶着红色自行车。'],
        ['lake', 'K[a]t[e] r[i]d[e]s to the l[a]k[e].', '凯特沿着小路骑向湖边。'],
        ['stone', 'A st[o]n[e] is on the path.', '路中央有一块小石头。'],
        ['flat', 'Bump! The t[u]b[e] is flat.', '一阵颠簸，前轮瘪了。'],
        ['pump', 'M[i]k[e] has a pump.', '迈克带来一个打气筒。'],
        ['fix', 'K[a]t[e] pumps the t[u]b[e].', '凯特给车胎打足了气。'],
        ['home', 'K[a]t[e] and M[i]k[e] r[i]d[e] h[o]m[e].', '两个人迎着夕阳，一起骑车回家。']
      ]
    },
    {
      id: 'mole-cake', stage: 4, title: "The Mole's Cake",
      summary: '是谁把鼻尖伸进了鼹鼠的蛋糕？',
      focus: ['Mole', 'cake', 'nose', 'bite'],
      pages: [
        ['bake', 'M[o]l[e] b[a]k[e]s a c[a]k[e].', '鼹鼠烤了一个有红果子的蛋糕。'],
        ['hot', 'The c[a]k[e] is hot.', '刚出炉的蛋糕冒着热气。'],
        ['gate', 'The c[a]k[e] sits by the g[a]t[e].', '鼹鼠把蛋糕放在花园门边晾凉。'],
        ['nose', 'A pink n[o]s[e] p[o]k[e]s the c[a]k[e]!', '一个小鼻尖从栅栏后伸进奶油里！'],
        ['vole', 'V[o]l[e] has c[a]k[e] on his n[o]s[e]!', '田鼠探出头来，鼻尖上沾着奶油。'],
        ['cut', 'M[o]l[e] grins and cuts the c[a]k[e].', '鼹鼠笑着把蛋糕切开。'],
        ['bite', 'M[o]l[e] and V[o]l[e] t[a]k[e] a b[i]t[e].', '鼹鼠和田鼠一起尝了一口蛋糕。']
      ]
    },
    {
      id: 'boat-rain', stage: 5, title: 'A Boat in the Rain',
      summary: '下雨啦！一起把小船里的水舀出去。',
      focus: ['boat', 'sail', 'rain', 'scoop'],
      pages: [
        ['boat', 'J[ay] and L[ee] make a b[oa]t.', '杰和李一起造了一艘小船。'],
        ['sail', 'It has a gr[ee]n s[ai]l.', '他们挂起一面绿色的帆。'],
        ['lake', 'The b[oa]t sets s[ai]l.', '小船迎风出发。'],
        ['rain', 'R[ai]n hits the s[ai]l.', '雨滴噼里啪啦地落在帆上。'],
        ['fill', 'The b[oa]t fills with r[ai]n!', '船里积了好多雨水。'],
        ['cup', 'L[ee] has a cup. J[ay] has a sc[oo]p.', '李举起杯子，杰找来大勺。'],
        ['float', 'Sc[oo]p, sc[oo]p! The b[oa]t can fl[oa]t.', '水舀出去了，阳光下小船又漂起来了。']
      ]
    },
    {
      id: 'green-moon', stage: 5, title: 'The Green Moon',
      summary: '池塘里有一轮会跳的绿月亮。',
      focus: ['green', 'moon', 'feet', 'leap'],
      pages: [
        ['moon', 'A gr[ee]n m[oo]n is in the pond.', '林间的池塘里有一轮圆圆的绿月亮。'],
        ['lean', 'Fox l[ea]ns in.', '小狐狸俯身看着水面。'],
        ['reach', 'Can Fox r[ea]ch the m[oo]n?', '小狐狸伸出爪子，想摸摸月亮。'],
        ['feet', 'The m[oo]n has f[ee]t!', '两只小脚从绿月亮下面伸出来。'],
        ['leap', 'The m[oo]n can l[ea]p!', '绿月亮高高跳起，水珠四溅。'],
        ['frog', 'It is a gr[ee]n frog!', '原来是一只圆滚滚的青蛙！'],
        ['pals', 'Fox and Frog see the m[oo]n.', '小狐狸和青蛙靠在一起，看天上真正的月亮。']
      ]
    }
  ];

  function word(token) {
    const marks = [];
    let text = '';
    for (const part of token.split(/(\[\w+\])/)) {
      if (part.startsWith('[')) {
        const letters = part.slice(1, -1);
        marks.push({ start: text.length, letters });
        text += letters;
      } else text += part;
    }
    const punctuation = text.match(/[,.?!]+$/)?.[0] || '';
    return { text: text.slice(0, text.length - punctuation.length), punctuation, marks };
  }

  for (const book of books) {
    const vocabulary = new Map();
    book.pages = book.pages.map(([illustration, line, alt]) => {
      const words = line.split(' ').map(word);
      for (const w of words) vocabulary.set(w.text.toLowerCase(), w);
      return { illustration, alt, words };
    });
    book.focus = book.focus.map(text => ({ text, punctuation: '', marks: vocabulary.get(text.toLowerCase()).marks }));
    book.sight = [...vocabulary.keys()].filter(key => sightWords.has(key)).map(word);
  }
  return { stages, books };
})();
