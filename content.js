(function () {
    'use strict';

    // =========================================================================
    // BUILD-INJECTED SETTINGS (Replaced by GitHub Actions during release build)
    // =========================================================================
    const MIN_DELAY_MS = Number('__MIN_DELAY_MS__') || 2500;
    const MAX_DELAY_MS = Number('__MAX_DELAY_MS__') || 4500;
    const MAX_DAILY_UNFRIENDS = Number('__MAX_DAILY_UNFRIENDS__') || 20;
    const ROLLING_WINDOW_MS = Number('__ROLLING_WINDOW_MS__') || (24 * 60 * 60 * 1000);
    const DRY_RUN = '__DRY_RUN__' === 'true';

    let abortRequested = false;
    let cachedTimestamps = []; // Array of unfriend timestamps (ms) within the rolling window

    // Helper to ensure script only runs on friends pages (handles SPA navigation)
    function isFriendsPage() {
        return window.location.pathname.includes('/friends');
    }

    // =========================================================================
    // ROLLING 24-HOUR PER-USER QUOTA TRACKING (chrome.storage.local + fallback)
    // =========================================================================
    function getLoggedInUserId() {
        const cookieMatch = document.cookie.match(/(?:^|;\s*)c_user=(\d+)/);
        if (cookieMatch && cookieMatch[1]) {
            return cookieMatch[1];
        }

        const scripts = document.querySelectorAll('script');
        for (const s of scripts) {
            if (s.textContent && s.textContent.includes('"USER_ID":"')) {
                const match = s.textContent.match(/"USER_ID":"(\d+)"/);
                if (match && match[1] && match[1] !== '0') {
                    return match[1];
                }
            }
        }

        return 'unknown_user';
    }

    function getStorageKey() {
        return `fb_bulk_unfriend_rolling_${getLoggedInUserId()}`;
    }

    function hasChromeStorage() {
        return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
    }

    function filterActiveTimestamps(timestamps) {
        if (!Array.isArray(timestamps)) return [];
        const cutoff = Date.now() - ROLLING_WINDOW_MS;
        return timestamps
            .map(Number)
            .filter(ts => !Number.isNaN(ts) && ts > cutoff)
            .sort((a, b) => a - b);
    }

    async function loadQuotaTimestamps() {
        const key = getStorageKey();
        let rawList = [];

        try {
            if (hasChromeStorage()) {
                rawList = await new Promise((resolve) => {
                    chrome.storage.local.get([key], (result) => {
                        if (chrome.runtime && chrome.runtime.lastError) {
                            resolve([]);
                            return;
                        }
                        resolve(result[key] || []);
                    });
                });
            } else {
                const raw = localStorage.getItem(key);
                rawList = raw ? JSON.parse(raw) : [];
            }
        } catch (e) {
            rawList = [];
        }

        const active = filterActiveTimestamps(rawList);
        cachedTimestamps = active;

        if (Array.isArray(rawList) && active.length !== rawList.length) {
            await saveQuotaTimestamps(active);
        }

        return active;
    }

    async function saveQuotaTimestamps(timestamps) {
        const key = getStorageKey();
        const active = filterActiveTimestamps(timestamps);
        cachedTimestamps = active;

        try {
            if (hasChromeStorage()) {
                await new Promise((resolve) => {
                    chrome.storage.local.set({ [key]: active }, () => resolve());
                });
            } else {
                localStorage.setItem(key, JSON.stringify(active));
            }
        } catch (e) {
            // Ignore storage write errors
        }
    }

    async function recordUnfriendEvent() {
        if (DRY_RUN) return;
        const current = await loadQuotaTimestamps();
        current.push(Date.now());
        await saveQuotaTimestamps(current);
    }

    // __DEBUG_START__
    async function resetQuotaForCurrentUser() {
        await saveQuotaTimestamps([]);
        updateSelectedCount();
    }
    // __DEBUG_END__

    function getUsedCount() {
        cachedTimestamps = filterActiveTimestamps(cachedTimestamps);
        return cachedTimestamps.length;
    }

    function getRemainingQuota() {
        return Math.max(0, MAX_DAILY_UNFRIENDS - getUsedCount());
    }

    function getNextResetText() {
        cachedTimestamps = filterActiveTimestamps(cachedTimestamps);
        if (cachedTimestamps.length === 0) return 'Ready';

        const oldestTs = cachedTimestamps[0];
        const unlockTime = oldestTs + ROLLING_WINDOW_MS;
        const msLeft = Math.max(0, unlockTime - Date.now());

        const totalMinutes = Math.ceil(msLeft / 60000);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        if (hours > 0) {
            return `Next slot in ${hours}h ${minutes}m`;
        }
        return `Next slot in ${minutes}m`;
    }

    function getCheckedCount() {
        return document.querySelectorAll('.fb-bulk-unfriend-cb:checked').length;
    }

    if (hasChromeStorage() && chrome.storage.onChanged) {
        chrome.storage.onChanged.addListener((changes, areaName) => {
            if (areaName === 'local' && changes[getStorageKey()]) {
                cachedTimestamps = filterActiveTimestamps(changes[getStorageKey()].newValue || []);
                updateSelectedCount();
            }
        });
    }

    // =========================================================================
    // UI CREATION: Floating Control Panel
    // =========================================================================
    function createControlPanel() {
        if (!isFriendsPage()) {
            removeControlPanel();
            return;
        }
        if (document.getElementById('fb-bulk-unfriend-panel')) return;

        const panel = document.createElement('div');
        panel.id = 'fb-bulk-unfriend-panel';
        Object.assign(panel.style, {
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: '99999',
            backgroundColor: '#242526',
            color: '#e4e6eb',
            padding: '12px 16px',
            borderRadius: '8px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.45)',
            border: '1px solid #3e4042',
            fontFamily: 'Segoe UI, Helvetica, Arial, sans-serif',
            fontSize: '14px',
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            flexWrap: 'wrap'
        });

        const quotaBadge = document.createElement('span');
        quotaBadge.id = 'fb-bulk-unfriend-quota';
        Object.assign(quotaBadge.style, {
            backgroundColor: '#3a3b3c',
            color: '#b0b3b8',
            padding: '6px 10px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: '600'
        });

        const selectAllBtn = document.createElement('button');
        selectAllBtn.id = 'fb-bulk-unfriend-select-all';
        selectAllBtn.textContent = 'Select Allowed';
        styleButton(selectAllBtn, '#3a3b3c');
        selectAllBtn.onclick = () => toggleAll(true);

        const deselectAllBtn = document.createElement('button');
        deselectAllBtn.textContent = 'Deselect';
        styleButton(deselectAllBtn, '#3a3b3c');
        deselectAllBtn.onclick = () => toggleAll(false);

        const unfriendBtn = document.createElement('button');
        unfriendBtn.id = 'fb-bulk-unfriend-exec';
        styleButton(unfriendBtn, '#e41e3f');
        unfriendBtn.onclick = processUnfriendQueue;

        const stopBtn = document.createElement('button');
        stopBtn.id = 'fb-bulk-unfriend-stop';
        stopBtn.textContent = 'Stop';
        styleButton(stopBtn, '#f59e0b');
        stopBtn.style.display = 'none';
        stopBtn.onclick = () => {
            abortRequested = true;
            stopBtn.textContent = 'Stopping...';
            stopBtn.disabled = true;
        };

        panel.appendChild(quotaBadge);
        panel.appendChild(selectAllBtn);
        panel.appendChild(deselectAllBtn);
        panel.appendChild(unfriendBtn);
        panel.appendChild(stopBtn);

        // __DEBUG_START__
        const resetBtn = document.createElement('button');
        resetBtn.id = 'fb-bulk-unfriend-reset';
        resetBtn.textContent = 'Reset Quota';
        resetBtn.title = 'Debug Mode: Clear 24h unfriend counter for this account';
        styleButton(resetBtn, '#4b5563');
        resetBtn.onclick = async () => {
            if (confirm('Reset the 24-hour unfriend quota for this logged-in account?')) {
                await resetQuotaForCurrentUser();
                alert('24-hour quota has been reset.');
            }
        };
        panel.appendChild(resetBtn);
        // __DEBUG_END__

        document.body.appendChild(panel);
        updateSelectedCount();
    }

    function removeControlPanel() {
        const panel = document.getElementById('fb-bulk-unfriend-panel');
        if (panel) panel.remove();
    }

    function styleButton(btn, bgColor) {
        Object.assign(btn.style, {
            backgroundColor: bgColor,
            color: '#ffffff',
            border: 'none',
            padding: '7px 12px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '13px'
        });
    }

    // =========================================================================
    // CHECKBOX INJECTION & HIGHLIGHTING
    // =========================================================================
    function findCardContainer(checkbox) {
        let el = checkbox.parentElement;
        while (el && el !== document.body) {
            if (el.parentElement && el.parentElement.querySelectorAll('.fb-bulk-unfriend-cb').length > 1) {
                return el;
            }
            el = el.parentElement;
        }
        return checkbox.parentElement;
    }

    function updateCardHighlight(checkbox) {
        const card = findCardContainer(checkbox);
        if (!card) return;
        card.style.outline = checkbox.checked ? '2px solid #1877f2' : '';
        card.style.borderRadius = checkbox.checked ? '8px' : '';
        card.style.backgroundColor = checkbox.checked ? 'rgba(24, 119, 242, 0.15)' : '';
    }

    function injectCheckboxes() {
        if (!isFriendsPage()) return;

        const moreButtons = document.querySelectorAll('div[aria-label="More"][role="button"], div[aria-label^="More options"][role="button"]');

        moreButtons.forEach((moreBtn) => {
            if (moreBtn.parentElement && moreBtn.parentElement.querySelector('.fb-bulk-unfriend-cb')) {
                return;
            }

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'fb-bulk-unfriend-cb';
            Object.assign(checkbox.style, {
                marginRight: '12px',
                width: '18px',
                height: '18px',
                cursor: 'pointer',
                accentColor: '#1877f2',
                zIndex: '10'
            });

            checkbox._moreBtn = moreBtn;

            checkbox.addEventListener('change', async () => {
                await loadQuotaTimestamps();
                const remaining = getRemainingQuota();

                if (checkbox.checked && remaining === 0) {
                    checkbox.checked = false;
                    alert(`24-hour limit reached! You have already unfriended ${MAX_DAILY_UNFRIENDS} friends in the last 24 hours (${getNextResetText()}).`);
                    return;
                }
                if (checkbox.checked && getCheckedCount() > remaining) {
                    checkbox.checked = false;
                    alert(`You can only select ${remaining} more friend(s) right now (${getUsedCount()}/${MAX_DAILY_UNFRIENDS} used in the last 24h).`);
                    return;
                }
                updateCardHighlight(checkbox);
                updateSelectedCount();
            });

            if (moreBtn.parentElement) {
                moreBtn.parentElement.style.display = 'flex';
                moreBtn.parentElement.style.alignItems = 'center';
                moreBtn.parentElement.insertBefore(checkbox, moreBtn);
            }
        });
    }

    // =========================================================================
    // GLOBAL DELEGATED CLICK HANDLER
    // =========================================================================
    document.addEventListener('click', async (e) => {
        if (!isFriendsPage()) return;
        if (e.target.closest('#fb-bulk-unfriend-panel')) return;

        if (e.target.classList.contains('fb-bulk-unfriend-cb')) {
            e.stopPropagation();
            return;
        }

        if (e.target.closest('div[aria-label="More"][role="button"], div[aria-label^="More options"][role="button"], [role="menu"], [role="menuitem"], [role="dialog"]')) {
            return;
        }

        let el = e.target;
        let matchedCheckbox = null;

        while (el && el !== document.body) {
            const boxes = el.querySelectorAll('.fb-bulk-unfriend-cb');
            if (boxes.length === 1) {
                matchedCheckbox = boxes[0];
            } else if (boxes.length > 1) {
                break;
            }
            el = el.parentElement;
        }

        if (matchedCheckbox) {
            e.preventDefault();
            e.stopPropagation();

            if (!matchedCheckbox.checked) {
                await loadQuotaTimestamps();
                const remaining = getRemainingQuota();
                if (remaining === 0) {
                    alert(`24-hour limit reached! You have already unfriended ${MAX_DAILY_UNFRIENDS} friends in the last 24 hours (${getNextResetText()}).`);
                    return;
                }
                if (getCheckedCount() >= remaining) {
                    alert(`You can only select ${remaining} more friend(s) right now (${getUsedCount()}/${MAX_DAILY_UNFRIENDS} used in the last 24h).`);
                    return;
                }
            }

            matchedCheckbox.checked = !matchedCheckbox.checked;
            updateCardHighlight(matchedCheckbox);
            updateSelectedCount();
        }
    }, true);

    async function toggleAll(state) {
        const allBoxes = Array.from(document.querySelectorAll('.fb-bulk-unfriend-cb'));

        if (!state) {
            allBoxes.forEach(cb => {
                cb.checked = false;
                updateCardHighlight(cb);
            });
            updateSelectedCount();
            return;
        }

        await loadQuotaTimestamps();
        const remaining = getRemainingQuota();
        if (remaining === 0) {
            alert(`24-hour limit reached! You have already unfriended ${MAX_DAILY_UNFRIENDS} friends in the last 24 hours (${getNextResetText()}).`);
            return;
        }

        let currentChecked = getCheckedCount();
        if (currentChecked >= remaining) {
            alert(`You have already selected the maximum allowed (${remaining}) for your current 24-hour window.`);
            return;
        }

        for (const cb of allBoxes) {
            if (currentChecked >= remaining) break;
            if (!cb.checked) {
                cb.checked = true;
                updateCardHighlight(cb);
                currentChecked++;
            }
        }

        updateSelectedCount();

        if (allBoxes.length > remaining) {
            alert(`Selected ${currentChecked} friend(s) based on your remaining 24-hour quota (${remaining} left).`);
        }
    }

    function updateSelectedCount() {
        const count = getCheckedCount();
        const used = getUsedCount();
        const remaining = getRemainingQuota();

        const badge = document.getElementById('fb-bulk-unfriend-quota');
        if (badge) {
            const resetSuffix = used > 0 ? ` • ${getNextResetText()}` : '';
            badge.textContent = `24h: ${used}/${MAX_DAILY_UNFRIENDS}${resetSuffix}`;
            badge.style.color = remaining === 0 ? '#f87171' : '#b0b3b8';
        }

        const btn = document.getElementById('fb-bulk-unfriend-exec');
        if (btn) {
            btn.textContent = `Unfriend Selected (${count}/${remaining})`;
        }
    }

    // =========================================================================
    // AUTOMATION ENGINE
    // =========================================================================
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    const randomDelay = () => Math.floor(Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS + 1)) + MIN_DELAY_MS;

    async function processUnfriendQueue() {
        await loadQuotaTimestamps();
        const remainingBeforeStart = getRemainingQuota();

        if (remainingBeforeStart === 0) {
            alert(`24-hour limit reached! You have already unfriended ${MAX_DAILY_UNFRIENDS} friends in the last 24 hours (${getNextResetText()}).`);
            return;
        }

        const checkedBoxes = Array.from(document.querySelectorAll('.fb-bulk-unfriend-cb:checked')).slice(0, remainingBeforeStart);

        if (checkedBoxes.length === 0) {
            alert('Please check at least one friend first.');
            return;
        }

        const modeText = DRY_RUN ? '[DRY RUN MODE - Nobody will be removed]\n\n' : '';
        if (!confirm(`${modeText}Unfriend ${checkedBoxes.length} selected friend(s)? (${getUsedCount()}/${MAX_DAILY_UNFRIENDS} used in last 24h)`)) return;

        abortRequested = false;
        const execBtn = document.getElementById('fb-bulk-unfriend-exec');
        const stopBtn = document.getElementById('fb-bulk-unfriend-stop');

        execBtn.disabled = true;
        stopBtn.style.display = 'inline-block';
        stopBtn.disabled = false;
        stopBtn.textContent = 'Stop';

        for (let i = 0; i < checkedBoxes.length; i++) {
            await loadQuotaTimestamps();
            if (abortRequested || getRemainingQuota() <= 0) break;

            const cb = checkedBoxes[i];
            const moreBtn = cb._moreBtn;
            execBtn.textContent = `Removing ${i + 1} / ${checkedBoxes.length}...`;

            if (moreBtn && document.body.contains(moreBtn)) {
                moreBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
                await sleep(400);
                moreBtn.click();
                await sleep(700);

                const menuItems = Array.from(document.querySelectorAll('div[role="menuitem"]'));
                const unfriendOption = menuItems.find(el => el.textContent.trim().startsWith('Unfriend'));

                if (unfriendOption) {
                    unfriendOption.click();
                    await sleep(800);

                    const confirmBtn = document.querySelector('div[aria-label="Confirm"][role="button"]');
                    if (confirmBtn) {
                        if (!DRY_RUN) {
                            confirmBtn.click();
                            await recordUnfriendEvent();
                        } else {
                            const cancelBtn = document.querySelector('div[aria-label="Cancel"][role="button"]');
                            if (cancelBtn) cancelBtn.click();
                        }
                        cb.checked = false;
                        updateCardHighlight(cb);
                    }
                } else {
                    moreBtn.click();
                }
            }
            updateSelectedCount();

            if (i < checkedBoxes.length - 1 && !abortRequested && getRemainingQuota() > 0) {
                await sleep(randomDelay());
            }
        }

        execBtn.disabled = false;
        stopBtn.style.display = 'none';
        updateSelectedCount();

        if (abortRequested) {
            alert('Process stopped.');
        } else if (getRemainingQuota() === 0) {
            alert(`Finished! You have reached your 24-hour limit of ${MAX_DAILY_UNFRIENDS} unfriends (${getNextResetText()}).`);
        } else {
            alert('Finished processing selected friends.');
        }
    }

    // =========================================================================
    // INITIALIZATION & MUTATION OBSERVER
    // =========================================================================
    async function init() {
        await loadQuotaTimestamps();
        createControlPanel();
        injectCheckboxes();
        updateSelectedCount();
    }

    let injectTimeout = null;
    const observer = new MutationObserver(() => {
        if (injectTimeout) return;
        injectTimeout = setTimeout(() => {
            injectCheckboxes();
            injectTimeout = null;
        }, 300);
    });

    observer.observe(document.body, { childList: true, subtree: true });
    setInterval(init, 1500);
    init();
})();
