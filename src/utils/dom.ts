export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string>,
  styles?: Partial<CSSStyleDeclaration>
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    Object.entries(attrs).forEach(([key, value]) => {
      el.setAttribute(key, value);
    });
  }
  if (styles) {
    Object.assign(el.style, styles);
  }
  return el;
}

export function removeElement(el: Element | null): void {
  if (el && el.parentNode) {
    el.parentNode.removeChild(el);
  }
}

export function setStyles(
  el: HTMLElement,
  styles: Partial<CSSStyleDeclaration>
): void {
  Object.assign(el.style, styles);
}

export function getStyles(
  el: HTMLElement,
  prop: string
): string {
  return getComputedStyle(el).getPropertyValue(prop);
}

export function fadeOut(
  el: HTMLElement,
  duration: number = 300
): Promise<void> {
  return new Promise(resolve => {
    const start = performance.now();
    const startOpacity = parseFloat(getStyles(el, 'opacity')) || 1;

    const animate = (time: number): void => {
      const elapsed = time - start;
      const progress = Math.min(elapsed / duration, 1);
      el.style.opacity = String(startOpacity * (1 - progress));

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        resolve();
      }
    };

    requestAnimationFrame(animate);
  });
}
