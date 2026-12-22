import assert from "node:assert/strict";
import fs from "node:fs";
import prettier from "../../../config/prettier-entry.js";

const input = fs.readFileSync(new URL("./input.js", import.meta.url), "utf8");
const expected = "const A = styled(_A)`\n  ${B},\n  ${C} {\n    style: value;\n  }\n`;\n\nconst A = styled(_A)`\n  .classA,\n  .classB {\n    style: value;\n  }\n`;";
const options = {"arrowParens":"avoid","jsxBracketSameLine":false,"trailingComma":"none","parser":"babel"};

test("replay 6392 formats input as expected", async () => {
  const output = await prettier.format(input, options);
  const actual = String(output).replace(/\r\n?/g, "\n").trimEnd();
  assert.equal(actual, expected);
});
