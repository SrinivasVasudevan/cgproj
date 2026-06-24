/* GLOBAL CONSTANTS AND VARIABLES */


/* assignment specific globals */
const INPUT_TRIANGLES_URL = "triangles.json"; // triangles file loc

var defaultEye = vec3.fromValues(0.5, -0.5, -0.5); // default eye position in world space
var defaultCenter = vec3.fromValues(0.5, 0.5, 0.5); // default view direction in world space
var defaultUp = vec3.fromValues(0, 1, 0); // default view up vector
var lightAmbient = vec3.fromValues(1, 1, 1); // default light ambient emission
var lightDiffuse = vec3.fromValues(1, 1, 1); // default light diffuse emission
var lightSpecular = vec3.fromValues(1, 1, 1); // default light specular emission
var lightPosition = vec3.fromValues(-0.5, 1.5, -0.5); // default light position
var rotateTheta = Math.PI / 50; // how much to rotate models by with each key press
var playerPosition = vec3.fromValues(0, 0, 0); // Initialize player's position
/* webgl and geometry data */
var gl = null; // the all powerful gl object. It's all here folks!
var inputTriangles = []; // the triangle data as loaded from input files
var numTriangleSets = 0; // how many triangle sets in input scene
var inputEllipsoids = []; // the ellipsoid data as loaded from input files
var numEllipsoids = 0; // how many ellipsoids in the input scene 
var vertexBuffers = []; // this contains vertex coordinate lists by set, in triples
var normalBuffers = []; // this contains normal component lists by set, in triples
var uvsBuffers = []; // this contains all texture uvs
var triSetSizes = []; // this contains the size of each triangle set
var triangleBuffers = []; // lists of indices into vertexBuffers by set, in triples
var viewDelta = 0.1; // how much to displace view with each key press

/* shader parameter locations */
var vPosAttribLoc; // where to put position for vertex shader
var mMatrixULoc; // where to put model matrix for vertex shader
var pvmMatrixULoc; // where to put project model view matrix for vertex shader
var ambientULoc; // where to put ambient reflecivity for fragment shader
var diffuseULoc; // where to put diffuse reflecivity for fragment shader
var specularULoc; // where to put specular reflecivity for fragment shader
var shininessULoc; // where to put specular exponent for fragment shader
var alphaULoc; // where to put our model alpha value
var blendULoc; // to control the "blend" mode 
var blendMode = 0; // js variable that controls the blendULoc value

var vNormAttribLoc;
var vTexCoordAttribLoc; // ptr to the textCoord that is passed
var keysSorted; // used by painters algorithm to sort the keys

var makeItYourOwnMode = false; // dictates the mode of rendering. We switch the triangles with the local diceTriangle here
var randomNumber; // imitating the random nature of the spin. it will land on different faces at each ! press
var renderLoop = 0; // stops spinning the dice after sometime

/* interaction variables */
var Eye = vec3.clone(defaultEye); // eye position in world space
var Center = vec3.clone(defaultCenter); // view direction in world space
var Up = vec3.clone(defaultUp); // view up vector in world spacesdasdasdasd

/* game specific initializations */
var whenToStart = [];
var spawnedBullet = false;
var spawnedBullet2 = false;
var bulletRef;

var playerScore = 0; // Track the player's score
var playerLives = 1; // Number of lives or health points

var activeAlienProjectiles = []; // Array to manage active alien projectiles
var activeBullets = []; // Array to manage player bullets

var alienMotionSpeed = 0.01; // Speed of alien descent
var alienDescentInterval = 1000; // Interval between descent steps

var isGameOver = false; // Game state flag


var descendingAliens = [];
let descendingIndex = 2;
let descendingCount = 0;
var alienProjectileTimers = [];


var marchIndex = 1;
var marchDist = 0.1;

var npcMotionInt;
var npcMarchInt;

var totalAlienCount = 12;

var totalPlayer = 1;
var multiplayer = true;

var pMatrix = mat4.create(); // projection matrix
mat4.ortho(pMatrix, -1, 1, -1, 1, 0.1, 10); // Orthographic projection

const powerUpTypes = [];

//EXTRA CREDIT:

var score = 0;
let galaxianMusic = new Audio('261173__portwain__galaxian-arcade-game.wav');
galaxianMusic.loop = true; // Enable looping
galaxianMusic.volume = 1.0; // Adjust volume as needed

var secondPlayer;

let shotSound = new Audio('478331__joao_janz__retro-laser-blaster-1_1.wav');


function playBackgroundMusic() {
    backgroundMusic.play().catch((error) => console.log("Background music failed to play:", error));
}

function playShotSound() {
    const shootSound = new Audio("478331__joao_janz__retro-laser-blaster-1_1.wav");
    shootSound.currentTime = 0; // Reset sound to start
    shootSound.play().catch((error) => console.log("Shot sound failed to play:", error));
}
function initializeShotSound() {
    document.body.addEventListener('keydown', (event) => {
        if (event.code === "Space") {
            playShotSound();
        }
    }, { once: true }); // Ensures the event runs only once
}

function incrementScore(points = 100) {
    score += points;
    updateScoreDisplay();
}

function updateScoreDisplay() {
    const scoreElement = document.getElementById("scoreDisplay");
    if (scoreElement) {
        console.log(`Updating score display to: ${score}`); // Debug log
        scoreElement.textContent = `Score: ${score}`;
    }
}
function incrementScore() {
    score += 100; // Increase score by 100 per hit
    updateScoreDisplay();
}

var isFirstPerson = false; // Default to third-person view

function toggleCameraView() {
    isFirstPerson = !isFirstPerson; // Toggle the camera view mode
    if (isFirstPerson) {
        Eye = vec3.fromValues(0.5, -1.0, -0.5);
        mat4.perspective(pMatrix, 0.5 * Math.PI, 1, 0.1, 10); // create projection matrix
    } else {
        // Revert Eye, Center, and Up to default third-person perspective
        Eye = vec3.clone(defaultEye);
        Center = vec3.clone(defaultCenter);
        Up = vec3.clone(defaultUp);
        mat4.ortho(pMatrix, -1, 1, -1, 1, 0.1, 10); // Orthographic projection
    }
    console.log(`Camera mode: ${isFirstPerson ? 'First-Person' : 'Third-Person'}`);
}


var maxSpeed = 0.1; // Maximum speed
var acceleration = 0.005; // Rate of acceleration
var deceleration = 0.002; // Rate of deceleration


function applyMovement() {
    // Update the player's position using the current velocity
    translateModel(velocity);
}

var alienSpeed = 0; // Speed of alien descent
var currentLevel = 1;
var alienSpeedMultiplier = 1.0; // Initial speed multiplier

function advanceToNextLevel() {
    currentLevel++;
    alienSpeedMultiplier += 0.6; // Increase speed by 0.1 per level
    console.log(`Level ${currentLevel}: Alien speed is now ${alienSpeedMultiplier}`);
    updateLevelDisplay(); // Update the on-screen level display
}

function updateLevelDisplay() {
    const levelElement = document.getElementById("levelDisplay");
    if (levelElement) {
        levelElement.textContent = `Level: ${currentLevel}`;
    }
}
const powerUps = []; // Store active power-ups
const powerUpDuration = 5000; // Power-up effect duration in ms
let isFrozen = false; // Track freeze state
let isInvulnerable = false; // Track invulnerability state

function spawnPowerUp() {
    powerUpTypes.push("invulnerability");
    const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)]; // Randomly pick a power-up type
    activatePowerUp(type); // Directly activate the power-up
    updatePowerUpDisplay(type); // Update the UI to show the active power-up
    console.log(`Power-Up Granted: ${type}`); // Debug log
}



function renderPowerUps() {
    for (const powerUp of powerUps) {
        if (!powerUp.active) continue;

        gl.bindBuffer(gl.ARRAY_BUFFER, powerUpBuffer); // Bind power-up buffer
        gl.vertexAttribPointer(vPosAttribLoc, 3, gl.FLOAT, false, 0, 0); // Define how to read from the buffer

        // Set the translation for the current power-up position
        const translationMatrix = mat4.create();
        mat4.translate(translationMatrix, translationMatrix, powerUp.position);
        gl.uniformMatrix4fv(mMatrixULoc, false, translationMatrix); // Pass translation to the shader

        gl.drawArrays(gl.POINTS, 0, 1); // Render the power-up as a point
    }
}
function updatePowerUpDisplay(type = "None") {
    const powerUpElement = document.getElementById("powerUpDisplay");
    if (powerUpElement) {
        powerUpElement.textContent = `Power-Up: ${type.charAt(0).toUpperCase() + type.slice(1)}`;
    }
}



function detectPowerUpCollisions(playerPosition) {
    for (const powerUp of powerUps) {
        if (!powerUp.active) continue;

        const distance = vec3.distance(playerPosition, powerUp.position);
        if (distance < 0.1) {
            activatePowerUp(powerUp.type);
            powerUp.active = false; // Deactivate power-up
        }
    }
}
function activatePowerUp(type) {
    if (type === "freeze") {
        isFrozen = true;
        console.log("Freeze power-up activated!");
        setTimeout(() => {
            isFrozen = false;
            console.log("Freeze power-up expired!");
            updatePowerUpDisplay(); // Reset display to None
        }, powerUpDuration);
    } else if (type === "invulnerability") {
        isInvulnerable = true;
        console.log("Invulnerability power-up activated!");
        setTimeout(() => {
            isInvulnerable = false;
            console.log("Invulnerability power-up expired!");
            updatePowerUpDisplay(); // Reset display to None
        }, powerUpDuration);
    }
}


function updatePlayerPosition() {
    const playerModel = inputTriangles.find(model => model.type === "PLAYER");
    if (playerModel) {
        vec3.copy(playerPosition, playerModel.translation);
    }
}
var powerUpBuffer; // Buffer for rendering power-ups
function setupPowerUpBuffer() {
    powerUpBuffer = gl.createBuffer(); // Create a buffer for power-ups
    gl.bindBuffer(gl.ARRAY_BUFFER, powerUpBuffer); // Bind the buffer

    // Define some default points for power-ups (this can be updated dynamically later)
    const powerUpVertices = [
        0.0, 0.0, 0.0,  // Point 1
        0.1, 0.1, 0.0,  // Point 2
        -0.1, 0.1, 0.0, // Point 3
    ];
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(powerUpVertices), gl.STATIC_DRAW); // Send data to buffer
}



// ASSIGNMENT HELPER FUNCTIONS

// get the JSON file from the passed URL
function getJSONFile(url, descr) {
    try {
        if ((typeof (url) !== "string") || (typeof (descr) !== "string"))
            throw "getJSONFile: parameter not a string";
        else {
            var httpReq = new XMLHttpRequest(); // a new http request
            httpReq.open("GET", url, false); // init the request
            httpReq.send(null); // send the request
            var startTime = Date.now();
            while ((httpReq.status !== 200) && (httpReq.readyState !== XMLHttpRequest.DONE)) {
                if ((Date.now() - startTime) > 3000)
                    break;
            } // until its loaded or we time out after three seconds
            if ((httpReq.status !== 200) || (httpReq.readyState !== XMLHttpRequest.DONE))
                throw "Unable to open " + descr + " file!";
            else
                return JSON.parse(httpReq.response);
        } // end if good params
    } // end try    

    catch (e) {
        console.log(e);
        return (String.null);
    }
} // end get input json file

function hyperSpaceJump(viewDelta) {


    for (var whichTriSet = 0; whichTriSet < numTriangleSets; whichTriSet++) {
        //console.log(inputTriangles[whichTriSet].star)
        if (!inputTriangles[whichTriSet].star) continue;
        inputTriangles[whichTriSet].vertices[0][1] += -10 * viewDelta;

        var numVerts = inputTriangles[whichTriSet].vertices.length; // num vertices in tri set
        inputTriangles[whichTriSet].glVertices = []; // flat coord list for webgl
        for (whichSetVert = 0; whichSetVert < numVerts; whichSetVert++) { // verts in set
            vtxToAdd = inputTriangles[whichTriSet].vertices[whichSetVert]; // get vertex to add
            inputTriangles[whichTriSet].glVertices.push(vtxToAdd[0], vtxToAdd[1], vtxToAdd[2]); // put coords in set coord list
        }
        //console.log(inputTriangles[whichTriSet].glVertices)
        vertexBuffers[whichTriSet] = gl.createBuffer(); // init empty webgl set vertex coord buffer
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffers[whichTriSet]); // activate that buffer
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inputTriangles[whichTriSet].glVertices), gl.STATIC_DRAW); // data in
    }
}
function spawnBullet(who = "PLAYER") {
    console.log('spawnBullet')
    var maxCorner = vec3.fromValues(Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE); // bbox corner
    var minCorner = vec3.fromValues(Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE); // other corner
    var typeMentioned = "BULLET"

    var ambient = [0.5, 0.5, 0.5]
    if (who == "PLAYER") { spawnedBullet = true; }
    else if (who == "PLAYER2") {
        spawnedBullet2 = true; typeMentioned = "BULLET2";
        ambient = [0.5, 1.0, 0.5]
    }
    var bullet =
    {
        "material": { "ambient": ambient, "diffuse": [0.6, 0.4, 0.4], "specular": [0.3, 0.3, 0.3], "n": 11, "alpha": 1.0, "texture": "sky.jpg" },
        "vertices": [
            [0.4, 0.4, 0.4], [0.45, 0.4, 0.4], [0.4, 0.45, 0.4], [0.45, 0.45, 0.4],
            [0.4, 0.4, 0.4], [0.45, 0.4, 0.4], [0.4, 0.45, 0.4], [0.45, 0.45, 0.4],
            [0.4, 0.4, 0.4], [0.4, 0.4, 0.4], [0.4, 0.45, 0.4], [0.4, 0.45, 0.4],
            [0.45, 0.4, 0.4], [0.45, 0.45, 0.4], [0.45, 0.4, 0.4], [0.45, 0.45, 0.4],
            [0.4, 0.45, 0.4], [0.45, 0.45, 0.4], [0.4, 0.45, 0.4], [0.45, 0.45, 0.4],
            [0.4, 0.4, 0.4], [0.45, 0.4, 0.4], [0.4, 0.4, 0.4], [0.45, 0.4, 0.4]
        ],
        "normals": [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1],
        [0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1],
        [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0],
        [1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0],
        [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0],
        [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]
        ],
        "uvs": [[0, 0], [1, 0], [0, 1], [1, 1],
        [0, 0], [1, 0], [0, 1], [1, 1],
        [0, 0], [1, 0], [0, 1], [1, 1],
        [0, 0], [1, 0], [0, 1], [1, 1],
        [0, 0], [1, 0], [0, 1], [1, 1],
        [0, 0], [1, 0], [0, 1], [1, 1],
        [0, 0], [1, 0], [0, 1], [1, 1]
        ],
        "triangles": [[0, 1, 2], [2, 3, 1], [4, 5, 6], [6, 7, 5], [8, 9, 10], [10, 11, 9], [12, 13, 14], [14, 15, 13], [16, 17, 18], [18, 19, 17], [20, 21, 22], [22, 23, 21]],
        "type": typeMentioned
    }

    console.log(bullet.type)
    var spawnAt
    if (who == "PLAYER") {
        spawnAt = inputTriangles[0]
    } else {
        spawnAt = secondPlayer
    }

    inputTriangles[inputTriangles.length] = bullet;
    numTriangleSets = inputTriangles.length
    inputTriangles[inputTriangles.length - 1].translation = JSON.parse(JSON.stringify(spawnAt.translation))
    bulletRef = inputTriangles[inputTriangles.length - 1]

    inputTriangles[inputTriangles.length - 1].center = vec3.fromValues(0, 0, 0);  // center point of tri set
    inputTriangles[inputTriangles.length - 1].on = false; // not highlighted
    if (inputTriangles[inputTriangles.length - 1].translation == null) inputTriangles[inputTriangles.length - 1].translation = vec3.fromValues(0, 0, 0); // no translation
    inputTriangles[inputTriangles.length - 1].xAxis = vec3.fromValues(1, 0, 0); // model X axis
    inputTriangles[inputTriangles.length - 1].yAxis = vec3.fromValues(0, 1, 0); // model Y axis
    inputTriangles[inputTriangles.length - 1].motion = vec3.fromValues(0, 0.1, 0); // Add upward motion
    inputTriangles[inputTriangles.length - 1].textureImage = new Image();
    loadTextureImage(inputTriangles, inputTriangles.length - 1, inputTriangles[inputTriangles.length - 1].material.texture);

    // set up the vertex and normal arrays, define model center and axes
    inputTriangles[inputTriangles.length - 1].glVertices = []; // flat coord list for webgl
    inputTriangles[inputTriangles.length - 1].glNormals = []; // flat normal list for webgl
    inputTriangles[inputTriangles.length - 1].gluvs = [];
    var numVerts = inputTriangles[inputTriangles.length - 1].vertices.length; // num vertices in tri set
    for (var whichSetVert = 0; whichSetVert < numVerts; whichSetVert++) { // verts in set
        vtxToAdd = inputTriangles[inputTriangles.length - 1].vertices[whichSetVert]; // get vertex to add
        normToAdd = inputTriangles[inputTriangles.length - 1].normals[whichSetVert]; // get normal to add
        uvs = inputTriangles[inputTriangles.length - 1].uvs[whichSetVert];
        inputTriangles[inputTriangles.length - 1].glVertices.push(vtxToAdd[0], vtxToAdd[1], vtxToAdd[2]); // put coords in set coord list
        inputTriangles[inputTriangles.length - 1].glNormals.push(normToAdd[0], normToAdd[1], normToAdd[2]); // put normal in set coord list
        inputTriangles[inputTriangles.length - 1].gluvs.push(uvs[0], uvs[1], 1.0);
        vec3.max(maxCorner, maxCorner, vtxToAdd); // update world bounding box corner maxima
        vec3.min(minCorner, minCorner, vtxToAdd); // update world bounding box corner minima
        vec3.add(inputTriangles[inputTriangles.length - 1].center, inputTriangles[inputTriangles.length - 1].center, vtxToAdd); // add to ctr sum
    } // end for vertices in set
    vec3.scale(inputTriangles[inputTriangles.length - 1].center, inputTriangles[inputTriangles.length - 1].center, 1 / numVerts); // avg ctr sum
    bufferBindings(inputTriangles.length - 1);
}

// Change alien color
function toggleAlienAppearance() {
    for (let i = 0; i < inputTriangles.length; i++) {
        const model = inputTriangles[i];
        if (model.type === "ALIEN1" || model.type === "ALIEN2") {
            if (!model.toggleState) {
                model.toggleState = true;
            } else {
                model.toggleState = !model.toggleState;
            }
            // Alternate color 
            model.material.ambient = model.toggleState ? [1, 0, 0] : [0, 1, 0];
            model.material.diffuse = model.toggleState ? [1, 0.5, 0.5] : [0.5, 1, 0.5];
        }
    }
}


function spawnAlienProjectiles(alien) {
    const angles = [-0.1, 0, -0.2]; // Angular offsets for multiple projectiles
    const baseSpeed = -0.05;

    if (!alien.startMotion) return;

    var maxCorner = vec3.fromValues(Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE); // bbox corner
    var minCorner = vec3.fromValues(Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE); // other corner
    angles.forEach(angle => {
        const motion = vec3.create();
        vec3.set(motion, alien.translation[0] + angle, baseSpeed, 0); // Random speed

        const projectile =
        {
            "material": { "ambient": [1.0, 1.0, 1.0], "diffuse": [0.6, 0.4, 0.4], "specular": [0.3, 0.3, 0.3], "n": 11, "alpha": 1.0, "texture": "sky.jpg" },
            "vertices": [
                [0.4, 0.4, 0.4], [0.45, 0.4, 0.4], [0.4, 0.45, 0.4], [0.45, 0.45, 0.4],
                [0.4, 0.4, 0.4], [0.45, 0.4, 0.4], [0.4, 0.45, 0.4], [0.45, 0.45, 0.4],
                [0.4, 0.4, 0.4], [0.4, 0.4, 0.4], [0.4, 0.45, 0.4], [0.4, 0.45, 0.4],
                [0.45, 0.4, 0.4], [0.45, 0.45, 0.4], [0.45, 0.4, 0.4], [0.45, 0.45, 0.4],
                [0.4, 0.45, 0.4], [0.45, 0.45, 0.4], [0.4, 0.45, 0.4], [0.45, 0.45, 0.4],
                [0.4, 0.4, 0.4], [0.45, 0.4, 0.4], [0.4, 0.4, 0.4], [0.45, 0.4, 0.4]
            ],
            "normals": [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1],
            [0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1],
            [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0],
            [1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0],
            [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0],
            [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]
            ],
            "uvs": [[0, 0], [1, 0], [0, 1], [1, 1],
            [0, 0], [1, 0], [0, 1], [1, 1],
            [0, 0], [1, 0], [0, 1], [1, 1],
            [0, 0], [1, 0], [0, 1], [1, 1],
            [0, 0], [1, 0], [0, 1], [1, 1],
            [0, 0], [1, 0], [0, 1], [1, 1],
            [0, 0], [1, 0], [0, 1], [1, 1]
            ],
            "triangles": [[0, 1, 2], [2, 3, 1], [4, 5, 6], [6, 7, 5], [8, 9, 10], [10, 11, 9], [12, 13, 14], [14, 15, 13], [16, 17, 18], [18, 19, 17], [20, 21, 22], [22, 23, 21]],
            "type": "ALIEN_PROJECTILE"
        }
        inputTriangles[inputTriangles.length] = projectile;
        numTriangleSets = inputTriangles.length
        inputTriangles[inputTriangles.length - 1].translation = JSON.parse(JSON.stringify(alien.translation))

        inputTriangles[inputTriangles.length - 1].center = vec3.clone(alien.center)// center point of tri set
        inputTriangles[inputTriangles.length - 1].on = false; // not highlighted
        if (inputTriangles[inputTriangles.length - 1].translation == null) inputTriangles[inputTriangles.length - 1].translation = vec3.fromValues(0, 0, 0); // no translation
        inputTriangles[inputTriangles.length - 1].xAxis = vec3.fromValues(1, 0, 0); // model X axis
        inputTriangles[inputTriangles.length - 1].yAxis = vec3.fromValues(0, 1, 0); // model Y axis
        inputTriangles[inputTriangles.length - 1].motion = motion // Add upward motion
        inputTriangles[inputTriangles.length - 1].textureImage = new Image();
        loadTextureImage(inputTriangles, inputTriangles.length - 1, inputTriangles[inputTriangles.length - 1].material.texture);

        // set up the vertex and normal arrays, define model center and axes
        inputTriangles[inputTriangles.length - 1].glVertices = []; // flat coord list for webgl
        inputTriangles[inputTriangles.length - 1].glNormals = []; // flat normal list for webgl
        inputTriangles[inputTriangles.length - 1].gluvs = [];
        var numVerts = inputTriangles[inputTriangles.length - 1].vertices.length; // num vertices in tri set
        for (var whichSetVert = 0; whichSetVert < numVerts; whichSetVert++) { // verts in set
            vtxToAdd = inputTriangles[inputTriangles.length - 1].vertices[whichSetVert]; // get vertex to add
            normToAdd = inputTriangles[inputTriangles.length - 1].normals[whichSetVert]; // get normal to add
            uvs = inputTriangles[inputTriangles.length - 1].uvs[whichSetVert];
            inputTriangles[inputTriangles.length - 1].glVertices.push(vtxToAdd[0], vtxToAdd[1], vtxToAdd[2]); // put coords in set coord list
            inputTriangles[inputTriangles.length - 1].glNormals.push(normToAdd[0], normToAdd[1], normToAdd[2]); // put normal in set coord list
            inputTriangles[inputTriangles.length - 1].gluvs.push(uvs[0], uvs[1], 1.0);
            vec3.max(maxCorner, maxCorner, vtxToAdd); // update world bounding box corner maxima
            vec3.min(minCorner, minCorner, vtxToAdd); // update world bounding box corner minima
            vec3.add(inputTriangles[inputTriangles.length - 1].center, inputTriangles[inputTriangles.length - 1].center, vtxToAdd); // add to ctr sum
        } // end for vertices in set
        vec3.scale(inputTriangles[inputTriangles.length - 1].center, inputTriangles[inputTriangles.length - 1].center, 1 / numVerts); // avg ctr sum
        bufferBindings(inputTriangles.length - 1);


        //projectiles.push(projectile);
    });
}


function startAlienDescent() {


    setInterval(() => {

        if (totalAlienCount == 9) {
            for (var tri = 0; tri < inputTriangles.length; tri++) {
                if (inputTriangles[tri] == undefined || !inputTriangles[tri].type.includes("ALIEN2")) continue
                inputTriangles[tri].startMotion = true; // Mark alien for descent
                //inputTriangles[tri].projectileTimer = setInterval(() => spawnAlienProjectiles(alien1), 2000)
            }
        }

        if (descendingIndex >= inputTriangles.length) return;
        if (descendingCount == 2) return;

        let alien1, alien2;

        if (descendingCount == 1)
            for (let tri = 0; tri < inputTriangles.length; tri++) {
                if (inputTriangles[tri] == undefined || !inputTriangles[tri].type.includes("ALIEN1")) continue
                if (inputTriangles[tri].startMotion) alien1 = inputTriangles[tri]
                else {
                    alien2 = inputTriangles[tri]
                    descendingIndex += 1;
                    break
                }
            }

        else

            for (let tri = 0; tri < inputTriangles.length; tri++) {
                if (inputTriangles[tri] == undefined || !inputTriangles[tri].type.includes("ALIEN1")) continue
                if (alien1 == undefined) {
                    alien1 = inputTriangles[tri]
                    descendingIndex += 1;
                }
                else {
                    alien2 = inputTriangles[tri]
                    descendingIndex += 1;
                }
            }
        if (!alien1.startMotion) {
            alien1.startMotion = true; // Mark alien for descent
            alien1.projectileTimer = setInterval(() => spawnAlienProjectiles(alien1), 2000)
        }
        if (!alien2.startMotion) {
            alien2.startMotion = true; // Mark alien for descent
            alien2.projectileTimer = setInterval(() => spawnAlienProjectiles(alien2), 2000)
        }

    }, 1000); // Stagger descent every second
}

function clearAlienProjectileTimers() {
    alienProjectileTimers.forEach(clearInterval);
    alienProjectileTimers = [];
}

function endGame() {
    console.log("Game Over!");

    // Retrieve the canvas and context safely
    var canvas = document.getElementById("myImageCanvas");
    if (!canvas) {
        console.error("Canvas element not found.");
        return;
    }

    var ctx = canvas.getContext("2d");
    if (!ctx) {
        console.error("Failed to get canvas context.");
        return;
    }

    // Safely set font and display game over message
    ctx.font = "20px Arial";
    ctx.fillText("Game Over!", canvas.width / 2, canvas.height / 2);
    var bkgdImage = new Image();
    bkgdImage.crossOrigin = "Anonymous";
    // credit for the image: https://i.pinimg.com/736x/2c/57/5b/2c575b12076fc6ee07710ed743472086.jpg
    bkgdImage.src = "gameover.jpg";
    var cw = canvas.width, ch = canvas.height;
    bkgdImage.onload = function() {
        var iw = bkgdImage.width, ih = bkgdImage.height;
        ctx.drawImage(bkgdImage, 0, 0, iw, ih, 0, 0, cw, ch);

    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); // clear frame/depth buffers
    clearInterval(npcMarchInt)
    clearInterval(npcMotionInt)

    for (var tri = 0; tri < inputTriangles.length; tri++) {
        if (inputTriangles[tri] != undefined && inputTriangles[tri].projectileTimer != undefined) clearInterval(inputTriangles[tri].projectileTimer)
    }

    clearAlienProjectileTimers(); // Stop projectile timers
    window.cancelAnimationFrame(renderModels); // Halt rendering
}






// does stuff when keys are pressed
function handleKeyDown(event) {

    const modelEnum = { TRIANGLES: "triangles", ELLIPSOID: "ellipsoid" }; // enumerated model type
    const dirEnum = { NEGATIVE: -1, POSITIVE: 1 }; // enumerated rotation direction

    function highlightModel(modelType, whichModel) {
        handleKeyDown.whichOn = whichModel;
        if (modelType == modelEnum.TRIANGLES)
            handleKeyDown.modelOn = inputTriangles[whichModel];
        handleKeyDown.modelOn.on = true;
    } // end highlight model

    function translateModel(offset) {
        if (handleKeyDown.modelOn != null)
            vec3.add(handleKeyDown.modelOn.translation, handleKeyDown.modelOn.translation, offset);
    } // end translate model

    function rotateModel(axis, direction) {
        if (handleKeyDown.modelOn != null) {
            var newRotation = mat4.create();

            mat4.fromRotation(newRotation, direction * rotateTheta, axis); // get a rotation matrix around passed axis
            vec3.transformMat4(handleKeyDown.modelOn.xAxis, handleKeyDown.modelOn.xAxis, newRotation); // rotate model x axis tip
            vec3.transformMat4(handleKeyDown.modelOn.yAxis, handleKeyDown.modelOn.yAxis, newRotation); // rotate model y axis tip
        } // end if there is a highlighted model
    } // end rotate model

    // set up needed view params
    var lookAt = vec3.create(), viewRight = vec3.create(), temp = vec3.create(); // lookat, right & temp vectors
    lookAt = vec3.normalize(lookAt, vec3.subtract(temp, Center, Eye)); // get lookat vector
    viewRight = vec3.normalize(viewRight, vec3.cross(temp, lookAt, Up)); // get view right vector

    // highlight static variables
    handleKeyDown.whichOn = handleKeyDown.whichOn == undefined ? -1 : handleKeyDown.whichOn; // nothing selected initially
    handleKeyDown.modelOn = handleKeyDown.modelOn == undefined ? inputTriangles[0] : handleKeyDown.modelOn; // nothing selected initially

    function makeItYourOwnInit() {
        var maxCorner = vec3.fromValues(Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE); // bbox corner
        var minCorner = vec3.fromValues(Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE); // other corner
        var starTrianglesIndex = 0;
        for (var whichSet = 0; whichSet < numTriangleSets; whichSet++) { // for each tri set
            if (inputTriangles[whichSet] != undefined && inputTriangles[whichSet].star && makeItYourOwnMode) {
                var sign = 1;
                starTrianglesIndex = whichSet
                for (var starCount = 1; starCount < 50; starCount++) {
                    inputTriangles.push(JSON.parse(JSON.stringify(inputTriangles[whichSet])))
                    const star = inputTriangles[inputTriangles.length - 1]
                    var randomNumX = (Math.random() * 8)
                    var randomNumY = (Math.random() * 15)
                    sign *= -1

                    star.vertices[0][0] *= sign * randomNumX
                    star.vertices[0][2] *= sign * randomNumY
                    star.vertices[1][0] *= sign * randomNumX
                    star.vertices[1][2] *= sign * randomNumY
                    star.vertices[2][0] *= sign * randomNumX
                    star.vertices[2][2] *= sign * randomNumY
                    numTriangleSets = inputTriangles.length
                    star.translation = JSON.parse(JSON.stringify(inputTriangles[0].translation))
                    bulletRef = star

                    star.center = vec3.fromValues(0, 0, 0);  // center point of tri set
                    star.on = false; // not highlighted
                    if (star.translation == null) star.translation = vec3.fromValues(0, 0, 0); // no translation
                    star.xAxis = vec3.fromValues(1, 0, 0); // model X axis
                    star.yAxis = vec3.fromValues(0, 1, 0); // model Y axis
                    star.motion = vec3.fromValues(0, 0.1, 0); // Add upward motion
                    star.textureImage = new Image();
                    loadTextureImage(inputTriangles, inputTriangles.length - 1, star.material.texture);

                    // set up the vertex and normal arrays, define model center and axes
                    star.glVertices = []; // flat coord list for webgl
                    star.glNormals = []; // flat normal list for webgl
                    star.gluvs = [];
                    var numVerts = star.vertices.length; // num vertices in tri set
                    for (var whichSetVert = 0; whichSetVert < numVerts; whichSetVert++) { // verts in set
                        vtxToAdd = star.vertices[whichSetVert]; // get vertex to add
                        normToAdd = star.normals[whichSetVert]; // get normal to add
                        uvs = star.uvs[whichSetVert];
                        star.glVertices.push(vtxToAdd[0], vtxToAdd[1], vtxToAdd[2]); // put coords in set coord list
                        star.glNormals.push(normToAdd[0], normToAdd[1], normToAdd[2]); // put normal in set coord list
                        star.gluvs.push(uvs[0], uvs[1], 1.0);
                        vec3.max(maxCorner, maxCorner, vtxToAdd); // update world bounding box corner maxima
                        vec3.min(minCorner, minCorner, vtxToAdd); // update world bounding box corner minima
                        vec3.add(star.center, star.center, vtxToAdd); // add to ctr sum
                    } // end for vertices in set
                    vec3.scale(star.center, star.center, 1 / numVerts); // avg ctr sum
                    bufferBindings(inputTriangles.length - 1);
                }
                break;

            }
        }

    }

    var newAxis = vec3.create()
    newAxis = vec3.cross(newAxis, Up, viewRight)
    function translateModelAlt(offset, model) {
        if (handleKeyDown.modelOn != null)
            vec3.add(model.translation, model.translation, offset);
    } // end translate model

    function rotateModelAlt(axis, direction, model) {
        var newRotation = mat4.create();

        mat4.fromRotation(newRotation, direction * rotateTheta, axis); // get a rotation matrix around passed axis
        vec3.transformMat4(model.xAxis, model.xAxis, newRotation); // rotate model x axis tip
        vec3.transformMat4(model.yAxis, model.yAxis, newRotation); // rotate model y axis tip
    } // end rotate model

    switch (event.code) {


        case "Digit1":
            //make it your own
            if (event.getModifierState("Shift")) {
                makeItYourOwnMode = true
                makeItYourOwnInit()
                console.log(inputTriangles.length)
            }
            break;
        case "KeyQ":
            translateModel(vec3.scale(temp, newAxis, viewDelta));
            break;
        case "KeyE":
            translateModel(vec3.scale(temp, newAxis, -viewDelta));
            break;
        case "ArrowRight":
            //translate right
            // rotate right around lookAt 
            //translateModel(vec3.scale(temp, viewRight, viewDelta));
            translateModel(vec3.scale(temp, viewRight, viewDelta));
            rotateModel(lookAt, dirEnum.POSITIVE);

            break;
        case "ArrowLeft":
            //translate left
            //rotate left around lookt Axis
            translateModel(vec3.scale(temp, viewRight, -viewDelta));
            rotateModel(lookAt, dirEnum.NEGATIVE);
            break;
        case "ArrowUp":
            //move up / forward
            //hyperspaceJump
            translateModel(vec3.scale(temp, Up, viewDelta));
            if (makeItYourOwnMode) hyperSpaceJump(viewDelta);
            break;
        case "ArrowDown":
            //move back
            translateModel(vec3.scale(temp, Up, -viewDelta));
            //hyperSpaceJump(viewDelta);
            break;
        case "Space":
            // Shooting action
            if (!spawnedBullet) {
                spawnBullet(); // Spawn bullet
                playShotSound(); // Play shooting sound
                updateScoreDisplay(); // Update the display
            }
            break;
        case "KeyC":
            toggleCameraView();
            break;
        case "KeyY":
            advanceToNextLevel(); // Advance to the next level
            break;
        case "KeyB":
            powerUpTypes.push("freeze")
            break;
        case "KeyM":
            multiplayer = !multiplayer;
            if (!multiplayer) {
                totalPlayer -= 1
                break
            }

            totalPlayer += 1
            var maxCorner = vec3.fromValues(Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE); // bbox corner
            var minCorner = vec3.fromValues(Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE); // other corner
            var secondPlayerModel =
            {
                "material": { "ambient": [0.5, 1.0, 1.0], "diffuse": [0.6, 0.4, 0.4], "specular": [0.3, 0.3, 0.3], "n": 11, "alpha": 1.0, "texture": "spaceship.jpg" },
                "vertices": [
                    [0.4, 0.4, 0.4], [0.6, 0.4, 0.4], [0.4, 0.6, 0.4], [0.6, 0.6, 0.4],
                    [0.4, 0.4, 0.6], [0.6, 0.4, 0.6], [0.4, 0.6, 0.6], [0.6, 0.6, 0.6],
                    [0.4, 0.4, 0.4], [0.4, 0.4, 0.6], [0.4, 0.6, 0.4], [0.4, 0.6, 0.6],
                    [0.6, 0.4, 0.4], [0.6, 0.6, 0.4], [0.6, 0.4, 0.6], [0.6, 0.6, 0.6],
                    [0.4, 0.6, 0.4], [0.6, 0.6, 0.4], [0.4, 0.6, 0.6], [0.6, 0.6, 0.6],
                    [0.4, 0.4, 0.4], [0.6, 0.4, 0.4], [0.4, 0.4, 0.6], [0.6, 0.4, 0.6],
                    [0.15, 0.4, 0.6],
                    [0.85, 0.4, 0.6]
                ],
                "normals": [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1],
                [0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1],
                [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0],
                [1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0],
                [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0],
                [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0],
                [-1, 0, 0],
                [1, 0, 0]
                ],
                "uvs": [[0, 0], [1, 0], [0, 1], [1, 1],
                [0, 0], [1, 0], [0, 1], [1, 1],
                [0, 0], [1, 0], [0, 1], [1, 1],
                [0, 0], [1, 0], [0, 1], [1, 1],
                [0, 0], [1, 0], [0, 1], [1, 1],
                [0, 0], [1, 0], [0, 1], [1, 1],
                [0, 0], [1, 0], [0, 1], [1, 1],
                [0, 0],
                [0, 0]
                ],
                "triangles": [[0, 1, 2], [2, 3, 1], [4, 5, 6], [6, 7, 5], [8, 9, 10], [10, 11, 9], [12, 13, 14], [14, 15, 13], [16, 17, 18], [18, 19, 17], [20, 21, 22], [22, 23, 21],
                [0, 4, 24], [0, 2, 24], [4, 6, 24], [2, 6, 24],
                [1, 5, 25], [1, 3, 25], [5, 7, 25], [3, 7, 25]],
                "type": "PLAYER2",
                "init": [0.4, -0.85, 0]
            }

            inputTriangles[inputTriangles.length] = secondPlayerModel;
            numTriangleSets = inputTriangles.length
            secondPlayer = inputTriangles[inputTriangles.length - 1]
            var moveAxis = [viewRight, Up, lookAt];
            secondPlayer.translation = vec3.fromValues(0, 0, 0)
            for (var whichAxis = 0; whichAxis < 3; whichAxis++) {
                offset = vec3.scale(temp, moveAxis[whichAxis], secondPlayer.init[whichAxis]);
                vec3.add(secondPlayer.translation, secondPlayer.translation, offset);
            }

            secondPlayer.center = vec3.fromValues(0, 0, 0);  // center point of tri set
            secondPlayer.on = false; // not highlighted
            if (secondPlayer.translation == null) secondPlayer.translation = vec3.fromValues(0, 0, 0); // no translation
            secondPlayer.xAxis = vec3.fromValues(1, 0, 0); // model X axis
            secondPlayer.yAxis = vec3.fromValues(0, 1, 0); // model Y axis
            secondPlayer.motion = vec3.fromValues(0, 0.1, 0); // Add upward motion
            secondPlayer.textureImage = new Image();
            loadTextureImage(inputTriangles, inputTriangles.length - 1, secondPlayer.material.texture);

            // set up the vertex and normal arrays, define model center and axes
            secondPlayer.glVertices = []; // flat coord list for webgl
            secondPlayer.glNormals = []; // flat normal list for webgl
            secondPlayer.gluvs = [];
            var numVerts = secondPlayer.vertices.length; // num vertices in tri set
            for (var whichSetVert = 0; whichSetVert < numVerts; whichSetVert++) { // verts in set
                vtxToAdd = secondPlayer.vertices[whichSetVert]; // get vertex to add
                normToAdd = secondPlayer.normals[whichSetVert]; // get normal to add
                uvs = secondPlayer.uvs[whichSetVert];
                secondPlayer.glVertices.push(vtxToAdd[0], vtxToAdd[1], vtxToAdd[2]); // put coords in set coord list
                secondPlayer.glNormals.push(normToAdd[0], normToAdd[1], normToAdd[2]); // put normal in set coord list
                secondPlayer.gluvs.push(uvs[0], uvs[1], 1.0);
                vec3.max(maxCorner, maxCorner, vtxToAdd); // update world bounding box corner maxima
                vec3.min(minCorner, minCorner, vtxToAdd); // update world bounding box corner minima
                vec3.add(secondPlayer.center, secondPlayer.center, vtxToAdd); // add to ctr sum
            } // end for vertices in set
            vec3.scale(secondPlayer.center, secondPlayer.center, 1 / numVerts); // avg ctr sum
            bufferBindings(inputTriangles.length - 1);
            break;
        case "KeyU":
            if (multiplayer)
                translateModelAlt(vec3.scale(temp, newAxis, viewDelta), secondPlayer);
            break;
        case "KeyO":
            if (multiplayer)
                translateModelAlt(vec3.scale(temp, newAxis, -viewDelta), secondPlayer);
            break;
        case "KeyL":
            //translate right
            // rotate right around lookAt 
            //translateModel(vec3.scale(temp, viewRight, viewDelta));
            if (multiplayer) {
                translateModelAlt(vec3.scale(temp, viewRight, viewDelta), secondPlayer);
                rotateModelAlt(lookAt, dirEnum.POSITIVE);
            }

            break;
        case "KeyJ":
            //translate left
            //rotate left around lookt Axis
            if (multiplayer) {
                translateModelAlt(vec3.scale(temp, viewRight, -viewDelta), secondPlayer);
                rotateModelAlt(lookAt, dirEnum.NEGATIVE, secondPlayer);
            }
            break;
        case "KeyI":
            //move up / forward
            //hyperspaceJump
            if (multiplayer)
                translateModelAlt(vec3.scale(temp, Up, viewDelta), secondPlayer);
            if (makeItYourOwnMode) hyperSpaceJump(viewDelta);
            break;
        case "KeyK":
            //move back
            if (multiplayer)
                translateModelAlt(vec3.scale(temp, Up, -viewDelta), secondPlayer);
            //hyperSpaceJump(viewDelta);
            break;
        case "KeyP":
            // Shooting action
            if (multiplayer && !spawnedBullet2) {
                spawnBullet("PLAYER2"); // Spawn bullet
                playShotSound(); // Play shooting sound
                updateScoreDisplay(); // Update the display
            }
            break;


        //make it your own
        //case "Digit1":

        //    if (event.getModifierState("Shift")) {
        //        makeItYourOwnMode = !makeItYourOwnMode;
        //        randomNumber = Math.random() * 1000 + 1000 // tried simulating randomness in the spin and stop of the dice
        //        main()
        //    }
        //    break;

        ////blend mode
        //case "KeyB":
        //    blendMode = Math.abs(1 - blendMode); // switches between blendMode
        //    break;
        //// model selection
        //case "Space":
        //    if (handleKeyDown.modelOn != null)
        //        handleKeyDown.modelOn.on = false; // turn off highlighted model
        //    handleKeyDown.modelOn = null; // no highlighted model
        //    handleKeyDown.whichOn = -1; // nothing highlighted
        //    break;
        //case "ArrowRight": // select next triangle set
        //    highlightModel(modelEnum.TRIANGLES, (handleKeyDown.whichOn + 1) % numTriangleSets);
        //    break;
        //case "ArrowLeft": // select previous triangle set
        //    highlightModel(modelEnum.TRIANGLES, (handleKeyDown.whichOn > 0) ? handleKeyDown.whichOn - 1 : numTriangleSets - 1);
        //    break;
        //case "ArrowUp": // select next ellipsoid
        //    highlightModel(modelEnum.ELLIPSOID, (handleKeyDown.whichOn + 1) % numEllipsoids);
        //    break;
        //case "ArrowDown": // select previous ellipsoid
        //    highlightModel(modelEnum.ELLIPSOID, (handleKeyDown.whichOn > 0) ? handleKeyDown.whichOn - 1 : numEllipsoids - 1);
        //    break;

        //// view change
        //case "KeyA": // translate view left, rotate left with shift
        //    Center = vec3.add(Center, Center, vec3.scale(temp, viewRight, viewDelta));
        //    if (!event.getModifierState("Shift"))
        //        Eye = vec3.add(Eye, Eye, vec3.scale(temp, viewRight, viewDelta));
        //    break;
        //case "KeyD": // translate view right, rotate right with shift
        //    Center = vec3.add(Center, Center, vec3.scale(temp, viewRight, -viewDelta));
        //    if (!event.getModifierState("Shift"))
        //        Eye = vec3.add(Eye, Eye, vec3.scale(temp, viewRight, -viewDelta));
        //    break;
        //case "KeyS": // translate view backward, rotate up with shift
        //    if (event.getModifierState("Shift")) {
        //        Center = vec3.add(Center, Center, vec3.scale(temp, Up, viewDelta));
        //        Up = vec3.cross(Up, viewRight, vec3.subtract(lookAt, Center, Eye)); /* global side effect */
        //    } else {
        //        Eye = vec3.add(Eye, Eye, vec3.scale(temp, lookAt, -viewDelta));
        //        Center = vec3.add(Center, Center, vec3.scale(temp, lookAt, -viewDelta));
        //    } // end if shift not pressed
        //    break;
        //case "KeyW": // translate view forward, rotate down with shift
        //    if (event.getModifierState("Shift")) {
        //        Center = vec3.add(Center, Center, vec3.scale(temp, Up, -viewDelta));
        //        Up = vec3.cross(Up, viewRight, vec3.subtract(lookAt, Center, Eye)); /* global side effect */
        //    } else {
        //        Eye = vec3.add(Eye, Eye, vec3.scale(temp, lookAt, viewDelta));
        //        Center = vec3.add(Center, Center, vec3.scale(temp, lookAt, viewDelta));
        //    } // end if shift not pressed
        //    break;
        //case "KeyQ": // translate view up, rotate counterclockwise with shift
        //    if (event.getModifierState("Shift"))
        //        Up = vec3.normalize(Up, vec3.add(Up, Up, vec3.scale(temp, viewRight, -viewDelta)));
        //    else {
        //        Eye = vec3.add(Eye, Eye, vec3.scale(temp, Up, viewDelta));
        //        Center = vec3.add(Center, Center, vec3.scale(temp, Up, viewDelta));
        //    } // end if shift not pressed
        //    break;
        //case "KeyE": // translate view down, rotate clockwise with shift
        //    if (event.getModifierState("Shift"))
        //        Up = vec3.normalize(Up, vec3.add(Up, Up, vec3.scale(temp, viewRight, viewDelta)));
        //    else {
        //        Eye = vec3.add(Eye, Eye, vec3.scale(temp, Up, -viewDelta));
        //        Center = vec3.add(Center, Center, vec3.scale(temp, Up, -viewDelta));
        //    } // end if shift not pressed

        //    break;
        //case "Escape": // reset view to default
        //    Eye = vec3.copy(Eye, defaultEye);
        //    Center = vec3.copy(Center, defaultCenter);
        //    Up = vec3.copy(Up, defaultUp);
        //    break;

        //// model transformation
        //case "KeyK": // translate left, rotate left with shift
        //    if (event.getModifierState("Shift"))
        //        rotateModel(Up, dirEnum.NEGATIVE);
        //    else
        //        translateModel(vec3.scale(temp, viewRight, viewDelta));
        //    break;
        //case "Semicolon": // translate right, rotate right with shift
        //    if (event.getModifierState("Shift"))
        //        rotateModel(Up, dirEnum.POSITIVE);
        //    else
        //        translateModel(vec3.scale(temp, viewRight, -viewDelta));
        //    break;
        //case "KeyL": // translate backward, rotate up with shift
        //    if (event.getModifierState("Shift"))
        //        rotateModel(viewRight, dirEnum.POSITIVE);
        //    else
        //        translateModel(vec3.scale(temp, lookAt, -viewDelta));
        //    break;
        //case "KeyO": // translate forward, rotate down with shift
        //    if (event.getModifierState("Shift"))
        //        rotateModel(viewRight, dirEnum.NEGATIVE);
        //    else
        //        translateModel(vec3.scale(temp, lookAt, viewDelta));
        //    break;
        //case "KeyI": // translate up, rotate counterclockwise with shift 
        //    if (event.getModifierState("Shift"))
        //        rotateModel(lookAt, dirEnum.POSITIVE);
        //    else {
        //        translateModel(vec3.scale(temp, Up, viewDelta));
        //        hyperSpaceJump(viewDelta);
        //    }
        //    break;
        //case "KeyP": // translate down, rotate clockwise with shift
        //    if (event.getModifierState("Shift"))
        //        rotateModel(lookAt, dirEnum.NEGATIVE);
        //    else
        //        translateModel(vec3.scale(temp, Up, -viewDelta));
        //    break;
        //case "Backspace": // reset model transforms to default
        //    for (var whichTriSet = 0; whichTriSet < numTriangleSets; whichTriSet++) {
        //        vec3.set(inputTriangles[whichTriSet].translation, 0, 0, 0);
        //        vec3.set(inputTriangles[whichTriSet].xAxis, 1, 0, 0);
        //        vec3.set(inputTriangles[whichTriSet].yAxis, 0, 1, 0);
        //    } // end for all triangle sets
        //    break;
    } // end switch
} // end handleKeyDown

function correctStars() {
    if (!makeItYourOwnMode) return
    var nonStar = 0
    for (var whichTriSet = 0; whichTriSet < numTriangleSets; whichTriSet++) {
        if (!inputTriangles[whichTriSet].star) {
            nonStar += 1;
            continue
        }
        inputTriangles[whichTriSet] = JSON.parse(JSON.stringify(starTriangles[whichTriSet]))
        var numVerts = inputTriangles[whichTriSet].vertices.length; // num vertices in tri set
        inputTriangles[whichTriSet].glVertices = []; // flat coord list for webgl
        for (whichSetVert = 0; whichSetVert < numVerts; whichSetVert++) { // verts in set
            vtxToAdd = inputTriangles[whichTriSet].vertices[whichSetVert]; // get vertex to add
            inputTriangles[whichTriSet].glVertices.push(vtxToAdd[0], vtxToAdd[1], vtxToAdd[2]); // put coords in set coord list
        }
        //console.log(inputTriangles[whichTriSet].glVertices)
        vertexBuffers[whichTriSet] = gl.createBuffer(); // init empty webgl set vertex coord buffer
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffers[whichTriSet]); // activate that buffer
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inputTriangles[whichTriSet].glVertices), gl.STATIC_DRAW); // data in
    }
}

// set up the webGL environment
function setupWebGL() {

    // Set up keys
    document.onkeydown = handleKeyDown; // call this when key pressed
    document.onkeyup = correctStars;

    var imageCanvas = document.getElementById("myImageCanvas"); // create a 2d canvas
    var cw = imageCanvas.width, ch = imageCanvas.height;
    imageContext = imageCanvas.getContext("2d");
    var bkgdImage = new Image();
    bkgdImage.crossOrigin = "Anonymous";
    // credit for the image: https://i.pinimg.com/736x/2c/57/5b/2c575b12076fc6ee07710ed743472086.jpg
    bkgdImage.src = "stars.jpg";
    bkgdImage.onload = function() {
        var iw = bkgdImage.width, ih = bkgdImage.height;
        imageContext.drawImage(bkgdImage, 0, 0, iw, ih, 0, 0, cw, ch);
    }


    // Get the canvas and context
    var canvas = document.getElementById("myWebGLCanvas"); // create a js canvas
    gl = canvas.getContext("webgl", { alpha: true }); // get a webgl object from it

    try {
        if (gl == null) {
            throw "unable to create gl context -- is your browser gl ready?";
        } else {
            //gl.clearColor(0.0, 0.0, 0.0, 1.0); // use black when we clear the frame buffer
            gl.clearDepth(1.0); // use max when we clear the depth buffer
            gl.enable(gl.DEPTH_TEST); // use hidden surface removal (with zbuffering)
        }
    } // end try

    catch (e) {
        console.log(e);
    } // end catch

} // end setupWebGL

function loadTextureImage(inputTriangles, whichSet, imageURL) {
    return new Promise((resolve) => {
        const image = new Image();
        image.addEventListener('load', () => resolve(image));
        image.src = imageURL;
        inputTriangles[whichSet].textureImage = image;
    })
}

var starTriangles = {}

// read models in, load them into webgl buffers
function loadModels() {

    inputTriangles = getJSONFile(INPUT_TRIANGLES_URL, "triangles"); // read in the triangle data
    //console.log('here', inputTriangles, diceTriangle)

    try {
        if (inputTriangles == String.null)
            throw "Unable to load triangles file!";
        else {

            var lookAt = vec3.create(), viewRight = vec3.create(), temp = vec3.create(); // lookat, right & temp vectors
            lookAt = vec3.normalize(lookAt, vec3.subtract(temp, Center, Eye)); // get lookat vector
            viewRight = vec3.normalize(viewRight, vec3.cross(temp, lookAt, Up)); // get view right vector

            var moveAxis = [viewRight, Up, lookAt];
            numTriangleSets = inputTriangles.length; // remember how many tri sets

            numTriangleSets = inputTriangles.length; // remember how many tri sets
            var alienTrianglesIndex = numTriangleSets;
            var multFactX = 0, multFactY = 0;
            var indexToRemove = 0;
            for (var whichSet = 0; whichSet < numTriangleSets; whichSet++) { // for each tri set
                if (inputTriangles[whichSet].type == "ALIEN1") {
                    indexToRemove = whichSet;
                    for (var alienCount = 0; alienCount < 12; alienCount++) {
                        inputTriangles[alienTrianglesIndex + alienCount] = JSON.parse(JSON.stringify(inputTriangles[whichSet]))
                        inputTriangles[alienTrianglesIndex + alienCount].translation = vec3.fromValues(0, 0, 0);
                        var offset = vec3.create();
                        if (alienCount % 4 == 0) {
                            multFactX = 0;
                            multFactY += 1;
                        }
                        inputTriangles[alienTrianglesIndex + alienCount].init[0] += multFactX * 0.3;
                        inputTriangles[alienTrianglesIndex + alienCount].init[1] += multFactY * 0.3;
                        multFactX += 1;
                        for (var whichAxis = 0; whichAxis < 3; whichAxis++) {
                            offset = vec3.scale(temp, moveAxis[whichAxis], inputTriangles[alienTrianglesIndex + alienCount].init[whichAxis]);
                            vec3.add(inputTriangles[alienTrianglesIndex + alienCount].translation, inputTriangles[alienTrianglesIndex + alienCount].translation, offset);
                        }

                    }
                }
            }

            inputTriangles.splice(indexToRemove, 1);

            numTriangleSets = inputTriangles.length; // remember how many tri sets
            alienTrianglesIndex = numTriangleSets;
            var multFactX = 0, multFactY = 0;
            var indexToRemove = 0;
            for (var whichSet = 0; whichSet < numTriangleSets; whichSet++) { // for each tri set
                if (inputTriangles[whichSet].type == "ALIEN2") {
                    indexToRemove = whichSet;
                    for (var alienCount = 0; alienCount < 2; alienCount++) {
                        inputTriangles[alienTrianglesIndex + alienCount] = JSON.parse(JSON.stringify(inputTriangles[whichSet]))
                        inputTriangles[alienTrianglesIndex + alienCount].translation = vec3.fromValues(0, 0, 0);
                        inputTriangles[alienTrianglesIndex + alienCount].init[0] += multFactX * 0.3;
                        inputTriangles[alienTrianglesIndex + alienCount].init[1] += multFactY * 0.3;
                        multFactX += 1;
                        for (var whichAxis = 0; whichAxis < 3; whichAxis++) {
                            offset = vec3.scale(temp, moveAxis[whichAxis], inputTriangles[alienTrianglesIndex + alienCount].init[whichAxis]);
                            vec3.add(inputTriangles[alienTrianglesIndex + alienCount].translation, inputTriangles[alienTrianglesIndex + alienCount].translation, offset);
                        }
                    }
                }
            }
            inputTriangles.splice(indexToRemove, 1);
            var whichSetVert; // index of vertex in current triangle set
            var whichSetTri; // index of triangle in current triangle set
            var vtxToAdd; // vtx coords to add to the coord array
            var normToAdd; // vtx normal to add to the coord array
            var uvs;
            var triToAdd; // tri indices to add to the index array
            var maxCorner = vec3.fromValues(Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE); // bbox corner
            var minCorner = vec3.fromValues(Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE); // other corner

            // process each triangle set to load webgl vertex and triangle buffers
            numTriangleSets = inputTriangles.length; // remember how many tri sets

            for (var whichSet = 0; whichSet < numTriangleSets; whichSet++) { // for each tri set

                // set up hilighting, modeling translation and rotation
                inputTriangles[whichSet].center = vec3.fromValues(0, 0, 0);  // center point of tri set
                inputTriangles[whichSet].on = false; // not highlighted
                if (inputTriangles[whichSet].translation == null) inputTriangles[whichSet].translation = vec3.fromValues(0, 0, 0); // no translation
                inputTriangles[whichSet].xAxis = vec3.fromValues(1, 0, 0); // model X axis
                inputTriangles[whichSet].yAxis = vec3.fromValues(0, 1, 0); // model Y axis
                inputTriangles[whichSet].textureImage = new Image();
                loadTextureImage(inputTriangles, whichSet, inputTriangles[whichSet].material.texture);

                // set up the vertex and normal arrays, define model center and axes
                inputTriangles[whichSet].glVertices = []; // flat coord list for webgl
                inputTriangles[whichSet].glNormals = []; // flat normal list for webgl
                inputTriangles[whichSet].gluvs = [];
                var numVerts = inputTriangles[whichSet].vertices.length; // num vertices in tri set
                for (whichSetVert = 0; whichSetVert < numVerts; whichSetVert++) { // verts in set
                    vtxToAdd = inputTriangles[whichSet].vertices[whichSetVert]; // get vertex to add
                    normToAdd = inputTriangles[whichSet].normals[whichSetVert]; // get normal to add
                    uvs = inputTriangles[whichSet].uvs[whichSetVert];
                    inputTriangles[whichSet].glVertices.push(vtxToAdd[0], vtxToAdd[1], vtxToAdd[2]); // put coords in set coord list
                    inputTriangles[whichSet].glNormals.push(normToAdd[0], normToAdd[1], normToAdd[2]); // put normal in set coord list
                    inputTriangles[whichSet].gluvs.push(uvs[0], uvs[1], 1.0);
                    vec3.max(maxCorner, maxCorner, vtxToAdd); // update world bounding box corner maxima
                    vec3.min(minCorner, minCorner, vtxToAdd); // update world bounding box corner minima
                    vec3.add(inputTriangles[whichSet].center, inputTriangles[whichSet].center, vtxToAdd); // add to ctr sum
                } // end for vertices in set
                vec3.scale(inputTriangles[whichSet].center, inputTriangles[whichSet].center, 1 / numVerts); // avg ctr sum

                // send the vertex coords and normals to webGL
                vertexBuffers[whichSet] = gl.createBuffer(); // init empty webgl set vertex coord buffer
                gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffers[whichSet]); // activate that buffer
                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inputTriangles[whichSet].glVertices), gl.STATIC_DRAW); // data in
                normalBuffers[whichSet] = gl.createBuffer(); // init empty webgl set normal component buffer
                gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffers[whichSet]); // activate that buffer
                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inputTriangles[whichSet].glNormals), gl.STATIC_DRAW); // data in
                uvsBuffers[whichSet] = gl.createBuffer(); // init empty webgl set normal component buffer
                gl.bindBuffer(gl.ARRAY_BUFFER, uvsBuffers[whichSet]); // activate that buffervNormAttribLoc
                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inputTriangles[whichSet].gluvs), gl.STATIC_DRAW); // data in

                // set up the triangle index array, adjusting indices across sets
                inputTriangles[whichSet].glTriangles = []; // flat index list for webgl
                triSetSizes[whichSet] = inputTriangles[whichSet].triangles.length; // number of tris in this set
                for (whichSetTri = 0; whichSetTri < triSetSizes[whichSet]; whichSetTri++) {
                    triToAdd = inputTriangles[whichSet].triangles[whichSetTri]; // get tri to add
                    inputTriangles[whichSet].glTriangles.push(triToAdd[0], triToAdd[1], triToAdd[2]); // put indices in set list
                } // end for triangles in set

                // send the triangle indices to webGL
                triangleBuffers.push(gl.createBuffer()); // init empty triangle index buffer
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleBuffers[whichSet]); // activate that buffer
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(inputTriangles[whichSet].glTriangles), gl.STATIC_DRAW); // data in

            } // end for each triangle set

            // credits : https://stackoverflow.com/questions/5467129/sort-javascript-object-by-key
            keysSorted = Object.keys(inputTriangles).sort(function(a, b) { return inputTriangles[b].center[2] - inputTriangles[a].center[2] })
            console.log(inputTriangles)
            console.log(triangleBuffers.length)
            //credits: https://stackoverflow.com/questions/39336556/how-can-i-slice-an-object-in-javascript
            if (makeItYourOwnMode)
                starTriangles = Object.keys(inputTriangles).slice(starTrianglesIndex, inputTriangles.length).reduce((result, key) => {
                    result[key] = JSON.parse(JSON.stringify(inputTriangles[key]));
                    return result;
                }, {});

            console.log('stars', starTriangles)
        } // end if triangle file loaded
    } // end try 

    catch (e) {
        console.log(e);
    } // end catch
} // end load models

// setup the webGL shaders
function setupShaders() {
    vNormAttribLoc

    // define vertex shader in essl using es6 template strings
    var vShaderCode = `
        attribute vec3 aVertexPosition; // vertex position
        attribute vec3 aVertexNormal; // vertex normal
        attribute vec2 aTexCoord; // texture coords        

        uniform mat4 umMatrix; // the model matrix
        uniform mat4 upvmMatrix; // the project view model matrix
        
        varying vec3 vWorldPos; // interpolated world position of vertex
        varying vec3 vVertexNormal; // interpolated normal for frag shader
        varying highp vec2 vTexCoord;

        void main(void) {
            
            // vertex position
            vec4 vWorldPos4 = umMatrix * vec4(aVertexPosition, 1.0);
            vWorldPos = vec3(vWorldPos4.x,vWorldPos4.y,vWorldPos4.z);
            gl_Position = upvmMatrix * vec4(aVertexPosition, 1.0);

            // vertex normal (assume no non-uniform scale)
            vec4 vWorldNormal4 = umMatrix * vec4(aVertexNormal, 0.0);
            vVertexNormal = normalize(vec3(vWorldNormal4.x,vWorldNormal4.y,vWorldNormal4.z)); 

            // texture coords passed to shader
            vTexCoord = aTexCoord;
        }
    `;

    // define fragment shader in essl using es6 template strings
    var fShaderCode = `
        precision mediump float; // set float to medium precision

        // eye location
        uniform vec3 uEyePosition; // the eye's position in world
        
        // light properties
        uniform vec3 uLightAmbient; // the light's ambient color
        uniform vec3 uLightDiffuse; // the light's diffuse color
        uniform vec3 uLightSpecular; // the light's specular color
        uniform vec3 uLightPosition; // the light's position
        
        // material properties
        uniform vec3 uAmbient; // the ambient reflectivity
        uniform vec3 uDiffuse; // the diffuse reflectivity
        uniform vec3 uSpecular; // the specular reflectivity
        uniform float uShininess; // the specular exponent
        
        // geometry properties
        varying vec3 vWorldPos; // world xyz of fragment
        varying vec3 vVertexNormal; // normal of fragment

        // texture props
        uniform sampler2D uSampler;
        varying highp vec2 vTexCoord;
        uniform float uAlpha;
        uniform float uBlendMode;
            
        void main(void) {
        
            // ambient term
            vec3 ambient = uAmbient*uLightAmbient; 
            
            // diffuse term
            vec3 normal = normalize(vVertexNormal); 
            vec3 light = normalize(uLightPosition - vWorldPos);
            float lambert = max(0.0,dot(normal,light));
            vec3 diffuse = uDiffuse*uLightDiffuse*lambert; // diffuse term
            
            // specular term
            vec3 eye = normalize(uEyePosition - vWorldPos);
            vec3 halfVec = normalize(light+eye);
            float highlight = pow(max(0.0,dot(normal,halfVec)),uShininess);
            vec3 specular = uSpecular*uLightSpecular*highlight; // specular term
            
            // combine to output color
            vec3 colorOut = ambient + diffuse + specular; // no specular yet
            vec2 flippedCoord = vec2(1.0 - vTexCoord.x, 1.0 - vTexCoord.y); // manually flipping because my image was inverted
            vec4 textureColor = texture2D(uSampler, flippedCoord.xy);

            // Combining my texture color and lighting multiplying with alpha gave me better results so left it in
            if(uBlendMode == 0.0 && textureColor.a > 0.0)
                gl_FragColor = vec4(textureColor.rgb, textureColor.a) * vec4(colorOut, uAlpha) * uAlpha; // tried different variations of using uAlpha and settled on this since it looked the closest
            else
                if(textureColor.a > 0.0)
                    gl_FragColor = vec4(textureColor.rgb, textureColor.a) * uAlpha; // settled on this since the redbook says - Decal is C=Ct, A=Af. Since alpha is Af I multiplied the alpha of the model to provide transparancy
        }
    `;

    try {
        var fShader = gl.createShader(gl.FRAGMENT_SHADER); // create frag shader
        gl.shaderSource(fShader, fShaderCode); // attach code to shader
        gl.compileShader(fShader); // compile the code for gpu execution

        var vShader = gl.createShader(gl.VERTEX_SHADER); // create vertex shader
        gl.shaderSource(vShader, vShaderCode); // attach code to shader
        gl.compileShader(vShader); // compile the code for gpu execution

        if (!gl.getShaderParameter(fShader, gl.COMPILE_STATUS)) { // bad frag shader compile
            throw "error during fragment shader compile: " + gl.getShaderInfoLog(fShader);
            gl.deleteShader(fShader);
        } else if (!gl.getShaderParameter(vShader, gl.COMPILE_STATUS)) { // bad vertex shader compile
            throw "error during vertex shader compile: " + gl.getShaderInfoLog(vShader);
            gl.deleteShader(vShader);
        } else { // no compile errors
            var shaderProgram = gl.createProgram(); // create the single shader program
            gl.attachShader(shaderProgram, fShader); // put frag shader in program
            gl.attachShader(shaderProgram, vShader); // put vertex shader in program
            gl.linkProgram(shaderProgram); // link program into gl context

            if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) { // bad program link
                throw "error during shader program linking: " + gl.getProgramInfoLog(shaderProgram);
            } else { // no shader program link errors
                gl.useProgram(shaderProgram); // activate shader program (frag and vert)

                // locate and enable vertex attributes
                vPosAttribLoc = gl.getAttribLocation(shaderProgram, "aVertexPosition"); // ptr to vertex pos attrib
                gl.enableVertexAttribArray(vPosAttribLoc); // connect attrib to array
                vNormAttribLoc = gl.getAttribLocation(shaderProgram, "aVertexNormal"); // ptr to vertex normal attrib
                gl.enableVertexAttribArray(vNormAttribLoc); // connect attrib to array
                vTexCoordAttribLoc = gl.getAttribLocation(shaderProgram, "aTexCoord"); // ptr to texture coord attrib 
                gl.enableVertexAttribArray(vTexCoordAttribLoc); // connect attrib to array

                // locate vertex uniforms
                mMatrixULoc = gl.getUniformLocation(shaderProgram, "umMatrix"); // ptr to mmat
                pvmMatrixULoc = gl.getUniformLocation(shaderProgram, "upvmMatrix"); // ptr to pvmmat

                // locate fragment uniforms
                var eyePositionULoc = gl.getUniformLocation(shaderProgram, "uEyePosition"); // ptr to eye position
                var lightAmbientULoc = gl.getUniformLocation(shaderProgram, "uLightAmbient"); // ptr to light ambient
                var lightDiffuseULoc = gl.getUniformLocation(shaderProgram, "uLightDiffuse"); // ptr to light diffuse
                var lightSpecularULoc = gl.getUniformLocation(shaderProgram, "uLightSpecular"); // ptr to light specular
                var lightPositionULoc = gl.getUniformLocation(shaderProgram, "uLightPosition"); // ptr to light position
                ambientULoc = gl.getUniformLocation(shaderProgram, "uAmbient"); // ptr to ambient
                diffuseULoc = gl.getUniformLocation(shaderProgram, "uDiffuse"); // ptr to diffuse
                specularULoc = gl.getUniformLocation(shaderProgram, "uSpecular"); // ptr to specular
                shininessULoc = gl.getUniformLocation(shaderProgram, "uShininess"); // ptr to shininess
                alphaULoc = gl.getUniformLocation(shaderProgram, "uAlpha"); // ptr to alpha
                blendULoc = gl.getUniformLocation(shaderProgram, "uBlendMode"); // ptr to blendmode

                // pass global constants into fragment uniforms
                gl.uniform3fv(eyePositionULoc, Eye); // pass in the eye's position
                gl.uniform3fv(lightAmbientULoc, lightAmbient); // pass in the light's ambient emission
                gl.uniform3fv(lightDiffuseULoc, lightDiffuse); // pass in the light's diffuse emission
                gl.uniform3fv(lightSpecularULoc, lightSpecular); // pass in the light's specular emission
                gl.uniform3fv(lightPositionULoc, lightPosition); // pass in the light's position
            } // end if no shader program link errors
        } // end if no compile errors
    } // end try 

    catch (e) {
        console.log(e);
    } // end catch
} // end setup shaders

function prepareScene() {


    inputTriangles[0].on = true
    // set up needed view params
    var lookAt = vec3.create(), viewRight = vec3.create(), temp = vec3.create(); // lookat, right & temp vectors
    lookAt = vec3.normalize(lookAt, vec3.subtract(temp, Center, Eye)); // get lookat vector
    viewRight = vec3.normalize(viewRight, vec3.cross(temp, lookAt, Up)); // get view right vector


    var moveAxis = [viewRight, Up, lookAt];

    for (var whichTriSet = 0; whichTriSet < numTriangleSets; whichTriSet++) {
        //apply translations here
        if (inputTriangles[whichTriSet].type == "PLAYER")
            for (var whichAxis = 0; whichAxis < 3; whichAxis++) {
                offset = vec3.scale(temp, moveAxis[whichAxis], inputTriangles[whichTriSet].init[whichAxis]);
                vec3.add(inputTriangles[whichTriSet].translation, inputTriangles[whichTriSet].translation, offset);
            }

        var sinusoidAxis = vec3.create();
        inputTriangles[whichTriSet].center = inputTriangles[whichTriSet].translation
        sinusoidAxis = vec3.subtract(temp, inputTriangles[0].center, inputTriangles[whichTriSet].center)
        inputTriangles[whichTriSet].sinusoidAxis = sinusoidAxis;
        inputTriangles[whichTriSet].originLocation = vec3.fromValues(inputTriangles[whichTriSet].center[0], inputTriangles[whichTriSet].center[1], inputTriangles[whichTriSet].center[2])
    }

}

function bufferBindings(whichSet) {
    vertexBuffers[whichSet] = gl.createBuffer(); // init empty webgl set vertex coord buffer
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffers[whichSet]); // activate that buffer
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inputTriangles[whichSet].glVertices), gl.STATIC_DRAW); // data in
    normalBuffers[whichSet] = gl.createBuffer(); // init empty webgl set normal component buffer
    gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffers[whichSet]); // activate that buffer
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inputTriangles[whichSet].glNormals), gl.STATIC_DRAW); // data in
    uvsBuffers[whichSet] = gl.createBuffer(); // init empty webgl set normal component buffer
    gl.bindBuffer(gl.ARRAY_BUFFER, uvsBuffers[whichSet]); // activate that buffervNormAttribLoc
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inputTriangles[whichSet].gluvs), gl.STATIC_DRAW); // data in

    // set up the triangle index array, adjusting indices across sets
    inputTriangles[whichSet].glTriangles = []; // flat index list for webgl
    triSetSizes[whichSet] = inputTriangles[whichSet].triangles.length; // number of tris in this set
    for (whichSetTri = 0; whichSetTri < triSetSizes[whichSet]; whichSetTri++) {
        triToAdd = inputTriangles[whichSet].triangles[whichSetTri]; // get tri to add
        inputTriangles[whichSet].glTriangles.push(triToAdd[0], triToAdd[1], triToAdd[2]); // put indices in set list
    } // end for triangles in set

    // send the triangle indices to webGL
    triangleBuffers.push(gl.createBuffer()); // init empty triangle index buffer
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleBuffers[whichSet]); // activate that buffer
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(inputTriangles[whichSet].glTriangles), gl.STATIC_DRAW); // data in

}

function distanceFunction(a, b) {
    return Math.sqrt(Math.abs(Math.pow((a[0] - b[0]), 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2)))
}

function distanceFunctionY(a, b) {
    return Math.sqrt(Math.abs(Math.pow(a[1] - b[1], 2)))
}

// function npcMotion() {
//     var start = 1;

//     // set up needed view params
//     var lookAt = vec3.create(), viewRight = vec3.create(), temp = vec3.create(); // lookat, right & temp vectors
//     lookAt = vec3.normalize(lookAt, vec3.subtract(temp, Center, Eye)); // get lookat vector
//     viewRight = vec3.normalize(viewRight, vec3.cross(temp, lookAt, Up)); // get view right vector

//     for (var whichTriSet = start; whichTriSet < numTriangleSets; whichTriSet++) {
//         const model = inputTriangles[whichTriSet];

//         // Validate the model and startMotion property
//         if (!model) {
//             console.error(`Model at index ${whichTriSet} is undefined.`);
//             continue;
//         }

//         if (!model.startMotion) {
//             console.warn(`Model at index ${whichTriSet} does not have startMotion property.`);
//             continue;
//         }

//         var temp = vec3.create();
//         var sinusoidAxis = vec3.create();
//         vec3.subtract(sinusoidAxis, inputTriangles[0].center, model.center);
//         model.sinusoidAxis = sinusoidAxis;

//         var moveAxis = [viewRight, sinusoidAxis, lookAt];
//         var movement = [
//             Math.sin(Math.PI * Math.PI * distanceFunctionY(model.center, model.originLocation)) * 0.01,
//             0.001,
//             0,
//         ];

//         for (var whichAxis = 0; whichAxis < 3; whichAxis++) {
//             var offset = vec3.create();
//             vec3.scale(offset, moveAxis[whichAxis], movement[whichAxis]);
//             vec3.add(model.translation, model.translation, offset);
//         }

//         var offset = vec3.create();
//         vec3.scale(offset, Up, -0.001);
//         vec3.add(model.translation, model.translation, offset);
//         model.center = model.translation;

//         if (model.center[1] < -0.95) {
//             var offset = vec3.create();
//             vec3.scale(offset, Up, 2.0);
//             vec3.add(model.translation, model.translation, offset);
//         }
//     }
// }

function npcMotion() {
    var start = 1;
    var lookAt = vec3.create(), viewRight = vec3.create(), temp = vec3.create();
    vec3.normalize(lookAt, vec3.subtract(temp, Center, Eye));
    vec3.normalize(viewRight, vec3.cross(temp, lookAt, Up));

    npcMotionInt = setInterval(() => {

        if (isFrozen) return;
        for (var whichTriSet = start; whichTriSet < numTriangleSets; whichTriSet++) {
            if (inputTriangles[whichTriSet] == undefined) continue;
            if (inputTriangles[whichTriSet].type != undefined && !inputTriangles[whichTriSet].type.includes("ALIEN")) continue;
            const model = inputTriangles[whichTriSet];

            if (!model || !model.startMotion) continue;
            if (inputTriangles[whichTriSet].type == "ALIEN1") {
                var sinusoidAxis = vec3.create();
                vec3.subtract(sinusoidAxis, inputTriangles[0].center, model.center);
                model.sinusoidAxis = sinusoidAxis;
                var moveAxis = [viewRight, sinusoidAxis, lookAt];
                var randomAmplitude = model.amplitude || (model.amplitude = Math.random() * 0.1 + 0.1);

                var movement = [
                    Math.sin(Date.now() / 500 + whichTriSet) * randomAmplitude, // Randomized sinusoidal motion
                    0.015 * alienSpeedMultiplier,
                    0,
                ];

                for (var whichAxis = 0; whichAxis < 3; whichAxis++) {
                    var offset = vec3.create();
                    vec3.scale(offset, moveAxis[whichAxis], movement[whichAxis]);
                    vec3.add(model.translation, model.translation, offset);
                }

                model.center = vec3.clone(model.translation);

                if (model.center[1] < -1.0) {
                    vec3.scaleAndAdd(model.translation, model.translation, Up, 2.0);
                    model.center = vec3.clone(model.translation);
                }
            } else if (inputTriangles[whichTriSet].type == "ALIEN2") {
                var sinusoidAxis = vec3.create();
                vec3.subtract(sinusoidAxis, inputTriangles[0].center, model.center);
                model.sinusoidAxis = sinusoidAxis;
                var moveAxis = [viewRight, sinusoidAxis, lookAt];
                var randomAmplitude = model.amplitude || (model.amplitude = Math.random() * 0.1 + 0.1);

                var movement = [
                    Math.sin(Date.now() / 500 + whichTriSet) * 0.1, // Randomized sinusoidal motion
                    0.015 * alienSpeedMultiplier,
                    Math.sin(Date.now() / 500 + whichTriSet) * 0.1, // Randomized sinusoidal motion
                ];

                for (var whichAxis = 0; whichAxis < 3; whichAxis++) {
                    var offset = vec3.create();
                    vec3.scale(offset, moveAxis[whichAxis], movement[whichAxis]);
                    vec3.add(model.translation, model.translation, offset);
                }

                model.center = vec3.clone(model.translation);

                if (model.center[1] < -1.0) {
                    vec3.scaleAndAdd(model.translation, model.translation, Up, 2.0);
                    model.center = vec3.clone(model.translation);
                }
            }
        }

    }, 100); // Stagger descent every second
}



function moveProjectiles() {
    for (let i = 0; i < inputTriangles.length; i++) {
        if (inputTriangles[i] == undefined) continue
        const obj = inputTriangles[i];
        if (obj.type === "ALIEN_PROJECTILE" || obj.type.includes("BULLET")) {
            vec3.add(obj.translation, obj.translation, obj.motion);
            // Remove if out of bounds
            if (obj.translation[1] > 1.5 || obj.translation[1] < -1.0 || obj.translation[0] > 1.0 || obj.translation[0] < -1.0) {
                if (obj.type === "BULLET") {
                    spawnedBullet = false; // Allow another bullet
                }
                if (obj.type === "BULLET2") {
                    spawnedBullet2 = false; // Allow another bullet
                }
                //inputTriangles.splice(i, 1);
                //i--;
                inputTriangles[i] = undefined
            }
        }
    }
}

// credits : https://developer.mozilla.org/en-US/docs/Games/Techniques/3D_collision_detection
function checkCollisionAABB(obj1, obj2) {
    return (
        obj1.minX < obj2.maxX &&
        obj1.maxX > obj2.minX &&
        obj1.minY < obj2.maxY &&
        obj1.maxY > obj2.minY &&
        obj1.minZ <= obj2.maxZ &&
        obj1.maxZ >= obj2.minZ
    );
}

function applyMatrixToVertex(matrix, vertex) {
    let transformedVertex = vec4.create();
    vec4.transformMat4(transformedVertex, [...vertex, 1], matrix); // Homogeneous coordinate for transformation
    return transformedVertex.slice(0, 3); // Return [x, y, z] part
}

function updateBoundingBoxes() {
    for (let i = 0; i < inputTriangles.length; i++) {
        if (inputTriangles[i] == undefined) continue
        const model = inputTriangles[i];
        if (!model || !model.vertices) {
            console.warn(`Skipping bounding box update for model at index ${i}`);
            continue;
        }

        if (!model.mMatrix) {
            model.mMatrix = mat4.create(); // Default to identity matrix
        }

        const transformedVertices = model.vertices.map(v => applyMatrixToVertex(model.mMatrix, v));
        model.transformedVertices = transformedVertices;

        //credit : https://developer.mozilla.org/en-US/docs/Games/Techniques/3D_collision_detection
        // Compute bounding box
        model.minX = Math.min(...transformedVertices.map(v => v[0]));
        model.maxX = Math.max(...transformedVertices.map(v => v[0]));
        model.minY = Math.min(...transformedVertices.map(v => v[1]));
        model.maxY = Math.max(...transformedVertices.map(v => v[1]));
        model.minZ = Math.min(...transformedVertices.map(v => v[2]));
        model.maxZ = Math.max(...transformedVertices.map(v => v[2]));
    }
}

function spawnExplosion(position) {
}

function detectCollisions() {
    updateBoundingBoxes();
    if (isInvulnerable) return;

    for (let i = 0; i < inputTriangles.length; i++) {
        if (inputTriangles[i] == undefined) continue
        for (let j = i + 1; j < inputTriangles.length; j++) {
            if (inputTriangles[j] == undefined) continue
            const obj1 = inputTriangles[i];
            const obj2 = inputTriangles[j];

            if (obj1.type !== obj2.type && checkCollisionAABB(obj1, obj2)) {
                if (obj1.type.includes("PLAYER") || obj2.type.includes("PLAYER")) {
                    if (obj1.type.includes("BULLET") || obj2.type.includes("BULLET")) continue;
                    if (obj1.type == "STAR" || obj2.type == "STAR") continue;
                    if (obj1.type == "PLAYER2" && obj2.type == "PLAYER" || obj2.type == "PLAYER2" && obj1.type == "PLAYER") continue;
                    console.log('totalPlayer here : ', totalPlayer)
                    totalPlayer -= 1;
                    inputTriangles[i] = undefined
                    inputTriangles[j] = undefined
                    //spawnExplosion(inputTriangles[i].transformedVertices)
                    if (totalPlayer == 0) endGame();
                    return;
                }

                if (obj1.type.includes("BULLET") || obj2.type.includes("BULLET")) {
                    if (obj1.type.includes("BULLET") || obj2.type.includes("BULLET")) { spawnedBullet = false }
                    if (obj1.type.includes("BULLET2") || obj2.type.includes("BULLET2")) { spawnedBullet2 = false }

                    // Check if collision involves an ALIEN
                    if (obj1 != undefined && obj2 != undefined && (obj1.type.includes("ALIEN") || obj2.type.includes("ALIEN"))) {
                        if (obj1.type == "ALIEN1" || obj2.type == "ALIEN1") incrementScore(100); // Add 100 points for hitting an alien
                        if (obj1.type == "ALIEN2" || obj2.type == "ALIEN2") incrementScore(500); // Add 500 points for hitting a flagship alien
                        const alien = obj1.type.includes("ALIEN") ? obj1 : obj2
                        if (alien.type == "ALIEN1") totalAlienCount -= 1
                        if (alien.projectileTimer != undefined) clearInterval(alien.projectileTimer)
                    }

                    // Remove both objects from the scene


                    //inputTriangles.splice(j, 1);
                    //inputTriangles.splice(i, 1);


                    var ambientChoices = [[0.0, 1.0, 0.0], [1.0, 0.0, 0.0], [0.0, 0.0, 1.0]]
                    if (inputTriangles[i].type.includes("BULLET")) {
                        inputTriangles[i] = undefined
                        for (var loop = 1; loop <= 10; loop++) {
                            setTimeout(() => {
                                loadTextureImage(inputTriangles, j, "sky.jpg")
                                inputTriangles[j].gluvs = [];
                                inputTriangles[j].material.ambient = ambientChoices[loop % 3]
                                var numVerts = inputTriangles[j].vertices.length; // num vertices in tri set
                                for (var whichSetVert = 0; whichSetVert < numVerts; whichSetVert++) { // verts in set
                                    uvs = inputTriangles[j].uvs[whichSetVert];
                                    inputTriangles[j].gluvs.push(uvs[0] * 1 / 3, uvs[1] * 1 / 3, 1.0);
                                } // end for vertices in set
                                uvsBuffers[j] = gl.createBuffer(); // init empty webgl set normal component buffer
                                gl.bindBuffer(gl.ARRAY_BUFFER, uvsBuffers[j]); // activate that buffervNormAttribLoc
                                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inputTriangles[j].gluvs), gl.STATIC_DRAW); // data in
                            }, 300 * (loop), loop, j)
                        }

                        setTimeout(() => {
                            inputTriangles[j] = undefined
                        }, 3000, i, j)
                    }
                    if (inputTriangles[j].type.includes("BULLET")) {
                        inputTriangles[j] = undefined
                        for (var loop = 1; loop <= 10; loop++) {
                            setTimeout(() => {
                                loadTextureImage(inputTriangles, i, "sky.jpg")
                                inputTriangles[i].gluvs = [];
                                inputTriangles[i].material.ambient = ambientChoices[loop % 3]
                                var numVerts = inputTriangles[i].vertices.length; // num vertices in tri set
                                for (var whichSetVert = 0; whichSetVert < numVerts; whichSetVert++) { // verts in set
                                    uvs = inputTriangles[i].uvs[whichSetVert];
                                    inputTriangles[i].gluvs.push(uvs[0] * 1 / 3, uvs[1] * 1 / 3, 1.0);
                                } // end for vertices in set
                                uvsBuffers[i] = gl.createBuffer(); // init empty webgl set normal component buffer
                                gl.bindBuffer(gl.ARRAY_BUFFER, uvsBuffers[i]); // activate that buffervNormAttribLoc
                                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inputTriangles[i].gluvs), gl.STATIC_DRAW); // data in
                            }, 300 * (loop), loop, i)
                        }
                        setTimeout(() => {
                            inputTriangles[i] = undefined
                        }, 3000, i, j)
                    }


                    //spawnExplosion(inputTriangles[i].transformedVertices)


                    console.log(inputTriangles.length)

                    descendingCount -= 1

                    //i--; // Adjust loop index after removing objects
                    //j--;
                    break;
                }
            }
        }
    }
}

// left right movement
function npcMarch() {

    var lookAt = vec3.create(), viewRight = vec3.create(), temp = vec3.create();
    vec3.normalize(lookAt, vec3.subtract(temp, Center, Eye));
    vec3.normalize(viewRight, vec3.cross(temp, lookAt, Up));
    npcMarchInt = setInterval(() => {
        if (isFrozen) return;
        if (marchIndex == 4) {
            marchIndex = 1
            marchDist *= -1
        }

        for (var whichTri = 0; whichTri < inputTriangles.length; whichTri++) {
            if (inputTriangles[whichTri] == undefined) continue
            if (inputTriangles[whichTri].type == "ALIEN1" && !inputTriangles[whichTri].startMotion) {
                inputTriangles[whichTri].material.ambient = marchIndex % 2 == 0 ? [1, 0, 0] : [0, 1, 0];
                inputTriangles[whichTri].material.diffuse = marchIndex % 2 == 0 ? [1, 0.5, 0.5] : [0.5, 1, 0.5];
                var offset = vec3.create();
                vec3.scale(offset, viewRight, marchDist * alienSpeedMultiplier);
                vec3.add(inputTriangles[whichTri].translation, inputTriangles[whichTri].translation, offset);
            }
        }
        marchIndex += 1;
    }, 500); // Stagger descent every second
}

function checkGameWin() {
    setInterval(() => {

        var alienCount = 0;
        for (var i = 0; i < inputTriangles.length; i++) {
            if (inputTriangles[i] != undefined && inputTriangles[i].type.includes("ALIEN")) alienCount += 1;
        }

        if (alienCount == 0) advanceToNextLevel()
    }, 500)
}

// render the loaded model
function renderModels() {


    //renderLoop += 1

    // construct the model transform matrix, based on model state
    function makeModelTransform(currModel, mMatrix) {
        var zAxis = vec3.create(), sumRotation = mat4.create(), temp = mat4.create(), negCtr = vec3.create();
        // move the model to the origin
        mat4.fromTranslation(mMatrix, vec3.negate(negCtr, currModel.center));

        // scale for highlighting if needed
        //if (currModel.on)
        //    mat4.multiply(mMatrix, mat4.fromScaling(temp, vec3.fromValues(1.2, 1.2, 1.2)), mMatrix); // S(1.2) * T(-ctr)

        // rotate the model to current interactive orientation
        vec3.normalize(zAxis, vec3.cross(zAxis, currModel.xAxis, currModel.yAxis)); // get the new model z axis
        mat4.set(sumRotation, // get the composite rotation
            currModel.xAxis[0], currModel.yAxis[0], zAxis[0], 0,
            currModel.xAxis[1], currModel.yAxis[1], zAxis[1], 0,
            currModel.xAxis[2], currModel.yAxis[2], zAxis[2], 0,
            0, 0, 0, 1);
        mat4.multiply(mMatrix, sumRotation, mMatrix); // R(ax) * S(1.2) * T(-ctr)

        // translate back to model center
        mat4.multiply(mMatrix, mat4.fromTranslation(temp, currModel.center), mMatrix); // T(ctr) * R(ax) * S(1.2) * T(-ctr)

        // translate model to current interactive orientation
        mat4.multiply(mMatrix, mat4.fromTranslation(temp, currModel.translation), mMatrix); // T(pos)*T(ctr)*R(ax)*S(1.2)*T(-ctr)
        currModel.mMatrix = mat4.clone(mMatrix)
        //console.log(currModel, currModel.mMatrix, currModel.translation)

    } // end make model transform

    // var hMatrix = mat4.create(); // handedness matrix
    var vMatrix = mat4.create(); // view matrix
    var pvMatrix = mat4.create(); // hand * proj * view matrices
    var pvmMatrix = mat4.create(); // hand * proj * view * model matrices

    window.requestAnimationFrame(renderModels); // set up frame render callback
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); // clear frame/depth buffers

    // set up projection and view
    // mat4.fromScaling(hMatrix,vec3.fromValues(-1,1,1)); // create handedness matrix
    // mat4.perspective(pMatrix, 0.5 * Math.PI, 1, 0.1, 10); // create projection matrix

    mat4.lookAt(vMatrix, Eye, Center, Up); // create view matrix
    mat4.multiply(pvMatrix, pvMatrix, pMatrix); // projection
    mat4.multiply(pvMatrix, pvMatrix, vMatrix); // projection * view


    //update Alien position
    //bulletMove()
    moveProjectiles()
    renderPowerUps()
    // render each triangle set
    let tempCount = 0;
    var currSet; // the tri set and its material properties
    for (var whichTriSet = 0; whichTriSet < numTriangleSets; whichTriSet++) {
        if (inputTriangles[whichTriSet] == undefined) continue
        tempCount += 1
        // painters algoithm used to make sure the order in which the triangles are used is dictated by the model's z. This is a naive implementation that relies on the model center's z
        //let key = keysSorted[whichTriSet];
        let key = whichTriSet
        currSet = inputTriangles[key];
        if (currSet == undefined) continue
        // make model transform, add to view project
        var mMatrix = mat4.create(); // model matrix
        makeModelTransform(currSet, mMatrix);
        mat4.multiply(pvmMatrix, pvMatrix, mMatrix); // project * view * model
        gl.uniformMatrix4fv(mMatrixULoc, false, mMatrix); // pass in the m matrix
        gl.uniformMatrix4fv(pvmMatrixULoc, false, pvmMatrix); // pass in the hpvm matrix

        if (currSet.textureImage.src != null) {
            //we have the textureImage now, we can start giving textures
            const texture = gl.createTexture();
            gl.pixelStorei(gl.UNPACK_FLIP_Y_AXIS, true);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, currSet.textureImage);
            gl.generateMipmap(gl.TEXTURE_2D);
            if (currSet.material.alpha < 1.0) {
                gl.depthMask(false)
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            } else {
                gl.depthMask(true)
            }
        }
        // reflectivity: feed to the fragment shader
        gl.uniform3fv(ambientULoc, currSet.material.ambient); // pass in the ambient reflectivity
        gl.uniform3fv(diffuseULoc, currSet.material.diffuse); // pass in the diffuse reflectivity
        gl.uniform3fv(specularULoc, currSet.material.specular); // pass in the specular reflectivity
        gl.uniform1f(shininessULoc, currSet.material.n); // pass in the specular exponent
        gl.uniform1f(alphaULoc, currSet.material.alpha);
        gl.uniform1f(blendULoc, blendMode);

        // vertex buffer: activate and feed into vertex shader
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffers[key]); // activate
        gl.vertexAttribPointer(vPosAttribLoc, 3, gl.FLOAT, false, 0, 0); // feed
        gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffers[key]); // activate
        gl.vertexAttribPointer(vNormAttribLoc, 3, gl.FLOAT, false, 0, 0); // feed
        gl.bindBuffer(gl.ARRAY_BUFFER, uvsBuffers[key]); // activate
        gl.vertexAttribPointer(vTexCoordAttribLoc, 3, gl.FLOAT, false, 0, 0); // feed

        // triangle buffer: activate and render
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleBuffers[key]); // activate
        gl.drawElements(gl.TRIANGLES, 3 * triSetSizes[key], gl.UNSIGNED_SHORT, 0); // render

    } // end for each triangle set
    console.log(tempCount)
    detectCollisions()

} // end render model






/* MAIN -- HERE is where execution begins after window load */

function main() {
    document.body.addEventListener('click', () => {
        galaxianMusic.play().catch((error) => console.log("Music failed to play:", error));
    }, { once: true }); // Ensures this runs only once

    setupWebGL(); // set up the webGL environment
    loadModels(); // load in the models from tri file
    setupShaders(); // setup the webGL shaders
    prepareScene();
    checkGameWin();
    renderModels(); // draw the triangles using webGL
    startAlienDescent();
    npcMarch();
    npcMotion()
    //applyMovement();
    updatePlayerPosition();
    initializeShotSound();
    setupPowerUpBuffer();
    renderPowerUps();
    detectPowerUpCollisions(playerPosition);
    setInterval(spawnPowerUp, 10000);
    galaxianMusic.play().catch((error) => console.log("Galaxian music failed to play:", error));



} // end main
