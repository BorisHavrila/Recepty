import test from 'node:test';
import assert from 'node:assert/strict';
import { uploadRecipeImages } from './recipeImageUploads.js';

function mockStorage({ failAt = 0, cleanupError = null } = {}) {
  const uploaded = [];
  const removed = [];
  return {
    uploaded,
    removed,
    async upload(path, file) {
      if (uploaded.length + 1 === failAt) return { error: new Error('Nahrávanie zlyhalo') };
      uploaded.push({ path, file });
      return { error: null };
    },
    getPublicUrl(path) {
      return { data: { publicUrl: `https://example.test/${path}` } };
    },
    async remove(paths) {
      removed.push(...paths);
      return { error: cleanupError };
    }
  };
}

test('preserves existing photos and uploads new cover and step photos', async () => {
  const storage = mockStorage();
  const cover = { type: 'image/jpeg' };
  const first = { type: 'image/png' };
  const second = { type: 'image/webp' };
  const steps = {
    main: [{ id: 'm', text: 'Hlavný krok', photos: ['https://example.test/old'], pendingFiles: [{ file: first }] }],
    side: [{ id: 's', text: 'Príloha', photos: [], pendingFiles: [{ file: second }] }]
  };

  const result = await uploadRecipeImages(storage, cover, steps);
  assert.equal(storage.uploaded.length, 3);
  assert.equal(result.coverImage, `https://example.test/${storage.uploaded[0].path}`);
  assert.deepEqual(result.steps.main[0].photos, ['https://example.test/old', `https://example.test/${storage.uploaded[1].path}`]);
  assert.deepEqual(result.steps.side[0].photos, [`https://example.test/${storage.uploaded[2].path}`]);
  assert.equal('pendingFiles' in result.steps.main[0], false);
  assert.equal(steps.main[0].pendingFiles[0].file, first);
});

test('removes previously uploaded files when a later upload fails', async () => {
  const storage = mockStorage({ failAt: 2 });
  const steps = { main: [{ id: 'm', text: 'Krok', photos: [], pendingFiles: [{ file: { type: 'image/png' } }] }], side: [] };
  await assert.rejects(uploadRecipeImages(storage, { type: 'image/jpeg' }, steps), /Nahrávanie zlyhalo/);
  assert.deepEqual(storage.removed, [storage.uploaded[0].path]);
});

test('reports cleanup failure after an upload error', async () => {
  const storage = mockStorage({ failAt: 2, cleanupError: new Error('Chyba mazania') });
  const steps = { main: [{ id: 'm', text: 'Krok', photos: [], pendingFiles: [{ file: { type: 'image/png' } }] }], side: [] };
  await assert.rejects(uploadRecipeImages(storage, { type: 'image/jpeg' }, steps), /mohli zostať v Storage/);
});
