/** @import {Doc} from "../../document/index.js" */

import {
  dedent,
  dedentToRoot,
  fill,
  hardline,
  join,
  line,
  literalline,
  markAsRoot,
  trim,
} from "../../document/index.js";
import {
  getBlockValueLineContents,
  hasIndicatorComment,
  hasTrailingContentWhitespace,
  isLastDescendantNode,
} from "../utilities.js";
import { alignWithSpaces } from "./misc.js";

function getSourceParentIndent(path) {
  const item = path.findAncestor(
    (node) => node.type === "mappingItem" || node.type === "sequenceItem",
  );
  return item ? item.position.start.column - 1 : 0;
}

function getOutputParentIndent(path, options) {
  let containerIndent = 0;
  let itemIndent = 0;
  let itemType;
  for (const ancestor of [...path.ancestors].reverse()) {
    if (ancestor.type === "mapping" || ancestor.type === "sequence") {
      containerIndent =
        itemType === "sequenceItem"
          ? itemIndent + 2
          : itemType === "mappingItem"
            ? itemIndent + options.tabWidth
            : 0;
    } else if (ancestor.type === "mappingItem") {
      itemType = "mappingItem";
      itemIndent = containerIndent;
    } else if (ancestor.type === "sequenceItem") {
      itemType = "sequenceItem";
      itemIndent = containerIndent;
    }
  }
  return itemIndent;
}

function printBlock(path, options, print) {
  const { node } = path;
  const sourceParentIndent = getSourceParentIndent(path);
  const outputParentIndent = getOutputParentIndent(path, options);
  const isLastDescendant = isLastDescendantNode(path);
  /** @type {Doc[]} */
  const parts = [node.type === "blockFolded" ? ">" : "|"];
  if (node.indent !== null) {
    parts.push(node.indent.toString());
  }

  if (node.chomping !== "clip") {
    parts.push(node.chomping === "keep" ? "+" : "-");
  }

  if (hasIndicatorComment(node)) {
    parts.push(" ", print("indicatorComment"));
  }

  const lineContents = getBlockValueLineContents(node, {
    parentIndent: sourceParentIndent,
    isLastDescendant,
    options,
  });
  /** @type {Doc[]} */
  const contentsParts = [];
  for (const [index, lineWords] of lineContents.entries()) {
    if (index === 0) {
      contentsParts.push(hardline);
    }
    contentsParts.push(fill(join(line, lineWords)));
    if (index !== lineContents.length - 1) {
      contentsParts.push(
        lineWords.length === 0 ? hardline : markAsRoot(literalline),
      );
    } else if (
      isLastDescendant &&
      (node.chomping === "keep" || hasTrailingContentWhitespace(node))
    ) {
      contentsParts.push(
        dedentToRoot(lineWords.length === 0 ? hardline : literalline),
      );
    } else if (lineWords.length === 0 && hasTrailingContentWhitespace(node)) {
      // The `literalline` printed after the block doesn't trim the indentation
      contentsParts.push(trim);
    }
  }
  if (node.indent === null) {
    parts.push(dedent(alignWithSpaces(options.tabWidth, contentsParts)));
  } else {
    parts.push(
      dedentToRoot(
        alignWithSpaces(node.indent + outputParentIndent, contentsParts),
      ),
    );
  }

  return parts;
}

export default printBlock;
