"use strict";
// No credentials are stored here. The caller supplies a session-only API client.
window.ARCHIVE_UPLOAD = {
  async publish(api, entry, videoBase64, posterBase64, onProgress = () => {}) {
    const ref = await api('/git/ref/heads/main');
    const head = ref.object.sha;
    const commit = await api(`/git/commits/${head}`);
    const tree = await api(`/git/trees/${commit.tree.sha}?recursive=1`);
    if (tree.truncated) throw new Error('目录过大，无法完整读取。请联系网站维护者。');
    const catalogFile = tree.tree.find(item => item.path === 'data/videos.json');
    let catalog = [];
    if (catalogFile) {
      const blob = await api(`/git/blobs/${catalogFile.sha}`);
      catalog = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(blob.content.replace(/\s/g, '')), c => c.charCodeAt(0))));
    }
    if (!Array.isArray(catalog)) throw new Error('视频目录格式不正确，未发布任何更改。');
    if (catalog.some(item => item.id === entry.id)) return { sha: head, alreadyPublished: true };
    onProgress('正在上传视频…');
    const video = await api('/git/blobs', 'POST', { encoding: 'base64', content: videoBase64 });
    const elements = [{ path: entry.src.replace(/^\.\//, ''), mode: '100644', type: 'blob', sha: video.sha }];
    if (posterBase64) {
      onProgress('正在保存封面…');
      const poster = await api('/git/blobs', 'POST', { encoding: 'base64', content: posterBase64 });
      elements.push({ path: entry.poster.replace(/^\.\//, ''), mode: '100644', type: 'blob', sha: poster.sha });
    }
    catalog.unshift(entry);
    elements.push({ path: 'data/videos.json', mode: '100644', type: 'blob', content: JSON.stringify(catalog, null, 2) + '\n' });
    onProgress('正在发布视频与说明…');
    const nextTree = await api('/git/trees', 'POST', { base_tree: commit.tree.sha, tree: elements });
    const nextCommit = await api('/git/commits', 'POST', { message: `Add simulation: ${entry.title}`, tree: nextTree.sha, parents: [head] });
    // A non-fast-forward update fails if someone published concurrently. Never force.
    await api('/git/refs/heads/main', 'PATCH', { sha: nextCommit.sha, force: false });
    return { sha: nextCommit.sha, alreadyPublished: false };
  }
};
