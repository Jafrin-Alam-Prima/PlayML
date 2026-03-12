/**
 * PlayML - Real Datasets Library
 * Curated datasets for user experiments.
 */

window.RealDatasets = {
    'iris': {
        name: 'Iris Flower Dataset',
        desc: '3 species of Iris flowers with 4 features (sepal/petal length and width). A classic classification task.',
        data: [
            // Sample points for visualization
            { x1: 5.1, x2: 3.5, label: 'Setosa' },
            { x1: 7.0, x2: 3.2, label: 'Versicolor' },
            { x1: 6.3, x2: 3.3, label: 'Virginica' },
            // ... more points in a real implementation
        ]
    },
    'titanic': {
        name: 'Titanic Survival',
        desc: 'Classify whether passengers survived the disaster based on age, fare, and class.',
        data: []
    }
};

window.RealDataModule = (function () {
    function init() {
        console.log("Real Data Module Initialized");
        renderDataList();
    }

    function destroy() { }

    function renderDataList() {
        const container = document.getElementById('data-library-list');
        if (!container) return;

        container.innerHTML = Object.keys(window.RealDatasets).map(key => {
            const d = window.RealDatasets[key];
            return `
                <div class="box-panel">
                    <h4>${d.name}</h4>
                    <p>${d.desc}</p>
                    <button class="btn btn-primary" onclick="window.RealDataModule.loadDataset('${key}')">Load into Sandbox</button>
                </div>
            `;
        }).join('');
    }

    function loadDataset(key) {
        const data = window.RealDatasets[key];
        // In a real app, this would set a global "Active Dataset" 
        // and redirect to a compatible module (linear, logistic, etc.)
        alert(`Dataset ${data.name} loaded! In a full version, this would populate the Battle Arena or Custom Sandbox.`);
    }

    return { init, destroy, loadDataset };
})();
