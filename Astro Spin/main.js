// Get the canvas element from the HTML
const canvas = document.querySelector('#glCanvas');
// Get the WebGL rendering context (GPU interface)
const gl = canvas.getContext('webgl');
// Get UI elements for interaction and display
const uiCountdown = document.getElementById('countdown'); // countdown text
const uiScore = document.getElementById('score'); // score display
const uiGameOver = document.getElementById('gameOverScreen'); // game over panel
const uiFinalScore = document.getElementById('finalScore'); // final score text

// If WebGL is not supported, show an alert
if (!gl) { alert("WebGL not supported"); }


// ===================== 1. SHADERS =====================

// Vertex Shader (runs per vertex)
const vsSource = `
attribute vec4 aVertexPosition;  // position of each vertex
attribute vec4 aVertexColor;     // color of each vertex

uniform mat4 uModelViewMatrix;   // object transformation matrix
uniform mat4 uProjectionMatrix;  // camera projection matrix

varying lowp vec4 vColor;        // pass color to fragment shader

void main() { 
    // Final position of vertex on screen
    gl_Position = uProjectionMatrix * uModelViewMatrix * aVertexPosition; 
    
    // Pass color to fragment shader
    vColor = aVertexColor; 
}`;

// Fragment Shader (runs per pixel)
const fsSource = `
varying lowp vec4 vColor; // interpolated color from vertex shader

void main() { 
    // Set pixel color
    gl_FragColor = vColor; 
}`;


// Function to compile and link shaders into a program
function initShaderProgram(gl, vs, fs) {

    // Create and compile vertex shader
    const vShader = gl.createShader(gl.VERTEX_SHADER); 
    gl.shaderSource(vShader, vs); 
    gl.compileShader(vShader);

    // Create and compile fragment shader
    const fShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fShader, fs); 
    gl.compileShader(fShader);

    // Create program and attach shaders
    const prog = gl.createProgram(); 
    gl.attachShader(prog, vShader); 
    gl.attachShader(prog, fShader); 

    // Link program (combine shaders)
    gl.linkProgram(prog);

    return prog; // return usable shader program
}

// Initialize shader program
const shaderProgram = initShaderProgram(gl, vsSource, fsSource);

// Store attribute and uniform locations for easy access
const programInfo = {
    program: shaderProgram,

    attribLocations: {
        vertexPosition: gl.getAttribLocation(shaderProgram, 'aVertexPosition'), // position input
        vertexColor: gl.getAttribLocation(shaderProgram, 'aVertexColor') // color input
    },

    uniformLocations: {
        projectionMatrix: gl.getUniformLocation(shaderProgram, 'uProjectionMatrix'), // projection
        modelViewMatrix: gl.getUniformLocation(shaderProgram, 'uModelViewMatrix') // transform
    },
};


// ===================== 2. GEOMETRY =====================

// Create buffers for geometry and colors
function initBuffers(gl) {

    // Vertex positions (triangles forming a pyramid-like object)
    const positions = [
        0, .5, 0, -.4, -.2, .4, .4, -.2, .4, // Front face
        0, .5, 0, .4, -.2, .4, .4, -.2, -.4, // Right face
        0, .5, 0, .4, -.2, -.4, -.4, -.2, -.4, // Back face
        0, .5, 0, -.4, -.2, -.4, -.4, -.2, .4  // Left face
    ];

    // Colors for spaceship (cyan)
    const shipCols = new Array(12).fill([0, 1, 1, 1]).flat();

    // Colors for asteroids (brown)
    const astCols = new Array(12).fill([0.5, 0.25, 0.05, 1]).flat();

    // Create and fill position buffer
    const posBuf = gl.createBuffer(); 
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); 
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

    // Create and fill ship color buffer
    const sColBuf = gl.createBuffer(); 
    gl.bindBuffer(gl.ARRAY_BUFFER, sColBuf); 
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shipCols), gl.STATIC_DRAW);

    // Create and fill asteroid color buffer
    const aColBuf = gl.createBuffer(); 
    gl.bindBuffer(gl.ARRAY_BUFFER, aColBuf); 
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(astCols), gl.STATIC_DRAW);

    // Return all buffers
    return { position: posBuf, shipColor: sColBuf, astColor: aColBuf, count: 12 };
}

// Initialize buffers
const buffers = initBuffers(gl);


// ===================== 3. GAME STATE =====================

// Current game state
let gameState = "COUNTDOWN";

// Player properties
let shipX = 0;       // horizontal position
let shipSpin = 0;    // rotation

// Score and objects
let distance = 0;    // distance traveled
let asteroids = [];  // list of asteroids

// Store pressed keys
const keys = {};

// Key press handler
window.onkeydown = e => keys[e.key] = true;

// Key release handler
window.onkeyup = e => keys[e.key] = false;


// Reset the game
function resetGame() {
    uiGameOver.style.display = "none"; // hide game over screen
    shipX = 0; 
    shipSpin = 0; 
    distance = 0; 
    asteroids = []; // clear asteroids
    startCountdown(); // restart countdown
}


// Start countdown before game begins
function startCountdown() {
    gameState = "COUNTDOWN";

    let count = 3; 
    uiCountdown.innerText = count;

    let timer = setInterval(() => {
        count--;

        if (count > 0) uiCountdown.innerText = count;
        else if (count === 0) uiCountdown.innerText = "FLY!";
        else {
            clearInterval(timer); // stop timer
            uiCountdown.innerText = "";
            gameState = "PLAYING"; // start game
        }
    }, 
  1000);
}


// ===================== MAIN RENDER LOOP =====================

function render(now) {

    // Set viewport to canvas size
    gl.viewport(0, 0, canvas.width, canvas.height);

    // Clear screen color
    gl.clearColor(0, 0, 0.05, 1);

    // Clear color + depth buffer
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); //like removing everything before i start again

    // Enable depth testing (3D)
    gl.enable(gl.DEPTH_TEST);

    // Create projection matrix
    const proj = mat4.create(); // 
    mat4.perspective(proj, 45 * Math.PI / 180, canvas.width/canvas.height, 0.1, 100); // This creates the camera lens, Field of view (45°) for Near and far clipping

    // Game logic only runs when playing
    if (gameState === "PLAYING") { // This is where the game actually updates

        distance++; // increase score

        // Update score UI
        uiScore.innerText = `Distance: ${Math.floor(distance/10)}m`;

        // Move ship left
        if (keys['ArrowLeft'] || keys['a']) { 
            shipX -= 0.07; 
            shipSpin += 0.12; 
        }

        // Move ship right
        else if (keys['ArrowRight'] || keys['d']) { 
            shipX += 0.07;  // 0.07 is small value which helps for smooth movement If it was a bigger value like 1 the ship would teleport
            shipSpin -= 0.12;  // 0.12 Slightly higher than movement for visible rotation gives feedback when turning
        }

        // Slow down spin when idle
        else { 
            shipSpin *= 0.9; // slows rotation instead of stopping instantly
        }

        // Randomly spawn asteroids every 1.2 seconds 0.02*60 Frames Per Seconds
        if (Math.random() < 0.02) 
            asteroids.push({x:(Math.random()-0.5)*15, z:-60, speed:0.2}); // spreads the asteroids across screen width *15 expands the range 
        // z=-60 spawns the asteroid far away giving the character time to react
    }

    // Draw spaceship, -1.5 Moves ship downward so it can be near bottom of screen
    drawObj([shipX, -1.5, -6], [1.5, 0, shipSpin], [1, 1, 1], proj, buffers.shipColor);  // the -6 value Keeps ship in front of camera and leaves space for asteroids to come toward it

    // Loop through asteroids
    for (let i = asteroids.length - 1; i >= 0; i--) {
        
        let a = asteroids[i];

        // Move asteroid forward
        if (gameState === "PLAYING") a.z += a.speed;

        // Draw asteroid  [now*0.001, now*0.001, 0] Converts milliseconds seconds without it the rotation would be insanely fast
        drawObj([a.x, 0, a.z], [now*0.001, now*0.001, 0], [1.5, 1.5, 1.5], proj, buffers.astColor); // [1.5, 1.5, 1.5] Makes objects large enough to see 

        // Collision detection
        if (gameState === "PLAYING" &&
            Math.abs(a.z + 6) < 1.0 && // this checks if asteroid is near the ship
            Math.abs(a.x - shipX) < 1.2) {

            gameState = "GAMEOVER";

            // Show game over screen
            uiGameOver.style.display = "block";

            // Show final score
            uiFinalScore.innerText = `Distance: ${Math.floor(distance/10)}m`;
        }

        // Remove asteroid when past camera
        if (a.z > 5) asteroids.splice(i, 1); // Camera is at 0 Ship at -6 So >5 means asteroid is past screen
    }

    // Request next frame
    requestAnimationFrame(render); // Hey browser, run render() again on the next frame.
}


// ===================== DRAW FUNCTION =====================

// Draw a single object
function drawObj(pos, rot, sca, proj, colBuf) {

    // Create a 4×4 identity matrix transformation matrix
    const mv = mat4.create(); 

    // Apply transformations
    mat4.translate(mv, mv, pos); // Moves the object to a position in space
    mat4.rotate(mv, mv, rot[0], [1,0,0]); // Rotates the object forward/backward
    mat4.rotate(mv, mv, rot[1], [0,1,0]); // Rotates left/right
    mat4.rotate(mv, mv, rot[2], [0,0,1]); // Spins the object
    mat4.scale(mv, mv, sca); // Changes size of object

    // Use shader program
    gl.useProgram(programInfo.program);

    // Send matrices to GPU
    gl.uniformMatrix4fv(programInfo.uniformLocations.projectionMatrix, false, proj);
    gl.uniformMatrix4fv(programInfo.uniformLocations.modelViewMatrix, false, mv);

    // Bind position buffer
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.position);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexPosition);

    // Bind color buffer
    gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexColor, 4, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexColor);

    // Draw triangles
    gl.drawArrays(gl.TRIANGLES, 0, 12);
}


// ===================== START GAME =====================

// When page loads
window.onload = () => {

    // Set canvas size to screen
    canvas.width = window.innerWidth; 
    canvas.height = window.innerHeight;

    // Start countdown
    startCountdown();

    // Start render loop
    requestAnimationFrame(render);
};