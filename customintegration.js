
/* SAUCY WOODS CABINET PRO 2.0
   ALPHA 10 - CUSTOM CABINET INTEGRATION
   PHASE 1 - ROOM PLACEMENT
*/

const SWCustomIntegration = (() => {

  const STORAGE = 'sw_custom_cabinets_v1';

  function getLibrary(){

    try{

      const list = JSON.parse(
        localStorage.getItem(STORAGE) || '[]'
      );

      return Array.isArray(list) ? list : [];

    }catch(error){

      return [];

    }

  }

  function open(){

    if(!activeProject){

      alert('Create or open a project first.');
      showProjects();
      return;

    }

    const list = getLibrary();

    showWorkspace(`

      <div class="toolbar">

        <button onclick="openDesigner()">
          Return to Designer
        </button>

        <button onclick="showHome()">
          Home
        </button>

      </div>

      <h2>Custom Cabinet Library</h2>

      <p>
        Select a saved custom cabinet
        to place inside your project.
      </p>

      ${list.length ? list.map((c,i)=>`

        <div class="panel">

          <h3>${escapeHTML(c.name)}</h3>

          <p>
            Width: ${formatMeasurement(c.width)}
            <br>
            Height: ${formatMeasurement(c.height)}
            <br>
            Depth: ${formatMeasurement(c.depth)}
          </p>

          ${preview(c)}

          <p>
            ${c.compartments.length}
            compartments
          </p>

          <button class="action primary"
            onclick="SWCustomIntegration.place(${i})">
            Add to Room
          </button>

        </div>

      `).join('') : `

        <div class="panel">

          <p>No custom cabinets saved yet.</p>

          <button class="action"
            onclick="openCustomCabinet()">
            Create Custom Cabinet
          </button>

        </div>

      `}

    `);

  }

  function preview(c){

    const scale = Math.min(
      220/c.width,
      240/c.height
    );

    const W = c.width*scale;
    const H = c.height*scale;
    const toe = c.toeKick*scale;
    const body = H-toe;

    const ox = (280-W)/2;
    const oy = 15;

    const color =
      CABINET_FINISHES[c.finish]?.color
      || '#c5a77c';

    const parts = c.compartments.map(p=>{

      const x = ox+p.x*W;
      const y = oy+p.y*body;
      const w = p.w*W;
      const h = p.h*body;

      const gap = Math.min(2,w/5,h/5);

      let html = `

        <rect
          x="${x+gap}"
          y="${y+gap}"
          width="${w-gap*2}"
          height="${h-gap*2}"
          fill="${
            p.type==='open' ||
            p.type==='empty'
            ? '#eee5d7'
            : p.type==='glass'
            ? '#a8c4c8'
            : color
          }"
          stroke="#624b34"
        />

      `;

      if(p.type==='double'){

        html += `

          <line
            x1="${x+w/2}"
            y1="${y+gap}"
            x2="${x+w/2}"
            y2="${y+h-gap}"
            stroke="#624b34"
          />

        `;

      }

      if(p.type==='drawer'){

        html += `

          <rect
            x="${x+w*0.35}"
            y="${y+h*0.35}"
            width="${w*0.3}"
            height="${Math.min(3,h/5)}"
            rx="1"
            fill="#80652e"
          />

        `;

      }

      if(p.type==='open'){

        for(let i=1;i<=p.shelves;i++){

          const sy =
            y+h*i/(p.shelves+1);

          html += `

            <line
              x1="${x+gap}"
              y1="${sy}"
              x2="${x+w-gap}"
              y2="${sy}"
              stroke="#806345"
              stroke-width="2"
            />

          `;

        }

      }

      return html;

    }).join('');

    return `

      <svg viewBox="0 0 280 ${H+30}"
        style="
          width:100%;
          max-width:280px;
          background:#f1ede5;
          border-radius:8px;
        ">

        <rect
          x="${ox}"
          y="${oy}"
          width="${W}"
          height="${H}"
          fill="#806345"
        />

        ${parts}

        ${toe>0?`

          <rect
            x="${ox}"
            y="${oy+body}"
            width="${W}"
            height="${toe}"
            fill="#51483c"
          />

        `:''}

      </svg>

    `;

  }

  function place(index){

    if(!activeProject) return;

    const source = getLibrary()[index];

    if(!source){

      alert('Custom cabinet not found.');
      return;

    }

    const width = Number(source.width);
    const height = Number(source.height);
    const depth = Number(source.depth);
    const toe = Number(source.toeKick);
    const frame = Number(source.frameWidth);

    if(
      [width,height,depth].some(
        v=>!Number.isFinite(v)||v<=0
      ) ||
      !Number.isFinite(toe) ||
      toe<0 ||
      toe>=height ||
      !Number.isFinite(frame) ||
      frame<0 ||
      !Array.isArray(source.compartments) ||
      !source.compartments.length
    ){

      alert('Invalid custom cabinet dimensions.');
      return;

    }

    const presets = {

      base: 'double-base',
      upper: 'double-upper',
      tall: 'pantry',
      island: 'island',
      blank: 'bookcase'

    };

    const cabinet = createCabinet(
      presets[source.type] || 'double-base'
    );

    if(!cabinet) return;

    const compartments = JSON.parse(
      JSON.stringify(source.compartments)
    );

    const doors = compartments.reduce(
      (sum,c)=>sum+(
        c.type==='double' ? 2 :
        ['door','glass'].includes(c.type)
        ? 1 : 0
      ),0
    );

    const drawers = compartments.filter(
      c=>c.type==='drawer'
    ).length;

    const shelves = compartments.reduce(
      (sum,c)=>sum+(Number(c.shelves)||0),
      0
    );

    let number = 1;

    while(activeProject.cabinets.some(
      c=>c.label==='C'+
        String(number).padStart(2,'0')
    )){

      number++;

    }

    Object.assign(cabinet,{

      label:'C'+String(number).padStart(2,'0'),

      name:source.name,

      width,
      height,
      depth,

      finish:source.finish || 'oak',

      construction:
        source.construction || 'face',

      faceFrameWidth:frame,

faceFrameThickness:Number(
  source.faceFrameThickness ?? activeProject.settings.faceFrameThickness ?? 0.75
),

overlay:Number(
  source.overlay ?? activeProject.settings.overlay ?? 0.75
),

doorGap:Number(
  source.doorGap ?? activeProject.settings.doorGap ?? 0.125
),

toeKickHeight:toe,

      elevation:
        source.type==='upper' ? 54 : 0,

      doors,
      drawers,
      shelves,

      glass:compartments.some(
        c=>c.type==='glass'
      ),

      isCustom:true,

      customCabinetId:source.id,

      customType:source.type,

      compartments,

      customLayoutVersion:1,

      notes:
        'Custom compartment layout. ' +
        'Verify engineering before fabrication.'

    });

    if(!findCabinetPlacement(cabinet)){

      alert(
        'No automatic placement found. ' +
        'Check room dimensions and clearance.'
      );

      return;

    }

    activeProject.cabinets.push(cabinet);

    saveProject(false);

    designerLayer = 'all';

    openDesigner(cabinet.id);

  }

  function connect(){

    const layer = document.getElementById(
      'designerLayer'
    );

    if(!layer) return;

    const toolbar = layer.closest('.toolbar');

    if(!toolbar) return;

    if(document.getElementById(
      'swCustomLibraryButton'
    )) return;

    const button = document.createElement(
      'button'
    );

    button.id = 'swCustomLibraryButton';

    button.type = 'button';

    button.className = 'primary';

    button.textContent = 'Custom Cabinets';

    button.onclick = open;

    toolbar.appendChild(button);

  }

  /* Protect custom compartment quantities */

  function protectProperties(){

    const c = getCabinetById(
      selectedCabinetId
    );

    if(!c || !c.isCustom) return;

    [
      'propDoors',
      'propDrawers',
      'propShelves'
    ].forEach(id=>{

      const input =
        document.getElementById(id);

      if(input){

        input.readOnly = true;

        input.title =
          'Defined by custom compartment layout';

      }

    });

    const panel = document.getElementById(
      'cabinetProperties'
    );

    if(!panel) return;

    if(panel.querySelector(
      '#swCustomLayoutNotice'
    )) return;

    const notice = document.createElement('p');

    notice.id = 'swCustomLayoutNotice';

    notice.style.color = '#dfb784';

    notice.style.fontSize = '12px';

    notice.textContent =
      'Custom cabinet — compartment layout preserved. ' +
      '3D and engineering integration pending.';

    panel.prepend(notice);

  }

  let queued = false;

  function schedule(){

    if(queued) return;

    queued = true;

    requestAnimationFrame(()=>{

      queued = false;

      connect();

      protectProperties();

    });

  }

  const observer = new MutationObserver(
    schedule
  );

  observer.observe(document.body,{

    childList:true,

    subtree:true

  });

  schedule();

  return {

    open,
    place,
    getLibrary

  };

})();

/* END ALPHA 10 - PHASE 1 */
