
/* =========================================
   SAUCY WOODS CABINET PRO 2.0
   ALPHA 5 - DIMENSIONED SHOP DRAWINGS
   ========================================= */

const shopDrawingState = {
  cabinetId: null,
  view: 'all',
  dimensions: true,
  details: true
};

function openShopDrawings(){

  if(!activeProject){
    showProjects();
    return;
  }

  if(!activeProject.cabinets.length){
    alert('Add cabinets to your project first.');
    openDesigner();
    return;
  }

  if(!activeProject.cabinets.some(
    c=>c.id===shopDrawingState.cabinetId
  )){
    shopDrawingState.cabinetId =
      activeProject.cabinets[0].id;
  }

  showWorkspace(`

    <div class="toolbar">

      <button onclick="showHome()">Home</button>

      <button onclick="openDesigner()">
        Designer
      </button>

      <button onclick="openEngineering()">
        Cut Lists
      </button>

      <button onclick="openAssemblies()">
        Assemblies
      </button>

      <button class="primary"
        onclick="printShopDrawings()">
        Print Drawings
      </button>

    </div>

    <h2>Dimensioned Shop Drawings</h2>

    <p>${escapeHTML(activeProject.name)}</p>

    <div class="panel">

      <h2>Drawing Controls</h2>

      <label>Select Cabinet</label>

      <select id="shopCabinet"
        onchange="changeShopCabinet(this.value)">

        ${activeProject.cabinets.map(c=>`

          <option value="${escapeHTML(c.id)}"
            ${c.id===shopDrawingState.cabinetId
              ?'selected':''}>

            ${escapeHTML(c.label)} —
            ${escapeHTML(c.name)}

          </option>

        `).join('')}

      </select>

      <label>Drawing View</label>

      <select onchange="changeShopView(this.value)">

        ${[
          ['all','All Elevations'],
          ['front','Front Elevation'],
          ['side','Side Elevation'],
          ['top','Top View']
        ].map(([value,label])=>`

          <option value="${value}"
            ${shopDrawingState.view===value
              ?'selected':''}>
            ${label}
          </option>

        `).join('')}

      </select>

      <div class="toolbar" style="margin-top:16px">

        <button onclick="toggleShopDimensions()">
          Dimensions
        </button>

        <button onclick="toggleShopDetails()">
          Details
        </button>

        <button onclick="downloadShopSVG()">
          Export SVG
        </button>

      </div>

    </div>

    <div id="shopDrawingOutput"></div>

  `);

  renderShopDrawings();

}

function changeShopCabinet(id){

  shopDrawingState.cabinetId = id;

  renderShopDrawings();

}

function changeShopView(view){

  shopDrawingState.view = view;

  renderShopDrawings();

}

function toggleShopDimensions(){

  shopDrawingState.dimensions =
    !shopDrawingState.dimensions;

  renderShopDrawings();

}

function toggleShopDetails(){

  shopDrawingState.details =
    !shopDrawingState.details;

  renderShopDrawings();

}

function shopNumber(value,fallback){

  const n = Number(value);

  return Number.isFinite(n) && n>=0
    ? n : fallback;

}

function shopCabinetData(c){

  const s = activeProject.settings || {};

  const W = Number(c.width);
  const H = Number(c.height);
  const D = Number(c.depth);

  const elevated = Number(c.elevation)>0;

  const type = String(c.type || '').toLowerCase();

  const upper = elevated ||
    type==='upper' ||
    type==='wall';

  const toe = upper ? 0 :
    Math.min(
      shopNumber(
        c.toeKickHeight ?? s.toeKickHeight,4
      ),
      H/3
    );

  const setback = Math.min(
    shopNumber(
      c.toeKickSetback ?? s.toeKickSetback,3
    ),
    D/2
  );

  const construction =
    c.construction || s.construction || 'face';

  const frameless =
    construction==='frameless';

  const frame = frameless ? 0 :
    Math.min(
      shopNumber(s.faceFrameWidth,1.5),
      W/4,
      (H-toe)/4
    );

  const frameThickness = frameless ? 0 :
    shopNumber(s.faceFrameThickness,0.75);

  const T = shopNumber(s.plywoodThickness,0.75);

  const overlay = frameless ? 0 :
    shopNumber(s.overlay,0.75);

  const gap = shopNumber(s.doorGap,0.125);

  return {
    W,H,D,toe,setback,
    frame,frameThickness,T,
    overlay,gap,frameless,
    boxH:H-toe,
    doors:Math.max(0,Math.floor(c.doors || 0)),
    drawers:Math.max(0,Math.floor(c.drawers || 0)),
    shelves:Math.max(0,Math.floor(c.shelves || 0))
  };

}

/* SVG DRAWING HELPERS */

function shopRect(x,y,w,h,fill='#ffffff',stroke='#333'){

  if(w<=0 || h<=0) return '';

  return `
    <rect
      x="${x}" y="${y}"
      width="${w}" height="${h}"
      fill="${fill}"
      stroke="${stroke}"
      stroke-width="0.45"
    />
  `;

}

function shopLine(x1,y1,x2,y2,dashed=false){

  return `
    <line
      x1="${x1}" y1="${y1}"
      x2="${x2}" y2="${y2}"
      stroke="#555"
      stroke-width="0.3"
      ${dashed?'stroke-dasharray="1.5 1"':''}
    />
  `;

}

function shopText(x,y,label,size=2.1){

  return `
    <text
      x="${x}" y="${y}"
      font-family="Arial,sans-serif"
      font-size="${size}"
      text-anchor="middle"
      fill="#222">
      ${escapeHTML(label)}
    </text>
  `;

}

function shopDimH(x1,x2,y,reference,label){

  if(!shopDrawingState.dimensions) return '';

  return `

    ${shopLine(x1,reference,x1,y+2)}
    ${shopLine(x2,reference,x2,y+2)}
    ${shopLine(x1,y,x2,y)}

    ${shopLine(x1-0.8,y+0.8,x1+0.8,y-0.8)}
    ${shopLine(x2-0.8,y+0.8,x2+0.8,y-0.8)}

    ${shopText(
      (x1+x2)/2,
      y-1.3,
      label || formatMeasurement(x2-x1)
    )}

  `;

}

function shopDimV(y1,y2,x,reference,label){

  if(!shopDrawingState.dimensions) return '';

  return `

    ${shopLine(reference,y1,x-2,y1)}
    ${shopLine(reference,y2,x-2,y2)}
    ${shopLine(x,y1,x,y2)}

    ${shopLine(x-0.8,y1+0.8,x+0.8,y1-0.8)}
    ${shopLine(x-0.8,y2+0.8,x+0.8,y2-0.8)}

    <g transform="
      translate(${x-1.4} ${(y1+y2)/2})
      rotate(-90)
    ">

      ${shopText(
        0,0,
        label || formatMeasurement(y2-y1)
      )}

    </g>

  `;

}

function shopDoor(x,y,w,h,style){

  if(w<=0 || h<=0) return '';

  let output = shopRect(
    x,y,w,h,'#e8dcc7'
  );

  if(style!=='slab'){

    const stile = Math.min(
      style==='slim'?1:2.5,
      w/3,
      h/3
    );

    output += shopRect(
      x+stile,
      y+stile,
      w-2*stile,
      h-2*stile,
      '#f8f3e9'
    );

  }

  return output;

}

/* FRONT CONFIGURATION */

function shopFrontLayout(c,d){

  const edge = d.frameless ? d.gap/2 :
    Math.max(0,d.frame-d.overlay);

  const width = Math.max(0,d.W-2*edge);

  const height = Math.max(
    0,d.boxH-2*edge
  );

  const fronts = [];

  const drawerZone = d.drawers===0 ? 0 :
    d.doors===0 ? height :
    Math.min(height*0.45,d.drawers*6);

  if(d.drawers>0){

    const drawerH = (
      drawerZone -
      d.gap*(d.drawers-1)
    )/d.drawers;

    for(let i=0;i<d.drawers;i++){

      fronts.push({
        type:'Drawer Front',
        x:edge,
        y:edge+i*(drawerH+d.gap),
        width,
        height:drawerH
      });

    }

  }

  if(d.doors>0){

    const separation = d.drawers>0
      ? d.gap : 0;

    const doorH =
      height-drawerZone-separation;

    const doorW = (
      width-d.gap*(d.doors-1)
    )/d.doors;

    for(let i=0;i<d.doors;i++){

      fronts.push({
        type:'Door',
        x:edge+i*(doorW+d.gap),
        y:edge+drawerZone+separation,
        width:doorW,
        height:doorH
      });

    }

  }

  return fronts.filter(
    f=>f.width>0 && f.height>0
  );

}

/* FRONT ELEVATION */

function shopFrontElevation(c,d){

  const {W,H,toe,boxH,frame} = d;

  let out = '';

  out += shopRect(
    0,0,W,boxH,'#f6f3ec'
  );

  if(toe>0){

    out += shopRect(
      0,boxH,W,toe,'#d4d0c7'
    );

  }

  if(shopDrawingState.details){

    if(frame>0){

      out += shopRect(
        0,0,frame,boxH,'#d7c09c'
      );

      out += shopRect(
        W-frame,0,frame,boxH,'#d7c09c'
      );

      out += shopRect(
        frame,0,W-2*frame,frame,'#d7c09c'
      );

      out += shopRect(
        frame,boxH-frame,
        W-2*frame,frame,'#d7c09c'
      );

    }

    const fronts = shopFrontLayout(c,d);

    fronts.forEach(f=>{

      out += shopDoor(
        f.x,f.y,
        f.width,f.height,
        f.type==='Drawer Front'
          ?'slab':c.doorStyle
      );

      if(f.type==='Drawer Front'){

        out += shopLine(
          f.x+f.width/2-1.5,
          f.y+f.height/2,
          f.x+f.width/2+1.5,
          f.y+f.height/2
        );

      }

    });

  }

  out += shopDimH(0,W,-7,0);

  out += shopDimV(0,H,-8,0);

  if(toe>0){

    out += shopDimV(
      boxH,H,W+8,W
    );

    out += shopDimV(
      0,boxH,W+8,W
    );

  }

  return shopSVG(
    out,W,H,'Front Elevation'
  );

}

/* SIDE ELEVATION */

function shopSideElevation(c,d){

  const {
    D,H,toe,boxH,setback,
    T,frameThickness
  } = d;

  let out = shopRect(
    0,0,D,boxH,'#e8dcc7'
  );

  if(toe>0){

    out += shopRect(
      0,boxH,D-setback,toe,
      '#d4d0c7'
    );

  }

  if(shopDrawingState.details){

    if(frameThickness>0){

      out += shopRect(
        D-frameThickness,0,
        frameThickness,boxH,
        '#c9ab83'
      );

    }

    const back = shopNumber(
      activeProject.settings.backRecess,0.5
    );

    out += shopLine(
      back,0,back,boxH,true
    );

    out += shopLine(
      0,boxH-T,D,boxH-T,true
    );

    for(let i=1;i<=d.shelves;i++){

      const y = boxH*i/(d.shelves+1);

      out += shopLine(
        back,y,
        D-frameThickness,y,true
      );

    }

  }

  out += shopDimH(0,D,-7,0);

  out += shopDimV(0,H,-8,0);

  if(toe>0){

    out += shopDimH(
      D-setback,D,H+7,H
    );

    out += shopDimV(
      boxH,H,D+8,D
    );

  }

  return shopSVG(
    out,D,H,'Side Elevation'
  );

}

/* TOP VIEW */

function shopTopElevation(c,d){

  const {W,D,T,frameThickness} = d;

  let out = shopRect(
    0,0,W,D,'#f6f3ec'
  );

  if(shopDrawingState.details){

    out += shopRect(
      0,0,T,D,'#d7c09c'
    );

    out += shopRect(
      W-T,0,T,D,'#d7c09c'
    );

    const back = shopNumber(
      activeProject.settings.backThickness,0.25
    );

    const recess = shopNumber(
      activeProject.settings.backRecess,0.5
    );

    out += shopRect(
      T,recess,W-2*T,back,
      '#d7c09c'
    );

    if(frameThickness>0){

      out += shopRect(
        0,D-frameThickness,
        W,frameThickness,
        '#c9ab83'
      );

    }

    out += shopText(
      W/2,D+3,'FRONT',1.8
    );

  }

  out += shopDimH(0,W,-7,0);

  out += shopDimV(0,D,-8,0);

  return shopSVG(
    out,W,D,'Top View'
  );

}

/* SVG CONTAINER */

function shopSVG(content,W,H,title){

  const padding = 18;

  return `

    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="
        ${-padding}
        ${-padding}
        ${W+padding*2}
        ${H+padding*2+6}
      "
      style="
        display:block;
        width:100%;
        max-height:550px;
        background:#faf9f5;
        border-radius:8px;
      "
      role="img"
      aria-label="${escapeHTML(title)}">

      <rect
        x="${-padding}"
        y="${-padding}"
        width="${W+padding*2}"
        height="${H+padding*2+6}"
        fill="#faf9f5"
      />

      ${content}

      ${shopText(
        W/2,H+padding+2,title,2.5
      )}

    </svg>

  `;

}

/* DRAWING SPECIFICATION TABLE */

function shopSpecification(c,d){

  const rows = [

    ['Cabinet ID',c.label],

    ['Cabinet Type',c.name],

    ['Overall Width',formatMeasurement(d.W)],

    ['Overall Height',formatMeasurement(d.H)],

    ['Overall Depth',formatMeasurement(d.D)],

    ['Box Height',formatMeasurement(d.boxH)],

    ['Toe Kick Height',formatMeasurement(d.toe)],

    ['Toe Kick Setback',
      formatMeasurement(d.setback)],

    ['Construction',
      d.frameless?'Frameless':'Face Frame'],

    ['Box Material',
      formatMeasurement(d.T)],

    ['Face Frame Width',
      formatMeasurement(d.frame)],

    ['Door Overlay',
      d.frameless?'Verify hardware':
      formatMeasurement(d.overlay)],

    ['Front Gap',formatMeasurement(d.gap)],

    ['Doors',d.doors],

    ['Drawers',d.drawers],

    ['Shelves',d.shelves]

  ];

  return `

    <table style="
      width:100%;
      border-collapse:collapse;
    ">

      ${rows.map(([label,value])=>`

        <tr>

          <td style="
            padding:9px 4px;
            border-bottom:1px solid #777;
          ">
            ${escapeHTML(label)}
          </td>

          <td style="
            text-align:right;
            padding:9px 4px;
            border-bottom:1px solid #777;
          ">
            ${escapeHTML(value)}
          </td>

        </tr>

      `).join('')}

    </table>

  `;

}

/* FRONT SIZE SCHEDULE */

function shopFrontSchedule(c,d){

  const fronts = shopFrontLayout(c,d);

  if(!fronts.length){

    return '<p>No fronts configured.</p>';

  }

  return `

    <div style="overflow-x:auto">

      <table style="
        width:100%;
        border-collapse:collapse;
        min-width:280px;
      ">

        <thead>

          <tr>
            <th>Part</th>
            <th>Width</th>
            <th>Height</th>
          </tr>

        </thead>

        <tbody>

          ${fronts.map((f,i)=>`

            <tr>

              <td style="padding:8px">
                ${escapeHTML(f.type)} ${i+1}
              </td>

              <td style="padding:8px">
                ${formatMeasurement(f.width)}
              </td>

              <td style="padding:8px">
                ${formatMeasurement(f.height)}
              </td>

            </tr>

          `).join('')}

        </tbody>

      </table>

    </div>

    <small>

      Preliminary front layout. Verify actual
      openings, intermediate rails, overlays
      and hardware before manufacturing.

    </small>

  `;

}

/* RENDER DRAWING WORKSPACE */

function renderShopDrawings(){

  const output = document.getElementById(
    'shopDrawingOutput'
  );

  if(!output) return;

  const c = activeProject.cabinets.find(
    c=>c.id===shopDrawingState.cabinetId
  );

  if(!c) return;

  const d = shopCabinetData(c);

  const views = [

    {
      key:'front',
      name:'Front Elevation',
      svg:shopFrontElevation(c,d)
    },

    {
      key:'side',
      name:'Side Elevation',
      svg:shopSideElevation(c,d)
    },

    {
      key:'top',
      name:'Top View',
      svg:shopTopElevation(c,d)
    }

  ].filter(v=>
    shopDrawingState.view==='all' ||
    shopDrawingState.view===v.key
  );

  output.innerHTML = `

    <div id="shopPrintable">

      <div class="panel">

        <h2>SAUCY WOODS LLC</h2>

        <h3>Cabinet ${escapeHTML(c.label)}</h3>

        <p>
          ${escapeHTML(activeProject.name)}
          —
          ${escapeHTML(c.name)}
        </p>

        <p>

          ${formatMeasurement(d.W)}
          × ${formatMeasurement(d.H)}
          × ${formatMeasurement(d.D)}

        </p>

        <small>

          Cabinet Pro 2.0 |
          Preliminary Shop Drawing |
          Dimensions in inches

        </small>

      </div>

      ${views.map(v=>`

        <div class="panel shop-drawing-page">

          <h2>${v.name}</h2>

          ${v.svg}

        </div>

      `).join('')}

      <div class="panel">

        <h2>Cabinet Specifications</h2>

        ${shopSpecification(c,d)}

      </div>

      <div class="panel">

        <h2>Door & Drawer Front Schedule</h2>

        ${shopFrontSchedule(c,d)}

      </div>

      <div class="panel">

        <h2>Manufacturing Notes</h2>

        <p>All dimensions are in inches.</p>

        <p>Do not scale measurements from drawings.</p>

        <p>

          Verify cabinet openings, joinery,
          material thickness, hardware clearance
          and engineering cut lists before cutting.

        </p>

        <p>

          Drawing geometry is preliminary.
          Drawer heights and shelf locations
          are schematic.

        </p>

      </div>

    </div>

  `;

}

/* PRINT SHOP DRAWINGS */

function printShopDrawings(){

  const content = document.getElementById(
    'shopPrintable'
  );

  if(!content) return;

  const page = window.open(
    '','_blank'
  );

  if(!page){

    alert(
      'Allow pop-ups to print shop drawings.'
    );

    return;

  }

  page.document.open();

  page.document.write(`

    <!DOCTYPE html>

    <html>

    <head>

      <meta charset="UTF-8">

      <meta name="viewport"
        content="width=device-width, initial-scale=1">

      <title>Saucy Woods Shop Drawings</title>

      <style>

        body{
          font-family:Arial,sans-serif;
          color:#111;
          background:white;
          margin:24px;
        }

        h2{
          font-size:20px;
        }

        .panel{
          border:1px solid #aaa;
          padding:18px;
          margin-bottom:20px;
          break-inside:avoid;
        }

        svg{
          max-width:100%;
          max-height:650px;
        }

        table{
          width:100%;
          border-collapse:collapse;
        }

        td,th{
          padding:8px;
          border-bottom:1px solid #aaa;
        }

        @media print{

          body{
            margin:0;
          }

          .print-button{
            display:none;
          }

          .shop-drawing-page{
            break-inside:avoid;
          }

        }

      </style>

    </head>

    <body>

      <button class="print-button"
        onclick="window.print()">
        Print / Save PDF
      </button>

      ${content.innerHTML}

    </body>

    </html>

  `);

  page.document.close();

}

/* EXPORT SVG DRAWINGS */

function downloadShopSVG(){

  const c = activeProject.cabinets.find(
    c=>c.id===shopDrawingState.cabinetId
  );

  if(!c) return;

  const d = shopCabinetData(c);

  const drawings = {

    front:shopFrontElevation(c,d),

    side:shopSideElevation(c,d),

    top:shopTopElevation(c,d)

  };

  const keys = shopDrawingState.view==='all'
    ? ['front','side','top']
    : [shopDrawingState.view];

  const namespace =
    'http://www.w3.org/2000/svg';

  const sheet = document.createElementNS(
    namespace,'svg'
  );

  sheet.setAttribute('xmlns',namespace);

  let y = 0;
  let maxWidth = 0;

  keys.forEach(key=>{

    const parsed = new DOMParser()
      .parseFromString(
        drawings[key],'image/svg+xml'
      );

    const node = document.importNode(
      parsed.documentElement,true
    );

    const box = node.getAttribute('viewBox')
      .trim().split(/\s+/).map(Number);

    node.removeAttribute('style');

    node.setAttribute('x',0);
    node.setAttribute('y',y);
    node.setAttribute('width',box[2]);
    node.setAttribute('height',box[3]);

    sheet.appendChild(node);

    y += box[3]+5;

    maxWidth = Math.max(
      maxWidth,box[2]
    );

  });

  sheet.setAttribute(
    'viewBox',`0 0 ${maxWidth} ${y}`
  );

  sheet.setAttribute('width',maxWidth*4);
  sheet.setAttribute('height',y*4);

  const svg = new XMLSerializer()
    .serializeToString(sheet);

  const blob = new Blob(
    [svg],
    {type:'image/svg+xml;charset=utf-8'}
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');

  link.href = url;

  link.download =
    String(c.label)
      .replace(/[^a-z0-9_-]/gi,'_') +
    '_shop_drawings.svg';

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(()=>{
    URL.revokeObjectURL(url);
  },1000);

}

/* END ALPHA 5 SHOP DRAWING ENGINE */
