// Options page JavaScript

let whitelist = [];

// Load settings when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  setupEventListeners();
});

async function loadSettings() {
  const settings = await chrome.storage.sync.get([
    'apiKey',
    'blockOnReviews',
    'blockOnLessons',
    'minReviews',
    'maxReviews',
    'minLessons',
    'maxLessons',
    'whitelist',
    'exemptionEnabled',
    'exemptionReviewCount',
    'exemptionTimeWindow'
  ]);

  // Populate form fields
  document.getElementById('api-key').value = settings.apiKey || '';
  document.getElementById('block-on-reviews').checked = settings.blockOnReviews !== false;
  document.getElementById('block-on-lessons').checked = settings.blockOnLessons || false;
  document.getElementById('min-reviews').value = settings.minReviews || 0;
  document.getElementById('max-reviews').value = settings.maxReviews || 0;
  document.getElementById('min-lessons').value = settings.minLessons || 0;
  document.getElementById('max-lessons').value = settings.maxLessons || 0;
  document.getElementById('exemption-enabled').checked = settings.exemptionEnabled || false;
  document.getElementById('exemption-count').value = settings.exemptionReviewCount || 10;
  document.getElementById('exemption-time').value = settings.exemptionTimeWindow || 60;

  whitelist = settings.whitelist || [];
  renderWhitelist();
}

function renderWhitelist() {
  const container = document.getElementById('whitelist-container');
  container.innerHTML = '';

  if (whitelist.length === 0) {
    container.innerHTML = '<p class="help-text">No whitelisted websites yet. Add one below.</p>';
    return;
  }

  whitelist.forEach((domain, index) => {
    const item = document.createElement('div');
    item.className = 'whitelist-item';
    item.innerHTML = `
      <span>${domain}</span>
      <button data-index="${index}">Remove</button>
    `;
    container.appendChild(item);
  });

  // Add event listeners to remove buttons
  container.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.target.dataset.index);
      whitelist.splice(index, 1);
      renderWhitelist();
    });
  });
}

function setupEventListeners() {
  // Save button
  document.getElementById('save-btn').addEventListener('click', saveSettings);

  // Test API button
  document.getElementById('test-api-btn').addEventListener('click', testApiConnection);

  // Add whitelist button
  document.getElementById('add-whitelist-btn').addEventListener('click', () => {
    const input = document.getElementById('new-whitelist-domain');
    const domain = input.value.trim();

    if (domain) {
      if (!whitelist.includes(domain)) {
        whitelist.push(domain);
        renderWhitelist();
        input.value = '';
      } else {
        showStatus('Domain already in whitelist', 'error');
      }
    }
  });

  // Add whitelist on Enter key
  document.getElementById('new-whitelist-domain').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      document.getElementById('add-whitelist-btn').click();
    }
  });
}

async function saveSettings() {
  const settings = {
    apiKey: document.getElementById('api-key').value.trim(),
    blockOnReviews: document.getElementById('block-on-reviews').checked,
    blockOnLessons: document.getElementById('block-on-lessons').checked,
    minReviews: parseInt(document.getElementById('min-reviews').value) || 0,
    maxReviews: parseInt(document.getElementById('max-reviews').value) || null,
    minLessons: parseInt(document.getElementById('min-lessons').value) || 0,
    maxLessons: parseInt(document.getElementById('max-lessons').value) || null,
    whitelist: whitelist,
    exemptionEnabled: document.getElementById('exemption-enabled').checked,
    exemptionReviewCount: parseInt(document.getElementById('exemption-count').value) || 10,
    exemptionTimeWindow: parseInt(document.getElementById('exemption-time').value) || 60
  };

  // Validate
  if (!settings.apiKey) {
    showStatus('Please enter your WaniKani API key', 'error');
    return;
  }

  // Save to storage
  await chrome.storage.sync.set(settings);

  // Trigger a status update in the background
  chrome.runtime.sendMessage({ action: 'refreshStatus' });

  showStatus('Settings saved successfully!', 'success');
}

async function testApiConnection() {
  const apiKey = document.getElementById('api-key').value.trim();

  if (!apiKey) {
    showStatus('Please enter your API key first', 'error');
    return;
  }

  showStatus('Testing API connection...', 'success');

  try {
    const response = await fetch('https://api.wanikani.com/v2/user', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Wanikani-Revision': '20170710'
      }
    });

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    const data = await response.json();
    const username = data.data.username;

    showStatus(`✓ Connected successfully! Hello, ${username}!`, 'success');

  } catch (error) {
    showStatus(`✗ Connection failed: ${error.message}`, 'error');
  }
}

function showStatus(message, type) {
  const statusEl = document.getElementById('status-message');
  statusEl.textContent = message;
  statusEl.className = `status-message ${type}`;
  statusEl.style.display = 'block';

  // Hide after 5 seconds
  setTimeout(() => {
    statusEl.style.display = 'none';
  }, 5000);
}
