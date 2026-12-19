import { versionLimit, workspaceName } from './prototype-project.js';
import { prototypeTemplates } from './prototype-page.js';

export function initializeProjectControls(root, { active, projects, refresh, open, create, rename, saveVersion, restoreVersion, removeVersion }) {
  const find = id => root.querySelector('#prototype-' + id);
  const dialog = find('project-dialog');
  const projectList = find('project-list');
  const openProject = find('open-project');
  const name = find('project-name');
  const createName = find('project-create-name');
  const versionName = find('version-name');
  const versions = find('version-list');
  const restore = find('version-restore');
  const remove = find('version-remove');
  const save = find('version-save');
  const message = find('project-message');
  const dates = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short' });

  function syncVersionButtons() {
    restore.disabled = remove.disabled = !versions.value;
    save.disabled = (active().versions?.length ?? 0) >= versionLimit;
  }

  function sync(selectedVersion) {
    const workspace = active();
    const label = find('active-project');
    label.textContent = label.title = workspaceName(workspace);
    label.hidden = label.textContent === prototypeTemplates[workspace.kind].title;
    if (!dialog.open) return;
    projectList.replaceChildren(...[...projects.values()].map(project =>
      new Option(workspaceName(project) + ' · ' + prototypeTemplates[project.kind].title, project.id)));
    projectList.value = workspace.id;
    openProject.disabled = true;
    name.value = workspaceName(workspace);
    versions.replaceChildren(...[...workspace.versions ?? []].reverse().map(version =>
      new Option(version.name + ' · ' + dates.format(version.createdAt), version.id)));
    if (selectedVersion && workspace.versions?.some(version => version.id === selectedVersion)) versions.value = String(selectedVersion);
    syncVersionButtons();
  }

  find('manage-project').addEventListener('click', () => {
    refresh();
    message.textContent = '';
    createName.value = versionName.value = '';
    dialog.showModal();
    sync();
  });
  find('project-close').addEventListener('click', () => dialog.close());
  projectList.addEventListener('change', () => { openProject.disabled = projectList.value === active().id; });
  openProject.addEventListener('click', () => {
    const project = projects.get(projectList.value);
    if (!project) return;
    dialog.close();
    open(project);
  });

  find('project-create-form').addEventListener('submit', event => {
    event.preventDefault();
    const value = createName.value.trim();
    if (!value) return;
    dialog.close();
    create(value);
  });
  find('project-name-form').addEventListener('submit', event => {
    event.preventDefault();
    const value = name.value.trim();
    if (!value) return;
    rename(value);
    sync(Number(versions.value));
    message.textContent = '已重命名项目';
  });

  versions.addEventListener('change', syncVersionButtons);
  find('version-form').addEventListener('submit', event => {
    event.preventDefault();
    const value = versionName.value.trim();
    if (!value || save.disabled) return;
    const version = saveVersion(value);
    if (version) {
      versionName.value = '';
      sync(version.id);
      message.textContent = '已保存版本';
    } else message.textContent = '本地空间不足，版本未保存。可删除旧版本后重试。';
  });
  restore.addEventListener('click', () => {
    const version = active().versions?.find(item => item.id === Number(versions.value));
    if (!version) return;
    dialog.close();
    restoreVersion(version);
  });
  remove.addEventListener('click', () => {
    const version = active().versions?.find(item => item.id === Number(versions.value));
    if (!version) return;
    removeVersion(version);
    sync();
    message.textContent = '已删除版本';
  });

  return { sync };
}
