/* SAUCY WOODS CABINET PRO 2.0
   ALPHA 7 - RENDER STUDIO
*/

const SWRenderStudio = (() => {

  let settings = {
    finish: 'original',
    countertop: '#f2f0e9',
    floor: '#bca78b',
    wall: '#eeeae2',
    lighting: 'daylight',
    exposure: 1.25,
    camera: 'perspective',
    resolution: 1920,
    branding: true
  };

  let originalColors = new Map();
  let currentCanvas = null;

  const finishes = {
    original: 'Original Project Finish',
    '#b99a70': 'Natural White Oak',
    '#62432d': 'American Walnut',
    '#d8bd91': 'Natural Maple',
    '#a66b46': 'Cherry',
    '#f5f3ee': 'Pure White',
    '#e5dcc9': 'Warm Cream',
    '#b6ad9e': 'Greige',
    '#899781': 'Sage Green',
    '#62684a': 'Olive Green',
    '#283b50': 'Navy Blue',
    '#393939': 'Charcoal',
    '#171717': 'Black'
  };

  const countertops = {
    '#f2f0e9': 'White Quartz',
    '#d8d4ce': 'Marble Tone',
    '#343434': 'Black Granite Tone',
    '#b4a99b': 'Concrete Tone',
    '#ad8255': 'Butcher Block Tone',
    '#e0cbb1': 'Travertine Tone'
  };

  const floors = {
    '#bca78b': 'Natural Oak',
    '#d6c3a3': 'Light Oak',
    '#75563e': 'Dark Walnut',
    '#b9b9b5': 'Concrete Gray',
    '#e4dfd5': 'Cream Tile',
    '#77736d': 'Slate Gray'
  };

  const walls = {
    '#eeeae2': 'Warm White',
    '#ffffff': 'Pure White',
    '#d9d1c3': 'Warm Beige',
    '#b9b3a7': 'Greige',
    '#a4af9b': 'Soft Sage',
    '#858b91': 'Cool Gray',
    '#3b4148': 'Charcoal'
  };

  function options(items,selected){

    return Object.entries(items)
      .map(([value,name])=>`
        <option value="${value}"
          ${value===selected?'selected':''}>
          ${name}
        </option>
      `).join('');

  }

  function field(label,key,items){

    return `
      <label>${label}</label>
      <select onchange="
        SWRenderStudio.change(
          '${key}',this.value
        )">
        ${options(items,settings[key])}
      </select>
    `;

  }

  async function open(){

    if(!activeProject){
      showProjects();
      return;
    }

    originalColors.clear();

    await window.open3DViewer();

    const container =
      document.getElementById('threeContainer');

    if(!container) return;

    currentCanvas =
      container.querySelector('canvas');

    if(!currentCanvas){
      alert('Unable to initialize Render Studio.');
      return;
    }

    const workspace =
      document.getElementById('workspace');

    const toolbar =
      workspace.querySelector('.toolbar');

    if(toolbar){

      toolbar.innerHTML = `

        <button onclick="SWRenderStudio.home()">
          Home
        </button>

        <button onclick="close3DViewer()">
          Floor Plan
        </button>

        <button onclick="
          SWRenderStudio.exportImage()
        ">
          Export Presentation
        </button>

        <button onclick="
          SWRenderStudio.prompt()
        ">
          AI Render Prompt
        </button>

      `;

    }

    const inspection =
      document.getElementById('inspectCabinet');

    if(inspection){

      const panel =
        inspection.closest('.panel');

      if(panel) panel.remove();

    }

    const heading =
      workspace.querySelector('h2');

    if(heading){

      heading.textContent =
        'Render Studio — ' + activeProject.name;

    }

    container.style.height = '60vh';

    container.insertAdjacentHTML(
      'afterend',`

      <div class="panel">

        <h2>Presentation Controls</h2>

        <p>
          Preview alternate materials without
          modifying the original project.
        </p>

        <div class="form-grid">

          ${field(
            'Cabinet Finish',
            'finish',
            finishes
          )}

          ${field(
            'Countertop',
            'countertop',
            countertops
          )}

          ${field(
            'Flooring',
            'floor',
            floors
          )}

          ${field(
            'Wall Color',
            'wall',
            walls
          )}

          ${field(
            'Lighting',
            'lighting',{
              daylight:'Natural Daylight',
              warm:'Warm Interior',
              studio:'Bright Studio',
              evening:'Evening Ambience'
            }
          )}

          ${field(
            'Camera Angle',
            'camera',{
              perspective:'Perspective',
              front:'Front Elevation',
              side:'Side Elevation',
              top:'Overhead'
            }
          )}

        </div>

        <label>Exposure</label>

        <input type="range"
          min="0.5"
          max="2.5"
          step="0.05"
          value="${settings.exposure}"
          oninput="
            SWRenderStudio.change(
              'exposure',Number(this.value)
            )
          ">

        <div class="toolbar">

          <button onclick="toggleViewerWalls()">
            Toggle Walls
          </button>

          <button onclick="
            SWRenderStudio.reset()
          ">
            Reset Presentation
          </button>

        </div>

      </div>

      <div class="panel">

        <h2>Image Export</h2>

        ${field(
          'Image Width',
          'resolution',{
            1280:'1280 px — Standard',
            1920:'1920 px — Full HD',
            2560:'2560 px — High Resolution',
            3840:'3840 px — Ultra HD'
          }
        )}

        <label>

          <input type="checkbox"
            ${settings.branding?'checked':''}
            onchange="
              SWRenderStudio.change(
                'branding',this.checked
              )
            ">

          Include Saucy Woods Branding

        </label>

        <button class="action primary"
          onclick="
            SWRenderStudio.exportImage()
          ">
          Export Presentation PNG
        </button>

        <p><small>
          Browser-generated conceptual rendering.
          Materials are color previews.
        </small></p>

      </div>

      <div class="panel">

        <h2>AI Concept Rendering</h2>

        <p>
          Generate a detailed rendering prompt
          using the current project dimensions,
          cabinet layout and presentation finishes.
        </p>

        <button class="action"
          onclick="SWRenderStudio.prompt()">
          Generate AI Prompt
        </button>

        <div id="swRenderPrompt"></div>

      </div>

    `);

    apply();

  }

  function engine(){

    return window.SWRenderEngine
      ? window.SWRenderEngine()
      : null;

  }

  function change(key,value){

    settings[key] = value;

    if(key==='camera'){
      window.setCameraView(value);
    }

    apply();

  }

  function recolor(material,color){

    if(!material || !material.color) return;

    if(!originalColors.has(material)){

      originalColors.set(
        material,
        material.color.clone()
      );

    }

    if(color==='original'){

      material.color.copy(
        originalColors.get(material)
      );

    }else{

      material.color.set(color);

    }

  }

  function apply(){

    const v = engine();

    if(!v) return;

    const T = v.THREE;

    const presets = {

      daylight:{
        ambient:2,
        direct:3,
        color:'#fff5e6',
        background:'#e8e5df'
      },

      warm:{
        ambient:1.7,
        direct:2.8,
        color:'#ffd3a0',
        background:'#e6d9c8'
      },

      studio:{
        ambient:2.7,
        direct:3.5,
        color:'#ffffff',
        background:'#eeeeee'
      },

      evening:{
        ambient:0.8,
        direct:1.6,
        color:'#ffc28b',
        background:'#777d89'
      }

    };

    const light =
      presets[settings.lighting];

    v.scene.background =
      new T.Color(light.background);

    v.renderer.toneMappingExposure =
      Number(settings.exposure);

    v.scene.children.forEach(object=>{

      if(object.isHemisphereLight){

        object.intensity = light.ambient;

      }

      if(object.isDirectionalLight){

        object.intensity = light.direct;
        object.color.set(light.color);

      }

      if(object.isMesh){

        const g = object.geometry.parameters;

        if(g && g.height===1 &&
          object.position.y===-0.5){

          recolor(
            object.material,
            settings.floor
          );

        }

      }

    });

    v.walls.traverse(object=>{

      if(!object.isMesh) return;

      const g = object.geometry.parameters;

      if(g && g.depth===1){

        recolor(
          object.material,
          settings.wall
        );

      }

    });

    activeProject.cabinets.forEach(c=>{

      if(c.appliance) return;

      const group = v.groups.get(c.id);

      if(!group) return;

      const firstMesh =
        group.children.find(o=>o.isMesh);

      if(!firstMesh) return;

      const finish = firstMesh.material;

      recolor(finish,settings.finish);

      group.children.forEach(mesh=>{

        if(!mesh.isMesh) return;

        const g = mesh.geometry.parameters;

        if(!g) return;

        if(
          Math.abs(g.height-1.5)<0.001 &&
          Math.abs(
            mesh.position.y-(c.height+0.75)
          )<0.001
        ){

          recolor(
            mesh.material,
            settings.countertop
          );

        }

      });

    });

    v.renderer.render(v.scene,v.camera);

  }

  function reset(){

    settings = {
      finish:'original',
      countertop:'#f2f0e9',
      floor:'#bca78b',
      wall:'#eeeae2',
      lighting:'daylight',
      exposure:1.25,
      camera:'perspective',
      resolution:1920,
      branding:true
    };

    open();

  }

  function home(){

    window.close3DViewer(false);
    showHome();

  }

  function exportImage(){

    const v = engine();

    if(!v){

      alert('Render engine is not connected.');
      return;

    }

    const renderer = v.renderer;

    const size = renderer.getSize(
      new v.THREE.Vector2()
    );

    const oldRatio =
      renderer.getPixelRatio();

    const oldAspect = v.camera.aspect;

    const width =
      Number(settings.resolution);

    const height =
      Math.round(width*9/16);

    const footer =
      settings.branding
        ? Math.round(width*0.09)
        : 0;

    const canvas =
      document.createElement('canvas');

    canvas.width = width;
    canvas.height = height+footer;

    const ctx = canvas.getContext('2d');

    try{

      renderer.setPixelRatio(1);

      renderer.setSize(
        width,height,false
      );

      v.camera.aspect = width/height;
      v.camera.updateProjectionMatrix();

      renderer.render(v.scene,v.camera);

      ctx.drawImage(
        renderer.domElement,
        0,0,width,height
      );

      if(settings.branding){

        ctx.fillStyle = '#30231c';

        ctx.fillRect(
          0,height,width,footer
        );

        ctx.fillStyle = '#dfb784';

        ctx.font =
          `bold ${width*0.025}px Georgia`;

        ctx.fillText(
          'SAUCY WOODS LLC',
          width*0.035,
          height+footer*0.43
        );

        ctx.fillStyle = '#f4eee5';

        ctx.font =
          `${width*0.013}px Arial`;

        ctx.fillText(
          'Rooted in Faith. Built with Purpose.',
          width*0.035,
          height+footer*0.75
        );

        ctx.textAlign = 'right';

        ctx.font =
          `bold ${width*0.018}px Arial`;

        ctx.fillText(
          activeProject.name,
          width*0.965,
          height+footer*0.43,
          width*0.45
        );

        ctx.font =
          `${width*0.012}px Arial`;

        ctx.fillText(
          'CONCEPTUAL DESIGN',
          width*0.965,
          height+footer*0.75
        );

      }

    }catch(error){

      alert(
        'Export failed. Try a lower resolution.'
      );

      return;

    }finally{

      renderer.setPixelRatio(oldRatio);

      renderer.setSize(
        size.x,size.y,false
      );

      v.camera.aspect = oldAspect;
      v.camera.updateProjectionMatrix();

      renderer.render(v.scene,v.camera);

    }

    canvas.toBlob(blob=>{

      if(!blob){

        alert('Unable to create image.');
        return;

      }

      const url = URL.createObjectURL(blob);

      const link =
        document.createElement('a');

      link.href = url;

      link.download =
        'Saucy_Woods_' +
        activeProject.name.replace(
          /[^a-z0-9_-]/gi,'_'
        ) +
        '_Presentation.png';

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(()=>{
        URL.revokeObjectURL(url);
      },5000);

    },'image/png');

  }

  function prompt(){

    const p = activeProject;
    const r = p.room;

    const cabinetList =
      p.cabinets.map(c=>{

        return [
          c.label,
          c.name,
          `Width ${c.width} inches`,
          `Height ${c.height} inches`,
          `Depth ${c.depth} inches`,
          `Position X ${c.x}, Y ${c.y}`,
          `Rotation ${c.rotation||0} degrees`,
          `Elevation ${c.elevation||0} inches`,
          `Finish ${c.finish||'project finish'}`,
          `Door style ${c.doorStyle||'N/A'}`,
          `Hardware ${c.hardware||'N/A'}`,
          `Doors ${c.doors||0}`,
          `Drawers ${c.drawers||0}`
        ].join(', ');

      }).join('\n');

    const openings =
      (r.openings||[]).map(o=>{

        return [
          o.type,
          `Wall ${o.wall}`,
          `Offset ${o.offset} inches`,
          `Width ${o.width} inches`,
          `Height ${o.height} inches`,
          `Sill ${o.sill} inches`
        ].join(', ');

      }).join('\n');

    const text = `
Create a photorealistic architectural
interior rendering for Saucy Woods LLC.

PROJECT:
${p.name}

ROOM DIMENSIONS:
Width: ${r.width} inches
Depth: ${r.depth} inches
Ceiling height: ${r.height} inches

CABINET LAYOUT:
${cabinetList}

ROOM OPENINGS:
${openings||'None specified'}

PRESENTATION MATERIALS:
Cabinets: ${finishes[settings.finish]}
Countertops: ${countertops[settings.countertop]}
Flooring: ${floors[settings.floor]}
Walls: ${walls[settings.wall]}
Lighting: ${settings.lighting}
Camera: ${settings.camera}

RENDER REQUIREMENTS:
Use the supplied project image as a
geometric reference when available.
Preserve the cabinet arrangement,
dimensions, door and drawer counts,
appliance positions and room openings.

Use realistic wood grain, material
textures, hardware, shadows, reflections
and professional architectural lighting.

Create a premium custom cabinetry
presentation with realistic construction.

Do not add cabinets or change the
layout without instruction.

Landscape 16:9 composition.
Photorealistic architectural photography.
    `.trim();

    const output =
      document.getElementById('swRenderPrompt');

    if(!output) return;

    output.innerHTML = `

      <textarea id="swPromptText"
        style="width:100%;min-height:300px;
        margin-top:15px"></textarea>

      <button class="action primary"
        onclick="SWRenderStudio.copyPrompt()">
        Copy AI Prompt
      </button>

    `;

    document.getElementById(
      'swPromptText'
    ).value = text;

    output.scrollIntoView({
      behavior:'smooth',
      block:'start'
    });

  }

  async function copyPrompt(){

    const input =
      document.getElementById('swPromptText');

    if(!input) return;

    try{

      await navigator.clipboard.writeText(
        input.value
      );

      alert('Rendering prompt copied.');

    }catch(error){

      input.focus();
      input.select();

      alert(
        'Select and copy the prompt manually.'
      );

    }

  }

  return {
    open,
    change,
    reset,
    home,
    exportImage,
    prompt,
    copyPrompt
  };

})();

function openRenderStudio(){

  SWRenderStudio.open();

}

/* END ALPHA 7 - RENDER STUDIO */
