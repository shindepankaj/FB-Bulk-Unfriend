(function () {
    'use strict';

    // =========================================================================
    // CONFIGURATION
    // =========================================================================
    const CONFIG = {
        minDelayMs: 2500,
        maxDelayMs: 4500,
        dryRun: false
    };

    let abortRequested = false;

    // Helper to ensure script only runs on friends pages (handles SPA navigation)
    function isFriendsPage() {
        return window.location.pathname.includes('/friends');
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
            alignItems: 'center'
        });

        const selectAllBtn = document.createElement('button');
        selectAllBtn.textContent = 'Select Loaded';
        styleButton(selectAllBtn, '#3a3b3c');
        selectAllBtn.onclick = () => toggleAll(true);

        const deselectAllBtn = document.createElement('button');
        deselectAllBtn.textContent = 'Deselect';
        styleButton(deselectAllBtn, '#3a3b3c');
        deselectAllBtn.onclick = () => toggleAll(false);

        const unfriendBtn = document.createElement('button');
        unfriendBtn.id = 'fb-bulk-unfriend-exec';
        unfriendBtn.textContent = 'Unfriend Selected (0)';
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

        panel.appendChild(selectAllBtn);
        panel.appendChild(deselectAllBtn);
        panel.appendChild(unfriendBtn);
        panel.appendChild(stopBtn);
        document.body.appendChild(panel);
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

            checkbox.addEventListener('change', () => {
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
    document.addEventListener('click', (e) => {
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

            matchedCheckbox.checked = !matchedCheckbox.checked;
            updateCardHighlight(matchedCheckbox);
            updateSelectedCount();
        }
    }, true);

    function toggleAll(state) {
        document.querySelectorAll('.fb-bulk-unfriend-cb').forEach(cb => {
            cb.checked = state;
            updateCardHighlight(cb);
        });
        updateSelectedCount();
    }

    function updateSelectedCount() {
        const count = document.querySelectorAll('.fb-bulk-unfriend-cb:checked').length;
        const btn = document.getElementById('fb-bulk-unfriend-exec');
        if (btn) {
            btn.textContent = `Unfriend Selected (${count})`;
        }
    }

    // =========================================================================
    // AUTOMATION ENGINE
    // =========================================================================
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    const randomDelay = () => Math.floor(Math.random() * (CONFIG.maxDelayMs - CONFIG.minDelayMs + 1)) + CONFIG.minDelayMs;

    async function processUnfriendQueue() {
        const checkedBoxes = Array.from(document.querySelectorAll('.fb-bulk-unfriend-cb:checked'));

        if (checkedBoxes.length === 0) {
            alert('Please check at least one friend first.');
            return;
        }

        const modeText = CONFIG.dryRun ? '[DRY RUN MODE - Nobody will be removed]\n\n' : '';
        if (!confirm(`${modeText}Unfriend ${checkedBoxes.length} selected friend(s)?`)) return;

        abortRequested = false;
        const execBtn = document.getElementById('fb-bulk-unfriend-exec');
        const stopBtn = document.getElementById('fb-bulk-unfriend-stop');

        execBtn.disabled = true;
        stopBtn.style.display = 'inline-block';
        stopBtn.disabled = false;
        stopBtn.textContent = 'Stop';

        for (let i = 0; i < checkedBoxes.length; i++) {
            if (abortRequested) break;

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
                        if (!CONFIG.dryRun) {
                            confirmBtn.click();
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

            if (i < checkedBoxes.length - 1 && !abortRequested) {
                await sleep(randomDelay());
            }
        }

        execBtn.disabled = false;
        stopBtn.style.display = 'none';
        updateSelectedCount();

        if (abortRequested) {
            alert('Process stopped.');
        } else {
            alert('Finished processing selected friends.');
        }
    }

    // =========================================================================
    // INITIALIZATION & MUTATION OBSERVER
    // =========================================================================
    function init() {
        createControlPanel();
        injectCheckboxes();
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
