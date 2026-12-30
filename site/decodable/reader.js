(() => {
  const { books, stages } = Storybooks;
  const { LS, esc } = EN;
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const book = books.find(b => b.id === params.get('book'));
  const key = 'en.decodable.';
  const finished = id => key + 'finished.' + id;
  const stamp = '<span class="stamp">读完啦<span lang="en">Finished</span></span>';
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16l-7-7m7 7-7 7"/></svg>';

  function card(b) {
    return `<a class="book" href="?book=${b.id}">
      <div class="book-cover">${StoryArt.paint(b)}<span class="imprint" hidden>${stamp}</span></div>
      <div class="caption"><h3 lang="en">${esc(b.title)}</h3>${arrow}<p>${esc(b.summary)}</p></div>
    </a>`;
  }

  function shelf() {
    $('stages').innerHTML = stages.map(({ zh, en, patterns }, i) => `
      <section class="stage" aria-labelledby="stage-${i}">
        <header>
          <div class="edition"><span lang="en">Stage 0${i + 1}</span><span>第 ${i + 4} 周</span></div>
          <h2 id="stage-${i}">${zh}<span lang="en">${en}</span></h2>
          <p lang="en">${patterns}</p>
        </header>
        ${books.filter(b => b.stage === i + 1).map(card).join('')}
      </section>`).join('');
    function updateStamps() {
      for (const b of books) {
        const imprint = document.querySelector(`[href="?book=${b.id}"] .imprint`);
        imprint.hidden = LS.get(finished(b.id), false) !== true;
      }
    }
    updateStamps();
    window.addEventListener('pageshow', updateStamps);
    window.addEventListener('storage', updateStamps);
    const guide = $('guide');
    $('guide-open').addEventListener('click', () => guide.showModal());
    guide.addEventListener('click', e => {
      if (e.target !== guide) return;
      const { left, right, top, bottom } = guide.getBoundingClientRect();
      if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) guide.close();
    });
  }
  if (!book) return shelf();

  const reader = $('reader');
  const read = $('read');
  const spread = document.querySelector('.spread');
  let index = Number(params.get('page')) - 1;
  if (!Number.isInteger(index) || !book.pages[index]) index = 0;
  let rate = Number(document.querySelector('.speed [aria-pressed=true]').dataset.rate);

  function wordButton({ text, marks, punctuation }) {
    let letters = '';
    let end = 0;
    for (const [i, mark] of marks.entries()) {
      letters += esc(text.slice(end, mark.start));
      if (book.stage === 4 && !i) letters += '<span class="pair">';
      end = mark.start + mark.letters.length;
      letters += `<span class="${book.stage === 4 && i ? 'silent' : 'target'}">${esc(text.slice(mark.start,end))}</span>`;
    }
    if (book.stage === 4 && marks.length) {
      letters += '<svg class="bridge" aria-hidden="true" viewBox="0 0 60 16" preserveAspectRatio="none"><path d="M58 14Q30-10 2 14"/></svg></span>';
    }
    return `<button class="word" type="button" aria-label="${esc(text)}">${letters}${esc(text.slice(end))}${punctuation}</button>`;
  }

  function phonics(on) {
    $('phonics').setAttribute('aria-pressed', String(on));
    reader.classList.toggle('highlight', on);
  }
  function readState(playing) {
    read.setAttribute('aria-pressed', String(playing));
    const icon = playing ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="1"/></svg>' : EN.SPK;
    read.innerHTML = icon + '朗读本页';
  }

  // Each tap owns its listeners and timer. cancel() may dispatch an error
  // after a new utterance has already started.
  let current = null;
  function cancelSpeech() {
    try { window.speechSynthesis.cancel(); } catch { /* The engine may be unavailable. */ }
  }
  function stop() {
    if (!current) return;
    const previous = current;
    current = null;
    clearTimeout(previous.timer);
    previous.active?.classList.remove('speaking');
    if (previous.page) readState(false);
    if (previous.speech) cancelSpeech();
  }

  function speak(buttons, page) {
    stop();
    const run = { page, started: false };
    current = run;
    if (page) readState(true);
    const offsets = [];
    let text = '';
    for (const button of buttons) {
      if (text) text += ' ';
      offsets.push(text.length);
      text += page ? button.textContent : button.getAttribute('aria-label');
    }

    function mark(i, delay = page ? 375 / rate : 800) {
      if (current !== run) return;
      clearTimeout(run.timer);
      run.active?.classList.remove('speaking');
      run.active = buttons[i];
      run.active.classList.add('speaking');
      // Show the first word immediately, but wait for the voice before timing it.
      if (run.speech && !run.started) return;
      const pause = page && /[.!?]$/.test(run.active.textContent) ? 210 / rate : 0;
      run.timer = setTimeout(() => {
        if (current !== run) return;
        if (i + 1 < buttons.length) mark(i + 1);
        // Never cut off a slow voice just because the last estimate elapsed.
        else if (run.speech && (speechSynthesis.speaking || speechSynthesis.pending)) {
          run.timer = setTimeout(stop, 10000);
        } else stop();
      }, delay + pause);
    }

    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return mark(0);
    const u = EN.utterance(text, rate);
    run.speech = u;
    mark(0);
    const active = () => current === run && run.speech === u;
    function start() {
      if (!active() || run.started) return;
      run.started = true;
      mark(0);
    }
    u.onstart = start;
    u.onboundary = event => {
      if (!active()) return;
      if (!run.started) start();
      if (event.name === 'sentence') return;
      for (let i = offsets.length - 1; i >= 0; i--) {
        if (offsets[i] <= event.charIndex) return mark(i, 950 / rate);
      }
    };
    u.onend = () => {
      if (!active()) return;
      run.speech = null;
      stop();
    };
    function fallback() {
      if (!active()) return;
      run.speech = null;
      if (!run.started) mark(0);
    }
    u.onerror = fallback;
    try {
      if (speechSynthesis.paused) speechSynthesis.resume();
      speechSynthesis.speak(u);
    } catch { return fallback(); }
    // mark() replaces this watchdog with the word timer when speech starts.
    // Some engines start synchronously, others silently drop the utterance.
    if (active() && !run.started) {
      run.timer = setTimeout(() => {
        if (!active() || run.started) return;
        fallback(); // Ignore cancellation events before calling cancel().
        cancelSpeech();
      }, 1800);
    }
  }

  function paintPage() {
    const page = book.pages[index];
    const last = index === book.pages.length - 1;
    $('picture').innerHTML = StoryArt.paint(book, page) + (last ? stamp : '');
    const sentences = [];
    let words = [];
    for (const word of page.words) {
      words.push(wordButton(word));
      if (/[.?!]$/.test(word.punctuation)) {
        sentences.push('<p>' + words.join(' ') + '</p>');
        words = [];
      }
    }
    if (words.length) sentences.push('<p>' + words.join(' ') + '</p>');
    $('story').innerHTML = sentences.join(' ');
    $('prev').disabled = index === 0;
    $('next').hidden = last;
    $('return').hidden = !last;
    $('counter').textContent = `${index + 1} / ${book.pages.length}`;
    if (last) LS.set(finished(book.id), true);
  }

  function turn(step) {
    if (!book.pages[index + step]) return;
    stop();
    const focus = document.activeElement;
    index += step;
    paintPage();
    params.set('page', String(index + 1));
    history.replaceState(null, '', '?' + params);
    if (focus === $('next') && focus.hidden) $('return').focus({ preventScroll: true });
    if ((focus === $('prev') && focus.disabled) || focus === $('return')) $('next').focus({ preventScroll: true });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const el of [$('picture'), $('story')]) {
        el.animate([{ opacity: .6, transform: `translateX(${step * 5}px)` }, { opacity: 1, transform: 'none' }], 180);
      }
    }
  }

  document.title = book.title + ' · 自然拼读小绘本';
  $('location').textContent = '第 ' + book.stage + ' 阶 · ' + stages[book.stage - 1].zh;
  $('guide-open').hidden = $('shelf').hidden = true;
  document.querySelector('.back').hidden = reader.hidden = false;
  $('book-title').textContent = book.title;
  $('focus').innerHTML = book.focus.map(wordButton).join('');
  $('sight').innerHTML = book.sight.map(wordButton).join('');
  phonics(LS.get(key + 'phonics', false) === true);
  readState(false);
  paintPage();

  reader.addEventListener('click', e => {
    const button = e.target.closest('.word');
    if (button) speak([button], false);
  });
  read.addEventListener('click', () => {
    if (current?.page) stop();
    else speak([...$('story').querySelectorAll('.word')], true);
  });
  $('phonics').addEventListener('click', () => {
    const on = !reader.classList.contains('highlight');
    phonics(on);
    LS.set(key + 'phonics', on);
  });
  const speeds = document.querySelectorAll('.speed button');
  for (const button of speeds) {
    button.addEventListener('click', () => {
      if (rate === Number(button.dataset.rate)) return;
      rate = Number(button.dataset.rate);
      for (const b of speeds) b.setAttribute('aria-pressed', String(b === button));
      if (current?.page) speak([...$('story').querySelectorAll('.word')], true);
    });
  }
  $('next').addEventListener('click', () => turn(1));
  $('prev').addEventListener('click', () => turn(-1));
  window.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      turn(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  let start;
  spread.addEventListener('touchstart', e => {
    const t = e.touches[0];
    start = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, id: t.identifier } : null;
  }, { passive: true });
  spread.addEventListener('touchend', e => {
    if (!start) return;
    const end = Array.from(e.changedTouches).find(t => t.identifier === start.id);
    if (!end) return;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    start = null;
    if (Math.abs(dx) > Math.max(48, 1.5 * Math.abs(dy))) turn(dx < 0 ? 1 : -1);
  }, { passive: true });
  spread.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})();
