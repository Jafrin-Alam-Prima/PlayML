/**
 * PlayML - Global Animations (Three.js Background & GSAP hooks)
 */

window.Animations = (function() {
    
    let scene, camera, renderer, particles;

    function initThreeJS() {
        const canvas = document.getElementById('bg-canvas');
        if (!canvas) return;

        // Scene setup
        scene = new THREE.Scene();
        // Add subtle fog to blend points into background
        scene.fog = new THREE.FogExp2(0x0a0a0f, 0.001);

        camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.z = 30;

        renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        // Create Neural Network / Particle Data structure visual
        createParticles();

        window.addEventListener('resize', onWindowResize);
        
        // Start animation loop
        animate();
    }

    function createParticles() {
        const geometry = new THREE.BufferGeometry();
        const particlesCount = 1000; // number of points
        
        const posArray = new Float32Array(particlesCount * 3);
        const colorsArray = new Float32Array(particlesCount * 3);

        const color1 = new THREE.Color(0x00f0ff); // Cyan
        const color2 = new THREE.Color(0xff0055); // Pink

        for (let i = 0; i < particlesCount * 3; i+=3) {
            // Distribute across a wide area
            posArray[i] = (Math.random() - 0.5) * 100;
            posArray[i+1] = (Math.random() - 0.5) * 100;
            posArray[i+2] = (Math.random() - 0.5) * 100;

            // Mix colors
            const mixRatio = Math.random();
            const mixedColor = color1.clone().lerp(color2, mixRatio);
            
            colorsArray[i] = mixedColor.r;
            colorsArray[i+1] = mixedColor.g;
            colorsArray[i+2] = mixedColor.b;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colorsArray, 3));

        const material = new THREE.PointsMaterial({
            size: 0.2,
            vertexColors: true,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });

        particles = new THREE.Points(geometry, material);
        scene.add(particles);
    }

    function onWindowResize() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }

    // Mouse movement interaction
    let mouseX = 0;
    let mouseY = 0;
    
    document.addEventListener('mousemove', (event) => {
        mouseX = (event.clientX / window.innerWidth) * 2 - 1;
        mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    });

    function animate() {
        requestAnimationFrame(animate);

        // Slowly rotate particles
        if (particles) {
            particles.rotation.y += 0.0005;
            particles.rotation.x += 0.0002;
            
            // Subtle interactive parallax
            particles.position.x += (mouseX * 2 - particles.position.x) * 0.05;
            particles.position.y += (mouseY * 2 - particles.position.y) * 0.05;
        }

        renderer.render(scene, camera);
    }

    function initGSAP() {
        if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
        
        gsap.registerPlugin(ScrollTrigger);

        // Animate Hero Section
        gsap.from(".hero-title", {
            duration: 1,
            y: 50,
            opacity: 0,
            ease: "power3.out"
        });

        gsap.from(".hero-subtitle", {
            duration: 1,
            y: 30,
            opacity: 0,
            delay: 0.2,
            ease: "power3.out"
        });

        gsap.from(".hero-actions", {
            duration: 1,
            y: 30,
            opacity: 0,
            delay: 0.4,
            ease: "power3.out"
        });

        // Module Cards Staggered Animation on scroll
        gsap.from(".module-card", {
            scrollTrigger: {
                trigger: ".concept-explorer",
                start: "top 80%"
            },
            y: 50,
            opacity: 0,
            duration: 0.8,
            stagger: 0.1,
            ease: "back.out(1.7)"
        });
    }

    function transitionToModule() {
        // Simple page transition effect
        const tl = gsap.timeline();
        tl.to("main", { opacity: 0, duration: 0.3 })
          .to("main", { opacity: 1, duration: 0.3, delay: 0.1 });
    }

    // Initialize on load
    document.addEventListener('DOMContentLoaded', () => {
        initThreeJS();
        initGSAP();
    });

    return {
        transitionToModule
    };
})();
