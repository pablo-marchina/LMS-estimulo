import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const fields = ['metadata_sha256', 'config_sha256', 'source_sha256'];
function index(report) {
  const rows = (report.diagnostic ?? report).routine_fingerprints;
  if (!Array.isArray(rows)) throw new Error('routine_fingerprints array required');
  const result = new Map();
  for (const row of rows) {
    if (typeof row.schema !== 'string' || typeof row.routine !== 'string' ||
        !fields.every(field => /^[0-9a-f]{64}$/.test(row[field]))) {
      throw new Error('Malformed fingerprint row');
    }
    const key = JSON.stringify([row.schema, row.routine]);
    if (result.has(key)) throw new Error('Duplicate routine identity');
    result.set(key, row);
  }
  return result;
}
export function compareRoutines(expected, actual) {
  const a = index(expected), b = index(actual);
  return [...new Set([...a.keys(), ...b.keys()])].sort().flatMap(key => {
    const left = a.get(key), right = b.get(key);
    const [schema, routine] = JSON.parse(key);
    if (!left || !right) return [{schema, routine, status: left ? 'missing' : 'unexpected'}];
    const changed = fields.filter(field => left[field] !== right[field]);
    return changed.length ? [{schema, routine, status: 'changed', fields: changed}] : [];
  });
}
async function main() {
  const [expected, actual] = process.argv.slice(2);
  if (!expected || !actual) throw new Error('Usage: node compare-routines.mjs expected.json actual.json');
  const differences = compareRoutines(JSON.parse(await readFile(expected, 'utf8')), JSON.parse(await readFile(actual, 'utf8')));
  console.log(JSON.stringify({differences}, null, 2));
  process.exitCode = differences.length ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 2; });
}
