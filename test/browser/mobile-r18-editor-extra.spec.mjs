import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1536, height: 1000 } });
const key = 'haiyue-prototype-drafts-v1:project:admin';
const block = (id, type, extra) => ({id, type, title:type + id, text:'prior', x:0, y:0, width:160, height:80, ...extra});
const draft = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
async function open(page, blocks) {
  if (blocks) await page.addInitScript(({key,blocks}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({kind:'admin', version:1, current:1,
      pages:[{id:1, title:'Board', width:880, height:48000, blocks}]}));
  }, {key,blocks});
  await page.goto('/examples/prototype-editor/');
  await page.locator('.prototype-edit-frame').first().waitFor();
}

test('R18-05/06 duplicate at the boundary and reject an invalid ungroup without mutating history', async ({page}) => {
  await open(page, [
    block(1,'rectangle',{y:47990,height:10}),
    block(2,'form',{props:{compose:true}}),
    block(3,'group',{parentId:2,region:'body'}),
    block(4,'form',{parentId:3,region:'body',props:{compose:true}}),
    block(5,'rectangle',{parentId:2,region:'body',x:48000}),
  ]);
  const canvas = page.locator('#prototype-viewport');
  await page.locator('#prototype-selection').selectOption('5');
  await canvas.press('ArrowRight');
  expect((await draft(page)).pages[0].blocks[4].x).toBeLessThanOrEqual(48000);
  await page.locator('#prototype-selection').selectOption('1');
  await canvas.press('Control+d');
  await expect(page.locator('.prototype-edit-frame')).toHaveCount(6);
  expect((await draft(page)).pages[0].blocks.at(-1).y).toBeLessThanOrEqual(47990);
  await page.locator('#prototype-selection').selectOption('3');
  await canvas.press('Control+Shift+g');
  await expect(page.locator('#prototype-status')).toContainText('无法解组');
  expect((await draft(page)).pages[0].blocks.find(b => b.id === 4).parentId).toBe(3);
  await page.reload();
  await expect(page.getByLabel('页面名称')).toHaveValue('Board');
  await expect(page.locator('.prototype-edit-frame')).toHaveCount(6);
});

test('R18-07/18 clicking another layer commits text and fixed dimensions survive reload', async ({page}) => {
  await open(page,[block(1,'textbox',{size:{width:120,widthMode:'fixed'},breakpoints:{mobile:{size:{width:140}}}}),block(2,'rectangle',{x:300})]);
  const first = page.locator('.prototype-edit-frame[data-block-id="1"]');
  const second = page.locator('.prototype-edit-frame[data-block-id="2"]');
  await page.locator('#prototype-zoom').selectOption('1');
  await first.click();
  await page.locator('#prototype-title').fill('new title');
  await second.click();
  await first.click();
  await expect(page.locator('#prototype-title')).toHaveValue('new title');
  await page.locator('#prototype-viewport').press('Enter');
  await page.locator('.prototype-inline').fill('new text');
  await second.click();
  expect((await draft(page)).pages[0].blocks[0].text).toBe('new text');
  await first.click();
  await page.locator('#prototype-width').fill('180');
  await page.locator('#prototype-width').press('Tab');
  await page.reload();
  await expect(first).toHaveAttribute('width','180');
  const device = page.getByLabel('设备断点');
  await device.selectOption('mobile');
  await expect(first).toHaveAttribute('width','140');
  await page.locator('#prototype-width').fill('200');
  await page.locator('#prototype-width').press('Tab');
  await page.locator('#prototype-undo').click();
  await expect(first).toHaveAttribute('width','140');
  await page.locator('#prototype-redo').click();
  await expect(first).toHaveAttribute('width','200');
  await device.selectOption('desktop');
  await expect(first).toHaveAttribute('width','180');
});

test('R18-08 stale edits fork the project and each tab reopens its own version', async ({page,context}) => {
  await open(page,[block(1,'textbox')]);
  const other = await context.newPage();
  await open(other);
  const edit = async (p, field, value) => {
    const input = p.locator('#prototype-'+field);
    await input.fill(value);
    await input.press('Tab');
  };
  await edit(page,'title','first');
  await edit(other,'x','65');
  expect((await draft(page)).pages[0].blocks[0].title).toBe('first');
  const id = await other.evaluate(() => JSON.parse(sessionStorage.getItem('haiyue-prototype-drafts-v1:view')).active);
  expect(id).not.toBe('admin');
  await page.reload();
  await expect(page.locator('#prototype-title')).toHaveValue('first');
  await other.reload();
  await expect(other.locator('#prototype-title')).toHaveValue('textbox1');
  await expect(other.locator('#prototype-x')).toHaveValue('65');
  await expect(other.locator('#prototype-active-project')).toContainText('冲突副本');
});

test('R18-16/17 overview retargets conditional jumps without reusing reserved block ids', async ({page}) => {
  const step = {type:'page',page:2,condition:'truth',left:'$visible'};
  const record = {kind:'admin',version:1,current:1,library:[{id:1,name:'Missing',page:2,block:1}],
    pages:[1,2,3].map(id=>({id,title:'Page '+id,sheet:1,width:300,height:300,blocks:id===1?[
      block(1,'rectangle',{events:[{on:'click',steps:[step]}]}), block(2,'instance',{y:100,ref:1})]:[]}))};
  await page.addInitScript(({key,record})=>localStorage.setItem(key,JSON.stringify(record)),{key,record});
  await open(page);
  await page.locator('#prototype-selection').selectOption('1');
  await page.locator('#prototype-overview').click();
  const article = id => page.locator('#prototype-atlas article[data-page="'+id+'"]');
  const connect = async (from,to) => {
    const a = await article(from).locator('[data-link]').boundingBox(), b = await article(to).boundingBox();
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
    await page.mouse.down();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:5});
    await page.mouse.up();
  };
  await connect(1,3);
  await connect(2,1);
  const {pages} = await draft(page);
  expect(pages[0].blocks[0].events[0].steps).toEqual([{...step,page:3}]);
  expect(pages[1].blocks[0].id).toBe(2);
});

test('R18-11/34 bound form forgets deleted records and variable input enforces the model limit', async ({page}) => {
  await open(page);
  const values = await page.evaluate(async()=>{
    const {createPrototypeDataSession}=await import('/examples/prototype-data.js');
    const {renderBoundPrototypeBlock}=await import('/examples/prototype-data-blocks.js');
    const session=createPrototypeDataSession({variables:{id:'1',query:''},sources:{staff:{
      columns:[{key:'name',label:'Name'}],rows:[{id:'1',name:'Old'}]}}});
    const form=document.createElement('section'), input=document.createElement('section');
    document.body.append(form,input);
    renderBoundPrototypeBlock(form,{id:1,type:'data-form',title:'Form',binding:{source:'staff',selectionVariable:'id'}},{session});
    const change=(field,value)=>{field.value=value;field.dispatchEvent(new Event('input',{bubbles:true,composed:true}));};
    change(form.querySelector('hy-input'),'Alice');
    session.mutate('remove','staff','1');
    session.mutate('create','staff','1','name','Bob');
    renderBoundPrototypeBlock(input,{id:2,type:'input',title:'Query',text:'',binding:{variable:'query'}},{session});
    const query=input.querySelector('hy-input');
    change(query,'a'.repeat(1001));
    const result=[form.querySelector('hy-input').value,query.shadowRoot.querySelector('input').maxLength,query.value.length,session.get('query').length];
    change(query,'');
    session.dispose();
    return [...result,session.get('query')];
  });
  expect(values).toEqual(['Bob',1000,1000,1000,'']);
});

test('R18-13 picture export retains SVG line geometry and rasterizes full width', async ({page}) => {
  await open(page);
  const result = await page.evaluate(async()=>{
    const {exportPictures}=await import('/examples/prototype-pictures.js');
    const sheet={id:1,kind:'admin',title:'Board',width:200,height:100,background:'#ffffff',blocks:[
      {id:1,title:'Line',text:'',type:'line',x:10,y:8,width:180,height:8,design:{ink:'#ff0000'}}]};
    const project={...sheet,pages:[sheet]};
    const [svg]=await exportPictures(project,'svg');
    const xml=await svg.text();
    const [png]=await exportPictures(project,'png');
    const img=new Image();
    img.src=URL.createObjectURL(png);
    await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=200; canvas.height=100;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    URL.revokeObjectURL(img.src);
    const data=ctx.getImageData(0,0,200,100).data;
    const columns = new Set();
    for(let i=0;i<data.length;i+=4) if(data[i]>data[i+1]+30) columns.add(i/4%200);
    return [xml.includes('preserveAspectRatio="none"'),xml.includes('vector-effect="non-scaling-stroke"'),columns.size];
  });
  expect(result.slice(0,2)).toEqual([true,true]);
  expect(result[2]).toBeGreaterThanOrEqual(175);
});

test('R18-32 shared fonts remain until the last surface is removed', async ({page}) => {
  await open(page);
  expect(await page.evaluate(async()=>{
    const {assetFont,fontSource}=await import('/examples/prototype-design.js');
    const url='data:font/woff2;base64,AA==';
    const count=()=>[...document.fonts].filter(f=>f.family.startsWith('hy-design-font-')).length;
    const make=()=>{
      const el=document.createElement('span');
      document.body.append(el);
      el.style.fontFamily=assetFont(url,el);
      return el;
    };
    const a=make(),b=make(),name=a.style.fontFamily;
    await Promise.resolve();
    const both=count();
    a.remove();
    await Promise.resolve();
    const one=count();
    b.remove();
    await Promise.resolve();
    return [both,one,count(),fontSource(name)===undefined];
  })).toEqual([1,1,0,true]);
});

test('R19-03/14/29 canvas changes and arrow keys preserve active breakpoint dimensions and history', async ({page}) => {
  await open(page,[block(1,'rectangle',{size:{width:120,widthMode:'fixed'},breakpoints:{mobile:{size:{width:140}}}})]);
  const frame = page.locator('.prototype-edit-frame[data-block-id="1"]');
  const height = page.locator('#prototype-canvas-height');
  await height.fill('700'); await height.press('Tab');
  await expect(frame).toHaveAttribute('width','120');
  await page.locator('#prototype-viewport').press('ArrowRight');
  await expect(frame).toHaveAttribute('width','120');
  await page.getByLabel('设备断点').selectOption('mobile');
  await height.fill('710'); await height.press('Tab');
  await expect(frame).toHaveAttribute('width','140');
  await frame.locator('.handle.e').press('ArrowRight');
  const width = async () => (await draft(page)).pages[0].blocks[0].breakpoints.mobile.size.width;
  await expect.poll(width).toBe(141);
  await page.locator('#prototype-undo').click();
  await expect(frame).toHaveAttribute('width','140');
  await page.locator('#prototype-redo').click();
  await page.reload();
  await expect(frame).toHaveAttribute('width','141');
  expect((await draft(page)).pages[0].blocks[0].size.width).toBe(120);
});

test('R19-04 right pinned children follow effective mobile width', async ({page}) => {
  await open(page,[block(1,'form',{width:340,props:{compose:true},layout:{mode:'free'},breakpoints:{mobile:{size:{width:220}}}}),
    block(2,'rectangle',{x:110,parentId:1,region:'body',width:100,pinX:'end'})]);
  await page.getByLabel('设备断点').selectOption('mobile');
  const width=page.locator('#prototype-width');
  await width.fill('250'); await width.press('Tab');
  const position = async () => (await draft(page)).pages[0].blocks[1].x;
  await expect.poll(position).toBe(140);
  await page.locator('#prototype-undo').click();
  await expect.poll(position).toBe(110);
});

test('R19-05/15 inline text survives reload and changing layers commits geometry', async ({page}) => {
  await open(page,[block(1,'textbox'),block(2,'rectangle',{x:360})]);
  const frame=page.locator('.prototype-edit-frame[data-block-id="1"]');
  await frame.click();
  await page.locator('#prototype-viewport').press('Enter');
  await page.locator('.prototype-inline').fill('inline draft');
  await expect.poll(async () => (await draft(page)).pages[0].blocks[0].text).toBe('inline draft');
  await page.reload();
  await frame.click();
  await expect(page.locator('#prototype-text')).toHaveValue('inline draft');
  await page.locator('#prototype-viewport').press('Enter');
  await page.locator('.prototype-inline').fill('discarded');
  await page.locator('.prototype-inline').press('Escape');
  await page.locator('#prototype-x').fill('130');
  await page.locator('.prototype-edit-frame[data-block-id="2"]').click();
  const [first, second] = (await draft(page)).pages[0].blocks;
  expect([first.x,second.x,first.text]).toEqual([130,360,'inline draft']);
});

test('R19-13 an untouched tab never forks a default template', async ({page,context}) => {
  await open(page);
  const other = await context.newPage();
  await open(other);
  await page.locator('#prototype-title').fill('edited');
  await page.locator('#prototype-title').press('Tab');
  await other.mouse.click(1,1);
  await other.reload();
  await expect(other.locator('#prototype-title')).toHaveValue('edited');
  expect(await other.evaluate(() => Object.keys(localStorage).filter(k=>k.includes(':project:')))).toEqual([key]);
});
