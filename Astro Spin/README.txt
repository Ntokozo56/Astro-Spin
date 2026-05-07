ASTRO-SPIN — Space Aviator Game
README & Documentation
GAME NAME : ASTRO-SPIN

OVERVIEW
Astro-Spin is a 3D endless-runner space survival game built
using raw WebGL (OpenGL ES 2.0 via the browser) and vanilla
JavaScript. You pilot a cyan spacecraft through a relentless
asteroid field. The longer you survive, the further you fly.
How far can you go before a rock takes you out?

RULES
1. A 3-2-1 countdown plays before each mission launches.
2. Pilot your ship left and right to dodge incoming asteroids.
3. Asteroids spawn randomly and fly toward you continuously.
4. If an asteroid collides with your ship, it is GAME OVER.
5. Your score is measured in metres (distance travelled).
6. There is no finish line — survive as long as you can.
7. Click "RESTART MISSION" on the Game Over screen to retry.

CONTROLS
  Arrow Left  /  A  —  Move ship left  (ship spins left)
  Arrow Right /  D  —  Move ship right (ship spins right)
  No key held       —  Ship spin dampens back to centre

Note: When you steer left or right the ship visually spins
on its Z-axis to indicate the banking manoeuvre.

HOW TO RUN (No Compilation Required)

This game runs entirely in the browser. No build tools,
no npm, no server setup needed

STEPS:
  1. Place the following files in the SAME folder:
       - index.html
       - astrospin.js
  2. Open index.html in your browser:
       - Chrome or Edge : double-click index.html
  3. The 3-2-1 countdown will start automatically.
     Use Arrow Keys or A/D to fly!

REQUIREMENTS:
  - A modern browser with WebGL support
    (Chrome, Firefox, Edge, Safari
  - Internet connection on first load
    (the gl-matrix library is loaded from a CDN)
  - No installation, no compiler, no dependencies to install

SOURCE FILES
  index.html  — HTML shell, CSS styling, UI overlay elements
                (countdown display, score, game-over screen,
                 restart button)

  astrospin.js    — All game logic:
                  • WebGL initialisation
                  • GLSL vertex & fragment shaders
                  • Geometry (ship pyramid + asteroid mesh)
                  • GPU buffer creation and binding
                  • Game state machine (COUNTDOWN / PLAYING
                    / GAMEOVER)
                  • Render loop (requestAnimationFrame)
                  • Keyboard input handling
                  • Asteroid spawning and movement
                  • Collision detection
                  • Score tracking

OPENGL / WEBGL CONCEPTS USED
--------------------------------------------------------------
  Vertex Shader           GLSL shader transforms each vertex
                          using Model-View and Projection
                          matrices passed as uniforms.

  Fragment Shader         Outputs per-fragment colour
                          interpolated from vertex colours
                          (vColor varying).

  Perspective Projection  mat4.perspective() — 45° FoV,
                          dynamic aspect ratio, near/far
                          clipping planes.

  Model-View Matrix       Built per object each frame using:
                            mat4.translate()  — position
                            mat4.rotate()     — spin / tumble
                            mat4.scale()      — object size

  Vertex Buffers          gl.createBuffer() / gl.bufferData()
                          Separate position buffer and colour
                          buffers uploaded to the GPU.

  Attribute Pointers      gl.vertexAttribPointer() binds
                          position (vec3) and colour (vec4)
                          streams to shader attributes.

  Index / Draw Call       gl.drawArrays(gl.TRIANGLES, 0, 12)
                          Draws the 4-face pyramid (ship and
                          asteroid share the same geometry).

  Depth Testing           gl.enable(gl.DEPTH_TEST) ensures
                          correct front-to-back rendering.

  Event Listeners         window.onkeydown / onkeyup track
                          held keys for smooth ship movement.

  gl-matrix Library       Provides mat4 utilities for all
                          matrix operations (loaded via CDN).

DESIGN OVERVIEW
Architecture:
  index.html
      └── loads astrospin.js
               ├── Shader compilation & program linking
               ├── Buffer initialisation (geometry + colours)
               ├── Game state machine
               │     COUNTDOWN → PLAYING → GAMEOVER
               └── Render loop (requestAnimationFrame)
                     ├── Clear buffers
                     ├── Build Projection matrix
                     ├── Update game logic (if PLAYING)
                     ├── Draw ship   (drawObj)
                     └── Draw + check asteroids (drawObj)

Rendering Pipeline (per frame):
  1. Clear colour buffer (deep space blue-black)
  2. Clear depth buffer
  3. Build perspective projection matrix
  4. If PLAYING: update ship position, spawn asteroids,
     increment distance score
  5. Draw ship pyramid with cyan vertex colours
  6. For each asteroid:
       a. Advance Z position toward camera
       b. Draw tumbling brown pyramid
       c. Check collision with ship
       d. Remove asteroid if it passes the camera

Collision Detection:
  Simple axis-aligned bounding box (AABB) check:
    |asteroid.z - shipZ| < 1.0
    |asteroid.x - shipX| < 1.2

Ship Banking Visual:
  When the player steers left/right, a spin value is added
  to the ship's Z-rotation each frame. When no key is held
  the spin decays by a factor of 0.9 per frame (damping),
  making the ship naturally return to upright.

KNOWN LIMITATIONS
- All asteroids use the same pyramid geometry as the ship
  (different colour only). A future version could use a
  custom jagged mesh for more realism.
- No lives / shield system — one hit ends the game.
- No audio. Web Audio API integration would improve feel.
- Canvas is sized once on load; resizing the window does
  not update the WebGL viewport dynamically.

POSSIBLE EXTENSIONS
- Multiple lives / shield power-ups
- Increasing asteroid speed over time
- Custom asteroid mesh with index buffers
- Texture mapping (rock surface, hull panels)
- Particle explosion effect on collision
- Background star-field layer
- High-score storage via localStorage
- Mobile touch controls

CREDITS
  Engine   : Raw WebGL (OpenGL ES 2.0 in the browser)
  Math     : gl-matrix v2.8.1 (cdnjs.cloudflare.com)
  Language : HTML5 + Vanilla JavaScript
  Fonts    : Courier New (system monospace)

