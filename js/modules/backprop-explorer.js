/**
 * PlayML - Backpropagation Explorer Module
 * Standalone module for interactive backpropagation animation.
 */

window.BackpropExplorerModule = (function () {
    let backpropAnimationFrame = null;

    function init() {
        console.log("Initializing Backprop Explorer Module");
        initBackpropExplorer();
    }

    function destroy() {
        if (backpropAnimationFrame) {
            cancelAnimationFrame(backpropAnimationFrame);
            backpropAnimationFrame = null;
        }
        console.log("Backprop Explorer Module destroyed");
    }

    function initBackpropExplorer() {
        const playBtn = document.getElementById('dl-backprop-play-btn');
        const resetBtn = document.getElementById('dl-backprop-reset-btn');
        const statusEl = document.getElementById('dl-backprop-status');

        drawBackpropNetwork('idle', 0);

        playBtn.addEventListener('click', async () => {
            statusEl.textContent = 'Forward pass: input flows to hidden and then to output.';
            await animateBackpropSequence();
        });

        resetBtn.addEventListener('click', () => {
            statusEl.textContent = 'Press "Play Backprop Step" to watch activations and gradients move.';
            drawBackpropNetwork('idle', 0);
        });
    }

    async function animateBackpropSequence() {
        const statusEl = document.getElementById('dl-backprop-status');

        drawBackpropNetwork('forward', 0);
        await sleep(700);

        statusEl.textContent = 'Loss computed: we compare the output with the target.';
        drawBackpropNetwork('loss', 0.5);
        await sleep(700);

        statusEl.textContent = 'Gradients flow backwards: which weights helped or hurt the loss?';
        drawBackpropNetwork('backward', 1);
        await sleep(900);

        statusEl.textContent = 'Weights updated: connections slightly strengthen or weaken.';
        drawBackpropNetwork('update', 1);
    }

    function drawBackpropNetwork(mode, intensity) {
        const canvas = document.getElementById('dl-backprop-canvas');
        if (!canvas) return;

        const parent = canvas.parentElement;
        canvas.width = parent.clientWidth * window.devicePixelRatio;
        canvas.height = parent.clientHeight * window.devicePixelRatio;
        const ctx = canvas.getContext('2d');
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        const w = parent.clientWidth;
        const h = parent.clientHeight;

        ctx.clearRect(0, 0, w, h);

        const layers = [2, 3, 2, 1]; // input, hidden1, hidden2, output
        const positions = [];
        const layerSpacing = w / (layers.length + 1);

        for (let l = 0; l < layers.length; l++) {
            const count = layers[l];
            const x = (l + 1) * layerSpacing;
            const nodeSpacing = h / (count + 1);
            const layerPos = [];
            for (let i = 0; i < count; i++) {
                const y = (i + 1) * nodeSpacing;
                layerPos.push({ x, y });
            }
            positions.push(layerPos);
        }

        // Draw connections with different colors depending on mode
        for (let l = 0; l < layers.length - 1; l++) {
            const from = positions[l];
            const to = positions[l + 1];

            from.forEach(start => {
                to.forEach(end => {
                    ctx.beginPath();
                    ctx.moveTo(start.x, start.y);
                    ctx.lineTo(end.x, end.y);

                    if (mode === 'forward') {
                        ctx.strokeStyle = 'rgba(0, 240, 255, 0.6)';
                        ctx.lineWidth = 2;
                    } else if (mode === 'backward') {
                        ctx.strokeStyle = 'rgba(255, 0, 85, 0.8)';
                        ctx.lineWidth = 2.2;
                    } else if (mode === 'update') {
                        ctx.strokeStyle = 'rgba(120, 255, 120, 0.7)';
                        ctx.lineWidth = 2;
                    } else {
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
                        ctx.lineWidth = 1;
                    }
                    ctx.stroke();
                });
            });
        }

        // Draw nodes
        positions.forEach((layer, li) => {
            layer.forEach((pos, idx) => {
                ctx.beginPath();
                const radius = li === 0 || li === layers.length - 1 ? 11 : 9;
                ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
                let fill = 'rgba(255,255,255,0.9)';
                if (li === 0) fill = 'rgba(0, 240, 255, 0.9)';
                if (li === layers.length - 1) fill = 'rgba(255, 0, 85, 0.9)';
                if (mode === 'forward' && li > 0) {
                    const glow = 0.4 + 0.4 * Math.random();
                    fill = `rgba(0, 240, 255, ${glow})`;
                }
                if (mode === 'backward' && li < layers.length - 1) {
                    const glow = 0.4 + 0.4 * Math.random();
                    fill = `rgba(255, 0, 85, ${glow})`;
                }
                ctx.fillStyle = fill;
                ctx.fill();
                ctx.strokeStyle = 'rgba(0,0,0,0.6)';
                ctx.stroke();
            });
        });

        if (mode === 'loss') {
            // Draw a simple loss curve in a corner
            ctx.save();
            const boxW = 140;
            const boxH = 80;
            const x0 = w - boxW - 20;
            const y0 = 20;
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(x0, y0, boxW, boxH);
            ctx.strokeStyle = 'rgba(255,255,255,0.3)';
            ctx.strokeRect(x0, y0, boxW, boxH);
            ctx.beginPath();
            ctx.moveTo(x0 + 10, y0 + boxH - 10);
            ctx.lineTo(x0 + boxW - 10, y0 + 10);
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.9)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#e5e7eb';
            ctx.font = '10px sans-serif';
            ctx.fillText('Loss over epochs', x0 + 18, y0 + 18);
            ctx.restore();
        }
    }

    function sleep(ms) {
        return new Promise(res => setTimeout(res, ms));
    }

    return {
        init,
        destroy
    };
})();
