import { PUNCTUATION_REGEXP } from "../constants.evaluate.js";
import { isAutolink, isNewLine } from "../utilities.js";

const fakeSetextHeaderRegex = /^(?:=+|-+)$/;
const LINE_TERMINATORS = new Set(["\n", "\r", "\u2028", "\u2029"]);

/**
 * @import AstPath from "../../common/ast-path.js"
 * @import {Doc} from "../../document/index.js"
 */

/**
 * @param {AstPath} path
 * @param {*} options
 * @return {Doc}
 */
function printWord(path, options) {
  const { node } = path;
  const emphasisOrStrong = path.findAncestor(
    (p) => p.type === "emphasis" || p.type === "strong",
  );
  let text = node.value;
  if (!emphasisOrStrong) {
    if (
      options.proseWrap === "preserve" &&
      path.parent.type === "sentence" &&
      fakeSetextHeaderRegex.test(text) &&
      isNewLine(path.previous) &&
      (path.isLast || isNewLine(path.next))
    ) {
      // escape indented pseudo setext header, e.g. `Previous line↵␣␣␣␣===`
      return `\\${text}`;
    }

    return text;
  }

  // escape leading `*` or `_` if it's the first character in an emphasis/strong
  if (
    path.isFirst &&
    (text.startsWith("*") || text.startsWith("_")) &&
    path.callParent(() => path.isFirst) &&
    path.grandparent === emphasisOrStrong
  ) {
    text = `\\${text}`;
  }

  // escape internal `*` or `_` that can open or close emphasis/strong
  let result = "";
  let cursor = 0;
  for (let index = 0; index < text.length;) {
    let preceding;
    let delimiterStart;
    if (text[index] === "\\") {
      let end = index + 1;
      while (text[end] === "\\") {
        end++;
      }
      if (end < text.length && (text[end] === "*" || text[end] === "_")) {
        preceding = text.slice(index, end);
        delimiterStart = end;
      } else {
        index = end;
        continue;
      }
    } else if (LINE_TERMINATORS.has(text[index])) {
      index++;
      continue;
    } else if (index === 0 && (text[0] === "*" || text[0] === "_")) {
      preceding = "";
      delimiterStart = 0;
    } else if (
      index + 1 < text.length &&
      (text[index + 1] === "*" || text[index + 1] === "_")
    ) {
      preceding = text[index];
      delimiterStart = index + 1;
    } else {
      index++;
      continue;
    }

    const delimiterChar = text[delimiterStart];
    let delimiterEnd = delimiterStart + 1;
    while (text[delimiterEnd] === delimiterChar) {
      delimiterEnd++;
    }
    if (
      delimiterEnd < text.length &&
      LINE_TERMINATORS.has(text[delimiterEnd])
    ) {
      if (delimiterEnd === delimiterStart + 1) {
        index++;
        continue;
      }
      delimiterEnd--;
    }

    const delimiterRun = text.slice(delimiterStart, delimiterEnd);
    const following = text[delimiterEnd] ?? "";
    let replacement;
    if ([...preceding].every((c) => c === "\\") && preceding.length % 2 === 1) {
      // already escaped
      replacement = text.slice(index, delimiterEnd);
    } else if (
      canOpenOrCloseStrongOrEmphasis(
        preceding.at(-1) || path.previous?.value.at(-1),
        delimiterRun,
        following || path.next?.value[0],
      )
    ) {
      replacement = `${preceding}\\${delimiterRun}`;
    } else {
      replacement = text.slice(index, delimiterEnd);
    }
    result += text.slice(cursor, index) + replacement;
    cursor = delimiterEnd;
    index = delimiterEnd;
  }
  text = result + text.slice(cursor);

  return text;
}

/**
 * @param {string | undefined} preceding
 * @param {string} delimiterRun
 * @param {string | undefined} following
 * @returns {boolean | null}
 */
function canOpenOrCloseStrongOrEmphasis(preceding, delimiterRun, following) {
  if (!preceding || !following) {
    return null; // cannot determine
  }

  // https://spec.commonmark.org/0.31.2/#emphasis-and-strong-emphasis
  const followedByWhitespace = /[\p{Space_Separator}\t\n\f\r]/u.test(following);
  const precededByWhitespace = /[\p{Space_Separator}\t\n\f\r]/u.test(preceding);
  const followedByPunctuation = PUNCTUATION_REGEXP.test(following);
  const precededByPunctuation = PUNCTUATION_REGEXP.test(preceding);

  const isLeftFlanking =
    !followedByWhitespace &&
    (!followedByPunctuation ||
      (followedByPunctuation &&
        (precededByWhitespace || precededByPunctuation)));
  const isRightFlanking =
    !precededByWhitespace &&
    (!precededByPunctuation ||
      (precededByPunctuation &&
        (followedByWhitespace || followedByPunctuation)));

  const indicator = delimiterRun[0];
  if (indicator === "*") {
    return isLeftFlanking || isRightFlanking;
  }

  if (isLeftFlanking) {
    return !isRightFlanking || precededByPunctuation;
  }

  if (isRightFlanking) {
    return !isLeftFlanking || followedByPunctuation;
  }

  return false;
}

/**
 * @param {AstPath} path
 * @return {Doc}
 */
function printWordLegacy(path) {
  const { node } = path;
  let escapedValue = node.value
    .replaceAll("*", String.raw`\*`) // escape all `*`
    .replaceAll(
      new RegExp(
        [
          `(^|${PUNCTUATION_REGEXP.source})(_+)`,
          `(_+)(${PUNCTUATION_REGEXP.source}|$)`,
        ].join("|"),
        "gu",
      ),
      (_, text1, underscore1, underscore2, text2) =>
        (underscore1
          ? `${text1}${underscore1}`
          : `${underscore2}${text2}`
        ).replaceAll("_", String.raw`\_`),
    ); // escape all `_` except concating with non-punctuation, e.g. `1_2_3` is not considered emphasis

  const isFirstSentence = (node, name, index) =>
    node.type === "sentence" && index === 0;
  const isLastChildAutolink = (node, name, index) =>
    isAutolink(node.children[index - 1]);

  if (
    escapedValue !== node.value &&
    (path.match(undefined, isFirstSentence, isLastChildAutolink) ||
      path.match(
        undefined,
        isFirstSentence,
        (node, name, index) => node.type === "emphasis" && index === 0,
        isLastChildAutolink,
      ))
  ) {
    // backslash is parsed as part of autolinks, so we need to remove it
    escapedValue = escapedValue.replace(/^(\\?[*_])+/, (prefix) =>
      prefix.replaceAll("\\", ""),
    );
  }

  return escapedValue;
}

export { printWord, printWordLegacy };
