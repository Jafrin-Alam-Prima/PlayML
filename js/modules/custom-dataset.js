/**
 * PlayML - Draw Your Own Dataset Module
 */

window.CustomDatasetModule = (function() {
    let canvas, ctx, w, h;
    let dataPoints = [];
    let currentClass = 0; // 0 or 1
    
    let isTraining = false;
    let model = null;
    let modelType = 'logistic';

    function init() {
        console.log("Initializing Custom Dataset Module");
        canvas = document.getElementById('cd-canvas');
        if (!canvas) return;

        const container = canvas.parentElement;
        canvas.width = container.clientWidth * window.devicePixelRatio;
        canvas.height = container.clientHeight * window.devicePixelRatio;
        ctx = canvas.getContext('2d');
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        w = container.clientWidth;
        h = container.clientHeight;

        setupListeners();
        drawCanvas();
    }

    function destroy() {
        if (model) {
            model.dispose();
            model = null;
        }
        isTraining = false;
        dataPoints = [];
    }

    function setupListeners() {
        // Drawing tools
        const btn0 = document.getElementById('cd-btn-class0');
        const btn1 = document.getElementById('cd-btn-class1');
        
        btn0.addEventListener('click', () => {
            currentClass = 0;
            btn0.classList.add('active');
            btn0.style.boxShadow = '0 0 10px rgba(0, 240, 255, 0.5)';
            btn1.classList.remove('active');
            btn1.style.boxShadow = 'none';
        });

        btn1.addEventListener('click', () => {
            currentClass = 1;
            btn1.classList.add('active');
            btn1.style.boxShadow = '0 0 10px rgba(255, 0, 85, 0.5)';
            btn0.classList.remove('active');
            btn0.style.boxShadow = 'none';
        });

        // Initialize btn 0 glow
        btn0.style.boxShadow = '0 0 10px rgba(0, 240, 255, 0.5)';

        canvas.addEventListener('mousedown', (e) => {
            const rect = canvas.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width;
            const ny = 1 - ((e.clientY - rect.top) / rect.height);
            
            dataPoints.push({ x: nx, y: ny, label: currentClass });
            drawCanvas();
        });

        // Allow click and drag to paint multiple points
        let isDragging = false;
        canvas.addEventListener('mousedown', () => isDragging = true);
        window.addEventListener('mouseup', () => isDragging = false);
        canvas.addEventListener('mousemove', (e) => {
            if (isDragging) {
                // Add points periodically
                if (Math.random() > 0.5) {
                    const rect = canvas.getBoundingClientRect();
                    const nx = (e.clientX - rect.left) / rect.width;
                    const ny = 1 - ((e.clientY - rect.top) / rect.height);
                    
                    // add bit of noise to brush
                    const px = nx + (Math.random()-0.5)*0.03;
                    const py = ny + (Math.random()-0.5)*0.03;
                    
                    dataPoints.push({ x: px, y: py, label: currentClass });
                    drawCanvas();
                }
            }
        });

        document.getElementById('cd-btn-clear').addEventListener('click', () => {
            dataPoints = [];
            if (model) {
                model.dispose();
                model = null;
            }
            drawCanvas();
        });

        document.getElementById('cd-model-select').addEventListener('change', (e) => {
            modelType = e.target.value;
            // Reset boundary if architecture changes
            if (model) {
                model.dispose();
                model = null;
            }
            drawCanvas();
        });

        document.getElementById('cd-btn-train').addEventListener('click', () => {
            if (dataPoints.length === 0) {
                alert("Please draw some data points on the canvas first!");
                return;
            }
            if (!isTraining) {
                trainModel();
            } else {
                isTraining = false;
            }
        });
    }

    function buildModel() {
        if (model) model.dispose();

        model = tf.sequential();
        if (modelType === 'logistic') {
            model.add(tf.layers.dense({ units: 1, inputShape: [2], activation: 'sigmoid' }));
        } else {
            // Complex Neural Network for non-linear custom datasets
            model.add(tf.layers.dense({ units: 8, inputShape: [2], activation: 'relu' }));
            model.add(tf.layers.dense({ units: 8, activation: 'relu' }));
            model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));
        }

        model.compile({
            optimizer: tf.train.adam(0.1),
            loss: 'binaryCrossentropy'
        });
    }

    async function trainModel() {
        isTraining = true;
        
        buildModel();
        
        const btn = document.getElementById('cd-btn-train');
        btn.textContent = "Stop Training";
        btn.classList.replace('btn-primary', 'btn-secondary');

        const xs = tf.tensor2d(dataPoints.map(p => [p.x, p.y]));
        const ys = tf.tensor2d(dataPoints.map(p => [p.label]));

        let loops = 0;
        while (isTraining) {
            const h = await model.fit(xs, ys, {
                epochs: 5,
                yieldEvery: 'never'
            });

            loops++;
            const currentLoss = h.history.loss[0];
            document.getElementById('cd-loss-display').textContent = currentLoss.toFixed(4);

            drawCanvas();
            
            await tf.nextFrame();
            
            if (currentLoss < 0.05 || loops > 100) {
                isTraining = false;
                if (window.Gamification && loops > 5) window.Gamification.addXP(40);
                break;
            }
        }

        xs.dispose();
        ys.dispose();

        btn.textContent = "Train on Custom Data";
        btn.classList.replace('btn-secondary', 'btn-primary');
    }

    function drawCanvas() {
        if (!ctx) return;
        ctx.clearRect(0, 0, w, h);

        // Draw heatmap decision boundary if model exists
        if (model) {
            const res = 30; // Grid resolution
            const cellW = w / res;
            const cellH = h / res;
            
            tf.tidy(() => {
                const gridPoints = [];
                for (let y = 0; y < res; y++) {
                    for (let x = 0; x < res; x++) {
                        const nx = x / (res - 1);
                        const ny = 1 - (y / (res - 1));
                        gridPoints.push([nx, ny]);
                    }
                }
                
                const gridTensor = tf.tensor2d(gridPoints);
                const preds = model.predict(gridTensor).dataSync();
                
                for (let y = 0; y < res; y++) {
                    for (let x = 0; x < res; x++) {
                        const idx = y * res + x;
                        const val = preds[idx];
                        
                        const r = Math.floor(0 + val * 255);
                        const g = Math.floor(240 - val * 240);
                        const b = Math.floor(255 - val * 170);
                        
                        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.5)`;
                        ctx.fillRect(x * cellW, y * cellH, Math.ceil(cellW), Math.ceil(cellH));
                    }
                }
            });
        }

        // Draw data points
        dataPoints.forEach(p => {
            const px = p.x * w;
            const py = (1 - p.y) * h;
            ctx.beginPath();
            if (p.label === 1) { // Triangle for class 1
                ctx.moveTo(px, py - 6);
                ctx.lineTo(px - 6, py + 6);
                ctx.lineTo(px + 6, py + 6);
                ctx.closePath();
                ctx.fillStyle = 'rgba(255, 0, 85, 1)';
            } else { // Circle for class 0
                ctx.arc(px, py, 6, 0, Math.PI*2);
                ctx.fillStyle = 'rgba(0, 240, 255, 1)';
            }
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1;
            ctx.stroke();
        });
    }

    return { init, destroy };
})();
