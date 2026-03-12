/**
 * PlayML - CNN ML Logic
 * Previously handled MNIST preprocessing. The new Interactive CNN Laboratory handles computation
 * for visual pattern discovery (shapes/edges) directly within the visualizer.
 */

window.CNNML = (function () {
    const IMG_SIZE = 28;
    const NUM_CLASSES = 4; // circle, square, triangle, star

    return {
        IMG_SIZE,
        NUM_CLASSES
    };
})();
