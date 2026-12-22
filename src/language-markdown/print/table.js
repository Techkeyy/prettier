import {
  breakParent,
  group,
  hardlineWithoutBreakParent,
  ifBreak,
  join,
} from "../../document/index.js";
import { printDocToString } from "../../document/printer/printer.js";
import getStringWidth from "../../utilities/get-string-width.js";

function printTable(path, options, print) {
  const { node } = path;

  const columnMaxWidths = [];
  const rowNodes = [];
  // { [rowIndex: number]: { [columnIndex: number]: {text: string, width: number} } }
  const contents = path.map(
    ({ node: rowNode }, rowIndex) => {
      rowNodes[rowIndex] = rowNode;
      return path.map(({ index: columnIndex }) => {
        const text = printDocToString(print(), {
          ...options,
          printWidth: Number.POSITIVE_INFINITY,
          endOfLine: "lf",
        }).formatted;
        const width = getStringWidth(text);
        columnMaxWidths[columnIndex] = Math.max(
          columnMaxWidths[columnIndex] ?? 3, // minimum width = 3 (---, :--, :-:, --:)
          width,
        );
        return { text, width };
      }, "children");
    },
    "children",
  );

  const isFirstNode = path.parent.type === "root" && path.isFirst;
  const hasAddedCells = contents.some((columns, rowIndex) =>
    didAddCells(columns, rowNodes[rowIndex]),
  );
  const prefix = options.originalText.slice(0, node.position.start.offset);
  const leadingBlankLine =
    isFirstNode &&
    ((hasAddedCells && !options.originalText.endsWith("\n")) ||
      prefix === "\n" ||
      prefix === "\r\n")
      ? hardlineWithoutBreakParent
      : "";

  const alignedTable = printTableContents(/* isCompact */ false);
  if (options.proseWrap !== "never") {
    return [leadingBlankLine, breakParent, alignedTable];
  }

  // Only if the --prose-wrap never is set and it exceeds the print width.
  const compactTable = printTableContents(/* isCompact */ true);
  return [
    leadingBlankLine,
    breakParent,
    group(ifBreak(compactTable, alignedTable)),
  ];

  function printTableContents(isCompact) {
    return join(
      hardlineWithoutBreakParent,
      [
        printRow(contents[0], isCompact, rowNodes[0]),
        printAlign(isCompact),
        ...contents
          .slice(1)
          .map((rowContents, index) =>
            printRow(rowContents, isCompact, rowNodes[index + 1]),
          ),
      ].map((columns) => `| ${columns.join(" | ")} |`),
    );
  }

  function printAlign(isCompact) {
    return columnMaxWidths
      .map((width, index) => {
        if (options.parser !== "mdx" && index >= contents[0].length) {
          // The header row must match the delimiter row in the number of cells. If not, a table will not be recognized
          // https://github.github.com/gfm/#example-203
          return null;
        }
        const align = node.align[index];
        const first = align === "center" || align === "left" ? ":" : "-";
        const last = align === "center" || align === "right" ? ":" : "-";
        const middle = isCompact ? "-" : "-".repeat(width - 2);
        return `${first}${middle}${last}`;
      })
      .filter((x) => x !== null);
  }

  function didAddCells(columns, rowNode) {
    return (
      columns.length > 1 &&
      columns.length < contents[0].length &&
      !options.originalText
        .slice(rowNode.position.start.offset, rowNode.position.end.offset)
        .trimEnd()
        .endsWith("|")
    );
  }

  function printRow(rowColumns, isCompact, rowNode) {
    const columns = [...rowColumns];
    if (didAddCells(columns, rowNode)) {
      while (columns.length < contents[0].length) {
        columns.push({ text: "", width: 0 });
      }
    }
    return columns.map(({ text, width }, columnIndex) => {
      if (isCompact) {
        return text;
      }
      const spaces = columnMaxWidths[columnIndex] - width;
      const align = node.align[columnIndex];
      let before = 0;
      if (align === "right") {
        before = spaces;
      } else if (align === "center") {
        before = Math.floor(spaces / 2);
      }
      const after = spaces - before;
      return `${" ".repeat(before)}${text}${" ".repeat(after)}`;
    });
  }
}

export { printTable };
