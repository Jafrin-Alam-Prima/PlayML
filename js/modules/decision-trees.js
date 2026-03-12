/**
 * PlayML - Decision Trees Module
 */

window.DecisionTreeModule = (function() {
    let canvas, ctx;
    let dataPoints = [];
    let splitAxis = 'x'; // 'x' or 'y'
    let regions = [];
    let w, h;
    
    function init() {
        console.log("Initializing Decision Trees Module");
        canvas = document.getElementById('dt-canvas');
        if (!canvas) return;
        
        const container = canvas.parentElement;
        canvas.width = container.clientWidth * window.devicePixelRatio;
        canvas.height = container.clientHeight * window.devicePixelRatio;
        w = canvas.width;
        h = canvas.height;
        
        ctx = canvas.getContext('2d');
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        w = container.clientWidth;
        h = container.clientHeight;

        generateData();
        resetRegions();
        setupListeners();
        updateVisuals();
    }

    function destroy() {
        canvas = null;
        ctx = null;
    }

    function generateData() {
        dataPoints = [];
        // Generate nested/checkerboard-like data to show off tree splits
        for (let i = 0; i < 60; i++) {
            const x = Math.random();
            const y = Math.random();
            
            // Logic for label: XOR like pattern
            let label = 0;
            if ((x > 0.5 && y > 0.5) || (x <= 0.5 && y <= 0.5)) {
                label = 1;
            }
            
            // 10% noise
            if (Math.random() < 0.1) label = 1 - label;

            dataPoints.push({ x, y, label });
        }
    }

    function resetRegions() {
        regions = [{
            xMin: 0, xMax: 1, yMin: 0, yMax: 1,
            depth: 0,
            id: 'root'
        }];
        document.getElementById('dt-nodes-container').innerHTML = "Root Node<br>";
    }

    function setupListeners() {
        const axisBtn = document.getElementById('dt-btn-split-axis');
        axisBtn.addEventListener('click', () => {
            splitAxis = splitAxis === 'x' ? 'y' : 'x';
            axisBtn.textContent = `Split Axis: ${splitAxis === 'x' ? 'Vertical (X)' : 'Horizontal (Y)'}`;
            updateVisuals();
        });

        document.getElementById('dt-btn-reset').addEventListener('click', () => {
            resetRegions();
            updateVisuals();
        });

        // Click to split
        canvas.addEventListener('mousedown', (e) => {
            const rect = canvas.getBoundingClientRect();
            // Get normalized coordinates
            const nx = (e.clientX - rect.left) / rect.width;
            const ny = 1 - ((e.clientY - rect.top) / rect.height); // Flip Y
            
            // Find which region was clicked
            const regionIdx = regions.findIndex(r => 
                nx >= r.xMin && nx <= r.xMax && 
                ny >= r.yMin && ny <= r.yMax
            );

            if (regionIdx !== -1) {
                splitRegion(regionIdx, nx, ny);
                updateVisuals();
                
                if (window.Gamification) {
                    window.Gamification.addXP(5);
                }
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            // Optional: draw hover line
            const rect = canvas.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width;
            const ny = 1 - ((e.clientY - rect.top) / rect.height);
            draw(nx, ny);
        });
        
        canvas.addEventListener('mouseleave', () => {
            draw(-1, -1);
        });
    }

    function splitRegion(idx, nx, ny) {
        const r = regions[idx];
        regions.splice(idx, 1); // remove old region
        
        let r1, r2;
        if (splitAxis === 'x') {
            r1 = { ...r, xMax: nx, depth: r.depth + 1, id: r.id + '.L' };
            r2 = { ...r, xMin: nx, depth: r.depth + 1, id: r.id + '.R' };
        } else {
            // Note: because Y is 0 at bottom, splitting at ny means Y<ny goes to one, Y>ny to another
            r1 = { ...r, yMax: ny, depth: r.depth + 1, id: r.id + '.B' };
            r2 = { ...r, yMin: ny, depth: r.depth + 1, id: r.id + '.T' };
        }

        regions.push(r1, r2);
        
        // Update Side text
        const container = document.getElementById('dt-nodes-container');
        container.innerHTML += `Split added at ${splitAxis.toUpperCase()} = ${(splitAxis === 'x' ? nx : ny).toFixed(2)}<br>`;
        container.scrollTop = container.scrollHeight;
    }

    function calculateGini() {
        let totalWeightedGini = 0;
        const totalPoints = dataPoints.length;

        regions.forEach(r => {
            const pts = dataPoints.filter(p => 
                p.x >= r.xMin && p.x <= r.xMax && 
                p.y >= r.yMin && p.y <= r.yMax
            );
            
            if (pts.length === 0) return;

            let class1Count = pts.filter(p => p.label === 1).length;
            let class0Count = pts.length - class1Count;
            
            let p1 = class1Count / pts.length;
            let p0 = class0Count / pts.length;
            
            let gini = 1 - (p1 * p1 + p0 * p0);
            
            totalWeightedGini += (pts.length / totalPoints) * gini;
        });

        return totalWeightedGini;
    }

    function updateVisuals() {
        draw(-1, -1);
        const currentGini = calculateGini();
        const display = document.getElementById('dt-gini-display');
        display.textContent = currentGini.toFixed(3);
        
        if (currentGini === 0) {
            display.style.color = "var(--accent-success)";
        } else {
            display.style.color = "var(--accent-secondary)";
        }
    }

    function draw(hoverNx, hoverNy) {
        if (!ctx) return;
        ctx.clearRect(0, 0, w, h);

        // Draw Regions
        regions.forEach(r => {
            // Translate normalized to canvas coords
            const x = r.xMin * w;
            const y = (1 - r.yMax) * h; // flip Y
            const rw = (r.xMax - r.xMin) * w;
            const rh = (r.yMax - r.yMin) * h;
            
            // Determine majority class for region color
            const pts = dataPoints.filter(p => 
                p.x >= r.xMin && p.x <= r.xMax && 
                p.y >= r.yMin && p.y <= r.yMax
            );
            
            let class1 = pts.filter(p => p.label === 1).length;
            let class0 = pts.length - class1;
            
            if (pts.length > 0) {
                if (class1 > class0) ctx.fillStyle = 'rgba(255, 0, 85, 0.2)';
                else if (class0 > class1) ctx.fillStyle = 'rgba(0, 240, 255, 0.2)';
                else ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
            } else {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
            }
            
            ctx.fillRect(x, y, rw, rh);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, rw, rh);
        });

        // Draw Hover Line
        if (hoverNx !== -1) {
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            
            // Find which region we are hovering over to constrain the line
            const region = regions.find(r => 
                hoverNx >= r.xMin && hoverNx <= r.xMax && 
                hoverNy >= r.yMin && hoverNy <= r.yMax
            );
            
            if (region) {
                if (splitAxis === 'x') {
                    ctx.moveTo(hoverNx * w, (1 - region.yMax) * h);
                    ctx.lineTo(hoverNx * w, (1 - region.yMin) * h);
                } else {
                    ctx.moveTo(region.xMin * w, (1 - hoverNy) * h);
                    ctx.lineTo(region.xMax * w, (1 - hoverNy) * h);
                }
                ctx.stroke();
            }
            ctx.setLineDash([]);
        }

        // Draw Data Points
        dataPoints.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x * w, (1 - p.y) * h, 6, 0, Math.PI * 2);
            ctx.fillStyle = p.label === 1 ? 'rgba(255, 0, 85, 1)' : 'rgba(0, 240, 255, 1)';
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1;
            ctx.stroke();
        });
    }

    return { init, destroy };
})();
