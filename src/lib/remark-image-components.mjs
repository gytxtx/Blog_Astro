// @ts-check
import {
  resolveCompareLabels,
  resolveGalleryColumns,
  resolveGalleryRatio,
} from './image-components.mjs';

/** @typedef {import('./remark-mdast.mjs').MdFile} MdFile */
/** @typedef {import('./remark-mdast.mjs').MdNode} MdNode */

/**
 * 将 image 或已定义的 imageReference 归一为标准 image 节点，保留 mdast 节点形态
 * 以便 Astro 继续优化相对路径本地图片。
 * @param {MdNode} node
 * @param {Map<string, MdNode>} definitions
 * @param {MdFile} file
 * @param {boolean} strict 未定义引用时是否报错
 * @returns {MdNode | null}
 */
function normalizeImage(node, definitions, file, strict) {
  if (node.type === 'image') return node;
  if (node.type === 'imageReference') {
    const def = definitions.get(node.identifier?.toUpperCase() ?? '');
    if (!def?.url) {
      if (strict) file.fail('图片引用未定义。', node);
      return null;
    }
    return {
      type: 'image',
      url: def.url,
      alt: node.alt ?? '',
      title: def.title ?? null,
      position: node.position,
    };
  }
  return null;
}

/**
 * 从段落中提取图片节点；仅允许图片与空白文本/换行并存。
 * @param {MdNode} paragraph
 * @param {Map<string, MdNode>} definitions
 * @param {MdFile} file
 * @param {string} directiveName
 * @returns {MdNode[]}
 */
function extractParagraphImages(paragraph, definitions, file, directiveName) {
  /** @type {MdNode[]} */
  const images = [];
  for (const child of paragraph.children ?? []) {
    if (child.type === 'break') continue;
    if (child.type === 'text' && !(child.value ?? '').trim()) continue;
    const img = normalizeImage(child, definitions, file, true);
    if (!img) {
      return file.fail(
        `:::${directiveName} 中只能放置图片，请使用 ![描述](地址 "可选图注") 语法。`,
        child.position ? child : paragraph,
      );
    }
    images.push(img);
  }
  return images;
}

/**
 * 从 :::gallery / :::compare 容器中收集全部图片（支持连续换行、空行分段或无序列表）。
 * @param {MdNode} container
 * @param {Map<string, MdNode>} definitions
 * @param {MdFile} file
 * @param {string} directiveName
 * @returns {MdNode[]}
 */
function extractContainerImages(container, definitions, file, directiveName) {
  /** @type {MdNode[]} */
  const images = [];
  for (const child of container.children ?? []) {
    if (child.type === 'paragraph') {
      images.push(...extractParagraphImages(child, definitions, file, directiveName));
      continue;
    }
    if (child.type === 'list' && !child.ordered) {
      for (const item of child.children ?? []) {
        const blocks = item.children ?? [];
        if (item.checked != null || !blocks.length || blocks.some((block) => block.type !== 'paragraph')) {
          file.fail(`:::${directiveName} 的列表项只能包含图片，不支持任务列表或嵌套块。`, item);
        }
        for (const block of blocks) {
          images.push(...extractParagraphImages(block, definitions, file, directiveName));
        }
      }
      continue;
    }
    file.fail(`:::${directiveName} 中只能放置图片或无序图片列表。`, child);
  }
  return images;
}

/**
 * 构造语义化 <figure> mdast 节点：保留内部 image 节点给 Astro 资源管线，
 * 并将图注/对比标签放到下方居中的 <figcaption>。
 * @param {MdNode} img
 * @param {string} figureClass
 * @param {string | undefined} [explicitCaption]
 * @returns {MdNode}
 */
function createFigureNode(img, figureClass, explicitCaption) {
  const caption = explicitCaption !== undefined ? explicitCaption : (img.title?.trim() ?? '');
  /** @type {MdNode} */
  const cleanImage = {
    type: 'image',
    url: img.url,
    alt: img.alt ?? '',
    title: null,
    position: img.position,
  };
  /** @type {MdNode[]} */
  const children = [cleanImage];
  if (caption) {
    children.push({
      type: 'imageCaption',
      data: {
        hName: 'figcaption',
        hProperties: { className: ['image-caption'] },
      },
      position: img.position,
      children: [{ type: 'text', value: caption, position: img.position }],
    });
  }
  return {
    type: 'imageFigure',
    data: {
      hName: 'figure',
      hProperties: { className: [figureClass] },
    },
    position: img.position,
    children,
  };
}

/**
 * 用新节点字段原地替换当前 AST 节点。
 * @param {MdNode} target
 * @param {MdNode} next
 */
function replaceNode(target, next) {
  target.type = next.type;
  target.data = next.data;
  target.children = next.children;
  delete target.name;
  delete target.attributes;
  delete target.value;
}

/**
 * 将段落按 break 拆分为行；独占一行的图片（含 remark-breaks 下的单换行写法）拆出为
 * <figure class="image-figure">，与文字同行的行内图片保持原样。
 * @param {MdNode} paragraph
 * @param {Map<string, MdNode>} definitions
 * @param {MdFile} file
 * @returns {MdNode[] | null}
 */
function splitParagraphFigures(paragraph, definitions, file) {
  /** @type {Array<{ nodes: MdNode[], breakAfter: MdNode | null, image: MdNode | null }>} */
  const lines = [];
  /** @type {MdNode[]} */
  let current = [];
  for (const child of paragraph.children ?? []) {
    if (child.type === 'break') {
      lines.push({ nodes: current, breakAfter: child, image: null });
      current = [];
    } else {
      current.push(child);
    }
  }
  lines.push({ nodes: current, breakAfter: null, image: null });

  let hasFigure = false;
  for (const line of lines) {
    const meaningful = line.nodes.filter(
      (child) => child.type !== 'text' || Boolean((child.value ?? '').trim()),
    );
    if (meaningful.length === 1) {
      const img = normalizeImage(meaningful[0], definitions, file, false);
      if (img) {
        line.image = img;
        hasFigure = true;
      }
    }
  }
  if (!hasFigure) return null;

  /** @type {MdNode[]} */
  const blocks = [];
  /** @type {MdNode[]} */
  let pendingText = [];
  const flushText = () => {
    if (!pendingText.length) return;
    if (pendingText.some((child) => child.type !== 'text' || Boolean((child.value ?? '').trim()))) {
      blocks.push({
        type: 'paragraph',
        position: paragraph.position,
        children: pendingText,
      });
    }
    pendingText = [];
  };

  for (const line of lines) {
    if (line.image) {
      flushText();
      blocks.push(createFigureNode(line.image, 'image-figure'));
      continue;
    }
    if (pendingText.length && line.nodes.length) {
      // 保留相邻文字行之间原本的软换行。
      const prevBreak = lines[lines.indexOf(line) - 1]?.breakAfter;
      if (prevBreak) pendingText.push(prevBreak);
    }
    pendingText.push(...line.nodes);
  }
  flushText();
  return blocks;
}

/**
 * 图片展示组件插件：
 * - 独占一段或独占一行的原生 Markdown 图片自动转为单图图框（title 作为下方居中图注）
 * - :::gallery{columns=2|3 ratio=4/3|16/9|1/1|3/4|auto} 转为多图网格画廊
 * - :::compare 转为 2 张图的左右并排对比卡片
 */
export default function remarkImageComponents() {
  /** @param {MdNode} tree @param {MdFile} file */
  return (tree, file) => {
    /** @type {Map<string, MdNode>} */
    const definitions = new Map();
    /** @param {MdNode} node */
    function collect(node) {
      if (node.type === 'definition') definitions.set(node.identifier?.toUpperCase() ?? '', node);
      for (const child of node.children ?? []) collect(child);
    }
    collect(tree);

    /** @param {MdNode} node */
    function visit(node) {
      if (node.type === 'containerDirective' && node.name === 'gallery') {
        const attrs = node.attributes ?? {};
        const unknown = Object.keys(attrs).filter((key) => key !== 'columns' && key !== 'ratio');
        if (unknown.length) {
          file.fail(`:::gallery 仅支持 columns 和 ratio 属性，不支持：${unknown.join('、')}。`, node);
        }
        const images = extractContainerImages(node, definitions, file, 'gallery');
        if (images.length < 2) {
          file.fail(':::gallery 至少需要 2 张图片。', node);
        }
        let columns;
        let ratio;
        try {
          columns = resolveGalleryColumns(images.length, attrs.columns);
          ratio = resolveGalleryRatio(attrs.ratio);
        } catch (error) {
          file.fail(error instanceof Error ? error.message : String(error), node);
        }
        replaceNode(node, {
          type: 'imageGallery',
          data: {
            hName: 'div',
            hProperties: {
              className: ['image-gallery'],
              'data-columns': String(columns),
              'data-ratio': ratio,
            },
          },
          position: node.position,
          children: images.map((img) => createFigureNode(img, 'image-gallery__item')),
        });
        return;
      }

      if (node.type === 'containerDirective' && node.name === 'compare') {
        const attrs = node.attributes ?? {};
        if (Object.keys(attrs).length > 0) {
          file.fail(':::compare 不支持额外属性，请通过图片 title 设置对比标签。', node);
        }
        const images = extractContainerImages(node, definitions, file, 'compare');
        if (images.length !== 2) {
          file.fail(':::compare 必须且只能包含 2 张图片。', node);
        }
        const [beforeLabel, afterLabel] = resolveCompareLabels(images[0].title, images[1].title);
        replaceNode(node, {
          type: 'imageCompare',
          data: {
            hName: 'div',
            hProperties: { className: ['image-compare'] },
          },
          position: node.position,
          children: [
            createFigureNode(images[0], 'image-compare__item', beforeLabel),
            createFigureNode(images[1], 'image-compare__item', afterLabel),
          ],
        });
        return;
      }

      if (!node.children?.length) return;
      /** @type {MdNode[]} */
      const nextChildren = [];
      for (const child of node.children) {
        if (child.type === 'paragraph') {
          const split = splitParagraphFigures(child, definitions, file);
          if (split) {
            nextChildren.push(...split);
            continue;
          }
        }
        visit(child);
        nextChildren.push(child);
      }
      node.children = nextChildren;
    }

    visit(tree);
  };
}
