/**
 * PlayML - Challenge Mode
 * Mission-based game system to test user intuition.
 */

window.ChallengeModeModule = (function () {
    const levels = [
        { id: 1, title: 'House Price Predictor', goal: 'Fit a line through the house data with MSE < 0.5', module: 'linear-regression' },
        { id: 2, title: 'Spam Filter Pro', goal: 'Achieve > 90% accuracy on spam classification', module: 'logistic-regression' },
        { id: 3, title: 'Island Species Cluster', goal: 'Group the unknown island animals into 3 pure clusters', module: 'k-means' },
        { id: 4, title: 'XOR Brain Surgeon', goal: 'Build a Neural Network that solves the XOR problem (Loss < 0.01)', module: 'neural-network' }
    ];

    let currentLevel = 0;

    function init() {
        console.log("Challenge Mode Initialized");
        renderLevels();
    }

    function destroy() { }

    function renderLevels() {
        const container = document.getElementById('challenge-list');
        if (!container) return;

        container.innerHTML = levels.map((lvl, idx) => `
            <div class="box-panel challenge-card">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <h4>Level ${lvl.id}: ${lvl.title}</h4>
                    ${idx < currentLevel ? '<i class="fa-solid fa-circle-check" style="color:var(--accent-success)"></i>' : ''}
                </div>
                <p>Mission: ${lvl.goal}</p>
                <button class="btn btn-primary" onclick="window.App.loadModule('${lvl.module}')">
                    Accept Mission
                </button>
            </div>
        `).join('');
    }

    return { init, destroy };
})();
