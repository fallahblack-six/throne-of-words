type Attrs = Record<string, string | number | boolean | ((e: Event) => void)>;

/** Minimal element builder (no framework): text is always set via textContent, never as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, attrs: Attrs = {}, ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === "function") node.addEventListener(k.replace(/^on/, ""), v);
    else if (k === "style") node.setAttribute("style", String(v));
    else if (v === true) node.setAttribute(k, "");
    else if (v !== false) node.setAttribute(k, String(v));
  }
  node.append(...children);
  return node;
}
