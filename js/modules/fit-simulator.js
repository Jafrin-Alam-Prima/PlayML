window.FitSimulatorModule = (function () {
    let trainingChart = null;
    let lossChart = null;
    let dataPoints = [];
    let lossHistory = [];
    let isTraining = false;
    let model = null;

    function init() {
        console.log("Initializing Fit Simulator Module...");
        setupUI();
        generateDataset();
        initCharts();
        updatePlot();
    }

    function destroy() {
        if (trainingChart) trainingChart.destroy();
        if (lossChart) lossChart.destroy();
        if (model) model.dispose();
        isTraining = false;
    }

    function setupUI() {
        const btnTrain = document.getElementById('fit-btn-train');
        const btnReset = document.getElementById('fit-btn-reset');
        const complexitySlider = document.getElementById('fit-complexity-slider');
        const complexityVal = document.getElementById('fit-complexity-val');

        btnTrain.addEventListener('click', startTraining);
        btnReset.addEventListener('click', () => {
            generateDataset();
            updatePlot();
            lossHistory = [];
            if (lossChart) {
                lossChart.data.labels = [];
                lossChart.data.datasets[0].data = [];
                lossChart.update();
            }
        });

        complexitySlider.addEventListener('input', (e) => {
            complexityVal.textContent = e.target.value;
        });
    }

    function generateDataset() {
        dataPoints = [];
        for (let i = 0; i < 25; i++) {
            const x = (i / 24) * 2 - 1;
            const y = Math.sin(x * Math.PI) + (Math.random() * 0.4 - 0.2);
            dataPoints.push({ x, y });
        }
    }

    function initCharts() {
        const fitCanvas = document.getElementById('fit-chart');
        const lossCanvas = document.getElementById('loss-chart');
        if (!fitCanvas || !lossCanvas || !window.Chart) return;

        trainingChart = new Chart(fitCanvas.getContext('2d'), {
            type: 'scatter',
            data: {
                datasets: [
                    { label: 'Dataset', data: [], backgroundColor: '#00e5ff', pointRadius: 5 },
                    { label: 'Prediction', data: [], borderColor: '#ff0055', borderWidth: 3, showLine: true, fill: false, pointRadius: 0 }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: {
                    x: { type: 'linear', min: -1.1, max: 1.1, grid: { color: 'rgba(255,255,255,0.05)' } },
                    y: { type: 'linear', min: -1.5, max: 1.5, grid: { color: 'rgba(255,255,255,0.05)' } }
                },
                plugins: { legend: { display: false } }
            }
        });

        lossChart = new Chart(lossCanvas.getContext('2d'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    { label: 'Train Loss', data: [], borderColor: '#ffcc00', backgroundColor: 'rgba(255,204,0,0.1)', fill: true, tension: 0.1, pointRadius: 0 },
                    { label: 'Val Loss', data: [], borderColor: '#ff0055', backgroundColor: 'rgba(255,0,85,0.1)', fill: true, tension: 0.1, pointRadius: 0 }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: { x: { display: false }, y: { grid: { color: 'rgba(255,255,255,0.05)' } } },
                plugins: { legend: { display: false } },
                animation: { duration: 0 }
            }
        });
    }

    function updatePlot() {
        if (!trainingChart) return;
        trainingChart.data.datasets[0].data = dataPoints.map(p => ({ x: p.x, y: p.y }));
        trainingChart.update();
    }

    async function startTraining() {
        if (isTraining) return;
        isTraining = true;

        const btn = document.getElementById('fit-btn-train');
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Training...';

        const complexity = parseInt(document.getElementById('fit-complexity-slider').value);
        lossHistory = [];
        let valLossHistory = [];

        if (model) model.dispose();
        model = tf.sequential();

        if (complexity <= 5) {
            model.add(tf.layers.dense({ units: 1, inputShape: [1] }));
        } else if (complexity <= 14) {
            model.add(tf.layers.dense({ units: 32, activation: 'relu', inputShape: [1] }));
            model.add(tf.layers.dense({ units: 1 }));
        } else {
            model.add(tf.layers.dense({ units: 256, activation: 'relu', inputShape: [1] }));
            model.add(tf.layers.dense({ units: 256, activation: 'relu' }));
            model.add(tf.layers.dense({ units: 256, activation: 'relu' }));
            model.add(tf.layers.dense({ units: 1 }));
        }

        const lr = complexity > 14 ? 0.05 : 0.01;
        model.compile({ optimizer: tf.train.adam(lr), loss: 'meanSquaredError' });

        // Shuffle and Split
        const shuffled = [...dataPoints].sort(() => Math.random() - 0.5);
        const splitIdx = Math.floor(shuffled.length * 0.8);
        const trainRaw = shuffled.slice(0, splitIdx);
        const valRaw = shuffled.slice(splitIdx);

        const xs = tf.tensor2d(trainRaw.map(p => [p.x]));
        const ys = tf.tensor2d(trainRaw.map(p => [p.y]));
        const valXs = tf.tensor2d(valRaw.map(p => [p.x]));
        const valYs = tf.tensor2d(valRaw.map(p => [p.y]));

        const epochs = complexity > 14 ? 250 : 150;

        await model.fit(xs, ys, {
            epochs: epochs,
            validationData: [valXs, valYs],
            callbacks: {
                onEpochEnd: (epoch, logs) => {
                    lossHistory.push(logs.loss);
                    valLossHistory.push(logs.val_loss);
                    if (epoch % 5 === 0) {
                        renderPrediction();
                        updateLossChart(lossHistory, valLossHistory);
                        if (window.MetricsPanel) {
                            window.MetricsPanel.update({ epoch, loss: logs.loss });
                        }
                    }
                }
            }
        });

        xs.dispose(); ys.dispose(); valXs.dispose(); valYs.dispose();
        renderPrediction();

        // Narrative Explanation
        let msg = "";
        if (complexity <= 5) msg = "UNDERFIT: The model is too simple (just a line). It doesn't capture the pattern.";
        else if (complexity <= 14) msg = "BALANCED: This level of complexity generalizes well to the underlying sine wave.";
        else msg = "OVERFIT: The model is too complex. It captures the random noise, creating erratic 'wiggles'.";

        document.getElementById('fit-explanation').textContent = msg;

        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-play"></i> Run Experiment';
        isTraining = false;
    }

    function updateLossChart() {
        if (!lossChart) return;
        lossChart.data.labels = lossHistory.map((_, i) => i);
        lossChart.data.datasets[0].data = lossHistory;
        lossChart.update('none');
    }

    function renderPrediction() {
        if (!model || !trainingChart) return;
        tf.tidy(() => {
            const range = [];
            for (let x = -1.1; x <= 1.1; x += 0.05) range.push([x]);
            const xs = tf.tensor2d(range);
            const preds = model.predict(xs).dataSync();
            const predData = range.map((val, i) => ({ x: val[0], y: preds[i] }));
            trainingChart.data.datasets[1].data = predData;
            trainingChart.update('none');
        });
    }

    return { init, destroy };
})();
