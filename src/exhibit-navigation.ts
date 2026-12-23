export function observeCurrentExhibit(): IntersectionObserver {
  const links = new Map<string, HTMLElement>();
  for (const link of document.querySelectorAll<HTMLElement>('.step-link')) {
    if (link.dataset.step) links.set(link.dataset.step, link);
  }

  const visible = new Set<string>();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const id = entry.target.id;
      if (entry.isIntersecting) visible.add(id);
      else visible.delete(id);
    }
    const current = [...links.keys()].findLast(id => visible.has(id));
    for (const [id, link] of links) {
      link.classList.toggle('current', id === current);
      if (id === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-15% 0px -80% 0px', threshold: 0 });

  for (const id of links.keys()) {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  }
  return observer;
}
