import assert from 'node:assert/strict';
import test from 'node:test';
import { deliveryDocument, inspectDelivery } from '../examples/prototype-delivery.js';
import { createWorkspace, draftKey, formatVersion, nextIds, parseWorkspace } from '../examples/prototype-project.js';
import { widgets } from '../examples/prototype-widgets.js';
import { createDraftWriter, readDrafts } from '../examples/prototype-drafts.js';

test('prototype allocation wraps without assigning any reserved identifiers', () => {
  assert.deepEqual(nextIds([{ id: 1 }, { id: 3 }, { id: 1_000_000_000 }], 3), [2, 4, 5]);
  assert.deepEqual(nextIds([{ id: 999_999_999 }], 2), [1_000_000_000, 1]);
});

test('delivery resolves visible artwork inside instances independently of the master parent', () => {
  const master = { id: 1, kind: 'campaign', title: '素材', width: 400, height: 300, blocks: [
    { id: 1, type: 'group', hidden: true },
    { id: 2, parentId: 1, region: 'body', type: 'carousel' },
  ] };
  const instance = { id: 1, type: 'instance', ref: 1 };
  const landing = { id: 2, kind: 'campaign', title: '首页', width: 400, height: 300, blocks: [instance] };
  const workspace = { pages: [master, landing], start: 2, library: [{ id: 1, page: 1, block: 2, name: '共享轮播' }] };
  assert.equal(inspectDelivery(deliveryDocument(workspace)).artwork, true);
  assert.equal(inspectDelivery(deliveryDocument(workspace, { pageIds: new Set([2]) })).artwork, true);
  instance.hidden = true;
  assert.equal(inspectDelivery(deliveryDocument(workspace)).artwork, false);
});

test('legacy aggregate drafts migrate incrementally and preserve projects not yet edited', t => {
  let blockMigration = true;
  function storage() {
    const values = new Map();
    return {
      get length() { return values.size; },
      key(index) { return [...values.keys()][index] ?? null; },
      getItem(key) { return values.get(key) ?? null; },
      setItem(key, value) {
        if (blockMigration && key.includes(':project:')) throw new DOMException('quota', 'QuotaExceededError');
        values.set(key, value);
      },
    };
  }
  for (const name of ['localStorage', 'sessionStorage']) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value: storage() });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }
  const separate = [createWorkspace('admin'), createWorkspace('studio')];
  localStorage.setItem(draftKey, JSON.stringify({ version: formatVersion, active: 'admin',
    projects: separate.map(project => ({ ...project, version: formatVersion })),
  }));
  const initial = readDrafts();
  const writer = createDraftWriter(initial.projects);
  assert.deepEqual(initial.projects.map(project => project.id), ['admin', 'studio']);
  const admin = initial.projects[0];
  admin.pages[0].title = '空间不足时仍可保存';
  writer.project(admin);
  assert.equal(readDrafts().projects.find(project => project.id === 'admin').pages[0].title, '空间不足时仍可保存');
  blockMigration = false;
  admin.pages[0].title = '本轮保存';
  writer.project(admin);
  writer.view({ active: 'admin', views: [['admin:1', { zoom: 'fit' }]] });
  const reloaded = readDrafts();
  assert.equal(reloaded.projects.find(project => project.id === 'admin').pages[0].title, '本轮保存');
  assert.equal(reloaded.projects.find(project => project.id === 'studio').pages[0].title, '编辑器工作台');
  assert.deepEqual(JSON.parse(localStorage.getItem(draftKey)).projects.map(project => project.kind), ['studio']);
  assert.deepEqual(reloaded.views, [['admin:1', { zoom: 'fit' }]]);
});

test('prototype settings use unique field keys and reject unknown or ill-typed imported values', () => {
  for (const [type, widget] of widgets) {
    const keys = widget.fields.map(field => field.key);
    assert.ok(keys.every(key => typeof key === 'string' && key.length), type);
    assert.equal(new Set(keys).size, keys.length, type);
  }
  const project = { ...createWorkspace('admin'), version: formatVersion };
  const block = project.pages[0].blocks[0];
  block.type = 'switch';
  block.props = { widget: { checked: true, label: '审批' } };
  assert.deepEqual(parseWorkspace(project).pages[0].blocks[0].props, block.props);
  for (const value of [{ checked: 'yes' }, { onclick: 'alert(1)' }, { label: {} }]) {
    block.props.widget = value;
    assert.throws(() => parseWorkspace(project), /板块属性无效/);
  }
  block.type = 'grid-item';
  block.props = { span: 13 };
  assert.throws(() => parseWorkspace(project), /板块属性无效/);
});

test('prototype constraints, equal spacing and grid track limits', async () => {
  const { resizeChild, equalGap } = await import('../examples/prototype-geometry.js');
  const { validTracks, validResponsiveLayout } = await import('../examples/prototype-layout.js');
  const before = { width: 300, height: 100 };
  const after = { width: 400, height: 200 };
  const child = { type:'rectangle', x:30,y:20,width:150,height:50 };
  assert.deepEqual(resizeChild({ ...child, pinX:'end',pinY:'both' }, before, after), { x:130,y:20,width:150,height:150 });
  assert.deepEqual(resizeChild({ ...child, pinX:'center',pinY:'scale' }, before, after), { x:80,y:40,width:150,height:100 });
  assert.deepEqual(resizeChild(child, before, { ...after,scaleChildren:true }), { x:40,y:40,width:200,height:100 });
  assert.equal(equalGap([{x:0,width:30},{x:90,width:20}], 'x','width',42,30),45);
  assert.ok(validTracks('120px 1.5fr auto'));
  assert.ok(!validTracks('1fr; color:red'));
  assert.ok(!validTracks('1fr '.repeat(13)));
  assert.ok(validResponsiveLayout({ layout:{mode:'grid',tracks:'80px 1fr',paddingLeft:4}, size:{absolute:false,gridRow:2,rowSpan:3} }));
});

test('composed projects preserve stable panel keys, guides, shapes and reject malformed imports', () => {
  const workspace = { ...createWorkspace('admin'), version: formatVersion };
  const page = workspace.pages[0];
  const block = { title:'图形', text:'', x:0,y:0,width:12,height:12 };
  page.guides = [{axis:'x', value:22}];
  page.blocks = [
    { ...block, id:1, type:'tabs', props:{panels:[['panel-3','详情']]} },
    { ...block, id:2, type:'svg', parentId:1, region:'panel-3', path:'M0 0 L100 100 Z', design:{fill:'gradient',rotation:10} },
  ];
  assert.deepEqual(parseWorkspace(workspace).pages[0].guides, page.guides);
  for (const patch of [{path:'<script>'},{pinX:'oops'},{design:{opacity:101}},{region:'second'},{design:{shadow:'url()'}}]) {
    const next = structuredClone(workspace);
    Object.assign(next.pages[0].blocks[1], patch);
    assert.throws(() => parseWorkspace(next));
  }
  page.guides[0].value = -1;
  assert.throws(() => parseWorkspace(workspace));
});

test('P1 variable modes and references round-trip through CSS and reject cycles', async () => {
  const { parseTokens, tokenCSS, readTokenCSS, bindTokens }=await import('../examples/prototype-tokens.js');
  const tokens={ mode:'dark',modes:['light','dark'],rows:[
    {name:'ocean',type:'color',values:{light:'#112233',dark:'#557799'}},
    {name:'button',type:'color',values:{light:'@ocean'}},
    {name:'gap',type:'spacing',values:{light:'16'}},
  ]};
  const copy=readTokenCSS(tokenCSS(tokens));
  assert.equal(copy.mode,'dark');
  const result=bindTokens({tokens:{background:'button',padding:'gap'}},copy);
  assert.equal(result.background,'#557799');
  assert.equal(result.layout.padding,16);
  tokens.rows[0].values.dark='@button';
  assert.throws(()=>parseTokens(tokens),/循环/);
  assert.throws(()=>readTokenCSS('body{background:url(x)}'));
});

test('P1 transitive masters survive selective delivery and cross-project import without leaking siblings',async()=>{
  const {exportLibrary,importLibrary}=await import('../examples/prototype-library.js');
  const {resolveInstance,checkLibrary}=await import('../examples/prototype-presentation.js');
  const w=createWorkspace('admin');
  const b=(id,type,extra)=>({id,type,x:10,y:10,width:150,height:60,title:type,text:'',...extra});
  const p=(id,blocks)=>({id,title:'画板'+id,width:400,height:300,blocks});
  w.pages=[
    p(1,[b(1,'textbox',{text:'标题'}),b(2,'text',{text:'私有内容'})]),
    p(2,[b(1,'container'),b(2,'instance',{ref:1,parentId:1,region:'body'})]),
    p(3,[b(1,'instance',{ref:2})]),
  ];
  w.library=[{id:1,name:'文字',block:1,page:1,expose:['text']},{id:2,name:'容器',block:1,page:2}];
  const exported=deliveryDocument(w,{pageIds:new Set([3])});
  assert.equal(exported.library.length,2);
  assert.equal(exported.sourcePages.length,2);
  assert.equal(inspectDelivery(exported).issues.length,0);
  const serialized=exportLibrary(w);
  assert.ok(!JSON.stringify(serialized).includes('私有内容'));
  const merged=importLibrary(w,serialized);
  const nested=resolveInstance({ref:merged.library.at(-1).id},merged).blocks[1];
  assert.notEqual(nested.ref,1);
  assert.equal(resolveInstance(nested,merged).blocks[0].text,'标题');
  w.pages[1].blocks[1].ref=2;
  assert.throws(()=>checkLibrary(w),/自身/);
});

test('P1 event conditions, row mutations and imported interaction guards',async()=>{
  const {validEvents,matchesCondition}=await import('../examples/prototype-actions.js');
  const {createPrototypeDataSession}=await import('../examples/prototype-data.js');
  const session=createPrototypeDataSession({variables:{query:'abc'},sources:{orders:{columns:[{key:'name',label:'名称'}],rows:[{id:1,name:'一'}]}}});
  assert.ok(session.mutate('create','orders','2','name','二'));
  assert.ok(session.mutate('move','orders','2',null,null,'1'));
  assert.ok(session.update('orders','2',{name:'修改'}));
  assert.equal(session.rows({source:'orders'})[0].name,'修改');
  assert.ok(session.mutate('remove','orders','2'));
  assert.equal(session.rows({source:'orders'}).length,1);
  assert.ok(matchesCondition({condition:'otherwise'},v=>v,false));
  assert.equal(validEvents([{on:'click',steps:[{type:'eval'}]}]),false);
  assert.equal(validEvents([{on:'timer',delay:100,steps:[{type:'set',variable:'query',value:'$value'}]}]),true);
  session.dispose();
});

import { compareVersions, contrast, resourceSlots } from '../examples/prototype-review.js';
import { sampleMock } from '../examples/prototype-mock.js';
import { createPrototypeDataSession as mockSession } from '../examples/prototype-data.js';
import { prototypePlugins, materialize, registerPrototypePlugin } from '../examples/prototype-plugins.js';
import { makePdf } from '../examples/prototype-pictures.js';

test('P2 Mock API maps nested response data and reactive parameters without mutating definitions', () => {
  const source = structuredClone(sampleMock);
  source.mock.params.state = '$filter';
  const data = { variables: { filter: '在线' }, sources: { people: source } };
  const session = mockSession(data, { simulate: false });
  let calls = 0;
  const binding = { source: 'people' };
  session.subscribe(binding, () => calls++);
  assert.equal(session.rows(binding)[0].name, '设计部');
  session.set('filter', '离线');
  assert.equal(calls, 1);
  assert.equal(session.rows(binding)[0].id, '2');
  assert.equal(session.update('people', '2', { state: '在线' }), true);
  assert.deepEqual(session.rows(binding), []);
  assert.equal(source.mock.response.data.items[1].status, '离线');
  session.dispose();
  source.mock.fields.name = 'profile.missing';
  assert.throws(() => mockSession(data), /Mock API/);
});

test('P2 review model validates pins, protects extensions and keeps comments out of exports', () => {
  const draft = { ...createWorkspace('admin'), version: formatVersion };
  draft.comments = [{ page: 1, x: 40, y: 20, text: 'test', author: 'tester', done: false }];
  const block = draft.pages[0].blocks[0];
  block.type = 'extension';
  block.extension = materialize(prototypePlugins()[0]);
  assert.equal(parseWorkspace(draft).comments.length, 1);
  assert.equal(deliveryDocument(draft).comments, undefined);
  assert.throws(() => registerPrototypePlugin(prototypePlugins()[0]));
  block.extension.view.tag = 'script';
  assert.throws(() => parseWorkspace(draft));
  delete block.extension;
  block.type = 'image';
  draft.comments[0].page = 45;
  assert.throws(() => parseWorkspace(draft));
  block.source = 'data:image/png;base64,AA==';
  const next = structuredClone(draft);
  resourceSlots(next.pages)[0].set('data:image/png;base64,BA==');
  assert.ok(compareVersions(draft, next).some(([key]) => key.endsWith('source')));
  assert.equal(contrast([255, 255, 255], [0, 0, 0]), 21);
});

test('P2 PDF offsets reference every object across pages', async () => {
  const image = { width: 400, height: 300, bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]) };
  const file = Buffer.from(await makePdf([image, image]).arrayBuffer()).toString('latin1');
  const start = Number(file.match(/startxref\n(\d+)/)[1]);
  const table = file.slice(start).split('\n');
  assert.equal(table[0], 'xref');
  for (let i = 1; i <= 8; i++) assert.ok(file.slice(Number(table[2 + i].slice(0, 10))).startsWith(i + ' 0 obj'));
});

import { packageDelivery } from '../examples/prototype-delivery.js';
import { exportLibrary, importLibrary } from '../examples/prototype-library.js';
import { validWidgetSettings } from '../examples/prototype-widgets.js';
import { handleRoom, expireRooms } from '../scripts/prototype-rooms.mjs';
import { Readable } from 'node:stream';

test('R16 partial delivery excludes unused data across all code formats and follows instance overrides', async () => {
  const draft = createWorkspace('admin');
  const makeSource = name => ({columns:[{key:'name',label:'姓名'}],rows:[{id:'1',name}]});
  draft.data = {
    variables:{ hidden:'secret-note', search:'', filter:'在线', copy:'', selected:'1', next:'2' },
    sources:{ staff:makeSource('private-record'), directory:{...sampleMock,mock:{...sampleMock.mock,params:{state:'$filter'}}}, logs:makeSource('visible-event') }
  };
  const block = (id,type,extra) => ({id,type,title:type,text:'',x:0,y:0,width:220,height:100,...extra});
  const page = (id,blocks) => ({id,kind:'admin',title:'页面'+id,width:800,height:600,blocks});
  draft.pages = [
    page(1,[block(1,'table',{binding:{source:'staff'}})]),
    page(2,[block(1,'instance',{ref:1,overrides:{1:{binding:{source:'directory',searchVariable:'search',selectionVariable:'selected'}}},
      events:[{on:'click',steps:[{type:'set',variable:'copy',value:'$next'},{type:'refresh',source:'logs'}]}]})])
  ];
  draft.library = [{id:1,page:1,block:1,name:'列表'}];
  const project = parseWorkspace({...draft,version:1});
  const scoped = deliveryDocument(project,{pageIds:new Set([2])});
  assert.deepEqual(Object.keys(scoped.data.sources),['directory','logs']);
  assert.deepEqual(Object.keys(scoped.data.variables).sort(),['copy','filter','next','search','selected']);
  for(const format of ['html','zip','source']){
    const text = await packageDelivery(scoped,'','',format,'').text();
    assert.doesNotMatch(text,/private-record|secret-note/);
    assert.match(text,/visible-event/);
  }
  assert.equal(deliveryDocument(project).data.sources.staff.rows[0].name,'private-record');
});

test('R16 imported libraries do not recycle IDs used by event targets, slot references or binding overrides', () => {
  const local = createWorkspace('admin');
  const first = local.pages[0].blocks[0];
  first.events=[{on:'click',steps:[{type:'page',page:2}]}];
  local.pages[0].blocks.push({...first,id:10,type:'instance',ref:1,overrides:{1:{ref:2,binding:{detailPage:3}}}});
  const remote = createWorkspace('admin');
  remote.library=[{id:1,page:1,block:1,name:'组件'}];
  const input=exportLibrary(remote);
  const copy=structuredClone(input);
  const result=importLibrary(local,input);
  assert.equal(result.pages.at(-1).id,4);
  assert.equal(result.library.at(-1).id,3);
  assert.deepEqual(copy,input);
});

test('R16 option JSON validation is shared across widgets, imports and instance overrides',()=>{
  const column=[{label:'一',value:'one'}];
  assert.equal(validWidgetSettings('wheel-picker',{columns:JSON.stringify([column])}),true);
  assert.equal(validWidgetSettings('wheel-picker',{columns:JSON.stringify(column)}),false);
  assert.equal(validWidgetSettings('tab-bar',{items:JSON.stringify([...column,...column])}),false);
  assert.equal(validWidgetSettings('action-sheet',{actions:'not json'}),false);
  const draft={...createWorkspace('admin'),version:1};
  const item=draft.pages[0].blocks[0];
  Object.assign(item,{type:'instance',ref:3,overrides:{1:{widgetType:'tab-bar',widget:{items:'{}'}}}});
  assert.throws(()=>parseWorkspace(draft),/板块属性无效/);
});

test('R16 collaboration rejects malformed updates before changing a room revision',async t=>{
  const peer=crypto.randomUUID(),key=crypto.randomUUID();
  t.after(()=>expireRooms(Date.now()+31*60000));
  async function send(data){
    const request=Readable.from([Buffer.from(JSON.stringify({peer,key,name:'review',...data}))]);
    request.method='POST';
    request.headers={host:'localhost',origin:'http://localhost','content-type':'application/json'};
    const result={};
    await handleRoom(request,{writeHead(status){result.status=status;return this},end(json){result.data=JSON.parse(json)}});
    return result;
  }
  const content={...createWorkspace('admin'),version:1};
  assert.equal((await send({create:true,content})).data.revision,1);
  assert.equal((await send({revision:1,content:{...content,pages:[]}})).status,422);
  assert.equal((await send({revision:1,content:{...createWorkspace('social'),version:1}})).status,422);
  assert.deepEqual((await send({})).data.content,content);
  assert.equal((await send({revision:1,content})).data.revision,2);
  assert.equal((await send({revision:1,content})).data.accepted,false);
});

test('R17 deliveries omit unmapped Mock fields and optionally clear all records and initial values', async () => {
  const draft = createWorkspace('admin');
  const teams = structuredClone(sampleMock);
  teams.mock.params.state = '$filter';
  teams.mock.response.private = 'private-header';
  teams.mock.response.data.items[0].profile.private = 'private-detail';
  draft.data = {
    variables: { filter: '在线', note: 'private-note' },
    sources: { teams, staff: { columns: [{ key: 'name', label: '姓名' }], rows: [{ id: 1, name: 'private-person' }] } },
  };
  const workspace = parseWorkspace({ ...draft, version: 1 });
  const before = structuredClone(workspace);
  const full = deliveryDocument(workspace);
  const empty = deliveryDocument(workspace, { schemaOnly: true });
  const session = mockSession(full.data, { simulate: false });
  const binding = { source: 'teams' };
  assert.deepEqual(session.rows(binding).map(row => row.name), ['设计部']);
  session.set('filter', '离线');
  assert.deepEqual(session.rows(binding).map(row => row.name), ['工程部']);
  session.dispose();
  assert.deepEqual(empty.data.variables, { filter: null, note: null });
  assert.equal(empty.data.sources.teams.mock, undefined);
  for (const [key, source] of Object.entries(empty.data.sources)) {
    assert.deepEqual(source.columns, workspace.data.sources[key].columns);
    assert.deepEqual(source.rows, []);
  }
  const preview = mockSession(empty.data, { simulate: false });
  preview.set('filter', '已修改');
  assert.equal(preview.get('filter'), '已修改');
  preview.dispose();
  for (const format of ['html', 'zip', 'source']) {
    const text = await packageDelivery(full, '', '', format, '').text();
    assert.doesNotMatch(text, /private-header|private-detail|profile\.label/);
    assert.match(text, /private-person/);
    const blank = await packageDelivery(empty, '', '', format, '').text();
    assert.doesNotMatch(blank, /private-|设计部|工程部/);
  }
  assert.deepEqual(workspace, before);
});
