# FB Bulk Unfriend Helper

A lightweight, Manifest V3 Chrome extension that injects selection checkboxes and a floating control panel onto your Facebook Friends page so you can select and remove multiple friends in one batch.

## Features

* **Click-to-Select Cards:** Adds a checkbox next to each friend card on your `/friends` page. Clicking anywhere on a friend's card toggles selection and highlights the card in blue.
* **Floating Control Panel:** Displays a dark-mode toolbar in the bottom-right corner with quick actions:
  * **Select Loaded:** Checks all friend cards currently rendered in the DOM.
  * **Deselect:** Clears all current selections.
  * **Unfriend Selected (N):** Runs the automated unfriend sequence for the selected count.
  * **Stop:** Safely aborts an active unfriend queue mid-run.
* **SPA-Aware & Dynamic Loading:** Automatically detects new friend cards as you scroll down and hides the UI when navigating away from `/friends`.
* **Built-in Jitter & Dry Run Mode:** Uses randomized delays (2.5–4.5 seconds by default) between actions and includes a `dryRun` flag in `content.js` to test the UI flow without removing anyone.

---

## Installation

1. **Download the Repository:**
   * Click **Code > Download ZIP** on this GitHub repository and extract the folder (or clone it with `git clone`).
2. **Open Chrome Extensions:**
   * Navigate to `chrome://extensions/` in your Chrome address bar.
3. **Enable Developer Mode:**
   * Toggle on **Developer mode** in the top-right corner of the page.
4. **Load the Extension:**
   * Click **Load unpacked** in the top-left corner and select the extracted folder containing `manifest.json` and `content.js`.

---

## Usage

1. Log into Facebook and go to your **Friends** list (`https://www.facebook.com/friends/list`).
2. Scroll down to load the friends you want to review.
3. Click on individual friend cards to select them, or click **Select Loaded** in the bottom-right control panel.
4. Click **Unfriend Selected** and confirm the prompt to start the queue.
5. Click **Stop** at any time to halt the remaining removals.

---

## Configuration

You can customize delays or enable test mode by editing the `CONFIG` object at the top of `content.js`:

```javascript
const CONFIG = {
    minDelayMs: 2500, // Minimum pause between removals (in milliseconds)
    maxDelayMs: 4500, // Maximum pause between removals (in milliseconds)
    dryRun: false     // Set to true to click "Cancel" instead of "Confirm"
};
```

*After saving changes to `content.js`, click the **Reload** icon on the extension card in `chrome://extensions/`.*

---

## Limitations & Notes

* **English UI Selectors:** The script looks for English ARIA labels and menu text (`More`, `Unfriend`, `Confirm`). Set your Facebook interface language to English before running.
* **Virtualized Scrolling:** Facebook unloads off-screen DOM nodes on very long friend lists. Work in batches of loaded cards rather than scrolling past hundreds of selected profiles before starting.
* **Rate Limits:** Removing a large number of friends rapidly can trigger temporary Facebook action blocks. Keep reasonable delay values and run in moderate batches.

---

## Disclaimer

This tool is provided for educational and personal productivity purposes. Use responsibly and in accordance with Facebook's Terms of Service.
