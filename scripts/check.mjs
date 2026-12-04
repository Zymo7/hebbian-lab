import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { runInNewContext, Script } from 'node:vm';
const root = new URL('../', import.meta.url);
const html = await readFile(new URL('index.html', root), 'utf8');
const code = await readFile(new URL('content.js', root), 'utf8');
const context = { window: {} };
runInNewContext(code, context);
const data = context.window.RESEARCH_CONTENT;
const videos = JSON.parse(await readFile(new URL('data/videos.json', root), 'utf8'));
assert(data && Array.isArray(videos) && Array.isArray(data.notes), '内容结构不完整');
assert(/^\d{4}-\d{2}-\d{2}$/.test(data.updated), '更新日期格式不正确');
new Script(await readFile(new URL('app.js', root), 'utf8'));
for (const group of [videos, data.notes]) {
  const ids = new Set();
  for (const entry of group) {
    assert(entry.id && !ids.has(entry.id), `条目 id 重复或为空：${entry.id}`);
    ids.add(entry.id);
    assert(entry.title && /^\d{4}-\d{2}-\d{2}$/.test(entry.date), `标题或日期不正确：${entry.id}`);
  }
}
for (const video of videos) {
  assert(video.src || video.url, `缺少视频路径：${video.id}`);
  if (video.src && !/^https?:\/\//.test(video.src)) await access(new URL(video.src, root));
  if (video.poster && !/^https?:\/\//.test(video.poster)) await access(new URL(video.poster, root));
}
for (const match of html.matchAll(/(?:src|href)="(\.\/[^"#]+)"/g)) await access(new URL(match[1], root));
const htmlIds = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert(new Set(htmlIds).size === htmlIds.length, 'HTML id 重复');
console.log(`检查通过：${videos.length} 段视频，${data.notes.length} 篇基础日志，所有静态资源存在。`);
