/**
 * PlayML - Logistic Regression Module
 */

window.LogisticRegressionModule = (function () {
    let lossChart = null;

    // Model state
    let dataPoints = []; // {x1, x2, label: 0 or 1}
    let w1 = 1.0;
    let w2 = -1.0;
    let bias = 0.0;
    let lossHistory = [];

    // TFJS model variables
    let isTraining = false;
    let w_tensor = null;
    let b_tensor = null;
    const learningRate = 0.1; // Logistic usually needs a bit higher LR depending on scale
    let optimizer = null;

    // Predict probability given x
    function predict(x) {
        return tf.tidy(() => {
            // x dot w + b, then sigmoid
            return tf.sigmoid(x.matMul(w_tensor.expandDims(1)).add(b_tensor).squeeze());
        });
    }

    // Loss function: Binary Cross Entropy
    function loss(predictions, labels) {
        return tf.tidy(() => {
            // Add small epsilon to avoid log(0)
            const eps = 1e-7;
            const predsClipped = tf.clipByValue(predictions, eps, 1 - eps);
            const class1Log = labels.mul(tf.log(predsClipped));
            const class0Log = tf.scalar(1).sub(labels).mul(tf.log(tf.scalar(1).sub(predsClipped)));
            return tf.neg(class1Log.add(class0Log).mean());
        });
    }

    // Helper calculate loss manually for sliders
    function getDecisionBoundaryLine() {
        // Equation: w1*x1 + w2*x2 + b = 0 => x2 = (-w1*x1 - b) / w2
        if (Math.abs(w2) < 0.01) w2 = 0.01; // prevent divide by zero visually

        const xStart = 0;
        const yStart = (-w1 * xStart - bias) / w2;

        const xEnd = 20;
        const yEnd = (-w1 * xEnd - bias) / w2;

        return [{ x: xStart, y: yStart }, { x: xEnd, y: yEnd }];
    }

    function init() {
        console.log("Initializing Logistic Regression Module");
        if (!w_tensor) {
            w_tensor = tf.variable(tf.tensor1d([w1, w2]));
            b_tensor = tf.variable(tf.scalar(bias));
            optimizer = tf.train.adam(learningRate);
        }
        generateData();
        setupCharts();
        setupListeners();
        updateVisuals();
    }

    function destroy() {
        if (svg) d3.select('#d3-logistic').selectAll('*').remove();
        if (lossChart) lossChart.destroy();
        svg = null;
        lossChart = null;
        isTraining = false;
    }

    function generateData() {
        dataPoints = [];
        lossHistory = [];

        // Generate two clusters of points (Class 0 and Class 1)
        for (let i = 0; i < 40; i++) {
            // Class 0 (bottom left)
            dataPoints.push({
                id: i * 2,
                x1: 4 + Math.random() * 6,
                x2: 4 + Math.random() * 6,
                label: 0
            });
            // Class 1 (top right)
            dataPoints.push({
                id: i * 2 + 1,
                x1: 10 + Math.random() * 6,
                x2: 10 + Math.random() * 6,
                label: 1
            });
        }

        // Read starting values from sliders
        w1 = parseFloat(document.getElementById('lr-w1-slider').value) || 1.0;
        w2 = parseFloat(document.getElementById('lr-w2-slider').value) || -1.0;
        bias = parseFloat(document.getElementById('lr-b-slider').value) || 0.0;

        if (w_tensor) w_tensor.assign(tf.tensor1d([w1, w2]));
        if (b_tensor) b_tensor.assign(tf.scalar(bias));
    }

    let svg, xScale, yScale, xAxis, yAxis, linePath, pointsGroup;
    let width, height, margin;

    function setupCharts() {
        const container = document.getElementById('logistic-chart').parentElement;
        container.innerHTML = '<div id="d3-logistic" style="width:100%; height:100%; min-height:400px; display:flex; align-items:center; justify-content:center; position:relative;"></div>';

        const svgbW = 800;
        const svgbH = 400;
        margin = { top: 20, right: 30, bottom: 40, left: 50 };
        width = svgbW - margin.left - margin.right;
        height = svgbH - margin.top - margin.bottom;

        svg = d3.select("#d3-logistic")
            .append("svg")
            .attr("width", "100%")
            .attr("height", "100%")
            .attr("viewBox", `0 0 ${svgbW} ${svgbH}`)
            .append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        xScale = d3.scaleLinear()
            .domain([0, 20])
            .range([0, width]);

        yScale = d3.scaleLinear()
            .domain([0, 20])
            .range([height, 0]); // Correct for Canvas/SVG Y-inversion!

        xAxis = svg.append("g")
            .attr("transform", `translate(0,${height})`)
            .attr("class", "d3-axis")
            .call(d3.axisBottom(xScale).ticks(5));

        yAxis = svg.append("g")
            .attr("class", "d3-axis")
            .call(d3.axisLeft(yScale).ticks(5));

        // Axis labels
        svg.append("text")
            .attr("text-anchor", "end")
            .attr("x", width / 2 + margin.left)
            .attr("y", height + margin.top + 15)
            .attr("fill", "#f0f0f5")
            .text("Feature 1");

        svg.append("text")
            .attr("text-anchor", "end")
            .attr("transform", "rotate(-90)")
            .attr("y", -margin.left + 15)
            .attr("x", -margin.top - height / 2 + 20)
            .attr("fill", "#f0f0f5")
            .text("Feature 2");

        // Clip path for regression line
        svg.append("defs").append("clipPath")
            .attr("id", "clip-logistic")
            .append("rect")
            .attr("width", width)
            .attr("height", height);

        const chartBody = svg.append("g").attr("clip-path", "url(#clip-logistic)");

        linePath = chartBody.append("line")
            .attr("class", "regression-line")
            .attr("stroke", "rgba(255, 255, 255, 1)")
            .attr("stroke-dasharray", "5,5")
            .attr("stroke-width", 2);

        pointsGroup = chartBody.append("g");

        const lossChartCanvas = document.getElementById('lr-loss-chart');
        if (lossChartCanvas) {
            const lossCtx = lossChartCanvas.getContext('2d');
            if (lossChart) lossChart.destroy();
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
                    color: '#f0f0f5',
                    scales: {
                        x: { display: false },
                        y: { grid: { color: 'rgba(255, 255, 255, 0.1)' } }
                    },
                    plugins: { legend: { display: false } },
                    animation: { duration: 0 }
                }
            });
        }

        styleD3Axes();
    }

    function styleD3Axes() {
        d3.selectAll('.d3-axis path, .d3-axis line')
            .style('stroke', 'rgba(255, 255, 255, 0.2)');
        d3.selectAll('.d3-axis text')
            .style('fill', 'rgba(255, 255, 255, 0.7)');
    }

    function updateD3Visuals() {
        if (!svg) return;

        // Equation: w1*x1 + w2*x2 + b = 0 => x2 = (-w1*x1 - b) / w2
        let localW2 = w2;
        if (Math.abs(localW2) < 0.01) localW2 = 0.01;

        const xStart = 0;
        const yStart = (-w1 * xStart - bias) / localW2;

        const xEnd = 20;
        const yEnd = (-w1 * xEnd - bias) / localW2;

        linePath
            .attr("x1", xScale(xStart))
            .attr("y1", yScale(yStart))
            .attr("x2", xScale(xEnd))
            .attr("y2", yScale(yEnd));

        const points = pointsGroup.selectAll(".data-point").data(dataPoints, d => d.id);

        const enterSelection = points.enter()
            .append("path")
            .attr("class", "data-point")
            .attr("fill", d => d.label === 1 ? "rgba(255, 0, 85, 0.8)" : "rgba(0, 240, 255, 0.8)")
            .attr("stroke", d => d.label === 1 ? "rgba(255, 0, 85, 1)" : "rgba(0, 240, 255, 1)")
            // Use arc/circle for class 0, and triangle for class 1
            .attr("d", d => {
                if (d.label === 0) {
                    return d3.symbol().type(d3.symbolCircle).size(150)();
                } else {
                    return d3.symbol().type(d3.symbolTriangle).size(150)();
                }
            })
            .attr("transform", d => `translate(${xScale(d.x1)},${yScale(d.x2)})`);

        points.merge(enterSelection)
            .attr("transform", d => `translate(${xScale(d.x1)},${yScale(d.x2)})`);

        points.exit().remove();
    }

    function setupListeners() {
        const attachSlider = (id, varName, displayId) => {
            document.getElementById(id).addEventListener('input', (e) => {
                if (isTraining) return;
                const val = parseFloat(e.target.value);
                if (varName === 'w1') w1 = val;
                if (varName === 'w2') w2 = val;
                if (varName === 'b') bias = val;

                document.getElementById(displayId).textContent = val.toFixed(2);
                updateVisualsFromManual();
            });
        };

        attachSlider('lr-w1-slider', 'w1', 'lr-w1-val');
        attachSlider('lr-w2-slider', 'w2', 'lr-w2-val');
        attachSlider('lr-b-slider', 'b', 'lr-b-val');

        document.getElementById('lr-btn-reset-data').addEventListener('click', () => {
            generateData();
            updateUILayout();
        });

        document.getElementById('lr-btn-train-auto').addEventListener('click', () => {
            if (!isTraining) startTraining();
        });
    }

    async function evaluateCurrentLoss() {
        // Evaluate using TFJS exactly
        const xsTensor = tf.tensor2d(dataPoints.map(p => [p.x1, p.x2]));
        const ysTensor = tf.tensor1d(dataPoints.map(p => p.label));

        const preds = predict(xsTensor);
        const l = loss(preds, ysTensor);
        const val = await l.data();

        xsTensor.dispose();
        ysTensor.dispose();
        preds.dispose();
        l.dispose();

        return val[0];
    }

    async function updateVisualsFromManual() {
        // Sync manual sliders to tensors before evaluating loss
        if (w_tensor) w_tensor.assign(tf.tensor1d([w1, w2]));
        if (b_tensor) b_tensor.assign(tf.scalar(bias));
        updateUILayout();
    }

    async function updateUILayout() {
        if (!svg) return;

        // Update Text
        document.getElementById('lr-w1-val').textContent = w1.toFixed(2);
        document.getElementById('lr-w2-val').textContent = w2.toFixed(2);
        document.getElementById('lr-b-val').textContent = bias.toFixed(2);

        document.getElementById('lr-w1-slider').value = w1;
        document.getElementById('lr-w2-slider').value = w2;
        document.getElementById('lr-b-slider').value = bias;

        // Render points and decision boundary
        updateD3Visuals();

        // Evaluate Loss
        const currentLoss = await evaluateCurrentLoss();
        document.getElementById('lr-loss-display').textContent = currentLoss.toFixed(3);

        if (lossHistory.length > 50) lossHistory.shift();
        lossHistory.push(currentLoss);

        if (lossChart) {
            lossChart.data.labels = lossHistory.map((_, i) => i);
            lossChart.data.datasets[0].data = lossHistory;
            lossChart.update();
        }
    }

    async function startTraining() {
        isTraining = true;
        const btn = document.getElementById('lr-btn-train-auto');
        btn.textContent = "Training...";
        btn.disabled = true;

        const xs = tf.tensor2d(dataPoints.map(p => [p.x1, p.x2]));
        const ys = tf.tensor1d(dataPoints.map(p => p.label));

        const epochs = 80;

        for (let i = 0; i < epochs; i++) {
            optimizer.minimize(() => {
                const pred = predict(xs);
                return loss(pred, ys);
            });

            const ws = await w_tensor.data();
            w1 = ws[0];
            w2 = ws[1];
            bias = (await b_tensor.data())[0];

            await updateUILayout();

            await tf.nextFrame();
            await new Promise(r => setTimeout(r, 30));
        }

        xs.dispose();
        ys.dispose();

        isTraining = false;
        btn.textContent = "Train (Gradient Descent)";
        btn.disabled = false;

        if (window.Gamification) {
            window.Gamification.addXP(20);
        }
    }

    return { init, destroy };
})();
