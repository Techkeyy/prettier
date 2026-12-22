import assert from "node:assert/strict";
import fs from "node:fs";
import prettier from "../../../config/prettier-entry.js";

const input = fs.readFileSync(new URL("./input.js", import.meta.url), "utf8");
const expected = "const value = condition ? (\n  <Example /> // comment\n) : (\n  \"alpha\" ?? \"bravo\"\n);\n\nconst value = condition ? (\n  <Example /> // comment\n) : (\n  \"alpha\" + \"bravo\"\n);";
const options = {"parser":"babel"};

test("replay 19533 formats input as expected", async () => {
  const output = await prettier.format(input, options);
  const actual = String(output).replace(/\r\n?/g, "\n").trimEnd();
  assert.equal(actual, expected);
});
