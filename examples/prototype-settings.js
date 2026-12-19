import { parsePrototypeData } from './prototype-data.js';
import { motionFields } from './prototype-motion.js';
import { renderLayoutFields } from './prototype-layout-controls.js';

import { sampleMock } from './prototype-mock.js';
export function initializePrototypeSettings(root, { state, selectDevice, changePage, changeData }) {
  const deviceField = root.querySelector('#prototype-device');
  const pageFields = root.querySelector('#prototype-page-layout-fields');
  const dataButton = root.querySelector('#prototype-edit-data');
  const dialog = root.querySelector('#prototype-data-dialog');
  const variables = root.querySelector('#prototype-data-variables');
  const sources = root.querySelector('#prototype-data-sources');
  const dataError = root.querySelector('#prototype-data-error');
  root.querySelector('#prototype-mock').onclick=()=>{
    try {
      const current=JSON.parse(sources.value);
      if(!current||Array.isArray(current)||typeof current!=='object')throw Error();
      let i=1;
      while(Object.hasOwn(current,'mock'+i))i++;
      sources.value=JSON.stringify({...current,['mock'+i]:sampleMock},null,2);
      sources.scrollTop=sources.scrollHeight;
      dataError.textContent='已插入 mock'+i+'，可修改 params、path 和 fields 后保存';
    }catch{dataError.textContent='请先修正数据源 JSON'}
  };
  const simulation = root.querySelector('#prototype-data-preview');
  const source = root.querySelector('#prototype-preview-source');
  const status = root.querySelector('#prototype-preview-state');
  let pageFieldsState;
  let simulationData;

  deviceField.addEventListener('change', () => selectDevice(deviceField.value));
  dataButton.addEventListener('click', () => {
    const data = state().workspace.data;
    variables.value = JSON.stringify(data?.variables ?? {}, null, 2);
    sources.value = JSON.stringify(data?.sources ?? {}, null, 2);
    dataError.textContent = '';
    dialog.showModal();
  });
  root.querySelector('#prototype-cancel-data').addEventListener('click', () => dialog.close());
  root.querySelector('#prototype-data-form').addEventListener('submit', event => {
    event.preventDefault();
    try {
      const data = parsePrototypeData({ variables: JSON.parse(variables.value), sources: JSON.parse(sources.value) });
      changeData(data);
      dialog.close();
    } catch (error) { dataError.textContent = `数据未保存。 ${error.message}`; }
  });
  root.querySelector('#prototype-apply-preview-state').addEventListener('click', () => {
    state().session.simulate(source.value, status.value);
  });
  source.addEventListener('change', () => {
    const active = state().session.source(source.value)?.status;
    status.value = active ?? 'ready';
  });

  function addControl(parent, label, key, value, apply, { type = 'text', min = 0, max, options } = {}) {
    const wrapper = document.createElement('label');
    wrapper.textContent = label;
    const field = document.createElement(options ? 'select' : 'input');
    field.dataset.propertyField = key;
    if (options) field.append(...options.map(([value, label]) => new Option(label, value)));
    else {
      field.type = type;
      if (type === 'number') { field.min = String(min); field.max = String(max); }
      else if (max) field.maxLength = max;
    }
    field.value = String(value);
    field.addEventListener('change', () => {
      if (type !== 'number') { apply(field.value); return; }
      const next = field.valueAsNumber;
      if (!Number.isFinite(next)) { field.value = String(value); return; }
      apply(Math.min(max, Math.max(min, Math.round(next))));
    });
    wrapper.append(field);
    parent.append(wrapper);
    return field;
  }

  function addButton(parent, label, key, apply) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.propertyField = key;
    button.textContent = label;
    button.addEventListener('click', apply);
    parent.append(button);
  }

  return {
    sync() {
      const { workspace, project, device, isEditing, session } = state();
      deviceField.value = device;
      dataButton.hidden = !isEditing;
      simulation.hidden = isEditing || !Object.keys(workspace.data?.sources ?? {}).length;
      if (simulationData !== workspace.data || (!simulation.hidden && !source.options.length)) {
        simulationData = workspace.data;
        const current = source.value;
        source.replaceChildren(...Object.keys(workspace.data?.sources ?? {}).map(key => new Option(key, key)));
        if ([...source.options].some(option => option.value === current)) source.value = current;
      }
      if (!simulation.hidden) status.value = session.source(source.value)?.status ?? 'ready';
      const previous = pageFieldsState;
      if (previous?.project === project && previous.device === device && previous.motion === project.motion && previous.layout === project.layout &&
        previous.breakpoints === project.breakpoints && previous.spacing === workspace.theme?.spacing) return;
      pageFieldsState = { project, motion:project.motion, device, layout: project.layout, breakpoints: project.breakpoints, spacing: workspace.theme?.spacing };
      const focus = pageFields.contains(document.activeElement) ? document.activeElement.dataset.propertyField : undefined;
      pageFields.replaceChildren();
      renderLayoutFields(pageFields, { item: project, device, spacing: workspace.theme?.spacing, page: true, container: true,
        control: addControl, button: addButton, change: changePage });
      motionFields(pageFields,{item:project,page:true,control:addControl,change:changePage});
      if (focus) [...pageFields.querySelectorAll('[data-property-field]')]
        .find(field => field.dataset.propertyField === focus)?.focus({ preventScroll: true });
    },
  };
}
