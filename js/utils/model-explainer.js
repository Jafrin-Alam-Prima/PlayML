/**
 * PlayML - Model Explainer Engine
 * Rule-based natural language generator to explain model results.
 */

window.ModelExplainer = (function () {
    /**
     * Analyzes training results and returns a human-friendly explanation.
     * @param {Object} stats { trainAcc, testAcc, lossHistory, lr, modelType }
     */
    function explain(stats) {
        const { trainAcc, testAcc, lossHistory, lr, modelType } = stats;

        let explanation = "";

        // 1. General Accuracy Check
        if (trainAcc > 90 && testAcc > 90) {
            explanation = "Great job! The model successfully found a robust boundary that separates the classes well on both training and new data.";
        } else if (trainAcc > 90 && testAcc < 70) {
            explanation = "Warning: OVERFITTING detected. The model is memorizing the specific training points rather than learning general patterns. Try decreasing depth or adding more data.";
        } else if (trainAcc < 60 && testAcc < 60) {
            explanation = "The model is UNDERFITTING. It's too simple to capture the complexity of this dataset. Try increasing layers or training for more epochs.";
        } else {
            explanation = "The model is learning, but there's room for improvement. Balanced accuracy indicates it's starting to generalize.";
        }

        // 2. Convergence / Loss Check
        if (lossHistory && lossHistory.length > 5) {
            const recentLoss = lossHistory.slice(-5);
            const isStagnant = Math.abs(recentLoss[0] - recentLoss[4]) < 0.001;

            if (isStagnant && trainAcc < 80) {
                explanation += " Note: The loss has plateaued. You might need a higher Learning Rate to jump out of this local minimum, or the model might have reached its capacity.";
            }
        }

        // 3. Learning Rate Specifics
        if (lr > 0.5) {
            explanation += " Your learning rate is very high, which can cause the model to 'bounce' around the optimal solution.";
        } else if (lr < 0.001) {
            explanation += " Your learning rate is very small, which makes training very stable but extremely slow.";
        }

        return explanation;
    }

    return {
        explain
    };
})();
