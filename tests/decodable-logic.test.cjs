const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function load(script, name) {
  const file = path.join(__dirname, '../site/decodable', script);
  return vm.runInNewContext(fs.readFileSync(file, 'utf8') + '\n' + name, {}, { filename: file });
}
const { books, stages } = load('books.js', 'Storybooks');

// Independent of the reader's annotations. Parse a single syllable with a
// restricted onset, nucleus and coda, after trying a normal inflection.
const sight = new Set('the a is in on to and i it of he she we me be my no go so was his has said you are for do into see look like little all one two they her here there what want come some have love put from by or'.split(' '));
const starts = 'bl br cl cr dr fl fr gl gr pl pr sc sk sl sm sn sp st sw tr tw scr spl spr str'.split(' ');
const ends = 'ft ld lf lk lp lt mp nd nk nt sk sp st'.split(' ');
const digraphs = ['sh', 'ch', 'th', 'wh', 'ck', 'ng'];
const teams = ['ee', 'ea', 'ai', 'ay', 'oa', 'oo'];
const exceptions = new Set(`give live done gone move lose prove shove glove dove once were
  walk talk chalk stalk full pull push bull busy cold old gold told sold hold
  find kind mind wind wild child mild most post host both soft only roll poll toll
  great bread head dead deaf sweat break steak sew does says son won ton
  book good foot wood cook took hook look flood blood door floor word work
  could would should friend because where who why how write right buses gases`.split(/\s+/));

function stems(root) {
  if (/(ss|zz|x|sh|ch)es$/.test(root)) return [root, root.slice(0, -2)];
  // Keep final -ss intact, but allow nose + s. Buses and gases are exceptions.
  if (root.endsWith('s') && !root.endsWith('ss')) return [root, root.slice(0, -1)];
  return [root];
}

function parse(text, stage) {
  const word = text.toLowerCase();
  if (sight.has(word)) return [];
  const root = word.replace(/'s$/, '');
  for (const stem of stems(root)) {
    if (exceptions.has(root) || exceptions.has(stem) || stem.endsWith('all')) continue;
    const parts = /^([^aeiou]*)([aeiou][aeiouy]?)([^aeiou]*)(e?)$/.exec(stem);
    if (!parts) continue;
    const [, onset, vowel, coda, silent] = parts;
    const single = /^[bcdfghjklmnpqrstvwxyz]$/;
    const validStart = single.test(onset) || (stage >= 2 && starts.includes(onset)) ||
      (stage >= 3 && ['sh', 'ch', 'th', 'wh'].includes(onset));
    if (!validStart || /^([cg][ei]|wa[^xy])/.test(stem)) continue;
    const simpleEnd = /^[bdfgklmnpstvxz]$/.test(coda);
    if (silent) {
      if (stage < 4 || !/^[aiou]$/.test(vowel) || !simpleEnd || coda === 'g') continue;
    } else {
      if (vowel.length > 1 && (stage < 5 || !teams.includes(vowel))) continue;
      const validEnd = simpleEnd || /^(ff|ll|ss|zz)$/.test(coda) ||
        (stage >= 2 && ends.includes(coda)) || (stage >= 3 && ['sh', 'ch', 'th', 'ck', 'ng'].includes(coda)) ||
        (!coda && vowel.length === 2);
      if (!validEnd) continue;
    }
    if (stage === 1) return [vowel];
    if (stage === 2) return [onset, coda].filter(s => starts.includes(s) || ends.includes(s));
    if (stage === 3) return [onset, coda].filter(s => digraphs.includes(s));
    if (stage === 4) return silent ? [vowel, 'e'] : [];
    return teams.includes(vowel) ? [vowel] : [];
  }
  return null;
}

test('the checker rejects premature patterns and out-of-list irregular words', () => {
  for (const [word, stage] of [['hill', 1], ['runs', 1], ["Sam's", 1], ['sled', 2], ['tent', 2],
    ['duck', 3], ['which', 3], ['rings', 3], ['rides', 4], ['tube', 4], ['boat', 5], ['day', 5]]) {
    assert.ok(parse(word, stage), word);
    if (stage > 1) assert.equal(parse(word, stage - 1), null, word);
  }
  assert.deepEqual(parse('all', 1), []);
  assert.deepEqual(parse('look', 1), []);
  for (const word of ['friend', 'because', 'give', 'girl', 'rainbow', 'why', 'bread', 'blue', 'know',
    'ball', 'tall', 'small', 'calls', 'gem', 'gin', 'cage', 'page', 'huge', 'stages', 'says', 'buses', 'gases',
    'told', 'sold', 'hold', 'cold', 'child', 'mild', 'post', 'host', 'roll', 'poll', 'toll', 'chalk', 'stalk',
    'book', 'good', 'foot', 'wood', 'cook', 'took', 'hook', 'looks', 'dead', 'deaf', 'sweat', 'glove', 'dove']) {
    assert.equal(parse(word, 5), null, word);
  }
});

test('inflections preserve double s and use only the supported plural endings', () => {
  assert.deepEqual(stems('kiss'), ['kiss']);
  assert.deepEqual(parse('kisses', 1), ['i']);
  assert.deepEqual(parse('boxes', 1), ['o']);
  assert.deepEqual(parse('dishes', 3), ['sh']);
  assert.deepEqual(parse('bakes', 4), ['a', 'e']);
  for (const [word, vowel] of [['noses', 'o'], ['roses', 'o'], ['closes', 'o'], ['chases', 'a']]) {
    assert.equal(parse(word, 3), null, word);
    assert.deepEqual(parse(word, 4), [vowel, 'e'], word);
  }
});

test('five stages with two distinct books each and 6–8 short pages', () => {
  assert.equal(stages.length, 5);
  assert.equal(books.length, 10);
  assert.equal(new Set(books.map(b => b.id)).size, 10);
  for (let stage = 1; stage <= 5; stage++) assert.equal(books.filter(b => b.stage === stage).length, 2);
  for (const book of books) {
    assert.ok(book.pages.length >= 6 && book.pages.length <= 8, book.title);
    for (const page of book.pages) {
      const count = page.words.filter(w => /[.?!]/.test(w.punctuation)).length;
      assert.ok(count === 1 || count === 2, book.title);
      assert.match(page.words.at(-1).punctuation, /[.?!]/);
      assert.ok(page.illustration && page.alt, book.title);
    }
  }
});

test('titles, story text and warm-ups respect each stage and mark precisely its target letters', () => {
  const errors = [];
  for (const { title, pages, stage, focus, sight: chips } of books) {
    function check(text, where, marks) {
      const expected = parse(text, stage);
      const label = stage + ' · ' + title + ' · ' + where + ' · ' + text;
      if (!expected) errors.push(label + ' is outside the stage');
      else if (marks) {
        const actual = marks.map(m => text.slice(m.start, m.start + m.letters.length).toLowerCase());
        if (expected.join() !== actual.join()) errors.push(label + ' expected [' + expected + '] got [' + actual + ']');
      }
    }
    for (const word of title.split(' ')) check(word, 'title');
    const vocabulary = new Set();
    pages.forEach((page, i) => {
      for (const w of page.words) {
        check(w.text, 'page ' + (i + 1), w.marks);
        vocabulary.add(w.text.toLowerCase());
      }
    });
    assert.ok(focus.length && chips.length);
    for (const w of [...focus, ...chips]) {
      check(w.text, 'warm-up', w.marks);
      assert.equal(w.punctuation, '', title + ' warm-up ' + w.text);
      assert.ok(vocabulary.has(w.text.toLowerCase()), title + ' missing ' + w.text);
    }
    for (const w of focus) assert.ok(w.marks.length, w.text);
    assert.deepEqual(new Set(chips.map(w => w.text)), new Set([...vocabulary].filter(w => sight.has(w))));
  }
  assert.equal(errors.length, 0, errors.join('\n'));
});

test('illustration alt text stays inside the SVG label', () => {
  const { paint } = load('art.js', 'StoryArt');
  const svg = paint(books[0], { ...books[0].pages[0], alt: 'Sam & "Cat" <hat>' });
  assert.match(svg, /aria-label="Sam &amp; &quot;Cat&quot; &lt;hat&gt;"/);
});

test('every cover and page renders a distinct inline SVG with unique IDs', () => {
  const { paint } = load('art.js', 'StoryArt');
  const ids = new Set();
  const drawings = new Set();
  for (const book of books) {
    for (const page of [null, ...book.pages]) {
      const label = book.title + ' · ' + (page?.illustration || 'cover');
      const svg = paint(book, page);
      assert.match(svg, /^<svg[\s\S]*<path[\s\S]*<\/svg>$/, label);
      assert.doesNotMatch(svg, /undefined|NaN|=>|<image\b|<script\b/, label);
      for (const [, id] of svg.matchAll(/\bid="([^"]+)"/g)) {
        assert.ok(!ids.has(id), label + ' repeats ' + id);
        ids.add(id);
      }
      const drawing = svg.split('</defs>')[1].split('<rect width="600"')[0];
      assert.ok(!drawings.has(drawing), label + ' repeats an illustration');
      drawings.add(drawing);
    }
  }
});
