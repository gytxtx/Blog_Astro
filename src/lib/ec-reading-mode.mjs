// @ts-check

/**
 * 适配 Chrome 阅读模式（Read Anything / Readability）与无障碍树的 Expressive Code 插件：
 * - 无标题代码块（尤其是终端框）的纯装饰顶栏不再暴露为 <figcaption> 与英文 "Terminal window"，
 *   改用 <div class="header" aria-hidden="true"> 保持原页面视觉样式不变；
 * - 复制按钮容器标记 data-pagefind-ignore，并将默认英文提示本地化为中文。
 */

/** @param {any} node */
function getClassList(node) {
  const value = node?.properties?.className;
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string') return value.split(/\s+/).filter(Boolean);
  return [];
}

/** @param {any} node @param {string} name */
function hasClass(node, name) {
  return getClassList(node).includes(name);
}

/** @param {any} root */
export function cleanCodeBlockForReadingMode(root) {
  if (!root || root.type !== 'element' || root.tagName !== 'figure') return;
  const hasTitle = hasClass(root, 'has-title');

  for (const child of root.children ?? []) {
    if (child?.type !== 'element') continue;

    if (child.tagName === 'figcaption' && hasClass(child, 'header')) {
      child.children = (child.children ?? []).filter(
        /** @param {any} item */
        (item) => !(item?.type === 'element' && hasClass(item, 'sr-only')),
      );
      if (!hasTitle) {
        child.tagName = 'div';
        child.properties = {
          ...(child.properties ?? {}),
          'aria-hidden': 'true',
        };
      }
      continue;
    }

    if (hasClass(child, 'copy')) {
      child.properties = {
        ...(child.properties ?? {}),
        'data-pagefind-ignore': '',
      };
      for (const item of child.children ?? []) {
        if (item?.type !== 'element' || item.tagName !== 'button') continue;
        item.properties = { ...(item.properties ?? {}) };
        if (item.properties.title === 'Copy to clipboard') {
          item.properties.title = '复制代码';
        }
        if (item.properties.dataCopied === 'Copied!') {
          item.properties.dataCopied = '已复制！';
        }
        if (item.properties['data-copied'] === 'Copied!') {
          item.properties['data-copied'] = '已复制！';
        }
      }
    }
  }
}

export default function ecReadingModePlugin() {
  return {
    name: 'ReadingMode',
    hooks: {
      /** @param {{ renderData: { blockAst: any } }} context */
      postprocessRenderedBlock({ renderData }) {
        cleanCodeBlockForReadingMode(renderData.blockAst);
      },
    },
  };
}
