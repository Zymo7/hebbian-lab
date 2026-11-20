import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
const sandbox = { window: {}, TextDecoder, Uint8Array, atob };
runInNewContext(await readFile(new URL('../upload-core.js', import.meta.url), 'utf8'), sandbox);
const entry = { id: 'new-video', title: '测试中文标题', src: './videos/new.mp4', poster: './assets/new.jpg' };
function fixture({ failBlob = false, conflict = false, existing = false, catalogPath = 'data/videos.json', entryId = 'new-video' } = {}) {
  const calls = []; let publishedCatalog;
  const api = async (path, method = 'GET', body) => {
    calls.push({ path, method, body });
    if (path === '/git/ref/heads/main') return { object: { sha: 'latest-head' } };
    if (path === '/git/commits/latest-head') return { tree: { sha: 'latest-tree' } };
    if (path.startsWith('/git/trees/')) return { tree: [{ path: catalogPath, sha: 'catalog' }] };
    if (path === '/git/blobs/catalog') return { content: Buffer.from(JSON.stringify([{ id: existing ? entryId : 'previous-entry', title: '已存在记录' }])).toString('base64') };
    if (path === '/git/blobs') { if (failBlob) throw Error('upload failed'); return { sha: 'binary' }; }
    if (path === '/git/trees') { assert.equal(body.base_tree, 'latest-tree'); publishedCatalog = JSON.parse(body.tree.find(v => v.path === catalogPath).content); return { sha: 'new-tree' }; }
    if (path === '/git/commits') { assert.equal(body.parents[0], 'latest-head'); return { sha: 'new-head' }; }
    if (path === '/git/refs/heads/main') { assert.equal(body.force, false); if (conflict) throw Error('conflict'); return {}; }
    throw Error(`Unexpected endpoint ${path}`);
  };
  return { api, calls, catalog: () => publishedCatalog };
}
const good = fixture();
await sandbox.window.ARCHIVE_UPLOAD.publish(good.api, entry, 'video', 'poster');
assert.equal(good.catalog().length, 2); assert.equal(good.catalog()[1].title, '已存在记录');
assert.equal(good.calls.at(-1).path, '/git/refs/heads/main');
const failure = fixture({ failBlob: true });
await assert.rejects(sandbox.window.ARCHIVE_UPLOAD.publish(failure.api, entry, 'video', null), /upload failed/);
assert(!failure.calls.some(v => v.method === 'PATCH'));
const conflict = fixture({ conflict: true });
await assert.rejects(sandbox.window.ARCHIVE_UPLOAD.publish(conflict.api, entry, 'video', null), /conflict/);
const repeat = fixture({ existing: true });
assert.equal((await sandbox.window.ARCHIVE_UPLOAD.publish(repeat.api, entry, 'video', null)).alreadyPublished, true);
assert(!repeat.calls.some(v => v.method !== 'GET'));
const note = { id: 'new-note', title: '研究记录', date: '2026-11-20', category: '实验记录', summary: '摘要', paragraphs: ['第一段', '第二段'] };
const noteOptions = { catalogPath: 'data/notes.json', entryId: note.id };
const journal = fixture(noteOptions);
await sandbox.window.ARCHIVE_UPLOAD.publishNote(journal.api, note);
assert.deepEqual(journal.catalog(), [note, { id: 'previous-entry', title: '已存在记录' }]);
assert.deepEqual([...journal.calls.find(v => v.path === '/git/trees').body.tree].map(v => v.path), ['data/notes.json']);
assert(!journal.calls.some(v => v.path === '/git/blobs' && v.method === 'POST'));
const noteConflict = fixture({ ...noteOptions, conflict: true });
await assert.rejects(sandbox.window.ARCHIVE_UPLOAD.publishNote(noteConflict.api, note), /conflict/);
const noteRepeat = fixture({ ...noteOptions, existing: true });
assert.equal((await sandbox.window.ARCHIVE_UPLOAD.publishNote(noteRepeat.api, note)).alreadyPublished, true);
assert(!noteRepeat.calls.some(v => v.method !== 'GET'));
console.log('视频和研究记录发布检查通过：保留原条目、分开更新目录、并发保护、重试去重。');
