/**
 * PlayML - K-Means Clustering Module
 */

window.KMeansModule = (function() {
    let chart = null;
    let isRunning = false;
    let animationSpeed = 500; // ms between auto steps

    // Data Structure
    let points = []; // {x, y, clusterId}
    let centroids = []; // {x, y, id}
    let k = 3;
    let stepCount = 0;
    
    // Cluster Colors
    const colors = [
        'rgba(0, 240, 255, 0.8)', // Cyan
        'rgba(255, 0, 85, 0.8)',  // Pink
        'rgba(0, 255, 170, 0.8)', // Green
        'rgba(255, 204, 0, 0.8)', // Yellow
        'rgba(170, 0, 255, 0.8)', // Purple
        'rgba(255, 102, 0, 0.8)'  // Orange
    ];
    const unassignedColor = 'rgba(255, 255, 255, 0.3)';

    function init() {
        console.log("Initializing K-Means Module");
        k = parseInt(document.getElementById('kmeans-k-slider').value);
        generateData();
        setupChart();
        setupListeners();
        updateVisuals();
    }

    function destroy() {
        if (chart) chart.destroy();
        chart = null;
        isRunning = false;
    }

    function generateData() {
        points = [];
        centroids = [];
        stepCount = 0;
        isRunning = false;
        
        // Generate random clusters of points for realistic data
        const trueClusters = Math.floor(Math.random() * 3) + 3; // 3 to 5 clusters
        
        for (let c = 0; c < trueClusters; c++) {
            const centerX = 2 + Math.random() * 16;
            const centerY = 2 + Math.random() * 16;
            
            for (let i = 0; i < 20; i++) {
                points.push({
                    x: centerX + (Math.random() - 0.5) * 5,
                    y: centerY + (Math.random() - 0.5) * 5,
                    clusterId: -1 // Unassigned
                });
            }
        }
        
        resetUI();
    }

    function resetUI() {
        document.getElementById('kmeans-btn-init').disabled = false;
        document.getElementById('kmeans-btn-step').disabled = true;
        document.getElementById('kmeans-btn-auto').disabled = true;
        document.getElementById('kmeans-status').textContent = "Waiting to initialize...";
        document.getElementById('kmeans-inertia-display').textContent = "0.00";
    }

    function setupChart() {
        const ctx = document.getElementById('kmeans-chart').getContext('2d');
        
        chart = new Chart(ctx, {
            type: 'scatter',
            data: { datasets: [] }, // Populated in updateVisuals
            options: {
                responsive: true,
                maintainAspectRatio: false,
                color: '#f0f0f5',
                scales: {
                    x: { min: 0, max: 20, grid: { color: 'rgba(255, 255, 255, 0.1)' } },
                    y: { min: 0, max: 20, grid: { color: 'rgba(255, 255, 255, 0.1)' } }
                },
                plugins: {
                    legend: { display: false } // Custom legend managed visually
                },
                animation: { duration: 400, easing: 'easeOutQuart' } // Smooth animation for centroid moving
            }
        });
    }

    function setupListeners() {
        const slider = document.getElementById('kmeans-k-slider');
        slider.addEventListener('input', (e) => {
            if (isRunning || centroids.length > 0) {
                // Warning: changing K resets algorithm
                generateData();
            }
            k = parseInt(e.target.value);
            document.getElementById('kmeans-k-val').textContent = k;
            updateVisuals();
        });

        document.getElementById('kmeans-btn-init').addEventListener('click', initializeCentroids);
        document.getElementById('kmeans-btn-step').addEventListener('click', performStep);
        document.getElementById('kmeans-btn-auto').addEventListener('click', startAutoRun);
        document.getElementById('kmeans-btn-reset-data').addEventListener('click', () => {
            generateData();
            updateVisuals();
        });
    }

    function initializeCentroids() {
        centroids = [];
        stepCount = 0;
        points.forEach(p => p.clusterId = -1);

        // Random Forgy Initialization (Pick K random data points)
        const shuffled = [...points].sort(() => 0.5 - Math.random());
        for (let i = 0; i < k; i++) {
            centroids.push({
                x: shuffled[i].x,
                y: shuffled[i].y,
                id: i
            });
        }

        document.getElementById('kmeans-status').textContent = "Centroids Initialized. Ready to assign.";
        document.getElementById('kmeans-btn-init').disabled = true;
        document.getElementById('kmeans-btn-step').disabled = false;
        document.getElementById('kmeans-btn-auto').disabled = false;
        
        updateVisuals();
    }

    function calculateDistance(p1, p2) {
        return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
    }

    function calculateInertia() {
        let inertia = 0;
        points.forEach(p => {
            if (p.clusterId !== -1) {
                const center = centroids[p.clusterId];
                inertia += Math.pow(calculateDistance(p, center), 2);
            }
        });
        return Math.floor(inertia);
    }

    function performStep() {
        if (centroids.length === 0) return;

        // K-Means alternates between Assignment and Update
        if (stepCount % 2 === 0) {
            // Assignment Step
            let changed = false;
            points.forEach(p => {
                let minDist = Infinity;
                let closestId = -1;
                centroids.forEach(c => {
                    const d = calculateDistance(p, c);
                    if (d < minDist) {
                        minDist = d;
                        closestId = c.id;
                    }
                });
                
                if (p.clusterId !== closestId) {
                    changed = true;
                    p.clusterId = closestId;
                }
            });

            document.getElementById('kmeans-status').textContent = `Step ${Math.floor(stepCount/2) + 1}a: Points assigned to nearest centroid.`;
            
            if (!changed && stepCount > 0) {
                converged();
                return false; // Tells auto-runner to stop
            }
            
        } else {
            // Update Step: Move centroids to mean of assigned points
            centroids.forEach(c => {
                const assignedPoints = points.filter(p => p.clusterId === c.id);
                if (assignedPoints.length > 0) {
                    const sumX = assignedPoints.reduce((sum, p) => sum + p.x, 0);
                    const sumY = assignedPoints.reduce((sum, p) => sum + p.y, 0);
                    c.x = sumX / assignedPoints.length;
                    c.y = sumY / assignedPoints.length;
                }
            });
            document.getElementById('kmeans-status').textContent = `Step ${Math.floor(stepCount/2) + 1}b: Centroids moved to center of mass.`;
        }

        stepCount++;
        
        document.getElementById('kmeans-inertia-display').textContent = calculateInertia();
        updateVisuals();
        return true; // Continue
    }

    async function startAutoRun() {
        isRunning = true;
        document.getElementById('kmeans-btn-step').disabled = true;
        const autoBtn = document.getElementById('kmeans-btn-auto');
        autoBtn.textContent = "Running...";
        autoBtn.disabled = true;

        while(isRunning) {
            const hasMore = performStep();
            if (!hasMore) break;
            await new Promise(r => setTimeout(r, animationSpeed));
        }
    }

    function converged() {
        isRunning = false;
        document.getElementById('kmeans-status').textContent = "Converged! No points changed clusters.";
        document.getElementById('kmeans-status').style.color = "var(--accent-success)";
        
        document.getElementById('kmeans-btn-step').disabled = true;
        const autoBtn = document.getElementById('kmeans-btn-auto');
        autoBtn.textContent = "Auto Run to Convergence";
        autoBtn.disabled = true;
        
        if (window.Gamification) {
            window.Gamification.addXP(25);
        }
    }

    function updateVisuals() {
        if (!chart) return;

        const datasets = [];

        // Add Points Dataset (colored by cluster)
        const unassignedPoints = points.filter(p => p.clusterId === -1);
        if (unassignedPoints.length > 0) {
            datasets.push({
                label: 'Unassigned',
                data: unassignedPoints.map(p => ({x: p.x, y: p.y})),
                backgroundColor: unassignedColor,
                pointRadius: 5
            });
        }

        for (let i = 0; i < k; i++) {
            const clusterPoints = points.filter(p => p.clusterId === i);
            if (clusterPoints.length > 0) {
                datasets.push({
                    label: `Cluster ${i}`,
                    data: clusterPoints.map(p => ({x: p.x, y: p.y})),
                    backgroundColor: colors[i],
                    pointRadius: 5
                });
            }
        }

        // Add Centroids Dataset (Large Crosses or different shape)
        if (centroids.length > 0) {
            datasets.push({
                label: 'Centroids',
                data: centroids.map(c => ({x: c.x, y: c.y})),
                backgroundColor: '#ffffff',
                borderColor: '#ffffff',
                pointStyle: 'crossRot',
                pointRadius: 15,
                pointBorderWidth: 4,
                borderWidth: 4
            });
        }

        chart.data.datasets = datasets;
        chart.update();
    }

    return { init, destroy };
})();
