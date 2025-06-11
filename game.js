import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import nipplejs from 'nipplejs';

class Game {
    constructor() {
        this.container = document.getElementById('gameContainer');
        
        // Three.js setup
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x0f0f23);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);
        
        // Controls
        this.controls = new PointerLockControls(this.camera, this.renderer.domElement);
        this.scene.add(this.controls.getObject());
        
        // Movement
        this.keys = {};
        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();
        this.lastTime = 0;
        
        // Game state
        this.morality = 0;
        this.unlockedForms = ['human'];
        
        // Initialize player
        this.player = new Player(this.scene, this.camera);
        
        // Initialize world
        this.world = new World(this.scene);
        this.enemies = [];
        this.particles = [];
        
        // Mobile controls
        this.setupMobileControls();
        
        this.setupEventListeners();
        this.setupLighting();
        this.updateUI();
        this.gameLoop();
        
        this.showMessage("Welcome, Warrior of the Moon. Click to start your 3D journey...", 3000);
        
        // Add crosshair
        const crosshair = document.createElement('div');
        crosshair.id = 'crosshair';
        this.container.appendChild(crosshair);
    }
    
    setupMobileControls() {
        if ('ontouchstart' in window) {
            // Create mobile controls container
            const mobileControls = document.createElement('div');
            mobileControls.style.cssText = `
                position: absolute;
                bottom: 20px;
                left: 20px;
                width: 120px;
                height: 120px;
                z-index: 100;
            `;
            this.container.appendChild(mobileControls);
            
            // Movement joystick
            this.joystick = nipplejs.create({
                zone: mobileControls,
                mode: 'static',
                position: { left: '50%', top: '50%' },
                color: 'rgba(138, 170, 255, 0.8)',
                size: 120
            });
            
            this.joystick.on('move', (evt, data) => {
                const forward = Math.cos(data.angle.radian) * data.distance / 60;
                const right = Math.sin(data.angle.radian) * data.distance / 60;
                this.mobileMove = { forward, right };
            });
            
            this.joystick.on('end', () => {
                this.mobileMove = { forward: 0, right: 0 };
            });
        }
    }
    
    setupEventListeners() {
        // Click to start pointer lock
        this.renderer.domElement.addEventListener('click', () => {
            this.controls.lock();
        });
        
        // Pointer lock change events
        this.controls.addEventListener('lock', () => {
            console.log('Pointer locked');
        });
        
        this.controls.addEventListener('unlock', () => {
            console.log('Pointer unlocked');
        });
        
        // Keyboard events
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            // Transformation keys
            if (e.key >= '1' && e.key <= '5') {
                const forms = ['human', 'wolf', 'bat', 'owl', 'cat'];
                const formIndex = parseInt(e.key) - 1;
                if (formIndex < forms.length) {
                    this.player.tryTransform(forms[formIndex]);
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // UI button events
        document.querySelectorAll('.form-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const form = btn.dataset.form;
                this.player.tryTransform(form);
            });
        });
        
        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }
    
    setupLighting() {
        // Ambient light for overall scene illumination
        const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
        this.scene.add(ambientLight);
        
        // Moon light (directional light)
        const moonLight = new THREE.DirectionalLight(0x8aaaff, 0.8);
        moonLight.position.set(50, 100, 50);
        moonLight.castShadow = true;
        moonLight.shadow.mapSize.width = 2048;
        moonLight.shadow.mapSize.height = 2048;
        moonLight.shadow.camera.near = 0.5;
        moonLight.shadow.camera.far = 500;
        moonLight.shadow.camera.left = -100;
        moonLight.shadow.camera.right = 100;
        moonLight.shadow.camera.top = 100;
        moonLight.shadow.camera.bottom = -100;
        this.scene.add(moonLight);
        
        // Add moon sphere
        const moonGeometry = new THREE.SphereGeometry(8, 32, 32);
        const moonMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xf7fafc,
            emissive: 0x444444
        });
        const moon = new THREE.Mesh(moonGeometry, moonMaterial);
        moon.position.set(50, 80, 50);
        this.scene.add(moon);
        
        // Stars
        this.createStars();
    }
    
    createStars() {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 1000;
        const positions = new Float32Array(starCount * 3);
        
        for (let i = 0; i < starCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 400;
            positions[i * 3 + 1] = Math.random() * 200 + 50;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 400;
        }
        
        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.5,
            transparent: true,
            opacity: 0.8
        });
        
        const stars = new THREE.Points(starGeometry, starMaterial);
        this.scene.add(stars);
    }
    
    gameLoop(currentTime = 0) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.render();
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    update(deltaTime) {
        // Update movement
        this.updateMovement(deltaTime);
        
        // Update player
        this.player.update(deltaTime, this.keys, this);
        
        // Update enemies
        this.enemies.forEach(enemy => enemy.update(deltaTime, this));
        
        // Update particles
        this.particles = this.particles.filter(particle => {
            particle.update(deltaTime);
            return !particle.isDead;
        });
        
        // Check for form unlocks based on morality
        this.checkFormUnlocks();
        
        // Update UI
        this.updateUI();
    }
    
    updateMovement(deltaTime) {
        const dt = deltaTime / 1000;
        const speed = this.player.getFormStats().speed;
        
        // Calculate movement direction based on camera orientation
        const direction = new THREE.Vector3();
        
        // Get camera forward and right vectors
        const cameraDirection = new THREE.Vector3();
        this.camera.getWorldDirection(cameraDirection);
        
        const right = new THREE.Vector3();
        right.crossVectors(cameraDirection, this.camera.up).normalize();
        
        const forward = new THREE.Vector3();
        forward.copy(cameraDirection);
        forward.y = 0; // Remove Y component for ground-based movement
        forward.normalize();
        
        // Calculate input direction
        let inputVector = new THREE.Vector3();
        if (this.keys['w']) inputVector.add(forward);
        if (this.keys['s']) inputVector.sub(forward);
        if (this.keys['d']) inputVector.add(right);
        if (this.keys['a']) inputVector.sub(right);
        
        // Mobile controls
        if (this.mobileMove) {
            const mobileForward = forward.clone().multiplyScalar(-this.mobileMove.forward);
            const mobileRight = right.clone().multiplyScalar(this.mobileMove.right);
            inputVector.add(mobileForward).add(mobileRight);
        }
        
        // Normalize input vector
        if (inputVector.length() > 1) {
            inputVector.normalize();
        }
        
        // Apply movement
        if (this.controls.isLocked) {
            // Apply friction
            this.velocity.x *= Math.pow(0.1, dt);
            this.velocity.z *= Math.pow(0.1, dt);
            
            // Add input-based velocity
            this.velocity.x += inputVector.x * speed * dt;
            this.velocity.z += inputVector.z * speed * dt;
            
            // Apply gravity
            this.velocity.y -= 9.8 * dt;
            
            // Move the controls object
            const controlsObject = this.controls.getObject();
            controlsObject.position.x += this.velocity.x * dt;
            controlsObject.position.z += this.velocity.z * dt;
            controlsObject.position.y += this.velocity.y * dt;
            
            // Simple ground collision
            if (controlsObject.position.y < 2) {
                this.velocity.y = 0;
                controlsObject.position.y = 2;
                
                // Jump
                if (this.keys[' '] && Math.abs(this.velocity.y) < 0.1) {
                    this.velocity.y = this.player.getFormStats().jumpPower;
                }
            }
            
            // Clamp vertical rotation to prevent over-rotation
            const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
            euler.x = Math.max(-Math.PI/2, Math.min(Math.PI/2, euler.x));
            this.camera.quaternion.setFromEuler(euler);
        }
    }
    
    render() {
        this.renderer.render(this.scene, this.camera);
    }
    
    addMorality(amount) {
        this.morality = Math.max(-100, Math.min(100, this.morality + amount));
    }
    
    checkFormUnlocks() {
        const unlockThresholds = {
            wolf: { morality: -20, message: "The wolf spirit awakens within you..." },
            bat: { morality: -50, message: "The bat's gift of flight is yours..." },
            owl: { morality: 30, message: "The wise owl shares its sight..." },
            cat: { morality: 60, message: "The cat's grace flows through you..." }
        };
        
        Object.entries(unlockThresholds).forEach(([form, requirement]) => {
            if (!this.unlockedForms.includes(form)) {
                if ((requirement.morality < 0 && this.morality <= requirement.morality) ||
                    (requirement.morality > 0 && this.morality >= requirement.morality)) {
                    this.unlockedForms.push(form);
                    this.showMessage(requirement.message, 2000);
                }
            }
        });
    }
    
    updateUI() {
        // Update health bar
        const healthPercentage = (this.player.health / this.player.maxHealth) * 100;
        document.getElementById('healthFill').style.width = healthPercentage + '%';
        document.getElementById('healthText').textContent = `${Math.ceil(this.player.health)}/${this.player.maxHealth}`;
        
        // Update stamina bar
        const staminaPercentage = (this.player.stamina / this.player.maxStamina) * 100;
        document.getElementById('staminaFill').style.width = staminaPercentage + '%';
        document.getElementById('staminaText').textContent = `${Math.ceil(this.player.stamina)}/${this.player.maxStamina}`;
        
        // Update morality meter
        const moralityPercentage = ((this.morality + 100) / 200) * 100;
        document.getElementById('moralityFill').style.width = moralityPercentage + '%';
        
        let moralityText = 'Neutral';
        if (this.morality < -60) moralityText = 'Dark';
        else if (this.morality < -20) moralityText = 'Twilight';
        else if (this.morality > 60) moralityText = 'Radiant';
        else if (this.morality > 20) moralityText = 'Light';
        document.getElementById('moralityText').textContent = moralityText;
        
        // Update transformation buttons
        document.querySelectorAll('.form-btn').forEach(btn => {
            const form = btn.dataset.form;
            const isUnlocked = this.unlockedForms.includes(form);
            const isActive = this.player.currentForm === form;
            
            btn.classList.toggle('locked', !isUnlocked);
            btn.classList.toggle('active', isActive);
        });
    }
    
    showMessage(text, duration = 2000) {
        const messagesDiv = document.getElementById('messages');
        messagesDiv.textContent = text;
        messagesDiv.style.display = 'block';
        
        setTimeout(() => {
            messagesDiv.style.display = 'none';
        }, duration);
    }
    
    addParticle(x, y, z, color, velocity) {
        this.particles.push(new Particle(this.scene, x, y, z, color, velocity));
    }
}

class Player {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.mesh = null;
        
        // Stats
        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.maxStamina = 100;
        this.stamina = this.maxStamina;
        
        // Current form
        this.currentForm = 'human';
        this.transformCooldown = 0;
        
        // Create initial mesh
        this.createMesh();
    }
    
    createMesh() {
        // Remove existing mesh
        if (this.mesh) {
            this.scene.remove(this.mesh);
        }
        
        // Create new mesh based on current form
        const geometry = this.getFormGeometry();
        const material = this.getFormMaterial();
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        
        // Position relative to camera
        this.mesh.position.set(0, -1, -3);
        this.camera.add(this.mesh);
    }
    
    getFormGeometry() {
        switch (this.currentForm) {
            case 'human':
                return new THREE.BoxGeometry(0.6, 1.8, 0.3);
            case 'wolf':
                return new THREE.BoxGeometry(1.2, 0.8, 0.4);
            case 'bat':
                return new THREE.BoxGeometry(0.4, 0.3, 0.8);
            case 'owl':
                return new THREE.SphereGeometry(0.4, 16, 16);
            case 'cat':
                return new THREE.BoxGeometry(0.8, 0.6, 0.3);
            default:
                return new THREE.BoxGeometry(0.6, 1.8, 0.3);
        }
    }
    
    getFormMaterial() {
        const colors = {
            human: 0x4a5568,
            wolf: 0x2d3748,
            bat: 0x1a1a1a,
            owl: 0x8b4513,
            cat: 0x9f7aea
        };
        
        return new THREE.MeshLambertMaterial({ 
            color: colors[this.currentForm] || colors.human 
        });
    }
    
    update(deltaTime, keys, game) {
        this.updateAbilities(keys, game);
        this.updateStats(deltaTime);
        
        // Transform cooldown
        if (this.transformCooldown > 0) {
            this.transformCooldown -= deltaTime;
        }
        
        // Add transformation glow effect
        if (this.transformCooldown > 0 && this.mesh) {
            const glowIntensity = this.transformCooldown / 2000;
            this.mesh.material.emissive = new THREE.Color(0x8aaaff).multiplyScalar(0.3 * glowIntensity);
        } else if (this.mesh) {
            this.mesh.material.emissive = new THREE.Color(0x000000);
        }
    }
    
    updateAbilities(keys, game) {
        if (keys[' '] && this.stamina >= 20) { // Space bar
            this.useAbility(game);
        }
    }
    
    updateStats(deltaTime) {
        const dt = deltaTime / 1000;
        
        // Regenerate stamina
        if (this.stamina < this.maxStamina) {
            this.stamina += 20 * dt;
        }
        this.stamina = Math.min(this.maxStamina, this.stamina);
        
        // Regenerate health slowly
        if (this.health < this.maxHealth) {
            this.health += 2 * dt;
        }
        this.health = Math.min(this.maxHealth, this.health);
    }
    
    tryTransform(form) {
        if (this.transformCooldown > 0) return false;
        
        // Check if form is unlocked
        const game = window.gameInstance;
        if (!game.unlockedForms.includes(form)) return false;
        
        this.currentForm = form;
        this.transformCooldown = 2000;
        
        // Recreate mesh
        this.createMesh();
        
        // Add transformation particles
        const position = game.controls.getObject().position;
        for (let i = 0; i < 20; i++) {
            const angle = (Math.PI * 2 * i) / 20;
            const radius = 2;
            game.addParticle(
                position.x + Math.cos(angle) * radius,
                position.y,
                position.z + Math.sin(angle) * radius,
                0x8aaaff,
                {
                    x: Math.cos(angle) * 5,
                    y: Math.random() * 5,
                    z: Math.sin(angle) * 5
                }
            );
        }
        
        return true;
    }
    
    getFormStats() {
        const forms = {
            human: { speed: 8, jumpPower: 6 },
            wolf: { speed: 12, jumpPower: 5 },
            bat: { speed: 6, jumpPower: 10 },
            owl: { speed: 7, jumpPower: 8 },
            cat: { speed: 10, jumpPower: 9 }
        };
        return forms[this.currentForm] || forms.human;
    }
    
    useAbility(game) {
        if (this.stamina < 20) return;
        
        this.stamina -= 20;
        const position = game.controls.getObject().position;
        
        switch (this.currentForm) {
            case 'wolf':
                this.wolfHowl(game, position);
                break;
            case 'bat':
                this.batEcholocation(game, position);
                break;
            case 'owl':
                this.owlSight(game, position);
                break;
            case 'cat':
                this.catPounce(game, position);
                break;
            default:
                this.humanAttack(game, position);
        }
    }
    
    wolfHowl(game, position) {
        for (let i = 0; i < 30; i++) {
            const angle = Math.random() * Math.PI * 2;
            const elevation = Math.random() * Math.PI - Math.PI/2;
            const speed = 5 + Math.random() * 10;
            game.addParticle(
                position.x,
                position.y,
                position.z,
                0xff6b6b,
                {
                    x: Math.cos(angle) * Math.cos(elevation) * speed,
                    y: Math.sin(elevation) * speed,
                    z: Math.sin(angle) * Math.cos(elevation) * speed
                }
            );
        }
        game.addMorality(-5);
    }
    
    batEcholocation(game, position) {
        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                for (let j = 0; j < 15; j++) {
                    const angle = (Math.PI * 2 * j) / 15;
                    const speed = 10;
                    game.addParticle(
                        position.x,
                        position.y,
                        position.z,
                        0x4ecdc4,
                        {
                            x: Math.cos(angle) * speed,
                            y: 0,
                            z: Math.sin(angle) * speed
                        }
                    );
                }
            }, i * 200);
        }
        game.addMorality(-2);
    }
    
    owlSight(game, position) {
        for (let i = 0; i < 20; i++) {
            const angle = Math.random() * Math.PI * 2;
            const elevation = Math.random() * Math.PI - Math.PI/2;
            const speed = 8;
            game.addParticle(
                position.x,
                position.y,
                position.z,
                0xffd700,
                {
                    x: Math.cos(angle) * Math.cos(elevation) * speed,
                    y: Math.sin(elevation) * speed,
                    z: Math.sin(angle) * Math.cos(elevation) * speed
                }
            );
        }
        game.addMorality(3);
    }
    
    catPounce(game, position) {
        // Quick forward dash
        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(game.camera.quaternion);
        game.velocity.add(forward.multiplyScalar(10));
        
        for (let i = 0; i < 15; i++) {
            game.addParticle(
                position.x,
                position.y,
                position.z,
                0x9f7aea,
                {
                    x: (Math.random() - 0.5) * 5,
                    y: (Math.random() - 0.5) * 5,
                    z: (Math.random() - 0.5) * 5
                }
            );
        }
        game.addMorality(1);
    }
    
    humanAttack(game, position) {
        // Sword swing particles
        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(game.camera.quaternion);
        
        for (let i = 0; i < 10; i++) {
            const spread = (Math.random() - 0.5) * 2;
            game.addParticle(
                position.x + forward.x,
                position.y,
                position.z + forward.z,
                0xe2e8f0,
                {
                    x: forward.x * 10 + spread,
                    y: Math.random() * 5,
                    z: forward.z * 10 + spread
                }
            );
        }
    }
}

class World {
    constructor(scene) {
        this.scene = scene;
        this.createTerrain();
        this.createTrees();
        this.createPlatforms();
    }
    
    createTerrain() {
        // Ground plane
        const groundGeometry = new THREE.PlaneGeometry(200, 200);
        const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x2d3748 });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);
        
        // Add some hills
        for (let i = 0; i < 5; i++) {
            const hillGeometry = new THREE.SphereGeometry(10, 16, 16);
            const hillMaterial = new THREE.MeshLambertMaterial({ color: 0x4a5568 });
            const hill = new THREE.Mesh(hillGeometry, hillMaterial);
            hill.position.set(
                (Math.random() - 0.5) * 150,
                -5,
                (Math.random() - 0.5) * 150
            );
            hill.scale.y = 0.5;
            hill.receiveShadow = true;
            this.scene.add(hill);
        }
    }
    
    createTrees() {
        for (let i = 0; i < 20; i++) {
            // Trunk
            const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.5, 8);
            const trunkMaterial = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
            const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
            
            // Leaves
            const leavesGeometry = new THREE.SphereGeometry(3, 8, 8);
            const leavesMaterial = new THREE.MeshLambertMaterial({ color: 0x2d5016 });
            const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
            leaves.position.y = 5;
            
            // Group tree parts
            const tree = new THREE.Group();
            tree.add(trunk);
            tree.add(leaves);
            
            tree.position.set(
                (Math.random() - 0.5) * 180,
                4,
                (Math.random() - 0.5) * 180
            );
            
            trunk.castShadow = true;
            leaves.castShadow = true;
            trunk.receiveShadow = true;
            leaves.receiveShadow = true;
            
            this.scene.add(tree);
        }
    }
    
    createPlatforms() {
        const platforms = [
            { x: 10, y: 3, z: 0, w: 8, h: 1, d: 8 },
            { x: 25, y: 6, z: 15, w: 6, h: 1, d: 6 },
            { x: -15, y: 4, z: -20, w: 10, h: 1, d: 10 },
            { x: 0, y: 8, z: 30, w: 12, h: 1, d: 12 },
        ];
        
        platforms.forEach(platform => {
            const geometry = new THREE.BoxGeometry(platform.w, platform.h, platform.d);
            const material = new THREE.MeshLambertMaterial({ color: 0x4a5568 });
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(platform.x, platform.y, platform.z);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            this.scene.add(mesh);
        });
    }
}

class Particle {
    constructor(scene, x, y, z, color, velocity) {
        this.scene = scene;
        this.velocity = velocity;
        this.life = 1;
        this.decay = 0.01 + Math.random() * 0.02;
        this.isDead = false;
        
        // Create particle mesh
        const geometry = new THREE.SphereGeometry(0.1, 8, 8);
        const material = new THREE.MeshBasicMaterial({ 
            color: color,
            transparent: true,
            opacity: 1
        });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.set(x, y, z);
        scene.add(this.mesh);
    }
    
    update(deltaTime) {
        const dt = deltaTime / 1000;
        
        // Update position
        this.mesh.position.x += this.velocity.x * dt;
        this.mesh.position.y += this.velocity.y * dt;
        this.mesh.position.z += this.velocity.z * dt;
        
        // Apply drag
        this.velocity.x *= 0.98;
        this.velocity.y *= 0.98;
        this.velocity.z *= 0.98;
        
        // Fade out
        this.life -= this.decay;
        this.mesh.material.opacity = this.life;
        
        if (this.life <= 0) {
            this.scene.remove(this.mesh);
            this.isDead = true;
        }
    }
}

// Initialize the game
window.gameInstance = new Game();