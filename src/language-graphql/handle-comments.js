import * as Kind from "graphql/language/kinds_";
import { addDanglingComment } from "../main/comments/utilities.js";

function handleOwnLineComment(comment) {
  const { followingNode } = comment;

  if (followingNode?.kind === Kind.SELECTION_SET) {
    return addDanglingComment(followingNode, comment);
  }

  return false;
}

function handleEndOfLineComment(comment) {
  const { enclosingNode, precedingNode, followingNode } = comment;

  if (
    enclosingNode?.kind === Kind.SELECTION_SET &&
    !precedingNode &&
    followingNode === enclosingNode.selections?.[0]
  ) {
    return addDanglingComment(enclosingNode, comment);
  }

  return false;
}

const handleComments = {
  ownLine: handleOwnLineComment,
  endOfLine: handleEndOfLineComment,
};

export { handleComments };
