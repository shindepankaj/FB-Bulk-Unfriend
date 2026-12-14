# FB Bulk Unfriend Helper

![GitHub Release](https://img.shields.io/github/v/release/shindepankaj/FB-Bulk-Unfriend)
![GitHub Downloads (all assets, all releases)](https://img.shields.io/github/downloads/shindepankaj/FB-Bulk-Unfriend/total)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4#:~:text=Chrome,Manifest%20V3)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
![GitHub Repo stars](https://img.shields.io/github/stars/shindepankaj/FB-Bulk-Unfriend)


A lightweight Manifest V3 Chrome extension that adds multi-select checkboxes and a floating control panel to Facebook Friends pages, letting you batch-unfriend contacts safely with randomized delays and a built-in rolling 24-hour quota per account.

---

## Features

- **Card & Checkbox Multi-Select:** Injects checkboxes beside each friend card on `/friends` pages and lets you click anywhere on a friend card to toggle selection.
- **Rolling 24-Hour Limit (20 Unfriends / 24h):** Caps removals at **20 friends per rolling 24-hour window** per logged-in Facebook account (`c_user`), displaying a live status badge and countdown (`Next slot in Xh Ym`) until the oldest slot frees up.
- **Cross-Tab Sync via `chrome.storage.local`:** Persists per-account unfriend timestamps locally in Chrome extension storage so quota tracking stays accurate across page reloads and multiple tabs.
- **Human-Like Randomized Delays:** Waits between **2.5 and 4.5 seconds** between unfriend actions to reduce the risk of automated rate-limit cooldowns.
- **Mid-Run Stop Button:** Includes an immediate **Stop** button to abort an active unfriend queue cleanly.

---

## Installation (Recommended)

> **Important:** Download the pre-built release archive from the **Releases** tab rather than cloning or downloading the raw source code zip.

1. Go to the [**Releases**](https://github.com/shindepankaj/FB-Bulk-Unfriend/releases) tab on the right side of this repository.
2. Under the latest release (**v1.3.0**), open **Assets** and download **`FB-Bulk-Unfriend-Extension-v1.3.0.zip`**.
3. Extract `FB-Bulk-Unfriend-Extension-v1.3.0.zip` to a folder on your computer.
4. Open Chrome and navigate to `chrome://extensions/`.
5. Enable **Developer mode** using the toggle in the top-right corner.
6. Click **Load unpacked** and select the extracted folder containing `manifest.json`.

---

## Usage

1. Log into Facebook and open your **Friends** list (`https://www.facebook.com/me/friends`).
2. Click friend cards or checkboxes to select up to **20 friends** (or click **Select Allowed** to auto-select up to your remaining 24-hour quota).
3. Click **Unfriend Selected** in the bottom-right floating panel and confirm the prompt.
4. Wait for the queue to finish, or click **Stop** at any time to cancel remaining removals.

---

## Preview

![FB Bulk Unfriend Helper Control Panel](assets/preview-1.png)

---

## Permissions & Privacy

- **`storage` (`chrome.storage.local`):** Used exclusively to store timestamps of recent unfriend actions keyed by your Facebook user ID (`fb_bulk_unfriend_rolling_<userId>`) so the rolling 24-hour limit is enforced locally.
- **Host Permissions (`https://www.facebook.com/*`, `https://web.facebook.com/*`):** Required to inject the selection checkboxes and control panel on Facebook Friends pages.
- **200% Local Execution:** All automation and storage run locally in your browser. No user data, cookies, or friend lists are ever sent to external servers.

---

## Building from Source (Maintainers)

This repository uses GitHub Actions (`.github/workflows/release.yml`) to inject configuration values from **GitHub Repository Secrets**, strip debug UI markers, and minify `content.js` via Terser whenever a version tag (`v*`) is pushed:

1. Configure optional secrets under **Settings -> Secrets and variables -> Actions**:
   - `MAX_DAILY_UNFRIENDS` (default: `20`)
   - `MIN_DELAY_MS` (default: `2500`)
   - `MAX_DELAY_MS` (default: `4500`)
   - `ROLLING_WINDOW_MS` (default: `86400000`)
   - `DRY_RUN` (default: `false`)
2. Push a version tag (`git tag v1.3.0 && git push origin v1.3.0`) to automatically build and attach `FB-Bulk-Unfriend-Extension-v1.3.0.zip` to the GitHub Release.

---

## Disclaimer

This tool automates standard browser UI interactions on Facebook. Automated actions on Facebook may still be subject to platform rate limits or account restrictions. Use responsibly and at your own discretion.

## License

MIT License © 2026 Pankaj Shinde
