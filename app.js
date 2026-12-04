"use strict";
(async () => {
  const content = window.RESEARCH_CONTENT;
  const $ = (id) => document.getElementById(id);
  let videoCatalogUnavailable = false;
  async function loadCatalog(kind, noticeId, label) {
    try {
      const response = await fetch(`./data/${kind}.json`, { cache: 'no-cache' });
      if (!response.ok) throw new Error('Catalog unavailable');
      const catalog = await response.json();
      if (!Array.isArray(catalog) || catalog.some(entry => !entry?.id || !entry.title || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date))) {
        throw new Error('Invalid catalog');
      }
      if (kind === 'videos') return catalog;
      const published = new Map(catalog.map(entry => [entry.id, entry]));
      for (const entry of content[kind]) {
        if (!published.has(entry.id)) published.set(entry.id, entry);
      }
      return [...published.values()];
    } catch {
      const notice = $(noticeId);
      if (kind === 'videos') videoCatalogUnavailable = true;
      if (notice) {
        notice.textContent = location.protocol === 'file:'
          ? '请通过网站地址或本地预览服务器打开，以读取最新目录。'
          : `${label}暂时无法加载，请稍后刷新。`;
        notice.hidden = false;
      }
      return kind === 'videos' ? [] : [...content[kind]];
    }
  }
  const [videos, notes] = await Promise.all([
    loadCatalog('videos', 'video-catalog-status', '视频目录'),
    loadCatalog('notes', 'note-catalog-status', '研究记录')
  ]);
  const newestFirst = (a, b) => b.date.localeCompare(a.date);
  videos.sort(newestFirst);
  notes.sort(newestFirst);
  const updated = [content.updated, videos[0]?.date, notes[0]?.date].filter(Boolean).sort().at(-1);
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const safeUrl = (value) => {
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const parsed = new URL(value, location.href);
      return ["https:", "http:", "file:"].includes(parsed.protocol) ? parsed.href : null;
    } catch { return null; }
  };
  const dateText = (date) => date.replaceAll("-", ".");
  const makeLink = (label, url, className = "resource-link") => {
    const href = safeUrl(url);
    if (!href) return null;
    const a = element("a", className, label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  };
  $("site-description").textContent = content.description;
  $("about-text").textContent = content.about;
  $("video-count").textContent = videoCatalogUnavailable ? '—' : String(videos.length).padStart(2, "0");
  $("note-count").textContent = String(notes.length).padStart(2, "0");
  $("video-total").textContent = videoCatalogUnavailable ? '' : `${videos.length} 段视频`;
  $("video-empty").hidden = videoCatalogUnavailable || videos.length > 0;
  $("footer-update").textContent = `更新于 ${dateText(updated)}`;

  const dialog = $("detail-dialog");
  let previousOverflow = "";
  function openEntry(entry, type, updateHash = true) {
    $("detail-title").textContent = entry.title;
    $("detail-meta").textContent = `${dateText(entry.date)}  /  ${entry.category || (type === "video" ? "仿真记录" : "研究日志")}`;
    const body = $("detail-content");
    body.replaceChildren();
    if (type === "video") {
      const src = safeUrl(entry.src);
      if (src) {
        const player = element("video");
        player.controls = true;
        player.preload = "metadata";
        player.playsInline = true;
        if (safeUrl(entry.poster)) player.poster = safeUrl(entry.poster);
        player.src = src;
        player.append(document.createTextNode("你的浏览器不支持此视频格式。"));
        player.addEventListener("error", () => {
          if (body.querySelector(".media-error")) return;
          body.append(element("p", "media-error", "视频暂时无法加载。请尝试下方的原文件链接，或稍后重试。"));
        });
        body.append(player);
        const link = makeLink("打开视频原文件 ↗", entry.src);
        if (link) body.append(link);
      } else if (entry.url) {
        const link = makeLink("前往视频平台观看 ↗", entry.url, "button button-primary external-video");
        if (link) body.append(link);
      }
      if (entry.description) body.append(element("p", "", entry.description));
    }
    if (entry.parameters?.length) {
      body.append(element("h3", "entry-subheading", "实验参数"));
      const list = element("dl", "parameter-list");
      entry.parameters.forEach(({ label, value }) => list.append(element("dt", "", label), element("dd", "", String(value))));
      body.append(list);
    }
    if (type === "note" && entry.summary) body.append(element("p", "", entry.summary));
    (entry.paragraphs || []).forEach((paragraph) => body.append(element("p", type === "note" ? "note-paragraph" : "", paragraph)));
    if (entry.resources?.length) {
      body.append(element("h3", "entry-subheading", "相关资料"));
      entry.resources.forEach(({ label, url }) => {
        const link = makeLink(`${label} ↗`, url);
        if (link) body.append(link);
      });
    }
    if (type === 'video') {
      const manage = element('a', 'resource-link video-manage-link', '删除此视频…');
      manage.href = `./admin.html#manage-videos/${encodeURIComponent(entry.id)}`;
      body.append(manage);
    }
    if (!dialog.open) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      dialog.showModal();
    }
    dialog.scrollTop = 0;
    if (updateHash) history.pushState(null, "", `#${type}/${encodeURIComponent(entry.id)}`);
  }
  $("close-dialog").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => {
    const player = dialog.querySelector("video");
    if (player) { player.pause(); player.removeAttribute("src"); player.load(); }
    document.body.style.overflow = previousOverflow;
    if (/^#(note|video)\//.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + (location.hash.startsWith("#video/") ? "#videos" : "#journal"));
  });
  function readHash() {
    const match = location.hash.match(/^#(note|video)\/(.+)$/);
    if (!match) { if (dialog.open) dialog.close(); return; }
    let id;
    try { id = decodeURIComponent(match[2]); } catch { return; }
    const entry = (match[1] === "video" ? videos : notes).find((entry) => entry.id === id);
    if (entry) {
      openEntry(entry, match[1], false);
    } else if (match[1] === 'video' && !videoCatalogUnavailable) {
      const notice = $("video-catalog-status");
      notice.textContent = '找不到此视频，可能已被删除。';
      notice.hidden = false;
      history.replaceState(null, '', '#videos');
      $("videos").scrollIntoView();
    }
  }
  window.addEventListener("hashchange", readHash);
  window.addEventListener("popstate", readHash);

  notes.forEach((note) => {
    const row = element("button", "note-row");
    row.type = "button";
    row.setAttribute("aria-haspopup", "dialog");
    const time = element("time", "note-date", dateText(note.date));
    time.dateTime = note.date;
    const copy = element("div");
    copy.append(element("span", "entry-category", note.category || "研究日志"), element("h3", "", note.title), element("p", "", note.summary));
    const arrow = element("span", "note-arrow", "↗");
    arrow.setAttribute("aria-hidden", "true");
    row.append(time, copy, arrow);
    row.addEventListener("click", () => openEntry(note, "note"));
    $("note-list").append(row);
  });
  if (!notes.length) $("note-list").append(element("p", "empty-notes", "研究日志即将更新。"));

  let selectedTag = "全部";
  const tags = ["全部", ...new Set(videos.flatMap((video) => video.tags || []))];
  function renderVideos() {
    const query = $("video-search").value.trim().toLocaleLowerCase();
    const matches = videos.filter((video) => (selectedTag === "全部" || (video.tags || []).includes(selectedTag)) && [video.title, video.description, ...(video.tags || [])].join(" ").toLocaleLowerCase().includes(query));
    $("video-grid").replaceChildren();
    $("search-empty").hidden = matches.length > 0 || videos.length === 0;
    matches.forEach((video) => {
      const card = element("button", "video-card");
      card.type = "button";
      card.setAttribute("aria-haspopup", "dialog");
      const cover = element("div", "video-cover");
      const poster = element("img", video.poster ? "" : "placeholder-cover");
      poster.src = safeUrl(video.poster) || "./assets/neural-field.svg";
      poster.alt = "";
      poster.loading = "lazy";
      const indicator = element("div", "play-indicator");
      indicator.setAttribute("aria-hidden", "true");
      indicator.append(element("span", "", video.src ? "▶" : "↗"));
      cover.append(poster, indicator);
      const copy = element("div", "video-card-copy");
      const meta = element("div", "video-meta");
      meta.append(element("span", "", dateText(video.date)), element("span", "", video.duration || "仿真记录"));
      copy.append(meta, element("h3", "", video.title), element("p", "", video.description || ""));
      const tagList = element("div", "card-tags");
      (video.tags || []).forEach((tag) => tagList.append(element("span", "tag", tag)));
      copy.append(tagList);
      card.append(cover, copy);
      card.addEventListener("click", () => openEntry(video, "video"));
      $("video-grid").append(card);
    });
  }
  if (videos.length) {
    $("archive-tools").hidden = false;
    $("video-empty").hidden = true;
    tags.forEach((tag) => {
      const button = element("button", "filter", tag);
      button.type = "button";
      button.setAttribute("aria-pressed", String(tag === selectedTag));
      button.addEventListener("click", () => {
        selectedTag = tag;
        [...$("video-filters").children].forEach((child) => child.setAttribute("aria-pressed", String(child === button)));
        renderVideos();
      });
      $("video-filters").append(button);
    });
  }
  $("video-search").addEventListener("input", renderVideos);
  renderVideos();
  readHash();
})();
