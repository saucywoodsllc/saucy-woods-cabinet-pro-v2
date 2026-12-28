
/* SAUCY WOODS CABINET PRO 2.0
   ALPHA 8 - CUSTOM CABINET BUILDER
   PHASE 1 - COMPARTMENT EDITOR
*/

const SWCustomCabinet = (() => {

  const STORAGE = 'sw_custom_cabinets_v1';

  let cabinet = null;
  let selected = null;
  let message = '';

  const colors = {
    empty: '#e8dfd0',
    door: '#bc986b',
    double: '#bc986b',
    drawer: '#c9a779',
    open: '#f5efe5',
    glass: '#a8c4c8'
  };

  const types = {
    empty: 'Empty Opening',
    door: 'Single Door',
    double: 'Double Doors',
    drawer: 'Drawer',
    open: 'Open Shelving',
    glass: 'Glass Door'
  };

  function uid(){
    return Date.now().toString(36) +
      Math.random().toString(36).slice(2,8);
  }

  function number(v){
    return Math.round(v * 64) / 64;
  }

  function create(type='base'){

    const presets = {
      base: [36,34.5,24,4],
      upper: [36,30,12,0],
      tall: [30,84,24,4],
      island: [36,34.5,24,4],
      blank: [36,36,24,0]
    };

    const [w,h,d,t] =
      presets[type] || presets.base;

    cabinet = {
      id: uid(),
      name: 'Custom Cabinet',
      type,
      width: w,
      height: h,
      depth: d,
      toeKick: t,
      frameWidth: 1.5,
      faceFrameWidth: 1.5,
      faceFrameThickness: 0.75,
      overlay: 0.75,
      doorGap: 0.125,
      construction: 'face',
      finish: 'oak',
      compartments: [{
        id: uid(),
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        type: 'empty',
        shelves: 0
      }]
    };

    selected = cabinet.compartments[0].id;
    message = '';

    render();

  }

  function open(){

    if(!cabinet){
      create('base');
      return;
    }

    render();

  }

  function current(){

    return cabinet.compartments.find(
      c => c.id === selected
    );

  }

  function choose(id){

    selected = id;
    message = '';
    render();

  }

  function update(key,value){

        if([
      'width','height','depth',
      'toeKick','frameWidth',
      'faceFrameThickness',
      'overlay','doorGap'
    ].includes(key)){

      value = readMeasurement(value);

      if(!Number.isFinite(value) ||
        value < 0 ||
        (['width','height','depth']
          .includes(key) && value < 1)){

        alert('Enter a valid measurement.');
        render();
        return;

      }

      if(
        (key==='toeKick' &&
          value>=cabinet.height) ||
        (key==='height' &&
          value<=cabinet.toeKick)
      ){

        alert('Cabinet height must exceed toe kick.');
        render();
        return;

      }

    }

        cabinet[key] = value;

    if(key === 'frameWidth'){
      cabinet.faceFrameWidth = value;
    }

    render();
  }

  function assign(type){

    const c = current();

    if(!c) return;

    c.type = type;
    render();

  }

  function shelves(value){

    const c = current();

    if(!c) return;

    c.shelves = Math.max(
      0,Math.min(20,Math.floor(Number(value)||0))
    );

    render();

  }

  function split(direction){

    const c = current();

    if(!c){

      alert('Select a compartment first.');
      return;

    }

    const horizontal =
      direction === 'horizontal';

    const total = horizontal
      ? c.h * (cabinet.height-cabinet.toeKick)
      : c.w * cabinet.width;

    const input =
      document.getElementById('swSplitSize');

    let amount = input && input.value.trim()
      ? readMeasurement(input.value)
      : total/2;

    if(!Number.isFinite(amount) ||
      amount<=0 || amount>=total){

      alert('Split must be inside the opening.');
      return;

    }

    const ratio = amount/total;

    const a = {...c,id:uid()};
    const b = {...c,id:uid()};

    if(horizontal){

      a.h = c.h*ratio;
      b.y = c.y+a.h;
      b.h = c.h-a.h;

    }else{

      a.w = c.w*ratio;
      b.x = c.x+a.w;
      b.w = c.w-a.w;

    }

    cabinet.compartments =
      cabinet.compartments.flatMap(item =>
        item.id===c.id ? [a,b] : [item]
      );

    selected = a.id;
    message = '';
    render();

  }

  function merge(){

    const c = current();

    if(!c) return;

    const near = (a,b) =>
      Math.abs(a-b)<0.000001;

    const neighbor =
      cabinet.compartments.find(o=>{

        if(o.id===c.id) return false;

        const side =
          near(o.y,c.y) &&
          near(o.h,c.h) &&
          (
            near(o.x+o.w,c.x) ||
            near(c.x+c.w,o.x)
          );

        const stacked =
          near(o.x,c.x) &&
          near(o.w,c.w) &&
          (
            near(o.y+o.h,c.y) ||
            near(c.y+c.h,o.y)
          );

        return side || stacked;

      });

    if(!neighbor){

      alert('No matching adjacent compartment.');
      return;

    }

    const x = Math.min(c.x,neighbor.x);
    const y = Math.min(c.y,neighbor.y);

    const right = Math.max(
      c.x+c.w,neighbor.x+neighbor.w
    );

    const bottom = Math.max(
      c.y+c.h,neighbor.y+neighbor.h
    );

    const combined = {
      ...c,
      x,y,
      w:right-x,
      h:bottom-y,
      type:'empty',
      shelves:0
    };

    cabinet.compartments =
      cabinet.compartments
        .filter(o=>
          o.id!==c.id &&
          o.id!==neighbor.id
        );

    cabinet.compartments.push(combined);

    selected = combined.id;
    render();

  }

  function reset(){

    if(!confirm(
      'Remove all compartment divisions?'
    )) return;

    cabinet.compartments = [{
      id:uid(),
      x:0,y:0,w:1,h:1,
      type:'empty',
      shelves:0
    }];

    selected = cabinet.compartments[0].id;

    render();

  }

  function drawing(){

    const scale = Math.min(
      300/cabinet.width,
      330/cabinet.height
    );

    const W = cabinet.width*scale;
    const H = cabinet.height*scale;

    const toe = cabinet.toeKick*scale;
    const body = H-toe;

    const ox = (400-W)/2;
    const oy = 45;

    let parts = '';

    cabinet.compartments.forEach(c=>{

      const x = ox+c.x*W;
      const y = oy+c.y*body;
      const w = c.w*W;
      const h = c.h*body;

      const active = c.id===selected;

      const inset = Math.min(
        3,w/8,h/8
      );

      parts += `
        <g onclick="SWCustomCabinet.choose('${c.id}')"
          style="cursor:pointer">

          <rect
            x="${x+inset}"
            y="${y+inset}"
            width="${w-inset*2}"
            height="${h-inset*2}"
            fill="${colors[c.type]}"
            stroke="${active?'#e6a33a':'#624b34'}"
            stroke-width="${active?3:1.5}"
          />
      `;
if(interiorView && c.type!=='drawer'){

  const interior = getInterior(c);

  const pad = Math.min(5,w/8,h/8);

  parts += `
    <rect
      x="${x+pad}"
      y="${y+pad}"
      width="${w-pad*2}"
      height="${h-pad*2}"
      fill="#eee5d7"
      stroke="#806345"
    />
  `;

  for(let i=1;i<=c.shelves;i++){

    const sy = y+h*i/(c.shelves+1);

    parts += `
      <rect
        x="${x+pad}"
        y="${sy}"
        width="${w-pad*2}"
        height="3"
        fill="#94704c"
      />
    `;

  }

  if(interior.coatRod){

    const ry = y+Math.min(
      h-pad,
      Math.max(pad,interior.rodOffset*scale)
    );

    parts += `
      <line
        x1="${x+pad}"
        y1="${ry}"
        x2="${x+w-pad}"
        y2="${ry}"
        stroke="#777777"
        stroke-width="4"
        stroke-linecap="round"
      />
    `;

  }

  const count = Math.max(
    0,Math.min(20,Math.floor(Number(interior.pullouts)||0))
  );

  if(count>0){

    const dh = Math.min(
      (Number(interior.pulloutHeight)||6)*scale,
      (h-pad*2)/(count*1.5)
    );

    for(let i=0;i<count;i++){

      const dy = y+h-pad-dh-i*(dh*1.5);

      parts += `
        <rect
          x="${x+pad}"
          y="${dy}"
          width="${w-pad*2}"
          height="${dh}"
          fill="#c9a779"
          stroke="#624b34"
          stroke-width="1.5"
        />
      `;

    }

  }

  parts += '</g>';

  return;

}
      if([
        'door','double','glass'
      ].includes(c.type)){

        const count =
          c.type==='double'?2:1;

        const dw = w/count;

        for(let i=0;i<count;i++){

          const dx = x+i*dw;

          const f = Math.min(
            10,dw/5,h/5
          );

          parts += `
            <rect
              x="${dx+f}"
              y="${y+f}"
              width="${dw-f*2}"
              height="${h-f*2}"
              fill="none"
              stroke="#806345"
              pointer-events="none"
            />

            <rect
              x="${dx+dw-9}"
              y="${y+h/2-8}"
              width="3"
              height="16"
              rx="1.5"
              fill="#8c7037"
              pointer-events="none"
            />
          `;

        }

        if(count===2){

          parts += `
            <line
              x1="${x+w/2}"
              y1="${y}"
              x2="${x+w/2}"
              y2="${y+h}"
              stroke="#624b34"
              pointer-events="none"
            />
          `;

        }

      }

      if(c.type==='drawer'){

        const handle =
          Math.min(35,w*0.4);

        parts += `
          <rect
            x="${x+w/2-handle/2}"
            y="${y+Math.min(12,h/3)}"
            width="${handle}"
            height="4"
            rx="2"
            fill="#8c7037"
            pointer-events="none"
          />
        `;

      }

      if(c.type==='open'){

        for(let i=1;i<=c.shelves;i++){

          const sy =
            y+h*i/(c.shelves+1);

          parts += `
            <rect
              x="${x+3}"
              y="${sy}"
              width="${Math.max(0,w-6)}"
              height="3"
              fill="#94704c"
              pointer-events="none"
            />
          `;

        }

      }

      if(w>65 && h>35){

        parts += `
          <text
            x="${x+w/2}"
            y="${y+h/2+5}"
            font-size="10"
            text-anchor="middle"
            fill="#493723"
            pointer-events="none">

            ${types[c.type]}

          </text>
        `;

      }

      parts += '</g>';

    });

    return `
      <svg viewBox="0 0 400 ${H+95}"
        style="width:100%;max-height:540px;
        background:#f1ede5;
        border-radius:10px">

        <rect
          x="${ox}"
          y="${oy}"
          width="${W}"
          height="${H}"
          fill="#806345"
          stroke="#483624"
          stroke-width="2"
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

        <g stroke="#655b50" fill="none">

          <path d="
            M${ox} 20
            V35
            M${ox+W} 20
            V35
            M${ox} 27
            H${ox+W}
          "/>

        </g>

        <text
          x="200"
          y="17"
          text-anchor="middle"
          font-size="12"
          fill="#493723">

          ${formatMeasurement(cabinet.width)}

        </text>

        <text
          x="200"
          y="${oy+H+25}"
          text-anchor="middle"
          font-size="12"
          fill="#493723">

          Height:
          ${formatMeasurement(cabinet.height)}
          |
          Depth:
          ${formatMeasurement(cabinet.depth)}

        </text>

      </svg>
    `;

  }

  function field(label,key){

    return `
      <label>${label}</label>
      <input
        value="${escapeHTML(
          formatMeasurement(cabinet[key])
        )}"
        onchange="
          SWCustomCabinet.update(
            '${key}',this.value
          )
        "
      >
    `;

  }

  function render(){

    const c = current();

    showWorkspace(`

      <div class="toolbar">

        <button onclick="showHome()">
          Home
        </button>

        <button onclick="SWCustomCabinet.library()">
          Custom Library
        </button>

        <button onclick="SWCustomCabinet.save()">
          Save Cabinet
        </button>

      </div>

      <h2>Custom Cabinet Builder</h2>

      <div class="panel">

        <h3>Starting Template</h3>

        <div class="toolbar">

          <button onclick="SWCustomCabinet.create('base')">
            Base
          </button>

          <button onclick="SWCustomCabinet.create('upper')">
            Upper
          </button>

          <button onclick="SWCustomCabinet.create('tall')">
            Tall
          </button>

          <button onclick="SWCustomCabinet.create('island')">
            Island
          </button>

          <button onclick="SWCustomCabinet.create('blank')">
            Blank
          </button>

        </div>

        <label>Cabinet Name</label>

        <input
          value="${escapeHTML(cabinet.name)}"
          onchange="
            SWCustomCabinet.update(
              'name',this.value
            )
          "
        >

        <div class="form-grid">

          ${field('Width','width')}
          ${field('Height','height')}
          ${field('Depth','depth')}
          ${field('Toe Kick','toeKick')}
          ${field('Face Frame Width','frameWidth')}
          ${field('Face Frame Thickness','faceFrameThickness')}
          ${field('Door & Drawer Overlay','overlay')}
          ${field('Door Gap','doorGap')}

          <label>Construction</label>

          <select onchange="
            SWCustomCabinet.update(
              'construction',this.value
            )
          ">

            <option value="face"
              ${cabinet.construction==='face'
                ?'selected':''}>
              Face Frame
            </option>

            <option value="frameless"
              ${cabinet.construction==='frameless'
                ?'selected':''}>
              Frameless
            </option>

          </select>

        </div>

      </div>

      <div class="panel">

        <h3>Interactive Front Elevation</h3>

        <p>
          Tap a compartment to select it.
          The selected compartment has
          a gold outline.
        </p>

    <div class="toolbar">
  <button onclick="SWCustomCabinet.toggleInterior()">
    ${interiorView ? 'Show Exterior' : 'Show Interior'}
  </button>
</div>

${drawing()}

      </div>

      <div class="panel">

        <h3>Selected Compartment</h3>

        ${c?`

          <p>
            Width:
            ${formatMeasurement(
              number(c.w*cabinet.width)
            )}
            |
            Height:
            ${formatMeasurement(
              number(c.h*(
                cabinet.height-cabinet.toeKick
              ))
            )}
          </p>

          <label>Compartment Type</label>

          <select onchange="
            SWCustomCabinet.assign(this.value)
          ">

            ${Object.entries(types)
              .map(([key,name])=>`
                <option value="${key}"
                  ${c.type===key?'selected':''}>
                  ${name}
                </option>
              `).join('')}

          </select>

          <label>Adjustable Shelves</label>

          <input
            type="number"
            min="0"
            max="20"
            value="${c.shelves}"
            onchange="
              SWCustomCabinet.shelves(this.value)
            "
          >
${interiorControls(c)}
          <h3>Divide Compartment</h3>

          <label>
            Distance from left or top edge
          </label>

          <input
            id="swSplitSize"
            placeholder="Blank = equal split"
          >

          <div class="toolbar">

            <button onclick="
              SWCustomCabinet.split('vertical')
            ">
              Vertical Split
            </button>

            <button onclick="
              SWCustomCabinet.split('horizontal')
            ">
              Horizontal Split
            </button>

            <button onclick="
              SWCustomCabinet.merge()
            ">
              Merge Adjacent
            </button>

          </div>

        `:'Select a compartment.'}

      </div>

      <div class="panel">

        <h3>Cabinet Summary</h3>

        <p>
          Compartments:
          ${cabinet.compartments.length}
        </p>

        <p>
          Doors:
          ${cabinet.compartments.reduce(
            (sum,c)=>sum+
              (c.type==='double'?2:
              ['door','glass'].includes(c.type)?1:0),
            0
          )}
        </p>

        <p>
          Drawers:
          ${cabinet.compartments.filter(
            c=>c.type==='drawer'
          ).length}
        </p>

        <p>
          Shelves:
          ${cabinet.compartments.reduce(
            (sum,c)=>sum+c.shelves,0
          )}
        </p>

        <button class="action primary"
          onclick="SWCustomCabinet.save()">
          Save to Custom Library
        </button>

        <button class="action"
          onclick="SWCustomCabinet.reset()">
          Clear All Divisions
        </button>

        <p>${escapeHTML(message)}</p>

        <p><small>
          Conceptual elevation dimensions.
          Face frame, overlay and joinery
          deductions are not yet calculated.
        </small></p>

      </div>

    `);

  }

  function getLibrary(){

    try{

      return JSON.parse(
        localStorage.getItem(STORAGE)||'[]'
      );

    }catch(error){

      return [];

    }

  }

  function save(){

    const list = getLibrary();

    const index = list.findIndex(
      c=>c.id===cabinet.id
    );

    const copy =
      JSON.parse(JSON.stringify(cabinet));

    if(index>=0){

      list[index] = copy;

    }else{

      list.push(copy);

    }

    try{

      localStorage.setItem(
        STORAGE,JSON.stringify(list)
      );

      message = 'Custom cabinet saved.';
      render();

    }catch(error){

      alert('Unable to save cabinet.');

    }

  }

  function load(id){

    const item = getLibrary().find(
      c=>c.id===id
    );

    if(!item) return;

    cabinet = JSON.parse(JSON.stringify(item));

cabinet.frameWidth = cabinet.frameWidth ?? cabinet.faceFrameWidth ?? 1.5;
cabinet.faceFrameWidth = cabinet.frameWidth;
cabinet.faceFrameThickness = cabinet.faceFrameThickness ?? 0.75;
cabinet.overlay = cabinet.overlay ?? 0.75;
cabinet.doorGap = cabinet.doorGap ?? 0.125;
    selected =
      cabinet.compartments[0]?.id;

    message = '';
    render();

  }

  function remove(id){

    if(!confirm(
      'Delete this saved custom cabinet?'
    )) return;

    localStorage.setItem(
      STORAGE,
      JSON.stringify(
        getLibrary().filter(c=>c.id!==id)
      )
    );

    library();

  }

  function library(){

    const list = getLibrary();

    showWorkspace(`

      <div class="toolbar">

        <button onclick="SWCustomCabinet.open()">
          Back to Builder
        </button>

        <button onclick="showHome()">
          Home
        </button>

      </div>

      <h2>Custom Cabinet Library</h2>

      ${list.length?list.map(c=>`

        <div class="panel">

          <h3>${escapeHTML(c.name)}</h3>

          <p>
            ${formatMeasurement(c.width)}
            ×
            ${formatMeasurement(c.height)}
            ×
            ${formatMeasurement(c.depth)}
          </p>

          <p>
            ${c.compartments.length}
            compartments
          </p>

          <div class="toolbar">

            <button onclick="
              SWCustomCabinet.load('${c.id}')
            ">
              Edit Cabinet
            </button>

            <button onclick="
              SWCustomCabinet.remove('${c.id}')
            ">
              Delete
            </button>

          </div>

        </div>

      `).join(''):`
        <div class="panel">
          No custom cabinets saved yet.
        </div>
      `}

    `);

  }

  /* ALPHA 11 - INTERIOR FEATURES */

  let interiorView = false;

  function getInterior(c){

    if(!c.interior){

      c.interior = {
        coatRod: false,
        rodOffset: 4,
        pullouts: 0,
        pulloutHeight: 6,
        dividers: 0
      };

    }

    return c.interior;

  }

  function updateInterior(key,value){

    const c = current();

    if(!c) return;

    const interior = getInterior(c);

    if(key === 'coatRod'){

      interior.coatRod = Boolean(value);

    }else{

      value = readMeasurement(value);

      if(!Number.isFinite(value) || value<0){

        alert('Enter a valid measurement.');
        render();
        return;

      }

      if(key === 'pullouts' ||
         key === 'dividers'){

        value = Math.min(
          10,Math.floor(value)
        );

      }

      interior[key] = value;

    }

    render();

  }

  function toggleInterior(){

    interiorView = !interiorView;

    render();

  }

  function interiorControls(c){

    if(!c || c.type === 'drawer') return '';

    const i = getInterior(c);

    return `

      <h3>Interior Accessories</h3>

      <label>Coat Rod</label>

      <select onchange="
        SWCustomCabinet.updateInterior(
          'coatRod',this.value==='yes'
        )
      ">
        <option value="no"
          ${!i.coatRod?'selected':''}>
          No Coat Rod
        </option>

        <option value="yes"
          ${i.coatRod?'selected':''}>
          Full Width Coat Rod
        </option>
      </select>

      ${i.coatRod?`

        <label>Rod Distance From Top</label>

        <input
          value="${escapeHTML(
            formatMeasurement(i.rodOffset)
          )}"
          onchange="
            SWCustomCabinet.updateInterior(
              'rodOffset',this.value
            )
          "
        >

      `:''}

      <label>Concealed Pull-Out Drawers</label>

      <input type="number"
        min="0" max="10"
        value="${i.pullouts}"
        onchange="
          SWCustomCabinet.updateInterior(
            'pullouts',this.value
          )
        "
      >

      <label>Pull-Out Drawer Height</label>

      <input
        value="${escapeHTML(
          formatMeasurement(i.pulloutHeight)
        )}"
        onchange="
          SWCustomCabinet.updateInterior(
            'pulloutHeight',this.value
          )
        "
      >

      <label>Interior Vertical Dividers</label>

      <input type="number"
        min="0" max="10"
        value="${i.dividers}"
        onchange="
          SWCustomCabinet.updateInterior(
            'dividers',this.value
          )
        "
      >

      <p><small>
        Interior accessories are conceptual.
        Verify clearances and hardware
        before fabrication.
      </small></p>

    `;

  }

  /* END INTERIOR FEATURE CONTROLS */


    return {
    updateInterior,
    toggleInterior,
    open,
    create,
    choose,
    update,
    assign,
    shelves,
    split,
    merge,
    reset,
    save,
    load,
    remove,
    library
  };

})();

function openCustomCabinet(){

  SWCustomCabinet.open();

}

/* END ALPHA 8 - PHASE 1 */
