import { HY_ICON_NAMES } from '../../dist/icon.js';
import { mobileDemos } from './mobile-demos.js';
import { workflowDemos } from './mobile-workflow-demos.js';
import { basics, iconDemo, controls, layouts } from './shared-demos.js';

const groups = { '移动端': mobileDemos, '移动业务流程': workflowDemos, '基础': { ...basics, icon: iconDemo(HY_ICON_NAMES) }, '选择与反馈': controls, '布局与数据': layouts };
export const demos = new Map(Object.values(groups).flatMap(group => Object.entries(group)));

export function initializeMobileNavigation(navigation, pcNavigation) {
  const pcKeywords = new Map([...pcNavigation.querySelectorAll('a')].map(link =>
    [link.querySelector('code').textContent, link.dataset.name]));
  for (const [title, group] of Object.entries(groups)) {
    const heading = document.createElement('p');
    heading.className = 'nav-label';
    heading.textContent = title;
    navigation.append(heading);
    for (const [key, demo] of Object.entries(group)) {
      const link = document.createElement('a');
      link.href = '#mobile-' + key;
      link.dataset.demo = key;
      const name = document.createElement('span');
      name.textContent = demo.name ?? key.split('-').map(word =>
        ['otp', 'qr'].includes(word) ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1)).join(group === mobileDemos ? '' : ' ');
      const label = document.createElement('code');
      label.textContent = demo.label;
      link.dataset.name = [key, name.textContent, name.textContent.replaceAll(' ', ''), demo.label,
        pcKeywords.get('hy-' + key)].join(' ').toLowerCase();
      link.append(name, label);
      navigation.append(link);
    }
  }
  const links = [...navigation.querySelectorAll('a')];
  const byHash = new Map(links.map(link => [link.hash, link]));
  // Preserve shortcuts shared before the catalog was split into individual components.
  const aliases = {
    navigation: 'nav-bar', refresh: 'pull-refresh', swipe: 'swipe-cell', keyboard: 'number-keyboard',
    actions: 'action-sheet', contacts: 'index-bar', picker: 'wheel-picker', panel: 'bottom-panel',
    buttons: 'button', choice: 'select', display: 'card', list: 'scrollbar', feedback: 'modal',
  };
  for (const [alias, key] of Object.entries(aliases)) byHash.set('#mobile-' + alias, byHash.get('#mobile-' + key));
  return { links, byHash };
}
