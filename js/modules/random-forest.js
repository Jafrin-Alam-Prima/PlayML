/**
 * PlayML - Random Forest Module
 * Demonstrates ensemble learning via bagging multiple decision trees.
 */

window.RandomForestModule = (function() {
    let canvas, ctx;
    let dataPoints = [];
    let forest = [];
    let isTraining = false;
    
    // UI Elements
    let nTreesSlider, nTreesVal, btnTrain, btnReset, statusDisplay;
    
    const colors = {
        class0: '#ff0055', // pink
        class1: '#00f0ff', // cyan
        bg: '#14141e'
    };

    function init() {
        console.log("Random Forest Module Initializing...");
        
        canvas = document.getElementById('rf-canvas');
        if (!canvas) return;
        
        ctx = canvas.getContext('2d');
        
        // Setup UI
        nTreesSlider = document.getElementById('rf-ntrees-slider');
        nTreesVal = document.getElementById('rf-ntrees-val');
        btnTrain = document.getElementById('rf-btn-train');
        btnReset = document.getElementById('rf-btn-reset');
        statusDisplay = document.getElementById('rf-status');
        
        // Resize canvas to parent
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        
        // Bind events
        nTreesSlider.addEventListener('input', (e) => {
            nTreesVal.textContent = e.target.value;
        });
        
        btnTrain.addEventListener('click', trainForest);
        btnReset.addEventListener('click', generateMoonsDataset);
        
        // Initial data
        generateMoonsDataset();
    }

    function destroy() {
        console.log("Destroying Random Forest Module...");
        window.removeEventListener('resize', resizeCanvas);
    }
    
    function resizeCanvas() {
        const parent = canvas.parentElement;
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
        draw();
    }

    function generateMoonsDataset() {
        dataPoints = [];
        forest = [];
        statusDisplay.textContent = "Waiting to plant trees...";
        statusDisplay.style.color = "var(--text-secondary)";
        
        const n_samples = 150;
        const noise = 0.15;
        
        // Generate two interleaving half circles (moons)
        for (let i = 0; i < n_samples; i++) {
            // Class 0 (Upper moon)
            if (i < n_samples / 2) {
                const angle = Math.random() * Math.PI;
                const x = Math.cos(angle) + (Math.random() * noise * 2 - noise);
                const y = Math.sin(angle) + (Math.random() * noise * 2 - noise);
                dataPoints.push({ x: (x + 1.5) / 3, y: 1 - (y + 0.5) / 2, label: 0 }); // Normalize to 0-1
            } 
            // Class 1 (Lower moon)
            else {
                const angle = Math.random() * Math.PI;
                const x = 1 - Math.cos(angle) + (Math.random() * noise * 2 - noise);
                const y = 1 - Math.sin(angle) - 0.5 + (Math.random() * noise * 2 - noise);
                dataPoints.push({ x: (x + 1.5) / 3, y: 1 - (y + 0.5) / 2, label: 1 }); // Normalize to 0-1
            }
        }
        
        draw();
    }

    /**
     * Simplified Decision Tree Node structure for the ensemble.
     * We don't need the full visual tree structure from the DT module here,
     * just a fast recursive branching logic.
     */
    class FastDecisionTree {
        constructor(maxDepth = 5) {
            this.maxDepth = maxDepth;
            this.root = null;
        }
        
        train(data) {
            this.root = this.buildTree(data, 0);
        }
        
        buildTree(data, depth) {
            if (depth >= this.maxDepth || data.length === 0) {
                const majorityLabel = this.getMajorityClass(data);
                return { isLeaf: true, label: majorityLabel };
            }
            
            // Randomly select purely X or Y split (Random Forest feature subsetting)
            const isXSplit = Math.random() > 0.5;
            
            // Find best split threshold randomly among data points (Randomized Trees approach for speed)
            if (data.length < 2) return { isLeaf: true, label: data[0].label };
            
            const randomPick = data[Math.floor(Math.random() * data.length)];
            const threshold = isXSplit ? randomPick.x : randomPick.y;
            
            const leftData = [];
            const rightData = [];
            
            data.forEach(p => {
                const val = isXSplit ? p.x : p.y;
                if (val < threshold) leftData.push(p);
                else rightData.push(p);
            });
            
            // If random split failed to separate data, make it a leaf
            if (leftData.length === 0 || rightData.length === 0) {
                 return { isLeaf: true, label: this.getMajorityClass(data) };
            }
            
            return {
                isLeaf: false,
                isXSplit: isXSplit,
                threshold: threshold,
                left: this.buildTree(leftData, depth + 1),
                right: this.buildTree(rightData, depth + 1)
            };
        }
        
        getMajorityClass(data) {
            let count0 = 0, count1 = 0;
            for(let p of data) {
                if (p.label === 0) count0++;
                else count1++;
            }
            return count1 > count0 ? 1 : 0;
        }
        
        predict(x, y) {
            let node = this.root;
            while (!node.isLeaf) {
                const val = node.isXSplit ? x : y;
                if (val < node.threshold) {
                    node = node.left;
                } else {
                    node = node.right;
                }
            }
            return node.label;
        }
    }

    async function trainForest() {
        if (isTraining || dataPoints.length === 0) return;
        isTraining = true;
        btnTrain.disabled = true;
        
        const numTrees = parseInt(nTreesSlider.value);
        forest = [];
        
        for (let i = 0; i < numTrees; i++) {
            statusDisplay.textContent = `Planting tree ${i+1} of ${numTrees}...`;
            
            // Bootstrap sample (sampling with replacement)
            const sample = [];
            for (let j = 0; j < dataPoints.length; j++) {
                const randomIdx = Math.floor(Math.random() * dataPoints.length);
                sample.push(dataPoints[randomIdx]);
            }
            
            const tree = new FastDecisionTree(5); // limit depth to prevent massive overfit
            tree.train(sample);
            forest.push(tree);
            
            // Small artificial delay for visual effect
            if (i % 5 === 0) {
                 drawDecisionBoundary();
                 await new Promise(r => setTimeout(r, 50)); 
            }
        }
        
        statusDisplay.textContent = `Forest trained! ${numTrees} trees are now voting on every pixel.`;
        statusDisplay.style.color = "var(--accent-success)";
        
        drawDecisionBoundary();
        
        isTraining = false;
        btnTrain.disabled = false;
    }

    function predictForest(x, y) {
        if (forest.length === 0) return 0;
        
        let votes0 = 0;
        let votes1 = 0;
        
        forest.forEach(tree => {
            const pred = tree.predict(x, y);
            if (pred === 0) votes0++;
            else votes1++;
        });
        
        // Return 0 or 1 based on majority vote
        return votes1 > votes0 ? 1 : 0;
    }

    function drawDecisionBoundary() {
        if (forest.length === 0) {
            drawPoints();
            return;
        }
        
        const res = 10; // resolution of grid
        const cols = Math.ceil(canvas.width / res);
        const rows = Math.ceil(canvas.height / res);
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        for (let i = 0; i < cols; i++) {
            for (let j = 0; j < rows; j++) {
                const screenX = i * res;
                const screenY = j * res;
                const normX = screenX / canvas.width;
                const normY = screenY / canvas.height;
                
                const pred = predictForest(normX, normY);
                
                ctx.fillStyle = pred === 0 ? 'rgba(255, 0, 85, 0.2)' : 'rgba(0, 240, 255, 0.2)';
                ctx.fillRect(screenX, screenY, res, res);
            }
        }
        
        drawPoints();
    }

    function drawPoints() {
        if (forest.length === 0) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        
        dataPoints.forEach(p => {
            const screenX = p.x * canvas.width;
            const screenY = p.y * canvas.height;
            
            ctx.beginPath();
            ctx.arc(screenX, screenY, 5, 0, Math.PI * 2);
            ctx.fillStyle = p.label === 0 ? colors.class0 : colors.class1;
            ctx.fill();
            
            // outline
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        });
    }

    function draw() {
        if (forest.length > 0) {
            drawDecisionBoundary();
        } else {
            drawPoints();
        }
    }

    return {
        init,
        destroy
    };

})();
