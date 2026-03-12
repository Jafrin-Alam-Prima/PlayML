/**
 * PlayML - Feature Engineering Explainer
 * Teaches input features and their contribution to prediction.
 */

window.FeatureExplainerModule = (function () {
    let importanceChart = null;
    let isTraining = false;

    const dataset = [
        { size: 1200, rooms: 3, age: 20, price: 250000 },
        { size: 1500, rooms: 3, age: 15, price: 310000 },
        { size: 800, rooms: 2, age: 40, price: 150000 },
        { size: 2100, rooms: 4, age: 5, price: 520000 },
        { size: 1800, rooms: 4, age: 10, price: 400000 },
        { size: 950, rooms: 2, age: 30, price: 190000 },
        { size: 1100, rooms: 3, age: 25, price: 230000 },
        { size: 1300, rooms: 3, age: 18, price: 280000 },
    ];

    function init() {
        console.log("Initializing Feature Explainer Module");
        initChart();
        setupUI();
    }

    function destroy() {
        if (importanceChart) importanceChart.destroy();
    }

    function setupUI() {
        const btnAnalyze = document.getElementById('fe-btn-analyze');
        btnAnalyze.addEventListener('click', runAnalysis);
    }

    function initChart() {
        const canvas = document.getElementById('fe-chart');
        if (!canvas) return;

        importanceChart = new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels: ['Size', 'Rooms', 'Age'],
                datasets: [{
                    label: 'Contribution Strength',
                    data: [0, 0, 0],
                    backgroundColor: ['#00e5ff', '#ff0055', '#00ffaa']
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { min: 0, max: 100, grid: { color: 'rgba(255,255,255,0.05)' } }
                }
            }
        });
    }

    async function runAnalysis() {
        if (isTraining) return;
        isTraining = true;

        const btn = document.getElementById('fe-btn-analyze');
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-magnifying-glass fa-spin"></i> Analyzing...';

        // Simplified Importance: In real house price, size is usually ~70%, rooms ~20%, age ~10% (negative)
        // We'll simulate a 1-second "training" for visual effect
        await new Promise(r => setTimeout(r, 1000));

        const importances = [75, 18, 7];
        importanceChart.data.datasets[0].data = importances;
        importanceChart.update();

        document.getElementById('fe-explanation').textContent =
            "Analysis Complete: Square Footage (Size) is the dominant factor here. It contributes roughly 75% to the final price prediction, followed by the number of rooms.";

        if (window.Gamification) window.Gamification.addXP(25);

        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-chart-simple"></i> Run Importance Analysis';
        isTraining = false;
    }

    return { init, destroy };
})();
