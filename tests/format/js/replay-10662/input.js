for (const input_name of arr
  .filter((name) => name.endsWith(".tsx"))
  .map((name) => path.basename(name, ".tsx"))) {
  config[input_name] = get_default();
}