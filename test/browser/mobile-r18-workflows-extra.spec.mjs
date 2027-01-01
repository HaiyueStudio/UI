import { expect, test } from '@playwright/test';

async function setup(page, register = true) {
  await page.route('**/r18.html', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
  await page.goto('/r18.html');
  if (register) await page.evaluate(async () => (await import('/dist/index.js')).defineHaiyueUI());
}

test('R18-01/03 required selectors inherit names and area paths keep their JSON contract', async ({page}) => {
  await setup(page);
  for (const tag of ['hy-selector','hy-area-picker','hy-cascader']) {
    const result = await page.evaluate(async tag => {
      document.body.innerHTML = '<hy-form preserve><hy-form-item name="x" label="Region" required><'+tag+'></'+tag+'></hy-form-item></hy-form>';
      const form = document.querySelector('hy-form'), item = form.querySelector('hy-form-item'), field = item.firstElementChild;
      field.options = [{label:'A',value:'a'}];
      await Promise.resolve();
      const empty = await form.submit();
      form.setFieldValue('x', tag === 'hy-selector' ? 'a' : ['a']);
      const values = [];
      form.addEventListener('form-submit', event => values.push(event.detail.values.x));
      await form.submit();
      if (tag !== 'hy-selector') {
        field.multiple = true;
        form.setFieldValue('x', [['a']]);
        await form.submit();
        item.remove();
        await form.submit();
        form.formElement.append(item);
        await Promise.resolve();
        item.normalizeValue = value => value[0][0];
        await form.submit();
      }
      return [empty, field.getAttribute('name'), field.getAttribute('aria-label'), values];
    }, tag);
    expect(result).toEqual([false,'x','Region',tag === 'hy-selector' ? ['a'] : ['["a"]','[["a"]]','[["a"]]','a']]);
  }
});

test('R18-02/04 normalization consumes each successful entry and preserves disabled selections separately', async ({page}) => {
  await setup(page);
  for (const calendar of [true,false]) {
    const result = await page.evaluate(async calendar => {
      const tag = calendar ? 'hy-calendar' : 'hy-selector';
      document.body.innerHTML = '<hy-form preserve><hy-form-item name=x><'+tag+' name=x '+(calendar?'range':'multiple')+'></'+tag+'></hy-form-item><input name=x value=tail></hy-form>';
      const form = document.querySelector('hy-form'), item = form.querySelector('hy-form-item'), field = item.firstElementChild;
      const options = [{value:'a',label:'A'}, {value:'b',label:'B'}];
      if (!calendar) field.options = options;
      field.values = calendar ? ['2026-01-01','2026-02-02'] : ['a','b'];
      const values = [];
      form.addEventListener('form-submit', e => values.push(e.detail.formData.getAll('x')));
      for (const list of [[],['normal'],['first','second']]) {
        item.normalizeValue = () => list;
        await form.submit();
      }
      form.querySelector('input').remove();
      item.normalizeValue = null;
      if (calendar) field.disabledDate = d => d.endsWith('02');
      else field.options = [options[0], {...options[1],disabled:true}];
      await Promise.resolve();
      const mounted = await form.submit();
      item.remove();
      const detached = await form.submit();
      form.formElement.prepend(item);
      await Promise.resolve();
      return {values, mounted, detached, restored:field.values};
    }, calendar);
    expect(result.values.slice(0,3)).toEqual([['tail'],['normal','tail'],['first','second','tail']]);
    expect([result.mounted,result.detached]).toEqual([!calendar,!calendar]);
    if (!calendar) expect(result.values.at(-1)).toEqual(['a']);
    expect(result.restored).toEqual(calendar ? ['2026-01-01','2026-02-02'] : ['a','b']);
  }
});

test('R18-21 short pages continue until finished and an empty page cannot spin', async ({page}) => {
  await setup(page);
  expect(await page.evaluate(async () => {
    const target = document.createElement('div');
    target.style.cssText = 'height:120px;overflow:auto';
    const more = document.createElement('hy-infinite-scroll');
    document.body.append(target, more);
    more.scrollTarget = target;
    more.threshold = 0;
    let pages = 0, empty = 0;
    more.loadMore = () => {
      const row = document.createElement('div');
      row.style.height = '30px';
      target.append(row);
      return ++pages < 3;
    };
    const settle = async () => { for (let i=0;i<7;i++) await new Promise(requestAnimationFrame); };
    await settle();
    const state = more.state;
    more.loadMore = () => { empty++; return true; };
    more.reset();
    await settle();
    return [pages,state,empty];
  })).toEqual([3,'finished',1]);
});

test('R18-22 address list receives the resolved path after late region options', async ({page}) => {
  await setup(page);
  expect(await page.evaluate(() => {
    const editor = document.createElement('hy-address-edit'), list = document.createElement('hy-address-list');
    document.body.append(editor,list);
    editor.value = {id:'1',recipient:'Jo',phone:'123',region:['n','c'],street:'One'};
    list.items = [{...editor.value,regionLabel:''}];
    const description = () => list.shadowRoot.querySelector('hy-cell').getAttribute('description');
    const fallback = description();
    editor.areaOptions = [{label:'North',value:'n',children:[{label:'City',value:'c'}]}];
    editor.addEventListener('address-save',event=>{list.items = [event.detail];});
    return [fallback,editor.save(),description()];
  })).toEqual(['n c One',true,'North City One']);
});

test('R18-23/24 locate an unavailable wheel and restore a half-selected calendar', async ({page}) => {
  await setup(page);
  expect(await page.evaluate(() => {
    document.body.innerHTML = '<hy-picker-group><hy-calendar slot="day" range></hy-calendar><hy-wheel-picker slot="time" loading></hy-wheel-picker></hy-picker-group>';
    const group = document.querySelector('hy-picker-group'), [day,time] = group.children;
    group.tabs = [{key:'day',label:'Date'},{key:'time',label:'Time'}];
    day.multipleValues = ['2026-12-15'];
    group.begin();
    day.values = ['2026-12-15','2026-12-17'];
    const rejected = group.confirm();
    const tab = group.shadowRoot.querySelector('hy-tabs').value;
    const notice = group.shadowRoot.querySelector('[role=status]').textContent;
    group.cancel();
    const restored = [...day.multipleValues];
    day.values = ['2026-12-15','2026-12-17'];
    time.loading = false;
    time.options = [{label:'Morning',value:'am'}]; time.value = 'am';
    return [rejected,tab,Boolean(notice),restored,group.confirm()];
  })).toEqual([false,'time',true,['2026-12-15'],true]);
});

test('R18-25/26/35 virtual list upgrade, keyed prepend and synchronous item replacement', async ({page}) => {
  await setup(page,false);
  const result = await page.evaluate(async () => {
    const list = document.createElement('hy-virtual-list');
    document.body.append(list);
    Object.assign(list,{height:100,itemHeight:20,overscan:0,items:Array.from({length:50},(_,i)=>i),getItemKey:x=>x});
    (await import('/dist/virtual-list.js')).defineVirtualListComponents();
    list.scrollToKey(10,'start');
    const viewport = list.scrollElement;
    const before = [viewport.clientHeight,viewport.scrollTop,list.scrollToKey(100)];
    list.items = [-1,...list.items];
    const anchor = viewport.scrollTop;
    let once = true;
    list.renderItem = item => {
      if (once) { once=false; list.items=[100,101,102,103]; }
      return String(item);
    };
    await new Promise(requestAnimationFrame);
    return [before,anchor,Array.from(list.shadowRoot.querySelectorAll('[data-hy-virtual-list-generated]'),el=>el.textContent)];
  });
  expect(result).toEqual([[100,200,false],220,['100','101','102','103']]);
});

test('R18-27/28 RTL tracks stay visible and custom action padding fits the row', async ({page}) => {
  await setup(page);
  await page.emulateMedia({reducedMotion:'no-preference'});
  const result = await page.evaluate(async () => {
    document.body.innerHTML = '<hy-barrage dir="rtl" rows="1" paused style="width:300px"></hy-barrage><hy-text-ellipsis style="width:240px">ABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKLMNOPQRSTUVWXYZ</hy-text-ellipsis><style>hy-text-ellipsis::part(action){padding-inline:50px}</style>';
    const bar = document.querySelector('hy-barrage'), text = document.querySelector('hy-text-ellipsis');
    bar.items = ['Test'];
    const track = bar.shadowRoot.querySelector('.track'), animation = track.getAnimations()[0];
    const visible = [];
    for(const direction of ['ltr','rtl']) {
      bar.dir = direction;
      for (const phase of [0,.5,.9]) {
        animation.currentTime = animation.effect.getTiming().duration * phase;
        await new Promise(requestAnimationFrame);
        const view = bar.getBoundingClientRect();
        visible.push([...track.querySelectorAll('[part=item]')].some(el => {
          const box = el.getBoundingClientRect();
          return box.left < view.right && box.right > view.left;
        }));
      }
    }
    return [visible,text.truncated,text.offsetHeight <= Math.ceil(parseFloat(getComputedStyle(text).lineHeight))];
  });
  expect(result).toEqual([Array(6).fill(true),true,true]);
});

test('R18-30 sortable cards follow container columns for keyboard reordering', async ({page}) => {
  await setup(page);
  await page.evaluate(() => {
    const el = document.createElement('hy-upload');
    el.style.width='600px'; el.listType='picture-card'; el.sortable=true;
    el.fileList = Array.from({length:5},(_,i)=>({uid:''+i,name:'file'+i,status:'done'}));
    document.body.append(el);
  });
  const upload = page.locator('hy-upload'), grid = upload.locator('hy-sortable');
  await expect(grid).toHaveJSProperty('columns',4);
  const handle = upload.getByRole('button',{name:'Reorder file file0'});
  await handle.press('Space'); await handle.press('ArrowRight'); await handle.press('Enter');
  await expect.poll(()=>upload.evaluate(el=>el.fileList.map(f=>f.uid))).toEqual(['1','0','2','3','4']);
  await upload.evaluate(el=>{ el.style.width='280px'; });
  await expect(grid).toHaveJSProperty('columns',2);
  await handle.press('Space'); await handle.press('ArrowDown'); await handle.press('Enter');
  await expect.poll(()=>upload.evaluate(el=>el.fileList.map(f=>f.uid))).toEqual(['1','2','3','0','4']);
});

test('R18-31 upload progress does not rebuild an open preview', async ({page}) => {
  await setup(page);
  const result = await page.evaluate(async () => {
    const upload = document.createElement('hy-upload');
    document.body.append(upload);
    upload.multiple=true; upload.listType='picture'; upload.previewGroup=true;
    let progress;
    upload.request=({onProgress})=>{progress=onProgress;return new Promise(()=>{});};
    void upload.selectFiles([new File(['x'],'a.png',{type:'image/png'})]);
    await new Promise(requestAnimationFrame);
    if (!upload.previewFile(upload.fileList[0].uid)) throw Error('Preview was not opened');
    const stringify = JSON.stringify;
    let calls=0;
    try {
      JSON.stringify=(value,...rest)=>{
        if (Array.isArray(value) && value[0]?.src) calls++;
        return stringify(value,...rest);
      };
      for (let i=1;i<=10;i++) progress(i);
    } finally { JSON.stringify=stringify; }
    return [calls,upload.shadowRoot.querySelector('progress').value];
  });
  expect(result).toEqual([0,10]);
});
