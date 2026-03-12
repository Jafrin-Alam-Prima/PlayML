/**
 * PlayML - Training Replay Manager
 * Captures snapshots of model state during training for time-travel visualization.
 */

window.ReplayManager = (function () {
    let internalHistory = [];
    let currentModule = '';

    function startNewSession(moduleId) {
        internalHistory = [];
        currentModule = moduleId;
    }

    /**
     * Records a snapshot of the current state.
     * @param {number} epoch 
     * @param {Object} data { loss, accuracy, boundaryData, weights, etc }
     */
    function recordSnapshot(epoch, data) {
        internalHistory.push({
            epoch,
            timestamp: Date.now(),
            data: { ...data }
        });
    }

    function getHistory() {
        return internalHistory;
    }

    function getSnapshot(index) {
        if (index < 0 || index >= internalHistory.length) return null;
        return internalHistory[index];
    }

    function getSnapshotByEpoch(epoch) {
        return internalHistory.find(s => s.epoch === epoch);
    }

    function getLength() {
        return internalHistory.length;
    }

    return {
        startNewSession,
        recordSnapshot,
        getHistory,
        getSnapshot,
        getSnapshotByEpoch,
        getLength
    };
})();
