// @ts-check
import { createRequire } from 'node:module';

export const icons = createRequire(import.meta.url)('@iconify-json/lucide/icons.json').icons;
/** @type {Record<string, string>} */
const escaped = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** @param {unknown} value */
export const escape = (value) => String(value).replace(/[&<>"']/g, (ch) => escaped[ch]);
