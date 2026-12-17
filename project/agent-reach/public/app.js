document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const tabs = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');
  
  const statusBadge = document.getElementById('system-status-badge');
  const btnRefreshStatus = document.getElementById('btn-refresh-status');
  const doctorGrid = document.getElementById('doctor-platforms-grid');

  // V2EX Elements
  const v2exList = document.getElementById('v2ex-list');
  const v2exCount = document.getElementById('v2ex-count');
  const btnRefreshV2ex = document.getElementById('btn-refresh-v2ex');
  const btnV2exHot = document.getElementById('v2ex-sub-hot');
  const btnV2exLatest = document.getElementById('v2ex-sub-latest');
  
  // Web Reader Elements
  const webUrlInput = document.getElementById('web-url-input');
  const btnFetchWeb = document.getElementById('btn-fetch-web');
  const webOutput = document.getElementById('web-output-container');

  // YouTube Elements
  const ytQueryInput = document.getElementById('yt-query-input');
  const btnSearchYt = document.getElementById('btn-search-yt');
  const ytOutput = document.getElementById('yt-output-container');

  // GitHub Elements
  const ghQueryInput = document.getElementById('gh-query-input');
  const btnSearchGh = document.getElementById('btn-search-gh');
  const ghOutput = document.getElementById('gh-output-container');

  // Modal Elements
  const modal = document.getElementById('modal-v2ex');
  const modalTitle = document.getElementById('modal-topic-title');
  const modalBody = document.getElementById('modal-topic-body');
  const modalClose = document.getElementById('modal-close');

  let currentV2exMode = 'hot';

  // --- TAB NAVIGATION ---
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const targetPanel = document.getElementById(`panel-${tab.dataset.tab}`);
      if (targetPanel) targetPanel.classList.add('active');
    });
  });

  // --- SYSTEM STATUS DOCTOR ---
  async function fetchStatus() {
    statusBadge.className = 'status-badge loading';
    statusBadge.querySelector('.badge-text').textContent = 'Đang kiểm tra doctor...';

    try {
      const res = await fetch('/api/status');
      const data = await res.json();

      if (data.success && data.data) {
        const summary = data.data.summary || { ready: 7 };
        statusBadge.className = 'status-badge ready';
        statusBadge.querySelector('.badge-text').textContent = `${summary.ready}/15 Channels Ready`;
        
        renderDoctorPlatforms(data.data.platforms || []);
      }
    } catch (err) {
      statusBadge.className = 'status-badge';
      statusBadge.querySelector('.badge-text').textContent = 'Agent Reach Offline';
    }
  }

  function renderDoctorPlatforms(platforms) {
    if (!platforms.length) return;
    doctorGrid.innerHTML = platforms.map(p => `
      <div class="doctor-card">
        <div class="doctor-info">
          <h4>${p.platform}</h4>
          <p>${p.tool} • ${p.details}</p>
        </div>
        <span class="doctor-badge ${p.status}">
          ${p.status === 'ready' ? '✅ Ready' : p.status === 'config_needed' ? '⚠️ Config' : '❌ Missing'}
        </span>
      </div>
    `).join('');
  }

  btnRefreshStatus.addEventListener('click', fetchStatus);

  // --- V2EX HOT / LATEST TOPICS ---
  async function loadV2exTopics(mode = 'hot') {
    currentV2exMode = mode;
    v2exList.innerHTML = `
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
    `;

    try {
      const res = await fetch(`/api/v2ex/${mode}`);
      const result = await res.json();

      if (result.success && Array.isArray(result.data)) {
        v2exCount.textContent = result.data.length;
        renderV2exTopics(result.data);
      } else {
        v2exList.innerHTML = `<div class="empty-placeholder"><p>Không thể tải dữ liệu V2EX (${result.error})</p></div>`;
      }
    } catch (err) {
      v2exList.innerHTML = `<div class="empty-placeholder"><p>Lỗi kết nối API V2EX</p></div>`;
    }
  }

  function renderV2exTopics(topics) {
    v2exList.innerHTML = topics.map(t => `
      <div class="topic-card" data-id="${t.id}" data-url="${t.url}">
        <div class="card-header">
          <img src="${t.member?.avatar_normal || 'https://cdn.v2ex.com/site/logo.png'}" class="avatar" alt="${t.member?.username}" />
          <div class="card-title-area">
            <span class="node-tag">${t.node?.title || 'V2EX'}</span>
            <h3 class="card-title">${t.title}</h3>
          </div>
        </div>
        <div class="card-footer">
          <span>👤 ${t.member?.username || 'v2ex'}</span>
          <span class="replies-count">💬 ${t.replies} trả lời</span>
        </div>
      </div>
    `).join('');

    document.querySelectorAll('.topic-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.id;
        const topic = topics.find(t => t.id == id);
        if (topic) openV2exModal(topic);
      });
    });
  }

  btnV2exHot.addEventListener('click', () => {
    btnV2exHot.classList.add('active');
    btnV2exLatest.classList.remove('active');
    loadV2exTopics('hot');
  });

  btnV2exLatest.addEventListener('click', () => {
    btnV2exLatest.classList.add('active');
    btnV2exHot.classList.remove('active');
    loadV2exTopics('latest');
  });

  btnRefreshV2ex.addEventListener('click', () => loadV2exTopics(currentV2exMode));

  // --- V2EX TOPIC MODAL ---
  async function openV2exModal(topic) {
    modalTitle.textContent = topic.title;
    modalBody.innerHTML = `
      <div class="topic-detail">
        <div class="reply-meta">
          <span>Tác giả: <strong>${topic.member?.username}</strong></span> • 
          <span>Node: <strong>${topic.node?.title}</strong></span> • 
          <span>💬 ${topic.replies} Bình luận</span>
        </div>
        <div style="margin: 16px 0; padding: 12px; background: rgba(255,255,255,0.03); border-radius: 8px;">
          ${topic.content_rendered || topic.content || 'Nội dung không khả dụng'}
        </div>
        <p><a href="${topic.url}" target="_blank" style="color: var(--accent-color);">🔗 Mở bài viết gốc trên V2EX</a></p>
        <hr style="border-color: var(--border-color); margin: 20px 0;">
        <h4>Bình luận / Trả lời:</h4>
        <div id="modal-replies-list"><p>Đang tải bình luận...</p></div>
      </div>
    `;

    modal.classList.remove('hidden');

    try {
      const res = await fetch(`/api/v2ex/replies/${topic.id}`);
      const result = await res.json();
      const repliesList = document.getElementById('modal-replies-list');

      if (result.success && Array.isArray(result.data) && result.data.length > 0) {
        repliesList.innerHTML = result.data.map((r, idx) => `
          <div class="reply-item">
            <div class="reply-meta">
              <span>#${idx + 1} <strong>${r.member?.username}</strong></span>
            </div>
            <div>${r.content_rendered || r.content}</div>
          </div>
        `).join('');
      } else {
        repliesList.innerHTML = '<p style="color: var(--text-muted);">Chưa có bình luận nào.</p>';
      }
    } catch (e) {
      document.getElementById('modal-replies-list').innerHTML = '<p>Không thể tải danh sách bình luận.</p>';
    }
  }

  modalClose.addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  // --- JINA WEB READER ---
  btnFetchWeb.addEventListener('click', async () => {
    const url = webUrlInput.value.trim();
    if (!url) return alert('Vui lòng nhập URL!');

    webOutput.className = 'output-container';
    webOutput.innerHTML = '<div style="text-align:center; padding: 40px;"><p class="placeholder-icon">🌐</p><p>Đang dùng Jina Reader trích xuất trang web...</p></div>';

    try {
      const res = await fetch('/api/web/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json();

      if (data.success && data.content) {
        window.lastFetchedMarkdown = data.content;
        webOutput.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--border-color);">
            <span style="font-size:13px; color:var(--text-secondary);">🔗 URL: <a href="${data.url}" target="_blank" style="color: var(--accent-color);">${data.url}</a></span>
            <button id="btn-copy-md" class="btn-secondary">📋 Sao chép Markdown</button>
          </div>
          <div class="markdown-body" style="font-size: 14px; line-height: 1.6;">${marked.parse(data.content)}</div>
        `;

        document.getElementById('btn-copy-md').addEventListener('click', () => {
          navigator.clipboard.writeText(window.lastFetchedMarkdown);
          alert('Đã sao chép nội dung Markdown vào bộ nhớ tạm!');
        });
      } else {
        webOutput.innerHTML = `<div class="empty-placeholder"><p style="color: var(--danger-color);">Không thể đọc trang web: ${data.error || 'Trống'}</p></div>`;
      }
    } catch (err) {
      webOutput.innerHTML = `<div class="empty-placeholder"><p style="color: var(--danger-color);">Lỗi kết nối Jina Reader (${err.message})</p></div>`;
    }
  });

  // --- YOUTUBE EXPLORER ---
  btnSearchYt.addEventListener('click', async () => {
    const query = ytQueryInput.value.trim();
    if (!query) return alert('Vui lòng nhập từ khóa hoặc link YouTube!');

    ytOutput.innerHTML = '<div class="skeleton-card"></div><div class="skeleton-card"></div>';

    try {
      const res = await fetch('/api/youtube/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: query })
      });
      const result = await res.json();

      if (result.success && Array.isArray(result.data) && result.data.length > 0) {
        ytOutput.innerHTML = result.data.map(v => `
          <div class="topic-card">
            <div class="card-header">
              <div class="card-title-area">
                <span class="node-tag">📺 YouTube</span>
                <h3 class="card-title"><a href="${v.webpage_url || v.url || '#'}" target="_blank" style="color: inherit; text-decoration: none;">${v.title}</a></h3>
              </div>
            </div>
            <div class="card-footer">
              <span>👤 ${v.uploader || v.channel || 'YouTube'}</span>
              <span>⏱️ ${v.duration_string || 'Video'}</span>
            </div>
          </div>
        `).join('');
      } else {
        ytOutput.innerHTML = `<div class="empty-placeholder"><p>Không tìm thấy video YouTube (${result.error || 'Trống'})</p></div>`;
      }
    } catch (err) {
      ytOutput.innerHTML = `<div class="empty-placeholder"><p>Lỗi kết nối yt-dlp YouTube API</p></div>`;
    }
  });

  // --- GITHUB SEARCH ---
  async function searchGithub(query = 'agent') {
    ghOutput.innerHTML = '<div class="skeleton-card"></div><div class="skeleton-card"></div>';

    try {
      const res = await fetch('/api/github/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      const result = await res.json();

      if (result.success && Array.isArray(result.data)) {
        ghOutput.innerHTML = result.data.map(repo => `
          <div class="topic-card" onclick="window.open('${repo.html_url}', '_blank')">
            <div class="card-header">
              <img src="${repo.owner?.avatar_url}" class="avatar" alt="${repo.owner?.login}" />
              <div class="card-title-area">
                <span class="node-tag">📦 ${repo.language || 'Code'}</span>
                <h3 class="card-title">${repo.full_name}</h3>
              </div>
            </div>
            <p style="font-size: 13px; color: var(--text-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
              ${repo.description || 'Không có mô tả'}
            </p>
            <div class="card-footer">
              <span>⭐ ${repo.stargazers_count.toLocaleString()} stars</span>
              <span>🍴 ${repo.forks_count.toLocaleString()} forks</span>
            </div>
          </div>
        `).join('');
      } else {
        ghOutput.innerHTML = `<div class="empty-placeholder"><p>Không tìm thấy repositories (${result.error})</p></div>`;
      }
    } catch (err) {
      ghOutput.innerHTML = `<div class="empty-placeholder"><p>Lỗi kết nối GitHub API</p></div>`;
    }
  }

  btnSearchGh.addEventListener('click', () => {
    const q = ghQueryInput.value.trim();
    if (q) searchGithub(q);
  });

  // --- RSS FEED READER & JINA EXTRACTOR ---
  const rssUrlInput = document.getElementById('rss-url-input');
  const btnFetchRss = document.getElementById('btn-fetch-rss');
  const rssOutput = document.getElementById('rss-output-container');

  // RSS Presets Tags Listener
  document.querySelectorAll('.rss-tag').forEach(tag => {
    tag.addEventListener('click', () => {
      document.querySelectorAll('.rss-tag').forEach(t => t.classList.remove('active'));
      tag.classList.add('active');
      const url = tag.dataset.url;
      rssUrlInput.value = url;
      loadRssFeed(url);
    });
  });

  // Modal RSS Reader Elements
  const modalRss = document.getElementById('modal-rss-reader');
  const modalRssTitle = document.getElementById('rss-reader-modal-title');
  const modalRssUrl = document.getElementById('rss-reader-modal-url');
  const modalRssBody = document.getElementById('rss-reader-modal-body');
  const modalRssClose = document.getElementById('modal-rss-close');
  const btnRssCopyMd = document.getElementById('btn-rss-copy-md');
  const rssOpenExternal = document.getElementById('rss-open-external');

  let currentRssArticleMd = '';

  async function openRssArticleModal(item) {
    modalRssTitle.textContent = item.title;
    modalRssUrl.textContent = item.link;
    rssOpenExternal.href = item.link;

    modalRssBody.innerHTML = `
      <div style="text-align: center; padding: 40px 20px;">
        <span class="placeholder-icon">🌐</span>
        <p style="font-size: 15px; font-weight: 500;">Đang dùng Jina Reader trích xuất toàn bộ bài viết...</p>
        <p style="font-size: 12px; color: var(--text-secondary); margin-top: 6px;">URL: ${item.link}</p>
      </div>
    `;

    modalRss.classList.remove('hidden');

    try {
      const res = await fetch('/api/web/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: item.link })
      });
      const data = await res.json();

      if (data.success && data.content) {
        currentRssArticleMd = data.content;
        modalRssBody.innerHTML = `
          <div class="markdown-body" style="font-size: 14px; line-height: 1.7;">
            ${marked.parse(data.content)}
          </div>
        `;
      } else {
        modalRssBody.innerHTML = `
          <div class="empty-placeholder" style="padding: 30px;">
            <p style="color: var(--danger-color);">Không thể trích xuất bài viết qua Jina Reader (${data.error || 'Nội dung trống'})</p>
            <p style="margin-top: 12px;"><a href="${item.link}" target="_blank" style="color: var(--accent-color);">🔗 Mở bài viết trên trang gốc</a></p>
          </div>
        `;
      }
    } catch (err) {
      modalRssBody.innerHTML = `
        <div class="empty-placeholder" style="padding: 30px;">
          <p style="color: var(--danger-color);">Lỗi kết nối Jina Reader (${err.message})</p>
        </div>
      `;
    }
  }

  btnRssCopyMd.addEventListener('click', () => {
    if (currentRssArticleMd) {
      navigator.clipboard.writeText(currentRssArticleMd);
      alert('Đã sao chép nội dung Markdown bài viết vào clipboard!');
    }
  });

  modalRssClose.addEventListener('click', () => modalRss.classList.add('hidden'));
  modalRss.addEventListener('click', (e) => {
    if (e.target === modalRss) modalRss.classList.add('hidden');
  });

  async function loadRssFeed(url) {
    if (!url) return alert('Vui lòng nhập link RSS Feed!');

    rssOutput.innerHTML = '<div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div>';

    try {
      const res = await fetch('/api/rss/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const result = await res.json();

      if (result.success && result.data && Array.isArray(result.data.entries)) {
        const { feed_title, feed_link, entries } = result.data;
        if (entries.length === 0) {
          rssOutput.innerHTML = `<div class="empty-placeholder"><p>RSS Feed không có bài viết nào.</p></div>`;
          return;
        }

        rssOutput.innerHTML = entries.map((item, idx) => `
          <div class="topic-card rss-article-card" data-index="${idx}">
            <div class="card-header">
              <div class="card-title-area">
                <span class="node-tag">📡 ${feed_title}</span>
                <h3 class="card-title">${item.title}</h3>
              </div>
            </div>
            <p style="font-size: 13px; color: var(--text-secondary); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">
              ${item.summary ? item.summary.replace(/<[^>]*>/g, '') : 'Không có tóm tắt'}
            </p>
            <div class="card-footer">
              <span>🗓️ ${item.published || 'Vừa cập nhật'}</span>
              <span style="color: var(--accent-color); font-weight: 600;">📖 Đọc bằng Jina Web</span>
            </div>
          </div>
        `).join('');

        document.querySelectorAll('.rss-article-card').forEach(card => {
          card.addEventListener('click', () => {
            const idx = card.dataset.index;
            const item = entries[idx];
            if (item) openRssArticleModal(item);
          });
        });
      } else {
        rssOutput.innerHTML = `<div class="empty-placeholder"><p style="color:var(--danger-color);">${result.error || 'Không thể đọc RSS Feed'}</p></div>`;
      }
    } catch (err) {
      rssOutput.innerHTML = `<div class="empty-placeholder"><p style="color:var(--danger-color);">Lỗi kết nối RSS Reader API (${err.message})</p></div>`;
    }
  }

  btnFetchRss.addEventListener('click', () => loadRssFeed(rssUrlInput.value.trim()));


  // --- MULTI-PLATFORM QUERY & SEARCH ---
  const queryPlatform = document.getElementById('query-platform');
  const queryType = document.getElementById('query-type');
  const queryInput = document.getElementById('query-input');
  const btnRunQuery = document.getElementById('btn-run-query');
  const queryOutput = document.getElementById('query-output-container');

  btnRunQuery.addEventListener('click', async () => {
    const platform = queryPlatform.value;
    const type = queryType.value;
    const q = queryInput.value.trim();

    if (!q) return alert('Vui lòng nhập từ khóa hoặc URL!');

    queryOutput.className = 'output-container';
    queryOutput.innerHTML = '<div style="text-align:center; padding: 40px;"><p class="placeholder-icon">🚀</p><p>Đang gửi truy vấn tới Agent Reach backend...</p></div>';

    try {
      const res = await fetch('/api/platform/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, type, query: q, url: q })
      });
      const data = await res.json();

      if (data.success) {
        let contentHtml = '';
        if (data.content) {
          contentHtml = `<div class="markdown-body">${marked.parse(data.content)}</div>`;
        } else if (data.rawOutput) {
          contentHtml = `<pre class="terminal-output">${data.rawOutput}</pre>`;
        } else if (data.result) {
          contentHtml = `<pre class="terminal-output">${JSON.stringify(data.result, null, 2)}</pre>`;
        } else {
          contentHtml = `<p>Đã thực thi thành công.</p>`;
        }

        queryOutput.innerHTML = `
          <div style="padding-bottom: 12px; margin-bottom: 12px; border-bottom: 1px solid var(--border-color);">
            <span class="node-tag">✅ ${platform.toUpperCase()} (${type.toUpperCase()})</span>
          </div>
          ${contentHtml}
        `;
      } else {
        queryOutput.innerHTML = `<div class="empty-placeholder"><p style="color:var(--danger-color);">Lỗi thực thi: ${data.error}</p></div>`;
      }
    } catch (err) {
      queryOutput.innerHTML = `<div class="empty-placeholder"><p style="color:var(--danger-color);">Lỗi truy vấn (${err.message})</p></div>`;
    }
  });

  // --- COOKIE & CREDENTIALS MANAGER ---
  const alertBox = document.getElementById('config-result-alert');

  function showAlert(msg, isSuccess = true) {
    alertBox.className = `config-alert ${isSuccess ? 'success' : 'error'}`;
    alertBox.textContent = msg;
    alertBox.classList.remove('hidden');
    setTimeout(() => alertBox.classList.add('hidden'), 5000);
  }

  async function saveConfig(key, value) {
    if (!value) return alert('Vui lòng nhập giá trị cấu hình!');
    try {
      const res = await fetch('/api/config/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value })
      });
      const data = await res.json();
      if (data.success) {
        showAlert(`✅ ${data.message}`);
        fetchStatus(); // Auto refresh Doctor status
      } else {
        showAlert(`❌ ${data.error}`, false);
      }
    } catch (err) {
      showAlert(`❌ Lỗi lưu cấu hình: ${err.message}`, false);
    }
  }

  document.getElementById('btn-save-twitter')?.addEventListener('click', () => {
    saveConfig('twitter-cookies', document.getElementById('config-twitter-input').value.trim());
  });

  document.getElementById('btn-save-xhs')?.addEventListener('click', () => {
    saveConfig('xhs-cookies', document.getElementById('config-xhs-input').value.trim());
  });

  document.getElementById('btn-save-exa')?.addEventListener('click', () => {
    saveConfig('groq-key', document.getElementById('config-exa-input').value.trim());
  });

  document.getElementById('btn-save-proxy')?.addEventListener('click', () => {
    saveConfig('proxy', document.getElementById('config-proxy-input').value.trim());
  });

  document.getElementById('btn-extract-browser')?.addEventListener('click', async () => {
    const browser = document.getElementById('browser-name').value;
    const platform = document.getElementById('browser-platform').value;

    showAlert(`⏳ Đang trích xuất Cookie từ ${browser} cho ${platform}...`);

    try {
      const res = await fetch('/api/config/browser', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ browser, platform })
      });
      const data = await res.json();
      if (data.success) {
        showAlert(`✅ ${data.message}`);
        fetchStatus();
      } else {
        showAlert(`❌ ${data.error}`, false);
      }
    } catch (err) {
      showAlert(`❌ Lỗi trích xuất Cookie: ${err.message}`, false);
    }
  });

  // --- INTERACTIVE CLI CONSOLE RUNNER ---
  const cliCmdInput = document.getElementById('cli-cmd-input');
  const btnRunCli = document.getElementById('btn-run-cli');
  const cliOutput = document.getElementById('cli-terminal-output');

  async function runCliCommand(command) {
    if (!command) return alert('Vui lòng nhập lệnh!');

    cliOutput.textContent = `⚡ Agent Reach đang chạy: agent-reach ${command} ...\n\nVui lòng chờ...`;

    try {
      const res = await fetch('/api/cli/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command })
      });
      const data = await res.json();

      if (data.output) {
        cliOutput.textContent = data.output;
      } else if (data.error) {
        cliOutput.textContent = `Lỗi: ${data.error}`;
      } else {
        cliOutput.textContent = 'Hoàn tất lệnh nhưng không có output.';
      }

      // Auto update Doctor status if command was doctor or install
      if (command.includes('doctor') || command.includes('install') || command.includes('configure')) {
        fetchStatus();
      }
    } catch (err) {
      cliOutput.textContent = `Lỗi kết nối CLI Server: ${err.message}`;
    }
  }

  btnRunCli.addEventListener('click', () => runCliCommand(cliCmdInput.value.trim()));

  document.querySelectorAll('.cli-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.cmd;
      cliCmdInput.value = cmd;
      runCliCommand(cmd);
    });
  });

  // INITIAL LOAD
  fetchStatus();
  loadV2exTopics('hot');
  searchGithub('agent');
});

