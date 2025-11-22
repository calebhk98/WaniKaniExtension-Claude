// Background service worker for WaniKani Review Blocker

const WANIKANI_API_BASE = 'https://api.wanikani.com/v2';
const CHECK_INTERVAL = 5 * 60 * 1000; // Check every 5 minutes
const WANIKANI_DOMAINS = ['wanikani.com', 'www.wanikani.com'];

let cachedStatus = {
  reviewsAvailable: 0,
  lessonsAvailable: 0,
  lastChecked: null,
  shouldBlock: false,
  recentReviewsCount: 0
};

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'checkBlockStatus') {
    handleBlockStatusCheck(request.url).then(sendResponse);
    return true; // Will respond asynchronously
  } else if (request.action === 'grantTemporaryAccess') {
    grantTemporaryAccess(request.domain);
    sendResponse({ success: true });
  } else if (request.action === 'getStatus') {
    sendResponse(cachedStatus);
  } else if (request.action === 'refreshStatus') {
    updateWaniKaniStatus().then(() => sendResponse(cachedStatus));
    return true;
  } else if (request.action === 'reviewCompleted') {
    handleReviewCompleted();
    sendResponse({ success: true });
  }
});

// Check WaniKani status on startup
chrome.runtime.onStartup.addListener(() => {
  updateWaniKaniStatus();
});

// Check WaniKani status when extension is installed
chrome.runtime.onInstalled.addListener(() => {
  updateWaniKaniStatus();

  // Set up periodic checking
  chrome.alarms.create('updateWaniKani', { periodInMinutes: 5 });
});

// Handle alarms
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'updateWaniKani') {
    updateWaniKaniStatus();
  }
});

async function handleBlockStatusCheck(url) {
  const settings = await getSettings();

  if (!settings.apiKey) {
    return { shouldBlock: false, reason: 'no_api_key' };
  }

  const domain = new URL(url).hostname;

  // Never block WaniKani itself
  if (WANIKANI_DOMAINS.some(d => domain.includes(d))) {
    return { shouldBlock: false, reason: 'wanikani_domain' };
  }

  // Check whitelist
  if (isWhitelisted(domain, settings.whitelist)) {
    return { shouldBlock: false, reason: 'whitelisted' };
  }

  // Check if has temporary access
  const tempAccess = await getTemporaryAccess();
  if (tempAccess[domain] && tempAccess[domain] > Date.now()) {
    return { shouldBlock: false, reason: 'temporary_access' };
  }

  // Update status if cache is old
  if (!cachedStatus.lastChecked || Date.now() - cachedStatus.lastChecked > CHECK_INTERVAL) {
    await updateWaniKaniStatus();
  }

  // Check recent reviews exemption
  if (settings.exemptionEnabled) {
    const recentCount = await getRecentReviewsCount(settings.exemptionTimeWindow);
    if (recentCount >= settings.exemptionReviewCount) {
      return {
        shouldBlock: false,
        reason: 'recent_reviews_exemption',
        recentReviewsCount: recentCount
      };
    }
  }

  // Determine if should block based on settings
  const shouldBlock = shouldBlockBasedOnSettings(cachedStatus, settings);

  return {
    shouldBlock,
    reviewsAvailable: cachedStatus.reviewsAvailable,
    lessonsAvailable: cachedStatus.lessonsAvailable,
    reason: shouldBlock ? 'reviews_needed' : 'threshold_met'
  };
}

function shouldBlockBasedOnSettings(status, settings) {
  // Check reviews
  if (settings.blockOnReviews) {
    if (settings.minReviews && status.reviewsAvailable < settings.minReviews) {
      return false; // Not enough reviews to warrant blocking
    }
    if (settings.maxReviews && status.reviewsAvailable >= settings.maxReviews) {
      return true; // Too many reviews, must do them
    }
    if (status.reviewsAvailable > 0 && !settings.minReviews) {
      return true; // Any reviews available = block
    }
  }

  // Check lessons
  if (settings.blockOnLessons) {
    if (settings.minLessons && status.lessonsAvailable < settings.minLessons) {
      return false;
    }
    if (settings.maxLessons && status.lessonsAvailable >= settings.maxLessons) {
      return true;
    }
    if (status.lessonsAvailable > 0 && !settings.minLessons) {
      return true;
    }
  }

  return false;
}

async function updateWaniKaniStatus() {
  const settings = await getSettings();

  if (!settings.apiKey) {
    return;
  }

  try {
    // Fetch summary data
    const response = await fetch(`${WANIKANI_API_BASE}/summary`, {
      headers: {
        'Authorization': `Bearer ${settings.apiKey}`,
        'Wanikani-Revision': '20170710'
      }
    });

    if (!response.ok) {
      console.error('Failed to fetch WaniKani data:', response.status);
      return;
    }

    const data = await response.json();

    // Count available reviews and lessons
    const now = new Date();
    let reviewsAvailable = 0;

    data.data.reviews.forEach(review => {
      const availableAt = new Date(review.available_at);
      if (availableAt <= now) {
        reviewsAvailable += review.subject_ids.length;
      }
    });

    const lessonsAvailable = data.data.lessons[0]?.subject_ids.length || 0;

    cachedStatus = {
      reviewsAvailable,
      lessonsAvailable,
      lastChecked: Date.now(),
      shouldBlock: shouldBlockBasedOnSettings({ reviewsAvailable, lessonsAvailable }, settings)
    };

    // Store in storage for popup
    await chrome.storage.local.set({ cachedStatus });

  } catch (error) {
    console.error('Error updating WaniKani status:', error);
  }
}

async function getSettings() {
  const defaults = {
    apiKey: '',
    blockOnReviews: true,
    blockOnLessons: false,
    minReviews: 0,
    maxReviews: null,
    minLessons: 0,
    maxLessons: null,
    whitelist: [],
    exemptionEnabled: false,
    exemptionReviewCount: 10,
    exemptionTimeWindow: 60 // minutes
  };

  const stored = await chrome.storage.sync.get(defaults);
  return { ...defaults, ...stored };
}

function isWhitelisted(domain, whitelist) {
  if (!whitelist || whitelist.length === 0) return false;

  return whitelist.some(pattern => {
    // Support wildcards
    const regexPattern = pattern
      .replace(/\./g, '\\.')
      .replace(/\*/g, '.*');
    const regex = new RegExp(`^${regexPattern}$`);
    return regex.test(domain);
  });
}

async function grantTemporaryAccess(domain) {
  const tempAccess = await getTemporaryAccess();

  // Grant access for single page load (expires in 1 minute)
  tempAccess[domain] = Date.now() + (60 * 1000);

  await chrome.storage.local.set({ temporaryAccess: tempAccess });
}

async function getTemporaryAccess() {
  const result = await chrome.storage.local.get('temporaryAccess');
  return result.temporaryAccess || {};
}

async function handleReviewCompleted() {
  // Record that a review was completed
  const history = await getReviewHistory();
  history.push(Date.now());

  // Keep only last 100 reviews
  if (history.length > 100) {
    history.shift();
  }

  await chrome.storage.local.set({ reviewHistory: history });

  // Update status
  await updateWaniKaniStatus();
}

async function getReviewHistory() {
  const result = await chrome.storage.local.get('reviewHistory');
  return result.reviewHistory || [];
}

async function getRecentReviewsCount(timeWindowMinutes) {
  const history = await getReviewHistory();
  const cutoff = Date.now() - (timeWindowMinutes * 60 * 1000);

  return history.filter(timestamp => timestamp > cutoff).length;
}
