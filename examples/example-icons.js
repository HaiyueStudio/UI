export function exampleIcon(name) {
  if (!name) return undefined;
  const icon = document.createElement('hy-icon');
  icon.name = name;
  return icon;
}
