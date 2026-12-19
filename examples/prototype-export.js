// Shared entry point for single-file delivery and the editable source package.
(() => {
  const { renderPrototypePage, createPrototypeDataSession, prototypeDevice } = window.HaiyuePrototype;
  const project = window.prototypeProject ?? JSON.parse(document.getElementById('prototype-data').textContent);
  const board = document.getElementById('prototype-page');
  const pages = (project.pages ?? [project]).filter((page) => !page.overlay);
  const navigation = document.createElement('nav');
  navigation.className = 'prototype-page-navigation';
  navigation.setAttribute('aria-label', '原型页面');
  const links = new Map();
  const visitedPages = [];
  const session = createPrototypeDataSession(project.data);
  let device = prototypeDevice(window.innerWidth);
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
    } else if (target !== activePage && pages.some((page) => page.id === target)) {
      visitedPages.push(activePage);
      open(target, true);
    }
  }

  function open(id, focus = false, preserveOverlay = false) {
    const page = pages.find((page) => page.id === id);
    if (!page) return;
    activePage = id;
    renderPrototypePage(board, { ...page, images: project.images }, navigate, {
      device,
      session,
      workspace: project,
      portal: document.body,
      preserveOverlay,
    });
    board.setAttribute('aria-label', page.title);
    for (const [key, link] of links) {
      if (key === page.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (focus) {
      window.scrollTo(0, 0);
      board.focus({ preventScroll: true });
    }
  }

  open(
    pages.find((page) => page.id === project.current)?.id ??
      pages.find((page) => page.id === project.start)?.id ??
      pages[0].id,
  );
  window.addEventListener('resize', () => {
    const next = prototypeDevice(window.innerWidth);
    if (next === device) return;
    device = next;
    open(activePage, false, true);
  });
})();
