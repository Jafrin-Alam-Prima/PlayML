/**
 * PlayML - ML Time Machine
 */

window.TimeMachineModule = (function() {
    let mainChart = null;
    let lossChart = null;
    
    let dbHistory = []; // { epoch, w1, w2, b, loss }
    let dataPoints = [];
    let currentEpochIndex = 0;
    let isPlaying = false;
    let playInterval = null;

    function init() {
        console.log("Initializing Time Machine");
        generateBaseData();
        setupCharts();
        setupListeners();
        resetUI();
    }

    function destroy() {
        if (mainChart) mainChart.destroy();
        if (lossChart) lossChart.destroy();
        if (playInterval) clearInterval(playInterval);
        mainChart = null;
        lossChart = null;
        dbHistory = [];
        isPlaying = false;
    }

    function generateBaseData() {
        dataPoints = [];
        // Generate a slightly noisy linear separable dataset
        for (let i = 0; i < 50; i++) {
            const label = Math.random() > 0.5 ? 1 : 0;
            // Shift centers
            const x1 = label === 1 ? 12 + Math.random()*6 : 4 + Math.random()*6;
            const x2 = label === 1 ? 12 + Math.random()*6 : 4 + Math.random()*6;
            dataPoints.push({ x1, x2, label });
        }
    }

    function resetUI() {
        dbHistory = [];
        const slider = document.getElementById('tm-timeline-slider');
        slider.value = 0;
        slider.disabled = true;
        
        document.getElementById('tm-btn-play').disabled = true;
        document.getElementById('tm-btn-generate').textContent = "Generate History";
        document.getElementById('tm-btn-generate').disabled = false;
        
        updateUILabel(0, 0);
        updateVisuals(0, 0, 0); // No line
    }

    function setupCharts() {
        const ctx = document.getElementById('tm-chart').getContext('2d');
        const lossCtx = document.getElementById('tm-loss-chart').getContext('2d');
        
        const class0 = dataPoints.filter(p => p.label === 0).map(p => ({x: p.x1, y: p.x2}));
        const class1 = dataPoints.filter(p => p.label === 1).map(p => ({x: p.x1, y: p.x2}));

        mainChart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [
                    {
                        label: 'Class 0',
                        data: class0,
                        backgroundColor: 'rgba(0, 240, 255, 0.8)',
                        pointRadius: 6
                    },
                    {
                        label: 'Class 1',
                        data: class1,
                        backgroundColor: 'rgba(255, 0, 85, 0.8)',
                        pointRadius: 6
                    },
                    {
                        type: 'line',
                        label: 'Decision Boundary',
                        data: [],
                        borderColor: '#fff',
                        borderWidth: 2,
                        fill: false,
                        pointRadius: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                color: '#f0f0f5',
                scales: {
                    x: { min: 0, max: 20 },
                    y: { min: 0, max: 20 }
                },
                animation: { duration: 0 } // Must be 0 for smooth scrubbing
            }
        });

        lossChart = new Chart(lossCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Loss (BCE)',
                    data: [],
                    borderColor: 'rgba(255, 204, 0, 1)',
                    backgroundColor: 'rgba(255, 204, 0, 0.2)',
                    fill: true,
                    tension: 0.1,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { x: { display: false } },
                plugins: { legend: { display: false } },
                animation: { duration: 0 }
            }
        });
    }

    function setupListeners() {
        document.getElementById('tm-btn-generate').addEventListener('click', async () => {
            await precomputeTrainingHistory();
        });

        const slider = document.getElementById('tm-timeline-slider');
        slider.addEventListener('input', (e) => {
            const idx = parseInt(e.target.value);
            scrubToEpoch(idx);
            
            // If user manually scrubs while playing, pause it
            if (isPlaying) togglePlay(); 
        });

        document.getElementById('tm-btn-play').addEventListener('click', () => {
            togglePlay();
        });
    }

    async function precomputeTrainingHistory() {
        const btn = document.getElementById('tm-btn-generate');
        btn.textContent = "Training... please wait.";
        btn.disabled = true;

        dbHistory = [];

        // Train a quick TF model and record weights every epoch
        const xs = tf.tensor2d(dataPoints.map(p => [p.x1, p.x2]));
        const ys = tf.tensor1d(dataPoints.map(p => p.label));

        let w = tf.variable(tf.tensor1d([1.0, -1.0])); // bad starting point intentionally
        let b = tf.variable(tf.scalar(0.0));
        const optimizer = tf.train.sgd(0.05);

        const totalEpochs = 100;
        
        for (let i = 0; i < totalEpochs; i++) {
            let currentLossSync = 0;
            optimizer.minimize(() => {
                const pred = tf.sigmoid(xs.matMul(w.expandDims(1)).add(b).squeeze());
                const eps = 1e-7;
                const pClipped = tf.clipByValue(pred, eps, 1 - eps);
                const l1 = ys.mul(tf.log(pClipped));
                const l0 = tf.scalar(1).sub(ys).mul(tf.log(tf.scalar(1).sub(pClipped)));
                const loss = tf.neg(l1.add(l0).mean());
                currentLossSync = loss.dataSync()[0];
                return loss;
            });

            // Record Snapshot
            const wVals = w.dataSync();
            const bVal = b.dataSync()[0];
            
            dbHistory.push({
                epoch: i,
                w1: wVals[0],
                w2: wVals[1],
                b: bVal,
                loss: currentLossSync
            });
            
            // Allow UI to breathe
            if (i % 20 === 0) await tf.nextFrame();
        }

        xs.dispose();
        ys.dispose();

        btn.textContent = "History Generated";
        
        // Setup slider
        const slider = document.getElementById('tm-timeline-slider');
        slider.max = totalEpochs - 1;
        slider.disabled = false;
        
        document.getElementById('tm-btn-play').disabled = false;
        
        // Setup initial loss chart structure
        lossChart.data.labels = dbHistory.map(h => h.epoch);
        lossChart.data.datasets[0].data = []; // Revealed dynamically based on slider
        lossChart.update();

        // Reveal epoch 0
        scrubToEpoch(0);
        
        if (window.Gamification) {
            window.Gamification.addXP(20);
        }
    }

    function togglePlay() {
        isPlaying = !isPlaying;
        const btn = document.getElementById('tm-btn-play');
        const slider = document.getElementById('tm-timeline-slider');
        
        if (isPlaying) {
            btn.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
            if (currentEpochIndex >= dbHistory.length - 1) {
                // reset if at end
                currentEpochIndex = 0;
            }
            playInterval = setInterval(() => {
                currentEpochIndex += 1; // Scrub speed
                if (currentEpochIndex >= dbHistory.length - 1) {
                    currentEpochIndex = dbHistory.length - 1;
                    togglePlay(); // Auto pause at end
                }
                slider.value = currentEpochIndex;
                scrubToEpoch(currentEpochIndex);
            }, 50); // 20fps playback
        } else {
            btn.innerHTML = '<i class="fa-solid fa-play"></i> Auto-Play';
            clearInterval(playInterval);
        }
    }

    function scrubToEpoch(index) {
        if (!dbHistory[index]) return;
        
        currentEpochIndex = index;
        const h = dbHistory[index];
        
        updateUILabel(h.epoch, h.loss);
        updateVisuals(h.w1, h.w2, h.b);
        updateLossChart(index);
    }

    function updateUILabel(epoch, currentLoss) {
        document.getElementById('tm-epoch-val').textContent = epoch;
        document.getElementById('tm-loss-epoch').textContent = epoch;
        document.getElementById('tm-loss-display').textContent = currentLoss.toFixed(4);
    }

    function updateVisuals(w1, w2, b) {
        if (!mainChart) return;

        // x2 = (-w1*x1 - b)/w2
        let lineData = [];
        if (Math.abs(w2) > 0.001) {
            const yStart = (-w1 * 0 - b) / w2;
            const yEnd = (-w1 * 20 - b) / w2;
            lineData = [{x: 0, y: yStart}, {x: 20, y: yEnd}];
        }
        
        mainChart.data.datasets[2].data = lineData;
        mainChart.update();
    }
    
    function updateLossChart(maxIndex) {
        if (!lossChart) return;
        
        // Show loss history up to the current scrubbed epoch
        const lossDataArray = dbHistory.map((h, i) => i <= maxIndex ? h.loss : null);
        lossChart.data.datasets[0].data = lossDataArray;
        lossChart.update();
    }

    return { init, destroy };
})();
