import { hardline, indent, join } from "../../document/index.js";
import { printDanglingComments } from "../../main/comments/print.js";
import { hasExplicitOperation } from "../utilities/has-explicit-operation.js";
import { printSequence } from "./sequence.js";

/**
@import {Doc} from "../../document/index.js"
*/

function printSelectionSet(path, options, print) {
  const { node } = path;

  /** @type {Doc[]} */
  const parts = ["{"];

  if (node.selections.length > 0) {
    const danglingComments = node.comments?.filter(
      (comment) => !comment.leading && !comment.trailing,
    );
    const firstDanglingComment = danglingComments?.[0];

    if (firstDanglingComment) {
      parts.push(
        " ",
        printDanglingComments(path, options, {
          filter: (comment) => comment === firstDanglingComment,
        }),
      );
    }

    const remainingDanglingComments = printDanglingComments(path, options, {
      filter: (comment) => comment !== firstDanglingComment,
    });

    parts.push(
      indent([
        hardline,
        remainingDanglingComments ? [remainingDanglingComments, hardline] : "",
        join(hardline, printSequence(path, options, print, "selections")),
      ]),
      hardline,
    );
  } else {
    const dangling = printDanglingComments(path, options, { indent: true });
    if (dangling) {
      parts.push(dangling, hardline);
    }
  }

  parts.push("}");

  return parts;
}

function printSelectionSetField(path, options, print) {
  const { node } = path;
  const { selectionSet } = node;

  if (!selectionSet) {
    return "";
  }

  const selectionSetDoc = print("selectionSet");

  if (
    node.type === "OperationDefinition" &&
    node.name &&
    hasExplicitOperation(node, options)
  ) {
    return selectionSetDoc;
  }

  return [" ", selectionSetDoc];
}

export { printSelectionSet, printSelectionSetField };
