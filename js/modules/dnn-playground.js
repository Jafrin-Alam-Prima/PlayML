/**
 * PlayML - Deep NN Playground Module
 * Restored module to explore basic fully-connected neural networks visually.
 */

window.DNNPlaygroundModule = (function () {
    let model = null;
    let isTraining = false;

    // Architecture State
    let hiddenLayers = [4, 4];
    const inputNodes = 2; // Fixed for 2D visualization
    const outputNodes = 1; // Binary classification

    // Hyperparams
    let learningRate = 0.05;
    let activationFn = 'sigmoid';
    let epochs = 0;

    // XOR Dataset (scaled 0 to 1 for easier learning)
    const pointsData = [
        { x: 0.1, y: 0.1, label: 0 },
        { x: 0.9, y: 0.9, label: 0 },
        { x: 0.1, y: 0.9, label: 1 },
        { x: 0.9, y: 0.1, label: 1 }
    ];

    function init() {
        console.log("Initializing Deep NN Playground");
        hiddenLayers = [4, 4]; // Default state
        epochs = 0;

        setupListeners();
        renderLayerControls();
        buildModel();

        requestAnimationFrame(renderNetworkGraph);
        renderDecisionBoundary();
    }

    function destroy() {
        isTraining = false;
        if (model) {
            model.dispose();
            model = null;
        }
    }

    function setupListeners() {
        document.getElementById('dl-dnn-btn-add-layer').addEventListener('click', () => {
            if (hiddenLayers.length >= 4) {
                alert("Maximum 4 hidden layers allowed.");
                return;
            }
            hiddenLayers.push(4);
            renderLayerControls();
            buildModel();
            requestAnimationFrame(renderNetworkGraph);
        });

        document.getElementById('dl-dnn-lr-slider').addEventListener('input', (e) => {
            learningRate = parseFloat(e.target.value);
            document.getElementById('dl-dnn-lr-val').textContent = learningRate.toFixed(3);
            if (model && !isTraining) buildModel();
        });

        document.getElementById('dl-dnn-activation-select').addEventListener('change', (e) => {
            activationFn = e.target.value;
            buildModel();
            requestAnimationFrame(renderNetworkGraph);
        });

        document.getElementById('dl-dnn-btn-reset').addEventListener('click', () => {
            epochs = 0;
            document.getElementById('dl-dnn-epoch-display').textContent = epochs;
            document.getElementById('dl-dnn-loss-display').textContent = "0.000";
            buildModel();
            renderDecisionBoundary();
        });

        document.getElementById('dl-dnn-btn-train').addEventListener('click', () => {
            if (isTraining) {
                isTraining = false;
            } else {
                startTraining();
            }
        });
    }

    function renderLayerControls() {
        const container = document.getElementById('dl-dnn-layers-control');
        container.innerHTML = '';

        hiddenLayers.forEach((neurons, index) => {
            const div = document.createElement('div');
            div.className = 'metrics-card';
            div.style.display = 'flex';
            div.style.justifyContent = 'space-between';
            div.style.alignItems = 'center';
            div.style.padding = '0.5rem';

            div.innerHTML = `
                <div>Hidden Layer ${index + 1}</div>
                <div style="display:flex; align-items:center; gap:10px;">
                    <button class="btn btn-secondary" data-action="decrease" data-index="${index}" style="padding: 0.2rem 0.6rem;">-</button>
                    <span>${neurons} Nodes</span>
                    <button class="btn btn-secondary" data-action="increase" data-index="${index}" style="padding: 0.2rem 0.6rem;">+</button>
                    <button class="btn btn-outline" data-action="remove" data-index="${index}" style="padding: 0.2rem 0.6rem; color: #ff0055; border-color: #ff0055;"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
            container.appendChild(div);
        });

        container.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.currentTarget.dataset.action;
                const idx = parseInt(e.currentTarget.dataset.index);

                if (action === 'increase' && hiddenLayers[idx] < 8) {
                    hiddenLayers[idx]++;
                } else if (action === 'decrease' && hiddenLayers[idx] > 1) {
                    hiddenLayers[idx]--;
                } else if (action === 'remove') {
                    hiddenLayers.splice(idx, 1);
                }

                renderLayerControls();
                buildModel();
                requestAnimationFrame(renderNetworkGraph);
            });
        });
    }

    function buildModel() {
        if (model) {
            model.dispose();
        }

        model = tf.sequential();

        if (hiddenLayers.length === 0) {
            model.add(tf.layers.dense({ units: outputNodes, inputShape: [inputNodes], activation: 'sigmoid' }));
        } else {
            hiddenLayers.forEach((neurons, index) => {
                if (index === 0) {
                    model.add(tf.layers.dense({ units: neurons, inputShape: [inputNodes], activation: activationFn }));
                } else {
                    model.add(tf.layers.dense({ units: neurons, activation: activationFn }));
                }
            });
            model.add(tf.layers.dense({ units: outputNodes, activation: 'sigmoid' }));
        }

        model.compile({
            optimizer: tf.train.adam(learningRate),
            loss: 'meanSquaredError'
        });
    }

    async function startTraining() {
        isTraining = true;
        const btn = document.getElementById('dl-dnn-btn-train');
        btn.textContent = "Stop Training";
        btn.classList.replace('btn-primary', 'btn-secondary');

        // Clamp Dataset Input Points explicitly to [-5, 5] just in case
        const safeData = pointsData.map(p => {
            return [
                Math.max(-5, Math.min(5, p.x)),
                Math.max(-5, Math.min(5, p.y))
            ]
        });

        const xs = tf.tensor2d(safeData);
        // Ensure Label points are clamped safely
        const ys = tf.tensor2d(pointsData.map(p => [Math.max(0, Math.min(1, p.label))]));

        while (isTraining) {
            const h = await model.fit(xs, ys, {
                epochs: 10,
                shuffle: true,
                yieldEvery: 'never'
            });

            epochs += 10;
            // Catch infinite loss
            let currentLoss = h.history.loss[0];
            if (!isFinite(currentLoss) || currentLoss > 1000) {
                currentLoss = 1000; // clamp visual representation
            }

            document.getElementById('dl-dnn-epoch-display').textContent = epochs;
            document.getElementById('dl-dnn-loss-display').textContent = currentLoss.toFixed(4);

            renderDecisionBoundary();
            await tf.nextFrame();

            if (epochs >= 2000 || currentLoss < 0.005) {
                isTraining = false;
                break;
            }
        }

        xs.dispose();
        ys.dispose();

        btn.textContent = "Train Network";
        btn.classList.replace('btn-secondary', 'btn-primary');
    }

    function renderNetworkGraph() {
        const canvas = document.getElementById('dl-dnn-graph-canvas');
        if (!canvas) return;

        const container = canvas.parentElement;
        canvas.width = container.clientWidth * window.devicePixelRatio;
        canvas.height = container.clientHeight * window.devicePixelRatio;
        const ctx = canvas.getContext('2d');
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

        const w = container.clientWidth;
        const h = container.clientHeight;

        ctx.clearRect(0, 0, w, h);

        const architecture = [inputNodes, ...hiddenLayers, outputNodes];
        const numLayers = architecture.length;
        const layerSpacing = w / numLayers;
        const nodePositions = [];

        for (let l = 0; l < numLayers; l++) {
            const numNodes = architecture[l];
            const nodeSpacing = h / (numNodes + 1);
            const x = (l * layerSpacing) + (layerSpacing / 2);

            const layerNodes = [];
            for (let n = 0; n < numNodes; n++) {
                const y = (n + 1) * nodeSpacing;
                layerNodes.push({ x, y });

                ctx.beginPath();
                ctx.arc(x, y, 12, 0, Math.PI * 2);
                ctx.fillStyle = l === 0 ? 'rgba(0, 240, 255, 0.8)' :
                    l === numLayers - 1 ? 'rgba(255, 0, 85, 0.8)' :
                        'rgba(255, 255, 255, 0.8)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.2)';
                ctx.stroke();
            }
            nodePositions.push(layerNodes);
        }

        ctx.lineWidth = 1;
        for (let l = 0; l < numLayers - 1; l++) {
            const currentLayer = nodePositions[l];
            const nextLayer = nodePositions[l + 1];
            const offset = (Date.now() / 20) % 20;
            ctx.setLineDash(isTraining ? [5, 10] : []);
            ctx.lineDashOffset = -offset;

            for (let i = 0; i < currentLayer.length; i++) {
                for (let j = 0; j < nextLayer.length; j++) {
                    ctx.beginPath();
                    ctx.moveTo(currentLayer[i].x, currentLayer[i].y);
                    ctx.lineTo(nextLayer[j].x, nextLayer[j].y);
                    if (isTraining) {
                        ctx.strokeStyle = `rgba(0, 240, 255, ${Math.random() * 0.3 + 0.1})`;
                    } else {
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
                    }
                    ctx.stroke();
                }
            }
        }
        ctx.setLineDash([]);

        if (isTraining) {
            requestAnimationFrame(renderNetworkGraph);
        }
    }

    function renderDecisionBoundary() {
        const canvas = document.getElementById('dl-dnn-boundary-canvas');
        if (!canvas || !model) return;

        const container = canvas.parentElement;
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        const w = canvas.width;
        const h = canvas.height;
        const ctx = canvas.getContext('2d');

        const resolution = 40;
        const cellW = w / resolution;
        const cellH = h / resolution;

        tf.tidy(() => {
            const gridPoints = [];
            for (let y = 0; y < resolution; y++) {
                for (let x = 0; x < resolution; x++) {
                    const normX = x / (resolution - 1);
                    const normY = 1 - (y / (resolution - 1));
                    // Safely clamp these to [0,1] or mathematical bounds
                    gridPoints.push([Math.max(-5, Math.min(5, normX)), Math.max(-5, Math.min(5, normY))]);
                }
            }

            const gridTensor = tf.tensor2d(gridPoints);
            const preds = model.predict(gridTensor).dataSync();

            for (let y = 0; y < resolution; y++) {
                for (let x = 0; x < resolution; x++) {
                    const idx = y * resolution + x;

                    // Strictly clamp output probability array data
                    const val = Math.max(0, Math.min(1, preds[idx]));

                    const r = Math.floor(0 + val * 255);
                    const g = Math.floor(240 - val * 240);
                    const b = Math.floor(255 - val * 170);

                    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.5)`;
                    ctx.fillRect(x * cellW, y * cellH, Math.ceil(cellW), Math.ceil(cellH));
                }
            }
        });

        pointsData.forEach(p => {
            const px = p.x * w;
            const py = (1 - p.y) * h;
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fillStyle = p.label === 1 ? 'rgba(255, 0, 85, 1)' : 'rgba(0, 240, 255, 1)';
            ctx.fill();
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        });
    }

    return { init, destroy };
})();
