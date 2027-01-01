import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkspace, parseWorkspace } from '../examples/prototype-project.js';
import { deliveryDocument, inspectDelivery, packageDelivery } from '../examples/prototype-delivery.js';
import { requiredElements } from '../examples/prototype-bundle.js';
import { createPrototypeDataSession } from '../examples/prototype-data.js';
import { registerPrototypePlugin, prototypePlugins } from '../examples/prototype-plugins.js';
import { bindTokens } from '../examples/prototype-tokens.js';
import { initializeCollaboration } from '../examples/prototype-collaboration.js';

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
    const text = await packageDelivery(doc,'','',format,'').text();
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

test('R18-20 token resolution is shared within a render and invalidated by theme mode or the next batch', async () => {
  let reads = 0;
  const row = {name:'ink',type:'color',get values(){ reads++;return {light:'#ffffff',dark:'#101010'}; }};
  const set = {mode:'light',modes:['light','dark'],rows:[row]};
  const render = () => bindTokens({tokens:{background:'ink'}},set).background;
  for (let i=0;i<500;i++) assert.equal(render(),'#ffffff');
  assert.equal(reads,1);
  set.mode='dark';
  assert.equal(render(),'#101010');
  await Promise.resolve();
  set.rows[0] = {name:'ink',type:'color',values:{dark:'#123456'}};
  assert.equal(render(),'#123456');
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
    const accepted = body.create || Boolean(body.content && body.revision===version);
    if (accepted) {
      stored=body.content;
      version++;
      if (drop) { drop=false; throw Error('acknowledgement lost'); }
    }
    return {ok:true,json:async()=>({revision:version,accepted,peers:[],content:!accepted && body.revision!==version ? stored : undefined})};
  });
  const api = initializeCollaboration({board,state:()=>({workspace,revision}),indicator:{removeAttribute(){}},
    refresh(){},apply(){assert.fail('must not overwrite pending edits');}});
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