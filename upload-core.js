"use strict";
// No credentials are stored here. The caller supplies a session-only API client.
(() => {
  const videoCatalogPath = 'data/videos.json';
  const archiveUrl = new URL('https://zymo7.github.io/hebbian-lab/');

  async function readCatalog(api, catalogPath) {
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
    return { head, treeSha: commit.tree.sha, files: tree.tree, catalog };
  }

  async function writeCatalog(api, snapshot, catalogPath, catalog, message, assets) {
    const entry = { path: catalogPath, mode: '100644', type: 'blob', content: JSON.stringify(catalog, null, 2) + '\n' };
    const nextTree = await api('/git/trees', 'POST', { base_tree: snapshot.treeSha, tree: [...assets, entry] });
    const nextCommit = await api('/git/commits', 'POST', { message, tree: nextTree.sha, parents: [snapshot.head] });
    // A non-fast-forward update fails if someone published concurrently. Never force.
    await api('/git/refs/heads/main', 'PATCH', { sha: nextCommit.sha, force: false });
    return nextCommit.sha;
  }

  async function appendEntry(api, entry, catalogPath, message, getAssets, onProgress) {
    const snapshot = await readCatalog(api, catalogPath);
    if (snapshot.catalog.some(item => item.id === entry.id)) return { sha: snapshot.head, alreadyPublished: true };
    const assets = await getAssets();
    onProgress('正在提交到公开档案…');
    const sha = await writeCatalog(api, snapshot, catalogPath, [entry, ...snapshot.catalog], message, assets);
    return { sha, alreadyPublished: false };
  }

  function assetPath(value) {
    if (typeof value !== 'string') return null;
    try {
      const url = new URL(value, archiveUrl);
      if (url.origin !== archiveUrl.origin || !url.pathname.startsWith(archiveUrl.pathname)) return null;
      const path = decodeURIComponent(url.pathname.slice(archiveUrl.pathname.length));
      return /^(videos\/[^/\\]+\.(mp4|webm)|assets\/video-posters\/[^/\\]+\.(jpg|jpeg|png|webp|avif|gif))$/i.test(path) ? path : null;
    } catch {
      return null;
    }
  }

  function videoAssets(video) {
    return [video.src, video.url, video.poster].map(assetPath).filter(Boolean);
  }

  async function deleteVideo(api, id) {
    const snapshot = await readCatalog(api, videoCatalogPath);
    const video = snapshot.catalog.find(entry => entry.id === id);
    if (!video) return { videos: snapshot.catalog, alreadyDeleted: true };

    const videos = snapshot.catalog.filter(entry => entry.id !== id);
    const sharedAssets = new Set(videos.flatMap(videoAssets));
    const candidates = new Set(videoAssets(video));
    const deletions = snapshot.files
      .filter(file => file.type === 'blob' && file.mode === '100644' && candidates.has(file.path) && !sharedAssets.has(file.path))
      .map(({ path, mode, type }) => ({ path, mode, type, sha: null }));
    await writeCatalog(api, snapshot, videoCatalogPath, videos, `Remove simulation: ${video.title}`, deletions);
    return { videos, alreadyDeleted: false };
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
      return appendEntry(api, entry, videoCatalogPath, `Add simulation: ${entry.title}`,
        () => uploadVideoAssets(api, entry, videoBase64, posterBase64, onProgress), onProgress);
    },
    publishNote(api, entry, onProgress = () => {}) {
      return appendEntry(api, entry, 'data/notes.json', `Add research note: ${entry.title}`, () => [], onProgress);
    },
    async listVideos(api) {
      return (await readCatalog(api, videoCatalogPath)).catalog;
    },
    deleteVideo
  };
})();
