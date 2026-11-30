/** Reveal a selected object in enclosing layout viewports, never in the page.
 * Charts first adjust their own scroller, then call this for a workbench panel. */
export function revealInViewports(node: HTMLElement) {
  let parent = node.parentElement?.closest<HTMLElement>("[data-text-viewport]");
  while (parent) {
    if (parent.clientWidth && parent.clientHeight) {
      const item = node.getBoundingClientRect(),
        bounds = parent.getBoundingClientRect();
      if (item.top < bounds.top || item.bottom > bounds.bottom)
        parent.scrollTop += item.top - bounds.top - 12;
    }
    parent = parent.parentElement?.closest<HTMLElement>("[data-text-viewport]");
  }
}
