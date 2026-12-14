Privacy Policy

Last Updated: December 2026
FB Bulk Unfriend Helper operates entirely inside your local browser. Your personal information is never collected, transmitted, or sold.

1. Data Stored Locally

To enforce the rolling 24-hour quota per account, the extension stores minimal state data on your device via chrome.storage.local:
• Account Identifier: Your numeric Facebook user ID (c_user cookie value) is used solely as a local storage key so quotas remain separate across accounts.
• Action Timestamps: Unix timestamps of recent unfriend actions are recorded locally to calculate when quota slots reset.

2. Zero External Network Requests

• This extension makes no external API calls and uses no analytics or tracking scripts.
• Your friend list, profile details, and cookies never leave your browser.

3. Permissions Explained

• storage: Saves local timestamps and quota counts across browser tabs and reloads.
• Host Permissions (facebook.com): Injects selection checkboxes and the floating control panel onto your Facebook Friends page.

4. Removing Your Data

Uninstalling the extension from chrome://extensions/ immediately deletes all data stored in chrome.storage.local.
