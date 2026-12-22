import assert from "node:assert/strict";
import fs from "node:fs";
import prettier from "../../../config/prettier-entry.js";

const input = fs.readFileSync(new URL("./input.ts", import.meta.url), "utf8");
const expected = "function GenericDecorator<_T>(_target: any, _key: string, descriptor: PropertyDescriptor) {\n    return descriptor;\n}\n\nexport class SomeClass {\n    @GenericDecorator<\"test\">\n    public someFunction() {\n        return 42;\n    }\n}";
const options = {"printWidth":120,"tabWidth":4,"parser":"typescript"};

test("replay 15611 formats input as expected", async () => {
  const output = await prettier.format(input, options);
  const actual = String(output).replace(/\r\n?/g, "\n").trimEnd();
  assert.equal(actual, expected);
});
