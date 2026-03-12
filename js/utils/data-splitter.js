/**
 * PlayML - Data Splitter Utility
 * Handles shuffling and partitioning datasets into training and testing sets.
 */

window.DataSplitter = (function () {
    /**
     * Splits an array into train and test sets.
     * @param {Array} data 
     * @param {number} splitRatio (e.g. 0.8 for 80/20)
     * @returns {Object} {train, test}
     */
    function split(data, splitRatio = 0.8) {
        // Create a copy and shuffle
        const shuffled = [...data].sort(() => Math.random() - 0.5);
        const splitIdx = Math.floor(shuffled.length * splitRatio);

        return {
            train: shuffled.slice(0, splitIdx),
            test: shuffled.slice(splitIdx)
        };
    }

    /**
     * Calculates accuracy for classification tasks.
     * @param {Array} preds 
     * @param {Array} labels 
     * @returns {number} 0-100
     */
    function calculateAccuracy(preds, labels) {
        if (preds.length === 0) return 0;
        let correct = 0;
        for (let i = 0; i < preds.length; i++) {
            if (preds[i] === labels[i]) correct++;
        }
        return (correct / preds.length) * 100;
    }

    /**
     * Calculates MSE for regression tasks.
     * @param {Array} preds 
     * @param {Array} labels 
     * @returns {number}
     */
    function calculateMSE(preds, labels) {
        if (preds.length === 0) return 0;
        let sumSqErr = 0;
        for (let i = 0; i < preds.length; i++) {
            sumSqErr += Math.pow(preds[i] - labels[i], 2);
        }
        return sumSqErr / preds.length;
    }

    return {
        split,
        calculateAccuracy,
        calculateMSE
    };
})();
