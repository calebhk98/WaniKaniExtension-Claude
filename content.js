// Content script for blocking websites

(async function() {
  const currentUrl = window.location.href;

  // Check if this page should be blocked
  const response = await chrome.runtime.sendMessage({
    action: 'checkBlockStatus',
    url: currentUrl
  });

  if (response.shouldBlock) {
    blockPage(response);
  }
})();

function blockPage(blockInfo) {
  // Stop the page from loading
  document.documentElement.innerHTML = '';

  // Create blocking overlay
  const overlay = document.createElement('div');
  overlay.id = 'wanikani-blocker-overlay';
  overlay.innerHTML = `
    <div class="blocker-container">
      <div class="blocker-header">
        <h1>🦀 WaniKani Review Blocker</h1>
        <p class="blocker-subtitle">Complete your reviews to unlock this website</p>
      </div>

      <div class="blocker-stats">
        <div class="stat-box">
          <div class="stat-number">${blockInfo.reviewsAvailable || 0}</div>
          <div class="stat-label">Reviews Available</div>
        </div>
        <div class="stat-box">
          <div class="stat-number">${blockInfo.lessonsAvailable || 0}</div>
          <div class="stat-label">Lessons Available</div>
        </div>
      </div>

      <div class="blocker-actions">
        <a href="https://www.wanikani.com/dashboard" class="btn btn-primary" target="_blank">
          Go to WaniKani Dashboard
        </a>
        <button id="do-single-review" class="btn btn-secondary">
          Do One Review to Unlock
        </button>
      </div>

      <div class="blocker-footer">
        <p>This website is blocked by WaniKani Review Blocker</p>
        <p class="small-text">Configure settings by clicking the extension icon</p>
      </div>
    </div>
  `;

  // Add styles
  const style = document.createElement('style');
  style.textContent = `
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    #wanikani-blocker-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    }

    .blocker-container {
      background: white;
      border-radius: 20px;
      padding: 40px;
      max-width: 600px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      text-align: center;
    }

    .blocker-header h1 {
      font-size: 2.5em;
      color: #333;
      margin-bottom: 10px;
    }

    .blocker-subtitle {
      font-size: 1.2em;
      color: #666;
      margin-bottom: 30px;
    }

    .blocker-stats {
      display: flex;
      justify-content: center;
      gap: 30px;
      margin: 30px 0;
    }

    .stat-box {
      background: #f8f9fa;
      padding: 20px 40px;
      border-radius: 12px;
      min-width: 150px;
    }

    .stat-number {
      font-size: 3em;
      font-weight: bold;
      color: #667eea;
    }

    .stat-label {
      font-size: 0.9em;
      color: #666;
      margin-top: 5px;
    }

    .blocker-actions {
      display: flex;
      flex-direction: column;
      gap: 15px;
      margin: 30px 0;
    }

    .btn {
      padding: 15px 30px;
      border: none;
      border-radius: 8px;
      font-size: 1.1em;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      display: inline-block;
      transition: all 0.3s ease;
    }

    .btn-primary {
      background: #667eea;
      color: white;
    }

    .btn-primary:hover {
      background: #5568d3;
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
    }

    .btn-secondary {
      background: white;
      color: #667eea;
      border: 2px solid #667eea;
    }

    .btn-secondary:hover {
      background: #f8f9fa;
      transform: translateY(-2px);
    }

    .blocker-footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      color: #999;
    }

    .small-text {
      font-size: 0.85em;
      margin-top: 5px;
    }

    #review-interface-container {
      margin-top: 20px;
      display: none;
    }

    #review-interface-container.active {
      display: block;
    }

    .review-frame {
      width: 100%;
      height: 500px;
      border: 2px solid #667eea;
      border-radius: 12px;
      margin-top: 20px;
    }

    .loading {
      padding: 40px;
      text-align: center;
      color: #667eea;
      font-size: 1.2em;
    }

    .review-item {
      background: white;
      padding: 30px;
      border-radius: 12px;
      margin-top: 20px;
    }

    .review-character {
      font-size: 5em;
      margin: 20px 0;
      color: #333;
    }

    .review-input-group {
      margin: 20px 0;
    }

    .review-input-label {
      display: block;
      font-size: 1.1em;
      color: #666;
      margin-bottom: 10px;
    }

    .review-input {
      width: 100%;
      padding: 15px;
      font-size: 1.2em;
      border: 2px solid #ddd;
      border-radius: 8px;
      text-align: center;
    }

    .review-input:focus {
      outline: none;
      border-color: #667eea;
    }

    .review-input.correct {
      border-color: #4caf50;
      background: #e8f5e9;
    }

    .review-input.incorrect {
      border-color: #f44336;
      background: #ffebee;
    }

    .review-submit {
      margin-top: 20px;
    }

    .success-message {
      background: #4caf50;
      color: white;
      padding: 20px;
      border-radius: 12px;
      margin-top: 20px;
      font-size: 1.2em;
    }
  `;

  document.documentElement.innerHTML = '';
  document.documentElement.appendChild(overlay);
  document.head.appendChild(style);

  // Add event listener for single review button
  const singleReviewBtn = document.getElementById('do-single-review');
  if (singleReviewBtn) {
    singleReviewBtn.addEventListener('click', () => {
      startSingleReview();
    });
  }
}

async function startSingleReview() {
  const container = document.querySelector('.blocker-container');

  // Show loading state
  container.innerHTML = `
    <div class="blocker-header">
      <h1>🦀 Loading Review...</h1>
    </div>
    <div class="loading">Fetching a review item from WaniKani...</div>
  `;

  try {
    // Get a random review item
    const reviewItem = await fetchRandomReviewItem();

    if (!reviewItem) {
      container.innerHTML = `
        <div class="blocker-header">
          <h1>❌ No Reviews Available</h1>
          <p class="blocker-subtitle">Go to WaniKani to complete your lessons first</p>
        </div>
        <div class="blocker-actions">
          <a href="https://www.wanikani.com/dashboard" class="btn btn-primary" target="_blank">
            Go to WaniKani Dashboard
          </a>
        </div>
      `;
      return;
    }

    // Display review interface
    displayReviewInterface(reviewItem);

  } catch (error) {
    console.error('Error loading review:', error);
    container.innerHTML = `
      <div class="blocker-header">
        <h1>❌ Error</h1>
        <p class="blocker-subtitle">Failed to load review. Please check your API key in settings.</p>
      </div>
      <div class="blocker-actions">
        <button onclick="location.reload()" class="btn btn-secondary">Try Again</button>
      </div>
    `;
  }
}

async function fetchRandomReviewItem() {
  // Get settings to access API key
  const result = await chrome.storage.sync.get(['apiKey']);
  const apiKey = result.apiKey;

  if (!apiKey) {
    throw new Error('No API key configured');
  }

  // Fetch assignments that are available for review
  const response = await fetch('https://api.wanikani.com/v2/assignments?immediately_available_for_review', {
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Wanikani-Revision': '20170710'
    }
  });

  if (!response.ok) {
    throw new Error('Failed to fetch assignments');
  }

  const assignments = await response.json();

  if (!assignments.data || assignments.data.length === 0) {
    return null;
  }

  // Pick a random assignment
  const randomAssignment = assignments.data[Math.floor(Math.random() * assignments.data.length)];

  // Fetch the subject details
  const subjectResponse = await fetch(`https://api.wanikani.com/v2/subjects/${randomAssignment.data.subject_id}`, {
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Wanikani-Revision': '20170710'
    }
  });

  const subject = await subjectResponse.json();

  return {
    assignment: randomAssignment,
    subject: subject.data
  };
}

function displayReviewInterface(reviewItem) {
  const container = document.querySelector('.blocker-container');
  const subject = reviewItem.subject;

  const character = subject.characters || subject.slug;
  const meaningMeanings = subject.meanings.filter(m => m.primary).map(m => m.meaning);
  const readingReadings = subject.readings ? subject.readings.filter(r => r.primary).map(r => r.reading) : [];

  let meaningCorrect = false;
  let readingCorrect = subject.object === 'radical'; // Radicals don't have readings

  container.innerHTML = `
    <div class="blocker-header">
      <h1>Complete This Review</h1>
      <p class="blocker-subtitle">Get it right to unlock the website</p>
    </div>

    <div class="review-item">
      <div class="review-character">${character}</div>

      <div class="review-input-group">
        <label class="review-input-label">Meaning</label>
        <input type="text" id="meaning-input" class="review-input" placeholder="Enter meaning" autocomplete="off">
        <div id="meaning-feedback" style="margin-top: 10px; display: none;"></div>
      </div>

      ${subject.object !== 'radical' ? `
        <div class="review-input-group">
          <label class="review-input-label">Reading</label>
          <input type="text" id="reading-input" class="review-input" placeholder="Enter reading" autocomplete="off">
          <div id="reading-feedback" style="margin-top: 10px; display: none;"></div>
        </div>
      ` : ''}

      <button id="check-answer" class="btn btn-primary review-submit">Check Answer</button>
    </div>
  `;

  const meaningInput = document.getElementById('meaning-input');
  const readingInput = document.getElementById('reading-input');
  const checkBtn = document.getElementById('check-answer');

  // Focus on meaning input
  meaningInput.focus();

  // Handle Enter key
  meaningInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      if (subject.object === 'radical') {
        checkBtn.click();
      } else {
        readingInput?.focus();
      }
    }
  });

  readingInput?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      checkBtn.click();
    }
  });

  checkBtn.addEventListener('click', () => {
    // Check meaning
    const meaningValue = meaningInput.value.trim().toLowerCase();
    const meaningMatch = meaningMeanings.some(m => m.toLowerCase() === meaningValue);

    const meaningFeedback = document.getElementById('meaning-feedback');

    if (meaningMatch) {
      meaningInput.classList.add('correct');
      meaningInput.classList.remove('incorrect');
      meaningFeedback.textContent = '✓ Correct!';
      meaningFeedback.style.color = '#4caf50';
      meaningFeedback.style.display = 'block';
      meaningCorrect = true;
    } else {
      meaningInput.classList.add('incorrect');
      meaningInput.classList.remove('correct');
      meaningFeedback.textContent = `✗ Incorrect. Accepted: ${meaningMeanings.join(', ')}`;
      meaningFeedback.style.color = '#f44336';
      meaningFeedback.style.display = 'block';
      meaningCorrect = false;
    }

    // Check reading (if applicable)
    if (subject.object !== 'radical' && readingInput) {
      const readingValue = readingInput.value.trim().toLowerCase();
      const readingMatch = readingReadings.some(r => r.toLowerCase() === readingValue);

      const readingFeedback = document.getElementById('reading-feedback');

      if (readingMatch) {
        readingInput.classList.add('correct');
        readingInput.classList.remove('incorrect');
        readingFeedback.textContent = '✓ Correct!';
        readingFeedback.style.color = '#4caf50';
        readingFeedback.style.display = 'block';
        readingCorrect = true;
      } else {
        readingInput.classList.add('incorrect');
        readingInput.classList.remove('correct');
        readingFeedback.textContent = `✗ Incorrect. Accepted: ${readingReadings.join(', ')}`;
        readingFeedback.style.color = '#f44336';
        readingFeedback.style.display = 'block';
        readingCorrect = false;
      }
    }

    // If both are correct, grant access
    if (meaningCorrect && readingCorrect) {
      setTimeout(() => {
        unlockPage();
      }, 1500);
    }
  });
}

async function unlockPage() {
  const container = document.querySelector('.blocker-container');

  container.innerHTML = `
    <div class="success-message">
      <h1>🎉 Great Job!</h1>
      <p>Unlocking this website...</p>
    </div>
  `;

  // Grant temporary access
  const domain = window.location.hostname;
  await chrome.runtime.sendMessage({
    action: 'grantTemporaryAccess',
    domain: domain
  });

  // Record review completion
  await chrome.runtime.sendMessage({
    action: 'reviewCompleted'
  });

  // Reload the page
  setTimeout(() => {
    window.location.reload();
  }, 1000);
}
