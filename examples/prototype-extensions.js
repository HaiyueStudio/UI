// Only a portable view model crosses the project/export boundary.
const tags = ['div', 'span', 'p', 'strong', 'small', 'h3', 'ul', 'li', 'progress', 'button'];
export function validExtension(block) {
  const ext = block.extension;
  if (block.type !== 'extension') return ext === undefined;
  if (
    !ext ||
    !/^[-\w]{1,50}$/.test(ext.id) ||
    typeof ext.id !== 'string' ||
    !ext.values ||
    typeof ext.values !== 'object' ||
    Array.isArray(ext.values) ||
    Object.keys(ext.values).length > 50 ||
    Object.values(ext.values).some((v) => typeof v !== 'string' || v.length > 2000)
  )
    return false;
  let count = 0;
  function valid(node, depth) {
    return (
      ++count <= 100 &&
      depth < 10 &&
      node &&
      tags.includes(node.tag) &&
      (node.text === undefined || (typeof node.text === 'string' && node.text.length <= 4000)) &&
      (node.color === undefined || (typeof node.color === 'string' && /^#[\da-f]{6}$/i.test(node.color))) &&
      (node.value === undefined || Number.isFinite(node.value)) &&
      (node.children === undefined ||
        (Array.isArray(node.children) && node.children.every((child) => valid(child, depth + 1))))
    );
  }
  return valid(ext.view, 0);
}
export function renderExtension(node) {
  const el = document.createElement(node.tag);
  if (node.text) el.textContent = node.text;
  if (node.color) el.style.color = node.color;
  if (node.tag === 'progress') el.value = node.value ?? 0;
  if (node.tag === 'button') el.type = 'button';
  for (const child of node.children ?? []) el.append(renderExtension(child));
  return el;
}
