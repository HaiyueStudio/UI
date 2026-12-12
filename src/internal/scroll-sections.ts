/** Align a section with the start of its scroll container. */
export function scrollToSection(target: HTMLElement, container: HTMLElement | Window, offset = 0, behavior: ScrollBehavior = 'auto'): void {
  const top = target.getBoundingClientRect().top - offset;
  if (container instanceof HTMLElement) {
    container.scrollTo({ top: container.scrollTop + top - container.getBoundingClientRect().top, behavior });
  } else {
    container.scrollTo({ top: container.scrollY + top, behavior });
  }
}

/** Sections are supplied in visual order. The first section owns any leading gap. */
export function sectionAtOffset<T extends { target: HTMLElement }>(sections: readonly T[], threshold: number): T | undefined {
  let active = sections[0];
  for (const section of sections) {
    if (section.target.getBoundingClientRect().top > threshold) break;
    active = section;
  }
  return active;
}
