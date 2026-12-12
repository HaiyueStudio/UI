import { defineAvatarComponents } from '../../dist/avatar.js';
import { defineBadgeComponents } from '../../dist/badge.js';
import { defineButtonComponents } from '../../dist/button.js';
import { defineCardComponents } from '../../dist/card.js';
import { defineCheckboxComponents } from '../../dist/checkbox.js';
import { defineDatePickerComponents } from '../../dist/date-picker.js';
import { defineInputComponents } from '../../dist/input.js';
import { defineInputNumberComponents } from '../../dist/input-number.js';
import { defineModalComponents } from '../../dist/modal.js';
import { defineProgressComponents } from '../../dist/progress.js';
import { defineRadioComponents } from '../../dist/radio.js';
import { defineRangeComponents } from '../../dist/range.js';
import { defineSelectComponents } from '../../dist/select.js';
import { defineSwitchComponents } from '../../dist/switch.js';
import { defineTagComponents } from '../../dist/tag.js';
import { defineToastComponents } from '../../dist/toast.js';

defineAvatarComponents();
defineBadgeComponents();
defineButtonComponents();
defineCardComponents();
defineCheckboxComponents();
defineDatePickerComponents();
defineInputComponents();
defineInputNumberComponents();
defineModalComponents();
defineProgressComponents();
defineRadioComponents();
defineRangeComponents();
defineSelectComponents();
defineSwitchComponents();
defineTagComponents();
defineToastComponents();

const byId = id => document.getElementById(id);
byId('mobile-shared-select').options = [
  { value: 'design', label: '设计' },
  { value: 'engineering', label: '工程' },
  { value: 'review', label: '审核' },
];
const range = byId('mobile-shared-range');
const progress = byId('mobile-shared-progress');
for (const event of ['value-input', 'value-change', 'value-cancel']) {
  range.addEventListener(event, () => { progress.percent = range.value; });
}
byId('mobile-shared-save').addEventListener('click', () => {
  byId('mobile-shared-toast').open({ type: 'success', message: '项目已保存' });
});
byId('mobile-shared-open').addEventListener('click', () => byId('mobile-shared-modal').showModal());
