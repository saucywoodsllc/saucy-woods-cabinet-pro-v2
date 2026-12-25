
/* SAUCY WOODS CABINET PRO 2.0
   PARAMETRIC CABINET LIBRARY
   ALPHA 1
*/

const CABINET_FINISHES = {
  oak:    {name:'White Oak', color:'#c5a77c'},
  walnut: {name:'Walnut', color:'#65432e'},
  maple:  {name:'Maple', color:'#dfc49b'},
  cherry: {name:'Cherry', color:'#a56846'},
  white:  {name:'Pure White', color:'#f5f4ef'},
  cream:  {name:'Warm Cream', color:'#e5dcc8'},
  olive:  {name:'Olive Green', color:'#747b59'},
  navy:   {name:'Navy Blue', color:'#283b50'},
  black:  {name:'Matte Black', color:'#292929'}
};

const CABINET_LIBRARY = [

  {
    type:'base',
    name:'Single Door Base',
    category:'Base Cabinets',
    width:18,
    height:34.5,
    depth:24,
    elevation:0,
    doors:1,
    drawers:0,
    shelves:1
  },

  {
    type:'double-base',
    name:'Double Door Base',
    category:'Base Cabinets',
    width:36,
    height:34.5,
    depth:24,
    elevation:0,
    doors:2,
    drawers:0,
    shelves:1
  },

  {
    type:'drawer-door',
    name:'Drawer & Door Base',
    category:'Base Cabinets',
    width:24,
    height:34.5,
    depth:24,
    elevation:0,
    doors:1,
    drawers:1,
    shelves:1
  },

  {
    type:'drawer-stack',
    name:'Three Drawer Base',
    category:'Base Cabinets',
    width:30,
    height:34.5,
    depth:24,
    elevation:0,
    doors:0,
    drawers:3,
    shelves:0
  },

  {
    type:'four-drawer',
    name:'Four Drawer Base',
    category:'Base Cabinets',
    width:24,
    height:34.5,
    depth:24,
    elevation:0,
    doors:0,
    drawers:4,
    shelves:0
  },

  {
    type:'sink',
    name:'Sink Base',
    category:'Base Cabinets',
    width:36,
    height:34.5,
    depth:24,
    elevation:0,
    doors:2,
    drawers:0,
    shelves:0
  },

  {
    type:'trash',
    name:'Trash Pull-Out',
    category:'Base Cabinets',
    width:18,
    height:34.5,
    depth:24,
    elevation:0,
    doors:1,
    drawers:0,
    shelves:0
  },

  {
    type:'blind-corner',
    name:'Blind Corner Base',
    category:'Base Cabinets',
    width:48,
    height:34.5,
    depth:24,
    elevation:0,
    doors:1,
    drawers:0,
    shelves:1
  },

  {
    type:'upper',
    name:'Single Door Upper',
    category:'Wall Cabinets',
    width:18,
    height:30,
    depth:12,
    elevation:54,
    doors:1,
    drawers:0,
    shelves:2
  },

  {
    type:'double-upper',
    name:'Double Door Upper',
    category:'Wall Cabinets',
    width:36,
    height:30,
    depth:12,
    elevation:54,
    doors:2,
    drawers:0,
    shelves:2
  },

  {
    type:'glass-upper',
    name:'Glass Door Upper',
    category:'Wall Cabinets',
    width:30,
    height:36,
    depth:12,
    elevation:54,
    doors:2,
    drawers:0,
    shelves:2,
    glass:true
  },

  {
    type:'open-upper',
    name:'Open Shelving Cabinet',
    category:'Wall Cabinets',
    width:30,
    height:36,
    depth:12,
    elevation:54,
    doors:0,
    drawers:0,
    shelves:3
  },

  {
    type:'fridge-upper',
    name:'Refrigerator Upper',
    category:'Wall Cabinets',
    width:36,
    height:18,
    depth:24,
    elevation:72,
    doors:2,
    drawers:0,
    shelves:0
  },

  {
    type:'pantry',
    name:'Tall Pantry',
    category:'Tall Cabinets',
    width:24,
    height:90,
    depth:24,
    elevation:0,
    doors:2,
    drawers:0,
    shelves:5
  },

  {
    type:'oven-tall',
    name:'Oven Tower Placeholder',
    category:'Tall Cabinets',
    width:30,
    height:90,
    depth:24,
    elevation:0,
    doors:2,
    drawers:1,
    shelves:1
  },

  {
    type:'bookcase',
    name:'Tall Open Bookcase',
    category:'Tall Cabinets',
    width:36,
    height:84,
    depth:16,
    elevation:0,
    doors:0,
    drawers:0,
    shelves:5
  },

  {
    type:'island',
    name:'Island Cabinet',
    category:'Islands',
    width:36,
    height:34.5,
    depth:24,
    elevation:0,
    doors:2,
    drawers:1,
    shelves:1
  },

  {
    type:'floating-shelf',
    name:'Floating Shelf',
    category:'Shelving & Trim',
    width:36,
    height:2,
    depth:10,
    elevation:60,
    doors:0,
    drawers:0,
    shelves:0
  },

  {
    type:'filler',
    name:'Cabinet Filler',
    category:'Shelving & Trim',
    width:3,
    height:34.5,
    depth:0.75,
    elevation:0,
    doors:0,
    drawers:0,
    shelves:0
  },

  {
    type:'end-panel',
    name:'Finished End Panel',
    category:'Shelving & Trim',
    width:0.75,
    height:34.5,
    depth:24,
    elevation:0,
    doors:0,
    drawers:0,
    shelves:0
  },

  {
    type:'refrigerator',
    name:'Refrigerator',
    category:'Appliances',
    width:36,
    height:72,
    depth:30,
    elevation:0,
    appliance:true,
    doors:0,
    drawers:0,
    shelves:0
  },

  {
    type:'range',
    name:'Range',
    category:'Appliances',
    width:30,
    height:36,
    depth:25,
    elevation:0,
    appliance:true,
    doors:0,
    drawers:0,
    shelves:0
  },

  {
    type:'dishwasher',
    name:'Dishwasher',
    category:'Appliances',
    width:24,
    height:34.5,
    depth:24,
    elevation:0,
    appliance:true,
    doors:0,
    drawers:0,
    shelves:0
  },

  {
    type:'hood',
    name:'Range Hood',
    category:'Appliances',
    width:36,
    height:24,
    depth:20,
    elevation:66,
    appliance:true,
    doors:0,
    drawers:0,
    shelves:0
  },

  {
    type:'microwave',
    name:'Microwave',
    category:'Appliances',
    width:30,
    height:17,
    depth:16,
    elevation:54,
    appliance:true,
    doors:0,
    drawers:0,
    shelves:0
  }

];

function getCabinetPreset(type){

  return CABINET_LIBRARY.find(
    item => item.type === type
  );

}

function getCabinetColor(cabinet){

  if(cabinet.appliance){
    return '#a5aaad';
  }

  return CABINET_FINISHES[cabinet.finish]?.color
    || '#c5a77c';

}

function getCabinetBounds(cabinet){

  let rotation =
    ((cabinet.rotation || 0)%360+360)%360;

  let sideways =
    rotation === 90 || rotation === 270;

  return {
    x: cabinet.x,
    y: cabinet.y,
    width: sideways ?
      cabinet.depth : cabinet.width,
    depth: sideways ?
      cabinet.width : cabinet.depth
  };

}

function createCabinet(type){

  if(!activeProject){
    alert('Create a project first.');
    return null;
  }

  let preset = getCabinetPreset(type);

  if(!preset) return null;

  let settings = activeProject.settings;

  let prefix = preset.appliance ? 'A' :
    preset.category === 'Wall Cabinets' ? 'U' :
    preset.category === 'Tall Cabinets' ? 'T' :
    preset.category === 'Islands' ? 'I' : 'B';

  let number = 1;

  while(activeProject.cabinets.some(
    c => c.label === prefix +
      String(number).padStart(2,'0')
  )){
    number++;
  }

  let cabinet = {

    ...preset,

    id: newId(),

    label: prefix +
      String(number).padStart(2,'0'),

    x:0,
    y:0,
    rotation:0,

    finish: settings.finish || 'oak',
    doorStyle: settings.doorStyle || 'shaker',
    hardware: settings.hardware || 'brass',

    construction:
      settings.construction || 'face',

    plywoodThickness:
      settings.plywoodThickness ?? 0.75,

    backThickness:
      settings.backThickness ?? 0.25,

    backRecess:
      settings.backRecess ?? 0.5,

    backDado:
      settings.backDado ?? 0.25,

    bottomDado:
      settings.bottomDado ?? 0.25,

    faceFrameWidth:
      settings.faceFrameWidth ?? 1.5,

    faceFrameThickness:
      settings.faceFrameThickness ?? 0.75,

    overlay:
      settings.overlay ?? 0.75,

    doorGap:
      settings.doorGap ?? 0.125,

    toeKickHeight:
      preset.elevation > 0 ||
      preset.appliance ||
      preset.category === 'Shelving & Trim'
      ? 0 : settings.toeKickHeight ?? 4,

    toeKickSetback:
      settings.toeKickSetback ?? 3,

    backConstruction:'dado',

    topConstruction:
      preset.category === 'Base Cabinets' ||
      preset.category === 'Islands'
      ? 'stretchers' : 'solid',

    finishedLeft:false,
    finishedRight:false,
    finishedBack:false,

    notes:''

  };

  return cabinet;

}

function cabinetsOverlap(a,b){

  let A = getCabinetBounds(a);
  let B = getCabinetBounds(b);

  let verticalOverlap =
    a.elevation < b.elevation + b.height &&
    a.elevation + a.height > b.elevation;

  if(!verticalOverlap) return false;

  return (
    A.x < B.x + B.width &&
    A.x + A.width > B.x &&
    A.y < B.y + B.depth &&
    A.y + A.depth > B.y
  );

}

function findCabinetPlacement(cabinet){

  let room = activeProject.room;

  if(
    cabinet.width > room.width ||
    cabinet.depth > room.depth ||
    cabinet.height + cabinet.elevation > room.height
  ){
    return false;
  }

  let positions = [{x:0,y:0}];

  activeProject.cabinets.forEach(existing=>{

    let bounds = getCabinetBounds(existing);

    positions.push({
      x:bounds.x+bounds.width,
      y:bounds.y
    });

    positions.push({
      x:bounds.x,
      y:bounds.y+bounds.depth
    });

  });

  for(let position of positions){

    cabinet.x = position.x;
    cabinet.y = position.y;

    let bounds = getCabinetBounds(cabinet);

    if(
      bounds.x >= 0 &&
      bounds.y >= 0 &&
      bounds.x+bounds.width <= room.width &&
      bounds.y+bounds.depth <= room.depth &&
      !activeProject.cabinets.some(
        existing => cabinetsOverlap(
          cabinet,existing
        )
      )
    ){
      return true;
    }

  }

  return false;

}

function addCabinet(type){

  let cabinet = createCabinet(type);

  if(!cabinet) return;

  if(!findCabinetPlacement(cabinet)){
    alert(
      'No automatic placement found. ' +
      'Move existing cabinets or adjust the room.'
    );
    return;
  }

  activeProject.cabinets.push(cabinet);

  saveProject(false);

  if(typeof openDesigner === 'function'){
    openDesigner(cabinet.id);
  }

}

function getCabinetById(id){

  return activeProject?.cabinets.find(
    cabinet => cabinet.id === id
  );

}

function removeCabinet(id){

  if(!activeProject) return;

  if(!confirm('Remove this cabinet?')) return;

  activeProject.cabinets =
    activeProject.cabinets.filter(
      cabinet => cabinet.id !== id
    );

  saveProject(false);

  openDesigner();

}

function rotateCabinet(id){

  let cabinet = getCabinetById(id);

  if(!cabinet) return;

  let previous = cabinet.rotation;

  cabinet.rotation =
    ((cabinet.rotation || 0)+90)%360;

  let bounds = getCabinetBounds(cabinet);

  if(
    bounds.x+bounds.width >
      activeProject.room.width ||
    bounds.y+bounds.depth >
      activeProject.room.depth ||
    activeProject.cabinets.some(
      other => other.id !== id &&
        cabinetsOverlap(cabinet,other)
    )
  ){
    cabinet.rotation = previous;
    alert('Not enough clearance to rotate.');
    return;
  }

  saveProject(false);
  openDesigner(id);

}

function cabinetLibraryHTML(){

  let categories = [
    ...new Set(
      CABINET_LIBRARY.map(c=>c.category)
    )
  ];

  return categories.map(category=>`

    <h3>${escapeHTML(category)}</h3>

    ${CABINET_LIBRARY.filter(
      c=>c.category===category
    ).map(c=>`

      <button onclick="addCabinet('${c.type}')">

        ${escapeHTML(c.name)}

        <br>

        <small>
          ${formatMeasurement(c.width)}
          ×
          ${formatMeasurement(c.height)}
          ×
          ${formatMeasurement(c.depth)}
        </small>

      </button>

    `).join('')}

  `).join('');

}

function openCabinetLibrary(){

  if(!activeProject){

    alert(
      'Create or open a project before adding cabinets.'
    );

    showProjects();
    return;

  }

  showWorkspace(`

    <div class="toolbar">

      <button onclick="showHome()">
        ← Home
      </button>

      <button onclick="openDesigner()">
        Return to Designer
      </button>

    </div>

    <h2>Cabinet Library</h2>

    <small>
      Select a cabinet to add it to your project.
      All dimensions are adjustable in the designer.
    </small>

    <div class="sidebar"
      style="max-width:650px;margin-top:15px">

      ${cabinetLibraryHTML()}

    </div>

  `);

}
