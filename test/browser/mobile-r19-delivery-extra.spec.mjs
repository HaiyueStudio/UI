import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseWorkspace } from '../../examples/prototype-project.js';
import { deliveryDocument, packageDelivery } from '../../examples/prototype-delivery.js';
import { focusedRuntime } from '../../examples/prototype-bundle.js';

test('R19-17 offline table bound through an instance exposes a working retry button', async ({page}) => {
  const shape = {id:1,x:0,y:0,width:480,height:220,title:'Data',text:''};
  const board = {kind:'admin',title:'Board',width:600,height:400};
  const project = parseWorkspace({version:1,kind:'admin',current:1,
    data:{sources:{people:{columns:[{key:'name',label:'Name'}],rows:[{id:'1',name:'Recovered'}],state:'error'}},variables:{}},
    pages:[{...board,id:1,blocks:[{...shape,type:'instance',ref:1,overrides:{1:{binding:{source:'people'}}}}]},
      {...board,id:2,blocks:[{...shape,type:'table'}]}],
    library:[{id:1,page:2,block:1,name:'Master'}]});
  const doc=deliveryDocument(project,{pageIds:new Set([1])});
  const modules=JSON.parse(readFileSync(new URL('../../examples/vendor/prototype-modules.json',import.meta.url),'utf8'));
  await page.setContent(await packageDelivery(doc,'',focusedRuntime(doc,modules),'html').text());
  const retry=page.getByRole('button',{name:'重试'});
  await expect(retry).toBeVisible();
  await retry.press('Enter');
  // The offline runtime replaces its error notice asynchronously after retry.
  await expect(page.getByRole('cell',{name:'Recovered',exact:true})).toBeVisible({timeout:15_000});
  await expect(retry).toBeHidden();
});

test('R19-18/19 nested boards share tokens and exiting clones retain their font until cancelled', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/examples/prototype-editor/');
  const path=[join(process.env.WINDIR ?? 'C:/Windows','Fonts','consola.ttf'),
    '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf','/System/Library/Fonts/Supplemental/Arial.ttf'].find(p=>existsSync(p));
  const font='data:font/ttf;base64,'+(path ? readFileSync(path).toString('base64') : 'AA==');
  const result=await page.evaluate(async ({font,load})=>{
    const {renderPrototypePage}=await import('/examples/prototype-page.js');
    const {fontSource}=await import('/examples/prototype-design.js');
    const board=document.body.appendChild(document.createElement('div'));
    const base={kind:'admin',width:520,height:120,title:'T'};
    const shape={id:1,type:'textbox',width:500,height:100,x:0,y:0,fontAsset:font,text:'WWW',title:'text'};
    const a={...base,id:1,blocks:[shape],motion:{exit:'fade',duration:3000}};
    const b={...base,id:2,blocks:[]};
    renderPrototypePage(board,a);
    const name=board.querySelector('.prototype-textbox').style.fontFamily;
    if(load) await document.fonts.load('24px '+name);
    renderPrototypePage(board,b);
    await Promise.resolve();
    const ghost=document.querySelector('[aria-hidden=true] .prototype-textbox').closest('[aria-hidden=true]');
    const retained=fontSource(name)===font;
    ghost.getAnimations()[0].cancel();
    await new Promise(requestAnimationFrame);
    const released=!fontSource(name);
    let reads=0;
    const tokens={mode:'light',modes:['light'],rows:[{name:'ink',type:'color',get values(){reads++;return {light:'#ffffff'};}}]};
    const master={...base,id:3,blocks:[{...shape,type:'rectangle',fontAsset:undefined,tokens:{background:'ink'}}]};
    const root={...b,blocks:Array.from({length:20},(_,i)=>({...shape,type:'instance',fontAsset:undefined,id:i+1,ref:1}))};
    const workspace={theme:{tokens},pages:[root,master],library:[{id:1,page:3,block:1,name:'M'}]};
    renderPrototypePage(board,root,undefined,{workspace,snapshot:true});
    return [retained,released,reads,board.querySelectorAll('.prototype-instance-board').length];
  },{font,load:!!path});
  expect(result).toEqual([true,true,1,20]);
});

test('R19-20/32 live record type changes and input limits keep model and control in sync', async ({page}) => {
  await page.goto('/examples/prototype-editor/');
  const result=await page.evaluate(async()=>{
    const {createPrototypeDataSession}=await import('/examples/prototype-data.js');
    const {renderBoundPrototypeBlock}=await import('/examples/prototype-data-blocks.js');
    const session=createPrototypeDataSession({variables:{id:'1',query:''},
      sources:{staff:{columns:[{key:'name',label:'Name'}],rows:[{id:'1',name:42}]}}});
    const form=document.createElement('section'), input=document.createElement('section');
    document.body.append(form,input);
    renderBoundPrototypeBlock(form,{id:1,type:'data-form',title:'Form',binding:{source:'staff',selectionVariable:'id'}},{session});
    const hy=form.querySelector('hy-input');
    const read=()=>[hy.type,hy.value,hy.shadowRoot.querySelector('input').value];
    const fields=[read()];
    for(const name of ['newname',23]) {
      session.update('staff','1',{name});
      fields.push(read());
    }
    renderBoundPrototypeBlock(input,{id:2,type:'input',title:'Query',text:'',binding:{variable:'query'}},{session});
    const f=input.querySelector('hy-input');
    const lengths=[998,999].map(n=>{
      f.value='a'.repeat(n)+'🎈';
      f.dispatchEvent(new Event('input',{bubbles:true,composed:true}));
      return [session.get('query').length,session.get('query').isWellFormed(),f.value===session.get('query')];
    });
    return [fields,lengths];
  });
  expect(result).toEqual([[['number','42','42'],['text','newname','newname'],['number','23','23']],[[1000,true,true],[999,true,true]]]);
});
