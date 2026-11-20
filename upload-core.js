"use strict";
// No credentials are stored here. The caller supplies a session-only API client.
(() => {
  async function appendEntry(api, entry, catalogPath, message, getAssets, onProgress) {
    const ref = await api('/git/ref/heads/main');
    const head = ref.object.sha;
    const commit = await api(`/git/commits/${head}`);
    const tree = await api(`/git/trees/${commit.tree.sha}?recursive=1`);
    if (tree.truncated) throw new Error('目录过大，无法完整读取。请联系网站维护者。');
    const catalogFile = tree.tree.find(item => item.path === catalogPath);
    let catalog = [];
    if (catalogFile) {
      const blob = await api(`/git/blobs/${catalogFile.sha}`);
      catalog = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(blob.content.replace(/\s/g, '')), c => c.charCodeAt(0))));
    }
    if (!Array.isArray(catalog) || catalog.some(item => !item?.id)) {
      throw new Error('档案目录格式异常，请检查目录后重试。');
    }
    if (catalog.some(item => item.id === entry.id)) return { sha: head, alreadyPublished: true };
    const elements = await getAssets();
    catalog.unshift(entry);
    elements.push({ path: catalogPath, mode: '100644', type: 'blob', content: JSON.stringify(catalog, null, 2) + '\n' });
    onProgress('正在提交到公开档案…');
    const nextTree = await api('/git/trees', 'POST', { base_tree: commit.tree.sha, tree: elements });
    const nextCommit = await api('/git/commits', 'POST', { message, tree: nextTree.sha, parents: [head] });
    // A non-fast-forward update fails if someone published concurrently. Never force.
    await api('/git/refs/heads/main', 'PATCH', { sha: nextCommit.sha, force: false });
    return { sha: nextCommit.sha, alreadyPublished: false };
  }

  async function uploadVideoAssets(api, entry, videoBase64, posterBase64, onProgress) {
    onProgress('正在上传视频…');
    const video = await api('/git/blobs', 'POST', { encoding: 'base64', content: videoBase64 });
    const elements = [{ path: entry.src.replace(/^\.\//, ''), mode: '100644', type: 'blob', sha: video.sha }];
    if (posterBase64) {
      onProgress('正在保存封面…');
      const poster = await api('/git/blobs', 'POST', { encoding: 'base64', content: posterBase64 });
      elements.push({ path: entry.poster.replace(/^\.\//, ''), mode: '100644', type: 'blob', sha: poster.sha });
    }
    return elements;
  }

  window.ARCHIVE_UPLOAD = {
    publish(api, entry, videoBase64, posterBase64, onProgress = () => {}) {
      return appendEntry(api, entry, 'data/videos.json', `Add simulation: ${entry.title}`,
        () => uploadVideoAssets(api, entry, videoBase64, posterBase64, onProgress), onProgress);
    },
    publishNote(api, entry, onProgress = () => {}) {
      return appendEntry(api, entry, 'data/notes.json', `Add research note: ${entry.title}`, () => [], onProgress);
    }
  };
})();
