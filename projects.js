
const PROJECT_STORAGE_KEY = 'saucywoods_pro_v2_projects';

let activeProject = null;

function newId(){
  return globalThis.crypto?.randomUUID?.() ||
    Date.now().toString(36) +
    Math.random().toString(36).slice(2);
}

function escapeHTML(value){
  return String(value ?? '').replace(
    /[&<>"']/g,
    char => ({
      '&':'&amp;',
      '<':'&lt;',
      '>':'&gt;',
      '"':'&quot;',
      "'":'&#39;'
    })[char]
  );
}

function readMeasurement(value){
  let text = String(value).trim()
    .replace(/["″]/g,'')
    .replace(/(\d)-(\d)/g,'$1 $2');

  if(!text) return NaN;

  let sign = text.startsWith('-') ? -1 : 1;
  text = text.replace(/^-/,'').trim();

  return sign * text.split(/\s+/).reduce((sum,part)=>{
    if(part.includes('/')){
      let pieces = part.split('/');
      if(pieces.length !== 2) return NaN;
      return sum + Number(pieces[0]) /
        Number(pieces[1]);
    }
    return sum + Number(part);
  },0);
}

function formatMeasurement(value){
  if(!Number.isFinite(value)) return 'Invalid';

  let sign = value < 0 ? '-' : '';
  let total = Math.round(Math.abs(value)*16);
  let whole = Math.floor(total/16);
  let numerator = total%16;
  let denominator = 16;

  while(numerator && numerator%2===0){
    numerator /= 2;
    denominator /= 2;
  }

  return sign +
    (whole || !numerator ? whole : '') +
    (numerator ?
      (whole ? ' ' : '') +
      numerator + '/' + denominator : '') +
    '"';
}

function getProjects(){
  try{
    let data = JSON.parse(
      localStorage.getItem(PROJECT_STORAGE_KEY) || '[]'
    );

    if(!Array.isArray(data)){
      throw new Error('Invalid project storage.');
    }

    return data;

  }catch(error){
    console.error(error);
    alert('Unable to read saved projects.');
    return [];
  }
}

function writeProjects(projects){
  try{
    localStorage.setItem(
      PROJECT_STORAGE_KEY,
      JSON.stringify(projects)
    );
    return true;

  }catch(error){
    alert(
      'Unable to save. Browser storage may be full ' +
      'or unavailable. Export your project as a backup.'
    );
    return false;
  }
}

function createProject(){
  showWorkspace(`
    <button class="back" onclick="showHome()">
      ← Home
    </button>

    <div class="panel">
      <h2>Create New Project</h2>
      <small>SAUCY WOODS • PROJECT DESIGNER</small>

      <label>Project name</label>
      <input id="projectName"
        placeholder="Smith Kitchen">

      <label>Customer name (optional)</label>
      <input id="customerName"
        placeholder="Customer name">

      <label>Project type</label>
      <select id="projectType">
        <option value="kitchen">Kitchen</option>
        <option value="bathroom">Bathroom</option>
        <option value="office">Home Office</option>
        <option value="fireplace">Fireplace Built-In</option>
        <option value="entertainment">Entertainment Center</option>
        <option value="mudroom">Mudroom</option>
        <option value="closet">Closet</option>
        <option value="furniture">Furniture</option>
        <option value="custom">Custom Project</option>
      </select>

      <h3>Room Dimensions</h3>
      <small>
        Enter dimensions in inches.
        Fractions and decimals are accepted.
      </small>

      <div class="form-grid">
        <div>
          <label>Room width</label>
          <input id="roomWidth" value="180">
        </div>

        <div>
          <label>Room depth</label>
          <input id="roomDepth" value="156">
        </div>
      </div>

      <label>Ceiling height</label>
      <input id="roomHeight" value="108">

      <h3>Cabinet Defaults</h3>

      <label>Construction style</label>
      <select id="constructionStyle">
        <option value="face">Face Frame</option>
        <option value="frameless">Frameless</option>
      </select>

      <label>Cabinet finish</label>
      <select id="projectFinish">
        <option value="oak">White Oak</option>
        <option value="walnut">Walnut</option>
        <option value="maple">Maple</option>
        <option value="cherry">Cherry</option>
        <option value="white">Pure White</option>
        <option value="cream">Warm Cream</option>
        <option value="olive">Olive Green</option>
        <option value="navy">Navy Blue</option>
        <option value="black">Matte Black</option>
      </select>

      <label>Door style</label>
      <select id="projectDoorStyle">
        <option value="shaker">Shaker</option>
        <option value="slim">Slim Shaker</option>
        <option value="slab">Flat Panel</option>
        <option value="raised">Raised Panel</option>
      </select>

      <label>Hardware finish</label>
      <select id="projectHardware">
        <option value="brass">Brushed Brass</option>
        <option value="black">Matte Black</option>
        <option value="nickel">Brushed Nickel</option>
        <option value="chrome">Polished Chrome</option>
      </select>

      <button class="action"
        onclick="finishCreateProject()">
        Create Project & Open Designer
      </button>
    </div>
  `);
}

function finishCreateProject(){

  const val = id =>
    document.getElementById(id).value;

  let name = val('projectName').trim();

  let width = readMeasurement(val('roomWidth'));
  let depth = readMeasurement(val('roomDepth'));
  let height = readMeasurement(val('roomHeight'));

  if(!name){
    alert('Enter a project name.');
    return;
  }

  if([width,depth,height].some(
    v => !Number.isFinite(v) || v <= 0
  )){
    alert('Enter valid room dimensions.');
    return;
  }

  activeProject = {
    version: 1,
    id: newId(),
    name: name,
    customer: val('customerName').trim(),
    type: val('projectType'),
    created: new Date().toISOString(),
    updated: new Date().toISOString(),

    room: {
      width: width,
      depth: depth,
      height: height,
      walls: [
        {x1:0,y1:0,x2:width,y2:0},
        {x1:width,y1:0,x2:width,y2:depth},
        {x1:width,y1:depth,x2:0,y2:depth},
        {x1:0,y1:depth,x2:0,y2:0}
      ],
      openings: []
    },

    settings: {
      units: 'inches',
      snap: 0.0625,
      construction: val('constructionStyle'),
      finish: val('projectFinish'),
      doorStyle: val('projectDoorStyle'),
      hardware: val('projectHardware'),

      plywoodThickness: 0.75,
      backThickness: 0.25,
      backRecess: 0.5,
      backDado: 0.25,
      bottomDado: 0.25,

      faceFrameWidth: 1.5,
      faceFrameThickness: 0.75,
      overlay: 0.75,
      doorGap: 0.125,

      toeKickHeight: 4,
      toeKickSetback: 3,

      drawerThickness: 0.4375,
      drawerRabbet: 0.25,
      drawerDado: 0.25,
      drawerSlide: 'Blum undermount'
    },

    cabinets: [],
    appliances: [],
    countertops: [],
    notes: ''
  };

  if(saveProject(false)){
    openDesigner();
  }
}

function saveProject(notify = true){

  if(!activeProject){
    if(notify) alert('No active project.');
    return false;
  }

  activeProject.updated =
    new Date().toISOString();

  let projects = getProjects();

  let index = projects.findIndex(
    p => p.id === activeProject.id
  );

  if(index >= 0){
    projects[index] = activeProject;
  }else{
    projects.push(activeProject);
  }

  let success = writeProjects(projects);

  if(success && notify){
    alert('Project saved successfully.');
  }

  return success;
}

function showProjects(){

  let projects = getProjects().sort(
    (a,b) => String(b.updated)
      .localeCompare(String(a.updated))
  );

  let cards = projects.map(p => `
    <div class="project-card">

      <h3>${escapeHTML(p.name)}</h3>

      <p>${escapeHTML(p.customer || 'No customer')}</p>

      <small>
        ${escapeHTML(p.type)}<br>
        ${formatMeasurement(p.room.width)}
        ×
        ${formatMeasurement(p.room.depth)}<br>
        ${p.cabinets.length} cabinets<br>
        Updated:
        ${escapeHTML(
          new Date(p.updated).toLocaleDateString()
        )}
      </small>

      <button class="action"
        data-action="open"
        data-id="${escapeHTML(p.id)}">
        Open Project
      </button>

      <div class="toolbar" style="margin-top:10px">
        <button data-action="export"
          data-id="${escapeHTML(p.id)}">
          Export
        </button>

        <button data-action="duplicate"
          data-id="${escapeHTML(p.id)}">
          Duplicate
        </button>

        <button class="danger"
          data-action="delete"
          data-id="${escapeHTML(p.id)}">
          Delete
        </button>
      </div>

    </div>
  `).join('');

  showWorkspace(`
    <div class="toolbar">
      <button onclick="showHome()">← Home</button>
      <button class="primary"
        onclick="createProject()">
        + New Project
      </button>

      <button onclick="importProject()">
        Import Project
      </button>
    </div>

    <h2>My Projects</h2>

    <div class="project-list">
      ${cards || '<p>No saved projects yet.</p>'}
    </div>

    <p><small>
      Projects are saved on this device.
      Export backup copies regularly.
    </small></p>
  `);

  document.querySelectorAll(
    '#workspace button[data-action]'
  ).forEach(button => {
    button.onclick = () => {
      const id = button.dataset.id;

      switch(button.dataset.action){
        case 'open':
          loadProject(id);
          break;
        case 'export':
          exportProject(id);
          break;
        case 'duplicate':
          duplicateProject(id);
          break;
        case 'delete':
          deleteProject(id);
          break;
      }
    };
  });
}

function loadProject(id){

  let project = getProjects().find(
    p => p.id === id
  );

  if(!project){
    alert('Project not found.');
    return;
  }

  activeProject = project;
  openDesigner();
}

function duplicateProject(id){

  let projects = getProjects();

  let original = projects.find(
    p => p.id === id
  );

  if(!original) return;

  let copy = JSON.parse(
    JSON.stringify(original)
  );

  copy.id = newId();
  copy.name += ' - Copy';
  copy.created = new Date().toISOString();
  copy.updated = copy.created;

  projects.push(copy);

  if(writeProjects(projects)){
    showProjects();
  }
}

function deleteProject(id){

  if(!confirm(
    'Permanently delete this project?'
  )) return;

  let projects = getProjects().filter(
    p => p.id !== id
  );

  if(writeProjects(projects)){

    if(activeProject?.id === id){
      activeProject = null;
    }

    showProjects();
  }
}

function exportProject(id){

  let project = id
    ? getProjects().find(p => p.id === id)
    : activeProject;

  if(!project){
    alert('No project to export.');
    return;
  }

  let blob = new Blob(
    [JSON.stringify(project,null,2)],
    {type:'application/json'}
  );

  let url = URL.createObjectURL(blob);

  let link = document.createElement('a');

  link.href = url;

  link.download =
    project.name.replace(/[^a-z0-9_-]/gi,'_') +
    '.saucywoods.json';

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(()=>{
    URL.revokeObjectURL(url);
  },1000);
}

function importProject(){

  let input = document.createElement('input');

  input.type = 'file';
  input.accept = '.json,application/json';

  input.onchange = async () => {

    let file = input.files[0];

    if(!file) return;

    try{

      let project = JSON.parse(
        await file.text()
      );

      if(
        !project ||
        project.version !== 1 ||
        typeof project.name !== 'string' ||
        !project.room ||
        !project.settings ||
        !Array.isArray(project.cabinets) ||
        !Array.isArray(project.appliances) ||
        !Array.isArray(project.countertops) ||
        !Array.isArray(project.room.walls) ||
        !Array.isArray(project.room.openings)
      ){
        throw new Error('Invalid project file.');
      }

      if([
        project.room.width,
        project.room.depth,
        project.room.height
      ].some(v =>
        typeof v !== 'number' ||
        !Number.isFinite(v) ||
        v <= 0
      )){
        throw new Error('Invalid room dimensions.');
      }

      project.id = newId();
      project.updated = new Date().toISOString();

      let projects = getProjects();
      projects.push(project);

      if(writeProjects(projects)){
        showProjects();
      }

    }catch(error){
      alert('Unable to import: ' + error.message);
    }
  };

  input.click();
}
