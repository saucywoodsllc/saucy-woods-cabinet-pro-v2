
/* SAUCY WOODS CABINET PRO 2.0
   ALPHA 9 - AI CABINET DESIGNER
   FREE CHATGPT INTEGRATION
*/

const SWAICabinet = (() => {

  let imported = null;
  let description = '';

  const allowedTypes = [
    'empty',
    'door',
    'double',
    'drawer',
    'open',
    'glass'
  ];

  function uid(){

    return Date.now().toString(36) +
      Math.random().toString(36).slice(2,10);

  }

  function open(){

    showWorkspace(`

      <div class="toolbar">

        <button onclick="showHome()">
          Home
        </button>

        <button onclick="openCustomCabinet()">
          Custom Cabinet Builder
        </button>

      </div>

      <h2>AI Cabinet Designer</h2>

      <div class="panel">

        <h3>Design With AI</h3>

        <p>
          Describe your cabinet or use a
          hand-drawn sketch with ChatGPT.
          Import the generated design into
          Cabinet Pro.
        </p>

        <label>Describe Your Cabinet</label>

        <textarea
          id="swAIDescription"
          style="width:100%;min-height:180px"
          placeholder="Example: 48 inch base cabinet,
          three drawers on the left,
          two shaker doors on the right,
          24 inches deep..."
        >${escapeHTML(description)}</textarea>

        <button class="action primary"
          onclick="SWAICabinet.generate()">
          Generate ChatGPT Instructions
        </button>

        <div id="swAIInstructions"></div>

      </div>

      <div class="panel">

        <h3>Import AI Cabinet</h3>

        <p>
          Paste the cabinet JSON generated
          by ChatGPT below.
        </p>

        <textarea
          id="swAIImport"
          style="width:100%;min-height:240px"
          placeholder="Paste cabinet JSON here"
        ></textarea>

        <button class="action primary"
          onclick="SWAICabinet.validate()">
          Validate and Preview Cabinet
        </button>

        <button class="action"
          onclick="SWAICabinet.example()">
          Load Example Cabinet
        </button>

        <div id="swAIResult"></div>

      </div>

      <div class="panel">

        <h3>Sketch to Cabinet</h3>

        <p>
          1. Draw your cabinet on paper.
        </p>

        <p>
          2. Label the overall width,
          height and depth.
        </p>

        <p>
          3. Label drawer heights,
          door widths and partitions.
        </p>

        <p>
          4. Upload the sketch to ChatGPT
          with the generated instructions.
        </p>

        <p>
          5. Copy the returned JSON into
          the importer above.
        </p>

        <a href="https://chatgpt.com/"
          target="_blank"
          rel="noopener noreferrer"
          style="color:#dfb784">
          Open ChatGPT
        </a>

      </div>

    `);

  }

  function generate(){

    description =
      document.getElementById(
        'swAIDescription'
      ).value;

    const prompt = `
You are designing a custom cabinet
for Saucy Woods Cabinet Pro 2.0.

Convert my cabinet description or
attached hand-drawn sketch into
valid cabinet JSON.

CABINET DESCRIPTION:

${description || 'Use the attached sketch.'}

Return one JSON object only.
Do not include markdown fences.

Use this exact schema:

{
  "name": "Custom Cabinet",
  "type": "base",
  "width": 48,
  "height": 34.5,
  "depth": 24,
  "toeKick": 4,
  "frameWidth": 1.5,
  "faceFrameThickness": 0.75,
  "overlay": 0.75,
  "doorGap": 0.125,
  "construction": "face",
  "finish": "oak",
  "compartments": [
    {
      "x": 0,
      "y": 0,
      "w": 0.5,
      "h": 0.3333333333,
      "type": "drawer",
      "shelves": 0
    }
  ]
}

RULES:

Overall dimensions are in inches.

Cabinet type must be:
base, upper, tall, island or blank.

Construction must be:
face or frameless.

Compartment coordinates are normalized
between 0 and 1.

X increases from left to right.
Y increases from top to bottom.

The compartment area excludes the
toe kick.

w is the fraction of cabinet width.
h is the fraction of body height.

Allowed compartment types:
empty, door, double, drawer,
open, glass.

A double compartment represents
two doors.

Every drawer must have its own
compartment.

Compartments must not overlap.

Compartments must stay within
the cabinet boundaries.

Compartments must cover the entire
cabinet body.

Use empty compartments where needed.

Preserve the requested arrangement
and dimensions.

Do not invent missing critical
dimensions. Ask for clarification
when necessary.

For unspecified section sizes,
ask me or clearly identify assumptions
before generating the final JSON.

These are conceptual front elevation
dimensions, not manufacturing cut sizes.

Use the requested frameWidth, faceFrameThickness,
overlay and doorGap values.

Default values are examples only.

Overall height includes the toe kick.
Body height equals height minus toeKick.

Compartment boundaries represent the centerlines
of shared face frame rails and stiles.

For face frame construction, calculate finished
door and drawer front dimensions using the full
frame width at outside edges and half the frame
width at shared interior edges.

Add the applicable overlay to each opening edge.
Limit shared-edge overlay to half the frame width
minus half the required door gap.

When exact finished drawer front heights or equal
drawer fronts are requested, reverse calculate
the compartment dimensions to achieve those sizes.

Do not simply divide the cabinet body into equal
compartments when equal finished fronts are required.

Do not deduct joinery from compartment dimensions.
    `.trim();

    document.getElementById(
      'swAIInstructions'
    ).innerHTML = `

      <textarea
        id="swAIPrompt"
        style="width:100%;min-height:300px;
        margin-top:15px"
      ></textarea>

      <button class="action primary"
        onclick="SWAICabinet.copy()">
        Copy ChatGPT Instructions
      </button>

    `;

    document.getElementById(
      'swAIPrompt'
    ).value = prompt;

  }

  async function copy(){

    const input =
      document.getElementById('swAIPrompt');

    if(!input) return;

    try{

      await navigator.clipboard.writeText(
        input.value
      );

      alert('AI instructions copied.');

    }catch(error){

      input.focus();
      input.select();

      alert('Copy the selected text manually.');

    }

  }

  function parse(text){

    text = text.trim();

    text = text.replace(
      /^```(?:json)?\s*/i,''
    );

    text = text.replace(
      /\s*```$/,''
    );

    return JSON.parse(text);

  }

  function normalize(data){

    if(!data || typeof data !== 'object'){

      throw new Error(
        'Cabinet data must be a JSON object.'
      );

    }

    const cabinet = {

      id:uid(),

      name:String(
        data.name || 'AI Custom Cabinet'
      ).slice(0,100),

      type:String(data.type || 'base'),

      width:Number(data.width),

      height:Number(data.height),

      depth:Number(data.depth),

      toeKick:Number(data.toeKick ?? 4),

            frameWidth:Number(
        data.frameWidth ?? 1.5
      ),

      faceFrameWidth:Number(
        data.frameWidth ?? 1.5
      ),

      faceFrameThickness:Number(
        data.faceFrameThickness ?? 0.75
      ),

      overlay:Number(
        data.overlay ?? 0.75
      ),

      doorGap:Number(
        data.doorGap ?? 0.125
      ),

      construction:String(
        data.construction || 'face'
      ),

      finish:String(data.finish || 'oak'),

      compartments:[]

    };

    if(![
      'base','upper','tall','island','blank'
    ].includes(cabinet.type)){

      throw new Error('Invalid cabinet type.');

    }

    if(![
      'face','frameless'
    ].includes(cabinet.construction)){

      throw new Error(
        'Invalid construction type.'
      );

    }

    for(const key of [
      'width','height','depth'
    ]){

      if(
        !Number.isFinite(cabinet[key]) ||
        cabinet[key]<1 ||
        cabinet[key]>300
      ){

        throw new Error(
          'Invalid cabinet '+key
        );

      }

    }

    if(
      !Number.isFinite(cabinet.toeKick) ||
      cabinet.toeKick<0 ||
      cabinet.toeKick>=cabinet.height
    ){

      throw new Error('Invalid toe kick.');

    }

    if(
      !Number.isFinite(cabinet.frameWidth) ||
      cabinet.frameWidth<0 ||
      cabinet.frameWidth>=cabinet.width/2 ||
      cabinet.frameWidth>=
        (cabinet.height-cabinet.toeKick)/2
    ){

      throw new Error('Invalid face frame width.');

    }

    if(
      !Array.isArray(data.compartments) ||
      !data.compartments.length ||
      data.compartments.length>100
    ){

      throw new Error(
        'Provide between 1 and 100 compartments.'
      );

    }

     if(
      !Number.isFinite(cabinet.overlay) ||
      cabinet.overlay < 0 ||
      cabinet.overlay > 2
    ){
      throw new Error('Invalid overlay.');
    }

    if(
      !Number.isFinite(cabinet.faceFrameThickness) ||
      cabinet.faceFrameThickness <= 0 ||
      cabinet.faceFrameThickness > 2
    ){
      throw new Error('Invalid face frame thickness.');
    }

    if(
      !Number.isFinite(cabinet.doorGap) ||
      cabinet.doorGap < 0 ||
      cabinet.doorGap > 1
    ){
      throw new Error('Invalid door gap.');
    }

    const epsilon = 0.000001;

    cabinet.compartments =
      data.compartments.map((c,index)=>{

        if(!c || typeof c!=='object'){

          throw new Error(
            'Invalid compartment '+(index+1)
          );

        }

        const item = {

          id:uid(),

          x:Number(c.x),

          y:Number(c.y),

          w:Number(c.w),

          h:Number(c.h),

          type:String(c.type || 'empty'),

          shelves:Number(c.shelves ?? 0)

        };

        for(const key of ['x','y','w','h']){

          if(!Number.isFinite(item[key])){

            throw new Error(
              'Invalid compartment '+(index+1)
            );

          }

        }

        if(
          item.x<0 ||
          item.y<0 ||
          item.w<=0 ||
          item.h<=0 ||
          item.x+item.w>1+epsilon ||
          item.y+item.h>1+epsilon
        ){

          throw new Error(
            'Compartment '+(index+1)+
            ' exceeds cabinet boundaries.'
          );

        }

        if(!allowedTypes.includes(item.type)){

          throw new Error(
            'Unsupported compartment type.'
          );

        }

        if(
          !Number.isInteger(item.shelves) ||
          item.shelves<0 ||
          item.shelves>20
        ){

          throw new Error(
            'Invalid shelf quantity.'
          );

        }

        return item;

      });

    const parts = cabinet.compartments;

    for(let i=0;i<parts.length;i++){

      for(let j=i+1;j<parts.length;j++){

        const a=parts[i];
        const b=parts[j];

        const overlapX = Math.min(
          a.x+a.w,b.x+b.w
        )-Math.max(a.x,b.x);

        const overlapY = Math.min(
          a.y+a.h,b.y+b.h
        )-Math.max(a.y,b.y);

        if(
          overlapX>epsilon &&
          overlapY>epsilon
        ){

          throw new Error(
            'Compartments '+(i+1)+
            ' and '+(j+1)+' overlap.'
          );

        }

      }

    }

    const area = parts.reduce(
      (sum,c)=>sum+c.w*c.h,0
    );

    if(Math.abs(area-1)>epsilon){

      throw new Error(
        'Compartments must cover the entire cabinet body.'
      );

    }

    return cabinet;

  }

  function preview(c){

    const scale = Math.min(
      300/c.width,
      330/c.height
    );

    const W = c.width*scale;
    const H = c.height*scale;

    const toe = c.toeKick*scale;
    const body = H-toe;

    const ox = (400-W)/2;
    const oy = 35;

    let shapes = '';

    c.compartments.forEach(p=>{

      const x = ox+p.x*W;
      const y = oy+p.y*body;

      const w = p.w*W;
      const h = p.h*body;

      const gap = Math.min(
        2,w/8,h/8
      );

      const fill =
        p.type==='glass'?'#a8c4c8':
        p.type==='open'?'#eee4d5':
        p.type==='empty'?'#eee4d5':
        '#c6a477';

      shapes += `
        <rect
          x="${x+gap}"
          y="${y+gap}"
          width="${w-gap*2}"
          height="${h-gap*2}"
          fill="${fill}"
          stroke="#62482f"
        />
      `;

      if(p.type==='drawer'){

        const handle = Math.min(
          32,w*0.4
        );

        shapes += `
          <rect
            x="${x+w/2-handle/2}"
            y="${y+h/2-2}"
            width="${handle}"
            height="4"
            rx="2"
            fill="#8b713a"
          />
        `;

      }

      if([
        'door','double','glass'
      ].includes(p.type)){

        const count =
          p.type==='double'?2:1;

        const dw = w/count;

        for(let i=0;i<count;i++){

          const dx = x+i*dw;

          const f = Math.min(
            10,dw/5,h/5
          );

          shapes += `
            <rect
              x="${dx+f}"
              y="${y+f}"
              width="${dw-f*2}"
              height="${h-f*2}"
              fill="none"
              stroke="#806345"
            />
          `;

          const hx = count===2 && i===1
            ? dx+dw*0.15
            : dx+dw*0.85;

          const length =
            Math.min(18,h*0.3);

          shapes += `
            <rect
              x="${hx}"
              y="${y+h/2-length/2}"
              width="3"
              height="${length}"
              fill="#8b713a"
            />
          `;

        }

        if(count===2){

          shapes += `
            <line
              x1="${x+w/2}"
              y1="${y}"
              x2="${x+w/2}"
              y2="${y+h}"
              stroke="#62482f"
            />
          `;

        }

      }

      if(p.type==='open'){

        for(let i=1;i<=p.shelves;i++){

          shapes += `
            <rect
              x="${x+gap}"
              y="${y+h*i/(p.shelves+1)}"
              width="${w-gap*2}"
              height="2"
              fill="#806345"
            />
          `;

        }

      }

    });

    return `
      <svg viewBox="0 0 400 ${H+85}"
        style="width:100%;max-height:500px;
        background:#f1ede5;border-radius:10px">

        <rect
          x="${ox}"
          y="${oy}"
          width="${W}"
          height="${H}"
          fill="#806345"
          stroke="#483624"
        />

        ${shapes}

        <rect
          x="${ox}"
          y="${oy+body}"
          width="${W}"
          height="${toe}"
          fill="#51483c"
        />

        <text
          x="200"
          y="20"
          text-anchor="middle"
          font-size="13"
          fill="#493723">

          ${formatMeasurement(c.width)}

        </text>

        <text
          x="200"
          y="${oy+H+25}"
          text-anchor="middle"
          font-size="12"
          fill="#493723">

          ${formatMeasurement(c.height)}
          H ×
          ${formatMeasurement(c.depth)}
          D

        </text>

      </svg>
    `;

  }

  function validate(){

    imported = null;

    const output =
      document.getElementById('swAIResult');

    try{

      const text =
        document.getElementById(
          'swAIImport'
        ).value;

      imported = normalize(parse(text));

      const c = imported;

      output.innerHTML = `

        <div class="panel">

          <h3 style="color:#91b98a">
            Cabinet Validated
          </h3>

          <h3>${escapeHTML(c.name)}</h3>

          ${preview(c)}

          <p>
            Compartments:
            ${c.compartments.length}
          </p>

          <p>
            Doors:
            ${c.compartments.reduce(
              (sum,p)=>sum+
                (p.type==='double'?2:
                ['door','glass']
                .includes(p.type)?1:0),
              0
            )}
          </p>

          <p>
            Drawers:
            ${c.compartments.filter(
              p=>p.type==='drawer'
            ).length}
          </p>

          <p><small>
            Verify dimensions and layout
            before saving.
            Manufacturing dimensions
            are not yet calculated.
          </small></p>

          <button class="action primary"
            onclick="SWAICabinet.save()">
            Save and Edit Cabinet
          </button>

        </div>

      `;

    }catch(error){

      output.innerHTML = `

        <p style="color:#e99b91">
          ${escapeHTML(error.message)}
        </p>

      `;

    }

  }

  function save(){

    if(!imported){

      alert('Validate a cabinet first.');
      return;

    }

    try{

      const key = 'sw_custom_cabinets_v1';

      const list = JSON.parse(
        localStorage.getItem(key)||'[]'
      );

      if(!Array.isArray(list)){

        throw new Error(
          'Custom library could not be read.'
        );

      }

      const index = list.findIndex(
        c=>c.id===imported.id
      );

      if(index>=0){

        list[index] = imported;

      }else{

        list.push(imported);

      }

      localStorage.setItem(
        key,JSON.stringify(list)
      );

      SWCustomCabinet.load(imported.id);

    }catch(error){

      alert(
        'Unable to save cabinet: '+
        error.message
      );

    }

  }

  function example(){

    const sample = {

      name:'48 Inch Drawer and Door Base',

      type:'base',

      width:48,

      height:34.5,

      depth:24,

      toeKick:4,

      frameWidth:1.5,

      construction:'face',

      finish:'oak',

      compartments:[

        {
          x:0,
          y:0,
          w:0.375,
          h:0.25,
          type:'drawer',
          shelves:0
        },

        {
          x:0,
          y:0.25,
          w:0.375,
          h:0.375,
          type:'drawer',
          shelves:0
        },

        {
          x:0,
          y:0.625,
          w:0.375,
          h:0.375,
          type:'drawer',
          shelves:0
        },

        {
          x:0.375,
          y:0,
          w:0.625,
          h:1,
          type:'double',
          shelves:1
        }

      ]

    };

    document.getElementById(
      'swAIImport'
    ).value = JSON.stringify(
      sample,null,2
    );

    validate();

  }

  return {
    open,
    generate,
    copy,
    validate,
    save,
    example
  };

})();

function openAICabinet(){

  SWAICabinet.open();

}

/* END ALPHA 9 - AI CABINET DESIGNER */
