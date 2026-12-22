import {
  breakParent,
  fill,
  hardline,
  join,
  line,
  replaceEndOfLine,
} from "../../document/index.js";
import getStringWidth from "../../utilities/get-string-width.js";
import htmlWhitespace from "../../utilities/html-whitespace.js";
import { htmlTrimPreserveIndentation } from "../utilities/index.js";
import {
  needsToBorrowPrevClosingTagEndMarker,
  printClosingTagSuffix,
  printOpeningTagPrefix,
} from "./tag.js";

/**
@import {Doc} from "../../document/index.js"
*/

function isI18nElement(node) {
  return (
    node.kind === "element" &&
    node.attrs?.some((attribute) => /^i18n(?:-.+)?$/.test(attribute.fullName))
  );
}

function printI18nTextValue(node, path, options) {
  const words = htmlWhitespace.split(node.value);

  // In the broken layout, the text starts after the indentation and the
  // borrowed `>` from the opening tag. In the flat layout it fits on one line.
  let depth = 0;
  for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
    if (ancestor.kind === "element") {
      depth++;
    }
  }
  const indentation = " ".repeat(options.tabWidth * depth);
  const prefix = printOpeningTagPrefix(node, options);
  const startColumn = indentation.length + prefix.length;

  let column = startColumn;
  let breakIndex = words.length;
  for (let index = 0; index < words.length; index++) {
    const width = getStringWidth(words[index]);
    if (index === 0) {
      column += width;
    } else if (column + 1 + width > options.printWidth) {
      breakIndex = index;
      break;
    } else {
      column += 1 + width;
    }
  }

  if (breakIndex === words.length) {
    return words.join(" ");
  }

  // Avoid inserting a newline in the translatable text; keep the indentation
  // spaces at the would-be line break so the output remains stable.
  return (
    words.slice(0, breakIndex).join(" ") +
    indentation +
    words.slice(breakIndex).join(" ")
  );
}

function printTextValue(node, path, options) {
  const { value } = node;
  if (
    isI18nElement(node.parent) &&
    node.parent.children.length === 1 &&
    !node.parent.isWhitespaceSensitive
  ) {
    return [printI18nTextValue(node, path, options)];
  }

  return node.parent.isWhitespaceSensitive
    ? node.parent.isIndentationSensitive
      ? replaceEndOfLine(value)
      : replaceEndOfLine(
          htmlWhitespace.dedentString(htmlTrimPreserveIndentation(value)),
          hardline,
        )
    : join(line, htmlWhitespace.split(value));
}

function printText(path, options /* , print*/) {
  const { node } = path;

  if (node.parent.kind === "interpolation") {
    let { value } = node;
    // replace the trailing literalline with hardline for better readability
    const trailingNewlineRegex = /\n[^\S\n]*$/;
    const hasTrailingNewline = trailingNewlineRegex.test(value);

    if (hasTrailingNewline) {
      value = value.replace(trailingNewlineRegex, "");
    }

    const parts = [replaceEndOfLine(value)];

    if (hasTrailingNewline) {
      // The interpolation's trailing softline already prints this newline.
      if (
        node.parent.next &&
        needsToBorrowPrevClosingTagEndMarker(node.parent.next)
      ) {
        parts.push(breakParent);
      } else {
        parts.push(hardline);
      }
    }

    return parts;
  }

  const printed = printTextValue(node, path, options);
  const prefix = printOpeningTagPrefix(node, options);
  const suffix = printClosingTagSuffix(node, options);

  // We can't use `fill([prefix, printed, suffix])` because it violates rule of fill: elements with odd indices must be line break
  if (prefix) {
    printed[0] = [prefix, printed[0]];
  }
  if (suffix) {
    // @ts-expect-error -- Need investigate how `replaceEndOfLine` works
    printed.push([printed.pop(), suffix]);
  }

  // @ts-expect-error -- Need investigate how `replaceEndOfLine` works
  return fill(printed);
}

export { printText };
