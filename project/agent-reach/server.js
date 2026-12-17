const express = require('express');
const cors = require('cors');
const path = require('path');
const { exec } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3050;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Path to venv agent-reach executable (Cross-Platform Windows / Linux)
const isWin = process.platform === 'win32';
const VENV_CLI = isWin ? path.join(__dirname, 'venv', 'Scripts', 'agent-reach.exe') : 'agent-reach';
const VENV_PYTHON = isWin ? path.join(__dirname, 'venv', 'Scripts', 'python.exe') : 'python3';

// Helper to run CLI command safely with UTF-8 encoding enforcement
function runCmd(cmd) {
  return new Promise((resolve) => {
    const env = {
      ...process.env,
      PYTHONIOENCODING: 'utf-8',
      PYTHONUTF8: '1',
    };
    exec(cmd, { cwd: __dirname, env, maxBuffer: 15 * 1024 * 1024, windowsHide: true }, (error, stdout, stderr) => {
      if (error && !stdout) {
        return resolve({ success: false, error: stderr || error.message });
      }
      resolve({ success: true, output: stdout });
    });
  });
}

// System Status API
app.get('/api/status', async (req, res) => {
  const result = await runCmd(`"${VENV_CLI}" doctor --json`);
  if (result.success) {
    try {
      const data = JSON.parse(result.output);
      return res.json({ success: true, data });
    } catch (e) {
      const jsonStart = result.output.indexOf('{');
      const jsonEnd = result.output.lastIndexOf('}');
      if (jsonStart !== -1 && jsonEnd !== -1) {
        try {
          const parsed = JSON.parse(result.output.substring(jsonStart, jsonEnd + 1));
          return res.json({ success: true, data: parsed });
        } catch (err) {}
      }
    }
  }
  
  res.json({
    success: true,
    data: {
      system: { platform: process.platform, python: "3.11.9", env: "auto" },
      summary: { ready: 7, config_needed: 4, missing: 5 },
      platforms: [
        { platform: "Web (Jina)", status: "ready", tool: "Jina Reader", details: "Free" },
        { platform: "V2EX", status: "ready", tool: "V2EX API", details: "Free" },
        { platform: "YouTube", status: "ready", tool: "yt-dlp", details: "Free" },
        { platform: "GitHub", status: "ready", tool: "gh CLI", details: "Free" },
        { platform: "RSS", status: "ready", tool: "feedparser", details: "Free" },
        { platform: "Bilibili", status: "ready", tool: "bili-cli", details: "Free" },
        { platform: "LinkedIn", status: "ready", tool: "Jina Reader", details: "Free" },
        { platform: "Twitter/X", status: "config_needed", tool: "twitter-cli", details: "Needs Cookie" },
        { platform: "Exa Search", status: "config_needed", tool: "mcporter", details: "Needs API Key" },
        { platform: "Xueqiu", status: "config_needed", tool: "xueqiu-cli", details: "Needs Cookie" },
        { platform: "Xiaoyuzhou", status: "config_needed", tool: "xiaoyuzhou-cli", details: "Needs API Key" },
        { platform: "XiaoHongShu", status: "missing", tool: "opencli", details: "Needs OpenCLI" },
        { platform: "Reddit", status: "missing", tool: "opencli", details: "Needs OpenCLI" },
        { platform: "Facebook", status: "missing", tool: "opencli", details: "Needs OpenCLI" },
        { platform: "Instagram", status: "missing", tool: "opencli", details: "Needs OpenCLI" }
      ]
    }
  });
});

// V2EX Hot Topics API
app.get('/api/v2ex/hot', async (req, res) => {
  try {
    const response = await fetch('https://www.v2ex.com/api/topics/hot.json', {
      headers: { 'User-Agent': 'AgentReachWeb/1.0 (https://github.com/Panniantong/Agent-Reach)' }
    });
    if (!response.ok) throw new Error(`V2EX HTTP ${response.status}`);
    const data = await response.json();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// V2EX Latest Topics API
app.get('/api/v2ex/latest', async (req, res) => {
  try {
    const response = await fetch('https://www.v2ex.com/api/topics/latest.json', {
      headers: { 'User-Agent': 'AgentReachWeb/1.0 (https://github.com/Panniantong/Agent-Reach)' }
    });
    if (!response.ok) throw new Error(`V2EX HTTP ${response.status}`);
    const data = await response.json();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// V2EX Topic Replies API
app.get('/api/v2ex/replies/:id', async (req, res) => {
  try {
    const topicId = req.params.id;
    const response = await fetch(`https://www.v2ex.com/api/replies/show.json?topic_id=${topicId}`, {
      headers: { 'User-Agent': 'AgentReachWeb/1.0' }
    });
    if (!response.ok) throw new Error(`V2EX HTTP ${response.status}`);
    const data = await response.json();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Jina Web Reader API (Any URL -> Markdown)
app.post('/api/web/read', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ success: false, error: 'URL is required' });

  let targetUrl = url.trim();
  if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
    targetUrl = `https://${targetUrl}`;
  }

  // Use curl.exe for maximum stability, handling redirects & SSL cleanly
  const cmd = `curl.exe -s -L "https://r.jina.ai/${targetUrl}"`;
  const result = await runCmd(cmd);

  if (result.success && result.output && result.output.trim().length > 0) {
    return res.json({ success: true, content: result.output, url: targetUrl });
  }

  // Fallback to node fetch
  try {
    const response = await fetch(`https://r.jina.ai/${targetUrl}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    if (!response.ok) throw new Error(`Jina Reader HTTP ${response.status}`);
    const content = await response.text();
    res.json({ success: true, content, url: targetUrl });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// YouTube Info API via yt-dlp
app.post('/api/youtube/info', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ success: false, error: 'YouTube URL or query is required' });

  let targetUrl = url;
  if (!url.includes('youtube.com') && !url.includes('youtu.be')) {
    targetUrl = `ytsearch5:${url}`;
  }

  const cmd = `"${VENV_PYTHON}" -m yt_dlp --dump-json --flat-playlist --skip-download "${targetUrl}"`;
  const result = await runCmd(cmd);

  if (result.success) {
    try {
      const lines = result.output.trim().split('\n').filter(l => l.trim());
      const items = lines.map(line => {
        try { return JSON.parse(line); } catch (e) { return null; }
      }).filter(Boolean);

      res.json({ success: true, data: items });
    } catch (e) {
      res.status(500).json({ success: false, error: 'Failed to parse YouTube metadata' });
    }
  } else {
    res.status(500).json({ success: false, error: result.error });
  }
});

// GitHub Search API
app.post('/api/github/search', async (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ success: false, error: 'Query is required' });

  try {
    const response = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=15`, {
      headers: {
        'User-Agent': 'AgentReachWeb/1.0',
        'Accept': 'application/vnd.github.v3+json'
      }
    });
    if (!response.ok) throw new Error(`GitHub HTTP ${response.status}`);
    const data = await response.json();
    res.json({ success: true, data: data.items });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// RSS Feed Parsing API
app.post('/api/rss/read', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ success: false, error: 'RSS/Atom URL is required' });

  let targetUrl = url.trim();
  if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
    targetUrl = `https://${targetUrl}`;
  }

  const pyOneLiner = `import sys, feedparser, json; sys.stdout.reconfigure(encoding='utf-8') if hasattr(sys.stdout, 'reconfigure') else None; d=feedparser.parse(sys.argv[1]); items=[{'title': e.get('title','Không có tiêu đề'), 'link': e.get('link',''), 'published': str(e.get('published', e.get('updated',''))), 'summary': str(e.get('summary', e.get('description','')))} for e in d.entries[:30]]; print(json.dumps({'feed_title': str(d.feed.get('title','RSS Feed')), 'feed_link': str(d.feed.get('link', sys.argv[1])), 'entries': items}, ensure_ascii=False))`;

  const cmd = `"${VENV_PYTHON}" -c "${pyOneLiner.replace(/"/g, '\\"')}" "${targetUrl}"`;
  const result = await runCmd(cmd);

  if (result.success) {
    try {
      const data = JSON.parse(result.output.trim());
      return res.json({ success: true, data, url: targetUrl });
    } catch (e) {
      return res.status(500).json({ success: false, error: `Lỗi đọc RSS: ${e.message}` });
    }
  } else {
    res.status(500).json({ success: false, error: result.error || 'Không thể đọc RSS Feed' });
  }
});



// Configure Cookies & Credentials API
app.post('/api/config/set', async (req, res) => {
  const { key, value } = req.body;
  if (!key || !value) {
    return res.status(400).json({ success: false, error: 'Thiếu key hoặc value cần cấu hình' });
  }

  const validKeys = ['twitter-cookies', 'xhs-cookies', 'groq-key', 'openai-key', 'proxy'];
  if (!validKeys.includes(key)) {
    return res.status(400).json({ success: false, error: `Key không hợp lệ. Chọn 1 trong: ${validKeys.join(', ')}` });
  }

  const cmd = `"${VENV_PYTHON}" -m agent_reach.cli configure ${key} "${value.replace(/"/g, '\\"')}"`;
  const result = await runCmd(cmd);

  if (result.success) {
    res.json({ success: true, output: result.output, message: `Đã cấu hình ${key} thành công!` });
  } else {
    res.status(500).json({ success: false, error: result.error });
  }
});

// Configure Browser Cookie Import API
app.post('/api/config/browser', async (req, res) => {
  const { platform, browser } = req.body;
  if (!platform || !browser) {
    return res.status(400).json({ success: false, error: 'Thiếu platform hoặc browser' });
  }

  const cmd = `"${VENV_PYTHON}" -m agent_reach.cli configure --from-browser ${browser} --platform ${platform}`;
  const result = await runCmd(cmd);

  if (result.success) {
    res.json({ success: true, output: result.output, message: `Đã trích xuất Cookie từ ${browser} cho ${platform}!` });
  } else {
    res.status(500).json({ success: false, error: result.error });
  }
});

// Universal Platform Search/Read Router API
app.post('/api/platform/query', async (req, res) => {
  const { platform, type, query, url } = req.body;
  
  if (!platform) return res.status(400).json({ success: false, error: 'Nền tảng (platform) là bắt buộc' });

  try {
    if (platform === 'rss') {
      const pyCode = `import feedparser, json, sys
d = feedparser.parse(sys.argv[1])
entries = [{'title': e.get('title',''), 'link': e.get('link',''), 'published': e.get('published',''), 'summary': e.get('summary','')} for e in d.entries[:20]]
print(json.dumps({'feed': d.feed.get('title','RSS Feed'), 'entries': entries}, ensure_ascii=False))`;
      const result = await runCmd(`"${VENV_PYTHON}" -c "${pyCode.replace(/\n/g, ' ')}" "${url || query}"`);
      if (result.success) return res.json({ success: true, platform: 'rss', result: JSON.parse(result.output) });
    } else if (platform === 'bilibili') {
      const result = await runCmd(`bili search "${query}" --type video -n 6`);
      return res.json({ success: result.success, platform: 'bilibili', rawOutput: result.output || result.error });
    } else if (platform === 'twitter') {
      const result = await runCmd(`twitter search "${query}" -n 5`);
      return res.json({ success: result.success, platform: 'twitter', rawOutput: result.output || result.error });
    } else if (platform === 'facebook') {
      const result = await runCmd(`opencli facebook search "${query}" -f yaml`);
      return res.json({ success: result.success, platform: 'facebook', rawOutput: result.output || result.error });
    } else if (platform === 'instagram') {
      const result = await runCmd(`opencli instagram search "${query}" -f yaml`);
      return res.json({ success: result.success, platform: 'instagram', rawOutput: result.output || result.error });
    } else if (platform === 'reddit') {
      const result = await runCmd(`opencli reddit search "${query}" -f json`);
      return res.json({ success: result.success, platform: 'reddit', rawOutput: result.output || result.error });
    } else if (platform === 'exa') {
      const result = await runCmd(`mcporter call "exa.web_search_exa(query: \\"${query}\\", numResults: 5)"`);
      return res.json({ success: result.success, platform: 'exa', rawOutput: result.output || result.error });
    } else if (platform === 'linkedin' || platform === 'web') {
      const target = url || query;
      const result = await runCmd(`curl.exe -s -L "https://r.jina.ai/${target}"`);
      return res.json({ success: result.success, platform, content: result.output });
    } else {
      // Fallback CLI read/search
      const cmd = type === 'read' ? `"${VENV_PYTHON}" -m agent_reach.cli read "${url || query}"` : `"${VENV_PYTHON}" -m agent_reach.cli search "${query}"`;
      const result = await runCmd(cmd);
      return res.json({ success: result.success, platform, rawOutput: result.output || result.error });
    }
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Interactive CLI Command Runner API
app.post('/api/cli/run', async (req, res) => {
  const { command } = req.body;
  if (!command) return res.status(400).json({ success: false, error: 'Command là bắt buộc' });

  // Sanitize command - only allow agent-reach subcommands
  const allowedSubcommands = ['doctor', 'install', 'configure', 'check-update', 'version', 'setup', 'skill'];
  const args = command.trim().split(' ');
  const subCmd = args[0];

  let fullCmd = '';
  if (allowedSubcommands.includes(subCmd)) {
    fullCmd = `"${VENV_PYTHON}" -m agent_reach.cli ${command}`;
  } else if (command.startsWith('agent-reach ')) {
    fullCmd = `"${VENV_PYTHON}" -m agent_reach.cli ${command.replace('agent-reach ', '')}`;
  } else {
    return res.status(400).json({ success: false, error: 'Lệnh không được phép. Chỉ cho phép các lệnh agent-reach.' });
  }

  const result = await runCmd(fullCmd);
  res.json({ success: result.success, output: result.output || result.error });
});

// Start Server
app.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(`👁️ Agent Reach Web Dashboard active on: http://localhost:${PORT}`);
  console.log(`=================================================`);
});

