import test from 'node:test';
import assert from 'node:assert/strict';
import { compareRoutines } from './compare-routines.mjs';
const digest = character => character.repeat(64);
const row = (routine, source = 'a') => ({schema:'iam', routine, metadata_sha256:digest('b'), config_sha256:digest('c'), source_sha256:digest(source)});
const report = (...rows) => ({routine_fingerprints:rows});
test('same routines are equivalent independent of order', () => {
  assert.deepEqual(compareRoutines(report(row('a'),row('b')),report(row('b'),row('a'))),[]);
});
test('same count cannot hide changed routine source', () => {
  assert.deepEqual(compareRoutines(report(row('a')),report(row('a','d'))),[{schema:'iam',routine:'a',status:'changed',fields:['source_sha256']}]);
});
test('missing and unexpected routines are explicit', () => {
  assert.equal(compareRoutines(report(row('a')),report(row('b'))).length,2);
});
test('reject malformed and duplicate rows', () => {
  assert.throws(()=>compareRoutines(report(row('a'),row('a')),report()));
  assert.throws(()=>compareRoutines(report({schema:'iam',routine:'a'}),report()));
});
