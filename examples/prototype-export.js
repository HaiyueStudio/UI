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
renderPrototypePage(document.getElementById('prototype-page'), project);
