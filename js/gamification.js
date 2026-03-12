/**
 * PlayML - Gamification System
 * Manages XP, LocalStorage tracking, and achievements logic.
 */

window.Gamification = (function() {
    
    let userStats = {
        xp: 0,
        badges: [],
        completedModules: []
    };

    function loadStats() {
        const saved = localStorage.getItem('playml_stats');
        if (saved) {
            try {
                userStats = JSON.parse(saved);
            } catch (e) {
                console.error("Failed to parse local stats", e);
            }
        }
        updateUI();
    }

    function saveStats() {
        localStorage.setItem('playml_stats', JSON.stringify(userStats));
        updateUI();
    }

    function addXP(amount) {
        userStats.xp += amount;
        saveStats();
        // Optional: trigger GSAP animation for XP gain
        highlightXPGain();
    }

    function updateUI() {
        const xpEl = document.getElementById('user-xp');
        if (xpEl) {
            xpEl.textContent = userStats.xp;
        }
    }
    
    function highlightXPGain() {
        const xpBadge = document.querySelector('.xp-badge');
        if (xpBadge && window.gsap) {
            gsap.fromTo(xpBadge, 
                { scale: 1.2, backgroundColor: 'rgba(0, 240, 255, 0.4)' },
                { scale: 1, backgroundColor: 'rgba(0, 240, 255, 0.1)', duration: 0.5 }
            );
        }
    }

    // Init on load
    document.addEventListener('DOMContentLoaded', loadStats);

    return {
        addXP,
        getStats: () => userStats
    };
})();
