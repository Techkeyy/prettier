import {
  align,
  group,
  lineSuffixBoundary,
  softline,
} from "../../document/index.js";
import { printForXStatementBody } from "./clause.js";

function printForXStatement(path, options, print) {
  const { node } = path;
  const isForOfStatement = node.type === "ForOfStatement";
  const rightDoc = print("right");
  return group([
    "for",
    isForOfStatement && node.await ? " await" : "",
    " (",
    print("left"),
    align(1, lineSuffixBoundary),
    " ",
    isForOfStatement ? "of" : "in",
    " ",
    rightDoc.label?.memberChain ? group([rightDoc, softline]) : rightDoc,
    ")",
    printForXStatementBody(path, options, print),
  ]);
}

export { printForXStatement };
