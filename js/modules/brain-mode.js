/**
 * PlayML - Inside AI Brain Mode (3D)
 */

window.BrainModeModule = (function() {
    let scene, camera, renderer;
    let nodes = [];
    let edges = [];
    let animationId = null;
    let isFlying = false;
    let targetZ = 30;
    
    // Architecture [Z-depth layers] with roughly standard node counts
    const layers = [
        { z: 40, count: 16 }, // Input
        { z: 20, count: 24 }, // Hidden 1
        { z: 0, count: 24 },  // Hidden 2
        { z: -20, count: 16 },// Hidden 3
        { z: -40, count: 4 }  // Output
    ];

    function init() {
        console.log("Initializing 3D Brain Mode");
        const canvas = document.getElementById('brain-canvas');
        if (!canvas) return;

        // Ensure canvas matches its container accurately to prevent squishing
        const container = canvas.parentElement;
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;

        scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x000000, 0.015);

        camera = new THREE.PerspectiveCamera(60, canvas.width / canvas.height, 0.1, 1000);
        camera.position.z = 60;
        camera.position.y = 5;

        renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: false, antialias: true });
        renderer.setSize(canvas.width, canvas.height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        buildNetwork();

        setupListeners();
        
        targetZ = 60; // Default camera pos
        isFlying = false;

        animate();
    }

    function destroy() {
        if (animationId) cancelAnimationFrame(animationId);
        if (renderer) renderer.dispose();
        // Clear scene
        if (scene) {
            while(scene.children.length > 0) { 
                scene.remove(scene.children[0]); 
            }
        }
        scene = null;
        camera = null;
        renderer = null;
        nodes = [];
        edges = [];
    }

    function buildNetwork() {
        // Material for Neurons (Nodes)
        const geometry = new THREE.SphereGeometry(0.8, 16, 16);
        const inputMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
        const hiddenMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
        const outputMat = new THREE.MeshBasicMaterial({ color: 0xff0055 });

        // Build Nodes
        const layerNodes = [];
        layers.forEach((layerData, lIndex) => {
            const currentLayer = [];
            
            // Randomly position nodes in an XY plane at Z
            const radius = 15;
            
            // Layout nodes in a circle or grid
            for (let i = 0; i < layerData.count; i++) {
                const angle = (i / layerData.count) * Math.PI * 2;
                // Add some random scatter
                const r = Math.random() * radius * 0.5 + radius * 0.5;
                
                const x = Math.cos(angle) * r;
                const y = Math.sin(angle) * r;
                
                let mat = hiddenMat;
                if (lIndex === 0) mat = inputMat;
                if (lIndex === layers.length - 1) mat = outputMat;

                const sphere = new THREE.Mesh(geometry, mat);
                sphere.position.set(x, y, layerData.z);
                
                // Store metadata for pulsing
                sphere.userData = { 
                    baseColor: mat.color.clone(),
                    isPulsing: false,
                    pulseFactor: 0
                };
                
                scene.add(sphere);
                nodes.push(sphere);
                currentLayer.push(sphere);
            }
            layerNodes.push(currentLayer);
        });

        // Build Edges (Lines between layers)
        const lineMaterial = new THREE.LineBasicMaterial({ 
            color: 0x444466, 
            transparent: true, 
            opacity: 0.3 
        });
        
        for (let l = 0; l < layerNodes.length - 1; l++) {
            const current = layerNodes[l];
            const next = layerNodes[l+1];
            
            // Connect randomly (not fully connected or it's too dense)
            current.forEach(fromNode => {
                next.forEach(toNode => {
                    // 30% chance of connection to keep it visually airy
                    if (Math.random() < 0.3) {
                        const edgeGeom = new THREE.BufferGeometry().setFromPoints([fromNode.position, toNode.position]);
                        const line = new THREE.Line(edgeGeom, lineMaterial.clone());
                        
                        line.userData = {
                            fromZ: fromNode.position.z,
                            toZ: toNode.position.z,
                            isPulsing: false,
                            pulseTime: 0
                        };
                        
                        scene.add(line);
                        edges.push(line);
                    }
                });
            });
        }
    }

    function setupListeners() {
        document.getElementById('brain-btn-fly').addEventListener('click', (e) => {
            isFlying = !isFlying;
            e.target.textContent = isFlying ? "Stop Flying" : "Fly Through Network";
            if (isFlying) targetZ = -80; // Fly past the last layer
            else targetZ = 60; // Return to start
        });

        document.getElementById('brain-btn-pulse').addEventListener('click', triggerPulse);
        
        // Simple drag to rotate camera slightly around origin
        let isDragging = false;
        let prevMouse = { x: 0, y: 0 };
        const canvas = document.getElementById('brain-canvas');
        
        canvas.addEventListener('mousedown', (e) => {
            isDragging = true;
            prevMouse.x = e.clientX;
            prevMouse.y = e.clientY;
        });
        
        window.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        window.addEventListener('mousemove', (e) => {
            if (isDragging && camera) {
                const deltaX = e.clientX - prevMouse.x;
                const deltaY = e.clientY - prevMouse.y;
                
                camera.position.x -= deltaX * 0.1;
                camera.position.y += deltaY * 0.1;
                
                prevMouse.x = e.clientX;
                prevMouse.y = e.clientY;
            }
        });
        
        window.addEventListener('resize', onWindowResize);
    }

    function triggerPulse() {
        // Light up edges sequentially
        let pulseTime = 0;
        edges.forEach(e => {
            e.userData.isPulsing = true;
            e.userData.pulseTime = 0;
        });
        
        if (window.Gamification) window.Gamification.addXP(10);
    }

    function onWindowResize() {
        const canvas = document.getElementById('brain-canvas');
        if (!canvas || !camera || !renderer) return;
        
        const container = canvas.parentElement;
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    }

    function animate() {
        if (!scene) return;
        animationId = requestAnimationFrame(animate);

        // Fly logic
        if (isFlying) {
            camera.position.z += (targetZ - camera.position.z) * 0.005; // Slow movement
            // Bob slightly
            camera.position.y += Math.sin(Date.now() * 0.001) * 0.05;
            camera.position.x += Math.cos(Date.now() * 0.0008) * 0.05;
            
            if (camera.position.z < -60) {
                // Loop back
                camera.position.z = 80;
            }
        } else {
            camera.position.z += (targetZ - camera.position.z) * 0.05; // Quick return
        }

        // Always look somewhat near center but allow mouse drag overrides
        camera.lookAt(0, 0, camera.position.z - 20);

        // Pulse Logic
        edges.forEach(line => {
            if (line.userData.isPulsing) {
                line.userData.pulseTime += 0.05;
                if (line.userData.pulseTime > 1.0 && line.userData.pulseTime < 2.0) {
                    // Bright Cyan
                    line.material.color.setHex(0x00f0ff);
                    line.material.opacity = 1.0;
                    line.material.linewidth = 3;
                } else if (line.userData.pulseTime > 3.0) { // Fade out
                    line.userData.isPulsing = false;
                    line.material.color.setHex(0x444466);
                    line.material.opacity = 0.3;
                    line.material.linewidth = 1;
                }
            } else {
                // Default subtle organic breathing color
                line.material.opacity = 0.2 + Math.sin(Date.now() * 0.002 + line.position.x) * 0.1;
            }
        });

        renderer.render(scene, camera);
    }

    return { init, destroy };
})();
