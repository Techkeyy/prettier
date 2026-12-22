import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import createSnapshot from "../../../config/format-test/create-snapshot.js";
import { format } from "../../../config/format-test/run-prettier.js";

test('input.js - {"useTabs":true} format', async () => {
  const filename = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "input.js",
  );
  const input = fs.readFileSync(filename, "utf8");
  const formatOptions = { parser: "babel-flow", useTabs: true };
  const output = await format(input, {
    ...formatOptions,
    rangeStart: 53,
    rangeEnd: 66,
  });
  expect(
    createSnapshot(
      {
        ...output,
        outputWithCursor: `${output.outputWithCursor}\n`,
        options: { useTabs: true },
      },
      { parsers: ["babel-flow"], formatOptions },
    ),
  ).toMatchSnapshot();
});
