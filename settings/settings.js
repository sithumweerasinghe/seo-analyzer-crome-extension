// settings/settings.js

function toggleVis(inputId) {
  const input = document.getElementById(inputId);
  if (input) input.type = input.type === 'password' ? 'text' : 'password';
}

async function loadSettings() {
  const { settings = {} } = await chrome.storage.local.get('settings');
  if (settings.googleApiKey) document.getElementById('google-key').value = settings.googleApiKey;
  if (settings.openPageRankKey) document.getElementById('opr-key').value = settings.openPageRankKey;
  if (settings.scanOnLoad) document.getElementById('pref-scanload').checked = settings.scanOnLoad;
  if (settings.badgeMode !== undefined) document.getElementById('pref-badge').checked = settings.badgeMode === 'score';
}

async function saveSettings() {
  const settings = {
    googleApiKey: document.getElementById('google-key').value.trim(),
    openPageRankKey: document.getElementById('opr-key').value.trim(),
    scanOnLoad: document.getElementById('pref-scanload').checked,
    badgeMode: document.getElementById('pref-badge').checked ? 'score' : 'icon',
  };
  await chrome.storage.local.set({ settings });
  const msg = document.getElementById('save-msg');
  msg.style.display = 'block';
  setTimeout(() => msg.style.display = 'none', 3000);
}

document.getElementById('save-btn')?.addEventListener('click', saveSettings);

// Wire up toggle buttons — no inline onclick (CSP requires no inline handlers)
document.getElementById('toggle-google-key')?.addEventListener('click', () => toggleVis('google-key'));
document.getElementById('toggle-opr-key')?.addEventListener('click', () => toggleVis('opr-key'));

loadSettings().catch(console.error);
