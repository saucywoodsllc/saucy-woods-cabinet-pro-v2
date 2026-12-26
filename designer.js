
/* SAUCY WOODS CABINET PRO 2.0
   INTERACTIVE ROOM DESIGNER
   ALPHA 1
*/

let selectedCabinetId = null;
let designerZoom = 1;
let designerLayer = 'all';
let dragState = null;

function openDesigner(id = null){

  if(!activeProject){
    showProjects();
    return;
  }

  selectedCabinetId = id;
  dragState = null;

  showWorkspace(`

    <div class="toolbar">
      <button onclick="showHome()">Home</button>
      <button onclick="showProjects()">Projects</button>
      <button class="primary"
        onclick="saveProject()">Save</button>
      <button onclick="exportProject()">Export</button>
      <button onclick="editRoom()">Room Settings</button>
      <button onclick="open3DViewer()">3D View</button>
      <button onclick="toggleDesignerFullscreen()">
        Full Screen
      </button>
    </div>

    <h2>${escapeHTML(activeProject.name)}</h2>

    <div class="toolbar">
      <button onclick="changeDesignerZoom(-0.2)">
        − Zoom
      </button>

      <button onclick="changeDesignerZoom(0.2)">
        + Zoom
      </button>

      <button onclick="resetDesignerZoom()">
        Fit Room
      </button>

      <select id="designerLayer"
        style="width:auto"
        onchange="changeDesignerLayer(this.value)">
        <option value="all">All Cabinets</option>
        <option value="base">Floor Cabinets</option>
        <option value="upper">Wall Cabinets</option>
      </select>

      <select id="snapSetting"
        style="width:auto"
        onchange="changeDesignerSnap(this.value)">
        <option value="0.0625">Snap 1/16"</option>
        <option value="0.25">Snap 1/4"</option>
        <option value="0.5">Snap 1/2"</option>
        <option value="1">Snap 1"</option>
      </select>
    </div>

    <div class="designer-shell">

      <aside class="sidebar">
        <h2>Cabinet Library</h2>
        <small>Select a cabinet to add it.</small>
        ${cabinetLibraryHTML()}
      </aside>

      <div class="drawing-area" id="floorPlanArea">
        <svg id="floorPlan"
          xmlns="http://www.w3.org/2000/svg">
        </svg>
      </div>

      <aside class="properties-panel"
        id="cabinetProperties">
      </aside>

    </div>

    <div class="toolbar" style="margin-top:12px">
      <small id="designerStatus"></small>
    </div>

  `);

  document.getElementById('designerLayer')
    .value = designerLayer;

  document.getElementById('snapSetting')
    .value = String(
      activeProject.settings.snap || 0.0625
    );

  renderFloorPlan();
  renderCabinetProperties();
  bindFloorPlanEvents();

}

function cabinetVisible(c){

  if(designerLayer === 'base'){
    return c.elevation === 0;
  }

  if(designerLayer === 'upper'){
    return c.elevation > 0;
  }

  return true;
}

function renderFloorPlan(){

  let svg = document.getElementById('floorPlan');

  if(!svg || !activeProject) return;

  let room = activeProject.room;
  let W = room.width;
  let D = room.depth;

  let vw = (W+50)/designerZoom;
  let vh = (D+50)/designerZoom;

  svg.setAttribute(
    'viewBox',
    `${(W-vw)/2} ${(D-vh)/2} ${vw} ${vh}`
  );

  svg.setAttribute(
    'preserveAspectRatio',
    'xMidYMid meet'
  );

  svg.style.minHeight = '500px';

  let font = Math.max(
    2,
    Math.min(W,D)/65
  );

  let drawings = activeProject.cabinets
    .filter(cabinetVisible)
    .slice()
    .sort((a,b)=>a.elevation-b.elevation)
    .map(c=>{

      let b = getCabinetBounds(c);
      let selected = c.id === selectedCabinetId;
      let color = getCabinetColor(c);
      let upper = c.elevation > 0;

      let front = '';

      if(c.rotation===90){
        front = `M${b.x} ${b.y}
          V${b.y+b.depth}`;
      }else if(c.rotation===180){
        front = `M${b.x} ${b.y}
          H${b.x+b.width}`;
      }else if(c.rotation===270){
        front = `M${b.x+b.width} ${b.y}
          V${b.y+b.depth}`;
      }else{
        front = `M${b.x} ${b.y+b.depth}
          H${b.x+b.width}`;
      }

      let cx = b.x+b.width/2;
      let cy = b.y+b.depth/2;

      return `
        <g data-cabinet-id="${escapeHTML(c.id)}"
          style="cursor:grab">

          <rect
            x="${b.x}"
            y="${b.y}"
            width="${b.width}"
            height="${b.depth}"
            fill="${color}"
            fill-opacity="${upper?0.65:1}"
            stroke="${selected?'#d18b20':'#594c3b'}"
            stroke-width="${selected?1.5:0.6}"
            stroke-dasharray="${upper?'2 1':'none'}"
          />

          <path d="${front}"
            fill="none"
            stroke="#493728"
            stroke-width="1.5"
          />

          <text
            x="${cx}"
            y="${cy-1}"
            font-size="${font}"
            fill="#222"
            font-weight="bold"
            text-anchor="middle"
            pointer-events="none">
            ${escapeHTML(c.label)}
          </text>

          <text
            x="${cx}"
            y="${cy+font}"
            font-size="${font*0.8}"
            fill="#222"
            text-anchor="middle"
            pointer-events="none">
            ${escapeHTML(formatMeasurement(c.width))}
          </text>

        </g>
      `;

    }).join('');

  let openings = room.openings.map(o=>{

    let color = o.type==='window' ?
      '#6ea8c2' : '#a77b4e';

    let x1,y1,x2,y2;

    if(o.wall==='A'){
      x1=o.offset;
      y1=0;
      x2=o.offset+o.width;
      y2=0;
    }else if(o.wall==='B'){
      x1=W;
      y1=o.offset;
      x2=W;
      y2=o.offset+o.width;
    }else if(o.wall==='C'){
      x1=W-o.offset;
      y1=D;
      x2=W-o.offset-o.width;
      y2=D;
    }else{
      x1=0;
      y1=D-o.offset;
      x2=0;
      y2=D-o.offset-o.width;
    }

    return `
      <line
        x1="${x1}" y1="${y1}"
        x2="${x2}" y2="${y2}"
        stroke="#f2efe8"
        stroke-width="5"
      />

      <line
        x1="${x1}" y1="${y1}"
        x2="${x2}" y2="${y2}"
        stroke="${color}"
        stroke-width="2"
      />

      <text
        x="${(x1+x2)/2}"
        y="${(y1+y2)/2-3}"
        font-size="${font}"
        fill="#333"
        text-anchor="middle">
        ${o.type==='window'?'WINDOW':'DOOR'}
      </text>
    `;

  }).join('');

  svg.innerHTML = `

    <defs>
      <pattern id="roomGrid"
        width="12" height="12"
        patternUnits="userSpaceOnUse">

        <path d="M12 0 H0 V12"
          fill="none"
          stroke="#d3cfc5"
          stroke-width="0.35"
        />

      </pattern>
    </defs>

    <rect
      x="0" y="0"
      width="${W}"
      height="${D}"
      fill="#faf8f3"
    />

    <rect
      x="0" y="0"
      width="${W}"
      height="${D}"
      fill="url(#roomGrid)"
      stroke="#444"
      stroke-width="2.5"
    />

    <g stroke="#666" stroke-width="0.5"
      fill="none">

      <path d="
        M0 -12 H${W}
        M0 -15 V-9
        M${W} -15 V-9
      "/>

      <path d="
        M-12 0 V${D}
        M-15 0 H-9
        M-15 ${D} H-9
      "/>

    </g>

    <g fill="#444"
      font-size="${font*1.3}"
      text-anchor="middle">

      <text x="${W/2}" y="-15">
        WALL A — ${formatMeasurement(W)}
      </text>

      <text
        transform="translate(-16 ${D/2})
        rotate(-90)">
        WALL D — ${formatMeasurement(D)}
      </text>

      <text x="${W/2}" y="${D+10}">
        WALL C
      </text>

      <text
        transform="translate(${W+10} ${D/2})
        rotate(90)">
        WALL B
      </text>

    </g>

    ${openings}
    ${drawings}

  `;

  let status =
    document.getElementById('designerStatus');

  if(status){

    let count = activeProject.cabinets.length;

    status.textContent =
      count + ' cabinet(s) | Room: ' +
      formatMeasurement(W) + ' × ' +
      formatMeasurement(D) + ' | Ceiling: ' +
      formatMeasurement(room.height) +
      ' | Zoom: ' +
      Math.round(designerZoom*100) + '%';

  }
}

function svgPoint(event){

  let svg = document.getElementById('floorPlan');
  let point = svg.createSVGPoint();

  point.x = event.clientX;
  point.y = event.clientY;

  return point.matrixTransform(
    svg.getScreenCTM().inverse()
  );
}

function bindFloorPlanEvents(){

  let svg = document.getElementById('floorPlan');

  svg.addEventListener('pointerdown',event=>{

    if(event.button!==0) return;

    let target = event.target.closest(
      '[data-cabinet-id]'
    );

    if(!target){

      selectedCabinetId = null;
      renderFloorPlan();
      renderCabinetProperties();
      return;

    }

    let cabinet = getCabinetById(
      target.dataset.cabinetId
    );

    if(!cabinet) return;

    event.preventDefault();

    selectedCabinetId = cabinet.id;

    let p = svgPoint(event);

    dragState = {
      id:cabinet.id,
      startX:cabinet.x,
      startY:cabinet.y,
      offsetX:p.x-cabinet.x,
      offsetY:p.y-cabinet.y
    };

    svg.setPointerCapture(event.pointerId);

    renderFloorPlan();
    renderCabinetProperties();

  });

  svg.addEventListener('pointermove',event=>{

    if(!dragState) return;

    let cabinet = getCabinetById(dragState.id);

    if(!cabinet) return;

    let p = svgPoint(event);
    let snap = activeProject.settings.snap || 0.0625;

    let bounds = getCabinetBounds(cabinet);
    let room = activeProject.room;

    let x = Math.round(
      (p.x-dragState.offsetX)/snap
    )*snap;

    let y = Math.round(
      (p.y-dragState.offsetY)/snap
    )*snap;

    x = Math.max(
      0,Math.min(room.width-bounds.width,x)
    );

    y = Math.max(
      0,Math.min(room.depth-bounds.depth,y)
    );

    let candidate = {...cabinet,x,y};

    if(activeProject.cabinets.some(
      other=>other.id!==cabinet.id &&
      cabinetsOverlap(candidate,other)
    )){
      return;
    }

    cabinet.x = x;
    cabinet.y = y;

    renderFloorPlan();

  });

  function finishDrag(){

    if(!dragState) return;

    dragState = null;
    saveProject(false);
    renderCabinetProperties();

  }

  svg.addEventListener('pointerup',finishDrag);
  svg.addEventListener('pointercancel',finishDrag);
  svg.addEventListener('lostpointercapture',finishDrag);

}

function propertyField(id,label,value){

  return `
    <label for="${id}">${label}</label>
    <input id="${id}"
      value="${escapeHTML(value)}">
  `;

}

function renderCabinetProperties(){

  let panel =
    document.getElementById('cabinetProperties');

  if(!panel) return;

  let c = getCabinetById(selectedCabinetId);

  if(!c){

    panel.innerHTML = `
      <h2>Properties</h2>
      <p>Select a cabinet in the floor plan.</p>
      <small>
        Drag cabinets to move them.
        Use the properties panel for exact dimensions.
      </small>
    `;

    return;
  }

  let finishes = Object.entries(
    CABINET_FINISHES
  ).map(([key,value])=>`

    <option value="${key}"
      ${c.finish===key?'selected':''}>
      ${value.name}
    </option>

  `).join('');

  panel.innerHTML = `

    <h2>${escapeHTML(c.label)}</h2>

    <small>${escapeHTML(c.name)}</small>

    ${propertyField('propLabel','Cabinet ID',c.label)}

    ${propertyField(
      'propWidth','Overall Width',
      formatMeasurement(c.width)
    )}

    ${propertyField(
      'propHeight','Overall Height',
      formatMeasurement(c.height)
    )}

    ${propertyField(
      'propDepth','Overall Depth',
      formatMeasurement(c.depth)
    )}

    ${propertyField(
      'propElevation','Height Above Floor',
      formatMeasurement(c.elevation)
    )}

    <h3>Position</h3>

    ${propertyField(
      'propX','X Position',
      formatMeasurement(c.x)
    )}

    ${propertyField(
      'propY','Y Position',
      formatMeasurement(c.y)
    )}

    <label>Rotation</label>

    <select id="propRotation">

      ${[0,90,180,270].map(r=>`
        <option value="${r}"
          ${c.rotation===r?'selected':''}>
          ${r}°
        </option>
      `).join('')}

    </select>

    <h3>Configuration</h3>

    ${propertyField(
      'propDoors','Number of Doors',c.doors
    )}

    ${propertyField(
      'propDrawers','Number of Drawers',c.drawers
    )}

    ${propertyField(
      'propShelves','Number of Shelves',c.shelves
    )}

    <label>Finish</label>

    <select id="propFinish">
      ${finishes}
    </select>

    <label>Door Style</label>

    <select id="propDoorStyle">

      ${[
        ['shaker','Shaker'],
        ['slim','Slim Shaker'],
        ['slab','Flat Panel'],
        ['raised','Raised Panel']
      ].map(([key,name])=>`

        <option value="${key}"
          ${c.doorStyle===key?'selected':''}>
          ${name}
        </option>

      `).join('')}

    </select>

    <button class="action"
      onclick="applyCabinetProperties()">
      Apply Changes
    </button>

    <div class="toolbar" style="margin-top:12px">

      <button onclick="rotateCabinet(selectedCabinetId)">
        Rotate 90°
      </button>

      <button onclick="duplicateSelectedCabinet()">
        Duplicate
      </button>

      <button class="danger"
        onclick="removeCabinet(selectedCabinetId)">
        Delete
      </button>

    </div>

  `;

}

function applyCabinetProperties(){

  let c = getCabinetById(selectedCabinetId);

  if(!c) return;

  let val = id =>
    document.getElementById(id).value;

  let num = id =>
    readMeasurement(val(id));

  let next = {

    ...c,

    label:val('propLabel').trim(),
    width:num('propWidth'),
    height:num('propHeight'),
    depth:num('propDepth'),
    elevation:num('propElevation'),
    x:num('propX'),
    y:num('propY'),
    rotation:Number(val('propRotation')),
    doors:num('propDoors'),
    drawers:num('propDrawers'),
    shelves:num('propShelves'),
    finish:val('propFinish'),
    doorStyle:val('propDoorStyle')

  };

  if(!next.label){
    alert('Enter a cabinet ID.');
    return;
  }

  if(activeProject.cabinets.some(
    other=>other.id!==c.id &&
    other.label===next.label
  )){
    alert('Cabinet ID already exists.');
    return;
  }

  if([
    next.width,next.height,next.depth
  ].some(v=>!Number.isFinite(v)||v<=0)){
    alert('Enter valid cabinet dimensions.');
    return;
  }

  if([
    next.x,next.y,next.elevation
  ].some(v=>!Number.isFinite(v)||v<0)){
    alert('Invalid cabinet position.');
    return;
  }

  if([
    next.doors,next.drawers,next.shelves
  ].some(v=>!Number.isInteger(v)||v<0||v>20)){
    alert('Enter whole quantities from 0 to 20.');
    return;
  }

  let b = getCabinetBounds(next);
  let room = activeProject.room;

  if(
    b.x+b.width>room.width ||
    b.y+b.depth>room.depth ||
    next.elevation+next.height>room.height
  ){
    alert('Cabinet extends outside the room.');
    return;
  }

  if(activeProject.cabinets.some(
    other=>other.id!==c.id &&
    cabinetsOverlap(next,other)
  )){
    alert('Cabinet overlaps another cabinet.');
    return;
  }

  Object.assign(c,next);

  saveProject(false);
  renderFloorPlan();
  renderCabinetProperties();

}

function duplicateSelectedCabinet(){

  let original =
    getCabinetById(selectedCabinetId);

  if(!original) return;

  let copy = JSON.parse(
    JSON.stringify(original)
  );

  copy.id = newId();

  let number = 1;

  while(activeProject.cabinets.some(
    c=>c.label===original.label+'-'+number
  )){
    number++;
  }

  copy.label = original.label+'-'+number;

  if(!findCabinetPlacement(copy)){
    alert('No available placement found.');
    return;
  }

  let b = getCabinetBounds(copy);

  if(
    b.x+b.width>activeProject.room.width ||
    b.y+b.depth>activeProject.room.depth
  ){
    alert('No available placement found.');
    return;
  }

  activeProject.cabinets.push(copy);

  saveProject(false);
  openDesigner(copy.id);

}

function changeDesignerZoom(amount){

  designerZoom = Math.max(
    0.5,Math.min(3,designerZoom+amount)
  );

  renderFloorPlan();

}

function resetDesignerZoom(){

  designerZoom = 1;
  renderFloorPlan();

}

function changeDesignerLayer(value){

  designerLayer = value;
  selectedCabinetId = null;

  renderFloorPlan();
  renderCabinetProperties();

}

function changeDesignerSnap(value){

  activeProject.settings.snap = Number(value);
  saveProject(false);

}

function toggleDesignerFullscreen(){

  if(document.fullscreenElement){

    document.exitFullscreen?.();

  }else if(document.documentElement.requestFullscreen){

    document.documentElement.requestFullscreen()
      .catch(()=>alert(
        'Full screen is unavailable in this browser.'
      ));

  }else{

    alert(
      'Full screen is unavailable in this browser. ' +
      'Try a desktop browser.'
    );

  }

}

function editRoom(){

  let r = activeProject.room;

  showWorkspace(`

    <button onclick="openDesigner()">
      ← Designer
    </button>

    <div class="panel">

      <h2>Room Settings</h2>

      ${propertyField(
        'editRoomW','Room Width',
        formatMeasurement(r.width)
      )}

      ${propertyField(
        'editRoomD','Room Depth',
        formatMeasurement(r.depth)
      )}

      ${propertyField(
        'editRoomH','Ceiling Height',
        formatMeasurement(r.height)
      )}

      <button class="action"
        onclick="saveRoomDimensions()">
        Update Room Dimensions
      </button>

    </div>

    <div class="panel">

      <h2>Doors & Windows</h2>

      <label>Opening Type</label>

      <select id="openingType">
        <option value="window">Window</option>
        <option value="door">Doorway</option>
      </select>

      <label>Wall</label>

      <select id="openingWall">
        <option value="A">Wall A — Top</option>
        <option value="B">Wall B — Right</option>
        <option value="C">Wall C — Bottom</option>
        <option value="D">Wall D — Left</option>
      </select>

      ${propertyField(
        'openingOffset','Distance From Wall Start','24'
      )}

      ${propertyField(
        'openingWidth','Opening Width','36'
      )}

      ${propertyField(
        'openingHeight','Opening Height','48'
      )}

      ${propertyField(
        'openingSill','Height Above Floor','36'
      )}

      <button class="action"
        onclick="addRoomOpening()">
        Add Opening
      </button>

      <hr>

      ${r.openings.map((o,i)=>`

        <p>
          ${escapeHTML(o.type)} —
          Wall ${escapeHTML(o.wall)} —
          ${formatMeasurement(o.width)}
          × ${formatMeasurement(o.height)}
        </p>

        <button class="danger"
          onclick="removeRoomOpening(${i})">
          Remove
        </button>

      `).join('')}

    </div>

  `);

}

function saveRoomDimensions(){

  let W = readMeasurement(
    document.getElementById('editRoomW').value
  );

  let D = readMeasurement(
    document.getElementById('editRoomD').value
  );

  let H = readMeasurement(
    document.getElementById('editRoomH').value
  );

  if([W,D,H].some(
    v=>!Number.isFinite(v)||v<=0
  )){
    alert('Invalid room dimensions.');
    return;
  }

  if(activeProject.cabinets.some(c=>{

    let b = getCabinetBounds(c);

    return b.x+b.width>W ||
      b.y+b.depth>D ||
      c.elevation+c.height>H;

  })){
    alert('Existing cabinets would not fit.');
    return;
  }

  if(activeProject.room.openings.some(o=>{

    let length =
      o.wall==='A'||o.wall==='C'?W:D;

    return o.offset+o.width>length ||
      o.sill+o.height>H;

  })){
    alert('Existing openings would not fit.');
    return;
  }

  Object.assign(activeProject.room,{

    width:W,
    depth:D,
    height:H,

    walls:[
      {x1:0,y1:0,x2:W,y2:0},
      {x1:W,y1:0,x2:W,y2:D},
      {x1:W,y1:D,x2:0,y2:D},
      {x1:0,y1:D,x2:0,y2:0}
    ]

  });

  saveProject(false);
  openDesigner();

}

function addRoomOpening(){

  let val = id =>
    document.getElementById(id).value;

  let type = val('openingType');
  let wall = val('openingWall');

  let offset = readMeasurement(val('openingOffset'));
  let width = readMeasurement(val('openingWidth'));
  let height = readMeasurement(val('openingHeight'));

  let sill = type==='door' ? 0 :
    readMeasurement(val('openingSill'));

  let room = activeProject.room;

  let length =
    wall==='A'||wall==='C' ?
    room.width : room.depth;

  if(
    [offset,width,height,sill].some(
      v=>!Number.isFinite(v)
    ) ||
    offset<0 ||
    sill<0 ||
    width<=0 ||
    height<=0 ||
    offset+width>length ||
    sill+height>room.height
  ){
    alert('Opening does not fit the wall.');
    return;
  }

  if(room.openings.some(o=>
    o.wall===wall &&
    offset<o.offset+o.width &&
    offset+width>o.offset &&
    sill<o.sill+o.height &&
    sill+height>o.sill
  )){
    alert('Opening overlaps another opening.');
    return;
  }

  room.openings.push({
    id:newId(),
    type,
    wall,
    offset,
    width,
    height,
    sill
  });

  saveProject(false);
  editRoom();

}

function removeRoomOpening(index){

  activeProject.room.openings.splice(index,1);

  saveProject(false);
  editRoom();

}

/* =========================================
   SAUCY WOODS CABINET PRO 2.0
   ALPHA 2 - WORKSPACE CONTROLS
   ========================================= */

const alpha2Workspace = {
  libraryCollapsed: false,
  propertiesCollapsed: false,
  category: 'All',
  fullscreen: false
};

/* INITIALIZE WORKSPACE */

function initializeAlpha2Workspace(){

  const shell = document.querySelector(
    '.designer-shell'
  );

  if(!shell) return;

  const library = shell.querySelector(
    '.sidebar'
  );

  const properties = shell.querySelector(
    '.properties-panel'
  );

  if(library){
    alpha2SetupLibrary(library);
  }

  if(properties){
    alpha2SetupPanel(
      properties,
      'Properties',
      'properties'
    );
  }

  alpha2ApplyPanelState();

}

/* COLLAPSIBLE PANELS */

function alpha2SetupPanel(panel,title,type){

  if(panel.querySelector(
    '.workspace-panel-header'
  )) return;

  const heading = panel.querySelector('h2');

  const content = document.createElement('div');

  content.className = 'workspace-panel-content';

  while(panel.firstChild){
    content.appendChild(panel.firstChild);
  }

  if(heading){
    heading.remove();
  }

  const header = document.createElement('div');

  header.className = 'workspace-panel-header';

  const label = document.createElement('h2');

  label.textContent = title;

  const toggle = document.createElement('button');

  toggle.type = 'button';
  toggle.className = 'alpha2-panel-toggle';
  toggle.textContent = '−';

  toggle.setAttribute(
    'aria-label',
    'Toggle '+title
  );

  toggle.addEventListener('click',()=>{

    if(type==='library'){

      alpha2Workspace.libraryCollapsed =
        !alpha2Workspace.libraryCollapsed;

    }else{

      alpha2Workspace.propertiesCollapsed =
        !alpha2Workspace.propertiesCollapsed;

    }

    alpha2ApplyPanelState();

  });

  header.appendChild(label);
  header.appendChild(toggle);

  panel.appendChild(header);
  panel.appendChild(content);

}

/* CABINET CATEGORY TABS */

function alpha2SetupLibrary(panel){

  alpha2SetupPanel(
    panel,
    'Cabinet Library',
    'library'
  );

  const content = panel.querySelector(
    '.workspace-panel-content'
  );

  if(!content) return;

  if(content.querySelector('.library-tabs')){
    return;
  }

  const headings = Array.from(
    content.querySelectorAll('h3')
  );

  if(!headings.length) return;

  const categories = ['All'];

  headings.forEach(heading=>{

    const category = heading.textContent.trim();

    categories.push(category);

    const section = document.createElement('div');

    section.className = 'alpha2-library-section';

    section.dataset.category = category;

    heading.parentNode.insertBefore(
      section,heading
    );

    let element = heading;

    while(element){

      const next = element.nextElementSibling;

      if(
        element!==heading &&
        element.tagName==='H3'
      ){
        break;
      }

      section.appendChild(element);

      element = next;

    }

  });

  const tabs = document.createElement('div');

  tabs.className = 'library-tabs';

  categories.forEach(category=>{

    const button = document.createElement('button');

    button.type = 'button';

    button.textContent = category;

    button.dataset.category = category;

    button.addEventListener('click',()=>{

      alpha2Workspace.category = category;

      alpha2FilterLibrary(panel);

    });

    tabs.appendChild(button);

  });

  content.prepend(tabs);

  alpha2FilterLibrary(panel);

}

/* FILTER CABINET LIBRARY */

function alpha2FilterLibrary(panel){

  const selected = alpha2Workspace.category;

  panel.querySelectorAll(
    '.alpha2-library-section'
  ).forEach(section=>{

    section.hidden = !(
      selected==='All' ||
      section.dataset.category===selected
    );

  });

  panel.querySelectorAll(
    '.library-tabs button'
  ).forEach(button=>{

    const active =
      button.dataset.category===selected;

    button.classList.toggle('active',active);

    button.setAttribute(
      'aria-pressed',
      String(active)
    );

  });

}

/* APPLY PANEL VISIBILITY */

function alpha2ApplyPanelState(){

  const shell = document.querySelector(
    '.designer-shell'
  );

  if(!shell) return;

  const library = shell.querySelector(
    '.sidebar'
  );

  const properties = shell.querySelector(
    '.properties-panel'
  );

  shell.classList.toggle(
    'library-hidden',
    alpha2Workspace.libraryCollapsed
  );

  shell.classList.toggle(
    'properties-hidden',
    alpha2Workspace.propertiesCollapsed
  );

  if(library){

    library.classList.toggle(
      'panel-collapsed',
      alpha2Workspace.libraryCollapsed
    );

    const button = library.querySelector(
      '.alpha2-panel-toggle'
    );

    if(button){

      button.textContent =
        alpha2Workspace.libraryCollapsed
        ? '+' : '−';

      button.setAttribute(
        'aria-expanded',
        String(!alpha2Workspace.libraryCollapsed)
      );

    }

  }

  if(properties){

    properties.classList.toggle(
      'panel-collapsed',
      alpha2Workspace.propertiesCollapsed
    );

    const button = properties.querySelector(
      '.alpha2-panel-toggle'
    );

    if(button){

      button.textContent =
        alpha2Workspace.propertiesCollapsed
        ? '+' : '−';

      button.setAttribute(
        'aria-expanded',
        String(!alpha2Workspace.propertiesCollapsed)
      );

    }

  }

}

/* IMPROVED FULL SCREEN MODE */

function alpha2ToggleFullscreen(){

  const shell = document.querySelector(
    '.designer-shell'
  );

  if(!shell) return;

  alpha2Workspace.fullscreen =
    !alpha2Workspace.fullscreen;

  document.body.classList.toggle(
    'design-fullscreen',
    alpha2Workspace.fullscreen
  );

  const existing = document.getElementById(
    'alpha2FullscreenExit'
  );

  if(existing){
    existing.remove();
  }

  if(alpha2Workspace.fullscreen){

    const exit = document.createElement('button');

    exit.id = 'alpha2FullscreenExit';

    exit.className = 'fullscreen-exit';

    exit.textContent = 'Exit Full Screen';

    exit.addEventListener(
      'click',
      alpha2ToggleFullscreen
    );

    document.body.appendChild(exit);

  }

  window.dispatchEvent(new Event('resize'));

}

/* CONNECT FULL SCREEN BUTTON */

function alpha2ConnectToolbar(){

  if(!document.querySelector('.designer-shell')){
    return;
  }

  document.querySelectorAll(
    '.toolbar button'
  ).forEach(button=>{

    if(
      button.textContent.trim().toLowerCase()
      !== 'full screen'
    ) return;

    if(button.dataset.alpha2Connected){
      return;
    }

    button.dataset.alpha2Connected = 'true';

    button.removeAttribute('onclick');

    button.onclick = alpha2ToggleFullscreen;

  });

}

/* ESCAPE KEY SUPPORT */

document.addEventListener('keydown',event=>{

  if(
    event.key==='Escape' &&
    alpha2Workspace.fullscreen
  ){

    alpha2ToggleFullscreen();

  }

});

/* AUTOMATIC WORKSPACE INITIALIZATION */

let alpha2UpdateQueued = false;

function alpha2ScheduleUpdate(){

  if(alpha2UpdateQueued) return;

  alpha2UpdateQueued = true;

  requestAnimationFrame(()=>{

    alpha2UpdateQueued = false;

    const shell = document.querySelector(
      '.designer-shell'
    );

    if(!shell){

      alpha2Workspace.fullscreen = false;

      document.body.classList.remove(
        'design-fullscreen'
      );

      document.getElementById(
        'alpha2FullscreenExit'
      )?.remove();

      return;

    }

    initializeAlpha2Workspace();

    alpha2ConnectToolbar();

  });

}

const alpha2Observer = new MutationObserver(
  alpha2ScheduleUpdate
);

alpha2Observer.observe(document.body,{
  childList:true,
  subtree:true
});

alpha2ScheduleUpdate();

/* END ALPHA 2 WORKSPACE CONTROLS */

/* =========================================
   SAUCY WOODS CABINET PRO 2.0
   ALPHA 2 - INTELLIGENT SNAP ENGINE
   ========================================= */

const smartSnapSettings = {
  enabled: true,
  autoRotate: true,
  wallDistance: 3,
  cabinetDistance: 2
};

/* VALIDATE CABINET PLACEMENT */

function smartPlacementValid(c){

  const room = activeProject.room;
  const b = getCabinetBounds(c);
  const epsilon = 0.000001;

  if(
    b.x < -epsilon ||
    b.y < -epsilon ||
    b.x+b.width > room.width+epsilon ||
    b.y+b.depth > room.depth+epsilon ||
    c.elevation+c.height > room.height+epsilon
  ){
    return false;
  }

  return !activeProject.cabinets.some(
    other =>
      other.id !== c.id &&
      cabinetsOverlap(c,other)
  );

}

/* CLAMP TO ROOM */

function smartClamp(c){

  const b = getCabinetBounds(c);
  const room = activeProject.room;

  return {
    ...c,
    x: Math.max(
      0,
      Math.min(room.width-b.width,c.x)
    ),
    y: Math.max(
      0,
      Math.min(room.depth-b.depth,c.y)
    )
  };

}

/* VERTICAL COLLISION CHECK */

function smartSameHeight(a,b){

  return (
    a.elevation < b.elevation+b.height &&
    a.elevation+a.height > b.elevation
  );

}

/* MAGNETIC WALL ALIGNMENT */

function smartWallCandidates(c){

  const room = activeProject.room;
  const b = getCabinetBounds(c);

  const walls = [
    {wall:'A',distance:Math.abs(b.y),rotation:0},
    {
      wall:'B',
      distance:Math.abs(room.width-b.x-b.width),
      rotation:90
    },
    {
      wall:'C',
      distance:Math.abs(room.depth-b.y-b.depth),
      rotation:180
    },
    {wall:'D',distance:Math.abs(b.x),rotation:270}
  ];

  return walls
    .filter(w=>w.distance<=smartSnapSettings.wallDistance)
    .sort((a,b)=>a.distance-b.distance)
    .map(w=>{

      let next = {...c};

      if(smartSnapSettings.autoRotate){

        next.rotation = w.rotation;

        const rotated = getCabinetBounds(next);

        next.x += (b.width-rotated.width)/2;
        next.y += (b.depth-rotated.depth)/2;

      }

      const bounds = getCabinetBounds(next);

      if(w.wall==='A') next.y=0;

      if(w.wall==='B'){
        next.x=room.width-bounds.width;
      }

      if(w.wall==='C'){
        next.y=room.depth-bounds.depth;
      }

      if(w.wall==='D') next.x=0;

      return smartClamp(next);

    });

}

/* MAGNETIC CABINET ALIGNMENT */

function smartCabinetCandidates(c){

  const b = getCabinetBounds(c);
  const limit = smartSnapSettings.cabinetDistance;

  let candidates = [];

  activeProject.cabinets.forEach(other=>{

    if(other.id===c.id) return;
    if(!smartSameHeight(c,other)) return;

    const o = getCabinetBounds(other);

    const nearY =
      b.y <= o.y+o.depth+limit &&
      b.y+b.depth >= o.y-limit;

    const nearX =
      b.x <= o.x+o.width+limit &&
      b.x+b.width >= o.x-limit;

    const xTargets = [
      o.x-b.width,
      o.x+o.width
    ];

    const yTargets = [
      o.y-b.depth,
      o.y+o.depth
    ];

    if(nearY){

      xTargets.forEach(x=>{

        if(Math.abs(c.x-x)>limit) return;

        let y = c.y;

        if(Math.abs(y-o.y)<=limit){
          y=o.y;
        }else if(
          Math.abs(
            y+b.depth-o.y-o.depth
          )<=limit
        ){
          y=o.y+o.depth-b.depth;
        }

        candidates.push({...c,x,y});

      });

    }

    if(nearX){

      yTargets.forEach(y=>{

        if(Math.abs(c.y-y)>limit) return;

        let x = c.x;

        if(Math.abs(x-o.x)<=limit){
          x=o.x;
        }else if(
          Math.abs(
            x+b.width-o.x-o.width
          )<=limit
        ){
          x=o.x+o.width-b.width;
        }

        candidates.push({...c,x,y});

      });

    }

  });

  return candidates
    .filter(smartPlacementValid)
    .sort((a,b)=>
      Math.hypot(a.x-c.x,a.y-c.y) -
      Math.hypot(b.x-c.x,b.y-c.y)
    );

}

/* SELECT BEST SNAP POSITION */

function smartSnapPosition(c){

  const base = smartClamp(c);

  if(!smartSnapSettings.enabled){

    return smartPlacementValid(base)
      ? {cabinet:base,message:'Manual placement'}
      : null;

  }

  const walls = smartWallCandidates(base);

  for(const wall of walls){

    const adjacent = smartCabinetCandidates(wall);

    const snapped = adjacent.find(next=>
      (
        wall.x===0 ||
        wall.x+getCabinetBounds(wall).width
          ===activeProject.room.width
      )
        ? next.x===wall.x
        : next.y===wall.y
    );

    if(snapped){

      return {
        cabinet:snapped,
        message:'Wall + cabinet aligned'
      };

    }

    if(smartPlacementValid(wall)){

      return {
        cabinet:wall,
        message:'Wall aligned'
      };

    }

  }

  const adjacent = smartCabinetCandidates(base);

  if(adjacent.length){

    return {
      cabinet:adjacent[0],
      message:'Cabinet edges aligned'
    };

  }

  if(smartPlacementValid(base)){

    return {
      cabinet:base,
      message:'Grid placement'
    };

  }

  return null;

}

/* SNAP STATUS */

function smartSnapStatus(message,error=false){

  const status = document.getElementById(
    'designerStatus'
  );

  if(!status) return;

  status.textContent = message;

  status.style.color = error
    ? '#ef7777'
    : '#dfb784';

}

/* SMART DRAG HANDLER */

function smartDragMove(event){

  if(!dragState || !activeProject) return;

  event.stopImmediatePropagation();

  const cabinet = getCabinetById(
    dragState.id
  );

  if(!cabinet) return;

  const p = svgPoint(event);

  const snap =
    activeProject.settings.snap || 0.0625;

  const candidate = {
    ...cabinet,
    rotation:
      dragState.originalRotation ??
      cabinet.rotation,

    x:Math.round(
      (p.x-dragState.offsetX)/snap
    )*snap,

    y:Math.round(
      (p.y-dragState.offsetY)/snap
    )*snap
  };

  const result = smartSnapPosition(candidate);

  if(!result){

    smartSnapStatus(
      'Placement blocked: cabinet collision or room boundary',
      true
    );

    return;

  }

  cabinet.x = result.cabinet.x;
  cabinet.y = result.cabinet.y;
  cabinet.rotation = result.cabinet.rotation;

  renderFloorPlan();

  smartSnapStatus(
    result.message +
    ' | X: '+formatMeasurement(cabinet.x) +
    ' | Y: '+formatMeasurement(cabinet.y)
  );

}

/* CONNECT SMART DRAGGING */

const originalBindFloorPlanEvents =
  bindFloorPlanEvents;

bindFloorPlanEvents = function(){

  originalBindFloorPlanEvents();

  const svg = document.getElementById(
    'floorPlan'
  );

  if(!svg) return;

  svg.addEventListener('pointerdown',()=>{

    if(!dragState) return;

    const c = getCabinetById(dragState.id);

    if(c){

      dragState.originalRotation = c.rotation;

    }

  });

  svg.addEventListener(
    'pointermove',
    smartDragMove,
    true
  );

};

/* SMART SNAP TOOLBAR */

function smartSnapToolbar(){

  const layer = document.getElementById(
    'designerLayer'
  );

  if(!layer) return;

  const toolbar = layer.closest('.toolbar');

  if(!toolbar) return;

  if(toolbar.querySelector('#smartSnapButton')){
    return;
  }

  const snapButton = document.createElement(
    'button'
  );

  snapButton.id = 'smartSnapButton';

  snapButton.type = 'button';

  snapButton.textContent =
    smartSnapSettings.enabled
      ? 'Smart Snap: ON'
      : 'Smart Snap: OFF';

  snapButton.onclick = ()=>{

    smartSnapSettings.enabled =
      !smartSnapSettings.enabled;

    snapButton.textContent =
      smartSnapSettings.enabled
        ? 'Smart Snap: ON'
        : 'Smart Snap: OFF';

    snapButton.classList.toggle(
      'primary',
      smartSnapSettings.enabled
    );

  };

  snapButton.classList.toggle(
    'primary',
    smartSnapSettings.enabled
  );

  const rotateButton = document.createElement(
    'button'
  );

  rotateButton.type = 'button';

  rotateButton.id = 'smartRotateButton';

  rotateButton.textContent =
    smartSnapSettings.autoRotate
      ? 'Auto Rotate: ON'
      : 'Auto Rotate: OFF';

  rotateButton.onclick = ()=>{

    smartSnapSettings.autoRotate =
      !smartSnapSettings.autoRotate;

    rotateButton.textContent =
      smartSnapSettings.autoRotate
        ? 'Auto Rotate: ON'
        : 'Auto Rotate: OFF';

  };

  toolbar.appendChild(snapButton);
  toolbar.appendChild(rotateButton);

}

/* INITIALIZE SMART SNAP CONTROLS */

const smartSnapObserver = new MutationObserver(
  smartSnapToolbar
);

smartSnapObserver.observe(document.body,{
  childList:true,
  subtree:true
});

smartSnapToolbar();

/* END ALPHA 2 INTELLIGENT SNAP ENGINE */
