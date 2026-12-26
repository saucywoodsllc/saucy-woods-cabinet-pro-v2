
/* =========================================
   SAUCY WOODS CABINET PRO 2.0
   ALPHA 3 - CABINET ENGINEERING ENGINE
   ========================================= */

const SWEngineering = (() => {

  const defaults = {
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
    shelfClearance: 0.125,
    shelfSetback: 0.75,
    doorStileWidth: 2.5,
    doorRailWidth: 2.5,
    doorTenon: 0.4375,
    panelGroove: 0.4375,
    panelClearance: 0.125,
    plywoodPrice: 150,
    backSheetPrice: 65,
    panelSheetPrice: 85,
    drawerSheetPrice: 100,
    hardwoodPrice: 9,
    wasteFactor: 1.2
  };

  function settings(project){
    return {
      ...defaults,
      ...project.settings
    };
  }

  function fraction(value){
    return formatMeasurement(value);
  }

  function calculate(c,s){

    const parts = [];
    const warnings = [];

    function add(name,qty,length,width,
      thickness,material){

      if(!qty) return;

      if(
        !Number.isFinite(length) ||
        !Number.isFinite(width) ||
        !Number.isFinite(thickness) ||
        length<=0 ||
        width<=0 ||
        thickness<=0
      ){
        warnings.push(
          'Invalid dimensions: '+name
        );
        return;
      }

      parts.push({
        cabinet:c.label,
        name,
        qty,
        length,
        width,
        thickness,
        material
      });

    }

    const name = String(c.name||'').toLowerCase();
    const type = String(c.type||'').toLowerCase();

    if(
      type.includes('appliance') ||
      /refrigerator|dishwasher|microwave|range hood/.test(name) &&
      !name.includes('upper') ||
      name==='range' ||
      /floating shelf|blind corner|oven tower|trash pull/.test(name)
    ){
      warnings.push(
        'Specialty unit requires manual engineering.'
      );

      return {parts,warnings};
    }

    const T = Number(s.plywoodThickness);
    const B = Number(s.backThickness);
    const R = Number(s.backRecess);
    const BD = Number(s.backDado);
    const A = Number(s.bottomDado);

    const F = Number(s.faceFrameWidth);
    const FT = Number(s.faceFrameThickness);

    const face =
      (c.construction||s.construction)
      !== 'frameless';

    const W = Number(c.width);
    const OH = Number(c.height);
    const OD = Number(c.depth);

    const toe = Number(c.elevation||0)===0
      ? Number(s.toeKickHeight)
      : 0;

    const H = OH-toe;
    const D = OD-(face?FT:0);

    const IW = W-2*T;
    const ID = D-R-B;

    const doors = Number(c.doors||0);
    const drawers = Number(c.drawers||0);
    const shelves = Number(c.shelves||0);

    const sink = name.includes('sink');

    if(
      [W,H,D,IW,ID].some(
        v=>!Number.isFinite(v)||v<=0
      )
    ){
      warnings.push('Invalid cabinet geometry.');
      return {parts,warnings};
    }

    if(
      BD<0 || BD>=T ||
      A<0 || A>=T ||
      R<0 || B<=0
    ){
      warnings.push('Invalid joinery settings.');
      return {parts,warnings};
    }

    /* CABINET CARCASS */

    add(
      'Cabinet side',2,
      H,D,T,'Cabinet plywood'
    );

    add(
      'Bottom - dadoed',1,
      IW+2*A,ID,T,'Cabinet plywood'
    );

    if(toe>0){

      add(
        'Top stretcher',2,
        IW,4,T,'Cabinet plywood'
      );

    }else{

      add(
        'Cabinet top',1,
        IW,ID,T,'Cabinet plywood'
      );

    }

    add(
      'Recessed back',1,
      H,IW+2*BD,B,'Back plywood'
    );

    if(!sink){

      add(
        'Adjustable shelf',shelves,
        IW-s.shelfClearance,
        ID-s.shelfSetback,
        T,'Cabinet plywood'
      );

    }else{

      warnings.push(
        'Verify sink plumbing and back-panel cutouts.'
      );

    }

    /* SEPARATE TOE KICK PLATFORM */

    if(toe>0){

      const TD = D-s.toeKickSetback;

      add(
        'Toe kick front and rear',2,
        W,toe,T,'Cabinet plywood'
      );

      add(
        'Toe kick ends',2,
        TD-2*T,toe,T,'Cabinet plywood'
      );

    }

    /* FACE FRAME */

    if(face){

      add(
        'Face frame stile',2,
        H,F,FT,'Hardwood'
      );

      add(
        'Face frame rail',2,
        W-2*F,F,FT,'Hardwood'
      );

      if(drawers>0 && doors>0){

        add(
          'Intermediate face frame rail',1,
          W-2*F,F,FT,'Hardwood'
        );

      }else if(drawers>1){

        add(
          'Intermediate face frame rail',
          drawers-1,
          W-2*F,F,FT,'Hardwood'
        );

      }

    }

    /* FRONT OPENINGS */

    const gap = Number(s.doorGap);

    const overlay = face
      ? Number(s.overlay)
      : T-gap/2;

    const openingW = face
      ? W-2*F
      : IW;

    const openingH = face
      ? H-2*F
      : H-2*T;

    const frontW = openingW+2*overlay;
    const frontH = openingH+2*overlay;

    const style =
      c.doorStyle||s.doorStyle||'shaker';

    if(
      face &&
      drawers>0 &&
      drawers+doors>1 &&
      2*overlay+gap>F
    ){
      warnings.push(
        'Intermediate rail must be wider or overlay reduced to provide the specified front gap.'
      );
    }

    /* FIVE PIECE DOOR ENGINE */

    function makeDoor(w,h,qty){

      if(style==='slab'){

        add(
          'Slab door',qty,
          h,w,0.75,'Door panel'
        );

        return;
      }

      if(style==='raised'){

        warnings.push(
          'Raised panel tooling requires manual dimensions.'
        );

        return;
      }

      if(name.includes('glass')){

        warnings.push(
          'Glass door joinery requires manual engineering.'
        );

        return;
      }

      const stile = style==='slim'
        ? 1.5 : s.doorStileWidth;

      const rail = style==='slim'
        ? 1.5 : s.doorRailWidth;

      const tenon = s.doorTenon;
      const groove = s.panelGroove;
      const clearance = s.panelClearance;

      const railLength =
        w-2*stile+2*tenon;

      const panelW =
        w-2*stile+2*groove-clearance;

      const panelH =
        h-2*rail+2*groove-clearance;

      add(
        'Door stile',qty*2,
        h,stile,0.75,'Hardwood'
      );

      add(
        'Door rail',qty*2,
        railLength,rail,0.75,'Hardwood'
      );

      add(
        'Door center panel',qty,
        panelH,panelW,0.25,'Door panel'
      );

    }

    /* DRAWER AND DOOR CONFIGURATION */

    let doorHeight = frontH;
    let drawerFrontHeight = 0;

    if(drawers>0 && doors>0){

      const drawerZone = 6*drawers;

      drawerFrontHeight =
        (drawerZone-gap*(drawers-1))/drawers;

      doorHeight =
        frontH-drawerZone-gap;

    }else if(drawers>0){

      drawerFrontHeight =
        (frontH-gap*(drawers-1))/drawers;

    }

    if(doors>0){

      const doorWidth =
        (frontW-gap*(doors-1))/doors;

      makeDoor(
        doorWidth,
        doorHeight,
        doors
      );

    }

    /* DRAWER FRONTS */

    if(drawers>0){

      add(
        'Drawer front - slab allowance',
        drawers,
        frontW,
        drawerFrontHeight,
        0.75,
        'Hardwood'
      );

      warnings.push(
        'Drawer front heights are preliminary. Verify individual openings and intermediate rails.'
      );

      /* DRAWER BOX ENGINE */

      const DT = s.drawerThickness;
      const rabbet = s.drawerRabbet;
      const dado = s.drawerDado;

      const drawerOutsideW =
        openingW-1.625+2*DT;

      const availableDepth = ID-0.5;

      const slideLengths = [
        9,12,15,18,21
      ];

      const slideLength =
        slideLengths.filter(
          n=>n<=availableDepth
        ).pop();

      if(
        !slideLength ||
        drawerOutsideW<=2*DT ||
        rabbet<=0 ||
        rabbet>=DT ||
        dado<=0 ||
        dado>=DT
      ){

        warnings.push(
          'Drawer geometry requires manual review.'
        );

      }else{

        const boxH =
          drawerFrontHeight-1.5;

        const crossLength =
          drawerOutsideW-2*DT+2*rabbet;

        const bottomW =
          drawerOutsideW-2*DT+2*dado;

        const bottomD =
          slideLength-2*DT+2*dado;

        add(
          'Drawer side',drawers*2,
          slideLength,boxH,DT,
          'Drawer plywood'
        );

        add(
          'Drawer front and back',
          drawers*2,
          crossLength,boxH,DT,
          'Drawer plywood'
        );

        add(
          'Drawer bottom',drawers,
          bottomD,bottomW,0.25,
          'Back plywood'
        );

        warnings.push(
          'Verify '+slideLength+
          ' inch Blum slide model, drawer length, height, rear notches and locking-device boring before cutting.'
        );

      }

    }

    return {parts,warnings};

  }

  /* PROJECT ENGINEERING */

  function calculateProject(project){

    const s = settings(project);

    const parts = [];
    const warnings = [];

    project.cabinets.forEach(c=>{

      const result = calculate(c,s);

      parts.push(...result.parts);

      result.warnings.forEach(w=>{

        warnings.push(c.label+': '+w);

      });

    });

    return {parts,warnings};

  }

  /* MATERIAL ESTIMATOR */

  function materials(parts,s){

    const groups = {};

    parts.forEach(p=>{

      const key =
        p.material+'|'+p.thickness;

      if(!groups[key]){

        groups[key] = {
          material:p.material,
          thickness:p.thickness,
          area:0,
          boardFeet:0
        };

      }

      groups[key].area +=
        p.length*p.width*p.qty/144;

      groups[key].boardFeet +=
        p.length*p.width*
        p.thickness*p.qty/144;

    });

    return Object.values(groups).map(m=>{

      if(m.material==='Hardwood'){

        m.quantity =
          m.boardFeet*s.wasteFactor;

        m.unit = 'board feet';

        m.cost =
          m.quantity*s.hardwoodPrice;

      }else{

        m.quantity = Math.ceil(
          m.area*s.wasteFactor/32
        );

        m.unit = 'sheets';

        const price =
          m.material==='Cabinet plywood'
          ? s.plywoodPrice
          : m.material==='Drawer plywood'
          ? s.drawerSheetPrice
          : m.material==='Door panel'
          ? s.panelSheetPrice
          : s.backSheetPrice;

        m.cost = m.quantity*price;

      }

      return m;

    });

  }

  return {
    defaults,
    settings,
    calculate,
    calculateProject,
    materials,
    fraction
  };

})();

/* ENGINEERING WORKSPACE */

let engineeringSelection = 'all';

function openEngineering(){

  if(!activeProject){

    showProjects();
    return;

  }

  const s = SWEngineering.settings(
    activeProject
  );

  const selected =
    activeProject.cabinets.find(
      c=>c.id===engineeringSelection
    );

  const result = selected
    ? SWEngineering.calculate(selected,s)
    : SWEngineering.calculateProject(
        activeProject
      );

  const materials =
    SWEngineering.materials(
      result.parts,s
    );

  const total = materials.reduce(
    (sum,m)=>sum+m.cost,0
  );

  const count = result.parts.reduce(
    (sum,p)=>sum+p.qty,0
  );

  const money = value =>
    Number(value).toLocaleString(
      'en-US',{
        style:'currency',
        currency:'USD'
      }
    );

  showWorkspace(`

    <div class="toolbar">

      <button onclick="openDesigner()">
        Floor Plan
      </button>

      <button onclick="open3DViewer()">
        3D View
      </button>

      <button onclick="editEngineeringSettings()">
        Construction Settings
      </button>

      <button class="primary"
        onclick="exportEngineeringCSV()">
        Export CSV
      </button>

      <button onclick="window.print()">
        Print
      </button>

    </div>

    <h2>Cabinet Engineering</h2>

    <p>${escapeHTML(activeProject.name)}</p>

    <div class="panel">

      <h3>Manufacturing Scope</h3>

      <select onchange="
        engineeringSelection=this.value;
        openEngineering();
      ">

        <option value="all">
          Entire Project
        </option>

        ${activeProject.cabinets.map(c=>`

          <option
            value="${escapeHTML(c.id)}"
            ${engineeringSelection===c.id
              ?'selected':''}>

            ${escapeHTML(c.label)}
            — ${escapeHTML(c.name)}

          </option>

        `).join('')}

      </select>

      <h3>${count} Components</h3>

      <h3>
        Estimated Material Cost:
        ${money(total)}
      </h3>

      <small>
        Preliminary manufacturing dimensions.
        Verify before cutting.
      </small>

    </div>

    <div class="panel">

      <h2>Component Cut List</h2>

      <div style="overflow-x:auto">

        <table style="
          width:100%;
          border-collapse:collapse;
          min-width:650px;
        ">

          <thead>

            <tr>
              <th>Cabinet</th>
              <th>Component</th>
              <th>Qty</th>
              <th>Length</th>
              <th>Width</th>
              <th>Thickness</th>
            </tr>

          </thead>

          <tbody>

            ${result.parts.map(p=>`

              <tr style="
                border-bottom:1px solid #555;
              ">

                <td>${escapeHTML(p.cabinet)}</td>

                <td>${escapeHTML(p.name)}</td>

                <td>${p.qty}</td>

                <td>
                  ${formatMeasurement(p.length)}
                </td>

                <td>
                  ${formatMeasurement(p.width)}
                </td>

                <td>
                  ${formatMeasurement(p.thickness)}
                </td>

              </tr>

            `).join('')}

          </tbody>

        </table>

      </div>

    </div>

    <div class="panel">

      <h2>Material Summary</h2>

      ${materials.map(m=>`

        <div style="
          padding:12px 0;
          border-bottom:1px solid #555;
        ">

          <strong>
            ${escapeHTML(m.material)}
          </strong>

          <p>
            Thickness:
            ${formatMeasurement(m.thickness)}
          </p>

          <p>
            ${m.quantity.toFixed(2)}
            ${m.unit}
          </p>

          <p>${money(m.cost)}</p>

        </div>

      `).join('')}

      <h3>Total: ${money(total)}</h3>

      <small>
        Area-based material estimate only.
        Does not include hardware, finishing,
        labor or optimized sheet nesting.
      </small>

    </div>

    ${result.warnings.length?`

      <div class="panel">

        <h2>Engineering Review</h2>

        ${result.warnings.map(w=>`

          <p>⚠ ${escapeHTML(w)}</p>

        `).join('')}

      </div>

    `:''}

  `);

}

/* CONSTRUCTION SETTINGS */

function editEngineeringSettings(){

  const s = SWEngineering.settings(
    activeProject
  );

  const fields = [

    ['plywoodThickness','Cabinet Plywood'],
    ['backThickness','Back Thickness'],
    ['backRecess','Back Recess'],
    ['backDado','Back Dado Depth'],
    ['bottomDado','Bottom Dado Depth'],
    ['faceFrameWidth','Face Frame Width'],
    ['faceFrameThickness','Face Frame Thickness'],
    ['overlay','Door Overlay'],
    ['doorGap','Door Gap'],
    ['toeKickHeight','Toe Kick Height'],
    ['toeKickSetback','Toe Kick Setback'],
    ['drawerThickness','Drawer Material'],
    ['drawerRabbet','Drawer Rabbet'],
    ['drawerDado','Drawer Bottom Dado'],
    ['shelfClearance','Shelf Width Clearance'],
    ['shelfSetback','Shelf Depth Clearance'],
    ['doorStileWidth','Door Stile Width'],
    ['doorRailWidth','Door Rail Width'],
    ['doorTenon','Door Tenon Length'],
    ['panelGroove','Door Panel Groove Depth'],
    ['panelClearance','Door Panel Clearance']

  ];

  const prices = [

    ['plywoodPrice','Cabinet Plywood / Sheet'],
    ['backSheetPrice','Back Plywood / Sheet'],
    ['panelSheetPrice','Door Panel / Sheet'],
    ['drawerSheetPrice','Drawer Plywood / Sheet'],
    ['hardwoodPrice','Hardwood / Board Foot'],
    ['wasteFactor','Waste Multiplier']

  ];

  showWorkspace(`

    <div class="toolbar">

      <button onclick="openEngineering()">
        Back to Engineering
      </button>

    </div>

    <div class="panel">

      <h2>Construction Settings</h2>

      <label>Construction Method</label>

      <select id="engConstruction">

        <option value="face"
          ${s.construction!=='frameless'
            ?'selected':''}>
          Face Frame
        </option>

        <option value="frameless"
          ${s.construction==='frameless'
            ?'selected':''}>
          Frameless
        </option>

      </select>

      ${fields.map(([key,label])=>`

        <label>${label}</label>

        <input
          data-engineering-setting="${key}"
          value="${formatMeasurement(s[key])}"
        >

      `).join('')}

      <h2>Material Pricing</h2>

      ${prices.map(([key,label])=>`

        <label>${label}</label>

        <input
          data-engineering-setting="${key}"
          value="${s[key]}"
        >

      `).join('')}

      <button class="action"
        onclick="saveEngineeringSettings()">

        Save Construction Settings

      </button>

    </div>

  `);

}

function saveEngineeringSettings(){

  const next = {};

  const inputs = document.querySelectorAll(
    '[data-engineering-setting]'
  );

  for(const input of inputs){

    const key =
      input.dataset.engineeringSetting;

    const value =
      readMeasurement(input.value);

    if(!Number.isFinite(value)||value<0){

      alert('Invalid setting: '+key);
      return;

    }

    next[key] = value;

  }

  if(
    next.plywoodThickness<=0 ||
    next.backThickness<=0 ||
    next.drawerThickness<=0 ||
    next.bottomDado>=next.plywoodThickness ||
    next.backDado>=next.plywoodThickness ||
    next.drawerRabbet>=next.drawerThickness ||
    next.drawerDado>=next.drawerThickness ||
    next.wasteFactor<1
  ){

    alert(
      'Check material thickness, joinery depths and waste multiplier.'
    );

    return;

  }

  next.construction =
    document.getElementById(
      'engConstruction'
    ).value;

  Object.assign(
    activeProject.settings,next
  );

  saveProject(false);

  openEngineering();

}

/* CSV EXPORT */

function exportEngineeringCSV(){

  if(!activeProject) return;

  const s = SWEngineering.settings(
    activeProject
  );

  const selected =
    activeProject.cabinets.find(
      c=>c.id===engineeringSelection
    );

  const result = selected
    ? SWEngineering.calculate(selected,s)
    : SWEngineering.calculateProject(
        activeProject
      );

  const rows = [[
    'Cabinet',
    'Component',
    'Quantity',
    'Length Inches',
    'Width Inches',
    'Thickness Inches',
    'Material'
  ]];

  result.parts.forEach(p=>{

    rows.push([
      p.cabinet,
      p.name,
      p.qty,
      p.length,
      p.width,
      p.thickness,
      p.material
    ]);

  });

  const csv = rows.map(row=>

    row.map(value=>
      '"'+String(value)
        .replace(/"/g,'""')+'"'
    ).join(',')

  ).join('\r\n');

  const blob = new Blob(
    [csv],
    {type:'text/csv;charset=utf-8;'}
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');

  link.href = url;

  link.download =
    activeProject.name
      .replace(/[^a-z0-9_-]/gi,'_')+
    '_cut_list.csv';

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(()=>{
    URL.revokeObjectURL(url);
  },1000);

}

/* END CABINET ENGINEERING ENGINE */
