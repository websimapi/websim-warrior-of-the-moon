class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        this.keys = {};
        this.lastTime = 0;
        
        // Game state
        this.morality = 0; // -100 to 100, affects available transformations
        this.unlockedForms = ['human'];
        
        // Initialize player
        this.player = new Player(this.width / 2, this.height - 100);
        
        // Initialize world
        this.world = new World(this);
        this.enemies = [];
        this.particles = [];
        
        this.setupEventListeners();
        this.updateUI();
        this.gameLoop();
        
        this.showMessage("Welcome, Warrior of the Moon. Your journey begins...", 3000);
    }
    
    setupEventListeners() {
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
    }
    
    gameLoop(currentTime = 0) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.render();
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    update(deltaTime) {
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
    
    render() {
        // Clear canvas with night sky gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#0f0f23');
        gradient.addColorStop(0.7, '#1a1a2e');
        gradient.addColorStop(1, '#16213e');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw stars
        this.drawStars();
        
        // Draw moon
        this.drawMoon();
        
        // Draw world
        this.world.render(this.ctx);
        
        // Draw enemies
        this.enemies.forEach(enemy => enemy.render(this.ctx));
        
        // Draw particles
        this.particles.forEach(particle => particle.render(this.ctx));
        
        // Draw player
        this.player.render(this.ctx);
    }
    
    drawStars() {
        this.ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 100; i++) {
            const x = (i * 37) % this.width;
            const y = (i * 71) % (this.height * 0.6);
            const size = Math.sin(Date.now() * 0.001 + i) * 0.5 + 1;
            this.ctx.globalAlpha = 0.3 + Math.sin(Date.now() * 0.002 + i) * 0.3;
            this.ctx.fillRect(x, y, size, size);
        }
        this.ctx.globalAlpha = 1;
    }
    
    drawMoon() {
        const moonX = this.width - 150;
        const moonY = 80;
        const moonRadius = 40;
        
        // Moon glow
        const moonGlow = this.ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, moonRadius * 2);
        moonGlow.addColorStop(0, 'rgba(138, 170, 255, 0.3)');
        moonGlow.addColorStop(1, 'rgba(138, 170, 255, 0)');
        this.ctx.fillStyle = moonGlow;
        this.ctx.fillRect(moonX - moonRadius * 2, moonY - moonRadius * 2, moonRadius * 4, moonRadius * 4);
        
        // Moon body
        this.ctx.fillStyle = '#f7fafc';
        this.ctx.beginPath();
        this.ctx.arc(moonX, moonY, moonRadius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Moon craters
        this.ctx.fillStyle = '#e2e8f0';
        this.ctx.beginPath();
        this.ctx.arc(moonX - 10, moonY - 8, 5, 0, Math.PI * 2);
        this.ctx.arc(moonX + 8, moonY + 5, 3, 0, Math.PI * 2);
        this.ctx.arc(moonX - 5, moonY + 10, 4, 0, Math.PI * 2);
        this.ctx.fill();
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
    
    addParticle(x, y, color, velocity) {
        this.particles.push(new Particle(x, y, color, velocity));
    }
}

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 40;
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        
        // Stats
        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.maxStamina = 100;
        this.stamina = this.maxStamina;
        
        // Current form
        this.currentForm = 'human';
        this.transformCooldown = 0;
        
        // Animation
        this.animationFrame = 0;
        this.animationSpeed = 0.1;
        this.facing = 1; // 1 for right, -1 for left
    }
    
    update(deltaTime, keys, game) {
        this.updateMovement(keys, deltaTime);
        this.updatePhysics(deltaTime);
        this.updateAbilities(keys, game);
        this.updateStats(deltaTime);
        this.updateAnimation(deltaTime);
        
        // Transform cooldown
        if (this.transformCooldown > 0) {
            this.transformCooldown -= deltaTime;
        }
    }
    
    updateMovement(keys, deltaTime) {
        const formStats = this.getFormStats();
        let speed = formStats.speed;
        
        // Sprint
        if (keys['shift'] && this.stamina > 0) {
            speed *= 1.5;
            this.stamina -= 30 * (deltaTime / 1000);
        }
        
        // Horizontal movement
        if (keys['a']) {
            this.vx = -speed;
            this.facing = -1;
        } else if (keys['d']) {
            this.vx = speed;
            this.facing = 1;
        } else {
            this.vx *= 0.8; // Friction
        }
        
        // Jumping
        if (keys['w'] && this.onGround) {
            this.vy = -formStats.jumpPower;
            this.onGround = false;
        }
        
        // Special abilities
        if (keys['s']) {
            this.crouch();
        }
    }
    
    updatePhysics(deltaTime) {
        const dt = deltaTime / 1000;
        
        // Apply gravity
        this.vy += 800 * dt;
        
        // Update position
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        
        // Boundary constraints
        this.x = Math.max(0, Math.min(1200 - this.width, this.x));
        
        // Ground collision
        if (this.y > 800 - this.height - 50) {
            this.y = 800 - this.height - 50;
            this.vy = 0;
            this.onGround = true;
        }
    }
    
    updateAbilities(keys, game) {
        if (keys[' ']) { // Space bar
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
    
    updateAnimation(deltaTime) {
        this.animationFrame += this.animationSpeed * (deltaTime / 16);
    }
    
    tryTransform(form) {
        if (this.transformCooldown > 0) return false;
        
        // Check if form is unlocked (this would be checked in game)
        const game = window.gameInstance;
        if (!game.unlockedForms.includes(form)) return false;
        
        this.currentForm = form;
        this.transformCooldown = 2000; // 2 second cooldown
        
        // Add transformation particles
        for (let i = 0; i < 20; i++) {
            const angle = (Math.PI * 2 * i) / 20;
            const speed = 100;
            game.addParticle(
                this.x + this.width / 2,
                this.y + this.height / 2,
                '#8aaaff',
                {
                    x: Math.cos(angle) * speed,
                    y: Math.sin(angle) * speed
                }
            );
        }
        
        return true;
    }
    
    getFormStats() {
        const forms = {
            human: { speed: 200, jumpPower: 400, size: 1 },
            wolf: { speed: 300, jumpPower: 350, size: 0.8 },
            bat: { speed: 150, jumpPower: 500, size: 0.6 },
            owl: { speed: 180, jumpPower: 450, size: 0.7 },
            cat: { speed: 250, jumpPower: 500, size: 0.7 }
        };
        return forms[this.currentForm] || forms.human;
    }
    
    useAbility(game) {
        if (this.stamina < 20) return;
        
        this.stamina -= 20;
        
        switch (this.currentForm) {
            case 'wolf':
                this.wolfHowl(game);
                break;
            case 'bat':
                this.batEcholocation(game);
                break;
            case 'owl':
                this.owlSight(game);
                break;
            case 'cat':
                this.catPounce(game);
                break;
            default:
                this.humanAttack(game);
        }
    }
    
    wolfHowl(game) {
        // Create howl effect
        for (let i = 0; i < 30; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 50 + Math.random() * 100;
            game.addParticle(
                this.x + this.width / 2,
                this.y + this.height / 2,
                '#ff6b6b',
                {
                    x: Math.cos(angle) * speed,
                    y: Math.sin(angle) * speed
                }
            );
        }
        game.addMorality(-5);
    }
    
    batEcholocation(game) {
        // Echolocation waves
        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                for (let j = 0; j < 15; j++) {
                    const angle = (Math.PI * 2 * j) / 15;
                    const speed = 200;
                    game.addParticle(
                        this.x + this.width / 2,
                        this.y + this.height / 2,
                        '#4ecdc4',
                        {
                            x: Math.cos(angle) * speed,
                            y: Math.sin(angle) * speed
                        }
                    );
                }
            }, i * 200);
        }
        game.addMorality(-2);
    }
    
    owlSight(game) {
        // Wise sight effect
        for (let i = 0; i < 20; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 80;
            game.addParticle(
                this.x + this.width / 2,
                this.y + this.height / 2,
                '#ffd700',
                {
                    x: Math.cos(angle) * speed,
                    y: Math.sin(angle) * speed
                }
            );
        }
        game.addMorality(3);
    }
    
    catPounce(game) {
        // Quick pounce forward
        this.vx += this.facing * 300;
        
        // Graceful particles
        for (let i = 0; i < 15; i++) {
            game.addParticle(
                this.x + this.width / 2,
                this.y + this.height / 2,
                '#9f7aea',
                {
                    x: (Math.random() - 0.5) * 100,
                    y: (Math.random() - 0.5) * 100
                }
            );
        }
        game.addMorality(1);
    }
    
    humanAttack(game) {
        // Basic sword swing
        for (let i = 0; i < 10; i++) {
            const angle = this.facing > 0 ? -Math.PI/4 + Math.random() * Math.PI/2 : Math.PI - Math.PI/4 + Math.random() * Math.PI/2;
            const speed = 150;
            game.addParticle(
                this.x + (this.facing > 0 ? this.width : 0),
                this.y + this.height / 2,
                '#e2e8f0',
                {
                    x: Math.cos(angle) * speed,
                    y: Math.sin(angle) * speed
                }
            );
        }
    }
    
    crouch() {
        this.height = 25;
    }
    
    render(ctx) {
        const formStats = this.getFormStats();
        
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.scale(this.facing, 1);
        
        // Draw transformation glow
        if (this.transformCooldown > 0) {
            const glowIntensity = this.transformCooldown / 2000;
            ctx.globalAlpha = 0.3 * glowIntensity;
            ctx.fillStyle = '#8aaaff';
            ctx.fillRect(-this.width, -this.height, this.width * 2, this.height * 2);
            ctx.globalAlpha = 1;
        }
        
        // Draw player based on current form
        this.drawForm(ctx, this.currentForm);
        
        ctx.restore();
    }
    
    drawForm(ctx, form) {
        switch (form) {
            case 'human':
                this.drawHuman(ctx);
                break;
            case 'wolf':
                this.drawWolf(ctx);
                break;
            case 'bat':
                this.drawBat(ctx);
                break;
            case 'owl':
                this.drawOwl(ctx);
                break;
            case 'cat':
                this.drawCat(ctx);
                break;
        }
    }
    
    drawHuman(ctx) {
        // Body
        ctx.fillStyle = '#4a5568';
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
        
        // Head
        ctx.fillStyle = '#f7fafc';
        ctx.beginPath();
        ctx.arc(0, -this.height/2 - 10, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // Sword
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(this.width/2, 0);
        ctx.lineTo(this.width/2 + 15, -20);
        ctx.stroke();
    }
    
    drawWolf(ctx) {
        // Body
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height * 0.6);
        
        // Head
        ctx.fillStyle = '#4a5568';
        ctx.fillRect(-this.width/2 - 5, -this.height/2 - 8, this.width/2, this.height/3);
        
        // Eyes
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.arc(-this.width/2, -this.height/2 - 5, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Tail
        ctx.beginPath();
        ctx.arc(this.width/2 + 5, 0, 5, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawBat(ctx) {
        // Body
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(-this.width/3, -this.height/3, this.width/2, this.height/2);
        
        // Wings
        ctx.fillStyle = '#2d3748';
        const wingSpan = Math.sin(this.animationFrame) * 5 + 15;
        ctx.beginPath();
        ctx.moveTo(-wingSpan, 0);
        ctx.lineTo(-wingSpan/2, -10);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-wingSpan/2, 10);
        ctx.closePath();
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(wingSpan, 0);
        ctx.lineTo(wingSpan/2, -10);
        ctx.lineTo(5, 0);
        ctx.lineTo(wingSpan/2, 10);
        ctx.closePath();
        ctx.fill();
        
        // Eyes
        ctx.fillStyle = '#4ecdc4';
        ctx.beginPath();
        ctx.arc(-2, -5, 1, 0, Math.PI * 2);
        ctx.arc(2, -5, 1, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawOwl(ctx) {
        // Body
        ctx.fillStyle = '#8b4513';
        ctx.beginPath();
        ctx.arc(0, 0, this.width/2, 0, Math.PI * 2);
        ctx.fill();
        
        // Head
        ctx.fillStyle = '#deb887';
        ctx.beginPath();
        ctx.arc(0, -this.height/3, this.width/3, 0, Math.PI * 2);
        ctx.fill();
        
        // Eyes
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(-5, -this.height/3, 4, 0, Math.PI * 2);
        ctx.arc(5, -this.height/3, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(-5, -this.height/3, 2, 0, Math.PI * 2);
        ctx.arc(5, -this.height/3, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Beak
        ctx.fillStyle = '#ff8c00';
        ctx.beginPath();
        ctx.moveTo(0, -this.height/3 + 5);
        ctx.lineTo(-3, -this.height/3 + 8);
        ctx.lineTo(3, -this.height/3 + 8);
        ctx.closePath();
        ctx.fill();
    }
    
    drawCat(ctx) {
        // Body
        ctx.fillStyle = '#9f7aea';
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height * 0.7);
        
        // Head
        ctx.beginPath();
        ctx.arc(0, -this.height/2 - 5, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // Ears
        ctx.beginPath();
        ctx.moveTo(-5, -this.height/2 - 10);
        ctx.lineTo(-8, -this.height/2 - 15);
        ctx.lineTo(-2, -this.height/2 - 12);
        ctx.closePath();
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(5, -this.height/2 - 10);
        ctx.lineTo(8, -this.height/2 - 15);
        ctx.lineTo(2, -this.height/2 - 12);
        ctx.closePath();
        ctx.fill();
        
        // Eyes
        ctx.fillStyle = '#68d391';
        ctx.beginPath();
        ctx.arc(-3, -this.height/2 - 5, 2, 0, Math.PI * 2);
        ctx.arc(3, -this.height/2 - 5, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Tail
        ctx.strokeStyle = '#9f7aea';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.width/2 + 10, 0, 8, Math.PI, 0);
        ctx.stroke();
    }
}

class World {
    constructor(game) {
        this.game = game;
        this.platforms = [
            { x: 0, y: 750, width: 1200, height: 50 }, // Ground
            { x: 200, y: 650, width: 150, height: 20 },
            { x: 500, y: 550, width: 200, height: 20 },
            { x: 800, y: 450, width: 150, height: 20 },
            { x: 100, y: 400, width: 100, height: 20 },
        ];
    }
    
    render(ctx) {
        // Draw platforms
        ctx.fillStyle = '#4a5568';
        this.platforms.forEach(platform => {
            ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
            
            // Add some texture
            ctx.fillStyle = '#2d3748';
            for (let i = 0; i < platform.width; i += 20) {
                ctx.fillRect(platform.x + i, platform.y, 2, platform.height);
            }
            ctx.fillStyle = '#4a5568';
        });
        
        // Draw some decorative elements
        this.drawTrees(ctx);
    }
    
    drawTrees(ctx) {
        const trees = [
            { x: 50, y: 700 },
            { x: 300, y: 700 },
            { x: 600, y: 700 },
            { x: 900, y: 700 },
            { x: 1100, y: 700 }
        ];
        
        trees.forEach(tree => {
            // Trunk
            ctx.fillStyle = '#8b4513';
            ctx.fillRect(tree.x, tree.y, 10, 50);
            
            // Leaves
            ctx.fillStyle = '#2d5016';
            ctx.beginPath();
            ctx.arc(tree.x + 5, tree.y - 10, 20, 0, Math.PI * 2);
            ctx.fill();
            
            // Add some darker spots on leaves for night effect
            ctx.fillStyle = '#1a3009';
            ctx.beginPath();
            ctx.arc(tree.x + 8, tree.y - 5, 5, 0, Math.PI * 2);
            ctx.arc(tree.x, tree.y - 12, 7, 0, Math.PI * 2);
            ctx.fill();
        });
    }
}

class Particle {
    constructor(x, y, color, velocity) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.vx = velocity.x;
        this.vy = velocity.y;
        this.life = 1;
        this.decay = 0.01 + Math.random() * 0.02;
        this.size = 2 + Math.random() * 3;
        this.isDead = false;
    }
    
    update(deltaTime) {
        const dt = deltaTime / 1000;
        
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        
        // Apply drag
        this.vx *= 0.98;
        this.vy *= 0.98;
        
        // Fade out
        this.life -= this.decay;
        if (this.life <= 0) {
            this.isDead = true;
        }
    }
    
    render(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Initialize the game
window.gameInstance = new Game();

