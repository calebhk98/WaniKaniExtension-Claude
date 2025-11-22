# 🦀 WaniKani Review Blocker

A browser extension that helps you stay motivated with your Japanese studies by blocking distracting websites until you complete your WaniKani reviews and lessons.

## Features

- ✅ **Smart Blocking**: Block websites when you have reviews or lessons available
- 🎯 **Configurable Thresholds**: Set minimum and maximum review/lesson counts for blocking
- 📝 **Single Review Unlock**: Do one review directly in the blocker to get temporary access
- ⏰ **Recent Activity Exemption**: Skip blocking if you've recently completed enough reviews
- 🌐 **Website Whitelist**: Never block important sites (supports wildcards)
- 🔐 **Secure API Key Storage**: Your WaniKani API key is stored securely in your browser
- 📊 **Real-time Status**: Quick popup shows your current review/lesson counts

## Installation

### 1. Generate Extension Icons (Optional but Recommended)

The extension includes placeholder icons. For better visuals:

1. Open `icons/create_icons.html` in your browser
2. Click each button to download the icon files
3. Save them in the `icons/` directory, replacing the existing files

### 2. Install in Chrome/Edge/Brave

1. Download or clone this repository
2. Open your browser and navigate to:
   - **Chrome**: `chrome://extensions/`
   - **Edge**: `edge://extensions/`
   - **Brave**: `brave://extensions/`
3. Enable **Developer mode** (toggle in top-right corner)
4. Click **Load unpacked**
5. Select the `WaniKaniExtension-Claude` folder
6. The extension should now appear in your extensions list

## Setup

### 1. Get Your WaniKani API Key

1. Go to [WaniKani Settings → Personal Access Tokens](https://www.wanikani.com/settings/personal_access_tokens)
2. Click **Generate a new token**
3. Give it a name (e.g., "Review Blocker")
4. Copy the generated token

### 2. Configure the Extension

1. Click the extension icon in your browser toolbar
2. Click **Settings** (or right-click the extension icon → Options)
3. Paste your API key in the **API Key** field
4. Click **Test API Connection** to verify it works
5. Configure your blocking preferences (see below)
6. Click **Save Settings**

## Configuration Options

### Review Settings

- **Block on Reviews**: Enable blocking when reviews are available
- **Minimum Reviews**: Only block if at least this many reviews are available (0 = any)
- **Maximum Reviews**: Always block if this many or more reviews are available (0 = no limit)

**Example**: Set min=5, max=0 to only block when you have 5+ reviews

### Lesson Settings

Same options as reviews, but for lessons.

### Recent Reviews Exemption

Bypass blocking if you've been productive recently:

- **Enable exemption**: Turn on/off this feature
- **Reviews Required**: Number of reviews you need to complete
- **Time Window**: Time period in minutes

**Example**: Set to 10 reviews in 60 minutes - if you've done 10+ reviews in the last hour, blocking is disabled

### Website Whitelist

Add sites that should never be blocked:

- Enter domain names (e.g., `github.com`)
- Supports wildcards (e.g., `*.google.com` blocks all Google subdomains)
- WaniKani is automatically whitelisted

## Usage

### Normal Flow

1. When you try to visit a blocked website, you'll see the blocker screen
2. You can either:
   - **Go to WaniKani Dashboard**: Opens WaniKani to do your reviews there
   - **Do One Review to Unlock**: Complete a single review to get temporary access

### Single Review Unlock

1. Click **Do One Review to Unlock**
2. A random review item will appear
3. Enter the **meaning** (in English)
4. Enter the **reading** (in hiragana/katakana, if applicable)
5. Click **Check Answer**
6. If correct, the website will unlock for that single page load
7. Refreshing the page or visiting another blocked site requires another review

### Checking Your Status

Click the extension icon to see:
- Current number of available reviews and lessons
- Whether blocking is currently active
- Recent review count (if exemption is enabled)
- Quick links to WaniKani and settings

## How Blocking Works

The extension checks if a site should be blocked based on:

1. ❌ **Never blocks WaniKani itself**
2. ✅ **Checks whitelist** - if site is whitelisted, allow
3. ⏰ **Checks recent reviews** - if exemption enabled and threshold met, allow
4. 📝 **Checks review/lesson counts** against your configured thresholds
5. 🚫 **Blocks if thresholds are exceeded**

## Temporary Access

When you unlock a site via single review:
- Access is granted for **1 minute** (to allow page load)
- Access is **per-domain** (unlock google.com doesn't unlock youtube.com)
- **Refreshing** the page requires another review
- **Navigating to another blocked site** requires another review
- Completing reviews on **WaniKani directly** updates your status and may lift blocking

## Privacy & Security

- ✅ Your API key is stored locally in your browser using Chrome's secure storage
- ✅ The extension only communicates with WaniKani's official API
- ✅ No data is sent to any third-party servers
- ✅ All blocking happens locally in your browser

## Troubleshooting

### Extension isn't blocking any sites

- Check that you've entered your API key in settings
- Verify your blocking thresholds (min/max reviews/lessons)
- Check if the site is in your whitelist
- Look for the exemption - you may have recently completed enough reviews

### "No reviews available" when trying to unlock

- You need to have active reviews in WaniKani to use the unlock feature
- Go to WaniKani and complete some lessons first
- Then come back and try again

### API connection test fails

- Verify your API key is correct (regenerate if needed)
- Check your internet connection
- Make sure you're copying the full API key without extra spaces

### Single review unlock not working

- Make sure you're entering the exact meaning (case-insensitive)
- For readings, use hiragana/katakana only
- Check the accepted answers if you get it wrong
- The extension pulls from your actual review queue

## Development

### Project Structure

```
WaniKaniExtension-Claude/
├── manifest.json          # Extension configuration
├── background.js          # Background service worker (core logic)
├── content.js            # Content script (blocking UI)
├── popup.html/js         # Extension popup (status display)
├── options.html/js       # Settings page
├── icons/                # Extension icons
│   ├── create_icons.html # Icon generator
│   └── *.png            # Icon files
└── README.md            # This file
```

### Key Components

- **background.js**: Manages WaniKani API calls, caching, and blocking logic
- **content.js**: Injected into web pages to show blocker and handle single reviews
- **options.js**: Settings page with API key, thresholds, whitelist management
- **popup.js**: Quick status view and refresh functionality

## Credits

Built for the WaniKani community to help stay focused and motivated! 🦀

## License

MIT License - feel free to modify and share!

## Contributing

Found a bug or have a feature request? Feel free to open an issue or submit a pull request!

## Support

If you find this extension helpful, consider:
- Sharing it with other WaniKani learners
- Contributing improvements
- Giving feedback on what works and what doesn't

Happy reviewing! がんばって！ 🎌 
