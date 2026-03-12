/**
 * PlayML - Linear Regression Module
 */

window.LinearRegressionModule = (function () {
    let lossChart = null;

    // Model state
    let dataPoints = [];
    let trainData = [];
    let testData = [];
    let splitRatio = 0.8;

    let weight = 1.0;
    let bias = 0.0;
    let lossHistory = [];

    // TFJS model variables
    let isTraining = false;
    let w_tensor = null;
    let b_tensor = null;
    const learningRate = 0.001;
    let optimizer = null;

    function predict(x) {
        return tf.tidy(() => {
            return x.mul(w_tensor).add(b_tensor);
        });
    }

    function loss(predictions, labels) {
        return predictions.sub(labels).square().mean();
    }

    function init() {
        console.log("Initializing Linear Regression Module");

        if (!w_tensor) {
            w_tensor = tf.variable(tf.scalar(weight));
            b_tensor = tf.variable(tf.scalar(bias));
            optimizer = tf.train.sgd(learningRate);
        }

        generateData();
        setupCharts();
        setupListeners();
        updateVisuals();
    }

    function destroy() {
        if (svg) d3.select('#d3-regression').selectAll('*').remove();
        if (lossChart) lossChart.destroy();
        svg = null;
        lossChart = null;
        isTraining = false;
    }

    function generateData() {
        dataPoints = [];
        const trueW = 2.5;
        const trueB = 10;

        for (let i = 0; i < 40; i++) {
            const x = Math.random() * 20;
            const noise = (Math.random() - 0.5) * 15;
            const y = trueW * x + trueB + noise;
            dataPoints.push({ id: i, x, y });
        }

        // Apply Split
        if (window.DataSplitter) {
            const splitResult = window.DataSplitter.split(dataPoints, splitRatio);
            trainData = splitResult.train;
            testData = splitResult.test;
        } else {
            trainData = dataPoints;
            testData = [];
        }

        lossHistory = [];
        const wSlider = document.getElementById('weight-slider');
        const bSlider = document.getElementById('bias-slider');
        if (wSlider) weight = parseFloat(wSlider.value);
        if (bSlider) bias = parseFloat(bSlider.value);

        if (w_tensor) w_tensor.assign(tf.scalar(weight));
        if (b_tensor) b_tensor.assign(tf.scalar(bias));
    }

    let svg, xScale, yScale, linePath, pointsGroup;
    let width, height, margin;

    function setupCharts() {
        const container = document.getElementById('regression-chart').parentElement;
        container.innerHTML = `<div id="d3-regression" style="width:100%; height:100%; min-height:400px; display:flex; align-items:center; justify-content:center; position:relative;">
            <div class="split-labels" style="position: absolute; top: 10px; right: 10px; z-index: 10; display:flex; gap:1rem; font-size:0.8rem;">
                <div class="label-indicator"><span style="color:rgba(0, 240, 255, 1);">●</span> Train</div>
                <div class="label-indicator"><span style="color:rgba(255, 0, 85, 1);">●</span> Test</div>
            </div>
        </div>`;

        const svgbW = 800;
        const svgbH = 400;
        margin = { top: 20, right: 30, bottom: 40, left: 50 };
        width = svgbW - margin.left - margin.right;
        height = svgbH - margin.top - margin.bottom;

        svg = d3.select("#d3-regression")
            .append("svg")
            .attr("width", "100%")
            .attr("height", "100%")
            .attr("viewBox", `0 0 ${svgbW} ${svgbH}`)
            .append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        xScale = d3.scaleLinear().domain([0, 20]).range([0, width]);
        yScale = d3.scaleLinear().domain([0, 80]).range([height, 0]);

        svg.append("g").attr("transform", `translate(0,${height})`).attr("class", "d3-axis").call(d3.axisBottom(xScale).ticks(5));
        svg.append("g").attr("class", "d3-axis").call(d3.axisLeft(yScale).ticks(5));

        svg.append("defs").append("clipPath").attr("id", "clip").append("rect").attr("width", width).attr("height", height);
        const chartBody = svg.append("g").attr("clip-path", "url(#clip)");

        linePath = chartBody.append("line").attr("class", "regression-line").attr("stroke", "rgba(255, 0, 85, 1)").attr("stroke-width", 3);
        pointsGroup = chartBody.append("g");

        const lossChartCanvas = document.getElementById('loss-chart');
        if (lossChartCanvas) {
            if (lossChart) lossChart.destroy();
            lossChart = new Chart(lossChartCanvas.getContext('2d'), {
                type: 'line',
                data: {
                    labels: lossHistory.map((_, i) => i),
                    datasets: [{
                        label: 'Train Loss',
                        data: lossHistory,
                        borderColor: 'rgba(0, 229, 255, 1)',
                        backgroundColor: 'rgba(0, 229, 255, 0.1)',
                        fill: true, tension: 0.1, pointRadius: 0
                    }]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    scales: { x: { display: false }, y: { grid: { color: 'rgba(255, 255, 255, 0.1)' } } },
                    plugins: { legend: { display: false } }, animation: { duration: 0 }
                }
            });
        }
        styleD3Axes();
    }

    function styleD3Axes() {
        d3.selectAll('.d3-axis path, .d3-axis line').style('stroke', 'rgba(255, 255, 255, 0.2)');
        d3.selectAll('.d3-axis text').style('fill', 'rgba(255, 255, 255, 0.7)');
    }

    function setupListeners() {
        const wSlider = document.getElementById('weight-slider');
        const bSlider = document.getElementById('bias-slider');
        const splitSlider = document.getElementById('split-slider');
        const replaySlider = document.getElementById('replay-slider');
        const btnExplain = document.getElementById('btn-explain');
        const btnShare = document.getElementById('btn-share');

        if (wSlider) wSlider.addEventListener('input', (e) => {
            if (isTraining) return;
            weight = parseFloat(e.target.value);
            document.getElementById('weight-val').textContent = weight.toFixed(2);
            updateVisuals();
        });

        if (bSlider) bSlider.addEventListener('input', (e) => {
            if (isTraining) return;
            bias = parseFloat(e.target.value);
            document.getElementById('bias-val').textContent = bias.toFixed(2);
            updateVisuals();
        });

        if (splitSlider) splitSlider.addEventListener('input', (e) => {
            splitRatio = parseFloat(e.target.value);
            document.getElementById('split-val').textContent = `${Math.round(splitRatio * 100)}/${Math.round((1 - splitRatio) * 100)}`;
            generateData();
            updateVisuals();
        });

        document.getElementById('btn-reset-data').addEventListener('click', () => {
            generateData();
            updateVisuals();
            document.getElementById('replay-container').classList.add('hidden');
            document.getElementById('explanation-output').classList.add('hidden');
        });

        document.getElementById('btn-train-auto').addEventListener('click', () => {
            if (!isTraining) {
                startTraining();
            }
        });

        if (replaySlider) replaySlider.addEventListener('input', (e) => {
            const idx = parseInt(e.target.value);
            const snapshot = window.ReplayManager.getSnapshot(idx);
            if (snapshot) {
                weight = snapshot.data.weight;
                bias = snapshot.data.bias;
                updateVisuals(true);
            }
        });

        if (btnExplain) btnExplain.addEventListener('click', () => {
            if (window.ModelExplainer) {
                const text = window.ModelExplainer.explain({
                    trainAcc: 100 - calculateMSE(trainData) * 10,
                    testAcc: 100 - calculateMSE(testData) * 10,
                    lossHistory: lossHistory,
                    lr: learningRate,
                    modelType: 'linear'
                });
                const out = document.getElementById('explanation-output');
                out.textContent = text;
                out.classList.remove('hidden');
            }
        });

        if (btnShare) btnShare.addEventListener('click', () => {
            if (window.URLState) {
                window.URLState.saveState('linear-regression', { weight, bias, dataPoints, splitRatio });
                alert("Experiment state saved! Check the URL hash for your shareable link.");
            }
        });
    }

    function calculateMSE(data) {
        if (!data || data.length === 0) return 0;
        let sumSquaredError = 0;
        data.forEach(p => {
            const pred = weight * p.x + bias;
            sumSquaredError += Math.pow(pred - p.y, 2);
        });
        return sumSquaredError / data.length;
    }

    function updateVisuals(skipRecord = false) {
        if (!svg) return;

        const wDisplay = document.getElementById('weight-val');
        const bDisplay = document.getElementById('bias-val');
        if (wDisplay) wDisplay.textContent = weight.toFixed(2);
        if (bDisplay) bDisplay.textContent = bias.toFixed(2);

        const trainLoss = calculateMSE(trainData);
        const testLoss = calculateMSE(testData);
        document.getElementById('loss-display').textContent = trainLoss.toFixed(2);
        document.getElementById('test-loss-display').textContent = testLoss.toFixed(2);

        if (lossHistory.length > 50) lossHistory.shift();
        lossHistory.push(trainLoss);

        updateD3Visuals();

        if (lossChart) {
            lossChart.data.labels = lossHistory.map((_, i) => i);
            lossChart.data.datasets[0].data = lossHistory;
            lossChart.update('none');
        }

        if (w_tensor) w_tensor.assign(tf.scalar(weight));
        if (b_tensor) b_tensor.assign(tf.scalar(bias));

        if (isTraining && !skipRecord && window.ReplayManager) {
            window.ReplayManager.recordSnapshot(lossHistory.length, { weight, bias });
        }
    }

    function updateD3Visuals() {
        if (!svg) return;
        const xStart = 0;
        const xEnd = 20;
        const yStart = weight * xStart + bias;
        const yEnd = weight * xEnd + bias;

        linePath
            .attr("x1", xScale(xStart))
            .attr("y1", yScale(yStart))
            .attr("x2", xScale(xEnd))
            .attr("y2", yScale(yEnd));

        // Train points
        const tPoints = pointsGroup.selectAll("circle.train").data(trainData, d => d.id);
        tPoints.enter().append("circle").attr("class", "train")
            .attr("r", 5).attr("fill", "rgba(0, 240, 255, 0.8)")
            .merge(tPoints).attr("cx", d => xScale(d.x)).attr("cy", d => yScale(d.y));
        tPoints.exit().remove();

        // Test points
        const sPoints = pointsGroup.selectAll("circle.test").data(testData, d => d.id);
        sPoints.enter().append("circle").attr("class", "test")
            .attr("r", 5).attr("fill", "rgba(255, 0, 85, 0.8)")
            .merge(sPoints).attr("cx", d => xScale(d.x)).attr("cy", d => yScale(d.y));
        sPoints.exit().remove();
    }

    async function startTraining() {
        isTraining = true;
        const btn = document.getElementById('btn-train-auto');
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Training...';
        btn.disabled = true;

        if (window.ReplayManager) window.ReplayManager.startNewSession('linear-regression');

        const xVals = trainData.map(p => p.x);
        const yVals = trainData.map(p => p.y);

        const xs = tf.tensor1d(xVals);
        const ys = tf.tensor1d(yVals);

        for (let i = 0; i < 50; i++) {
            optimizer.minimize(() => {
                const pred = predict(xs);
                return loss(pred, ys);
            });

            weight = w_tensor.dataSync()[0];
            bias = b_tensor.dataSync()[0];

            updateVisuals();

            if (window.MetricsPanel) {
                window.MetricsPanel.update({ epoch: i, loss: calculateMSE(trainData) });
            }

            await tf.nextFrame();
            await new Promise(r => setTimeout(r, 30));
        }

        xs.dispose();
        ys.dispose();
        isTraining = false;
        btn.textContent = "Train Model";
        btn.disabled = false;

        const replayContainer = document.getElementById('replay-container');
        const replaySlider = document.getElementById('replay-slider');
        if (replayContainer && replaySlider) {
            replayContainer.classList.remove('hidden');
            replaySlider.max = window.ReplayManager.getLength() - 1;
            replaySlider.value = replaySlider.max;
        }

        if (window.Gamification) window.Gamification.addXP(15);
    }

    return {
        init,
        destroy
    };
})();
