"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const repo = 'Zymo7/hebbian-lab';
  let token = '', connected = false, busy = false, ready = false, objectUrl = '', draftId = '';
  const preview = $('local-preview');
  const noteForm = $('note-form');
  const managePanel = $('manage-videos-panel');
  const manageList = $('manage-list');
  const deleteDialog = $('delete-video-dialog');
  let noteId = '';
  let deleteTarget = null;
  let manageRequest = 0;
  function today() {
    const date = new Date();
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-');
  }
  $('date').value = $('note-date').value = today();
  function showEditor() {
    const writingNote = location.hash === '#new-note';
    const managingVideos = /^#manage-videos(?:\/|$)/.test(location.hash);
    noteForm.hidden = !writingNote;
    managePanel.hidden = !managingVideos;
    $('upload-form').hidden = writingNote || managingVideos;
    const mode = writingNote ? 'note-mode' : managingVideos ? 'manage-mode' : 'video-mode';
    const title = $(mode).textContent;
    $('editor-title').textContent = title;
    document.title = `${title} · Hebbian Lab`;
    const back = $('archive-return');
    back.href = writingNote ? './index.html#journal' : './index.html#videos';
    back.textContent = writingNote ? '返回研究日志 ↗' : '返回视频档案 ↗';
    for (const id of ['video-mode', 'note-mode', 'manage-mode']) $(id).removeAttribute('aria-current');
    $(mode).setAttribute('aria-current', 'page');
    if (managingVideos && !busy) refreshManagedVideos();
  }
  window.addEventListener('hashchange', showEditor);
  function status(id, text, error = false) { $(id).textContent = text; $(id).classList.toggle('error-text', error); }
  function update() {
    $('publish').disabled = !connected || !ready || busy;
    $('publish-note').disabled = !connected || busy;
    $('connect').disabled = busy;
    $('disconnect').disabled = busy;
    $('refresh-videos').disabled = busy;
    $('refresh-videos').hidden = !connected;
    manageList.querySelectorAll('button').forEach(button => button.disabled = !connected || busy);
    $('note-publish-hint').textContent = connected ? '发布的记录对访客公开。' : '连接 GitHub 后即可发布，发布的记录对访客公开。';
  }
  async function api(path, method = 'GET', body) {
    let response;
    try {
      response = await fetch(`https://api.github.com/repos/${repo}${path}`, { method, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), cache: 'no-store' });
    } catch { throw new Error('网络连接失败。请保留当前页面，检查网络后重试。'); }
    if (!response.ok) {
      if (response.status === 401) throw new Error('令牌无效或已过期，请重新连接。');
      if ([403,404].includes(response.status)) throw new Error('无法访问仓库。请检查令牌是否选择 hebbian-lab，并授予 Contents 读写权限；也可能触发了 GitHub 访问频率限制。');
      if ([409,422].includes(response.status)) throw new Error('仓库更新发生冲突。请重试，系统会读取最新目录并保留其他更新。');
      throw new Error(`GitHub 请求失败（${response.status}）。请稍后重试。`);
    }
    return response.json();
  }
  $('connect-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    token = $('token').value.trim(); $('token').value = ''; connected = false; busy = true; update();
    status('auth-status','正在验证仓库访问权限…');
    try {
      const repository = await api('');
      if (!repository.permissions?.push) throw new Error('当前令牌没有此仓库的写入权限。');
      connected = true; $('connection-state').textContent = '已连接 Zymo7/hebbian-lab'; $('disconnect').hidden = false;
      status('auth-status','连接成功，可以管理视频和发布研究记录。');
    } catch (error) { token = ''; $('connection-state').textContent = '尚未连接'; $('disconnect').hidden = true; status('auth-status', error.message, true); }
    finally {
      busy = false;
      update();
      if (!managePanel.hidden) refreshManagedVideos();
    }
  });
  $('disconnect').addEventListener('click', () => {
    token = ''; connected = false; $('token').value = ''; $('disconnect').hidden = true;
    $('connection-state').textContent = '尚未连接';
    status('auth-status', '已断开连接。');
    update();
    refreshManagedVideos();
  });

  function requestedVideoId() {
    const prefix = '#manage-videos/';
    if (!location.hash.startsWith(prefix)) return '';
    try { return decodeURIComponent(location.hash.slice(prefix.length)); } catch { return ''; }
  }

  function renderManagedVideos(videos) {
    const selected = requestedVideoId();
    manageList.replaceChildren();
    const ordered = [...videos].sort((a, b) => Number(b.id === selected) - Number(a.id === selected));
    for (const video of ordered) {
      const item = document.createElement('li');
      item.className = 'manage-item';
      item.classList.toggle('is-selected', video.id === selected);
      const details = document.createElement('div');
      const title = document.createElement('h3');
      title.textContent = video.title;
      const date = document.createElement('p');
      date.textContent = [video.date, video.category].filter(Boolean).join(' · ');
      details.append(title, date);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button delete-video-button';
      button.textContent = '删除';
      button.setAttribute('aria-label', `删除视频：${video.title}`);
      button.addEventListener('click', () => {
        if (busy || !connected) return;
        deleteTarget = video;
        $('delete-video-name').textContent = video.title;
        deleteDialog.returnValue = '';
        deleteDialog.showModal();
      });
      item.append(details, button);
      manageList.append(item);
    }
    update();
  }

  async function refreshManagedVideos() {
    const request = ++manageRequest;
    manageList.replaceChildren();
    if (!connected) {
      status('manage-status', '连接 GitHub 后可以管理已发布的视频。');
      return;
    }
    status('manage-status', '正在读取已发布的视频…');
    try {
      const videos = await window.ARCHIVE_UPLOAD.listVideos(api);
      if (request !== manageRequest) return;
      renderManagedVideos(videos);
      const requested = requestedVideoId();
      const summary = requested && !videos.some(video => video.id === requested)
        ? '这段视频已不在公开目录中。'
        : videos.length ? `共 ${videos.length} 段视频。` : '暂时没有已发布的视频。';
      status('manage-status', summary);
    } catch (error) {
      if (request === manageRequest) status('manage-status', error.message, true);
    }
  }
  $('refresh-videos').addEventListener('click', refreshManagedVideos);
  deleteDialog.addEventListener('close', async () => {
    const video = deleteTarget;
    deleteTarget = null;
    if (deleteDialog.returnValue !== 'delete' || !video || busy || !connected) return;
    ++manageRequest;
    busy = true;
    update();
    status('manage-status', `正在删除「${video.title}」…`);
    try {
      const result = await window.ARCHIVE_UPLOAD.deleteVideo(api, video.id);
      renderManagedVideos(result.videos);
      const message = result.alreadyDeleted ? '这段视频已从目录移除。' : `已删除「${video.title}」。公开网页通常几分钟内更新。`;
      status('manage-status', message);
    } catch (error) {
      status('manage-status', error.message, true);
    } finally {
      busy = false;
      update();
      if (!managePanel.hidden) $('manage-status').focus();
    }
  });
  $('video-file').addEventListener('change', () => {
    ready = false; draftId = ''; $('result-link').hidden = true; status('publish-status','');
    preview.pause(); preview.removeAttribute('src'); preview.hidden = true;
    if (objectUrl) URL.revokeObjectURL(objectUrl); objectUrl = '';
    const file = $('video-file').files[0]; update(); if (!file) return;
    if (!/\.(mp4|webm)$/i.test(file.name) || file.size === 0 || file.size > 50 * 1024 * 1024) { status('file-info','请选择有效的 MP4 / WebM 文件，大小不超过 50 MiB。',true); return; }
    draftId = `upload-${Date.now()}-${crypto.randomUUID().slice(0,8)}`;
    objectUrl = URL.createObjectURL(file); preview.src = objectUrl; preview.hidden = false;
    if (!$('title').value.trim()) $('title').value = file.name.replace(/\.[^.]+$/, '').replaceAll('_', ' ');
    status('file-info',`${file.name} · ${(file.size / 1048576).toFixed(2)} MiB · 正在读取视频…`);
  });
  preview.addEventListener('loadedmetadata', () => {
    ready = Number.isFinite(preview.duration) && preview.duration > 0;
    const file = $('video-file').files[0];
    status('file-info',ready ? `${file.name} · ${(file.size/1048576).toFixed(2)} MiB · ${preview.videoWidth}×${preview.videoHeight} · ${Math.ceil(preview.duration)} 秒` : '无法读取视频时长，请检查编码。', !ready); update();
  });
  preview.addEventListener('error', () => { ready = false; status('file-info','浏览器无法读取此视频。请转换为 H.264 MP4 后重试。',true); update(); });
  const base64 = blob => new Promise((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result.split(',')[1]); reader.onerror = () => reject(new Error('读取本地视频失败。')); reader.readAsDataURL(blob); });
  $('upload-form').addEventListener('submit', async event => {
    event.preventDefault(); if (busy || !connected || !ready) return;
    const file = $('video-file').files[0];
    const seconds = Math.ceil(preview.duration);
    const entry = { id: draftId, title: $('title').value.trim(), category: $('category').value.trim(), date: $('date').value, src: `./videos/${draftId}.${file.name.split('.').pop().toLowerCase()}`, duration: `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`, tags: [...new Set([$('category').value.trim(), ...$('tags').value.split(/[,，]/).map(t=>t.trim()).filter(Boolean)])], description: $('description').value.trim(), paragraphs: $('details').value.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean) };
    if (!entry.title || !entry.category || !entry.description) { status('publish-status','标题、分类和简介不能为空。',true); return; }
    busy = true; update(); $('upload-form').querySelectorAll('input,textarea').forEach(field=>field.disabled=true); $('result-link').hidden = true;
    try {
      let poster = null;
      if (preview.readyState >= 2) {
        const canvas = document.createElement('canvas'); canvas.width = Math.min(700,preview.videoWidth); canvas.height = Math.round(preview.videoHeight * canvas.width / preview.videoWidth);
        canvas.getContext('2d').drawImage(preview,0,0,canvas.width,canvas.height);
        poster = canvas.toDataURL('image/jpeg',.85).split(',')[1]; entry.poster = `./assets/video-posters/${draftId}.jpg`;
      }
      status('publish-status','正在读取本地视频…');
      await window.ARCHIVE_UPLOAD.publish(api,entry,await base64(file),poster,text=>status('publish-status',text));
      ready = false;
      status('publish-status','已保存到公开仓库。网站正在更新，通常几分钟后即可观看；若暂未出现，请稍后刷新。');
      $('result-link').href = `./index.html#video/${encodeURIComponent(draftId)}`; $('result-link').hidden = false;
    } catch (error) { status('publish-status',error.message,true); }
    finally {
      busy = false;
      $('upload-form').querySelectorAll('input,textarea').forEach(field=>field.disabled=false);
      update();
      if (!managePanel.hidden) refreshManagedVideos();
    }
  });
  noteForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !connected) return;

    const title = $('note-title').value.trim();
    const date = $('note-date').value;
    const category = $('note-category').value.trim();
    const summary = $('note-summary').value.trim();
    const paragraphs = $('note-body').value.split(/\n[\t ]*\n/).map(p => p.trim()).filter(Boolean);
    if (!title || !category || !summary || !paragraphs.length || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      status('note-status', '请填写标题、研究日期、分类、摘要和正文。', true);
      return;
    }

    // Keep the ID through retries in case GitHub saved the note before a connection dropped.
    noteId ||= `record-${crypto.randomUUID()}`;
    const entry = { id: noteId, title, date, category, summary, paragraphs };
    busy = true;
    update();
    const fields = noteForm.querySelectorAll('input, textarea');
    fields.forEach(field => field.disabled = true);
    $('note-result').hidden = true;
    status('note-status', '正在读取最新研究记录…');
    try {
      await window.ARCHIVE_UPLOAD.publishNote(api, entry, text => status('note-status', text));
      $('note-result').href = `./index.html#note/${encodeURIComponent(entry.id)}`;
      $('note-result').hidden = false;
      status('note-status', '研究记录已保存。网页更新后即可打开下方链接，通常需要几分钟。');
      noteForm.reset();
      $('note-date').value = today();
      noteId = '';
    } catch (error) {
      status('note-status', error.message, true);
    } finally {
      fields.forEach(field => field.disabled = false);
      busy = false;
      update();
    }
  });
  window.addEventListener('beforeunload', event => { if (busy) { event.preventDefault(); event.returnValue = ''; } });
  window.addEventListener('pagehide', () => {
    token = '';
    connected = false;
    $('token').value = '';
    $('disconnect').hidden = true;
    $('connection-state').textContent = '尚未连接';
    status('auth-status', '');
    update();
    refreshManagedVideos();
  });
  showEditor();
})();
