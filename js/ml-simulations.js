/**
 * PlayML - ML Simulations Logic
 * Contains base classes or functional wrappers for interacting with TensorFlow.js
 * Specific simulation logic will be added here (Linear Regression, etc.)
 */

window.MLSimulations = (function() {
    
    // Quick check to verify TF.js is loaded
    document.addEventListener('DOMContentLoaded', () => {
        if (typeof tf !== 'undefined') {
            console.log(`TensorFlow.js initialized. Version: ${tf.version.tfjs}`);
            
            // Set backend to webgl for best performance in browser
            tf.setBackend('webgl').then(() => {
                console.log(`TF.js Active Backend: ${tf.getBackend()}`);
            });
        } else {
            console.error("TensorFlow.js is failed to load!");
        }
    });

    // Helper functions for common data generation (e.g. for creating random datasets)
    const DataGen = {
        generateLinearData: (numPoints, noiseLevel=0.1) => {
            const points = [];
            for (let i = 0; i < numPoints; i++) {
                const x = Math.random() * 10;
                // y = 2x + 1 + noise
                const y = 2 * x + 1 + ((Math.random() - 0.5) * 10 * noiseLevel);
                points.push({x, y});
            }
            return points;
        }
    };

    return {
        DataGen
    };
})();
