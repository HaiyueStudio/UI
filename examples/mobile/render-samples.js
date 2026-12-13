// Both the gallery iframe and the standalone phone page use the same catalog and setup callbacks.
export function renderSamples(main, selected, demo, { resetFirst = false, title = '可调示例' } = {}) {
  const doc = main.ownerDocument;
  let first;
  if (!resetFirst) main.replaceChildren();
  main.dataset.demo = selected;
  const tag = 'hy-' + (demo.tag ?? selected);
  const samples = [[title, demo.attrs], ...demo.variants];
  for (const [index, [title, attrs, content = demo.content]] of samples.entries()) {
    const section = doc.createElement('section');
    const heading = doc.createElement('h2');
    heading.textContent = title;
    const body = doc.createElement('div');
    body.className = 'shared-demo';
    // Only local catalog templates are parsed. Field edits use DOM properties and attributes.
    body.innerHTML = `<${tag} ${attrs}>${content}</${tag}>`;
    const target = body.firstElementChild;
    section.append(heading, body);
    if (resetFirst) main.firstElementChild.replaceWith(section);
    else main.append(section);
    demo.setup?.(target, index);
    if (index === 0) {
      first = target;
      if (resetFirst) break;
    }
  }
  main.scrollTop = 0;
  return first;
}
