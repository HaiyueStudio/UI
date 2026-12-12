import { defineAvatarComponents } from '../dist/avatar.js';
import { defineButtonComponents } from '../dist/button.js';
import { defineCardComponents } from '../dist/card.js';
import { defineCarouselComponents } from '../dist/carousel.js';
import { defineInputComponents } from '../dist/input.js';
import { defineMasonryComponents } from '../dist/masonry.js';
import { defineSplitComponents } from '../dist/split.js';
import { defineStatisticComponents } from '../dist/statistic.js';
import { defineTableComponents } from '../dist/table.js';
import { defineTabsComponents } from '../dist/tabs.js';
import { defineTreeComponents } from '../dist/tree.js';
import { defineWindowComponents } from '../dist/window.js';
import { renderPrototypePage } from './prototype-page.js';

defineAvatarComponents();
defineButtonComponents();
defineCardComponents();
defineCarouselComponents();
defineInputComponents();
defineMasonryComponents();
defineSplitComponents();
defineStatisticComponents();
defineTableComponents();
defineTabsComponents();
defineTreeComponents();
defineWindowComponents();

const project = JSON.parse(document.getElementById('prototype-data').textContent);
const board = document.getElementById('prototype-page');
const pages = project.pages ?? [project];
const navigation = document.createElement('nav');
navigation.className = 'prototype-page-navigation';
navigation.setAttribute('aria-label', '原型页面');
const links = new Map();
const visitedPages = [];
if (pages.length > 1) {
  for (const page of pages) {
    const link = document.createElement('button');
    link.type = 'button';
    link.textContent = page.title;
    link.addEventListener('click', () => navigate(page.id));
    links.set(page.id, link);
    navigation.append(link);
  }
  board.before(navigation);
}
board.tabIndex = -1;

let activePage;
function navigate(target) {
  if (target === 'back') {
    if (visitedPages.length) open(visitedPages.pop(), true);
  } else if (target !== activePage && pages.some(page => page.id === target)) {
    visitedPages.push(activePage);
    open(target, true);
  }
}

function open(id, focus = false) {
  const page = pages.find(page => page.id === id);
  if (!page) return;
  activePage = id;
  renderPrototypePage(board, { ...page, images: project.images }, navigate);
  board.setAttribute('aria-label', page.title);
  for (const [key, link] of links) {
    if (key === page.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (focus) { window.scrollTo(0, 0); board.focus({ preventScroll: true }); }
}

open(project.current ?? pages[0].id);
