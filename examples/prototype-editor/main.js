import { defineHaiyueUI } from '../../dist/index.js';
import { initializePrototypeEditor } from '../prototype-editor.js';
import { applySavedGalleryTheme } from '../theme-editor.js';

applySavedGalleryTheme();
defineHaiyueUI();
initializePrototypeEditor(document.getElementById('prototype-editor'));
