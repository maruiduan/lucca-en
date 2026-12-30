// Dependency-free regression checks against the production functions.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require('node:path').join(__dirname,'../site/assets/lesson.js'),'utf8');
function harness() {
  const nodes = new Map();
  const timers = new Map(); let nextTimer = 0;
  const c = {Blob,Map,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},console,
    setTimeout:fn=>{timers.set(++nextTimer,fn);return nextTimer},clearTimeout:id=>timers.delete(id),
    $:s=>{if(!nodes.has(s))nodes.set(s,{classList:{add(){},toggle(){}},textContent:'',innerHTML:''});return nodes.get(s)},
    S:[{s:0,e:1,en:'I was eighteen.',zh:''}],P:{dict:{}},st:{seg:0,step:3,shId:0,onStop:null,interactionVersion:0},
    esc:s=>s,saveP(){},seg:()=>({from:0,to:0}),segIds:()=>[0],markDone(){},toast(){},
    updShadowBig(){},drawWave(){},document:{hidden:false},IDB:{async put(k,b){c.saved.push(k);return true}},saved:[],
    SEG:[{}],resetLoops(){},renderSegs(){},setCur(){},updLoopChip(){},segEnd(){},
    M:{run:false,pause(){this.run=false},play(){this.run=true},paused(){return !this.run},seek(t){this.t=t}},
    navigator:{mediaDevices:{getUserMedia:async()=>c.newStream()}},window:{},
    streams:[],newStream(){const s={stopped:0,getTracks:()=>[{stop(){s.stopped++}}]};c.streams.push(s);return s},
    starts:0,recorders:[],Audio:class{pause(){this.paused=true}play(){c.audio=this;c.plays++;return Promise.resolve()}},plays:0};
  c.MediaRecorder=c.window.MediaRecorder=class {
    constructor(stream){this.state='inactive';this.stream=stream;this.mimeType='audio/webm';c.recorders.push(this)}
    start(){this.state='recording';c.starts++}stop(){this.state='inactive'}
    finish(){this.ondataavailable({data:new Blob(['audio'])});this.onstop()}
  };
  vm.createContext(c);
  vm.runInContext(source.slice(source.indexOf('function userSeek('),source.indexOf('/* blind-listen counter')),c);
  vm.runInContext(source.slice(source.indexOf('function bindNext('),source.indexOf('function renderPanel(')),c);
  vm.runInContext(source.slice(source.indexOf('function matchesForm('),source.indexOf('function tokens(')),c);
  vm.runInContext(source.slice(source.indexOf('const NUMW='),source.indexOf('/* ---------- recording')),c);
  vm.runInContext('const REC=new Map();let capture=null,recRequest=0,recPending=false,compareTimer=null,mine=null;'+source.slice(source.indexOf('async function toggleRec(key)'),source.indexOf('async function drawWave(r)')),c);
  c.timers=timers;
  return c;
}
test('dictation accepts identical number words and numeric equivalents',()=>{
  const c=harness();
  for(const answer of ['I was eighteen.','I was 18.']){c.checkDict(0,answer,false);assert.match(c.$('#dRes').innerHTML,/100%/)}
  c.S[0].en='I was 18.';c.checkDict(0,'I was eighteen.',false);assert.match(c.$('#dRes').innerHTML,/100%/);
});
test('pending permission deduplicates and cancels after navigation',async()=>{
  const c=harness();let resolve;c.navigator.mediaDevices.getUserMedia=()=>new Promise(r=>resolve=r);
  const pending=c.toggleRec(0);await c.toggleRec(0);assert.equal(c.recorders.length,0);
  c.stopExtras();const stream=c.newStream();resolve(stream);await pending;
  assert.equal(c.starts,0);assert.equal(stream.stopped,1);
});
test('recording navigation saves original key, stops tracks, suppresses preview',async()=>{
  const c=harness();await c.toggleRec(0);c.stopExtras();c.st.seg=1;c.recorders[0].finish();
  assert.deepEqual(c.saved,[0]);assert.equal(c.streams[0].stopped,1);assert.equal(c.st.onStop,null);assert.equal(c.timers.size,0);
});
test('stop finalization cannot be crossed with a new recording',async()=>{
  const c=harness();await c.toggleRec(0);await c.toggleRec(0);await c.toggleRec(1);
  assert.equal(c.starts,1);c.document.hidden=true;c.recorders[0].finish();
  await c.toggleRec('retell1');c.stopRec();c.recorders[1].finish();assert.deepEqual(c.saved,[0,'retell1']);
  assert.deepEqual(c.streams.map(s=>s.stopped),[1,1]);
});
test('navigation cancels queued comparison and playback stops microphone',async()=>{
  const c=harness();c.compare(0);c.st.onStop();assert.equal(c.timers.size,1);c.stopExtras();assert.equal(c.timers.size,0);
  await c.toggleRec(0);c.stopExtras();assert.equal(c.recorders[0].state,'inactive');c.recorders[0].finish();assert.equal(c.st.onStop,null);
});
test('constructor and start failures release microphone',async()=>{
  for(const failAt of ['constructor','start']){
    const c=harness();c.MediaRecorder=c.window.MediaRecorder=class{constructor(){if(failAt==='constructor')throw Error('unsupported')}start(){throw Error('unsupported')}};
    await c.toggleRec(0);assert.equal(c.streams[0].stopped,1);
  }
});
test('final retell immediately releases the microphone and stops playback',async()=>{
  const c=harness();c.st.step=4;c.bindNext(4);
  await c.toggleRec('retell1');c.$('#nextStep').onclick();
  assert.equal(c.recorders[0].state,'inactive');assert.equal(c.streams[0].stopped,1);
  c.recorders[0].finish();assert.equal(c.streams[0].stopped,1);assert.equal(c.plays,0);
  c.playMine('retell1');c.$('#nextStep').onclick();assert.equal(c.audio.paused,true);
  c.M.play();c.$('#nextStep').onclick();assert.equal(c.M.paused(),true);
});
test('permission granted after final retell cannot start recording',async()=>{
  const c=harness();c.st.step=4;c.bindNext(4);let grant;
  c.navigator.mediaDevices.getUserMedia=()=>new Promise(r=>grant=r);
  const pending=c.toggleRec('retell1');c.$('#nextStep').onclick();
  grant(c.newStream());await pending;
  assert.equal(c.starts,0);assert.equal(c.streams[0].stopped,1);
});
test('comparison suspends single and AB loops until the recording ends',()=>{
  for(const loop of [{repeat:true,loopId:0},{a:0,b:0}]){
    const c=harness();Object.assign(c.st,loop);vm.runInContext("REC.set(0,{url:'blob:test'})",c);
    c.compare(0);c.guard(1);
    assert.equal(c.M.paused(),true);assert.equal(c.timers.size,1);
    [...c.timers.values()][0]();assert.equal(c.plays,1);assert.equal(c.M.paused(),true);
    c.audio.onended();assert.equal(c.M.paused(),false);assert.equal(c.M.t,0);
    c.M.t=1;c.guard(1);assert.equal(c.M.t,0);
  }
});
test('dictation penalizes inserted, omitted and replaced words',()=>{
  const c=harness();c.S[0].en='No big deal.';
  for(const [answer,score] of [['No extra big deal.',75],['No deal.',67],['No good deal.',67],['No big deal.',100]]){
    c.checkDict(0,answer,false);assert.ok(c.$('#dRes').innerHTML.includes('正确率 '+score+'%'));
  }
});
test('vocabulary uses inflections and whole phrases',()=>{
  const c=harness(),g={vocab:[{w:'stare'}]};
  for(const w of ['start','starts','star'])assert.equal(c.vocabFor(w,g),null);
  for(const w of ['stare','stares','stared','staring'])assert.equal(c.vocabFor(w,g).w,'stare');
  c.S=[{en:'Take pictures.'},{en:'It takes place here.'}];c.segIds=()=>[0,1];
  assert.equal(c.vocabSentence({w:'take place'},g),1);
  c.S=[{en:'Figure skating.'},{en:'I figured it out.'}];
  assert.equal(c.vocabSentence({w:'figure out'},g),1);
  assert.equal(c.vocabSentence({w:'take place'},g),undefined);
});
test('failed writes report failure and keep vocabulary until storage recovers',()=>{
  const data=new Map(),localStorage={getItem:k=>data.get(k),setItem(){throw Error('quota')}};
  const window={};vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../site/assets/core.js'),'utf8'),{window,localStorage});
  const {LS,Vocab}=window.EN;
  assert.equal(LS.set('p',{step:3}),false);assert.equal(LS.get('p').step,3);
  assert.equal(Vocab.add({w:'stare'}),false);assert.equal(Vocab.has('stare'),true);
  localStorage.setItem=(k,v)=>data.set(k,v);
  assert.equal(Vocab.add({w:'start'}),true);assert.equal(Vocab.temporary(),false);
  assert.equal(JSON.parse(data.get(Vocab.key)).stare.w,'stare');
});

// Boot the entire lesson with a manual media clock and independently delayed IndexedDB.
function lessonPage(progress) {
  const nodes=new Map(),frames=[],db={},events={};
  const $=selector=>{
    if(!nodes.has(selector))nodes.set(selector,{
      classList:{add(){},remove(){},toggle(){}},style:{},dataset:{},setAttribute(){},setPointerCapture(){},
      getBoundingClientRect:()=>({left:0,width:100,height:10,top:30,bottom:40}),
      addEventListener(name,fn){this['on'+name]=fn},click(){this.onclick()},
      set innerHTML(html){this.html=html;this.renders=(this.renders||0)+1},get innerHTML(){return this.html}
    });
    return nodes.get(selector);
  };
  let now=100,media,ready;
  const c={
    document:{body:$('body'),querySelector:$,querySelectorAll:()=>[],addEventListener(name,fn){events[name]=fn}},
    location:{search:'?src=mock'},URLSearchParams,URL:{createObjectURL:()=> 'blob:stored'},history:{},navigator:{},indexedDB:{open:()=>db},
    matchMedia:()=>({matches:true}),ResizeObserver:class{observe(){}},innerHeight:600,scrollTo(){},
    performance:{now:()=>now},requestAnimationFrame:fn=>frames.push(fn),clearTimeout(){},
    addEventListener(name,fn){events[name]=fn},
    EN:{LS:{get:()=>progress,set:()=>true,temporary:()=>false},Vocab:{has:()=>false,all:()=>({})},esc:s=>s,toast(){}}
  };
  c.window=c;vm.createContext(c);
  for(const file of ['urban/data.js','assets/player.js']){
    vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../site',file),'utf8'),c);
  }
  c.Providers.MockProvider.prototype.load=function(){media=this;return new Promise(resolve=>ready=resolve)};
  vm.runInContext(source,c);
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  return {...c.__lesson,$,media,events,
    async loadMedia(){ready();await flush()},
    async loadRecordings(keys=[]){
      const cursor={};
      db.result={transaction:()=>({objectStore:()=>({openCursor:()=>cursor})})};
      db.onsuccess();await flush();
      for(const key of keys){cursor.result={key:'urban:'+key,value:new Blob(['stored']),continue(){}};cursor.onsuccess()}
      cursor.result=null;cursor.onsuccess();await flush();
    },
    frameAt(t){media.seek(t);now+=100;frames.splice(0).forEach(fn=>fn())},
    scrub(t){
      const bar=$('#timebar'),g=c.__lesson.SEG[c.__lesson.st.seg];
      bar.onpointerdown({clientX:0,pointerId:1});
      bar.onpointermove({clientX:100*(t-g.s)/(g.e-g.s)});bar.onpointerup();
    }};
}
test('blind listening rejects forward scrubs and sentence jumps, and credits a continuous restart once',async()=>{
  const p=lessonPage({step:0}),{$,SEG,P}=p,g=SEG[0];
  await p.loadMedia();
  for(const skip of [()=>p.scrub(g.e-0.25),()=>$('#bNext').click(),()=>p.playFrom(g.to,false)]){
    $('#pSeg').click();
    skip();p.frameAt(g.e);
    assert.equal(P.listens[g.n]||0,0);
  }
  $('#pSeg').click();
  p.scrub(g.e-2);p.scrub(g.s+0.1);
  p.frameAt((g.s+g.e)/2);
  $('#bPlay').click();$('#bPlay').click();
  p.frameAt(g.e);p.frameAt(g.e);
  assert.equal(P.listens[g.n],1);
});
test('pause and scrub release the old stop while dictation and shadowing still stop at sentence end',async()=>{
  for(const [step,button] of [[1,'#dPlay'],[3,'#sOrig']]){
    const p=lessonPage({step}),{st,S,media,$}=p;
    await p.loadMedia();await p.loadRecordings();
    $(button).click();assert.equal(st.stopAt,S[0].e);
    $('#bPlay').click();assert.equal(st.stopAt,null);
    p.scrub(S[1].s+0.2);$('#bPlay').click();p.frameAt(S[1].s+0.4);
    assert.equal(media.paused(),false);assert.equal(st.cur,1);
    $(button).click();assert.equal(media.time(),S[1].s);
    p.events.pagehide();p.frameAt(S[1].e);
    assert.equal(media.paused(),true);assert.equal(st.stopAt,null);
  }
});
test('scrub, navigation and loop changes cancel pending sentence callbacks',async()=>{
  for(const action of ['scrub','#bNext','#bRep','#bAB','#loopX']){
    const p=lessonPage({step:3});await p.loadMedia();
    if(action==='#loopX')p.$('#bRep').click();
    p.playFrom(0,true,()=>assert.fail('stale callback'));
    if(action==='scrub')p.scrub(p.S[1].s+0.3);else p.$(action).click();
    assert.equal(p.st.stopAt,null);assert.equal(p.st.onStop,null);assert.equal(p.st.comparing,false);
    p.frameAt(p.S[1].s+0.4);assert.equal(p.media.paused(),false);
  }
});
test('late media and recording initialization preserve early selections and panel controls',async()=>{
  for(const step of [1,3,4]){
    const p=lessonPage({step}),{st,S,media,$}=p;
    if(step===4)p.scrub(S[1].s+0.3);else $(step===1?'#dNext':'#sNext').click();
    const selected=media.time(),renders=$('#panel').renders;
    assert.equal(st.cur,1);
    await p.loadMedia();
    assert.equal(media.time(),selected);assert.equal(st.cur,1);
    if(step===3)$('#bRep').click();
    const fresh={url:'blob:fresh'};
    p.REC.set(0,fresh);
    await p.loadRecordings([0,1,'retell1']);
    assert.equal(p.REC.get(0),fresh);
    assert.equal(media.time(),selected);assert.equal($('#panel').renders,renders);
    if(step===3){assert.equal(st.shId,1);assert.equal(st.loopId,1);assert.equal($('#sMine').disabled,false)}
    if(step===4)assert.equal($('#rMine').disabled,false);
  }
});
test('dictation restores one sentence for draft, transcript, both play buttons and repeat',async()=>{
  for(const t of [11.5,undefined,9999]){
    const p=lessonPage({step:1,t:{1:t},dict:t===11.5?{}:{0:100},draft:{1:'second'}});
    const {st,S,media,$}=p;
    assert.equal(st.dictId,1);assert.equal(st.cur,1);assert.equal($('#dIn').value,'second');
    await p.loadMedia();assert.equal(media.time(),S[1].s);
    $('#bPlay').click();assert.equal(media.time(),S[1].s);
    $('#dPlay').click();assert.equal(media.time(),S[1].s);
    $('#bRep').click();assert.equal(st.loopId,1);
    await p.loadRecordings();assert.equal(st.cur,1);
  }
});
test('restoring before media is ready and stopping at a shared sentence boundary keep the same question',async()=>{
  const p=lessonPage({step:1,t:{1:11.5}}),{st,S,media,$}=p;
  $('#bPlay').click();assert.equal(media.time(),S[1].s);
  await p.loadMedia();await p.loadRecordings();
  S[1].e=S[2].s;
  $('#dPlay').click();p.frameAt(S[1].e);
  assert.equal(media.paused(),true);assert.equal(st.cur,1);assert.equal(st.dictId,1);
  p.events.pagehide();assert.equal(p.P.t[1],S[1].s);
});
test('entering a segment during startup seeks to its first unanswered dictation sentence',async()=>{
  const p=lessonPage({step:2}),g=p.SEG[1];
  p.P.done[g.n]=[1,0,0,0,0];p.P.dict[g.from]=100;
  p.selSeg(1);
  await p.loadRecordings();await p.loadMedia();
  assert.equal(p.st.step,1);assert.equal(p.st.dictId,g.from+1);assert.equal(p.st.cur,p.st.dictId);
  assert.equal(p.media.time(),p.S[p.st.dictId].s);
});
test('free playback after a provider pause drops the pending stop and follows the playing sentence',async()=>{
  const p=lessonPage({step:1});await p.loadMedia();
  p.$('#dPlay').click();p.media.pause();p.$('#bPlay').click();
  assert.equal(p.st.stopAt,null);
  p.frameAt(p.S[1].s);assert.equal(p.media.paused(),false);assert.equal(p.st.dictId,1);
});
