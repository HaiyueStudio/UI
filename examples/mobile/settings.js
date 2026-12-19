function attribute(name, label, fallback, choices) {
  return {
    key: name, label, fallback, choices,
    read: target => typeof fallback === 'boolean' ? target.hasAttribute(name) : target.getAttribute(name) ?? fallback,
    write: (target, value) => {
      if (typeof value === 'boolean') target.toggleAttribute(name, value);
      else if (value === '') target.removeAttribute(name);
      else target.setAttribute(name, String(value));
    },
  };
}

function property(name, label, fallback, choices) {
  return {
    key: name, label, fallback, choices,
    read: target => target[name] ?? fallback,
    write: (target, value) => { target[name] = value; },
  };
}

function cssNumber(name, label, fallback, unit = 'px', minimum = 1) {
  return {
    key: name, label, fallback,
    read: target => {
      const value = parseFloat(target.ownerDocument.defaultView.getComputedStyle(target).getPropertyValue(name));
      return Number.isFinite(value) ? value : fallback;
    },
    write: (target, value) => target.style.setProperty(name, `${Math.max(minimum, value)}${unit}`),
  };
}

function snapPoints() {
  return {
    validate: true, key: 'snapPoints', label: '吸附高度（px，逗号分隔）', fallback: '',
    read: target => target.snapPoints.join(', '),
    write: (target, value) => {
      const heights = value.trim().split(/[,，\s]+/u).map(Number);
      if (heights.some(height => !Number.isFinite(height) || height <= 0)) return '请输入大于 0 的高度，用逗号分隔';
      target.snapPoints = heights;
    },
  };
}

const disabled = () => attribute('disabled', '禁用', false);
const text = (name, label) => attribute(name, label, '');
const modal = () => [
  property('heading', '标题', ''), property('closable', '显示关闭按钮', true), property('maskClosable', '点击遮罩关闭', true),
  property('keyboard', '允许 Esc 关闭', true), property('width', '宽度（px）', 520),
];
export const sizes = ['small', 'default', 'large'];

function field(target, config, onApply) {
  const label = document.createElement('label');
  label.textContent = config.label;
  const control = document.createElement(config.choices ? 'select' : config.multiline ? 'textarea' : 'input');
  if (config.multiline) {
    control.rows = 6;
    control.spellcheck = false;
    label.classList.add('mobile-setting-data');
  }
  if (config.choices) {
    for (const choice of config.choices) control.add(new Option(choice, choice));
  } else if (typeof config.fallback === 'boolean') {
    control.type = 'checkbox';
    label.classList.add('mobile-setting-toggle');
  } else if (typeof config.fallback === 'number') {
    control.type = 'number';
    control.step = 'any';
    control.required = true;
  }
  function sync() {
    if (config.inputType) control.type = config.inputType(target);
    const value = config.read(target);
    if (control.type === 'checkbox') control.checked = value;
    else control.value = String(value);
  }
  sync();
  function apply(value) {
    const error = config.write(target, value);
    if (!error) onApply?.(value);
    return error;
  }
  target.addEventListener('demo-sync', event => {
    if (event.detail?.selectionOnly && !config.selection) return;
    if (config.inputType && config.inputType(target) !== control.type) sync();
    else if (!control.validity.customError && document.activeElement !== control) sync();
  });
  control.addEventListener('input', () => {
    control.setCustomValidity('');
    if ((control.type === 'text' || control.type === 'password') && !config.validate) apply(control.value);
    if (control.type === 'number' && control.validity.valid) apply(control.valueAsNumber);
  });
  control.addEventListener('change', () => {
    control.setCustomValidity('');
    if (!control.validity.valid) { sync(); return; }
    const value = control.type === 'checkbox' ? control.checked : control.type === 'number' ? control.valueAsNumber : control.value;
    const error = apply(value);
    if (error) { control.setCustomValidity(error); control.reportValidity(); }
    else sync();
  });
  if (control.type === 'checkbox') label.prepend(control);
  else label.append(control);
  return label;
}


export { property, cssNumber, snapPoints, disabled, text, modal, field };
export const toggle = (name, label) => attribute(name, label, false);
export const number = (name, label, fallback) => attribute(name, label, fallback);
export const choice = (name, label, choices) => attribute(name, label, choices[0], choices);

export function cssColor(name, label) {
  return {
    key: name, label, fallback: '', validate: true,
    read: target => target.style.getPropertyValue(name),
    write(target, value) {
      if (value && !CSS.supports('color', value)) return '请输入有效颜色，例如 #5478ee';
      target.style.setProperty(name, value);
    },
  };
}

// Data editors accept only serializable option data. No HTML or callbacks are evaluated.
export function optionData(name, label, afterWrite) {
  function valid(items, depth = 0) {
    if (!Array.isArray(items) || depth > 12) return false;
    const seen = new Set();
    for (const item of items) {
      if (!item || typeof item.label !== 'string' || typeof item.value !== 'string' || !item.value || seen.has(item.value)) return false;
      if (['loading', 'danger', 'dot', 'disabled', 'replace'].some(key => key in item && typeof item[key] !== 'boolean')) return false;
      if (['color', 'description', 'badge', 'icon', 'href'].some(key => key in item && typeof item[key] !== 'string')) return false;
      if ('children' in item && !valid(item.children, depth + 1)) return false;
      seen.add(item.value);
    }
    return true;
  }
  function parseOptions(value) {
    let data;
    try { data = JSON.parse(value); }
    catch { return { error: '请输入有效的 JSON 数组' }; }
    if (name === 'columns' ? !Array.isArray(data) || !data.every(column => valid(column)) : !valid(data)) {
      return { error: '每项需包含文字 label 和唯一的字符串 value，多列请用二维数组' };
    }
    return { data };
  }
  return {
    key: name, label, fallback: '', validate: true, multiline: true, parseOptions,
    read: target => JSON.stringify(target[name], null, 2),
    write(target, value) {
      const { data, error } = parseOptions(value);
      if (error) return error;
      target[name] = data;
      afterWrite?.(target);
      target.dispatchEvent(new Event('demo-sync'));
    },
  };
}

// The first set of attributes is editable. Subsequent examples each start from their own preset.
export function demo(label, fields, attrs, content = '', variants = [], setup) {
  return { label, fields, attrs, content, variants, setup };
}

export function trigger(target, label, action) {
  const button = target.ownerDocument.createElement('button');
  button.type = 'button';
  button.className = 'booking-action';
  button.textContent = label;
  target.before(button);
  button.addEventListener('click', () => action(button));
}
