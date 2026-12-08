// @ts-check

/** @typedef {'4/3' | '16/9' | '1/1' | '3/4' | 'auto'} GalleryRatio */
/** @typedef {2 | 3} GalleryColumns */

/** @type {readonly GalleryRatio[]} */
export const GALLERY_RATIOS = ['4/3', '16/9', '1/1', '3/4', 'auto'];

/** @type {readonly [string, string]} */
export const COMPARE_DEFAULT_LABELS = ['对比前', '对比后'];

/**
 * 解析画廊列数：未指定时按张数自动排布（2 张→2 列、3 张→3 列、4 张→2×2、5 张及以上→3 列），
 * 指定时只接受 2 或 3。
 * @param {number} count
 * @param {string | number | undefined} columns
 * @returns {GalleryColumns}
 */
export function resolveGalleryColumns(count, columns) {
  if (columns === undefined || columns === '') {
    return count === 2 || count === 4 ? 2 : 3;
  }
  const value = typeof columns === 'number' ? columns : (/^[23]$/.test(String(columns)) ? Number(columns) : NaN);
  if (value !== 2 && value !== 3) {
    throw new Error('gallery 的 columns 属性仅支持 2 或 3。');
  }
  return value;
}

/**
 * 解析画廊裁切比例：默认 4/3，支持 4/3、16/9、1/1、3/4 与 auto（不裁切）。
 * @param {string | undefined} ratio
 * @returns {GalleryRatio}
 */
export function resolveGalleryRatio(ratio) {
  if (ratio === undefined || ratio === '') return '4/3';
  if (!GALLERY_RATIOS.includes(/** @type {GalleryRatio} */ (ratio))) {
    throw new Error(`gallery 的 ratio 属性仅支持 ${GALLERY_RATIOS.join('、')}。`);
  }
  return /** @type {GalleryRatio} */ (ratio);
}

/**
 * 解析对比图标签：优先取图片 title / label，省略时回退为「对比前」「对比后」。
 * @param {string | null | undefined} before
 * @param {string | null | undefined} after
 * @returns {[string, string]}
 */
export function resolveCompareLabels(before, after) {
  return [
    before?.trim() || COMPARE_DEFAULT_LABELS[0],
    after?.trim() || COMPARE_DEFAULT_LABELS[1],
  ];
}
