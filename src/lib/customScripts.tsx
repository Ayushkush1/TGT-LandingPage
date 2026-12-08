import React from "react";

export type HeadSafeTag = "script" | "style" | "noscript" | "meta" | "link" | "base";

export type ParsedAttrValue = string | boolean | Record<string, string>;

export type ParsedCustomNode =
  | {
      kind: "element";
      tag: HeadSafeTag;
      attrs: Record<string, ParsedAttrValue>;
      content: string;
    }
  | {
      kind: "raw";
      html: string;
    };

const HEAD_VOID_TAGS = new Set<HeadSafeTag>(["meta", "link", "base"]);
const HEAD_CONTENT_TAGS = new Set<HeadSafeTag>(["script", "style", "noscript"]);
const HTML_VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const BOOLEAN_ATTRS = new Set([
  "async",
  "defer",
  "nomodule",
  "disabled",
  "hidden",
  "ismap",
  "itemscope",
  "loop",
  "multiple",
  "muted",
  "open",
  "readonly",
  "required",
  "reversed",
  "selected",
  "autofocus",
  "autoplay",
  "checked",
  "controls",
  "default",
  "formnovalidate",
  "novalidate",
  "playsinline",
]);

const REACT_ATTR_MAP: Record<string, string> = {
  class: "className",
  for: "htmlFor",
  charset: "charSet",
  crossorigin: "crossOrigin",
  "http-equiv": "httpEquiv",
  nomodule: "noModule",
  referrerpolicy: "referrerPolicy",
  fetchpriority: "fetchPriority",
  imagesizes: "imageSizes",
  imagesrcset: "imageSrcSet",
  tabindex: "tabIndex",
  accesskey: "accessKey",
  contenteditable: "contentEditable",
  autocapitalize: "autoCapitalize",
  autocomplete: "autoComplete",
  autofocus: "autoFocus",
  itemprop: "itemProp",
  itemscope: "itemScope",
  itemtype: "itemType",
  itemid: "itemID",
  itemref: "itemRef",
  hreflang: "hrefLang",
  srcdoc: "srcDoc",
  srcset: "srcSet",
  usemap: "useMap",
};

function decodeHtmlEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, entity: string) => {
    switch (entity) {
      case "amp":
        return "&";
      case "lt":
        return "<";
      case "gt":
        return ">";
      case "quot":
        return '"';
      case "apos":
      case "#39":
        return "'";
      default: {
        if (entity.startsWith("#x") || entity.startsWith("#X")) {
          const code = Number.parseInt(entity.slice(2), 16);
          return Number.isNaN(code) ? full : String.fromCodePoint(code);
        }
        if (entity.startsWith("#")) {
          const code = Number.parseInt(entity.slice(1), 10);
          return Number.isNaN(code) ? full : String.fromCodePoint(code);
        }
        return full;
      }
    }
  });
}

function parseInlineStyle(css: string): Record<string, string> {
  const style: Record<string, string> = {};
  for (const decl of css.split(";")) {
    const colon = decl.indexOf(":");
    if (colon === -1) continue;
    const rawProp = decl.slice(0, colon).trim();
    const val = decl.slice(colon + 1).trim();
    if (!rawProp || !val) continue;
    const prop = rawProp.startsWith("--")
      ? rawProp
      : rawProp.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    style[prop] = val;
  }
  return style;
}

function toReactAttrName(name: string): string {
  const lower = name.toLowerCase();
  return REACT_ATTR_MAP[lower] ?? lower;
}

/** Find the closing `>` of an HTML start tag, ignoring `>` inside quoted attribute values. */
function findTagOpenEnd(str: string, start: number): number {
  let quote: '"' | "'" | null = null;
  for (let i = start; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ">") {
      return i;
    }
  }
  return -1;
}

/** Parse HTML attributes from a start-tag slice into React-compatible props. */
export function parseAttributes(attrStr: string): Record<string, ParsedAttrValue> {
  const attrs: Record<string, ParsedAttrValue> = {};
  const len = attrStr.length;
  let i = 0;

  while (i < len) {
    while (i < len && /\s/.test(attrStr[i])) i++;
    if (i >= len) break;

    if (attrStr[i] === "/" && (i + 1 >= len || /\s/.test(attrStr[i + 1]))) {
      i++;
      continue;
    }

    const nameStart = i;
    while (i < len && !/[\s=/>]/.test(attrStr[i])) i++;
    const rawName = attrStr.slice(nameStart, i);
    if (!rawName) {
      i++;
      continue;
    }

    const lowerName = rawName.toLowerCase();
    const propName = toReactAttrName(rawName);

    while (i < len && /\s/.test(attrStr[i])) i++;

    if (i >= len || attrStr[i] !== "=") {
      attrs[propName] = BOOLEAN_ATTRS.has(lowerName) ? true : "";
      continue;
    }

    i++; // skip '='
    while (i < len && /\s/.test(attrStr[i])) i++;

    let rawValue = "";
    if (i < len && (attrStr[i] === '"' || attrStr[i] === "'")) {
      const q = attrStr[i++];
      const valStart = i;
      while (i < len && attrStr[i] !== q) i++;
      rawValue = attrStr.slice(valStart, i);
      if (i < len && attrStr[i] === q) i++;
    } else {
      const valStart = i;
      while (i < len && !/[\s>]/.test(attrStr[i])) i++;
      rawValue = attrStr.slice(valStart, i);
    }

    const value = decodeHtmlEntities(rawValue);
    if (BOOLEAN_ATTRS.has(lowerName)) {
      attrs[propName] = value.trim().toLowerCase() !== "false";
    } else if (propName === "style") {
      attrs[propName] = parseInlineStyle(value);
    } else {
      attrs[propName] = value;
    }
  }

  return attrs;
}

/**
 * Find the end index (exclusive) of a matching closing tag for a non-special element
 * so nested markup (including nested tags or scripts inside a widget div) stays one raw chunk.
 */
function findMatchingCloseEnd(input: string, tagName: string, searchFrom: number): number {
  const openRe = new RegExp(`^<${tagName}(?=[\\s/>])`, "i");
  const closeRe = new RegExp(`^</${tagName}\\s*>`, "i");
  let depth = 1;
  let pos = searchFrom;

  while (pos < input.length) {
    const lt = input.indexOf("<", pos);
    if (lt === -1) return -1;

    if (input.startsWith("<!--", lt)) {
      const endComment = input.indexOf("-->", lt + 4);
      pos = endComment === -1 ? input.length : endComment + 3;
      continue;
    }

    const slice = input.slice(lt);
    const closeMatch = slice.match(closeRe);
    if (closeMatch) {
      depth--;
      const endPos = lt + closeMatch[0].length;
      if (depth === 0) return endPos;
      pos = endPos;
      continue;
    }

    const rawTagMatch = slice.match(/^<(script|style)(?=[\s/>])/i);
    if (rawTagMatch) {
      const gt = findTagOpenEnd(input, lt + 1 + rawTagMatch[1].length);
      if (gt === -1) return -1;
      const innerClose = new RegExp(`</${rawTagMatch[1]}\\s*>`, "i").exec(input.slice(gt + 1));
      pos = innerClose ? gt + 1 + innerClose.index + innerClose[0].length : input.length;
      continue;
    }

    const openMatch = slice.match(openRe);
    if (openMatch) {
      const gt = findTagOpenEnd(input, lt + 1 + tagName.length);
      if (gt === -1) return -1;
      if (!input.slice(lt, gt).trimEnd().endsWith("/")) {
        depth++;
      }
      pos = gt + 1;
      continue;
    }

    pos = lt + 1;
  }

  return -1;
}

/**
 * Parse pasted custom HTML into top-level tags (`script`, `style`, `noscript`, `meta`,
 * `link`, `base`) and raw HTML chunks, dropping HTML comments.
 */
export function parseCustomHtml(html?: string | null): ParsedCustomNode[] {
  if (!html || !html.trim()) return [];

  const nodes: ParsedCustomNode[] = [];
  let rawBuffer = "";
  let pos = 0;

  const flushRaw = () => {
    if (rawBuffer.trim().length > 0) {
      nodes.push({ kind: "raw", html: rawBuffer });
    }
    rawBuffer = "";
  };

  while (pos < html.length) {
    const lt = html.indexOf("<", pos);
    if (lt === -1) {
      rawBuffer += html.slice(pos);
      break;
    }

    if (lt > pos) {
      rawBuffer += html.slice(pos, lt);
    }

    if (html.startsWith("<!--", lt)) {
      const endComment = html.indexOf("-->", lt + 4);
      pos = endComment === -1 ? html.length : endComment + 3;
      continue;
    }

    const tagMatch = html.slice(lt).match(/^<([a-zA-Z][a-zA-Z0-9:-]*)(?=[\s/>])/);
    if (!tagMatch) {
      rawBuffer += "<";
      pos = lt + 1;
      continue;
    }

    const rawTag = tagMatch[1];
    const tag = rawTag.toLowerCase();
    const gt = findTagOpenEnd(html, lt + 1 + rawTag.length);
    if (gt === -1) {
      rawBuffer += html.slice(lt);
      break;
    }

    const attrStr = html.slice(lt + 1 + rawTag.length, gt);

    if (HEAD_VOID_TAGS.has(tag as HeadSafeTag)) {
      flushRaw();
      nodes.push({
        kind: "element",
        tag: tag as HeadSafeTag,
        attrs: parseAttributes(attrStr),
        content: "",
      });
      pos = gt + 1;
      continue;
    }

    if (HEAD_CONTENT_TAGS.has(tag as HeadSafeTag)) {
      flushRaw();
      const closeRe = new RegExp(`</${tag}\\s*>`, "i");
      const closeMatch = closeRe.exec(html.slice(gt + 1));
      let content = "";
      if (closeMatch) {
        content = html.slice(gt + 1, gt + 1 + closeMatch.index);
        pos = gt + 1 + closeMatch.index + closeMatch[0].length;
      } else if (attrStr.trimEnd().endsWith("/")) {
        pos = gt + 1;
      } else {
        content = html.slice(gt + 1);
        pos = html.length;
      }
      nodes.push({
        kind: "element",
        tag: tag as HeadSafeTag,
        attrs: parseAttributes(attrStr),
        content,
      });
      continue;
    }

    // Other top-level HTML: keep as a raw chunk.
    const isSelfClosing = HTML_VOID_TAGS.has(tag) || attrStr.trimEnd().endsWith("/");
    if (isSelfClosing) {
      rawBuffer += html.slice(lt, gt + 1);
      pos = gt + 1;
    } else {
      const closeEnd = findMatchingCloseEnd(html, rawTag, gt + 1);
      if (closeEnd !== -1) {
        rawBuffer += html.slice(lt, closeEnd);
        pos = closeEnd;
      } else {
        rawBuffer += html.slice(lt, gt + 1);
        pos = gt + 1;
      }
    }
  }

  flushRaw();
  return nodes;
}

/**
 * Render parsed custom HTML nodes as real React elements.
 * - `headOnly = true`: keeps only head-safe tags (`script`, `noscript`, `style`, `meta`, `link`, `base`).
 * - `headOnly = false`: renders all nodes including raw HTML chunks (unhidden).
 */
export function renderCustomHtml(
  html: string | null | undefined,
  { headOnly = false, keyPrefix = "custom" }: { headOnly?: boolean; keyPrefix?: string } = {}
): React.ReactNode {
  const nodes = parseCustomHtml(html);
  if (nodes.length === 0) return null;

  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    if (node.kind === "raw") {
      if (headOnly) return null;
      return (
        <div
          key={key}
          style={{ display: "contents" }}
          dangerouslySetInnerHTML={{ __html: node.html }}
        />
      );
    }

    if (HEAD_VOID_TAGS.has(node.tag) || node.content.length === 0) {
      return React.createElement(node.tag, { key, ...node.attrs });
    }

    return React.createElement(node.tag, {
      key,
      ...node.attrs,
      dangerouslySetInnerHTML: { __html: node.content },
    });
  });
}
