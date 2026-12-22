import assert from "node:assert/strict";
import fs from "node:fs";
import prettier from "../../../config/prettier-entry.js";

const input = fs.readFileSync(new URL("./input.ts", import.meta.url), "utf8");
const expected = "await { then() {} };\n\nawait getPromise;";
const options = {"parser":"typescript"};

test("replay 20096 formats input as expected", async () => {
  const output = await prettier.format(input, options);
  const actual = String(output).replace(/\r\n?/g, "\n").trimEnd();
  assert.equal(actual, expected);
});
