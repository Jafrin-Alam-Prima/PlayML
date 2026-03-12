/**
 * PlayML - ML Battle Arena
 * Pit two algorithms against each other on the same dataset.
 */

window.BattleArenaModule = (function() {
    let canvas1, ctx1, canvas2, ctx2;
    let dataPoints = [];
    let isTraining = false;
    
    // Virtual Model References (Simplified for arena speed)
    let model1 = null; 
    let model2 = null;
    
    // UI Elements
    let selectFighter1, selectFighter2, selectDataset;
    let btnFight;
    let name1, name2, acc1, acc2;
    
    const colors = {
        class0: '#ff0055',
        class1: '#00f0ff',
        bg: 'transparent'
    };

    function init() {
        console.log("Battle Arena Module Initializing...");
        
        canvas1 = document.getElementById('ba-canvas-1');
        canvas2 = document.getElementById('ba-canvas-2');
        if (!canvas1 || !canvas2) return;
        
        ctx1 = canvas1.getContext('2d');
        ctx2 = canvas2.getContext('2d');
        
        // Setup UI
        selectFighter1 = document.getElementById('ba-fighter-1');
        selectFighter2 = document.getElementById('ba-fighter-2');
        selectDataset = document.getElementById('ba-dataset-type');
        
        btnFight = document.getElementById('ba-btn-fight');
        
        name1 = document.getElementById('ba-name-1');
        name2 = document.getElementById('ba-name-2');
        acc1 = document.getElementById('ba-acc-1');
        acc2 = document.getElementById('ba-acc-2');
        
        // Resize canvases
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        
        // Bind events
        btnFight.addEventListener('click', startBattle);
        selectDataset.addEventListener('change', generateDataset);
        
        // Initialize names based on selects
        selectFighter1.addEventListener('change', updateNames);
        selectFighter2.addEventListener('change', updateNames);
        
        updateNames();
        generateDataset();
    }

    function destroy() {
        console.log("Destroying Battle Arena Module...");
        window.removeEventListener('resize', resizeCanvas);
        isTraining = false;
        
        if (model1 && model1.dispose) model1.dispose();
        if (model2 && model2.dispose) model2.dispose();
    }
    
    function resizeCanvas() {
        const parent1 = canvas1.parentElement;
        canvas1.width = parent1.clientWidth;
        canvas1.height = parent1.clientHeight;
        
        const parent2 = canvas2.parentElement;
        canvas2.width = parent2.clientWidth;
        canvas2.height = parent2.clientHeight;
        
        drawPointsGrid(ctx1, dataPoints, canvas1);
        drawPointsGrid(ctx2, dataPoints, canvas2);
    }
    
    function updateNames() {
        name1.textContent = selectFighter1.options[selectFighter1.selectedIndex].text;
        name2.textContent = selectFighter2.options[selectFighter2.selectedIndex].text;
    }

    function generateDataset() {
        dataPoints = [];
        const type = selectDataset.value;
        const n_samples = 200;
        
        // Clear Canvases
        ctx1.clearRect(0, 0, canvas1.width, canvas1.height);
        ctx2.clearRect(0, 0, canvas2.width, canvas2.height);
        
        // Reset Accuracies
        acc1.textContent = "0%";
        acc2.textContent = "0%";
        
        if (type === 'moons') {
            const noise = 0.1;
            for (let i = 0; i < n_samples; i++) {
                if (i < n_samples / 2) {
                    const angle = Math.random() * Math.PI;
                    const x = Math.cos(angle) + (Math.random() * noise * 2 - noise);
                    const y = Math.sin(angle) + (Math.random() * noise * 2 - noise);
                    dataPoints.push({ x: (x + 1.5) / 3, y: 1 - (y + 0.5) / 2, label: 0 });
                } else {
                    const angle = Math.random() * Math.PI;
                    const x = 1 - Math.cos(angle) + (Math.random() * noise * 2 - noise);
                    const y = 1 - Math.sin(angle) - 0.5 + (Math.random() * noise * 2 - noise);
                    dataPoints.push({ x: (x + 1.5) / 3, y: 1 - (y + 0.5) / 2, label: 1 });
                }
            }
        } else if (type === 'circles') {
            for (let i = 0; i < n_samples; i++) {
                const isInner = i < n_samples / 2;
                const r = isInner ? Math.random() * 0.25 : 0.35 + Math.random() * 0.15;
                const angle = Math.random() * 2 * Math.PI;
                const x = 0.5 + r * Math.cos(angle);
                const y = 0.5 + r * Math.sin(angle);
                dataPoints.push({ x, y, label: isInner ? 0 : 1 });
            }
        } else if (type === 'blobs') {
            for (let i = 0; i < n_samples; i++) {
                const isClass0 = i < n_samples / 2;
                const cx = isClass0 ? 0.3 : 0.7;
                const cy = isClass0 ? 0.3 : 0.7;
                const x = cx + (Math.random() - 0.5) * 0.3;
                const y = cy + (Math.random() - 0.5) * 0.3;
                dataPoints.push({ x, y, label: isClass0 ? 0 : 1 });
            }
        }
        
        drawPointsGrid(ctx1, dataPoints, canvas1);
        drawPointsGrid(ctx2, dataPoints, canvas2);
    }

    // --- Training Logic Wrappers ---
    // (We recreate simple, fast versions of the models here so they don't interfere with global tf)

    class FastTree {
        constructor() { this.root = null; }
        train(data, isForest = false) { this.root = this.build(data, 0, isForest ? 4 : 8); }
        build(data, depth, maxDepth) {
            if(depth >= maxDepth || data.length < 2) return { isLeaf:true, label: this.maj(data) };
            const isX = Math.random() > 0.5;
            const th = data[Math.floor(Math.random()*data.length)][isX ? 'x' : 'y'];
            const left = data.filter(p => isX ? p.x < th : p.y < th);
            const right = data.filter(p => isX ? p.x >= th : p.y >= th);
            if(left.length===0 || right.length===0) return { isLeaf:true, label: this.maj(data) };
            return { isLeaf:false, isX, th, left: this.build(left, depth+1, maxDepth), right: this.build(right, depth+1, maxDepth) };
        }
        maj(data) {
            let c = 0; data.forEach(p => c += p.label);
            return c > data.length/2 ? 1 : 0;
        }
        predict(x,y) {
            let n = this.root;
            while(!n.isLeaf) { n = (n.isX ? x < n.th : y < n.th) ? n.left : n.right; }
            return n.label;
        }
    }

    class FastForest {
        constructor() { this.trees = []; }
        train(data) {
            for(let i=0; i<30; i++) {
                const t = new FastTree();
                const sample = Array(data.length).fill().map(() => data[Math.floor(Math.random()*data.length)]);
                t.train(sample, true);
                this.trees.push(t);
            }
        }
        predict(x,y) {
            let v = 0;
            this.trees.forEach(t => v += t.predict(x,y));
            return v > this.trees.length/2 ? 1 : 0;
        }
    }

    async function trainTFModel(type, data) {
        const model = tf.sequential();
        
        if (type === 'logistic') {
            model.add(tf.layers.dense({ units: 1, activation: 'sigmoid', inputShape: [2] }));
            model.compile({ optimizer: tf.train.adam(0.1), loss: 'binaryCrossentropy', metrics: ['accuracy'] });
        } else if (type === 'nn') {
            model.add(tf.layers.dense({ units: 16, activation: 'relu', inputShape: [2] }));
            model.add(tf.layers.dense({ units: 16, activation: 'relu' }));
            model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));
            model.compile({ optimizer: tf.train.adam(0.05), loss: 'binaryCrossentropy', metrics: ['accuracy'] });
        }
        
        const xs = tf.tensor2d(data.map(p => [p.x, p.y]));
        const ys = tf.tensor1d(data.map(p => p.label));
        
        // Fast training
        await model.fit(xs, ys, { epochs: type === 'nn' ? 100 : 50, shuffle: true, verbose: 0 });
        
        xs.dispose();
        ys.dispose();
        
        return model;
    }

    async function startBattle() {
        if(isTraining) return;
        isTraining = true;
        btnFight.disabled = true;
        btnFight.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> BATTLING...';
        
        const type1 = selectFighter1.value;
        const type2 = selectFighter2.value;
        
        // Clear models
        if (model1 && model1.dispose) model1.dispose();
        if (model2 && model2.dispose) model2.dispose();
        
        // Train 1
        acc1.textContent = "Training...";
        if(type1 === 'tree') { model1 = new FastTree(); model1.train(dataPoints); }
        else if(type1 === 'forest') { model1 = new FastForest(); model1.train(dataPoints); }
        else { model1 = await trainTFModel(type1, dataPoints); }
        
        // Render 1
        await renderBattleground(model1, type1, ctx1, canvas1);
        acc1.textContent = calculateAccuracy(model1, type1, dataPoints) + "%";
        
        // Train 2
        acc2.textContent = "Training...";
        if(type2 === 'tree') { model2 = new FastTree(); model2.train(dataPoints); }
        else if(type2 === 'forest') { model2 = new FastForest(); model2.train(dataPoints); }
        else { model2 = await trainTFModel(type2, dataPoints); }
        
        // Render 2
        await renderBattleground(model2, type2, ctx2, canvas2);
        acc2.textContent = calculateAccuracy(model2, type2, dataPoints) + "%";
        
        isTraining = false;
        btnFight.disabled = false;
        btnFight.innerHTML = '<i class="fa-solid fa-play"></i> START BATTLE';
        
        // Call tutor if available
        if(window.Tutor) {
            window.Tutor.notifyEvent('battle_complete', { 
                fighter1: name1.textContent, 
                acc1: acc1.textContent, 
                fighter2: name2.textContent, 
                acc2: acc2.textContent,
                dataset: selectDataset.options[selectDataset.selectedIndex].text
            });
        }
    }

    function calculateAccuracy(model, type, data) {
        let correct = 0;
        
        if (type === 'tree' || type === 'forest') {
            for(let p of data) {
                if (model.predict(p.x, p.y) === p.label) correct++;
            }
        } else {
            tf.tidy(() => {
                const xs = tf.tensor2d(data.map(p => [p.x, p.y]));
                const preds = model.predict(xs).squeeze();
                const roundedObj = preds.greater(0.5).dataSync();
                for(let i=0; i<data.length; i++) {
                    if(roundedObj[i] === data[i].label) correct++;
                }
            });
        }
        
        return Math.round((correct / data.length) * 100);
    }

    async function renderBattleground(model, type, ctx, canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const res = 15; // Blocky grid for speed
        const cols = Math.ceil(canvas.width / res);
        const rows = Math.ceil(canvas.height / res);
        
        if (type === 'tree' || type === 'forest') {
            for(let i=0; i<cols; i++) {
                for(let j=0; j<rows; j++) {
                    const normX = (i*res)/canvas.width;
                    const normY = (j*res)/canvas.height;
                    const pred = model.predict(normX, normY);
                    ctx.fillStyle = pred === 0 ? 'rgba(255,0,85,0.2)' : 'rgba(0,240,255,0.2)';
                    ctx.fillRect(i*res, j*res, res, res);
                }
            }
        } else {
            // TF.js batch predict for speed
            tf.tidy(() => {
                const gridData = [];
                for(let i=0; i<cols; i++) {
                    for(let j=0; j<rows; j++) {
                        gridData.push([(i*res)/canvas.width, (j*res)/canvas.height]);
                    }
                }
                const xs = tf.tensor2d(gridData);
                const preds = model.predict(xs).squeeze().dataSync();
                
                let k = 0;
                for(let i=0; i<cols; i++) {
                    for(let j=0; j<rows; j++) {
                        const pred = preds[k++];
                        ctx.fillStyle = pred < 0.5 ? 'rgba(255,0,85,0.2)' : 'rgba(0,240,255,0.2)';
                        ctx.fillRect(i*res, j*res, res, res);
                    }
                }
            });
        }
        
        drawPointsGrid(ctx, dataPoints, canvas);
    }

    function drawPointsGrid(ctx, data, canvas) {
        data.forEach(p => {
            const screenX = p.x * canvas.width;
            const screenY = p.y * canvas.height;
            
            ctx.beginPath();
            ctx.arc(screenX, screenY, 4, 0, Math.PI * 2);
            ctx.fillStyle = p.label === 0 ? colors.class0 : colors.class1;
            ctx.fill();
            
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1;
            ctx.stroke();
        });
    }

    return {
        init,
        destroy
    };

})();
