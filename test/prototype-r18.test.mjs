import { zipEntries } from './prototype-zip.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkspace, parseWorkspace } from '../examples/prototype-project.js';
import { deliveryDocument, inspectDelivery, packageDelivery } from '../examples/prototype-delivery.js';
import { requiredElements } from '../examples/prototype-bundle.js';
import { createPrototypeDataSession } from '../examples/prototype-data.js';
import { registerPrototypePlugin, prototypePlugins } from '../examples/prototype-plugins.js';
import { bindTokens, withTokenBatch } from '../examples/prototype-tokens.js';
import { initializeCollaboration } from '../examples/prototype-collaboration.js';

async function readDelivery(doc, format) {
  const blob = packageDelivery(doc,'','',format,'');
  if (format === 'html') return blob.text();
  const files = zipEntries(Buffer.from(await blob.arrayBuffer()));
  assert.ok(files.has('index.html'));
  return [...files.values()].map(data=>data.toString('utf8')).join('\n');
}

const block = (id, type, fields) => ({id, type, x:0, y:0, width:180, height:80, title:type, text:'', ...fields});
const page = (id, blocks) => ({id, kind:'admin', title:'Board '+id, width:600, height:400, blocks});
const delivery = project => deliveryDocument(project, {pageIds:new Set([1])});

test('R18-09/10 only live expressions and exposed instance overrides reach partial deliveries', async () => {
  const project = parseWorkspace({version:1,kind:'admin',current:1,
    data:{sources:{},variables:{secret:'unrelated-note',value:'unrelated-event',ok:'unrelated-result',drag:'unrelated-drag',used:'real-condition'}},
    pages:[
      page(1,[block(1,'instance',{ref:1,overrides:{2:{ref:2}},events:[{on:'click',steps:[
        {type:'toast',value:'$value',condition:'always',left:'$secret',right:'$secret'},
        {type:'toast',value:'$drag',condition:'eq',left:'$ok',right:'$used'}
      ]}]})]),
      page(2,[block(1,'group'),block(2,'text',{parentId:1,region:'body',text:'public-text'})]),
      page(3,[block(1,'text',{text:'HiddenMaster'})])
    ],library:[{id:1,page:2,block:1,name:'Public',expose:['title']},{id:2,page:3,block:1,name:'Hidden'}]});
  const doc = delivery(project);
  assert.deepEqual(doc.data.variables,{used:'real-condition'});
  for (const format of ['html','zip','source']) {
    const text = await readDelivery(doc, format);
    assert.doesNotMatch(text,/unrelated-|HiddenMaster/);
    assert.match(text,/public-text/);
    assert.match(text,/real-condition/);
  }
  project.library[0].expose.push('ref');
  assert.equal(delivery(project).sourcePages.length,2);
});

test('R18-11/12 deleting a record invalidates only its own drafts and unknown columns reject the whole update', () => {
  const rows = [{id:'1',name:'Alice'}];
  const session = createPrototypeDataSession({variables:{},sources:{people:{columns:[{key:'name',label:'Name'}],rows}}});
  session.setDraft('one',{name:'Old'},'people','1');
  session.setDraft('other',{name:'Keep'},'other','1');
  assert.equal(session.mutate('remove','people','1'),true);
  assert.equal(session.mutate('create','people','1','name','Bob'),true);
  assert.equal(session.draft('one'),undefined);
  assert.deepEqual(session.draft('other'),{name:'Keep'});
  assert.equal(session.update('people','1',{name:'A',missing:'B'}),false);
  assert.equal(session.source('people').rows[0].name,'Bob');
  assert.equal(session.update('people','1',{name:'Bob'}),true);
  assert.equal(session.update('people','1',{}),true);
  session.dispose();
});

test('R18-14/15 inspect the instance shell and include retry controls for bound metrics', () => {
  const instance = block(1,'instance',{ref:1,design:{fill:'image'},events:[{on:'click',steps:[{type:'page',page:2}]}],
    overrides:{1:{binding:{source:'records'}}}});
  const project = {pages:[page(1,[instance]),page(2,[block(1,'metrics')])],library:[{id:1,page:2,block:1,name:'Info'}]};
  const doc = delivery(project);
  const issues = inspectDelivery(doc).issues;
  assert.equal(issues.length,2);
  assert.match(issues.join(' '),/#2/);
  assert.match(issues.join(' '),/背景/);
  const tags = requiredElements(doc);
  assert.ok(tags.has('hy-button') && tags.has('hy-statistic') && !tags.has('hy-table'));
  delete instance.design;
  delete instance.events;
  assert.deepEqual(inspectDelivery(delivery(project)).issues,[]);
});

test('R18-19 reject overrides on non-instance blocks at import', () => {
  assert.throws(()=>parseWorkspace({version:1,kind:'admin',current:1,pages:[page(1,[
    block(1,'rectangle',{overrides:{2:null}})])]}),/板块属性/);
});

test('R18-20/R19-19 token resolution is scoped to a render and invalidates on mode and value changes', () => {
  let reads = 0;
  const row = {name:'ink',type:'color',get values(){ reads++;return {light:'#ffffff',dark:'#101010'}; }};
  const set = {mode:'light',modes:['light','dark'],rows:[row]};
  const render = () => bindTokens({tokens:{background:'ink'}},set).background;
  withTokenBatch(set, () => {
    for (let i=0;i<500;i++) assert.equal(render(),'#ffffff');
  });
  assert.equal(reads,1);
  set.mode='dark';
  assert.equal(render(),'#101010');
  set.rows[0] = {name:'ink',type:'color',values:{dark:'#123456'}};
  assert.equal(render(),'#123456');
  set.rows[0].values.dark = '#654321';
  assert.equal(render(),'#654321');
});

test('R18-29 lost acknowledgement handles reordered keys, later edits and a genuine conflict', async t => {
  const board = {addEventListener(){},querySelectorAll(){return [];}};
  const prior = globalThis.window;
  globalThis.window = board;
  t.after(()=>{if(prior) globalThis.window=prior;else delete globalThis.window;});
  const workspace = createWorkspace('work-orders');
  let revision=0, version=0, stored, drop=false, tick;
  t.mock.method(globalThis,'setTimeout',fn=>{tick=fn;return 1;});
  t.mock.method(globalThis,'fetch',async (_,options)=>{
    const body = JSON.parse(options.body);
    if (body.content?.pages[0].title==='offline') throw Error('offline');
    const accepted = body.create || Boolean(body.content && body.revision===version);
    if (accepted) {
      stored=body.content;
      version++;
      if (drop) { drop=false; throw Error('acknowledgement lost'); }
    }
    return {ok:true,json:async()=>({revision:version,accepted,peers:[],content:!accepted && body.revision!==version ? stored : undefined})};
  });
  let applied=0;
  const api = initializeCollaboration({board,state:()=>({workspace,revision}),indicator:{removeAttribute(){}},
    refresh(){},apply(){applied++;}});
  await api.join('','local');
  await new Promise(setImmediate);
  for (const editDuringRetry of [false,true]) {
    drop=true;
    workspace.pages[0].title='saved '+(++revision);
    await tick();
    if (editDuringRetry) workspace.pages[0].title='later '+(++revision);
    await tick();
    assert.ok(!api.active.conflict);
    await tick();
    assert.equal(stored.pages[0].title,workspace.pages[0].title);
  }
  // R19-16 a failed send followed by a lost acknowledgement must not lose C.
  workspace.pages[0].title='offline'; revision++;
  await tick();
  workspace.pages[0].title='B'; revision++; drop=true;
  await tick(); await tick();
  assert.equal(stored.pages[0].title,'B');
  workspace.pages[0].title='C'; revision++;
  await tick(); await tick();
  assert.equal(stored.pages[0].title,'C');
  assert.equal(applied,0);
  assert.ok(!api.active.conflict);
  stored.pages[0].title='remote'; version++;
  workspace.pages[0].title='local'; revision++;
  await tick();
  assert.ok(api.active.conflict);
  api.leave();
});

test('R18-33 stale disposers never remove a re-registered plugin', () => {
  const plugin = {id:'sample',title:'Test',exporter(){}};
  const remove = registerPrototypePlugin(plugin);
  remove();
  const current = registerPrototypePlugin(plugin);
  remove();
  assert.ok(prototypePlugins().includes(plugin));
  current();
  assert.ok(!prototypePlugins().includes(plugin));
});

test('R18-08 saving an untouched template in a sibling tab is not a content conflict', async t => {
  const {createDraftWriter} = await import('../examples/prototype-drafts.js');
  const items = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>items.get(key)??null,setItem:(key,value)=>items.set(key,value)
  }});
  t.after(()=>{if(original) Object.defineProperty(globalThis,'localStorage',original); else delete globalThis.localStorage;});
  const a = createDraftWriter([]), b = createDraftWriter([]);
  const first = createWorkspace('admin'), second = createWorkspace('admin');
  b.project(second);
  first.pages[0].title = 'first';
  assert.equal(a.project(first),undefined);
  second.pages[0].title = 'second';
  const copy = b.project(second);
  assert.notEqual(copy.id,first.id);
  copy.pages[0].title='third';
  assert.equal(b.project(copy),undefined);
  assert.equal(items.size,2);
});
test('R19-01/31 stale bindings and inert instance actions are excluded from delivery', async () => {
  const project = parseWorkspace({version:1,kind:'admin',current:1,
    data:{variables:{secret:'private-note',live:'live-search'},sources:{
      people:{columns:[{key:'name',label:'Name'}],rows:[{id:'1',name:'Bob'}]}
    }},
    pages:[page(1,[
      block(1,'table',{binding:{searchVariable:'secret',detailPage:2}}),
      block(2,'metrics',{binding:{source:'people',filterVariable:'secret',searchVariable:'live'}}),
      block(3,'instance',{ref:1,action:{type:'page',page:2,label:'unused'}})
    ]), page(2,[block(1,'text')])],
    library:[{id:1,page:2,block:1,name:'Master'}]});
  const doc = delivery(project);
  assert.deepEqual(doc.data.variables,{live:'live-search'});
  assert.deepEqual(inspectDelivery(doc).issues,[]);
  for (const format of ['html','zip','source']) {
    const text = await readDelivery(doc, format);
    assert.doesNotMatch(text,/private-note/);
    assert.match(text,/live-search/);
  }
  project.pages[0].blocks[1].binding.filterField='name';
  assert.equal(delivery(project).data.variables.secret,'private-note');
});

test('R19-02 a stale aggregate draft cannot overwrite a quota fallback or migration', async t => {
  const {createDraftWriter, readDrafts} = await import('../examples/prototype-drafts.js');
  const {draftKey} = await import('../examples/prototype-project.js');
  const original = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const items = new Map([[draftKey, JSON.stringify({version:1,projects:[{...createWorkspace('admin'),version:1}]})]]);
  let full=true;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    get length(){return items.size;},key:i=>[...items.keys()][i],getItem:k=>items.get(k)??null,
    setItem(k,v){if(full && k!==draftKey) throw new DOMException('quota','QuotaExceededError');items.set(k,v);}
  }});
  t.after(()=>{if(original) Object.defineProperty(globalThis,'localStorage',original); else delete globalThis.localStorage;});
  const a=readDrafts().projects,b=readDrafts().projects;
  const first=createDraftWriter(a), second=createDraftWriter(b);
  a[0].pages[0].title='first';
  b[0].pages[0].title='second';
  first.project(a[0]);
  assert.throws(()=>second.project(b[0]),{name:'QuotaExceededError'});
  assert.equal(readDrafts().projects[0].pages[0].title,'first');
  full=false;
  assert.notEqual(second.project(b[0]).id,'admin');
  assert.deepEqual(readDrafts().projects.map(p=>p.pages[0].title).sort(),['first','second']);
});
