import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async () => {
    (await import('/dist/index.js')).defineHaiyueUI();
    window.mountField = (tag, attrs = '', required = false) => {
      document.body.innerHTML = '<hy-form preserve><hy-form-item name=x '+(required?'required':'')+'><hy-'+tag+' '+attrs+'></hy-'+tag+'></hy-form-item></hy-form>';
      const form = document.querySelector('hy-form'), item = form.querySelector('hy-form-item');
      const values = [];
      form.addEventListener('form-submit', e => values.push(e.detail.formData.getAll('x')));
      return { form, item, field:item.firstElementChild, values };
    };
  });
});

test('R19-06/07/08 successful choices drive required, normalization and async validation', async ({page}) => {
  const result = await page.evaluate(async () => {
    const options = [{label:'A',value:'a'}, {label:'B',value:'b'}];
    const disabled = [options[0],{...options[1],disabled:true}];
    const empty = [];
    for (const attrs of ['', 'multiple']) {
      const {form,field} = window.mountField('selector',attrs,true);
      field.options = disabled;
      field.value = 'b';
      await Promise.resolve();
      empty.push(await form.submit());
    }
    const {form, item, field, values} = window.mountField('selector','multiple');
    field.options = options;
    field.values = ['a','b'];
    await Promise.resolve();
    let finish;
    item.rules = [{validator:()=>new Promise(resolve => { finish=resolve; })}];
    const pending = form.submit();
    await Promise.resolve();
    field.options = disabled;
    finish();
    const stale = await pending;
    item.rules = [];
    item.normalizeValue = v => v.map(s => s.toUpperCase());
    const tail = document.createElement('input');
    tail.name='x'; tail.value='tail';
    form.formElement.append(tail);
    await form.submit();
    tail.remove();
    item.remove();
    await form.submit();
    form.formElement.prepend(item);
    await Promise.resolve();
    return {empty, stale, values, restored:field.values};
  });
  expect(result).toEqual({empty:[false,false],stale:false,values:[['A','tail'],['A']],restored:['a','b']});
});

test('R19-09 calendar preserves effective validity across unmounts', async ({page}) => {
  const result = await page.evaluate(async () => {
    const rows = [];
    for (const attrs of ['range readonly','range','required range','required multiple','','range required']) {
      const {form,item,field} = window.mountField('calendar',attrs);
      if (!attrs.includes('required')) field.multipleValues=['2026-11-02'];
      if (!attrs) field.disabledDate = () => true;
      if (attrs === 'range required') {
        field.values=['2026-11-02','2026-11-03'];
        field.setCustomValidity('blocked');
      }
      await Promise.resolve();
      const mounted = await form.submit();
      item.remove();
      rows.push([mounted,await form.submit()]);
    }
    return rows;
  });
  expect(result).toEqual([[true,true],...Array(5).fill([false,false])]);
});

test('R19-10/11/12 invalid areas never submit a prefix and late options restore a replacement field', async ({page}) => {
  expect(await page.evaluate(async () => {
    const {form,item,field,values} = window.mountField('area-picker','',true);
    const options = [{value:'n',label:'North',children:[{value:'c',label:'City'},{value:'b',label:'Blocked',disabled:true}]}];
    field.options = options;
    await Promise.resolve();
    form.setFieldValue('x',['n','b']);
    const invalid = await form.submit();
    form.setFieldValue('x',['n','c']);
    item.remove();
    await form.submit();
    form.formElement.innerHTML='<hy-form-item name=x required><hy-area-picker></hy-area-picker></hy-form-item>';
    await Promise.resolve();
    const next = form.querySelector('hy-area-picker');
    next.options = options;
    await form.submit();
    next.options = [{label:'A',value:'a'}];
    form.setFieldErrors({x:'server'});
    next.open = true;
    next.shadowRoot.querySelector('[role=option]').click();
    await Promise.resolve();
    const touched = next.parentElement.touched;
    return [invalid, values, touched, await form.submit()];
  })).toEqual([false,[['["n","c"]'],['["n","c"]'],['["a"]']],true,true]);
});

test('R19-21/22 updated options replace stale region labels and wheel notices', async ({ page }) => {
  expect(await page.evaluate(async () => {
    const editor = document.createElement('hy-address-edit');
    document.body.append(editor);
    editor.value={recipient:'A',phone:'1',region:['n'],street:'Town'};
    editor.areaOptions=[{label:'North',value:'n'}];
    editor.value=editor.value;
    editor.areaOptions=[{label:'New Name',value:'n'}];
    const saved = editor.save();
    const group = document.createElement('hy-picker-group');
    group.innerHTML='<hy-wheel-picker slot="time" loading></hy-wheel-picker>';
    group.tabs=[{key:'time',label:'Time'}];
    document.body.append(group);
    const time=group.firstChild;
    const notice=group.shadowRoot.querySelector('[role=status]');
    const failed=group.confirm();
    const blocked=notice.textContent;
    time.loading=false;
    time.options=[{value:'1',label:'AM'}];
    await Promise.resolve();
    const recovered=notice.textContent;
    const accepted=group.confirm();
    time.loading=true;
    group.confirm();
    group.tabs=[];
    return [saved,editor.value.regionLabel,failed,blocked,recovered,accepted,notice.textContent];
  })).toEqual([true,'New Name',false,'Loading…','',true,'']);
});

test('R19-23/24 decorative transforms do not trigger loads and hidden footers do not block them', async ({page}) => {
  expect(await page.evaluate(async () => {
    const results = [];
    for (const hidden of [true,false]) {
      const box=document.createElement('div'), tail=document.createElement('div');
      box.style.cssText='height:160px;overflow:auto';
      tail.hidden=hidden;
      box.append(tail);
      const more=document.createElement('hy-infinite-scroll');
      document.body.append(box,more);
      more.scrollTarget=box;
      more.threshold=0;
      let calls=0;
      more.loadMore=()=>{
        calls++;
        if (!hidden) tail.style.transform='translateY('+calls+'px)';
        else {
          const row=document.createElement('div');
          row.style.height='30px'; box.insertBefore(row,tail);
        }
        return calls<3;
      };
      for (let i=0;i<8;i++) await new Promise(requestAnimationFrame);
      results.push([calls,more.state]);
      more.remove(); box.remove();
    }
    return results;
  })).toEqual([[3,'finished'],[1,'idle']]);
});

test('R19-25/26 virtual list commits only current rows, events and measured offsets', async ({page}) => {
  const result=await page.evaluate(() => {
    const make=()=>document.body.appendChild(document.createElement('hy-virtual-list'));
    const rows=list=>Array.from(list.shadowRoot.querySelectorAll('[role=listitem]'),n=>n.textContent);
    const mount=make(), blur=make(), heights=make();
    const events=[],changes=[];
    let once=true;
    customElements.define('test-row',class extends HTMLElement {
      connectedCallback(){if (once) {once=false;mount.items=[9,10];}}
    });
    mount.addEventListener('visible-range-change',e=>events.push(e.detail.total));
    mount.renderItem=item=>{const n=document.createElement('test-row');n.textContent=item;return n;};
    mount.items=[0,1,2,3];
    blur.renderItem=item=>{
      const b=document.createElement('button');
      b.textContent=item;
      b.onblur=()=>{blur.items=[7,8];};
      return b;
    };
    blur.items=[1,2,3];
    blur.shadowRoot.querySelector('button').focus();
    blur.addEventListener('visible-range-change',e=>changes.push(e.detail.total));
    blur.items=[4,5,6];
    let clicked;
    blur.addEventListener('item-click',e=>{clicked=e.detail.item;});
    blur.shadowRoot.querySelector('button').click();
    heights.height=60;
    heights.getItemHeight=value=>{
      if (value===10 && heights.items[0]===10) heights.items=Array(5).fill(80);
      return value;
    };
    heights.items=Array(5).fill(10);
    heights.scrollToIndex(2,'start');
    return [rows(mount),events,rows(blur),changes,clicked,heights.scrollElement.scrollTop];
  });
  expect(result).toEqual([['9','10'],[2],['7','8'],[2],7,160]);
});

test('R19-27 ellipsis includes text part spacing before deciding whether to truncate', async ({page}) => {
  await page.addStyleTag({content:'hy-text-ellipsis::part(text){letter-spacing:10px}'});
  const t=page.locator('hy-text-ellipsis');
  await page.evaluate(()=>{
    document.body.innerHTML='<hy-text-ellipsis style="width:170px;font:16px/24px monospace">ABCDEFGHIJKLM</hy-text-ellipsis>';
  });
  await expect(t).toHaveJSProperty('truncated',true);
  await expect(t).toHaveJSProperty('offsetHeight',24);
  await t.getByRole('button').click();
  await expect(t).toHaveJSProperty('expanded',true);
  await t.evaluate(el=>{el.content='short';});
  await expect(t.getByRole('button')).toHaveCount(0);
});

test('R19-28/30 responsive sortable grids settle without observer errors and respect percent gaps', async ({page}) => {
  const result = await page.evaluate(async () => {
    const errors=[];
    window.addEventListener('error',event=>errors.push(event.message));
    const upload=document.createElement('hy-upload');
    upload.style.width='600px';
    upload.listType='picture-card'; upload.sortable=true;
    upload.fileList=Array.from({length:5},(_,i)=>({uid:String(i),name:'file'+i,status:'done'}));
    document.body.append(upload);
    const grid=upload.shadowRoot.querySelector('hy-sortable');
    const cols=[];
    for(const width of [600,280,600,280,200,400]) {
      upload.style.width=width+'px';
      for(let i=0;i<4;i++) await new Promise(requestAnimationFrame);
      cols.push(grid.columns);
    }
    upload.style.setProperty('--hy-space-4','5%');
    for(let i=0;i<4;i++) await new Promise(requestAnimationFrame);
    const size=grid.firstElementChild.offsetWidth;
    cols.push(grid.columns);
    upload.sortable=false;
    return [cols,size,upload.shadowRoot.querySelector('li').offsetWidth,errors];
  });
  expect(result).toEqual([[4,2,4,2,1,3,2],190,190,[]]);
});
