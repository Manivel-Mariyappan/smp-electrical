// "LED Bulb 9W" becomes "led-bulb-9w"
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD') // so accents can be stripped below
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-');
}

// Paths in the JSON files are relative ("demo/products/bulb.svg"). Keep them that way:
// the browser resolves them against <base href>, so they work at the domain root locally
// and under /smp-electrical/ on GitHub Pages. A leading slash would skip the base.
export function assetUrl(path: string): string {
  return path.replace(/^\.\//, '');
}
