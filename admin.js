"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const repo = 'Zymo7/hebbian-lab';
  let token = '', connected = false, busy = false, ready = false, objectUrl = '', draftId = '';
  const preview = $('local-preview');
  const today = new Date();
  $('date').value = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  function status(id, text, error = false) { $(id).textContent = text; $(id).classList.toggle('error-text', error); }
  function update() { $('publish').disabled = !connected || !ready || busy; $('connect').disabled = busy; $('disconnect').disabled = busy; }
  async function api(path, method = 'GET', body) {
    let response;
    try {
      response = await fetch(`https://api.github.com/repos/${repo}${path}`, { method, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), cache: 'no-store' });
    } catch { throw new Error('网络连接失败。请保留当前页面，检查网络后重试。'); }
    if (!response.ok) {
      if (response.status === 401) throw new Error('令牌无效或已过期，请重新连接。');
      if ([403,404].includes(response.status)) throw new Error('无法访问仓库。请检查令牌是否选择 hebbian-lab，并授予 Contents 读写权限；也可能触发了 GitHub 访问频率限制。');
      if ([409,422].includes(response.status)) throw new Error('发布发生冲突。请重试，系统会读取最新目录并保留其他更新。');
      throw new Error(`GitHub 请求失败（${response.status}）。请稍后重试。`);
    }
    return response.json();
  }
  $('connect-form').addEventListener('submit', async event => {
    event.preventDefault(); token = $('token').value.trim(); $('token').value = ''; connected = false; busy = true; update();
    status('auth-status','正在验证仓库访问权限…');
    try {
      const repository = await api('');
      if (!repository.permissions?.push) throw new Error('当前令牌没有此仓库的写入权限。');
      connected = true; $('connection-state').textContent = '已连接 Zymo7/hebbian-lab'; $('disconnect').hidden = false;
      status('auth-status','连接成功，可以发布视频。');
    } catch (error) { token = ''; $('connection-state').textContent = '尚未连接'; $('disconnect').hidden = true; status('auth-status', error.message, true); }
    finally { busy = false; update(); }
  });
  $('disconnect').addEventListener('click', () => { token = ''; connected = false; $('token').value = ''; $('token').required = true; $('disconnect').hidden = true; $('connection-state').textContent = '尚未连接'; status('auth-status','已断开连接。'); update(); });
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
    finally { busy = false; $('upload-form').querySelectorAll('input,textarea').forEach(field=>field.disabled=false); update(); }
  });
  window.addEventListener('beforeunload', event => { if (busy) { event.preventDefault(); event.returnValue = ''; } });
  window.addEventListener('pagehide', () => { token = ''; connected = false; $('token').value = ''; update(); });
})();
