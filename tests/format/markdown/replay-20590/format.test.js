import getPrettier from "../../../config/get-prettier.js";

runFormatTest(import.meta, ["markdown"]);

test("keeps list item continuation indentation with `[[ ]]`", async () => {
  const prettier = await getPrettier();
  const input = "- foo\n  bar [[ ]] baz\n";
  expect(await prettier.format(input, { parser: "markdown" })).toBe(input);
});
