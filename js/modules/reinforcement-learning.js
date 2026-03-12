/**
 * PlayML - Reinforcement Learning Module
 * Demonstrates Q-Learning in a simple grid world (Frozen Lake).
 */

window.ReinforcementLearningModule = (function() {
    let canvas, ctx;
    let isTraining = false;
    let animationId;
    
    // UI Elements
    let alphaSlider, alphaVal;
    let gammaSlider, gammaVal;
    let epsDisplay, rewardDisplay;
    let btnStep, btnTrain, btnReset;
    
    const colors = {
        bg: '#14141e',
        ice: 'rgba(0, 240, 255, 0.1)',
        hole: '#ff0055', // Red for danger (-10 reward)
        goal: '#00ffaa', // Green for battery (+100 reward)
        agent: '#00f0ff', // Cyan for robot
        text: '#f0f0f5',
        qValueBase: 'rgba(255,255,255,0.05)'
    };

    // Environment Setup (4x4 Grid)
    // 0: Safe Ice, 1: Hole (Death), 2: Goal (Win)
    const gridSize = 4;
    const env = [
        [0, 0, 0, 0],
        [0, 1, 0, 1],
        [0, 0, 0, 1],
        [1, 0, 0, 2]
    ];
    
    // Agent State
    let agent = { x: 0, y: 0 };
    let episodeCount = 0;
    
    // Q-Table [y][x][action] 
    // Actions: 0:Up, 1:Right, 2:Down, 3:Left
    let qTable = Array(gridSize).fill(null).map(() => 
        Array(gridSize).fill(null).map(() => [0, 0, 0, 0])
    );
    
    // Hyperparameters
    let epsilon = 1.0; // Exploration rate
    const epsilonDecay = 0.995;
    const epsilonMin = 0.05;

    function init() {
        console.log("Reinforcement Learning Module Initializing...");
        
        canvas = document.getElementById('rl-canvas');
        if (!canvas) return;
        
        ctx = canvas.getContext('2d');
        
        // Setup UI
        alphaSlider = document.getElementById('rl-alpha-slider');
        alphaVal = document.getElementById('rl-alpha-val');
        gammaSlider = document.getElementById('rl-gamma-slider');
        gammaVal = document.getElementById('rl-gamma-val');
        
        epsDisplay = document.getElementById('rl-episode-display');
        rewardDisplay = document.getElementById('rl-reward-display');
        
        btnStep = document.getElementById('rl-btn-step');
        btnTrain = document.getElementById('rl-btn-train');
        btnReset = document.getElementById('rl-btn-reset');
        
        // Resize canvas to parent
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        
        // Bind events
        alphaSlider.addEventListener('input', (e) => alphaVal.textContent = e.target.value);
        gammaSlider.addEventListener('input', (e) => gammaVal.textContent = e.target.value);
        
        btnStep.addEventListener('click', () => { if(!isTraining) runSingleEpisode(true); });
        btnTrain.addEventListener('click', fastForwardTraining);
        btnReset.addEventListener('click', resetEnvironment);
        
        // Initial Draw
        drawEnvironment();
    }

    function destroy() {
        console.log("Destroying RL Module...");
        window.removeEventListener('resize', resizeCanvas);
        if (animationId) cancelAnimationFrame(animationId);
        isTraining = false;
    }
    
    function resizeCanvas() {
        const parent = canvas.parentElement;
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
        drawEnvironment();
    }
    
    function resetEnvironment() {
        if(isTraining) return;
        
        // Reset Q-Table
        qTable = Array(gridSize).fill(null).map(() => 
            Array(gridSize).fill(null).map(() => [0, 0, 0, 0])
        );
        
        agent = { x: 0, y: 0 };
        episodeCount = 0;
        epsilon = 1.0;
        
        epsDisplay.textContent = 0;
        rewardDisplay.textContent = 0;
        rewardDisplay.style.color = 'var(--text-primary)';
        
        drawEnvironment();
    }

    // --- Q-Learning Logic ---

    function chooseAction(state) {
        if (Math.random() < epsilon) {
            // Explore: random action
            return Math.floor(Math.random() * 4);
        } else {
            // Exploit: choose best action from Q-table
            const qValues = qTable[state.y][state.x];
            let maxQ = Math.max(...qValues);
            
            // Handle ties randomly
            const bestActions = [];
            for (let i = 0; i < 4; i++) {
                if (qValues[i] === maxQ) bestActions.push(i);
            }
            return bestActions[Math.floor(Math.random() * bestActions.length)];
        }
    }

    function step(state, action) {
        // Compute new state
        let newX = state.x;
        let newY = state.y;
        
        if (action === 0) newY--; // Up
        if (action === 1) newX++; // Right
        if (action === 2) newY++; // Down
        if (action === 3) newX--; // Left
        
        // Wall collision (stay in place)
        if (newX < 0 || newX >= gridSize || newY < 0 || newY >= gridSize) {
            newX = state.x;
            newY = state.y;
        }
        
        const cellType = env[newY][newX];
        let reward = 0;
        let done = false;
        
        if (cellType === 1) { // Hole
            reward = -10;
            done = true;
        } else if (cellType === 2) { // Goal
            reward = 100;
            done = true;
        } else { // Safe ice
            reward = -1; // Small penalty for living to encourage shortest path
            done = false;
        }
        
        return { newState: {x: newX, y: newY}, reward, done };
    }

    async function runSingleEpisode(visualize = false) {
        agent = { x: 0, y: 0 };
        let done = false;
        let totalReward = 0;
        
        const alpha = parseFloat(alphaSlider.value);
        const gamma = parseFloat(gammaSlider.value);
        
        // Safety break
        let steps = 0; 
        const maxSteps = 100;

        while (!done && steps < maxSteps) {
            const prevState = { x: agent.x, y: agent.y };
            const action = chooseAction(prevState);
            
            const { newState, reward, done: isDone } = step(prevState, action);
            
            // Q-Learning equation: Q(s,a) = Q(s,a) + alpha * [r + gamma * max(Q(s',a')) - Q(s,a)]
            const predict = qTable[prevState.y][prevState.x][action];
            const target = reward + gamma * Math.max(...qTable[newState.y][newState.x]);
            qTable[prevState.y][prevState.x][action] += alpha * (target - predict);
            
            agent = newState;
            totalReward += reward;
            done = isDone;
            steps++;
            
            if (visualize) {
                drawEnvironment();
                await new Promise(r => setTimeout(r, 100)); // Delay for animation
            }
        }
        
        episodeCount++;
        if (epsilon > epsilonMin) epsilon *= epsilonDecay;
        
        if (visualize) {
            updateUI(totalReward);
        }
        return totalReward;
    }

    async function fastForwardTraining() {
        if(isTraining) return;
        isTraining = true;
        btnTrain.disabled = true;
        btnStep.disabled = true;
        
        let lastReward = 0;
        for(let i=0; i<100; i++) {
            lastReward = await runSingleEpisode(false); // run fast without visual delay
            if(i % 10 === 0) {
                epsDisplay.textContent = episodeCount;
                drawEnvironment(); // Update visual every 10 eps to show progress
                await new Promise(r => setTimeout(r, 10)); // allow UI thread to breathe
            }
        }
        
        drawEnvironment();
        updateUI(lastReward);
        
        isTraining = false;
        btnTrain.disabled = false;
        btnStep.disabled = false;
    }

    function updateUI(reward) {
        epsDisplay.textContent = episodeCount;
        rewardDisplay.textContent = reward;
        if(reward > 0) rewardDisplay.style.color = colors.goal;
        else rewardDisplay.style.color = colors.hole;
    }

    // --- Visualization ---

    function drawEnvironment() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const cellSize = Math.min(canvas.width, canvas.height) / gridSize;
        const offsetX = (canvas.width - (cellSize * gridSize)) / 2;
        const offsetY = (canvas.height - (cellSize * gridSize)) / 2;
        
        // Draw Grid and Q-Values
        for (let y = 0; y < gridSize; y++) {
            for (let x = 0; x < gridSize; x++) {
                const px = offsetX + x * cellSize;
                const py = offsetY + y * cellSize;
                
                // Draw Base Cell
                ctx.fillStyle = colors.bg;
                if (env[y][x] === 1) ctx.fillStyle = colors.hole;
                if (env[y][x] === 2) ctx.fillStyle = colors.goal;
                
                ctx.fillRect(px, py, cellSize, cellSize);
                ctx.strokeStyle = 'rgba(255,255,255,0.1)';
                ctx.strokeRect(px, py, cellSize, cellSize);
                
                // Draw Q-Value Triangles (only on safe squares)
                if (env[y][x] === 0) {
                    drawQTriangles(px, py, cellSize, qTable[y][x]);
                }
            }
        }
        
        // Draw Agent
        const agentX = offsetX + agent.x * cellSize + cellSize / 2;
        const agentY = offsetY + agent.y * cellSize + cellSize / 2;
        const agentSize = cellSize * 0.4;
        
        ctx.beginPath();
        ctx.arc(agentX, agentY, agentSize, 0, Math.PI * 2);
        ctx.fillStyle = colors.agent;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw robot eye
        ctx.beginPath();
        ctx.arc(agentX + agentSize*0.3, agentY - agentSize*0.2, agentSize*0.15, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
    }
    
    function drawQTriangles(x, y, size, qValues) {
        // qValues: [Up, Right, Down, Left]
        const maxQ = Math.max(...qValues, 0.01); // avoid dist division by 0
        const minQ = Math.min(...qValues, 0);
        
        const cx = x + size/2;
        const cy = y + size/2;
        
        // Helper to get color based on value
        const getColor = (val) => {
            if(val === 0) return colors.qValueBase;
            if(val > 0) {
                const intensity = Math.min(1, val / 100);
                return `rgba(0, 255, 170, ${intensity})`; // Green for good
            } else {
                const intensity = Math.min(1, Math.abs(val) / 10);
                return `rgba(255, 0, 85, ${intensity})`; // Red for bad
            }
        };

        // Up Triangle
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x + size, y); ctx.lineTo(cx, cy);
        ctx.fillStyle = getColor(qValues[0]);
        ctx.fill(); ctx.stroke();

        // Right Triangle
        ctx.beginPath();
        ctx.moveTo(x + size, y); ctx.lineTo(x + size, y + size); ctx.lineTo(cx, cy);
        ctx.fillStyle = getColor(qValues[1]);
        ctx.fill(); ctx.stroke();

        // Down Triangle
        ctx.beginPath();
        ctx.moveTo(x, y + size); ctx.lineTo(x + size, y + size); ctx.lineTo(cx, cy);
        ctx.fillStyle = getColor(qValues[2]);
        ctx.fill(); ctx.stroke();

        // Left Triangle
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x, y + size); ctx.lineTo(cx, cy);
        ctx.fillStyle = getColor(qValues[3]);
        ctx.fill(); ctx.stroke();
        
        // Optional: Draw text values in center (can get cluttered, so keeping minimal)
        ctx.fillStyle = '#14141e';
        ctx.fillRect(cx - 5, cy - 5, 10, 10);
    }

    return {
        init,
        destroy
    };

})();
