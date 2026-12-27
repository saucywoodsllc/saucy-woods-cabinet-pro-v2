
/* SAUCY WOODS CABINET PRO 2.0
   3D KITCHEN VIEWER
   ALPHA 1
*/

let viewer = null;
let threeLoader = null;

async function loadThree(){

  if(!threeLoader){

    threeLoader = (async()=>{

      const base =
        'https://esm.sh/three@0.160.1';

      const THREE = await import(base);

      const {OrbitControls} = await import(
        base + '/examples/jsm/controls/OrbitControls.js'
      );

      return {THREE,OrbitControls};

    })().catch(error=>{
      threeLoader = null;
      throw error;
    });

  }

  return threeLoader;

}

async function open3DViewer(){

  if(!activeProject){
    showProjects();
    return;
  }

  close3DViewer(false);

  showWorkspace(`

    <div class="toolbar">
      <button onclick="close3DViewer()">
        ← Floor Plan
      </button>
      <button onclick="setCameraView('perspective')">
        Perspective
      </button>
      <button onclick="setCameraView('front')">
        Front
      </button>
      <button onclick="setCameraView('top')">
        Top
      </button>
      <button onclick="setCameraView('side')">
        Side
      </button>
      <button onclick="toggleViewerWalls()">
        Toggle Walls
      </button>
      <button onclick="downloadKitchenRender()">
        Save Render
      </button>
    </div>

    <h2>${escapeHTML(activeProject.name)}</h2>

    <div id="threeContainer"
      style="width:100%;height:65vh;min-height:350px;
      background:#ddd;border-radius:12px;
      overflow:hidden;position:relative">

      <p style="padding:20px;color:#333">
        Loading 3D kitchen...
      </p>

    </div>

    <div class="panel">

      <h3>Cabinet Inspection</h3>

      <label>Select cabinet</label>

      <select id="inspectCabinet"
        onchange="updateExplosion()">

        <option value="">Complete Kitchen</option>

        ${activeProject.cabinets
          .filter(c=>!c.appliance)
          .map(c=>`
            <option value="${escapeHTML(c.id)}">
              ${escapeHTML(c.label)} —
              ${escapeHTML(c.name)}
            </option>
          `).join('')}

      </select>

      <label>Exploded View</label>

      <input id="explodeAmount"
        type="range" min="0" max="100" value="0"
        oninput="updateExplosion()">

      <button class="action"
        onclick="focusSelectedCabinet()">
        Focus Selected Cabinet
      </button>

      <p><small>
        Drag to rotate. Pinch or scroll to zoom.
        Use two fingers or right-click to pan.
        Exploded assemblies are conceptual.
      </small></p>

    </div>

  `);

  let container =
    document.getElementById('threeContainer');

  try{

    const {THREE,OrbitControls} =
      await loadThree();

    if(!container.isConnected) return;

    container.innerHTML = '';

    const scene = new THREE.Scene();

    scene.background =
      new THREE.Color('#e8e5df');

    const renderer = new THREE.WebGLRenderer({
      antialias:true,
      preserveDrawingBuffer:true
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio,2)
    );

    renderer.shadowMap.enabled = true;

    renderer.shadowMap.type =
      THREE.PCFSoftShadowMap;

    renderer.toneMapping =
      THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.25;

    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(
      42,1,0.1,10000
    );

    const controls = new OrbitControls(
      camera,renderer.domElement
    );

    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI/2;
    controls.minDistance = 8;

    viewer = {
      THREE,
      scene,
      renderer,
      camera,
      controls,
      container,
      groups:new Map(),
      walls:new THREE.Group(),
      frame:null
    };

    scene.add(viewer.walls);

    addViewerLighting();
    buildViewerRoom();

    activeProject.cabinets.forEach(
      c=>buildViewerCabinet(c)
    );

    setCameraView('perspective');

    function resize(){

      if(!viewer) return;

      let w = container.clientWidth;
      let h = container.clientHeight;

      if(!w || !h) return;

      renderer.setSize(w,h);

      camera.aspect = w/h;
      camera.updateProjectionMatrix();

    }

    viewer.observer =
      new ResizeObserver(resize);

    viewer.observer.observe(container);

    resize();

    function animate(){

      if(!viewer) return;

      if(!container.isConnected){
        close3DViewer(false);
        return;
      }

      viewer.frame =
        requestAnimationFrame(animate);

      controls.update();

      renderer.render(scene,camera);

    }

    animate();

  }catch(error){

    container.textContent =
      'Unable to load 3D viewer: ' +
      error.message;

  }

}

function viewerMaterial(color,metal=0,rough=0.65){

  const T = viewer.THREE;

  return new T.MeshStandardMaterial({
    color,
    metalness:metal,
    roughness:rough
  });

}

function viewerBox(
  group,w,h,d,x,y,z,material,explode=[0,0,0]
){

  if(w<=0 || h<=0 || d<=0) return;

  const T = viewer.THREE;

  const mesh = new T.Mesh(
    new T.BoxGeometry(w,h,d),
    material
  );

  mesh.position.set(x,y,z);

  mesh.castShadow = true;
  mesh.receiveShadow = true;

  mesh.userData.original =
    mesh.position.clone();

  mesh.userData.explode =
    new T.Vector3(...explode);

  group.add(mesh);

  return mesh;

}

function addViewerLighting(){

  const T = viewer.THREE;
  const r = activeProject.room;

  viewer.scene.add(
    new T.HemisphereLight(
      '#ffffff','#a39a8a',2
    )
  );

  const light = new T.DirectionalLight(
    '#fff5e6',3
  );

  light.position.set(
    r.width*0.3,
    r.height*2,
    r.depth*0.8
  );

  light.target.position.set(
    r.width/2,0,r.depth/2
  );

  light.castShadow = true;

  light.shadow.mapSize.set(2048,2048);

  let size = Math.max(
    r.width,r.depth,r.height
  );

  Object.assign(light.shadow.camera,{
    left:-size,
    right:size,
    top:size,
    bottom:-size,
    near:1,
    far:size*6
  });

  light.shadow.normalBias = 0.15;

  viewer.scene.add(light);
  viewer.scene.add(light.target);

}

function buildViewerRoom(){

  const r = activeProject.room;

  const floor = viewerMaterial('#bca78b');
  const wall = viewerMaterial('#eeeae2');
  const glass = viewerMaterial('#a9c9d5');

  viewerBox(
    viewer.scene,
    r.width,1,r.depth,
    r.width/2,-0.5,r.depth/2,
    floor
  );

  const walls = [
    {id:'A',length:r.width},
    {id:'B',length:r.depth},
    {id:'C',length:r.width},
    {id:'D',length:r.depth}
  ];

  walls.forEach(w=>{

    const T = viewer.THREE;
    let group = new T.Group();

    if(w.id==='A'){
      group.position.set(0,0,-0.5);
    }

    if(w.id==='B'){
      group.position.set(r.width+0.5,0,0);
      group.rotation.y = -Math.PI/2;
    }

    if(w.id==='C'){
      group.position.set(
        r.width,0,r.depth+0.5
      );
      group.rotation.y = Math.PI;
    }

    if(w.id==='D'){
      group.position.set(-0.5,0,r.depth);
      group.rotation.y = Math.PI/2;
    }

    let openings = r.openings.filter(
      o=>o.wall===w.id
    );

    let xs = [0,w.length];

    openings.forEach(o=>{
      xs.push(o.offset,o.offset+o.width);
    });

    xs = [...new Set(xs)].sort((a,b)=>a-b);

    for(let i=0;i<xs.length-1;i++){

      let left = xs[i];
      let right = xs[i+1];
      let width = right-left;
      let middle = (left+right)/2;

      let holes = openings.filter(
        o=>middle>=o.offset &&
        middle<o.offset+o.width
      ).sort((a,b)=>a.sill-b.sill);

      let bottom = 0;

      holes.forEach(o=>{

        if(o.sill>bottom){

          viewerBox(
            group,width,o.sill-bottom,1,
            middle,(bottom+o.sill)/2,0,
            wall
          );

        }

        if(o.type==='window'){

          viewerBox(
            group,width,o.height,0.25,
            middle,o.sill+o.height/2,0,
            glass
          );

        }

        bottom = Math.max(
          bottom,o.sill+o.height
        );

      });

      if(bottom<r.height){

        viewerBox(
          group,width,r.height-bottom,1,
          middle,(bottom+r.height)/2,0,
          wall
        );

      }

    }

    // Open front walls for a cutaway view.
    group.visible =
      w.id==='A' || w.id==='D';

    viewer.walls.add(group);

  });

}

function buildViewerCabinet(c){

  const T = viewer.THREE;

  const group = new T.Group();

  let W = c.width;
  let H = c.height;
  let D = c.depth;

  let bounds = getCabinetBounds(c);

  group.position.set(
    bounds.x+bounds.width/2,
    c.elevation,
    bounds.y+bounds.depth/2
  );

  group.rotation.y =
    -(c.rotation||0)*Math.PI/180;

  viewer.scene.add(group);

  viewer.groups.set(c.id,group);

  const finish = viewerMaterial(
    getCabinetColor(c)
  );

  const interior = viewerMaterial('#d4bc96');
  const dark = viewerMaterial('#393630');

  const hardwareColors = {
    brass:'#b69a56',
    black:'#242424',
    nickel:'#b7b9ba',
    chrome:'#d7dadd'
  };

  const hardware = viewerMaterial(
    hardwareColors[c.hardware] || '#b69a56',
    0.75,0.28
  );

  const stone = viewerMaterial('#f2f0e9');

  if(c.appliance){

    buildViewerAppliance(
      group,c,hardware,dark
    );

    return;

  }

  if([
    'floating-shelf',
    'filler',
    'end-panel'
  ].includes(c.type)){

    viewerBox(
      group,W,H,D,0,H/2,0,finish
    );

    return;

  }

  let t = Math.min(
    c.plywoodThickness || 0.75,
    W/4,H/4,D/4
  );

  let toe = Math.min(
    c.toeKickHeight || 0,H/4
  );

  let back = Math.min(
    c.backThickness || 0.25,D/4
  );

  let bodyH = H-toe;
  let bodyY = toe+bodyH/2;

  // Cabinet sides

  viewerBox(
    group,t,bodyH,D,
    -W/2+t/2,bodyY,0,
    finish,[-1,0,0]
  );

  viewerBox(
    group,t,bodyH,D,
    W/2-t/2,bodyY,0,
    finish,[1,0,0]
  );

  // Cabinet bottom

  viewerBox(
    group,W-2*t,t,D-back,
    0,toe+t/2,back/2,
    interior,[0,-0.7,0]
  );

  // Cabinet back

  viewerBox(
    group,W-2*t,bodyH,back,
    0,bodyY,-D/2+back/2,
    interior,[0,0,-1]
  );

  // Cabinet top or stretchers

  if(c.topConstruction==='stretchers'){

    let s = Math.min(4,D/3);

    [-1,1].forEach(sign=>{

      viewerBox(
        group,W-2*t,t,s,
        0,H-t/2,
        sign*(D/2-s/2),
        interior,[0,0.8,sign*0.3]
      );

    });

  }else{

    viewerBox(
      group,W-2*t,t,D-back,
      0,H-t/2,back/2,
      interior,[0,1,0]
    );

  }

  // Adjustable shelves

  for(let i=1;i<=c.shelves;i++){

    let y = toe+
      bodyH*i/(c.shelves+1);

    viewerBox(
      group,W-2*t-0.125,t,
      Math.max(0.1,D-back-0.75),
      0,y,back/2-0.375,
      interior,[0,i*0.12,0.65]
    );

  }

  // Recessed toe kick

  if(toe>0){

    let setback = Math.min(
      c.toeKickSetback || 3,D/2
    );

    viewerBox(
      group,W,toe,D-setback,
      0,toe/2,-setback/2,
      dark,[0,-1,0]
    );

  }

  // Face frame

  if(c.construction==='face'){

    let f = Math.min(
      c.faceFrameWidth || 1.5,
      W/5,bodyH/5
    );

    let ft = c.faceFrameThickness || 0.75;
    let z = D/2-ft/2;

    [-1,1].forEach(sign=>{

      viewerBox(
        group,f,bodyH,ft,
        sign*(W/2-f/2),bodyY,z,
        finish,[sign*0.3,0,0.5]
      );

      viewerBox(
        group,W-2*f,f,ft,
        0,bodyY+sign*(bodyH/2-f/2),z,
        finish,[0,sign*0.3,0.5]
      );

    });

  }

  // Door and drawer arrangement

  let gap = Math.min(
    c.doorGap || 0.125,W/50
  );

  let frontW = W-gap*2;
  let frontH = bodyH-gap*2;

  let drawerZone = c.drawers>0
    ? c.doors>0
      ? Math.min(frontH*0.3,7)
      : frontH
    : 0;

  let doorZone = frontH-drawerZone;

  if(c.drawers>0){

    let dh = drawerZone/c.drawers;

    for(let i=0;i<c.drawers;i++){

      buildViewerFront(
        group,c,
        frontW,dh-gap,
        0,
        H-gap-dh*(i+0.5),
        D/2+0.375,
        finish,hardware,true
      );

    }

  }

  if(c.doors>0){

    let dw = frontW/c.doors;

    for(let i=0;i<c.doors;i++){

      buildViewerFront(
        group,c,
        dw-gap,
        doorZone-gap,
        -frontW/2+dw*(i+0.5),
        toe+gap+doorZone/2,
        D/2+0.375,
        finish,hardware,false,
        i%2===0?1:-1
      );

    }

  }

  // Countertops

  if(
    c.category==='Base Cabinets' ||
    c.category==='Islands'
  ){

    viewerBox(
      group,W,1.5,D+1,
      0,H+0.75,0.5,
      stone,[0,1.5,0]
    );

  }

}

function buildViewerFront(
  group,c,w,h,x,y,z,
  finish,hardware,isDrawer,handleSide=1
){

  if(w<=0 || h<=0) return;

  let explode = [0,0,1.4];

  if(c.doorStyle==='slab'){

    viewerBox(
      group,w,h,0.75,
      x,y,z,finish,explode
    );

  }else{

    let frame = Math.min(
      c.doorStyle==='slim'?1:2.25,
      w/4,h/4
    );

    let centerMaterial = c.glass
      ? viewerMaterial('#9fbfc6',0.1,0.2)
      : finish;

    viewerBox(
      group,w-2*frame,h-2*frame,0.3,
      x,y,z-0.1,
      centerMaterial,explode
    );

    [-1,1].forEach(sign=>{

      viewerBox(
        group,frame,h,0.75,
        x+sign*(w/2-frame/2),
        y,z,finish,explode
      );

      viewerBox(
        group,w-2*frame,frame,0.75,
        x,y+sign*(h/2-frame/2),
        z,finish,explode
      );

    });

  }

  let length = Math.min(
    5,isDrawer?w*0.5:h*0.4
  );

  if(isDrawer){

    viewerBox(
      group,length,0.35,0.65,
      x,y,z+0.85,
      hardware,explode
    );

  }else{

    viewerBox(
      group,0.35,length,0.65,
      x+handleSide*(w/2-Math.min(2,w/4)),
      y,z+0.85,
      hardware,explode
    );

  }

}

function buildViewerAppliance(
  group,c,metal,dark
){

  let W=c.width;
  let H=c.height;
  let D=c.depth;

  let steel = viewerMaterial(
    '#b8bec2',0.65,0.35
  );

  viewerBox(
    group,W,H,D,
    0,H/2,0,steel
  );

  if(c.type==='refrigerator'){

    viewerBox(
      group,0.15,H*0.65,0.2,
      0,H*0.675,D/2+0.15,dark
    );

    viewerBox(
      group,W,0.15,0.2,
      0,H*0.35,D/2+0.15,dark
    );

    [-1,1].forEach(sign=>{

      viewerBox(
        group,0.5,H*0.35,1,
        sign*2,H*0.68,D/2+0.75,metal
      );

    });

  }

  if(c.type==='range'){

    viewerBox(
      group,W-3,H*0.5,0.4,
      0,H*0.38,D/2+0.3,dark
    );

    viewerBox(
      group,W,0.3,D,
      0,H+0.15,0,dark
    );

    viewerBox(
      group,W*0.8,0.6,1,
      0,H*0.7,D/2+0.8,metal
    );

  }

  if(c.type==='dishwasher'){

    viewerBox(
      group,W*0.8,0.6,0.8,
      0,H-3,D/2+0.6,metal
    );

  }

  if(c.type==='microwave'){

    viewerBox(
      group,W*0.7,H*0.7,0.4,
      -W*0.08,H/2,D/2+0.3,dark
    );

  }

}

function setCameraView(view){

  if(!viewer) return;

  let r = activeProject.room;
  let size = Math.max(
    r.width,r.depth,r.height
  );

  let x=r.width/2;
  let z=r.depth/2;
  let y=r.height*0.35;

  viewer.controls.target.set(x,y,z);

  if(view==='top'){

    viewer.camera.position.set(
      x,size*2.1,z+0.01
    );

  }else if(view==='front'){

    viewer.camera.position.set(
      x,y+15,z+size*1.9
    );

  }else if(view==='side'){

    viewer.camera.position.set(
      x+size*1.9,y+15,z
    );

  }else{

    viewer.camera.position.set(
      x+size*1.25,
      y+size*1.1,
      z+size*1.5
    );

  }

  viewer.controls.update();

}

function toggleViewerWalls(){

  if(!viewer) return;

  viewer.walls.visible =
    !viewer.walls.visible;

}

function updateExplosion(){

  if(!viewer) return;

  let id =
    document.getElementById('inspectCabinet').value;

  let amount = Number(
    document.getElementById('explodeAmount').value
  )/100*18;

  viewer.groups.forEach((group,key)=>{

    group.children.forEach(mesh=>{

      if(!mesh.userData.original) return;

      mesh.position.copy(
        mesh.userData.original
      );

      if(key===id){

        mesh.position.addScaledVector(
          mesh.userData.explode,
          amount
        );

      }

    });

  });

}

function focusSelectedCabinet(){

  if(!viewer) return;

  let id =
    document.getElementById('inspectCabinet').value;

  viewer.groups.forEach((group,key)=>{
    group.visible = !id || key===id;
  });

  if(!id){

    setCameraView('perspective');
    return;

  }

  let c = getCabinetById(id);
  let group = viewer.groups.get(id);

  if(!c || !group) return;

  let size = Math.max(
    c.width,c.height,c.depth
  );

  let target = group.position.clone();

  target.y += c.height/2;

  viewer.controls.target.copy(target);

  viewer.camera.position.set(
    target.x+size*1.7,
    target.y+size,
    target.z+size*2
  );

  viewer.controls.update();

}

function downloadKitchenRender(){

  if(!viewer) return;

  viewer.renderer.render(
    viewer.scene,viewer.camera
  );

  viewer.renderer.domElement.toBlob(blob=>{

    if(!blob) return;

    let url = URL.createObjectURL(blob);

    let link = document.createElement('a');

    link.href = url;

    link.download =
      activeProject.name.replace(
        /[^a-z0-9_-]/gi,'_'
      )+'_render.png';

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(()=>{
      URL.revokeObjectURL(url);
    },1000);

  },'image/png');

}

function close3DViewer(returnToDesigner=true){

  if(viewer){

    cancelAnimationFrame(viewer.frame);

    viewer.observer?.disconnect();

    viewer.controls.dispose();

    const materials = new Set();

    viewer.scene.traverse(object=>{

      object.geometry?.dispose();

      if(object.material){

        let list = Array.isArray(object.material)
          ? object.material
          : [object.material];

        list.forEach(m=>materials.add(m));

      }

    });

    materials.forEach(m=>m.dispose());

    viewer.renderer.dispose();

    viewer.renderer.domElement.remove();

    viewer = null;

  }

  if(returnToDesigner){
    openDesigner();
  }

}
/* CONNECT 3D VIEWER TO APPLICATION */

window.open3DViewer = open3DViewer;
window.close3DViewer = close3DViewer;
window.setCameraView = setCameraView;
window.toggleViewerWalls = toggleViewerWalls;
window.updateExplosion = updateExplosion;
window.focusSelectedCabinet = focusSelectedCabinet;
window.downloadKitchenRender = downloadKitchenRender;

// CONNECT ALPHA 7 RENDER STUDIO

window.SWRenderEngine = function(){
  return viewer;
};

/* =========================================
   SAUCY WOODS CABINET PRO 2.0
   ALPHA 10 - CUSTOM 3D GEOMETRY
   ========================================= */

const originalBuildViewerCabinet =
  buildViewerCabinet;

buildViewerCabinet = function(c){

  if(
    !c.isCustom ||
    !Array.isArray(c.compartments) ||
    !c.compartments.length
  ){

    originalBuildViewerCabinet(c);
    return;

  }

  const T = viewer.THREE;

  const group = new T.Group();

  const W = c.width;
  const H = c.height;
  const D = c.depth;

  const bounds = getCabinetBounds(c);

  group.position.set(
    bounds.x+bounds.width/2,
    c.elevation,
    bounds.y+bounds.depth/2
  );

  group.rotation.y =
    -(c.rotation||0)*Math.PI/180;

  viewer.scene.add(group);
  viewer.groups.set(c.id,group);

  const finish = viewerMaterial(
    getCabinetColor(c)
  );

  const interior = viewerMaterial(
    '#d4bc96'
  );

  const dark = viewerMaterial(
    '#393630'
  );

  const hardwareColors = {
    brass:'#b69a56',
    black:'#242424',
    nickel:'#b7b9ba',
    chrome:'#d7dadd'
  };

  const hardware = viewerMaterial(
    hardwareColors[c.hardware] ||
    '#b69a56',
    0.75,0.28
  );

  const toe = Math.max(
    0,Math.min(c.toeKickHeight||0,H-1)
  );

  const bodyH = H-toe;

  const t = Math.min(
    c.plywoodThickness||0.75,
    W/4,bodyH/4,D/4
  );

  const back = Math.min(
    c.backThickness||0.25,D/4
  );

  const gap = Math.min(
    c.doorGap||0.125,W/50
  );

  const bodyY = toe+bodyH/2;

  // CABINET SIDES

  viewerBox(
    group,t,bodyH,D,
    -W/2+t/2,bodyY,0,
    finish,[-1,0,0]
  );

  viewerBox(
    group,t,bodyH,D,
    W/2-t/2,bodyY,0,
    finish,[1,0,0]
  );

  // CABINET BOTTOM

  viewerBox(
    group,W-2*t,t,D-back,
    0,toe+t/2,back/2,
    interior,[0,-0.7,0]
  );

  // CABINET TOP

  viewerBox(
    group,W-2*t,t,D-back,
    0,H-t/2,back/2,
    interior,[0,1,0]
  );

  // CABINET BACK

  viewerBox(
    group,W-2*t,bodyH,back,
    0,bodyY,-D/2+back/2,
    interior,[0,0,-1]
  );

  // TOE KICK

  if(toe>0){

    const setback = Math.min(
      c.toeKickSetback||3,D/2
    );

    viewerBox(
      group,W,toe,D-setback,
      0,toe/2,-setback/2,
      dark,[0,-1,0]
    );

  }

  // FACE FRAME

  const face = c.construction==='face';

  const f = face ? Math.min(
    c.faceFrameWidth??1.5,
    W/5,bodyH/5
  ) : t;

  const ft = c.faceFrameThickness||0.75;

  if(face){

    [-1,1].forEach(sign=>{

      viewerBox(
        group,f,bodyH,ft,
        sign*(W/2-f/2),
        bodyY,D/2-ft/2,
        finish,[sign*0.3,0,0.5]
      );

      viewerBox(
        group,W-2*f,f,ft,
        0,
        bodyY+sign*(bodyH/2-f/2),
        D/2-ft/2,
        finish,[0,sign*0.3,0.5]
      );

    });

  }

  // CUSTOM COMPARTMENTS

  const divisions = new Set();

  function addDivider(p,vertical){

    const edge = vertical ? p.x : p.y;

    if(edge<=0.000001) return;

    const start = vertical ? p.y : p.x;
    const span = vertical ? p.h : p.w;

    const key = [
      vertical?'V':'H',
      edge.toFixed(6),
      start.toFixed(6),
      span.toFixed(6)
    ].join(':');

    if(divisions.has(key)) return;

    divisions.add(key);

    if(vertical){

      const x = -W/2+p.x*W;

      const y =
        H-(p.y+p.h/2)*bodyH;

      viewerBox(
        group,t,p.h*bodyH,D-back,
        x,y,back/2,
        interior,[0.4,0,0.3]
      );

      if(face){

        viewerBox(
          group,f,p.h*bodyH,ft,
          x,y,D/2-ft/2,
          finish,[0,0,0.5]
        );

      }

    }else{

      const x =
        -W/2+(p.x+p.w/2)*W;

      const y = H-p.y*bodyH;

      viewerBox(
        group,p.w*W,t,D-back,
        x,y,back/2,
        interior,[0,0.4,0.3]
      );

      if(face){

        viewerBox(
          group,p.w*W,f,ft,
          x,y,D/2-ft/2,
          finish,[0,0,0.5]
        );

      }

    }

  }

  c.compartments.forEach(p=>{

    addDivider(p,true);
    addDivider(p,false);

  });

  // CUSTOM DOORS, DRAWERS AND SHELVES

  c.compartments.forEach(p=>{

    const pw = p.w*W;
    const ph = p.h*bodyH;

    const x =
      -W/2+(p.x+p.w/2)*W;

    // Convert top-down elevation coordinates
    // into bottom-up Three.js coordinates.

    const y =
      H-(p.y+p.h/2)*bodyH;

    const z = D/2+0.375;

    const frontConfig = {
      ...c,
      glass:p.type==='glass'
    };

    // SINGLE OR GLASS DOOR

    if(
      p.type==='door' ||
      p.type==='glass'
    ){

      buildViewerFront(
        group,frontConfig,
        pw-gap,ph-gap,
        x,y,z,
        finish,hardware,false,1
      );

    }

    // DOUBLE DOORS

    if(p.type==='double'){

      const dw = pw/2;

      [-1,1].forEach(sign=>{

        buildViewerFront(
          group,frontConfig,
          dw-gap,ph-gap,
          x+sign*dw/2,
          y,z,
          finish,hardware,false,
          -sign
        );

      });

    }

    // DRAWER FRONT

    if(p.type==='drawer'){

      buildViewerFront(
        group,frontConfig,
        pw-gap,ph-gap,
        x,y,z,
        finish,hardware,true
      );

    }

    // INTERIOR ADJUSTABLE SHELVES

    const count = Math.max(
      0,Math.min(
        20,Math.floor(Number(p.shelves)||0)
      )
    );

    if(p.type!=='drawer'){

      for(let i=1;i<=count;i++){

        const sy =
          H-p.y*bodyH-
          ph*i/(count+1);

        viewerBox(
          group,
          pw-2*t-0.125,
          t,
          D-back-0.75,
          x,sy,back/2-0.375,
          interior,[0,i*0.12,0.65]
        );

      }

    }

  });

  // COUNTERTOPS FOR BASES AND ISLANDS

  if(
    c.category==='Base Cabinets' ||
    c.category==='Islands'
  ){

    const stone = viewerMaterial(
      '#f2f0e9'
    );

    viewerBox(
      group,W,1.5,D+1,
      0,H+0.75,0.5,
      stone,[0,1.5,0]
    );

  }

};

/* END ALPHA 10 - CUSTOM 3D GEOMETRY */
/* =========================================
   SAUCY WOODS CABINET PRO 2.0
   ALPHA 11.3 - INTERACTIVE 3D INTERIORS
   ========================================= */

const SW113BuildCabinet = buildViewerCabinet;
const SW113BuildFront = buildViewerFront;
const SW113OpenViewer = open3DViewer;
const SW113Explosion = updateExplosion;

let sw113BuildingCustom = false;

/* INTERACTIVE DOOR AND DRAWER GROUPS */

buildViewerFront = function(
  group,c,w,h,x,y,z,
  finish,hardware,isDrawer,handleSide=1
){

  if(!sw113BuildingCustom || w<=0 || h<=0){

    return SW113BuildFront(
      group,c,w,h,x,y,z,
      finish,hardware,isDrawer,handleSide
    );

  }

  const T = viewer.THREE;
  const moving = new T.Group();

  const hingeX = isDrawer
    ? x
    : x-handleSide*w/2;

  moving.position.set(hingeX,y,z);

  SW113BuildFront(
    moving,c,w,h,
    x-hingeX,0,0,
    finish,hardware,isDrawer,handleSide
  );

  moving.userData.sw113Type =
    isDrawer ? 'drawer' : 'door';

  moving.userData.sw113Direction =
    handleSide;

  moving.userData.sw113Travel =
    Math.max(0,c.depth-4);

  moving.userData.original =
    moving.position.clone();

  moving.userData.explode =
    new T.Vector3(0,0,1.4);

  group.add(moving);

  if(isDrawer){

    const mat = viewerMaterial('#d4bc96');

    const bw = w-2.5;
    const bh = Math.max(0.5,h-1.5);
    const bd = Math.max(1,c.depth-3);
    const dt = 0.4375;

    if(bw>2*dt){

      viewerBox(
        moving,bw,0.25,bd,
        0,-bh/2,-bd/2-0.375,
        mat
      );

      [-1,1].forEach(sign=>{

        viewerBox(
          moving,dt,bh,bd,
          sign*(bw/2-dt/2),
          0,-bd/2-0.375,
          mat
        );

      });

      viewerBox(
        moving,bw-2*dt,bh,dt,
        0,0,-bd-0.375+dt/2,
        mat
      );

    }

  }

};

/* CUSTOM INTERIOR ACCESSORIES */

buildViewerCabinet = function(c){

  const custom =
    c.isCustom &&
    Array.isArray(c.compartments) &&
    c.compartments.length>0;

  sw113BuildingCustom = custom;

  try{

    SW113BuildCabinet(c);

  }finally{

    sw113BuildingCustom = false;

  }

  if(!custom) return;

  const T = viewer.THREE;
  const group = viewer.groups.get(c.id);

  if(!group) return;

  const W = Number(c.width);
  const H = Number(c.height);
  const D = Number(c.depth);

  const toe = Math.max(
    0,Math.min(c.toeKickHeight||0,H-1)
  );

  const bodyH = H-toe;

  const t = Number(
    c.plywoodThickness||0.75
  );

  const f = c.construction==='face'
    ? Number(c.faceFrameWidth||1.5)
    : t;

  const wood = viewerMaterial('#d4bc96');

  const metal = viewerMaterial(
    '#b9bdc0',0.8,0.25
  );

  c.compartments.forEach(p=>{

    if(p.type==='drawer') return;

    const a = p.interior || {};

    const pw = p.w*W;
    const ph = p.h*bodyH;

    const x =
      -W/2+(p.x+p.w/2)*W;

    const top =
      H-p.y*bodyH;

    const bottom = top-ph;

    const clearW = pw-2*f;

    if(clearW<=1 || ph<=2) return;

    /* COAT ROD */

    if(a.coatRod){

      const offset = Math.max(
        1,Math.min(
          ph-1,
          Number(a.rodOffset)||4
        )
      );

      const rod = new T.Mesh(

        new T.CylinderGeometry(
          0.625,0.625,clearW,24
        ),

        metal

      );

      rod.rotation.z = Math.PI/2;

      rod.position.set(
        x,top-offset,0
      );

      rod.castShadow = true;

      rod.userData.original =
        rod.position.clone();

      rod.userData.explode =
        new T.Vector3(0,0.5,0.5);

      group.add(rod);

      [-1,1].forEach(sign=>{

        viewerBox(
          group,0.5,2,2,
          x+sign*clearW/2,
          top-offset,0,
          metal
        );

      });

    }

    /* CONCEALED PULLOUT DRAWERS */

    const count = Math.max(
      0,Math.min(
        20,Math.floor(
          Number(a.pullouts)||0
        )
      )
    );

    if(!count) return;

    const bw = clearW-1.5;
    const bd = Math.max(1,D-4);
    const dt = 0.4375;

    const bh = Math.min(
      Number(a.pulloutHeight)||6,
      (ph-2)/(count*1.5)
    );

    if(bw<=2*dt || bh<=0) return;

    for(let i=0;i<count;i++){

      const tray = new T.Group();

      tray.position.set(
        x,
        bottom+f+bh/2+i*bh*1.5,
        D/2-2
      );

      viewerBox(
        tray,bw,0.25,bd,
        0,-bh/2,-bd/2,
        wood
      );

      [-1,1].forEach(sign=>{

        viewerBox(
          tray,dt,bh,bd,
          sign*(bw/2-dt/2),
          0,-bd/2,
          wood
        );

      });

      viewerBox(
        tray,bw-2*dt,bh,dt,
        0,0,-dt/2,
        wood
      );

      viewerBox(
        tray,bw-2*dt,bh,dt,
        0,0,-bd+dt/2,
        wood
      );

      tray.userData.sw113Type =
        'pullout';

      tray.userData.sw113Travel =
        bd*0.85;

      tray.userData.original =
        tray.position.clone();

      tray.userData.explode =
        new T.Vector3(0,0,1.2);

      group.add(tray);

    }

  });

};

/* INTERACTIVE CONTROLS */

function sw113Apply(){

  if(!viewer) return;

  const id = document.getElementById(
    'inspectCabinet'
  )?.value;

  const doors = Number(
    document.getElementById(
      'sw113Doors'
    )?.value||0
  )/100;

  const drawers = Number(
    document.getElementById(
      'sw113Drawers'
    )?.value||0
  )/100;

  const pullouts = Number(
    document.getElementById(
      'sw113Pullouts'
    )?.value||0
  )/100;

  viewer.groups.forEach((group,key)=>{

    const selected = !id || id===key;

    group.children.forEach(part=>{

      const data = part.userData;

      if(!data.sw113Type) return;

      if(data.sw113Type==='door'){

        part.rotation.y = selected
          ? -data.sw113Direction*
            doors*Math.PI*0.58
          : 0;

      }

      if(
        data.sw113Type==='drawer' ||
        data.sw113Type==='pullout'
      ){

        const amount =
          data.sw113Type==='drawer'
            ? drawers : pullouts;

        part.position.z += selected
          ? amount*data.sw113Travel
          : 0;

      }

    });

  });

}

/* PRESERVE EXPLODED VIEW */

updateExplosion = function(){

  SW113Explosion();
  sw113Apply();

};

window.updateExplosion = updateExplosion;

/* RESET ALL INTERIOR CONTROLS */

window.sw113Reset = function(){

  [
    'sw113Doors',
    'sw113Drawers',
    'sw113Pullouts'
  ].forEach(id=>{

    const input =
      document.getElementById(id);

    if(input) input.value = 0;

  });

  updateExplosion();

};

/* ADD CONTROLS TO 3D VIEWER */

open3DViewer = async function(){

  await SW113OpenViewer();

  if(!viewer) return;

  const select = document.getElementById(
    'inspectCabinet'
  );

  if(!select) return;

  const panel = select.closest('.panel');

  if(!panel) return;

  if(document.getElementById(
    'sw113InteriorControls'
  )) return;

  const section =
    document.createElement('div');

  section.id = 'sw113InteriorControls';

  section.innerHTML = `

    <h3>Interactive Cabinet Interiors</h3>

    <p>
      Select a custom cabinet above,
      then adjust its moving components.
    </p>

    <label>Open Cabinet Doors</label>

    <input
      id="sw113Doors"
      type="range"
      min="0"
      max="100"
      value="0"
      oninput="updateExplosion()"
    >

    <label>Extend Exterior Drawers</label>

    <input
      id="sw113Drawers"
      type="range"
      min="0"
      max="100"
      value="0"
      oninput="updateExplosion()"
    >

    <label>Extend Concealed Pullouts</label>

    <input
      id="sw113Pullouts"
      type="range"
      min="0"
      max="100"
      value="0"
      oninput="updateExplosion()"
    >

    <button
      class="action"
      onclick="sw113Reset()"
    >
      Close All Doors and Drawers
    </button>

    <p><small>
      Custom cabinet visualization.
      Hardware clearances and movement
      are conceptual.
    </small></p>

  `;

  panel.appendChild(section);

};

window.open3DViewer = open3DViewer;

/* END ALPHA 11.3 */
