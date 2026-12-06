export function readNpmPackResult(output, name) {
  const result = JSON.parse(output);
  // npm 12 keys its JSON output by package name. Earlier versions return an array.
  const entry = Array.isArray(result) ? result.find(item => item?.name === name) : result?.[name];
  if (entry?.name !== name || typeof entry.filename !== 'string' || !Array.isArray(entry.files)) {
    throw new Error('npm pack did not report a tarball for ' + name);
  }
  return entry;
}
