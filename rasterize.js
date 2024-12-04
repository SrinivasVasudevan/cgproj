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

var whenToStart = [];
var spawnedBullet = false;
var bulletRef;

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

function spawnBullet() {
    console.log('spawnBullet')
    var maxCorner = vec3.fromValues(Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE); // bbox corner
    var minCorner = vec3.fromValues(Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE); // other corner
    spawnedBullet = true;
    var bullet =
    {
        "material": { "ambient": [0.5, 0.5, 0.5], "diffuse": [0.6, 0.4, 0.4], "specular": [0.3, 0.3, 0.3], "n": 11, "alpha": 1.0, "texture": "sky.jpg" },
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
        "type": "BULLET"
    }

    console.log(bullet.type)

    inputTriangles[inputTriangles.length] = bullet;
    numTriangleSets = inputTriangles.length
    inputTriangles[inputTriangles.length - 1].translation = JSON.parse(JSON.stringify(inputTriangles[0].translation))
    bulletRef = inputTriangles[inputTriangles.length - 1]

    inputTriangles[inputTriangles.length - 1].center = vec3.fromValues(0, 0, 0);  // center point of tri set
    inputTriangles[inputTriangles.length - 1].on = false; // not highlighted
    if (inputTriangles[inputTriangles.length - 1].translation == null) inputTriangles[inputTriangles.length - 1].translation = vec3.fromValues(0, 0, 0); // no translation
    inputTriangles[inputTriangles.length - 1].xAxis = vec3.fromValues(1, 0, 0); // model X axis
    inputTriangles[inputTriangles.length - 1].yAxis = vec3.fromValues(0, 1, 0); // model Y axis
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


    switch (event.code) {


        case "Digit1":
            //make it your own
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
            //hyperSpaceJump(viewDelta);
            break;
        case "ArrowDown":
            //move back
            translateModel(vec3.scale(temp, Up, -viewDelta));
            //hyperSpaceJump(viewDelta);
            break;
        case "Space":
            if (!spawnedBullet)
                spawnBullet()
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
    var nonStar = 0
    for (var whichTriSet = 0; whichTriSet < numTriangleSets; whichTriSet++) {
        if (!inputTriangles[whichTriSet].star) {
            nonStar += 1;
            continue
        }
        console.log(starTriangles[whichTriSet], inputTriangles[whichTriSet])
        inputTriangles[whichTriSet] = JSON.parse(JSON.stringify(starTriangles[whichTriSet]))
        console.log('corrected', starTriangles[whichTriSet], inputTriangles[whichTriSet])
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
    if (makeItYourOwnMode) document.onkeyup = correctStars;

    var imageCanvas = document.getElementById("myImageCanvas"); // create a 2d canvas
    var cw = imageCanvas.width, ch = imageCanvas.height;
    imageContext = imageCanvas.getContext("2d");
    var bkgdImage = new Image();
    bkgdImage.crossOrigin = "Anonymous";
    // credit for the image: https://i.pinimg.com/736x/2c/57/5b/2c575b12076fc6ee07710ed743472086.jpg
    bkgdImage.src = "blackbg.jpg";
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
            var starTrianglesIndex = 0;
            console.log(makeItYourOwnMode)
            for (var whichSet = 0; whichSet < numTriangleSets; whichSet++) { // for each tri set
                if (inputTriangles[whichSet].star && makeItYourOwnMode) {
                    var sign = 1;
                    starTrianglesIndex = whichSet
                    for (var starCount = 1; starCount < 150; starCount++) {
                        inputTriangles[whichSet + starCount] = JSON.parse(JSON.stringify(inputTriangles[whichSet]))
                        var randomNumX = (Math.random() * 8)
                        var randomNumY = (Math.random() * 15)
                        sign *= -1
                        inputTriangles[whichSet + starCount].vertices[0][0] *= sign * randomNumX
                        inputTriangles[whichSet + starCount].vertices[0][2] *= sign * randomNumY
                        inputTriangles[whichSet + starCount].vertices[1][0] *= sign * randomNumX
                        inputTriangles[whichSet + starCount].vertices[1][2] *= sign * randomNumY
                        inputTriangles[whichSet + starCount].vertices[2][0] *= sign * randomNumX
                        inputTriangles[whichSet + starCount].vertices[2][2] *= sign * randomNumY
                    }
                    break;

                }
            }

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

function npcMotion() {
    var start = 1;

    // set up needed view params
    var lookAt = vec3.create(), viewRight = vec3.create(), temp = vec3.create(); // lookat, right & temp vectors
    lookAt = vec3.normalize(lookAt, vec3.subtract(temp, Center, Eye)); // get lookat vector
    viewRight = vec3.normalize(viewRight, vec3.cross(temp, lookAt, Up)); // get view right vector



    for (var whichTriSet = start; whichTriSet < numTriangleSets; whichTriSet++) {
        if (!inputTriangles[whichTriSet].startMotion) continue
        var temp = vec3.create();
        var sinusoidAxis = vec3.create();
        vec3.subtract(sinusoidAxis, inputTriangles[0].center, inputTriangles[whichTriSet].center)
        inputTriangles[whichTriSet].sinusoidAxis = sinusoidAxis;
        var moveAxis = [viewRight, sinusoidAxis, lookAt];
        var movement = [Math.sin(Math.PI * Math.PI * distanceFunctionY(inputTriangles[whichTriSet].center, inputTriangles[whichTriSet].originLocation)) * 0.01, 0.001, 0]
        //var movement = [0, 0.001, 0]
        for (var whichAxis = 0; whichAxis < 3; whichAxis++) {
            var offset = vec3.create();
            vec3.scale(offset, moveAxis[whichAxis], movement[whichAxis]);
            vec3.add(inputTriangles[whichTriSet].translation, inputTriangles[whichTriSet].translation, offset);
        }

        var offset = vec3.create();
        vec3.scale(offset, Up, -0.001);
        vec3.add(inputTriangles[whichTriSet].translation, inputTriangles[whichTriSet].translation, offset);
        inputTriangles[whichTriSet].center = inputTriangles[whichTriSet].translation

        if (inputTriangles[whichTriSet].center[1] < -0.95) {
            var offset = vec3.create();
            vec3.scale(offset, Up, 2.0);
            vec3.add(inputTriangles[whichTriSet].translation, inputTriangles[whichTriSet].translation, offset);
        }
    }

}

function bulletMove() {
    if (spawnedBullet == false) return
    var temp = vec3.create()
    var offset = vec3.scale(temp, Up, 0.1);
    vec3.add(inputTriangles[inputTriangles.length - 1].translation, inputTriangles[inputTriangles.length - 1].translation, offset);

}

function checkCollisionAABB(obj1, obj2) {
    return (
        obj1.minX < obj2.maxX &&
        obj1.maxX > obj2.minX &&
        obj1.minY < obj2.maxY &&
        obj1.maxY > obj2.minY
    );
}

function applyMatrixToVertex(matrix, vertex) {
    let transformedVertex = vec4.create();
    vec4.transformMat4(transformedVertex, [...vertex, 1], matrix); // Homogeneous coordinate for transformation
    return transformedVertex.slice(0, 3); // Return [x, y, z] part
}

function updateBoundingBoxes() {
    for (let i = 0; i < inputTriangles.length; i++) {
        let vertices = JSON.parse(JSON.stringify(inputTriangles[i].vertices));
        let mMatrix = JSON.parse(JSON.stringify(inputTriangles[i].mMatrix)); // Assumes each triangle set has its own model matrix

        let transformedVertices = JSON.parse(JSON.stringify(vertices.map(v => applyMatrixToVertex(mMatrix, v))));
        inputTriangles[i].transformedVertices = JSON.parse(JSON.stringify(transformedVertices))
        //console.log(i, inputTriangles[i].transformedVertices)
        //console.log(transformedVertices)

        inputTriangles[i].minX = Math.min(...transformedVertices.map(v => v[0]));
        inputTriangles[i].maxX = Math.max(...transformedVertices.map(v => v[0]));
        inputTriangles[i].minY = Math.min(...transformedVertices.map(v => v[1]));
        inputTriangles[i].maxY = Math.max(...transformedVertices.map(v => v[1]));
        inputTriangles[i].minZ = Math.min(...transformedVertices.map(v => v[2]));
        inputTriangles[i].maxZ = Math.max(...transformedVertices.map(v => v[2]));
    }
}

function detectCollisions() {
    updateBoundingBoxes();



    for (let i = 0; i < inputTriangles.length; i++) {
        if (inputTriangles[inputTriangles.length - 1].type == "BULLET" && inputTriangles[i].type != "BULLET") {
            //console.log(inputTriangles[inputTriangles.length - 1].transformedVertices, inputTriangles[0].transformedVertices, inputTriangles[0].minX, inputTriangles[0].maxX, inputTriangles[0].minY, inputTriangles[0].maxY, inputTriangles[inputTriangles.length - 1].minX, inputTriangles[inputTriangles.length - 1].maxX, inputTriangles[inputTriangles.length - 1].minY, inputTriangles[inputTriangles.length - 1].maxY)
            if (checkCollisionAABB(inputTriangles[i], inputTriangles[inputTriangles.length - 1]) || checkCollisionAABB(inputTriangles[inputTriangles.length - 1], inputTriangles[i]))
                console.log(`Collision detected between triangle set ${i} and something`);
        }
        //}
    }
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
    var pMatrix = mat4.create(); // projection matrix
    var vMatrix = mat4.create(); // view matrix
    var pvMatrix = mat4.create(); // hand * proj * view matrices
    var pvmMatrix = mat4.create(); // hand * proj * view * model matrices

    window.requestAnimationFrame(renderModels); // set up frame render callback
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); // clear frame/depth buffers

    // set up projection and view
    // mat4.fromScaling(hMatrix,vec3.fromValues(-1,1,1)); // create handedness matrix
    mat4.perspective(pMatrix, 0.5 * Math.PI, 1, 0.1, 10); // create projection matrix
    mat4.lookAt(vMatrix, Eye, Center, Up); // create view matrix
    mat4.multiply(pvMatrix, pvMatrix, pMatrix); // projection
    mat4.multiply(pvMatrix, pvMatrix, vMatrix); // projection * view


    //update Alien position
    npcMotion()
    bulletMove()

    // render each triangle set
    var currSet; // the tri set and its material properties
    for (var whichTriSet = 0; whichTriSet < numTriangleSets; whichTriSet++) {

        // painters algoithm used to make sure the order in which the triangles are used is dictated by the model's z. This is a naive implementation that relies on the model center's z
        //let key = keysSorted[whichTriSet];
        let key = whichTriSet
        currSet = inputTriangles[key];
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

    detectCollisions()


} // end render model


/* MAIN -- HERE is where execution begins after window load */

function main() {

    setupWebGL(); // set up the webGL environment
    loadModels(); // load in the models from tri file
    setupShaders(); // setup the webGL shaders
    prepareScene();
    renderModels(); // draw the triangles using webGL

} // end main
