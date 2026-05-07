const canvas = document.querySelector('#glCanvas');
const gl = canvas.getContext('webgl');
const uiCountdown = document.getElementById('countdown');
const uiScore = document.getElementById('score');
const uiGameOver = document.getElementById('gameOverScreen');
const uiFinalScore = document.getElementById('finalScore');

if (!gl) { alert("WebGL not supported"); }

// 1. Shaders
const vsSource = 
    `attribute vec4 aVertexPosition; 
     attribute vec4 aVertexColor; 
     uniform mat4 uModelViewMatrix; 
     uniform mat4 uProjectionMatrix; 
     varying lowp vec4 vColor; 
void main() { 
           gl_Position = uProjectionMatrix * uModelViewMatrix * aVertexPosition; 
           vColor = aVertexColor; 
}`;

const fsSource =
  `varying lowp vec4 vColor; 
void main() { 
     gl_FragColor = vColor; 
}`;

function initShaderProgram(gl, vs, fs) {
    const vShader = gl.createShader(gl.VERTEX_SHADER); 
    gl.shaderSource(vShader, vs); 
    gl.compileShader(vShader);

    const fShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fShader, fs); 
    gl.compileShader(fShader);

    const prog = gl.createProgram(); 
    gl.attachShader(prog, vShader); 
    gl.attachShader(prog, fShader); 
    gl.linkProgram(prog);
    return prog;
}

const shaderProgram = initShaderProgram(gl, vsSource, fsSource);
const programInfo = {
    program: shaderProgram,
    attribLocations: { vertexPosition: gl.getAttribLocation(shaderProgram, 'aVertexPosition'), 
    vertexColor: gl.getAttribLocation(shaderProgram, 'aVertexColor') },
    uniformLocations: { projectionMatrix: gl.getUniformLocation(shaderProgram, 'uProjectionMatrix'), 
    modelViewMatrix: gl.getUniformLocation(shaderProgram, 'uModelViewMatrix') },
};

function initBuffers(gl) {
    const positions = [
        0, .5, 0, -.4, -.2, .4, .4, -.2, .4, // Front
        0, .5, 0, .4, -.2, .4, .4, -.2, -.4, // Right
        0, .5, 0, .4, -.2, -.4, -.4, -.2, -.4, // Back
        0, .5, 0, -.4, -.2, -.4, -.4, -.2, .4  // Left
    ];
    const shipCols = new Array(12).fill([0, 1, 1, 1]).flat(); // Cyan
    const astCols = new Array(12).fill([0.5, 0.25, 0.05, 1]).flat(); // Brown

    const posBuf = gl.createBuffer(); 
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); 
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
    const sColBuf = gl.createBuffer(); 
    gl.bindBuffer(gl.ARRAY_BUFFER, sColBuf); 
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shipCols), gl.STATIC_DRAW);
    const aColBuf = gl.createBuffer(); 
    gl.bindBuffer(gl.ARRAY_BUFFER, aColBuf); 
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(astCols), gl.STATIC_DRAW);

    return { position: posBuf, shipColor: sColBuf, astColor: aColBuf, count: 12 };
}

const buffers = initBuffers(gl);

let gameState = "COUNTDOWN";
let shipX = 0, shipSpin = 0, distance = 0, asteroids = [];
const keys = {};
window.onkeydown = e => keys[e.key] = true; window.onkeyup = e => keys[e.key] = false;

function resetGame() {
    uiGameOver.style.display = "none";
    shipX = 0; shipSpin = 0; distance = 0; asteroids = [];
    startCountdown();
}

function startCountdown() {
    gameState = "COUNTDOWN";
    let count = 3; uiCountdown.innerText = count;
    let timer = setInterval(() => {
        count--;
        if (count > 0) uiCountdown.innerText = count;
        else if (count === 0) uiCountdown.innerText = "FLY!";
        else { clearInterval(timer); uiCountdown.innerText = ""; gameState = "PLAYING"; }
    }, 1000);
}

function render(now) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0.05, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    const proj = mat4.create();
    mat4.perspective(proj, 45 * Math.PI / 180, canvas.width/canvas.height, 0.1, 100);

    if (gameState === "PLAYING") {
        distance++;
        uiScore.innerText = `Distance: ${Math.floor(distance/10)}m`;

        if (keys['ArrowLeft'] || keys['a']) 
            { shipX -= 0.07; 
                shipSpin += 0.12; }
        else if (keys['ArrowRight'] || keys['d'])
             { shipX += 0.07; 
                shipSpin -= 0.12; }
        else { shipSpin *= 0.9; }

        if (Math.random() < 0.02) asteroids.push({x:(Math.random()-0.5)*15, z:-60, speed:0.2});
    }

  
    drawObj([shipX, -1.5, -6], [1.5, 0, shipSpin], [1, 1, 1], proj, buffers.shipColor);

    
    for (let i = asteroids.length - 1; i >= 0; i--) {
        let a = asteroids[i];
        if (gameState === "PLAYING") a.z += a.speed;
        drawObj([a.x, 0, a.z], [now*0.001, now*0.001, 0], [1.5, 1.5, 1.5], proj, buffers.astColor);

       
        if (gameState === "PLAYING" && Math.abs(a.z + 6) < 1.0 && Math.abs(a.x - shipX) < 1.2) {
            gameState = "GAMEOVER";
            uiGameOver.style.display = "block"; 
            uiFinalScore.innerText = `Distance: ${Math.floor(distance/10)}m`;
        }
        if (a.z > 5) asteroids.splice(i, 1);
    }
    requestAnimationFrame(render);
}

function drawObj(pos, rot, sca, proj, colBuf) {
    const mv = mat4.create();
    mat4.translate(mv, mv, pos);
    mat4.rotate(mv, mv, rot[0], [1,0,0]); mat4.rotate(mv, mv, rot[1], [0,1,0]); mat4.rotate(mv, mv, rot[2], [0,0,1]);
    mat4.scale(mv, mv, sca);

    gl.useProgram(programInfo.program);
    gl.uniformMatrix4fv(programInfo.uniformLocations.projectionMatrix, false, proj);
    gl.uniformMatrix4fv(programInfo.uniformLocations.modelViewMatrix, false, mv);
    
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.position);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexPosition);
    
    gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexColor, 4, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexColor);
    
    gl.drawArrays(gl.TRIANGLES, 0, 12);
}

window.onload = () => {
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    startCountdown();
    requestAnimationFrame(render);
};