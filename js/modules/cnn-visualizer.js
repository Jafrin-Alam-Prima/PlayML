/**
 * PlayML - CNN Laboratory
 * Interactive exploration of Convolution, Feature Maps, Pooling, and simple Shape Classification.
 */

window.CNNVisualizerModule = (function () {
    const GRID_SIZE = 28;
    const CONV_SIZE = 26; // 28 - 3 + 1 (valid padding)
    const POOL_SIZE = 13; // 26 / 2

    const KERNEL_PRESETS = {
        vertical: [
            [-1, 0, 1],
            [-2, 0, 2],
            [-1, 0, 1]
        ],
        horizontal: [
            [-1, -2, -1],
            [0, 0, 0],
            [1, 2, 1]
        ],
        diagonal: [
            [0, 1, 2],
            [-1, 0, 1],
            [-2, -1, 0]
        ],
        blur: [
            [0.11, 0.11, 0.11],
            [0.11, 0.11, 0.11],
            [0.11, 0.11, 0.11]
        ],
        sharpen: [
            [0, -1, 0],
            [-1, 5, -1],
            [0, -1, 0]
        ]
    };

    let state = {
        inputGrid: [],
        kernel: [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
        featureMap: [],
        pooledMap: [],
        animatingConv: false,
        animatingPool: false,
        convStep: 0,
        poolStep: 0,
        isDrawing: false,
        currentShape: null,
        animTimer: null
    };

    let shapeChart = null;

    function init() {
        console.log("Initializing CNN Laboratory");
        initState();
        setupKernelEditor();
        setupDrawing();
        setupControls();
        initChart();

        // Start with a random shape
        drawRandomShape();
    }

    function destroy() {
        stopAnimation();
        if (shapeChart) {
            shapeChart.destroy();
            shapeChart = null;
        }
    }

    function initState() {
        // state.inputGrid = Array(GRID_SIZE).fill(0).map(() => Array(GRID_SIZE).fill(0)); // Initialized in state declaration
        // state.featureMap = Array(CONV_SIZE).fill(0).map(() => Array(CONV_SIZE).fill(0)); // Initialized in state declaration
        // state.pooledMap = Array(POOL_SIZE).fill(0).map(() => Array(POOL_SIZE).fill(0)); // Initialized in state declaration
        // setKernel('vertical'); // Initialized in state declaration
        // Reset grids to empty
        state.inputGrid = Array(GRID_SIZE).fill(0).map(() => Array(GRID_SIZE).fill(0));
        state.featureMap = Array(CONV_SIZE).fill(0).map(() => Array(CONV_SIZE).fill(0));
        state.pooledMap = Array(POOL_SIZE).fill(0).map(() => Array(POOL_SIZE).fill(0));
        state.kernel = KERNEL_PRESETS['vertical'].map(row => [...row]);
        state.currentShape = 'none';
        state.hoverFeatureMap = null;
        renderInput();
        renderMaps();
    }

    /* =========================================================
       KERNEL EDITOR
    ========================================================= */
    function setupKernelEditor() {
        const grid = document.getElementById('cnn-kernel-grid');
        if (!grid) return;
        grid.innerHTML = '';

        for (let y = 0; y < 3; y++) {
            for (let x = 0; x < 3; x++) {
                const input = document.createElement('input');
                input.type = 'text';
                input.dataset.y = y;
                input.dataset.x = x;
                input.value = state.kernel[y][x];
                input.addEventListener('input', (e) => {
                    const val = parseFloat(e.target.value);
                    if (!isNaN(val)) {
                        state.kernel[y][x] = val;
                        computeFullPass();
                    }
                });
                grid.appendChild(input);
            }
        }

        const sel = document.getElementById('cnn-filter-select');
        if (sel) {
            sel.addEventListener('change', (e) => {
                setKernel(e.target.value);
            });
        }
    }

    function setKernel(presetName) {
        const preset = KERNEL_PRESETS[presetName];
        if (!preset) return;
        state.kernel = preset.map(row => [...row]);
        updateKernelUI();
        computeFullPass();
    }

    function updateKernelUI() {
        const inputs = document.querySelectorAll('#cnn-kernel-grid input');
        if (!inputs.length) return;
        inputs.forEach(input => {
            const y = parseInt(input.dataset.y);
            const x = parseInt(input.dataset.x);
            input.value = state.kernel[y][x];
        });
    }

    /* =========================================================
       DRAWING & SHAPES
    ========================================================= */
    function setupDrawing() {
        const canvas = document.getElementById('cnn-input-canvas');
        if (!canvas) return;

        function getParams(e) {
            const rect = canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            let nx = (clientX - rect.left) / rect.width;
            let ny = (clientY - rect.top) / rect.height;
            return {
                gridX: Math.floor(nx * GRID_SIZE),
                gridY: Math.floor(ny * GRID_SIZE)
            };
        }

        function drawAt(e) {
            if (!state.isDrawing) return;
            const { gridX, gridY } = getParams(e);

            // Draw a slightly soft brush (3x3)
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const gx = gridX + dx;
                    const gy = gridY + dy;
                    if (gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE) {
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        const intensity = dist === 0 ? 1.0 : 0.5;
                        state.inputGrid[gy][gx] = Math.min(1.0, state.inputGrid[gy][gx] + intensity);
                    }
                }
            }
            renderInput();
            computeFullPass();
        }

        canvas.addEventListener('mousedown', (e) => { state.isDrawing = true; drawAt(e); });
        window.addEventListener('mouseup', () => { state.isDrawing = false; });
        canvas.addEventListener('mousemove', drawAt);

        canvas.addEventListener('touchstart', (e) => { e.preventDefault(); state.isDrawing = true; drawAt(e); });
        window.addEventListener('touchend', () => { state.isDrawing = false; });
        canvas.addEventListener('touchmove', (e) => { e.preventDefault(); drawAt(e); });
    }

    function drawRandomShape() {
        state.inputGrid = Array(GRID_SIZE).fill(0).map(() => Array(GRID_SIZE).fill(0));
        const shapes = ['circle', 'square', 'triangle', 'star'];
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        state.currentShape = shape;

        const cx = GRID_SIZE / 2;
        const cy = GRID_SIZE / 2;

        if (shape === 'circle') {
            const r = 8;
            for (let y = 0; y < GRID_SIZE; y++) {
                for (let x = 0; x < GRID_SIZE; x++) {
                    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
                    if (Math.abs(dist - r) < 1.5) state.inputGrid[y][x] = 1;
                }
            }
        } else if (shape === 'square') {
            const s = 14;
            for (let y = 0; y < GRID_SIZE; y++) {
                for (let x = 0; x < GRID_SIZE; x++) {
                    const dx = Math.abs(x - cx);
                    const dy = Math.abs(y - cy);
                    if (dx < s / 2 && dy < s / 2 && (dx > s / 2 - 2 || dy > s / 2 - 2)) {
                        state.inputGrid[y][x] = 1;
                    }
                }
            }
        } else if (shape === 'triangle') {
            const size = 16;
            for (let y = 0; y < GRID_SIZE; y++) {
                for (let x = 0; x < GRID_SIZE; x++) {
                    const dx = Math.abs(x - cx);
                    const dy = y - (cy - size / 2 + 2);
                    // y proportional to dx
                    if (dy >= 0 && dy < size) {
                        const targetX = dy * 0.6;
                        if (Math.abs(dx - targetX) < 1.5 || (dy > size - 2 && dx < size * 0.6)) {
                            state.inputGrid[y][x] = 1;
                        }
                    }
                }
            }
        } else if (shape === 'star') {
            // Simplified cross/star structure
            for (let y = 0; y < GRID_SIZE; y++) {
                for (let x = 0; x < GRID_SIZE; x++) {
                    const dx = Math.abs(x - cx);
                    const dy = Math.abs(y - cy);
                    if ((dx < 1.5 && dy < 10) || (dy < 1.5 && dx < 10) || (Math.abs(dx - dy) < 1.5 && dx < 7)) {
                        state.inputGrid[y][x] = 1;
                    }
                }
            }
        }

        renderInput();
        computeFullPass();
    }

    /* =========================================================
       MATH & CLASSIFICATION
    ========================================================= */
    function convolvePoint(ix, iy, kernelArr) {
        let sum = 0;
        for (let ky = 0; ky < 3; ky++) {
            for (let kx = 0; kx < 3; kx++) {
                sum += (state.inputGrid[iy + ky][ix + kx] || 0) * kernelArr[ky][kx];
            }
        }
        return Math.max(0, sum); // ReLU
    }

    function poolPoint(ix, iy, sourceMap) {
        let maxVal = 0;
        for (let py = 0; py < 2; py++) {
            for (let px = 0; px < 2; px++) {
                const val = sourceMap[iy * 2 + py][ix * 2 + px] || 0;
                if (val > maxVal) maxVal = val;
            }
        }
        return maxVal;
    }

    function computeFullPass() {
        // Full convolution
        for (let y = 0; y < CONV_SIZE; y++) {
            for (let x = 0; x < CONV_SIZE; x++) {
                state.featureMap[y][x] = convolvePoint(x, y, state.kernel);
            }
        }

        // Full Pool
        for (let y = 0; y < POOL_SIZE; y++) {
            for (let x = 0; x < POOL_SIZE; x++) {
                state.pooledMap[y][x] = poolPoint(x, y, state.featureMap);
            }
        }

        if (!state.animatingConv && !state.animatingPool) {
            renderMaps();
            classifyShape();
        }
    }

    function classifyShape() {
        if (!shapeChart) return;

        // Heuristic classification based on simple symmetry properties of the input
        let minX = GRID_SIZE, maxX = -1, minY = GRID_SIZE, maxY = -1;
        let mass = 0, cx = 0, cy = 0;

        for (let y = 0; y < GRID_SIZE; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
                const v = state.inputGrid[y][x];
                if (v > 0.1) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                    mass += v;
                    cx += x * v;
                    cy += y * v;
                }
            }
        }

        let isCirc = 10, isSq = 10, isTri = 10, isStar = 10;

        if (mass > 5) {
            cx /= mass;
            cy /= mass;
            const w = maxX - minX;
            const h = maxY - minY;
            const bbCenterX = (minX + maxX) / 2;
            const bbCenterY = (minY + maxY) / 2;
            const r = (w + h) / 4;

            let edgePerimeter = 0;
            let centerCross = 0;
            let circlePerimeter = 0;

            for (let y = 0; y < GRID_SIZE; y++) {
                for (let x = 0; x < GRID_SIZE; x++) {
                    const v = state.inputGrid[y][x];
                    if (v > 0.1) {
                        const dx = Math.abs(x - bbCenterX);
                        const dy = Math.abs(y - bbCenterY);
                        const dist = Math.sqrt(dx * dx + dy * dy);

                        // Square: mass on bounding box edges
                        if (Math.abs(x - minX) < 2 || Math.abs(x - maxX) < 2 || Math.abs(y - minY) < 2 || Math.abs(y - maxY) < 2) {
                            edgePerimeter += v;
                        }
                        // Star: mass on horizontal/vertical cross or strict diagonals
                        if (dx < 2 || dy < 2 || Math.abs(dx - dy) < 2) {
                            centerCross += v;
                        }
                        // Circle: mass at distance r
                        if (Math.abs(dist - r) < 2.5) {
                            circlePerimeter += v;
                        }
                    }
                }
            }

            isSq = (edgePerimeter / mass) * 100;
            isCirc = (circlePerimeter / mass) * 100;
            isStar = (centerCross / mass) * 100;
            // Triangle: mass is heavily concentrated at the bottom compared to bounding box center
            isTri = (cy > bbCenterY + h * 0.05) ? 90 : 10;

            // Apply competitive inhibition (boost strongest signal)
            if (isTri > 70 && isStar < 75) { isSq *= 0.3; isCirc *= 0.3; isStar *= 0.3; isTri *= 1.5; }
            else if (isStar > 60 && isSq < 50) { isSq *= 0.3; isCirc *= 0.3; isTri *= 0.3; isStar *= 1.5; }
            else if (isSq > 50) { isCirc *= 0.3; isStar *= 0.3; isTri *= 0.3; isSq *= 1.5; }
            else if (isCirc > 50) { isSq *= 0.3; isStar *= 0.3; isTri *= 0.3; isCirc *= 1.5; }

            // Add slight noise for visual activity
            const noise = () => Math.random() * 5;
            isCirc += noise(); isSq += noise(); isTri += noise(); isStar += noise();
        }

        const sum = isCirc + isSq + isTri + isStar || 1;
        const probs = [isCirc / sum, isSq / sum, isTri / sum, isStar / sum];

        shapeChart.data.datasets[0].data = probs;

        const bestIdx = probs.indexOf(Math.max(...probs));
        const colors = probs.map((p, i) => i === bestIdx ? 'rgba(0, 240, 255, 0.9)' : 'rgba(255, 255, 255, 0.2)');
        shapeChart.data.datasets[0].backgroundColor = colors;

        shapeChart.update();
    }

    /* =========================================================
       RENDERING
    ========================================================= */
    function renderInput() {
        const c = document.getElementById('cnn-input-canvas');
        if (!c) return;
        const ctx = c.getContext('2d');
        const sX = c.width / GRID_SIZE;
        const sY = c.height / GRID_SIZE;
        ctx.clearRect(0, 0, c.width, c.height);

        for (let y = 0; y < GRID_SIZE; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
                const v = state.inputGrid[y][x];
                if (v > 0) {
                    const dim = state.hoverFeatureMap ? 70 : 255;
                    const shade = Math.min(dim, Math.floor(v * 255));
                    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
                    ctx.fillRect(x * sX, y * sY, sX + 1, sY + 1);
                }
            }
        }

        if (state.hoverFeatureMap) {
            let maxVal = 0.001;
            for (let y = 0; y < CONV_SIZE; y++) {
                for (let x = 0; x < CONV_SIZE; x++) {
                    if (state.hoverFeatureMap[y][x] > maxVal) maxVal = state.hoverFeatureMap[y][x];
                }
            }
            ctx.globalCompositeOperation = "screen";
            for (let y = 0; y < CONV_SIZE; y++) {
                for (let x = 0; x < CONV_SIZE; x++) {
                    const v = state.hoverFeatureMap[y][x];
                    if (v > maxVal * 0.3) {
                        const intensity = v / maxVal;
                        ctx.fillStyle = `rgba(0, 240, 255, ${intensity * 0.8})`;
                        ctx.fillRect(x * sX, y * sY, sX * 3, sY * 3);
                    }
                }
            }
            ctx.globalCompositeOperation = "source-over";
        }
    }

    function renderMaps() {
        renderFeatureMap('cnn-primary-feature-map', state.featureMap, CONV_SIZE, CONV_SIZE * CONV_SIZE);
        renderFeatureMap('cnn-pool-input-map', state.featureMap, CONV_SIZE, CONV_SIZE * CONV_SIZE);
        renderFeatureMap('cnn-pooled-map', state.pooledMap, POOL_SIZE, POOL_SIZE * POOL_SIZE);
    }

    function getHeatmapColor(v, max) {
        if (max === 0) return 'rgb(0,0,0)';
        const t = Math.max(0, Math.min(1, v / max));
        // Neon gradient: Black -> Purple(75,0,130) -> Magenta(255,0,255) -> Orange(255,165,0) -> Yellow(255,255,0) -> White
        if (t < 0.2) return `rgb(${Math.floor(t * 5 * 75)}, 0, ${Math.floor(t * 5 * 130)})`;
        if (t < 0.4) { const x = (t - 0.2) * 5; return `rgb(${Math.floor(75 + x * 180)}, 0, ${Math.floor(130 + x * 125)})`; }
        if (t < 0.6) { const x = (t - 0.4) * 5; return `rgb(255, ${Math.floor(x * 165)}, ${Math.floor(255 - x * 255)})`; }
        if (t < 0.8) { const x = (t - 0.6) * 5; return `rgb(255, ${Math.floor(165 + x * 90)}, 0)`; }
        const x = (t - 0.8) * 5; return `rgb(255, 255, ${Math.floor(x * 255)})`;
    }

    function renderFeatureMap(canvasId, grid, size, renderLimit) {
        const c = document.getElementById(canvasId);
        if (!c) return;
        const ctx = c.getContext('2d');
        const sX = c.width / size;
        const sY = c.height / size;
        ctx.clearRect(0, 0, c.width, c.height);

        let maxVal = 0.001;
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                if (grid[y][x] > maxVal) maxVal = grid[y][x];
            }
        }

        let count = 0;
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                if (++count > renderLimit) return;
                const v = grid[y][x];
                if (v > 0) {
                    ctx.fillStyle = getHeatmapColor(v, maxVal);
                    ctx.fillRect(x * sX, y * sY, sX + 0.5, sY + 0.5);
                }
            }
        }
    }

    /* =========================================================
       ANIMATIONS
    ========================================================= */
    function stopAnimation() {
        if (state.animTimer) clearInterval(state.animTimer);
        state.animatingConv = false;
        state.animatingPool = false;

        document.getElementById('cnn-conv-sliding-window').style.display = 'none';
        document.getElementById('cnn-pool-sliding-window').style.display = 'none';

        const tooltipConv = document.getElementById('cnn-math-tooltip');
        if (tooltipConv) tooltipConv.classList.remove('visible');

        const tooltipPool = document.getElementById('cnn-pool-math-tooltip');
        if (tooltipPool) tooltipPool.classList.remove('visible');
    }

    function startConvAnimation() {
        stopAnimation();
        state.animatingConv = true;
        state.convStep = 0;

        const w = document.getElementById('cnn-conv-sliding-window');
        const c = document.getElementById('cnn-input-canvas');
        const tooltip = document.getElementById('cnn-math-tooltip');
        w.style.display = 'grid';

        const cellW = c.width / GRID_SIZE;
        const cellH = c.height / GRID_SIZE;
        w.style.width = `${cellW * 3}px`;
        w.style.height = `${cellH * 3}px`;

        clearMap('cnn-primary-feature-map');

        state.animTimer = setInterval(() => {
            const y = Math.floor(state.convStep / CONV_SIZE);
            const x = state.convStep % CONV_SIZE;

            w.style.transform = `translate(${x * cellW}px, ${y * cellH}px)`;

            // Math evaluation for tooltip
            let mathString = "";
            let sum = 0;
            for (let ky = 0; ky < 3; ky++) {
                for (let kx = 0; kx < 3; kx++) {
                    const px = state.inputGrid[y + ky][x + kx] || 0;
                    const kv = state.kernel[ky][kx];
                    sum += px * kv;
                }
            }
            const outVal = Math.max(0, sum).toFixed(1);
            tooltip.innerHTML = `&Sigma; = ${outVal}`;
            tooltip.classList.add('visible');

            renderFeatureMap('cnn-primary-feature-map', state.featureMap, CONV_SIZE, state.convStep + 1);

            if (++state.convStep >= CONV_SIZE * CONV_SIZE) {
                stopAnimation();
                renderMaps();
            }
        }, 12);
    }

    function startPoolAnimation() {
        stopAnimation();
        state.animatingPool = true;
        state.poolStep = 0;

        const w = document.getElementById('cnn-pool-sliding-window');
        const c = document.getElementById('cnn-pool-input-map');
        const tooltip = document.getElementById('cnn-pool-math-tooltip');
        w.style.display = 'grid';

        const cellW = c.width / CONV_SIZE;
        const cellH = c.height / CONV_SIZE;
        w.style.width = `${cellW * 2}px`;
        w.style.height = `${cellH * 2}px`;

        clearMap('cnn-pooled-map');

        state.animTimer = setInterval(() => {
            const y = Math.floor(state.poolStep / POOL_SIZE);
            const x = state.poolStep % POOL_SIZE;

            w.style.transform = `translate(${(x * 2) * cellW}px, ${(y * 2) * cellH}px)`;

            let maxV = 0;
            for (let ky = 0; ky < 2; ky++) {
                for (let kx = 0; kx < 2; kx++) {
                    const py = (y * 2) + ky;
                    const px = (x * 2) + kx;
                    const v = (state.featureMap[py] && state.featureMap[py][px]) ? state.featureMap[py][px] : 0;
                    if (v > maxV) maxV = v;
                }
            }
            if (tooltip) {
                tooltip.innerHTML = `Max = ${maxV.toFixed(2)}`;
                tooltip.classList.add('visible');
            }

            renderFeatureMap('cnn-pooled-map', state.pooledMap, POOL_SIZE, state.poolStep + 1);

            if (++state.poolStep >= POOL_SIZE * POOL_SIZE) {
                stopAnimation();
                renderMaps();
                classifyShape();
            }
        }, 30);
    }

    function clearMap(id) {
        const c = document.getElementById(id);
        if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height);
    }

    /* =========================================================
       MULTI FEATURE EXTRACTION
    ========================================================= */
    function extractMultipleFeatures() {
        stopAnimation();
        const grid = document.getElementById('cnn-multi-feature-grid');
        grid.innerHTML = '';

        const kernels = ['vertical', 'horizontal', 'diagonal', 'sharpen'];

        kernels.forEach(kName => {
            const kernel = KERNEL_PRESETS[kName];
            const tMap = Array(CONV_SIZE).fill(0).map(() => Array(CONV_SIZE).fill(0));

            for (let y = 0; y < CONV_SIZE; y++) {
                for (let x = 0; x < CONV_SIZE; x++) {
                    let sum = 0;
                    for (let ky = 0; ky < 3; ky++) {
                        for (let kx = 0; kx < 3; kx++) {
                            sum += (state.inputGrid[y + ky][x + kx] || 0) * kernel[ky][kx];
                        }
                    }
                    tMap[y][x] = Math.max(0, sum);
                }
            }

            // Build Canvas
            const wrapper = document.createElement('div');
            wrapper.style.textAlign = 'center';
            wrapper.innerHTML = `
                <h4 style="font-size:0.8rem; margin-bottom:0.25rem;">${kName} filter</h4>
                <canvas width="120" height="120" style="background:#000; border:1px solid rgba(255,255,255,0.2); image-rendering:pixelated; border-radius:4px;"></canvas>
            `;
            const c = wrapper.querySelector('canvas');
            grid.appendChild(wrapper);

            // Render Heatmap directly
            const ctx = c.getContext('2d');
            const sX = 120 / CONV_SIZE;

            let mVal = 0.001;
            for (let y = 0; y < CONV_SIZE; y++) {
                for (let x = 0; x < CONV_SIZE; x++) {
                    if (tMap[y][x] > mVal) mVal = tMap[y][x];
                }
            }
            for (let y = 0; y < CONV_SIZE; y++) {
                for (let x = 0; x < CONV_SIZE; x++) {
                    const v = tMap[y][x];
                    if (v > 0) {
                        ctx.fillStyle = getHeatmapColor(v, mVal);
                        ctx.fillRect(x * sX, y * sX, sX + 0.5, sX + 0.5);
                    }
                }
            }

            c.style.cursor = 'crosshair';
            c.addEventListener('mouseenter', () => {
                state.hoverFeatureMap = tMap;
                renderInput();
            });
            c.addEventListener('mouseleave', () => {
                state.hoverFeatureMap = null;
                renderInput();
            });
        });
    }

    /* =========================================================
       CONTROLS & CHARTS
    ========================================================= */
    function setupControls() {
        document.getElementById('cnn-clear-btn')?.addEventListener('click', () => {
            state.inputGrid = Array(GRID_SIZE).fill(0).map(() => Array(GRID_SIZE).fill(0));
            renderInput();
            computeFullPass();
        });

        document.getElementById('cnn-generate-shape-btn')?.addEventListener('click', () => {
            drawRandomShape();
        });

        document.getElementById('cnn-play-conv-btn')?.addEventListener('click', startConvAnimation);
        document.getElementById('cnn-play-pool-btn')?.addEventListener('click', startPoolAnimation);
        document.getElementById('cnn-extract-features-btn')?.addEventListener('click', extractMultipleFeatures);
    }

    function initChart() {
        const c = document.getElementById('cnn-shape-chart');
        if (!c || !window.Chart) return;

        shapeChart = new Chart(c.getContext('2d'), {
            type: 'bar',
            data: {
                labels: ['Circle', 'Square', 'Triangle', 'Star'],
                datasets: [{
                    label: 'Probability',
                    data: [0, 0, 0, 0],
                    backgroundColor: 'rgba(255,255,255,0.2)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 300 },
                plugins: { legend: { display: false } },
                scales: { y: { min: 0, max: 1 } }
            }
        });
    }

    return { init, destroy };
})();

