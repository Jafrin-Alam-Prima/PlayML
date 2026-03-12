/**
 * PlayML - Deep Learning Studio Module
 * Renders the DL Studio Map Nodes dynamically using Javascript and D3.
 */

window.DLStudioModule = (function () {
    // Hierarchical tree data for DL modules
    const treeData = {
        id: "neural-network",
        title: "Neural Network Hub",
        icon: "fa-brain",
        desc: "The Core",
        children: [
            {
                id: "dnn-playground",
                title: "DNN Playground",
                icon: "fa-network-wired",
                desc: "Deep Architectures",
                children: []
            },
            {
                id: "cnn-visualizer",
                title: "CNN Visualizer",
                icon: "fa-border-all",
                desc: "Computer Vision",
                children: [
                    {
                        id: "activation-explorer",
                        title: "Activation Explorer",
                        icon: "fa-chart-line",
                        desc: "Non-Linear Magic",
                        children: []
                    }
                ]
            },

            {
                id: "backprop-explorer",
                title: "Backprop Explorer",
                icon: "fa-wave-square",
                desc: "Gradient Flow",
                children: []
            }
        ]
    };

    function init() {
        console.log("Initializing DL Studio Node Dashboard");

        // Small delay to ensure the template is fully painted in DOM before measuring container dimensions
        setTimeout(() => {
            renderTreeMap();
        }, 50);

        window.addEventListener('resize', handleResize);
    }

    function destroy() {
        window.removeEventListener('resize', handleResize);
        console.log("DL Studio Node Dashboard destroyed");
    }

    function handleResize() {
        // Debounce resize slightly
        clearTimeout(window._dlResizeTimer);
        window._dlResizeTimer = setTimeout(() => {
            renderTreeMap();
        }, 100);
    }

    function renderTreeMap() {
        if (!window.d3) {
            console.error("D3 is required to render the DL node tree.");
            return;
        }

        const container = document.getElementById('dl-studio-map-container');
        const nodesContainer = document.getElementById('dl-map-nodes');
        const edgesSvg = document.getElementById('dl-map-edges');

        if (!container || !nodesContainer || !edgesSvg) return;

        // Fetch precise pixel dimensions
        const width = container.clientWidth;
        const height = container.clientHeight;

        if (width === 0 || height === 0) return; // Hidden or not painted yet

        // Clear existing nodes and edges on re-render
        nodesContainer.innerHTML = '';
        edgesSvg.innerHTML = '';

        // Generate D3 Hierarchy Layout
        const root = d3.hierarchy(treeData);

        // Size restricts the layout tree bounding box. We pad margins implicitly by keeping size smaller than width/height.
        const marginX = 100;
        const marginY = 120;
        const treeLayout = d3.tree().size([width - marginX * 2, height - marginY * 2]);

        treeLayout(root);

        // 1. Draw SVG Edges
        let pathsHtml = "";
        root.links().forEach(link => {
            const sx = link.source.x + marginX;
            const sy = link.source.y + marginY;
            const tx = link.target.x + marginX;
            const ty = link.target.y + marginY;

            pathsHtml += `<line x1="${sx}px" y1="${sy}px" x2="${tx}px" y2="${ty}px" stroke="rgba(255,255,255,0.15)" stroke-width="2" stroke-dasharray="6,4" />`;
        });
        edgesSvg.innerHTML = pathsHtml;

        // 2. Render HTML Nodes Absolute positioned
        root.descendants().forEach(d => {
            const isRoot = d.depth === 0;

            // Assign specific colors to distinguish modules visually identical to original ML maps
            let styleColor = 'rgba(170, 0, 255, 0.7)';
            if (isRoot) styleColor = 'rgba(170, 0, 255, 0.9)';
            else if (d.data.id === 'cnn-visualizer') styleColor = 'rgba(0, 240, 255, 0.7)';

            else if (d.data.id === 'activation-explorer') styleColor = 'rgba(120, 255, 120, 0.7)';
            else if (d.data.id === 'backprop-explorer') styleColor = 'rgba(255, 120, 120, 0.7)';

            const nodeHtml = `
                <div class="map-node ${isRoot ? 'highlight-node' : ''}" 
                     data-module="${d.data.id}" 
                     onclick="window.App.loadModule('${isRoot ? 'neural-network-hub' : d.data.id}')"
                     style="left: ${d.x + marginX}px; top: ${d.y + marginY}px; transform: translate(-50%, -50%); cursor: pointer;">
                    
                    <div class="node-icon ${isRoot ? 'pulse-glow' : ''}" 
                         style="border-color: ${styleColor}; ${isRoot ? `background: rgba(170, 0, 255, 0.1); width: 80px; height: 80px; font-size: 2rem;` : ''}">
                        <i class="fa-solid ${d.data.icon}" ${isRoot ? `style="color:var(--accent-primary);"` : ''}></i>
                    </div>
                    
                    <span style="${isRoot ? 'color: var(--accent-primary); font-weight: bold; font-size:1.1rem; text-shadow:0 0 10px rgba(170,0,255,1);' : 'font-weight: 500; font-size: 0.95rem;'}">${d.data.title}</span>
                    
                    <div class="node-tooltip">
                        <h4>${d.data.title}</h4>
                        <p>${d.data.desc}</p>
                        <span class="btn-micro">Enter Module</span>
                    </div>
                </div>
            `;
            nodesContainer.insertAdjacentHTML('beforeend', nodeHtml);
        });
    }

    return {
        init,
        destroy
    };
})();
