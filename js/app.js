/**
 * PlayML - Core Application Logic
 * Handles module routing, navigation, and app initialization.
 */

window.App = (function () {
    /** Sub-modules that should "Back" to Deep Learning Studio instead of homepage */
    const DL_STUDIO_SUBMODULES = [
        'cnn-visualizer', 'dnn-playground', 'backprop-explorer', 'activation-explorer', 'convolution-playground'
    ];

    // Application State
    const AppState = {
        currentModule: null,
        /** Navigation stack: previous module IDs for "Back" routing */
        navStack: [],
        modules: [
            { id: 'linear-regression', title: 'Linear Regression', icon: 'fa-chart-line', difficulty: 'Beginner', desc: 'Find the line of best fit. Tweak slope and intercept manually.' },
            { id: 'logistic-regression', title: 'Logistic Regression', icon: 'fa-project-diagram', difficulty: 'Beginner', desc: 'Classify data points into distinct binary groups.' },
            { id: 'decision-trees', title: 'Decision Trees', icon: 'fa-network-wired', difficulty: 'Intermediate', desc: 'Split data at nodes to create logical rules.' },
            { id: 'k-means', title: 'K-Means Clustering', icon: 'fa-circle-nodes', difficulty: 'Intermediate', desc: 'Group unlabeled data points into K clusters.' },
            { id: 'neural-network', title: 'Neural Network Builder', icon: 'fa-brain', difficulty: 'Advanced', desc: 'Build and train a multi-layer perceptron from scratch.' },
            { id: 'custom-dataset', title: 'Draw Dataset', icon: 'fa-pen-nib', difficulty: 'All Levels', desc: 'Draw your own points and watch models adapt live.' },
            { id: 'cnn-visualizer', title: 'CNN Visualizer', icon: 'fa-border-all', difficulty: 'Advanced', desc: 'See how convolution filters slide to create feature maps.' },
            { id: 'backprop-explorer', title: 'Backpropagation Explorer', icon: 'fa-wave-square', difficulty: 'Advanced', desc: 'Follow the forward pass, loss, and gradient flow.' },
            { id: 'activation-explorer', title: 'Activation Explorer', icon: 'fa-chart-line', difficulty: 'Advanced', desc: 'Interactively probe ReLU, Sigmoid, Tanh, and Softmax.' },
            { id: 'dnn-playground', title: 'Deep NN Playground', icon: 'fa-network-wired', difficulty: 'Advanced', desc: 'Build and train a fully-connected neural network to solve complex non-linear classification tasks.' },
            { id: 'deep-learning-studio', title: 'Deep Learning Studio', icon: 'fa-brain', difficulty: 'Advanced', desc: 'Jump straight into advanced neural network experiments.' },
            { id: 'neural-network-hub', title: 'Neural Network Hub', icon: 'fa-brain', difficulty: 'Advanced', desc: 'The Core of Deep Learning.' },
            { id: 'fit-simulator', title: 'Fit Simulator', icon: 'fa-wave-square', difficulty: 'Beginner', desc: 'Visualize Overfitting and Underfitting.' },
            { id: 'feature-explainer', title: 'Feature Explainer', icon: 'fa-list-check', difficulty: 'Intermediate', desc: 'Learn about feature contribution.' },
            { id: 'challenge-mode', title: 'Mission Control', icon: 'fa-trophy', difficulty: 'Varies', desc: 'Master ML through challenges.' }
        ]
    };

    // DOM Elements
    const moduleContainer = document.getElementById('module-container');
    const heroBtn = document.getElementById('btn-start-exploring');
    const drawBtn = document.getElementById('btn-draw-dataset');

    // Initialize App (called by DOMContentLoaded)

    async function init() {
        if (window.tf) {
            try {
                await tf.setBackend('cpu');
                await tf.ready();
                console.log("TF Backend forced to CPU for stability.");
            } catch (e) { console.warn(e); }
        }
        renderModuleGrid();
        setupEventListeners();
        setupHistoryListener();
        if (window.history && window.history.replaceState) {
            history.replaceState({ page: 'home' }, '', window.location.pathname || '/');
        }
        // Initialize Global Components
        if (window.MetricsPanel) window.MetricsPanel.init();
        setupGlobalInteractions();

        console.log("PlayML Core initialized successfully.");

        // Hide initial loader
        setTimeout(() => {
            const loader = document.getElementById('initial-loader');
            if (loader) {
                loader.style.opacity = '0';
                setTimeout(() => loader.style.display = 'none', 500);
            }
        }, 500); // Give ThreeJS half a second to compile shaders
    }

    function renderModuleGrid() {
        // [V2 Story-Driven Update]
        // Module nodes are now statically placed in the HTML map for precise positioning.
        // We handle mapping their click events later in setupEventListeners.
        drawMapEdges();
        window.addEventListener('resize', drawMapEdges);
    }

    // Connect Map Nodes with SVG paths visually
    function drawMapEdges() {
        const svg = document.getElementById('map-edges');
        const container = document.querySelector('.map-nodes-container');
        if (!svg || !container) return;

        // Connections [fromModule, toModule]
        const connections = [
            ['linear-regression', 'logistic-regression'],
            ['linear-regression', 'k-means'],
            ['logistic-regression', 'neural-network'],
            ['logistic-regression', 'decision-trees'],
            ['decision-trees', 'custom-dataset'],
            ['decision-trees', 'random-forest'],
            ['k-means', 'reinforcement-learning'],
            ['k-means', 'custom-dataset'],
            ['neural-network', 'custom-dataset'],
            ['custom-dataset', 'battle-arena'],
            ['linear-regression', 'fit-simulator'],
            ['linear-regression', 'feature-explainer'],
            ['battle-arena', 'challenge-mode']
        ];

        let pathsHtml = '';
        connections.forEach(conn => {
            const nodeA = document.querySelector(`.map-node[data-module="${conn[0]}"]`);
            const nodeB = document.querySelector(`.map-node[data-module="${conn[1]}"]`);
            if (nodeA && nodeB) {
                // Get percentages from inline styles
                const ax = parseFloat(nodeA.style.left);
                const ay = parseFloat(nodeA.style.top);
                const bx = parseFloat(nodeB.style.left);
                const by = parseFloat(nodeB.style.top);

                pathsHtml += `<line x1="${ax}%" y1="${ay}%" x2="${bx}%" y2="${by}%" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="5,5" />`;
            }
        });

        svg.innerHTML = pathsHtml;
    }

    function setupEventListeners() {
        if (heroBtn) {
            heroBtn.addEventListener('click', () => {
                document.getElementById('explore').scrollIntoView({ behavior: 'smooth' });
            });
        }

        if (drawBtn) {
            drawBtn.addEventListener('click', () => {
                loadModule('custom-dataset');
            });
        }

        // Dashboard button - always return to homepage
        const dashboardBtn = document.getElementById('dashboard-btn');
        if (dashboardBtn) {
            dashboardBtn.addEventListener('click', (e) => {
                e.preventDefault();
                goToDashboard();
            });
        }

        // Mobile Menu Toggle
        const mobileToggle = document.querySelector('.mobile-toggle');
        const navLinks = document.querySelector('.nav-links');
        if (mobileToggle && navLinks) {
            mobileToggle.addEventListener('click', () => {
                navLinks.classList.toggle('active');
                const isExpanded = mobileToggle.getAttribute('aria-expanded') === 'true';
                mobileToggle.setAttribute('aria-expanded', !isExpanded);
            });

            // Close mobile menu when a link is clicked
            document.querySelectorAll('.nav-links a').forEach(link => {
                link.addEventListener('click', () => {
                    navLinks.classList.remove('active');
                    mobileToggle.setAttribute('aria-expanded', 'false');
                });
            });
        }

        // Module Node Map Clicks
        document.querySelectorAll('.map-node').forEach(node => {
            node.addEventListener('click', (e) => {
                const moduleId = e.currentTarget.dataset.module;
                if (moduleId) {
                    loadModule(moduleId);
                }
            });
        });

        // Global Nav Links mapping
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', (e) => {
                const href = e.currentTarget.getAttribute('href');

                // Return to ML Universe Map / Homepage
                if (href === '#explore') {
                    e.preventDefault();
                    goToDashboard();
                    return;
                }

                // Top level modules
                if (href.startsWith('#') && href.length > 1) {
                    const mappedId = href.substring(1);
                    if (['deep-learning-studio', 'neural-network-hub', 'brain-mode', 'time-machine'].includes(mappedId)) {
                        e.preventDefault();

                        // Prevent reloading the exact same module
                        if (AppState.currentModule === mappedId) return;

                        if (AppState.currentModule) {
                            // Immediately execute the module distractor without full DOM reset 
                            destroyCurrentModule();

                            // Let the DOM fade-out transitions run before injecting the new module
                            document.getElementById('active-module-container').style.opacity = '0';
                            setTimeout(() => {
                                loadModule(mappedId);
                                document.getElementById('active-module-container').style.opacity = '1';
                            }, 50);
                        } else {
                            loadModule(mappedId);
                        }
                    }
                }
            });
        });

        // Feedback Form Logic
        const feedbackForm = document.getElementById('feedback-form');
        const feedbackMessageInput = document.getElementById('feedback-message');
        const charCountDisplay = document.getElementById('char-count');
        const feedbackStatus = document.getElementById('feedback-status');
        const feedbackSubmitBtn = document.getElementById('feedback-submit-btn');

        if (feedbackMessageInput && charCountDisplay) {
            feedbackMessageInput.addEventListener('input', () => {
                const len = feedbackMessageInput.value.length;
                charCountDisplay.textContent = `${len} / 1000`;
                if (len >= 1000) {
                    charCountDisplay.style.color = '#ff4d4d';
                } else {
                    charCountDisplay.style.color = 'var(--text-secondary)';
                }
            });
        }

        if (feedbackForm) {
            feedbackForm.addEventListener('submit', async (e) => {
                e.preventDefault();

                const name = document.getElementById('feedback-name').value;
                const email = document.getElementById('feedback-email').value;
                const message = feedbackMessageInput.value;

                if (!message || message.trim() === '') {
                    feedbackStatus.textContent = '❌ Message is required.';
                    feedbackStatus.style.color = '#ff4d4d';
                    feedbackStatus.style.display = 'block';
                    return;
                }

                feedbackSubmitBtn.disabled = true;
                feedbackSubmitBtn.textContent = 'Sending...';
                feedbackStatus.style.display = 'none';

                try {
                    const response = await fetch('http://localhost:5000/api/feedback', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ name, email, message })
                    });

                    if (response.ok) {
                        feedbackStatus.textContent = '✅ Thank you! Your feedback has been sent to the creator.';
                        feedbackStatus.style.color = '#22c55e'; // Success green
                        feedbackStatus.style.display = 'block';
                        feedbackForm.reset();
                        if (charCountDisplay) charCountDisplay.textContent = '0 / 1000';
                    } else {
                        throw new Error('Server returned an error.');
                    }
                } catch (error) {
                    console.error('Feedback submission error:', error);
                    feedbackStatus.textContent = '❌ Failed to connect to the feedback server. Please try again later or make sure the server is running.';
                    feedbackStatus.style.color = '#ff4d4d';
                    feedbackStatus.style.display = 'block';
                } finally {
                    feedbackSubmitBtn.disabled = false;
                    feedbackSubmitBtn.textContent = 'Send Feedback';
                }
            });
        }
    }

    /** Navigate to homepage (hero + explore). Clears nav stack. */
    function goToDashboard() {
        if (AppState.currentModule) {
            destroyCurrentModule();
        }
        AppState.navStack = [];
        document.getElementById('active-module-container').classList.add('hidden');
        document.getElementById('active-module-container').innerHTML = '';
        document.getElementById('explore').classList.remove('hidden');
        document.getElementById('hero').classList.remove('hidden');
        AppState.currentModule = null;
        if (window.history && window.history.replaceState) {
            history.replaceState({ page: 'home' }, '', '#');
        }
        const el = document.getElementById('hero');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
        if (window.Animations && window.Animations.transitionToModule) {
            window.Animations.transitionToModule();
        }
    }

    /** History API: handle browser back/forward */
    function setupHistoryListener() {
        window.addEventListener('popstate', (e) => {
            // Ignore popstates if we are manually routing a top-level nav click.
            // The browser will inherently handle hash-changes gracefully.
            if (AppState.navStack.length > 0) AppState.navStack.pop();

            if (e.state && e.state.moduleId) {
                // Determine if we need to manually destroy before reloading
                if (AppState.currentModule && AppState.currentModule !== e.state.moduleId) {
                    destroyCurrentModule();
                }
                loadModule(e.state.moduleId, true);
            } else if (!window.location.hash || window.location.hash === '#explore') {
                goToDashboard();
            }
        });
    }

    /** Push state for browser history (when navigating into a module) */
    function pushHistoryState(moduleId) {
        if (window.history && window.history.pushState) {
            const url = `#${moduleId}`;
            history.pushState({ moduleId }, '', url);
        }
    }

    /** Go back: uses browser history when available, otherwise loads target or dashboard */
    function goBack() {
        const canGoBack = AppState.navStack.length > 0 ||
            (AppState.currentModule && DL_STUDIO_SUBMODULES.includes(AppState.currentModule));
        if (canGoBack && window.history && window.history.length > 1) {
            history.back();
        } else if (canGoBack) {
            const target = AppState.navStack.length > 0 ? AppState.navStack.pop() : 'deep-learning-studio';
            loadModule(target, true);
        } else {
            goToDashboard();
        }
    }

    /** Destroy current module without clearing DOM - used before loading another */
    function destroyCurrentModule() {
        const m = AppState.currentModule;
        if (!m) return;
        const destroyMap = {
            'linear-regression': () => window.LinearRegressionModule?.destroy(),
            'logistic-regression': () => window.LogisticRegressionModule?.destroy(),
            'k-means': () => window.KMeansModule?.destroy(),
            'neural-network': () => window.NeuralNetworkModule?.destroy(),
            'decision-trees': () => window.DecisionTreeModule?.destroy(),
            'random-forest': () => window.RandomForestModule?.destroy(),
            'reinforcement-learning': () => window.ReinforcementLearningModule?.destroy(),
            'battle-arena': () => window.BattleArenaModule?.destroy(),
            'brain-mode': () => window.BrainModeModule?.destroy(),
            'time-machine': () => window.TimeMachineModule?.destroy(),
            'custom-dataset': () => window.CustomDatasetModule?.destroy(),
            'real-data': () => window.RealDataModule?.destroy(),
            'cnn-visualizer': () => window.CNNVisualizerModule?.destroy(),
            'backprop-explorer': () => window.BackpropExplorerModule?.destroy(),
            'activation-explorer': () => window.ActivationExplorerModule?.destroy(),
            'dnn-playground': () => window.DNNPlaygroundModule?.destroy(),
            'deep-learning-studio': () => window.DLStudioModule?.destroy(),
            'neural-network-hub': () => { /* no destroy */ },
            'convolution-playground': () => window.ConvolutionPlaygroundModule?.destroy()
        };
        const fn = destroyMap[m];
        if (fn) fn();
    }

    // Module Loading visually
    /** @param {string} moduleId - Module to load
     *  @param {boolean} [isBackNav=false] - True when going back (do not push stack, do not pushState) */
    function loadModule(moduleId, isBackNav = false) {
        console.log(`Loading module: ${moduleId} (isBackNav: ${isBackNav})`);

        const template = document.getElementById(`tpl-${moduleId}`);
        if (!template) {
            console.error(`Template tpl-${moduleId} not found!`);
            alert("Module under construction.");
            return;
        }

        // Push current to nav stack when navigating forward (not when going back)
        if (!isBackNav && AppState.currentModule) {
            AppState.navStack.push(AppState.currentModule);
        }

        destroyCurrentModule();
        const container = document.getElementById('active-module-container');
        container.innerHTML = '';
        container.appendChild(template.content.cloneNode(true));

        document.getElementById('explore').classList.add('hidden');
        document.getElementById('hero').classList.add('hidden');
        container.classList.remove('hidden');

        AppState.currentModule = moduleId;

        // History API
        if (window.history) {
            if (isBackNav) {
                history.replaceState({ moduleId }, '', `#${moduleId}`);
            } else {
                history.pushState({ moduleId }, '', `#${moduleId}`);
            }
        }

        // Scroll to top
        window.scrollTo(0, 0);

        // Initialize specific module logic
        if (moduleId === 'linear-regression' && window.LinearRegressionModule) {
            window.LinearRegressionModule.init();
        } else if (moduleId === 'logistic-regression' && window.LogisticRegressionModule) {
            window.LogisticRegressionModule.init();
        } else if (moduleId === 'k-means' && window.KMeansModule) {
            window.KMeansModule.init();
        } else if (moduleId === 'neural-network' && window.NeuralNetworkModule) {
            window.NeuralNetworkModule.init();
        } else if (moduleId === 'decision-trees' && window.DecisionTreeModule) {
            window.DecisionTreeModule.init();
        } else if (moduleId === 'random-forest' && window.RandomForestModule) {
            window.RandomForestModule.init();
        } else if (moduleId === 'reinforcement-learning' && window.ReinforcementLearningModule) {
            window.ReinforcementLearningModule.init();
        } else if (moduleId === 'battle-arena' && window.BattleArenaModule) {
            window.BattleArenaModule.init();
        } else if (moduleId === 'brain-mode' && window.BrainModeModule) {
            window.BrainModeModule.init();
        } else if (moduleId === 'time-machine' && window.TimeMachineModule) {
            window.TimeMachineModule.init();
        } else if (moduleId === 'custom-dataset' && window.CustomDatasetModule) {
            window.CustomDatasetModule.init();
        } else if (moduleId === 'real-data' && window.RealDataModule) {
            window.RealDataModule.init();
        } else if (moduleId === 'cnn-visualizer' && window.CNNVisualizerModule) {
            window.CNNVisualizerModule.init();
        } else if (moduleId === 'backprop-explorer' && window.BackpropExplorerModule) {
            window.BackpropExplorerModule.init();
        } else if (moduleId === 'activation-explorer' && window.ActivationExplorerModule) {
            window.ActivationExplorerModule.init();
        } else if (moduleId === 'dnn-playground' && window.DNNPlaygroundModule) {
            window.DNNPlaygroundModule.init();
        } else if (moduleId === 'deep-learning-studio' && window.DLStudioModule) {
            window.DLStudioModule.init();
        } else if (moduleId === 'convolution-playground' && window.ConvolutionPlaygroundModule) {
            window.ConvolutionPlaygroundModule.init();
        } else if (moduleId === 'fit-simulator' && window.FitSimulatorModule) {
            window.FitSimulatorModule.init();
        } else if (moduleId === 'feature-explainer' && window.FeatureExplainerModule) {
            window.FeatureExplainerModule.init();
        } else if (moduleId === 'challenge-mode' && window.ChallengeModeModule) {
            window.ChallengeModeModule.init();
        }

        if (window.Animations && window.Animations.transitionToModule) {
            window.Animations.transitionToModule();
        }
    }

    function closeModule() {
        if (window.LinearRegressionModule) {
            window.LinearRegressionModule.destroy(); // cleanup charts when closing
        }
        if (window.LogisticRegressionModule) {
            window.LogisticRegressionModule.destroy();
        }
        if (window.KMeansModule) {
            window.KMeansModule.destroy();
        }
        if (window.NeuralNetworkModule) {
            window.NeuralNetworkModule.destroy();
        }
        if (window.DecisionTreeModule) {
            window.DecisionTreeModule.destroy();
        }
        if (window.RandomForestModule) {
            window.RandomForestModule.destroy();
        }
        if (window.ReinforcementLearningModule) {
            window.ReinforcementLearningModule.destroy();
        }
        if (window.BattleArenaModule) {
            window.BattleArenaModule.destroy();
        }
        if (window.BrainModeModule) {
            window.BrainModeModule.destroy();
        }
        if (window.TimeMachineModule) {
            window.TimeMachineModule.destroy();
        }
        if (window.CustomDatasetModule) {
            window.CustomDatasetModule.destroy();
        }
        if (window.RealDataModule) {
            window.RealDataModule.destroy();
        }
        if (window.CNNVisualizerModule) {
            window.CNNVisualizerModule.destroy();
        }
        if (window.BackpropExplorerModule) {
            window.BackpropExplorerModule.destroy();
        }
        if (window.ActivationExplorerModule) {
            window.ActivationExplorerModule.destroy();
        }
        if (window.DNNPlaygroundModule) {
            window.DNNPlaygroundModule.destroy();
        }
        if (window.DLStudioModule) {
            window.DLStudioModule.destroy();
        }

        document.getElementById('active-module-container').classList.add('hidden');
        document.getElementById('active-module-container').innerHTML = '';
        document.getElementById('explore').classList.remove('hidden');
        document.getElementById('hero').classList.remove('hidden');

        if (window.Animations && window.Animations.transitionToModule) {
            window.Animations.transitionToModule(); // Fades body in/out
        }

        AppState.currentModule = null;
        AppState.navStack = [];
    }

    function setupGlobalInteractions() {
        const eduPanel = document.getElementById('global-param-edu');
        const titleEl = document.getElementById('param-title');
        const descEl = document.getElementById('param-desc');
        const tipEl = document.getElementById('param-tip');

        // Parameter Hover logic
        document.addEventListener('mouseover', (e) => {
            const paramId = e.target.closest('[data-param]')?.dataset.param;
            if (paramId && window.ParamInfo && window.ParamInfo[paramId]) {
                const info = window.ParamInfo[paramId];
                titleEl.textContent = info.title;
                descEl.textContent = info.desc;
                tipEl.textContent = info.tip;

                // Position logic (simplified)
                eduPanel.classList.add('active');
                const rect = e.target.getBoundingClientRect();
                eduPanel.style.left = `${rect.left + rect.width / 2}px`;
                eduPanel.style.top = `${window.scrollY + rect.top - 20}px`;
            }
        });

        document.addEventListener('mouseout', (e) => {
            if (e.target.dataset.param) {
                eduPanel.classList.remove('active');
            }
        });
    }

    // Expose public methods
    return {
        init,
        loadModule,
        closeModule,
        goBack,
        goToDashboard,
        getState: () => AppState,
        setupGlobalInteractions // For dynamic templates
    };
})();

document.addEventListener('DOMContentLoaded', () => {
    window.App.init();
});
