/* =========================================
   SAUCY WOODS CABINET PRO 2.0
   ALPHA 4 - EXPLODED CABINET ASSEMBLIES
   ========================================= */

(() => {

  const state = {
    cabinetId: null,
    explosion: 12,
    yaw: -0.65,
    pitch: 0.45,
    zoom: 1,
    selected: null,
    parts: []
  };

  function buildParts(c,s,result){

    const W = Number(c.width);
    const OH = Number(c.height);
    const OD = Number(c.depth);

    const T = Number(s.plywoodThickness);
    const F = Number(s.faceFrameWidth);
    const FT = Number(s.faceFrameThickness);

    const face =
      (c.construction || s.construction)
      !== 'frameless';

    const toe = Number(c.elevation || 0) === 0
      ? Number(s.toeKickHeight) : 0;

    const H = OH - toe;
    const D = OD - (face ? FT : 0);

    const parts = [];

    function add(p,i,w,h,d,x,y,z,ex,ey,ez){

      parts.push({
        id:parts.length,
        name:p.name,
        material:p.material,
        length:p.length,
        width:p.width,
        thickness:p.thickness,
        w,h,d,x,y,z,ex,ey,ez,
        index:i
      });

    }

    result.parts.forEach(p=>{

      for(let i=0;i<p.qty;i++){

        const L = p.length;
        const B = p.width;
        const t = p.thickness;

        switch(p.name){

          case 'Cabinet side':

            add(p,i,t,L,B,
              i===0 ? -W/2+t/2 : W/2-t/2,
              toe+H/2,0,
              i===0 ? -1 : 1,0,0);
            break;

          case 'Bottom - dadoed':

            add(p,i,L,t,B,
              0,toe+t/2,
              D/2-B/2,
              0,-1,0);
            break;

          case 'Cabinet top':

            add(p,i,L,t,B,
              0,OH-t/2,
              D/2-B/2,
              0,1,0);
            break;

          case 'Top stretcher':

            add(p,i,L,t,B,
              0,OH-t/2,
              i===0 ? -D/2+B/2 : D/2-B/2,
              0,1,i===0 ? -0.5 : 0.5);
            break;

          case 'Recessed back':

            add(p,i,B,L,t,
              0,toe+H/2,
              -D/2+Number(s.backRecess)+t/2,
              0,0,-1);
            break;

          case 'Adjustable shelf':

            add(p,i,L,t,B,
              0,toe+H*(i+1)/(p.qty+1),
              D/2-B/2-Number(s.shelfSetback),
              0,0.25*(i+1),0.8);
            break;

          case 'Toe kick front and rear':

            add(p,i,L,B,t,
              0,toe/2,
              i===0
                ? D/2-Number(s.toeKickSetback)-t/2
                : -D/2+t/2,
              0,-0.7,i===0 ? 0.8 : -0.8);
            break;

          case 'Toe kick ends':

            add(p,i,t,B,L,
              i===0 ? -W/2+t/2 : W/2-t/2,
              toe/2,
              -Number(s.toeKickSetback)/2,
              i===0 ? -0.8 : 0.8,-0.7,0);
            break;

          case 'Face frame stile':

            add(p,i,B,L,t,
              i===0 ? -W/2+B/2 : W/2-B/2,
              toe+H/2,D/2+t/2,
              i===0 ? -0.7 : 0.7,0,1);
            break;

          case 'Face frame rail':

            add(p,i,L,B,t,
              0,i===0 ? toe+B/2 : OH-B/2,
              D/2+t/2,
              0,i===0 ? -0.5 : 0.5,1);
            break;

          case 'Intermediate face frame rail':

            add(p,i,L,B,t,
              0,OH-H*(i+1)/(p.qty+1),
              D/2+t/2,
              0,0,1.2);
            break;

          default:

            /* Front and drawer components are
               displayed in an inspection area.
               Exact joinery placement is pending. */

            const n = parts.filter(
              q=>q.inspection
            ).length;

            add(p,i,B,L,t,
              W/2+12+(n%4)*14,
              OH/2+Math.floor(n/4)*10,
              D/2+5,
              0.3,0.1,0.5);

            parts[parts.length-1].inspection = true;

        }

      }

    });

    return parts;

  }

  function colorFor(p){

    if(p.id===state.selected){
      return '#e7a73e';
    }

    if(p.material==='Hardwood'){
      return '#98704b';
    }

    if(p.material==='Back plywood'){
      return '#d7c7a9';
    }

    if(p.material==='Drawer plywood'){
      return '#e4d3ad';
    }

    if(p.material==='Door panel'){
      return '#b58b60';
    }

    return '#c8ae84';

  }

  function projectPoint(x,y,z){

    const cy = Math.cos(state.yaw);
    const sy = Math.sin(state.yaw);

    const cp = Math.cos(state.pitch);
    const sp = Math.sin(state.pitch);

    const X = x*cy-z*sy;
    const Z = x*sy+z*cy;

    return {
      x:X,
      y:-y*cp+Z*sp,
      z:y*sp+Z*cp
    };

  }

  function draw(){

    const svg = document.getElementById(
      'assemblyDrawing'
    );

    if(!svg) return;

    const c = activeProject.cabinets.find(
      c=>c.id===state.cabinetId
    );

    if(!c) return;

    const polygons = [];

    const faces = [
      [0,1,2,3],
      [4,5,6,7],
      [0,1,5,4],
      [2,3,7,6],
      [0,3,7,4],
      [1,2,6,5]
    ];

    state.parts.forEach(p=>{

      const e = state.explosion;

      const x = p.x+p.ex*e;
      const y = p.y+p.ey*e-c.height/2;
      const z = p.z+p.ez*e;

      const a = p.w/2;
      const b = p.h/2;
      const d = p.d/2;

      const vertices = [
        [-a,-b,-d],
        [ a,-b,-d],
        [ a, b,-d],
        [-a, b,-d],
        [-a,-b, d],
        [ a,-b, d],
        [ a, b, d],
        [-a, b, d]
      ].map(v=>projectPoint(
        x+v[0],y+v[1],z+v[2]
      ));

      faces.forEach((face,i)=>{

        const points = face.map(
          n=>vertices[n]
        );

        polygons.push({
          id:p.id,
          points,
          depth:points.reduce(
            (sum,v)=>sum+v.z,0
          )/4,
          color:colorFor(p),
          shade:[0.78,1,0.82,1.12,0.9,0.7][i]
        });

      });

    });

    polygons.sort(
      (a,b)=>a.depth-b.depth
    );

    const points = polygons.flatMap(
      p=>p.points
    );

    if(!points.length){

      svg.innerHTML = `
        <text x="200" y="200"
          text-anchor="middle">
          No engineered components
        </text>
      `;

      svg.setAttribute(
        'viewBox','0 0 400 400'
      );

      return;

    }

    const minX = Math.min(
      ...points.map(p=>p.x)
    );

    const maxX = Math.max(
      ...points.map(p=>p.x)
    );

    const minY = Math.min(
      ...points.map(p=>p.y)
    );

    const maxY = Math.max(
      ...points.map(p=>p.y)
    );

    const width = (maxX-minX+20)/state.zoom;
    const height = (maxY-minY+20)/state.zoom;

    svg.setAttribute('viewBox',`
      ${(minX+maxX-width)/2}
      ${(minY+maxY-height)/2}
      ${width}
      ${height}
    `);

    svg.innerHTML = polygons.map(p=>`

      <polygon
        data-part="${p.id}"
        points="${p.points.map(
          v=>v.x+','+v.y
        ).join(' ')}"
        fill="${p.color}"
        stroke="#493c2d"
        stroke-width="0.15"
        style="filter:brightness(${p.shade})"
      />

    `).join('');

  }

  function showPart(){

    const panel = document.getElementById(
      'assemblyPartDetails'
    );

    if(!panel) return;

    const p = state.parts.find(
      p=>p.id===state.selected
    );

    if(!p){

      panel.innerHTML = `
        <h3>Component Inspector</h3>
        <p>Select a component to inspect it.</p>
      `;

      return;

    }

    panel.innerHTML = `

      <h3>${escapeHTML(p.name)}</h3>

      <p>Material: ${escapeHTML(p.material)}</p>

      <p>Length: ${formatMeasurement(p.length)}</p>

      <p>Width: ${formatMeasurement(p.width)}</p>

      <p>Thickness:
        ${formatMeasurement(p.thickness)}
      </p>

      <small>Verify dimensions before cutting.</small>

    `;

  }

  function selectPart(id){

    state.selected = Number(id);

    draw();
    showPart();

  }

  function bindControls(){

    const svg = document.getElementById(
      'assemblyDrawing'
    );

    let drag = null;

    svg.addEventListener('pointerdown',e=>{

      drag = {
        x:e.clientX,
        y:e.clientY,
        startX:e.clientX,
        startY:e.clientY,
        part:e.target.dataset.part,
        moved:false
      };

      svg.setPointerCapture(e.pointerId);

    });

    svg.addEventListener('pointermove',e=>{

      if(!drag) return;

      const dx = e.clientX-drag.x;
      const dy = e.clientY-drag.y;

      if(
        Math.abs(e.clientX-drag.startX)+
        Math.abs(e.clientY-drag.startY)>5
      ){
        drag.moved = true;
      }

      if(!drag.moved) return;

      state.yaw += dx*0.012;

      state.pitch = Math.max(
        -1.4,Math.min(
          1.4,state.pitch+dy*0.012
        )
      );

      drag.x = e.clientX;
      drag.y = e.clientY;

      draw();

    });

    svg.addEventListener('pointerup',()=>{

      if(
        drag &&
        !drag.moved &&
        drag.part!==undefined
      ){
        selectPart(drag.part);
      }

      drag = null;

    });

    svg.addEventListener('pointercancel',()=>{
      drag = null;
    });

    svg.addEventListener('wheel',e=>{

      e.preventDefault();

      changeZoom(e.deltaY>0 ? -0.1 : 0.1);

    },{passive:false});

  }

  function changeZoom(amount){

    state.zoom = Math.max(
      0.5,Math.min(4,state.zoom+amount)
    );

    draw();

  }

  function setExplosion(value){

    state.explosion = Number(value);

    const slider = document.getElementById(
      'assemblyExplosion'
    );

    if(slider){
      slider.value = state.explosion;
    }

    draw();

  }

  function resetView(){

    state.yaw = -0.65;
    state.pitch = 0.45;
    state.zoom = 1;

    draw();

  }

  function open(id){

    if(!activeProject){

      showProjects();
      return;

    }

    if(!activeProject.cabinets.length){

      alert('Add a cabinet to your project first.');

      openDesigner();
      return;

    }

    const c = activeProject.cabinets.find(
      c=>c.id===(id||state.cabinetId)
    ) || activeProject.cabinets[0];

    state.cabinetId = c.id;
    state.selected = null;

    const s = SWEngineering.settings(
      activeProject
    );

    const result = SWEngineering.calculate(
      c,s
    );

    state.parts = buildParts(c,s,result);

    showWorkspace(`

      <div class="toolbar">

        <button onclick="showHome()">
          Home
        </button>

        <button onclick="openDesigner()">
          Floor Plan
        </button>

        <button onclick="open3DViewer()">
          3D View
        </button>

        <button onclick="openEngineering()">
          Engineering
        </button>

      </div>

      <h2>Exploded Cabinet Assemblies</h2>

      <div class="panel">

        <label>Select Cabinet</label>

        <select onchange="
          openAssemblies(this.value)
        ">

          ${activeProject.cabinets.map(item=>`

            <option
              value="${escapeHTML(item.id)}"
              ${item.id===c.id?'selected':''}>

              ${escapeHTML(item.label)}
              — ${escapeHTML(item.name)}

            </option>

          `).join('')}

        </select>

        <p>
          ${formatMeasurement(c.width)}
          × ${formatMeasurement(c.height)}
          × ${formatMeasurement(c.depth)}
        </p>

        <strong>
          ${state.parts.length} Components
        </strong>

      </div>

      <div class="panel">

        <h3>Assembly Controls</h3>

        <div class="toolbar">

          <button onclick="
            SWAssemblies.setExplosion(0)
          ">
            Assembled
          </button>

          <button onclick="
            SWAssemblies.setExplosion(18)
          ">
            Exploded
          </button>

          <button onclick="
            SWAssemblies.resetView()
          ">
            Reset View
          </button>

        </div>

        <label>Explosion Distance</label>

        <input
          id="assemblyExplosion"
          type="range"
          min="0"
          max="35"
          step="1"
          value="${state.explosion}"
          oninput="
            SWAssemblies.setExplosion(this.value)
          "
          style="width:100%"
        >

        <div class="toolbar">

          <button onclick="
            SWAssemblies.changeZoom(-0.2)
          ">
            − Zoom
          </button>

          <button onclick="
            SWAssemblies.changeZoom(0.2)
          ">
            + Zoom
          </button>

        </div>

        <small>
          Drag to rotate. Tap a part to inspect.
        </small>

      </div>

      <div style="
        background:#eeece5;
        border-radius:12px;
        overflow:hidden;
        border:1px solid #777;
      ">

        <svg
          id="assemblyDrawing"
          xmlns="http://www.w3.org/2000/svg"
          style="
            width:100%;
            height:480px;
            display:block;
            touch-action:none;
            user-select:none;
          "
        ></svg>

      </div>

      <div class="panel"
        id="assemblyPartDetails">
      </div>

      <div class="panel">

        <h3>Individual Components</h3>

        ${state.parts.map(p=>`

          <button
            onclick="SWAssemblies.selectPart(${p.id})"
            style="
              width:100%;
              text-align:left;
              margin-bottom:6px;
              padding:12px;
            "
          >

            <strong>
              ${p.id+1}.
              ${escapeHTML(p.name)}
            </strong>

            <div style="
              font-size:12px;
              margin-top:5px;
            ">

              ${formatMeasurement(p.length)}
              × ${formatMeasurement(p.width)}
              × ${formatMeasurement(p.thickness)}

            </div>

          </button>

        `).join('')}

      </div>

      <div class="panel">

        <h3>Engineering Review</h3>

        <p>
          Conceptual assembly visualization.
          Joinery machining is not represented.
          Door and drawer components are displayed
          separately for inspection.
        </p>

        ${result.warnings.map(w=>`

          <p>⚠ ${escapeHTML(w)}</p>

        `).join('')}

      </div>

    `);

    draw();
    showPart();
    bindControls();

  }

  window.SWAssemblies = {
    open,
    draw,
    selectPart,
    setExplosion,
    changeZoom,
    resetView
  };

  window.openAssemblies = open;

})();

/* END ALPHA 4 EXPLODED ASSEMBLIES */
