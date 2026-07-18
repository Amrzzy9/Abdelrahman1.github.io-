const CONFIG_KEY = 'portfolio_admin_config';

function getConfig() {
  try { return JSON.parse(localStorage.getItem(CONFIG_KEY)) || {}; }
  catch { return {}; }
}

function setStatus(el, msg, kind) {
  el.textContent = msg;
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function apiBase(cfg) {
  return `https://api.github.com/repos/${cfg.owner}/${cfg.repo}`;
}

async function ghRequest(cfg, path, options = {}) {
  const res = await fetch(`${apiBase(cfg)}${path}`, {
    ...options,
    headers: {
      'Authorization': `token ${cfg.token}`,
      'Accept': 'application/vnd.github+json',
      ...(options.headers || {})
    }
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub API error (${res.status}): ${body.slice(0, 200)}`);
  }
  return res.status === 204 ? null : res.json();
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function getManifest(cfg) {
  try {
    const data = await ghRequest(cfg, `/contents/data/images.json?ref=${cfg.branch}`);
    const json = JSON.parse(decodeURIComponent(escape(atob(data.content))));
    return { items: Array.isArray(json) ? json : [], sha: data.sha };
  } catch (e) {
    // manifest may not exist yet
    return { items: [], sha: null };
  }
}

async function putManifest(cfg, items, sha, message) {
  const content = btoa(unescape(encodeURIComponent(JSON.stringify(items, null, 2))));
  const body = { message, content, branch: cfg.branch };
  if (sha) body.sha = sha;
  return ghRequest(cfg, '/contents/data/images.json', { method: 'PUT', body: JSON.stringify(body) });
}

// ---- config panel ----
function loadConfigIntoForm() {
  const cfg = getConfig();
  if (cfg.owner) document.getElementById('owner').value = cfg.owner;
  if (cfg.repo) document.getElementById('repo').value = cfg.repo;
  if (cfg.branch) document.getElementById('branch').value = cfg.branch;
  if (cfg.token) document.getElementById('token').value = cfg.token;
}

document.getElementById('save-config').addEventListener('click', async () => {
  const cfg = {
    owner: document.getElementById('owner').value.trim(),
    repo: document.getElementById('repo').value.trim(),
    branch: document.getElementById('branch').value.trim() || 'main',
    token: document.getElementById('token').value.trim()
  };
  const statusEl = document.getElementById('config-status');
  if (!cfg.owner || !cfg.repo || !cfg.token) {
    setStatus(statusEl, 'Fill in username, repo, and token.', 'err');
    return;
  }
  localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  setStatus(statusEl, 'Checking connection…', 'pending');
  try {
    await ghRequest(cfg, '');
    setStatus(statusEl, 'Connected.', 'ok');
    refreshExisting();
  } catch (e) {
    setStatus(statusEl, e.message, 'err');
  }
});

// ---- file input display ----
document.getElementById('file').addEventListener('change', (e) => {
  const name = e.target.files[0] ? e.target.files[0].name : '';
  document.getElementById('file-name-display').value = name;
});

// ---- upload ----
document.getElementById('upload-btn').addEventListener('click', async () => {
  const cfg = getConfig();
  const statusEl = document.getElementById('upload-status');
  const fileInput = document.getElementById('file');
  const caption = document.getElementById('caption').value.trim();
  const featured = document.getElementById('featured').checked;
  const file = fileInput.files[0];

  if (!cfg.token) { setStatus(statusEl, 'Connect to GitHub first.', 'err'); return; }
  if (!file) { setStatus(statusEl, 'Choose an image file.', 'err'); return; }

  const btn = document.getElementById('upload-btn');
  btn.disabled = true;
  try {
    setStatus(statusEl, 'Uploading image…', 'pending');
    const base64 = await fileToBase64(file);
    const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '-');
    const path = `images/${Date.now()}-${safeName}`;

    await ghRequest(cfg, `/contents/${path}`, {
      method: 'PUT',
      body: JSON.stringify({
        message: `Add image ${safeName}`,
        content: base64,
        branch: cfg.branch
      })
    });

    setStatus(statusEl, 'Updating manifest…', 'pending');
    const { items, sha } = await getManifest(cfg);

    if (featured) items.forEach(i => i.featured = false);

    items.push({
      id: `${Date.now()}`,
      filename: path,
      caption,
      date: new Date().toISOString(),
      featured
    });

    await putManifest(cfg, items, sha, `Add "${caption || safeName}" to portfolio`);

    setStatus(statusEl, 'Uploaded. It may take a minute to appear on the live site.', 'ok');
    document.getElementById('caption').value = '';
    document.getElementById('featured').checked = false;
    fileInput.value = '';
    document.getElementById('file-name-display').value = '';
    refreshExisting();
  } catch (e) {
    setStatus(statusEl, e.message, 'err');
  } finally {
    btn.disabled = false;
  }
});

// ---- existing list + delete ----
async function refreshExisting() {
  const cfg = getConfig();
  const listEl = document.getElementById('existing-list');
  if (!cfg.token) return;
  listEl.innerHTML = '<p class="warn">Loading…</p>';
  try {
    const { items } = await getManifest(cfg);
    if (items.length === 0) {
      listEl.innerHTML = '<p class="warn">No items yet.</p>';
      return;
    }
    listEl.innerHTML = '';
    items.slice().reverse().forEach(item => {
      const row = document.createElement('div');
      row.className = 'existing-item';
      row.innerHTML = `
        <span>${item.caption || '(no caption)'} ${item.featured ? '★' : ''}</span>
        <span class="meta"></span>
      `;
      const delBtn = document.createElement('button');
      delBtn.textContent = 'Delete';
      delBtn.style.fontSize = '0.65rem';
      delBtn.style.padding = '0.3rem 0.6rem';
      delBtn.addEventListener('click', () => deleteItem(item));
      row.querySelector('.meta').appendChild(delBtn);
      listEl.appendChild(row);
    });
  } catch (e) {
    listEl.innerHTML = `<p class="warn">${e.message}</p>`;
  }
}

async function deleteItem(item) {
  const cfg = getConfig();
  if (!confirm(`Delete "${item.caption || item.filename}"? This cannot be undone.`)) return;
  try {
    const fileData = await ghRequest(cfg, `/contents/${item.filename}?ref=${cfg.branch}`);
    await ghRequest(cfg, `/contents/${item.filename}`, {
      method: 'DELETE',
      body: JSON.stringify({ message: `Remove image ${item.filename}`, sha: fileData.sha, branch: cfg.branch })
    });

    const { items, sha } = await getManifest(cfg);
    const updated = items.filter(i => i.id !== item.id);
    await putManifest(cfg, updated, sha, `Remove "${item.caption || item.filename}" from portfolio`);

    refreshExisting();
  } catch (e) {
    alert('Delete failed: ' + e.message);
  }
}

loadConfigIntoForm();
if (getConfig().token) refreshExisting();
