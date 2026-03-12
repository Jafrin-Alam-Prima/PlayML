/**
 * PlayML - Activation Explorer Module
 * Standalone module to explore activation functions interactively.
 */

window.ActivationExplorerModule = (function () {
    let activationCurveChart = null;
    let softmaxChart = null;

    function init() {
        console.log("Initializing Activation Explorer Module");
        setupActivationControls();
        initActivationCurveChart();
        initSoftmaxChart();
        updateActivationCurve();
        updateSoftmaxChart();
    }

    function destroy() {
        if (activationCurveChart) {
            activationCurveChart.destroy();
            activationCurveChart = null;
        }
        if (softmaxChart) {
            softmaxChart.destroy();
            softmaxChart = null;
        }
        console.log("Activation Explorer Module destroyed");
    }

    function setupActivationControls() {
        const select = document.getElementById('dl-activation-select');
        const slider = document.getElementById('dl-activation-input-slider');
        const valEl = document.getElementById('dl-activation-input-val');

        slider.addEventListener('input', () => {
            valEl.textContent = parseFloat(slider.value).toFixed(2);
            updateActivationSingleProbe();
        });

        select.addEventListener('change', () => {
            updateActivationCurve();
            updateActivationSingleProbe();
        });

        ['dl-softmax-a', 'dl-softmax-b', 'dl-softmax-c'].forEach(id => {
            const input = document.getElementById(id);
            input.addEventListener('input', () => {
                updateSoftmaxChart();
                const sel = document.getElementById('dl-activation-select');
                if (sel.value !== 'softmax') {
                    sel.value = 'softmax';
                    updateActivationCurve();
                }
            });
        });
    }

    function initActivationCurveChart() {
        const canvas = document.getElementById('dl-activation-curve-chart');
        if (!canvas || !window.Chart) return;
        const ctx = canvas.getContext('2d');
        activationCurveChart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'f(x)',
                    data: [],
                    borderColor: 'rgba(0, 240, 255, 0.9)',
                    backgroundColor: 'rgba(0, 240, 255, 0.2)',
                    pointRadius: 0,
                    borderWidth: 2,
                    showLine: true,
                    tension: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: {
                        type: 'linear',
                        min: -5,
                        max: 5,
                        title: { display: true, text: 'x', color: '#9ca3af' },
                        ticks: { color: '#9ca3af', font: { size: 10 } },
                        grid: { color: 'rgba(255,255,255,0.05)' }
                    },
                    y: {
                        type: 'linear',
                        min: -1.5,
                        max: 1.5,
                        title: { display: true, text: 'f(x)', color: '#9ca3af' },
                        ticks: { color: '#9ca3af', font: { size: 10 } },
                        grid: { color: 'rgba(255,255,255,0.05)' }
                    }
                }
            }
        });
    }

    function initSoftmaxChart() {
        const canvas = document.getElementById('dl-softmax-bar-chart');
        if (!canvas || !window.Chart) return;
        const ctx = canvas.getContext('2d');
        softmaxChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Class 1', 'Class 2', 'Class 3'],
                datasets: [{
                    label: 'Softmax Probability',
                    data: [0.2, 0.6, 0.2],
                    backgroundColor: [
                        'rgba(0, 240, 255, 0.7)',
                        'rgba(255, 0, 85, 0.7)',
                        'rgba(190, 190, 255, 0.7)'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: {
                        min: 0,
                        max: 1,
                        ticks: { color: '#9ca3af', font: { size: 10 } }
                    },
                    x: {
                        ticks: { color: '#9ca3af', font: { size: 10 } }
                    }
                }
            }
        });
    }

    function updateActivationCurve() {
        if (!activationCurveChart) return;
        const select = document.getElementById('dl-activation-select');
        const type = select.value;

        const data = [];
        for (let x = -5; x <= 5.001; x += 0.1) {
            const clampedX = Math.max(-5, Math.min(5, parseFloat(x.toFixed(1))));
            const y = computeActivation(type, clampedX);
            data.push({ x: clampedX, y: y });
        }

        let yMin = -1.5;
        let yMax = 1.5;
        if (type === 'relu') {
            yMin = -1.5;
            yMax = 5.5;
        } else if (type === 'softmax') {
            yMin = -5;
            yMax = 5;
        }

        activationCurveChart.options.scales.y.min = yMin;
        activationCurveChart.options.scales.y.max = yMax;

        activationCurveChart.data.datasets[0].data = data;
        activationCurveChart.update();
    }

    function updateActivationSingleProbe() {
        const slider = document.getElementById('dl-activation-input-slider');
        // Clamp slider input mathematically just in case
        const val = Math.max(-5, Math.min(5, parseFloat(slider.value)));

        const select = document.getElementById('dl-activation-select');
        const type = select.value === 'softmax' ? 'sigmoid' : select.value;
        const out = computeActivation(type, val);

        // Clamp output
        const clampedOut = Math.max(-1.5, Math.min(1.5, out));
        document.getElementById('dl-activation-output-val').textContent = clampedOut.toFixed(3);
    }

    function computeActivation(type, x) {
        if (type === 'relu') {
            return Math.max(0, x);
        }
        if (type === 'sigmoid') {
            return 1 / (1 + Math.exp(-x));
        }
        if (type === 'tanh') {
            const e1 = Math.exp(x);
            const e2 = Math.exp(-x);
            return (e1 - e2) / (e1 + e2);
        }
        if (type === 'softmax') {
            // Softmax is vector-based; curve just shows identity baseline
            return x;
        }
        return x;
    }

    function updateSoftmaxChart() {
        if (!softmaxChart) return;
        const a = parseFloat(document.getElementById('dl-softmax-a').value);
        const b = parseFloat(document.getElementById('dl-softmax-b').value);
        const c = parseFloat(document.getElementById('dl-softmax-c').value);
        const exps = [a, b, c].map(v => Math.exp(v));
        const sum = exps.reduce((s, v) => s + v, 0) || 1;
        const probs = exps.map(v => {
            const p = v / sum;
            // Clamp strictly between [0, 1]
            return Math.max(0, Math.min(1, p));
        });
        softmaxChart.data.datasets[0].data = probs;
        softmaxChart.update();
    }

    return {
        init,
        destroy
    };
})();
