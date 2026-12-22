import assert from "node:assert/strict";
import fs from "node:fs";
import prettier from "../../../config/prettier-entry.js";

const input = fs.readFileSync(new URL("./input.js", import.meta.url), "utf8");
const expected = "let high = num % 256 - 128;\nlet high = num / 256 - 128;";
const options = {"parser":"babel"};

test("replay 17597 formats input as expected", async () => {
  const output = await prettier.format(input, options);
  const actual = String(output).replace(/\r\n?/g, "\n").trimEnd();
  assert.equal(actual, expected);
});
