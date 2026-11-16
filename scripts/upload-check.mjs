import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
const sandbox = { window: {}, TextDecoder, Uint8Array, atob };
runInNewContext(await readFile(new URL('../upload-core.js', import.meta.url), 'utf8'), sandbox);
const entry = { id: 'new-video', title: '测试中文标题', src: './videos/new.mp4', poster: './assets/new.jpg' };
function fixture({ failBlob = false, conflict = false, existing = false } = {}) {
  const calls = []; let publishedCatalog;
  const api = async (path, method = 'GET', body) => {
    calls.push({ path, method, body });
    if (path === '/git/ref/heads/main') return { object: { sha: 'latest-head' } };
    if (path === '/git/commits/latest-head') return { tree: { sha: 'latest-tree' } };
    if (path.startsWith('/git/trees/')) return { tree: [{ path: 'data/videos.json', sha: 'catalog' }] };
    if (path === '/git/blobs/catalog') return { content: Buffer.from(JSON.stringify([{ id: existing ? 'new-video' : 'other-video', title: '已存在记录' }])).toString('base64') };
    if (path === '/git/blobs') { if (failBlob) throw Error('upload failed'); return { sha: 'binary' }; }
    if (path === '/git/trees') { assert.equal(body.base_tree, 'latest-tree'); publishedCatalog = JSON.parse(body.tree.find(v => v.path === 'data/videos.json').content); return { sha: 'new-tree' }; }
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
console.log('上传检查通过：中文目录、保留线上记录、原子发布、失败恢复、并发保护、重试去重。');
