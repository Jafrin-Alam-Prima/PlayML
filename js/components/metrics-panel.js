/**
 * PlayML - Global Metrics Panel
 * Updates and renders real-time training metrics in a futuristic UI widget.
 */

window.MetricsPanel = (function () {
    let el;

    function init() {
        el = document.getElementById('global-metrics-panel');
        if (!el) {
            console.warn("Metrics panel element not found in DOM.");
            return;
        }
        reset();
    }

    function update(metrics) {
        if (!el) return;

        if (metrics.loss !== undefined) {
            const lossEl = el.querySelector('.metric-loss .metric-val');
            if (lossEl) lossEl.textContent = metrics.loss.toFixed(4);
        }

        if (metrics.accuracy !== undefined) {
            const accEl = el.querySelector('.metric-accuracy .metric-val');
            if (accEl) accEl.textContent = metrics.accuracy.toFixed(1) + '%';
        }

        if (metrics.epoch !== undefined) {
            const epochEl = el.querySelector('.metric-epoch .metric-val');
            if (epochEl) epochEl.textContent = metrics.epoch;
        }

        if (metrics.lr !== undefined) {
            const lrEl = el.querySelector('.metric-lr .metric-val');
            if (lrEl) lrEl.textContent = metrics.lr;
        }
    }

    function reset() {
        update({ loss: 0, accuracy: 0, epoch: 0, lr: 0 });
    }

    function show() {
        if (el) el.classList.remove('hidden');
    }

    function hide() {
        if (el) el.classList.add('hidden');
    }

    return {
        init,
        update,
        reset,
        show,
        hide
    };
})();
