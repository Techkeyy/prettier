import getPrettier from "../../../config/get-prettier.js";

runFormatTest(import.meta, ["markdown"]);

test("does not escape double underscores inside emphasis", async () => {
  const prettier = await getPrettier();
  const formatted = await prettier.format("*a__b__c*", { parser: "markdown" });
  expect(formatted).toBe("*a__b__c*\n");
});
