// GhostBeat Demo - Live endpoint checking
(function() {
  'use strict';

  const API_URL = '/.netlify/functions/demo-check';

  // Map endpoint IDs to card elements
  const cardMap = {};

  function init() {
    // Find all demo status cards and map them by hostname
    document.querySelectorAll('.demo-status-card').forEach(card => {
      const urlEl = card.querySelector('.demo-status-url');
      if (urlEl) {
        const hostname = urlEl.textContent.trim();
        cardMap[hostname] = card;
      }
    });

    // Initial check
    runChecks();

    // Re-check every 30 seconds
    setInterval(runChecks, 30000);
  }

  async function runChecks() {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();

      if (data.success && data.checks) {
        data.checks.forEach(check => {
          updateCard(check);
        });
      }
    } catch (error) {
      console.error('Failed to fetch demo checks:', error);
    }
  }

  function updateCard(check) {
    const card = cardMap[check.url];
    if (!card) return;

    // Update status indicator
    const indicator = card.querySelector('.demo-status-indicator');
    if (indicator) {
      indicator.className = 'demo-status-indicator ' + check.status;
    }

    // Update latency
    const latencyValue = card.querySelector('.demo-metric:nth-child(2) .demo-metric-value');
    if (latencyValue) {
      latencyValue.textContent = check.latency + 'ms';
    }

    // Update last checked time
    const timeEl = card.querySelector('.demo-status-time');
    if (timeEl) {
      const now = new Date();
      const checked = new Date(check.checkedAt);
      const diff = Math.round((now - checked) / 1000);

      if (diff < 5) {
        timeEl.textContent = 'Last checked: Just now';
      } else if (diff < 60) {
        timeEl.textContent = 'Last checked: ' + diff + 's ago';
      } else {
        timeEl.textContent = 'Last checked: ' + Math.round(diff / 60) + 'm ago';
      }
    }

    // Update status bar (show recent history simulation based on current status)
    const statusBar = card.querySelector('.demo-status-bar');
    if (statusBar) {
      const segments = statusBar.querySelectorAll('.bar-segment');
      segments.forEach((seg, i) => {
        // Last segment reflects current status
        if (i === segments.length - 1) {
          seg.className = 'bar-segment ' + check.status;
        }
      });
    }

    // Add visual feedback for live update
    card.style.transition = 'box-shadow 0.3s ease';
    card.style.boxShadow = '0 0 0 2px var(--color-primary)';
    setTimeout(() => {
      card.style.boxShadow = '';
    }, 500);
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
