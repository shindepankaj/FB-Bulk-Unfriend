# FB Bulk Unfriend Helper

A lightweight Manifest V3 Chrome extension that adds multi-select checkboxes and a floating control panel to Facebook Friends pages, letting you batch-unfriend contacts safely with randomized delays and a built-in rolling 24-hour quota per account.

---

## Features

- **Card & Checkbox Multi-Select:** Injects checkboxes beside each friend card on `/friends` pages and lets you click anywhere on a friend card to toggle selection.
- **Rolling 24-Hour Limit (5 Unfriends / 24h):** Caps removals at **5 friends per rolling 24-hour window** per logged-in Facebook account (`c_user`), displaying a live status badge and countdown (`Next slot in Xh Ym`) until the oldest slot frees up.
- **Cross-Tab Sync via `chrome.storage.local`:** Persists per-account unfriend timestamps locally in Chrome extension storage so quota tracking stays accurate across page reloads and multiple tabs.
- **Human-Like Randomized Delays:** Waits between **2.5 and 4.5 seconds** between unfriend actions to reduce the risk of automated rate-limit cooldowns.
- **Mid-Run Stop Button:** Includes an immediate **Stop** button to abort an active unfriend queue cleanly.
- **Developer Testing Mode (`debugMode`):** Supports a `debugMode` flag in `content.js` to reveal a **Reset Quota** button for clearing the 24-hour counter during local testing.

---

## Installation (Load Unpacked)

1. Download or clone this repository (or extract `FB-Bulk-Unfriend-Extension-v1.2.1.zip`).
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** using the toggle in the top-right corner.
4. Click **Load unpacked** and select the folder containing `manifest.json`.

---

## Usage

1. Log into Facebook and open your **Friends** list (`https://www.facebook.com/me/friends`).
2. Click friend cards or checkboxes to select up to **5 friends** (or click **Select Allowed** to auto-select up to your remaining 24-hour quota).
3. Click **Unfriend Selected** in the bottom-right floating panel and confirm the prompt.
4. Wait for the queue to finish, or click **Stop** at any time to cancel remaining removals.

---

## Configuration

You can customize behavior in `content.js` under the `CONFIG` object:

| Option | Default | Description |
| :--- | :--- | :--- |
| `minDelayMs` | `2500` | Minimum wait time (in ms) between unfriend actions. |
| `maxDelayMs` | `4500` | Maximum wait time (in ms) between unfriend actions. |
| `maxDailyUnfriends` | `5` | Maximum number of unfriends allowed per rolling 24-hour window per account. |
| `rollingWindowMs` | `86400000` | Rolling quota window duration in milliseconds (24 hours). |
| `dryRun` | `false` | When `true`, clicks **Cancel** instead of **Confirm** on unfriend dialogs for safe UI testing. |
| `debugMode` | `false` | When `true`, displays the **Reset Quota** button in the floating panel for testing. |

---

## Permissions & Privacy

- **`storage` (`chrome.storage.local`):** Used exclusively to store timestamps of recent unfriend actions keyed by your Facebook user ID (`fb_bulk_unfriend_rolling_<userId>`) so the rolling 24-hour limit is enforced locally.
- **Host Permissions (`https://www.facebook.com/*`, `https://web.facebook.com/*`):** Required to inject the selection checkboxes and control panel on Facebook Friends pages.
- **No External Servers:** All automation and storage run 100% locally in your browser. No user data, cookies, or friend lists are ever transmitted externally.

---

## Disclaimer

This tool automates standard browser UI interactions on Facebook. Automated actions on Facebook may still be subject to platform rate limits or account restrictions. Use responsibly and at your own discretion.

## License

MIT License
