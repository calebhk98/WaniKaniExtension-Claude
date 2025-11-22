// Popup JavaScript

document.addEventListener('DOMContentLoaded', async () => {
  await loadStatus();
});

async function loadStatus() {
  const content = document.getElementById('content');

  try {
    // Get settings
    const settings = await chrome.storage.sync.get(['apiKey', 'exemptionEnabled', 'exemptionReviewCount', 'exemptionTimeWindow']);

    if (!settings.apiKey) {
      content.innerHTML = `
        <div class="error">
          <p>❌ No API key configured</p>
        </div>
        <div class="actions">
          <button class="btn btn-primary" id="open-settings">Open Settings</button>
        </div>
      `;

      document.getElementById('open-settings').addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
      });
      return;
    }

    // Get current status
    const response = await chrome.runtime.sendMessage({ action: 'getStatus' });
    const cachedStatus = response || await chrome.storage.local.get('cachedStatus').then(r => r.cachedStatus);

    if (!cachedStatus) {
      // Trigger a refresh
      await chrome.runtime.sendMessage({ action: 'refreshStatus' });

      content.innerHTML = `
        <div class="loading">Fetching status from WaniKani...</div>
      `;

      // Reload after a delay
      setTimeout(loadStatus, 2000);
      return;
    }

    // Get recent reviews count if exemption is enabled
    let recentReviewsHtml = '';
    if (settings.exemptionEnabled) {
      const recentCount = await getRecentReviewsCount(settings.exemptionTimeWindow);
      const threshold = settings.exemptionReviewCount;

      recentReviewsHtml = `
        <div class="recent-reviews">
          <div class="stat-label">Recent Reviews</div>
          <div class="recent-reviews-count">${recentCount} / ${threshold}</div>
          <div style="font-size: 0.85em; opacity: 0.9;">in last ${settings.exemptionTimeWindow} minutes</div>
        </div>
      `;
    }

    // Render status
    const blocking = cachedStatus.shouldBlock;
    const lastUpdated = cachedStatus.lastChecked
      ? new Date(cachedStatus.lastChecked).toLocaleTimeString()
      : 'Never';

    content.innerHTML = `
      <div class="status-indicator ${blocking ? 'blocking' : 'clear'}">
        <div class="status-text">
          ${blocking ? '🚫 Blocking Active' : '✅ All Clear'}
        </div>
      </div>

      <div class="stats">
        <div class="stat-item">
          <span class="stat-label">Reviews</span>
          <span class="stat-value">${cachedStatus.reviewsAvailable || 0}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Lessons</span>
          <span class="stat-value">${cachedStatus.lessonsAvailable || 0}</span>
        </div>
      </div>

      ${recentReviewsHtml}

      <div class="actions">
        <a href="https://www.wanikani.com/dashboard" target="_blank" class="btn btn-primary">
          Go to WaniKani
        </a>
        <button class="btn btn-secondary" id="refresh-btn">Refresh Status</button>
        <button class="btn btn-secondary" id="settings-btn">Settings</button>
      </div>

      <div class="last-updated">
        Last updated: ${lastUpdated}
      </div>
    `;

    // Add event listeners
    document.getElementById('refresh-btn').addEventListener('click', async () => {
      content.innerHTML = '<div class="loading">Refreshing...</div>';
      await chrome.runtime.sendMessage({ action: 'refreshStatus' });
      setTimeout(loadStatus, 1000);
    });

    document.getElementById('settings-btn').addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });

  } catch (error) {
    console.error('Error loading status:', error);
    content.innerHTML = `
      <div class="error">
        <p>❌ Error loading status</p>
        <p style="font-size: 0.85em; margin-top: 5px;">${error.message}</p>
      </div>
      <div class="actions">
        <button class="btn btn-primary" id="retry-btn">Retry</button>
      </div>
    `;

    document.getElementById('retry-btn').addEventListener('click', loadStatus);
  }
}

async function getRecentReviewsCount(timeWindowMinutes) {
  const result = await chrome.storage.local.get('reviewHistory');
  const history = result.reviewHistory || [];
  const cutoff = Date.now() - (timeWindowMinutes * 60 * 1000);

  return history.filter(timestamp => timestamp > cutoff).length;
}
