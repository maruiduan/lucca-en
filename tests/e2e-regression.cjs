const assert = require('node:assert/strict');
const run = require('./browser.cjs');

const slugs = ['jobs', 'urban', 'cuddy', 'robinson', 'feifei'];
const jobs = '#list a[href="jobs/"]';
const step = k => '#tabs button[data-k="' + k + '"]';

async function courses(page, done) {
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
  await tab.click('#flip');
  assert.match(await tab.innerText('#back'), /毕业典礼/);
  await tab.close();
  console.log('PASS dictation, subtitles, seek, reload, progress and vocabulary in a second tab');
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
  await page.click(jobs);
  await page.waitForURL('**/jobs/');
  await ready(page, 'jobs');
  await player(page);
  await study(page);
  for (const slug of slugs.slice(1)) {
    await page.goto('/'+slug+'/');
    await ready(page, slug);
  }
  console.log('PASS homepage navigation and MP3 metadata for all five lessons');
  await layouts(page);
  await corrupt(page);
}).catch(e => {console.error(e); process.exitCode=1;});
