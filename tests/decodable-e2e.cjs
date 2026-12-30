// Run with node tests/decodable-e2e.cjs, or set SITE_ROOT to a stamped build.
const assert = require('node:assert/strict');
const run = require('./browser.cjs');

async function layout(page) {
  const result = await page.evaluate(async () => {
    await document.fonts.ready;
    const root = document.documentElement;
    const passage = document.querySelector('#story');
    return {
      width: root.scrollWidth, viewport: innerWidth,
      paper: getComputedStyle(document.body).backgroundColor,
      linesFit: [...passage.children].every(p => p.scrollWidth <= p.clientWidth + 1)
    };
  });
  assert.ok(result.width <= result.viewport && result.linesFit, page.url() + ' ' + JSON.stringify(result));
  assert.equal(result.paper, 'rgb(251, 248, 240)');
}

async function touch(client, element, delta = 0) {
  await element.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await element.boundingBox();
  const point = { x: x + width / 2, y: y + height / 2 };
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  if (delta) await client.send('Input.dispatchTouchEvent', {
    type: 'touchMove', touchPoints: [{ ...point, x: point.x + delta }]
  });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function collection(page, width, height) {
  await page.setViewportSize({ width, height });
  const phone = width === 390;
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: phone });
  await page.emulateMedia({ colorScheme: phone ? 'dark' : 'light', reducedMotion: phone ? 'reduce' : 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  const entry = page.locator('a.storybook-link[href="decodable/"]');
  assert.match(await entry.textContent(), /自然拼读小绘本 · Decodable Storybooks/);
  assert.ok(await entry.evaluate(link => {
    const { bottom } = link.getBoundingClientRect();
    return bottom <= innerHeight && bottom <= document.querySelector('h2.sec').getBoundingClientRect().top;
  }));
  await entry.click();
  await page.waitForURL('**/decodable/');
  await layout(page);
  assert.equal(await page.locator('.stage').count(), 5);
  assert.equal(await page.locator('.book .book-cover .painting').count(), 10);
  assert.equal(await page.locator('.book .stamp:visible').count(), 0);
  await page.click('#guide-open');
  assert.ok(await page.isVisible('#guide'));
  await page.click('#guide-title');
  assert.ok(await page.isVisible('#guide'));
  await page.mouse.click(4, 4);
  assert.ok(await page.isHidden('#guide'));
  await page.click('#guide-open');
  await page.keyboard.press('Escape');
  assert.ok(await page.isHidden('#guide'));
  const links = await page.locator('.book').evaluateAll(els => els.map(a => a.getAttribute('href')));
  assert.equal(new Set(links).size, 10);
  let total = 0;
  for (const href of links) {
    const card = page.locator(`.book[href="${href}"]`);
    const title = await card.locator('h3').textContent();
    await card.click();
    await page.waitForURL(url => url.search === href);
    assert.equal(await page.textContent('#book-title'), title);
    assert.equal(await page.locator('.home').evaluate(a => a.pathname), '/');
    assert.ok(await page.isDisabled('#prev'));
    const pages = Number((await page.textContent('#counter')).split('/')[1]);
    assert.ok(pages >= 6 && pages <= 8);
    const chip = page.locator('#focus button').first();
    await chip.click();
    assert.ok(await chip.evaluate(el => el.classList.contains('speaking')));
    const first = page.locator('#story button').first();
    if (phone) await touch(client, first);
    else await first.click();
    await page.locator('#story .speaking').waitFor();
    assert.equal(await page.locator('#focus .speaking').count(), 0);
    const pressed = () => page.getAttribute('#phonics', 'aria-pressed');
    if ((await pressed()) === 'true') await page.click('#phonics');
    assert.equal(await page.locator('.bridge:visible').count(), 0);
    await page.click('#phonics');
    assert.equal(await pressed(), 'true');
    assert.equal(await page.locator('#focus .target').first().evaluate(el => getComputedStyle(el).color), 'rgb(155, 51, 37)');
    if (title.includes('Bike') || title.includes('Cake')) {
      assert.ok(await page.isVisible('#story .bridge'));
      assert.equal(await page.locator('#story .silent').first().textContent(), 'e');
    }
    // Both directions, including the touch path on a real Chromium touch event.
    if (phone) await touch(client, page.locator('#picture'), -100);
    else await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.querySelector('#counter').textContent.startsWith('2 /'));
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.textContent('#counter'), '1 / ' + pages);
    for (let n = 1; n <= pages; n++) {
      if (n > 1) await page.click('#next');
      assert.equal(await page.textContent('#counter'), n + ' / ' + pages);
      assert.ok(await page.isVisible('#picture svg[role=img][aria-label]'));
      assert.ok(await page.isVisible('#story button'));
      assert.equal(await page.isVisible('#picture .stamp'), n === pages);
      await layout(page);
    }
    total += pages;
    await page.reload();
    assert.equal(await pressed(), 'true');
    assert.ok(await page.isVisible('#picture .stamp'));
    assert.match(await page.textContent('#picture .stamp'), /读完啦.*Finished/);
    await page.click('#return');
    await page.waitForURL('**/decodable/');
    assert.ok(await card.locator('.stamp').isVisible());
  }
  await page.reload();
  assert.equal(await page.locator('.book .stamp:visible').count(), 10);
  await layout(page);
  await client.detach();
  console.log('PASS shelf, taps, highlights, navigation, ' + total + ' pages and saved stamps at ' + width + '×' + height);
}

async function speech(page) {
  // Check the boundary and cancellation paths without depending on installed OS voices.
  await page.clock.install();
  await page.addInitScript(() => {
    const synth = {
      voices: [],
      getVoices() { return this.voices; },
      speak(u) { this.last = u; this.speaking = true; if (this.autoStart) u.onstart(); },
      cancel() { this.speaking = false; this.last?.onerror(); }
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  });
  await page.goto('/decodable/?book=sam-red-hat');
  await page.evaluate(() => {
    speechSynthesis.voices = [{ name: 'Other', lang: 'en-GB' }, { name: 'Ava', lang: 'en-US' }];
  });
  const read = page.getByRole('button', { name: '朗读本页', exact: true });
  await read.click();
  await page.clock.fastForward(1000);
  assert.equal(await read.getAttribute('aria-pressed'), 'true');
  assert.equal(await read.textContent(), '朗读本页');
  assert.equal(await page.textContent('.speaking'), 'Sam');
  const [line, rate, lang, name] = await page.evaluate(() => {
    const u = speechSynthesis.last;
    speechSynthesis.autoStart = true;
    u.onstart();
    u.onboundary({ name: 'word', charIndex: u.text.indexOf('red') });
    return [u.text, u.rate, u.lang, u.voice.name];
  });
  assert.equal(line, 'Sam has a red hat.');
  assert.ok(rate < 1);
  assert.equal(lang, 'en-US');
  assert.equal(name, 'Ava');
  assert.equal(await page.textContent('.speaking'), 'red');
  await page.click('.speed [data-rate="1"]');
  assert.equal(await page.evaluate(() => speechSynthesis.last.rate), 1);
  await page.click('#next');
  assert.equal(await page.evaluate(() => speechSynthesis.speaking), false);
  await page.evaluate(() => speechSynthesis.last.onboundary({ name: 'word', charIndex: 0 }));
  assert.equal(await page.locator('.speaking').count(), 0);
  for (const selector of ['.speed [aria-pressed=true]', '#prev']) {
    await page.hover(selector);
    assert.equal(await page.locator(selector).evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 253, 248)');
  }
  await page.locator('#story button').last().click();
  assert.equal(await page.evaluate(() => speechSynthesis.last.text), 'tips');
  // The engine accepts the request but never reports a start or error.
  await page.evaluate(() => {
    speechSynthesis.last.onend();
    Object.assign(speechSynthesis, {
      paused: true,
      resume() { this.paused = false; },
      speak(u) { this.last = u; this.pausedAtSpeak = this.paused; },
      cancel() { this.cancelled = true; this.last.onend(); }
    });
  });
  await read.click();
  assert.equal(await page.evaluate(() => speechSynthesis.pausedAtSpeak), false);
  assert.equal(await page.textContent('.speaking'), 'The');
  await page.clock.fastForward(1900);
  assert.equal(await page.evaluate(() => speechSynthesis.cancelled), true);
  await page.waitForFunction(() => document.querySelector('.speaking')?.textContent === 'hat');
  assert.equal(await read.getAttribute('aria-pressed'), 'true');
  await page.clock.runFor(1200);
  assert.equal(await read.getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('.speaking').count(), 0);

  await page.evaluate(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
  });
  await read.click();
  await page.waitForFunction(() => document.querySelector('.speaking')?.textContent === 'hat');
  await page.waitForFunction(() => document.querySelector('#read').getAttribute('aria-pressed') === 'false');
  assert.equal(await page.locator('.speaking').count(), 0);
  console.log('PASS English voice, punctuation, page speed, word boundaries, cancellation and stalled or missing speech');
}

run(async page => {
  await collection(page, 390, 844);
  await collection(page, 1440, 900);
  await speech(page);
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
