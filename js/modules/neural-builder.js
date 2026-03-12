/**
 * PlayML - Neural Network Builder Module
 */

window.NeuralNetworkModule = (function() {
    let model = null;
    let isTraining = false;
    
    // Architecture State
    let hiddenLayers = [4, 4]; // e.g., 2 hidden layers with 4 neurons each
    const inputNodes = 2; // Fixed purely for 2D XOR visualization
    const outputNodes = 1; // Binary classification

    // Hyperparams
    let learningRate = 0.05;
    let activationFn = 'sigmoid'; // better default for XOR
    
    // Training State
    let epochs = 0;
    
    // XOR Dataset (scaled 0 to 1 for easier learning)
    const pointsData = [
        {x: 0.1, y: 0.1, label: 0},
        {x: 0.9, y: 0.9, label: 0},
        {x: 0.1, y: 0.9, label: 1},
        {x: 0.9, y: 0.1, label: 1}
    ];

    function init() {
        console.log("Initializing Neural Network Builder");
        hiddenLayers = [4, 4]; // Default state
        epochs = 0;
        
        setupListeners();
        renderLayerControls();
        buildModel();
        
        // Start render loops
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
        document.getElementById('nn-btn-add-layer').addEventListener('click', () => {
            if (hiddenLayers.length >= 4) {
                alert("Maximum 4 hidden layers allowed.");
                return;
            }
            hiddenLayers.push(4); // Default new layer has 4 neurons
            renderLayerControls();
            buildModel();
            requestAnimationFrame(renderNetworkGraph);
        });

        document.getElementById('nn-lr-slider').addEventListener('input', (e) => {
            learningRate = parseFloat(e.target.value);
            document.getElementById('nn-lr-val').textContent = learningRate.toFixed(3);
            if (model && !isTraining) buildModel(); // Recompile with new LR
        });

        document.getElementById('nn-activation-select').addEventListener('change', (e) => {
            activationFn = e.target.value;
            buildModel();
            requestAnimationFrame(renderNetworkGraph);
        });

        document.getElementById('nn-btn-reset-model').addEventListener('click', () => {
            epochs = 0;
            document.getElementById('nn-epoch-display').textContent = epochs;
            document.getElementById('nn-loss-display').textContent = "0.000";
            buildModel();
            renderDecisionBoundary();
        });

        document.getElementById('nn-btn-train').addEventListener('click', () => {
            if (isTraining) {
                isTraining = false;
            } else {
                startTraining();
            }
        });
    }

    function renderLayerControls() {
        const container = document.getElementById('nn-layers-control');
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

        // Attach dynamic button listeners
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
            // Direct logistic regression
            model.add(tf.layers.dense({ units: outputNodes, inputShape: [inputNodes], activation: 'sigmoid' }));
        } else {
            // Add hidden layers
            hiddenLayers.forEach((neurons, index) => {
                if (index === 0) {
                    model.add(tf.layers.dense({ units: neurons, inputShape: [inputNodes], activation: activationFn }));
                } else {
                    model.add(tf.layers.dense({ units: neurons, activation: activationFn }));
                }
            });
            // Output layer
            model.add(tf.layers.dense({ units: outputNodes, activation: 'sigmoid' }));
        }

        // Use Adam optimizer for faster convergence on XOR
        model.compile({
            optimizer: tf.train.adam(learningRate),
            loss: 'meanSquaredError' // Or binaryCrossentropy. MSE visually updates smoother for this viz.
        });
        
        console.log("Model compiled with architecture:", [inputNodes, ...hiddenLayers, outputNodes]);
    }

    async function startTraining() {
        isTraining = true;
        
        const btn = document.getElementById('nn-btn-train');
        btn.textContent = "Stop Training";
        btn.classList.replace('btn-primary', 'btn-secondary');

        // Prepare Tensors
        const xs = tf.tensor2d(pointsData.map(p => [p.x, p.y]));
        const ys = tf.tensor2d(pointsData.map(p => [p.label]));

        while (isTraining) {
            const h = await model.fit(xs, ys, {
                epochs: 10,  // train in small batches to update UI
                shuffle: true,
                yieldEvery: 'never' // We yield manually
            });

            epochs += 10;
            const currentLoss = h.history.loss[0];
            
            document.getElementById('nn-epoch-display').textContent = epochs;
            document.getElementById('nn-loss-display').textContent = currentLoss.toFixed(4);

            // Update visualizations
            renderDecisionBoundary();
            
            // Allow UI string and graph to render
            await tf.nextFrame();
            
            if (epochs >= 2000 || currentLoss < 0.005) {
                isTraining = false;
                if (window.Gamification) window.Gamification.addXP(30);
                break;
            }
        }

        xs.dispose();
        ys.dispose();

        btn.textContent = "Train Network";
        btn.classList.replace('btn-secondary', 'btn-primary');
    }

    function renderNetworkGraph() {
        const canvas = document.getElementById('nn-graph-canvas');
        if (!canvas) return;
        
        // Ensure high-DPI scaling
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

        // Draw Nodes and calculate positions
        for (let l = 0; l < numLayers; l++) {
            const numNodes = architecture[l];
            const nodeSpacing = h / (numNodes + 1);
            const x = (l * layerSpacing) + (layerSpacing / 2);
            
            const layerNodes = [];
            for (let n = 0; n < numNodes; n++) {
                const y = (n + 1) * nodeSpacing;
                layerNodes.push({x, y});
                
                // Draw Node
                ctx.beginPath();
                ctx.arc(x, y, 12, 0, Math.PI * 2);
                ctx.fillStyle = l === 0 ? 'rgba(0, 240, 255, 0.8)' : 
                                l === numLayers-1 ? 'rgba(255, 0, 85, 0.8)' : 
                                'rgba(255, 255, 255, 0.8)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.2)';
                ctx.stroke();
            }
            nodePositions.push(layerNodes);
        }

        // Draw Links
        ctx.lineWidth = 1;
        for (let l = 0; l < numLayers - 1; l++) {
            const currentLayer = nodePositions[l];
            const nextLayer = nodePositions[l+1];
            
            // To animate signal flow, we use a simple time-based dashed line offset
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
        ctx.setLineDash([]); // Reset
        
        // Loop if training to keep arrows moving
        if (isTraining) {
            requestAnimationFrame(renderNetworkGraph);
        }
    }

    function renderDecisionBoundary() {
        const canvas = document.getElementById('nn-boundary-canvas');
        if (!canvas || !model) return;
        
        const container = canvas.parentElement;
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        const w = canvas.width;
        const h = canvas.height;
        const ctx = canvas.getContext('2d');
        
        // Create an image data grid (e.g. 50x50 resolution for the heatmap)
        const resolution = 40; 
        const cellW = w / resolution;
        const cellH = h / resolution;
        
        tf.tidy(() => {
            // Generate grid of points
            const gridPoints = [];
            for (let y = 0; y < resolution; y++) {
                for (let x = 0; x < resolution; x++) {
                    const normX = x / (resolution - 1);
                    const normY = 1 - (y / (resolution - 1)); // Canvas reverse Y
                    gridPoints.push([normX, normY]);
                }
            }
            
            const gridTensor = tf.tensor2d(gridPoints);
            const preds = model.predict(gridTensor).dataSync();
            
            // Draw Heatmap cells
            for (let y = 0; y < resolution; y++) {
                for (let x = 0; x < resolution; x++) {
                    const idx = y * resolution + x;
                    const val = preds[idx];
                    
                    // Mix Cyan (0) and Pink (1)
                    const r = Math.floor(0 + val * 255);
                    const g = Math.floor(240 - val * 240);
                    const b = Math.floor(255 - val * 170);
                    
                    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.5)`;
                    ctx.fillRect(x * cellW, y * cellH, Math.ceil(cellW), Math.ceil(cellH));
                }
            }
        });

        // Draw underlying true data points
        pointsData.forEach(p => {
            const px = p.x * w;
            const py = (1 - p.y) * h;
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI*2);
            ctx.fillStyle = p.label === 1 ? 'rgba(255, 0, 85, 1)' : 'rgba(0, 240, 255, 1)';
            ctx.fill();
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        });
    }

    return { init, destroy };
})();
