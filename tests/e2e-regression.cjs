const assert = require('node:assert/strict');
const run = require('./browser.cjs');

const slugs = ['jobs', 'urban', 'cuddy', 'robinson', 'feifei'];
const jobs = '#list a[href="jobs/"]';
const step = k => '#tabs button[data-k="' + k + '"]';

async function contrast(page, text, surface) {
  const ratio = await page.evaluate(([text, surface]) => {
    function luminance(color) {
      const channels = color.match(/\d+/g).map(n => n / 255)
        .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    }
    const fg = luminance(getComputedStyle(document.querySelector(text)).color);
    const bg = luminance(getComputedStyle(document.querySelector(surface)).backgroundColor);
    return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
  }, [text, surface]);
  assert.ok(ratio >= 4.5, text + ' contrast ' + ratio);
}

async function singleLine(page, selector) {
  const fits = await page.locator(selector).evaluate(el =>
    el.clientWidth > 0 && el.scrollWidth <= el.clientWidth &&
    el.offsetHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)));
  assert.ok(fits, selector + ' must fit on one line at ' + page.viewportSize().width);
}

async function courses(page, done) {
  assert.equal(await page.locator('h2.sec').count(), 1);
  const links = await page.locator('#list a').evaluateAll(els => els.map(a => a.pathname));
  assert.deepEqual(links.sort(), slugs.map(s => '/' + s + '/').sort());
  assert.equal(await page.innerText(jobs + ' .note'), '已完成 ' + done + ' / 45 步');
}

async function ready(page, slug) {
  await page.waitForFunction(() => window.__M?.a instanceof HTMLAudioElement &&
    __M.a.readyState >= 1 && !__M.a.seeking && Number.isFinite(__M.a.duration));
  assert.equal(await page.evaluate(() => LESSON.slug), slug);
  assert.ok(await page.evaluate(() => __M.a.duration > 600 && __M.a.currentSrc.endsWith('.mp3')));
  assert.equal(await page.locator('#tabs button').count(), 5);
  assert.ok(await page.isVisible('#panel'));
  assert.ok(await page.isVisible('#panel h2'));
}

async function keyboard(page) {
  const focused = selector => page.evaluate(s => document.activeElement.matches(s), selector);
  await page.focus('#bSegs');
  await page.keyboard.press('Enter');
  assert.ok(await focused('#sheet .seglist button:first-child'));
  await page.keyboard.press('Shift+Tab');
  assert.ok(await focused('#sheet .seglist button:last-child'));
  await page.keyboard.press('Tab');
  assert.ok(await focused('#sheet .seglist button:first-child'));
  for (const [key, end] of [['Shift+Tab', 'last'], ['Tab', 'first']]) {
    await page.click('#sheet .sh-h');
    assert.ok(await focused('body'));
    await page.keyboard.press(key);
    assert.ok(await focused('#sheet .seglist button:' + end + '-child'));
  }
  await page.keyboard.press('Escape');
  assert.ok(await focused('#bSegs'));
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  assert.ok(await focused('#bSegs'));
  assert.ok(await page.evaluate(() => document.querySelector('#sheet').inert));
  await page.focus('#bRate');
  await page.keyboard.press('Space');
  assert.equal(await page.innerText('#rateTxt'), '0.75×');
  assert.ok(await page.evaluate(() => __M.paused()));
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  assert.ok(!await focused('#sheet *'));
  await page.click('#pSeg');
  assert.ok(await focused('#pSeg'));
  await page.keyboard.press('ArrowRight');
  await atSentence(page, 1);
  await page.keyboard.press('ArrowLeft');
  await atSentence(page, 0);
  await page.keyboard.press('r');
  assert.ok(await page.isVisible('#loopChip'));
  await page.focus('.tb-home');
  await page.keyboard.press('r');
  assert.ok(!await page.isVisible('#loopChip'));
  await page.click('#bPlay');
  console.log('PASS drawer focus, dismissal, selection and playback shortcuts on buttons and links');
}

async function inside(page, selectors) {
  const width = page.viewportSize().width;
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + width);
  for (const selector of selectors) {
    const el = page.locator(selector);
    await el.waitFor({state:'visible'});
    const box = await el.boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width &&
      box.y + box.height <= page.viewportSize().height, selector + ' at ' + width + ': ' + JSON.stringify(box));
  }
}

async function atSentence(page, id) {
  await page.waitForFunction(i => {
    const t = __M.a.currentTime - LESSON.sentences[i].s;
    return !__M.a.paused && !__M.a.seeking && t >= -0.05 && t < 1 && document.querySelector('#s'+i+'.cur');
  }, id);
}

// Skip the middle of the recording, then let real playback cross the boundary.
async function wraps(page, last, first) {
  await page.evaluate(i => { __M.a.currentTime = LESSON.sentences[i].e - 0.45; }, last);
  await page.waitForFunction(i => !__M.a.seeking && __M.a.currentTime > LESSON.sentences[i].e - 0.4, last);
  await atSentence(page, first);
}

async function player(page) {
  await page.click(step(2));
  await page.click('#bPlay');
  await page.waitForFunction(() => __M.a.currentTime > LESSON.sentences[0].s + 0.2);
  await page.click('#bPlay');
  assert.ok(await page.evaluate(() => __M.a.paused));
  await page.click('#bNext');
  await atSentence(page, 1);
  await page.click('#bPrev');
  await atSentence(page, 0);
  await page.click('#bRate');
  assert.equal(await page.evaluate(() => __M.a.playbackRate), 0.75);
  await page.click('#bRep');
  await wraps(page, 0, 0);
  await page.click('#bRep');
  assert.equal(await page.isVisible('#loopChip'), false);
  await page.click('#bAB');
  assert.equal(await page.innerText('#abTxt'), 'A…');
  await page.click('#bNext');
  await atSentence(page, 1);
  await page.click('#bAB');
  await atSentence(page, 0);
  await wraps(page, 1, 0);
  await page.click('#bAB');
  assert.equal(await page.innerText('#abTxt'), 'A-B');
  console.log('PASS real playback, pause, navigation, rate, sentence and A-B loops');
}

async function study(page) {
  await page.click(step(1));
  await page.focus('#dIn');
  for (const key of ['ArrowRight', 'ArrowLeft', 'r', 'Space']) await page.keyboard.press(key);
  assert.equal(await page.inputValue('#dIn'), 'r ');
  assert.ok(await page.evaluate(() => __M.paused() && !__lesson.st.repeat));
  const answer = await page.evaluate(() => LESSON.sentences[0].en.trim());
  await page.fill('#dIn', answer);
  await page.click('#dChk');
  assert.match(await page.innerText('#dRes'), /正确率 100%/);
  await page.fill('#dIn', answer + ' extra');
  await page.click('#dChk');
  assert.match(await page.innerText('#dRes'), /正确率 \d{1,2}%/);
  await page.click(step(2));
  assert.equal(await page.locator('#sents .sent').count(), 10);
  assert.equal((await page.textContent('#s0 .t-en')).trim(), answer);
  for (const mode of ['en','zh','bi']) {
    await page.click('#subMode [data-m="'+mode+'"]');
    assert.equal(await page.isVisible('#s0 .t-en'), mode !== 'zh');
    assert.equal(await page.isVisible('#s0 .t-zh'), mode !== 'en');
  }
  const word = page.locator('#s0 .w.v').first();
  await word.hover();
  // Opening the modal makes the transcript inert, so exercise the combined state here.
  await word.evaluate(el => el.classList.add('sel'));
  await contrast(page, '#s0 .w.sel:hover', '#s0 .w.sel:hover');
  await word.evaluate(el => el.classList.remove('sel'));
  await page.mouse.down();
  await contrast(page, '#s0 .w:hover:active', '#s0 .w:hover:active');
  await page.mouse.up();
  await contrast(page, '#s0 .w.sel', '#s0 .w.sel');
  await page.click('#shX');
  await page.click('#s3 .tm');
  await atSentence(page, 3);
  await page.click('#bPlay');
  await page.click('#vchips .chip:first-child');
  await page.click('#shAdd');
  await page.click('#shX');
  await page.click('#nextStep');
  await page.reload();
  await ready(page, 'jobs');
  assert.ok(await page.isVisible(step(2)+'.done'));
  assert.ok(await page.isVisible(step(3)+'.on'));
  const tab = await page.context().newPage();
  await tab.goto('/');
  await courses(tab, 1);
  assert.equal(await tab.innerText('#vc'), '1');
  await tab.click('a[href="vocab/"]');
  await tab.waitForURL('**/vocab/');
  assert.equal(await tab.innerText('#vlist .wd'), 'commencement');
  assert.equal(await tab.getByRole('button', {name:'朗读 commencement', exact:true}).count(), 2);
  assert.equal(await tab.locator('.spk svg[aria-hidden="true"]').count(), 2);
  await tab.click('#flip');
  assert.match(await tab.innerText('#back'), /毕业典礼/);
  assert.match(await tab.innerText('#back .ctx'), /原句/);
  await tab.setViewportSize({width:320, height:640});
  await tab.evaluate(() => document.fonts.ready);
  await singleLine(tab, '.vrow .wd');
  await singleLine(tab, '.vrow .due');
  await tab.close();
  console.log('PASS dictation, subtitles, seek, reload, progress and vocabulary in a second tab');
}

async function segmentLabels(page) {
  await page.goto('/cuddy/?src=mock');
  await page.evaluate(() => {
    __lesson.P.done[11] = [1,1,1,1,1];
    __lesson.P.done[12] = [1,1,1,0,0];
    __lesson.selSeg(11);
  });
  await page.click('#bSegs');
  for (const width of [320,360,1200]) {
    await page.setViewportSize({width, height:800});
    await singleLine(page, '#segNo');
    await singleLine(page, '#tbSeg');
    await singleLine(page, '#segs .all em');
    await singleLine(page, '.seglist .on em');
  }
  console.log('PASS segment selector, completion and progress labels');
}

async function layouts(page) {
  for (const width of [1280,1024,1120,390]) {
    await page.setViewportSize({width, height:width === 390 ? 844 : 800});
    await page.goto('/');
    await inside(page, [jobs, '#list a:first-child h3']);
    await page.click(jobs);
    await page.waitForURL('**/jobs/');
    await ready(page, 'jobs');
    await page.click(step(2));
    await inside(page, ['#bSegs','#bPrev','#bRep','#bPlay','#bNext','#bAB','#bRate']);
    await page.click('#bPlay');
    // Wheel away from the playing sentence, including after any automatic scroll.
    await page.mouse.move(width * 0.8, 400);
    for (let attempt = 0; attempt < 5 && !await page.isVisible('#toCur'); attempt++) {
      await page.mouse.wheel(0, 3000);
      await page.waitForTimeout(250);
    }
    await inside(page, ['#toCur']);
    await page.click('#toCur');
    await page.waitForFunction(() => document.querySelector('#toCur').hidden);
    await page.goto('/vocab/');
    await inside(page, ['#flip']);
    console.log('PASS layout and return-to-sentence at', width);
  }
}

async function corrupt(page) {
  for (const raw of ['{', 'null', '42', '"bad"', '[null]', '{"done":{"1":"corrupt"}}',
    '{"seg":"x","step":[],"done":[],"t":true,"draft":false,"dict":"bad"}']) {
    await page.evaluate(value => {
      localStorage.setItem('en.jobs.p', value);
      localStorage.setItem('en.vocab.v1', value);
    }, raw);
    await page.goto('/');
    await courses(page, 0);
    await page.goto('/jobs/');
    await ready(page, 'jobs');
    assert.ok(await page.isVisible(step(0)+'.on'));
    assert.equal(await page.locator('#tabs .done').count(), 0);
    await page.goto('/vocab/');
    assert.ok(await page.isVisible('#vlist .empty'));
    assert.equal(await page.innerText('#sAll'), '0');
  }
  await page.evaluate(() => localStorage.setItem('en.vocab.v1', JSON.stringify({
    bad:null, good:{w:'good', due:0, iv:0, added:1}
  })));
  await page.reload();
  assert.equal(await page.innerText('#vlist .wd'), 'good');
  assert.equal(await page.innerText('#sAll'), '1');
  console.log('PASS malformed storage on home, lesson and vocabulary pages');
}

run(async page => {
  await page.goto('/');
  await courses(page, 0);
  await contrast(page, '.tag', 'body');
  await page.click(jobs);
  await page.waitForURL('**/jobs/');
  await ready(page, 'jobs');
  await contrast(page, '#panel .how', '#panel');
  assert.deepEqual(await page.evaluate(() => [__M.a.preload, __M.a.currentTime]), ['metadata', 0]);
  assert.ok(await page.evaluate(() => __M.time() === LESSON.segments[0].s));
  await keyboard(page);
  await page.click('#pSeg');
  await atSentence(page, 0);
  const track = await page.locator('#timebar').boundingBox();
  await page.mouse.click(track.x + track.width - 3, track.y + track.height / 2);
  await page.waitForFunction(() => __M.paused() && __M.time() >= LESSON.segments[0].e - 0.05);
  assert.equal(await page.innerText('#lc'), '0');
  assert.equal(await page.evaluate(() => __lesson.P.listens[1] || 0), 0);
  await player(page);
  await study(page);
  for (const slug of slugs.slice(1)) {
    await page.goto('/'+slug+'/');
    await ready(page, slug);
  }
  console.log('PASS homepage navigation and MP3 metadata for all five lessons');
  await layouts(page);
  await corrupt(page);
  await segmentLabels(page);
}).catch(e => {console.error(e); process.exitCode=1;});
