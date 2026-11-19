// The on-site editor's draft: staging, dropping no-op edits, undo/redo, and what is left after a partial publish.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const {
  emptyChanges, emptyHistory, countChanges, effectiveText, stageText, stagePhoto, removeChange,
  remember, undo, redo, contentPayload, afterPublish, samePhoto, stageOrder, layoutPayload,
} = await import('../lib/editor-changes.ts');

const photo = { imageKey: '/img/a.webp', focalX: 50, focalY: 50, altMn: 'а', altEn: 'a' };

test('A text edit is held in the draft and shows instead of the saved text', () => {
  const changes = stageText(emptyChanges, 'homeTitle', 'New title', 'Saved title', 'Built-in title');
  assert.deepEqual(changes.text, { homeTitle: 'New title' });
  assert.equal(countChanges(changes), 1);
  assert.equal(effectiveText(changes, 'homeTitle', 'Saved title', 'Built-in title'), 'New title');
  assert.equal(effectiveText(changes, 'other', 'Saved other', 'Built-in other'), 'Saved other', 'untouched fields show what is saved');
  assert.deepEqual(emptyChanges, { text: {}, photos: {}, order: {} }, 'staging never changes the previous draft');
});

test('An edit that leaves the text as saved is not a change', () => {
  const edited = stageText(emptyChanges, 'k', 'Different', 'Saved', 'Default');
  const back = stageText(edited, 'k', 'Saved', 'Saved', 'Default');
  assert.equal(countChanges(back), 0, 'typing the saved text again removes the change');
  assert.equal(countChanges(stageText(emptyChanges, 'k', 'Saved', 'Saved', 'Default')), 0);
});

test('Resetting to the built-in text is staged as "remove the override"', () => {
  // The site currently shows an edited text; the editor asks for the built-in one.
  const reset = stageText(emptyChanges, 'k', null, 'Edited', 'Default');
  assert.deepEqual(reset.text, { k: null });
  assert.equal(effectiveText(reset, 'k', 'Edited', 'Default'), 'Default');
  // Typing exactly the built-in text is the same thing, so the saved override row is removed rather than duplicated.
  assert.deepEqual(stageText(emptyChanges, 'k', 'Default', 'Edited', 'Default').text, { k: null });
  // Already showing the built-in text: nothing to do.
  assert.equal(countChanges(stageText(emptyChanges, 'k', null, 'Default', 'Default')), 0);
});

test('A photo edit is a change until everything is put back as saved', () => {
  const moved = { ...photo, focalX: 80 };
  const one = stagePhoto(emptyChanges, 'hero', moved, photo);
  assert.deepEqual(Object.keys(one.photos), ['hero']);
  assert.equal(samePhoto(one.photos.hero, photo), false);
  assert.equal(countChanges(stagePhoto(one, 'hero', photo, photo)), 0);
  const replaced = stagePhoto(emptyChanges, 'hero', { ...photo, imageKey: '/media/uploads/new.webp' }, photo);
  assert.equal(countChanges(replaced), 1);
});

test('Undo and redo step through the draft one edit at a time', () => {
  let changes = emptyChanges;
  let history = emptyHistory;
  const edit = (key, value) => { history = remember(history, changes); changes = stageText(changes, key, value, 'Saved ' + key, 'Default'); };
  edit('a', 'A1'); edit('b', 'B1'); edit('a', 'A2');
  assert.deepEqual(changes.text, { a: 'A2', b: 'B1' });

  let step = undo(history, changes); history = step.history; changes = step.changes;
  assert.deepEqual(changes.text, { a: 'A1', b: 'B1' });
  step = undo(history, changes); history = step.history; changes = step.changes;
  step = undo(history, changes); history = step.history; changes = step.changes;
  assert.equal(countChanges(changes), 0, 'three edits, three undos');
  assert.equal(undo(history, changes), null, 'nothing left to undo');

  step = redo(history, changes); history = step.history; changes = step.changes;
  assert.deepEqual(changes.text, { a: 'A1' });
  edit('c', 'C1');
  assert.equal(redo(history, changes), null, 'a new edit ends the redo chain');
});

test('A single change can be taken back without touching the others', () => {
  let changes = stageText(emptyChanges, 'a', 'A', 'sa', 'da');
  changes = stageText(changes, 'b', 'B', 'sb', 'db');
  changes = stagePhoto(changes, 'hero', { ...photo, focalY: 10 }, photo);
  changes = removeChange(changes, 'text', 'a');
  assert.deepEqual(Object.keys(changes.text), ['b']);
  changes = removeChange(changes, 'photo', 'hero');
  assert.equal(countChanges(changes), 1);
});

test('Publishing sends every text in one all-or-nothing call, and a partial failure keeps what failed', () => {
  let changes = stageText(emptyChanges, 'a', 'A', 'sa', 'da');
  changes = stageText(changes, 'b', null, 'sb', 'db');
  changes = stagePhoto(changes, 'hero', { ...photo, focalX: 5 }, photo);
  changes = stagePhoto(changes, 'membership', { ...photo, focalY: 5 }, photo);
  assert.deepEqual(contentPayload('mn', changes), { locale: 'mn', values: { a: 'A', b: null } });

  const left = afterPublish(changes, { text: true, photos: ['hero'] });
  assert.deepEqual(left.text, {});
  assert.deepEqual(Object.keys(left.photos), ['membership'], 'the photo that failed is still in the draft');
  assert.equal(countChanges(afterPublish(changes, { text: false, photos: [] })), 4, 'nothing published, nothing cleared');
});

test('an order change counts, drops when put back, and clears after publishing', () => {
  const saved = ['a', 'b', 'c'];
  const moved = stageOrder(emptyChanges, 'home.why', ['b', 'a', 'c'], saved);
  assert.equal(countChanges(moved), 1);
  assert.deepEqual(layoutPayload(moved), { lists: { 'home.why': ['b', 'a', 'c'] } });
  assert.equal(countChanges(stageOrder(moved, 'home.why', saved, saved)), 0);
  assert.equal(countChanges(removeChange(moved, 'order', 'home.why')), 0);
  assert.equal(countChanges(afterPublish(moved, { text: true, photos: [] })), 1, 'order stays if it failed');
  assert.equal(countChanges(afterPublish(moved, { text: true, photos: [], order: true })), 0);
});
