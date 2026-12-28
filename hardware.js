/* =========================================
   SAUCY WOODS CABINET PRO 2.0
   ALPHA 12 - HARDWARE ENGINE
   ========================================= */

const SWHardware = (() => {

  const STORAGE = 'sw_hardware_prices_v1';

  let rows = [];

  const defaults = {

    hinge: 5.50,
    plate: 1.75,
    slide: 28,
    locking: 5,
    pull: 6,
    pin: 0.25,
    rod: 1.50,
    socket: 3.50,
    support: 5

  };

  function prices(){

    try{

      return {
        ...defaults,
        ...JSON.parse(
          localStorage.getItem(STORAGE)
          || '{}'
        )
      };

    }catch(error){

      return {...defaults};

    }

  }

  function calculate(project){

    const items = new Map();
    const warnings = [];

    function add(key,name,qty,unit='each'){

      if(!Number.isFinite(qty)||qty<=0)
        return;

      const id = key+'|'+name;

      if(items.has(id)){

        items.get(id).qty += qty;

      }else{

        items.set(id,{
          key,name,qty,unit
        });

      }

    }

    function hinges(h,w){

      let count = 2;

      if(h>36) count=3;
      if(h>60) count=4;
      if(h>84) count=5;
      if(w>24) count++;

      return count;

    }

    function door(h,w,qty,label){

      const count = hinges(h,w)*qty;

      add(
        'hinge',
        'Concealed cabinet hinge',
        count
      );

      add(
        'plate',
        'Hinge mounting plate',
        count
      );

      add(
        'pull',
        'Cabinet handle or pull',
        qty
      );

      warnings.push(
        label+
        ': Verify hinge model, overlay, '+
        'door weight and mounting requirements.'
      );

    }

    function drawer(c,qty,concealed=false){

      const s = project.settings || {};

      const depth = Number(c.depth);

      const face =
        (c.construction || s.construction)
        !== 'frameless';

      const ft = face
        ? Number(
            c.faceFrameThickness ??
            s.faceFrameThickness ??
            0.75
          )
        : 0;

      const back = Number(
        c.backThickness ??
        s.backThickness ??
        0.25
      );

      const recess = Number(
        c.backRecess ??
        s.backRecess ??
        0.5
      );

      const available =
        depth-ft-back-recess-0.5;

      const size = [
        9,12,15,18,21
      ].filter(n=>n<=available).pop();

      if(size){

        add(
          'slide',
          size+' inch undermount slides',
          qty,
          'pair'
        );

        add(
          'locking',
          'Drawer locking devices',
          qty,
          'pair'
        );

      }else{

        warnings.push(
          c.label+
          ': Drawer slide size requires review.'
        );

      }

      if(!concealed){

        add(
          'pull',
          'Cabinet handle or pull',
          qty
        );

      }

      warnings.push(
        c.label+
        ': Verify slide series, load rating, '+
        'mounting clearance and required brackets.'
      );

    }

    function shelves(qty){

      add(
        'pin',
        'Adjustable shelf support pin',
        qty*4
      );

    }

    project.cabinets.forEach(c=>{

      if(c.appliance) return;

      if([
        'floating-shelf',
        'filler',
        'end-panel'
      ].includes(c.type)) return;

      const W = Number(c.width);
      const H = Number(c.height);

      const toe = Number(
        c.toeKickHeight||0
      );

      const body = H-toe;

      const label = c.label || c.name;

      if(
        c.isCustom &&
        Array.isArray(c.compartments)
      ){

        c.compartments.forEach((p,i)=>{

          const pw = Number(p.w)*W;
          const ph = Number(p.h)*body;

          const opening =
            label+' opening '+(i+1);

          if(p.type==='double'){

            door(ph,pw/2,2,opening);

          }

          if(
            p.type==='door' ||
            p.type==='glass'
          ){

            door(ph,pw,1,opening);

          }

          if(p.type==='drawer'){

            drawer(c,1);

          }else{

            shelves(
              Math.max(
                0,
                Math.floor(
                  Number(p.shelves)||0
                )
              )
            );

          }

        });

        warnings.push(
          label+
          ': Interior accessory hardware '+
          'requires verification and manual '+
          'addition in this release.'
        );

      }else{

        const doors = Math.max(
          0,Math.floor(Number(c.doors)||0)
        );

        const drawers = Math.max(
          0,Math.floor(Number(c.drawers)||0)
        );

        if(doors){

          door(body,W/doors,doors,label);

        }

        if(drawers){

          drawer(c,drawers);

        }

        shelves(
          Math.max(
            0,Math.floor(Number(c.shelves)||0)
          )
        );

      }

    });

    return {
      items:[...items.values()],
      warnings:[...new Set(warnings)]
    };

  }

  function money(value){

    return Number(value).toLocaleString(
      'en-US',{
        style:'currency',
        currency:'USD'
      }
    );

  }

  function open(){

    if(!activeProject){

      alert('Create or open a project first.');
      showProjects();
      return;

    }

    const result = calculate(activeProject);
    const cost = prices();

    rows = result.items.map(item=>({

      ...item,
      price:Number(cost[item.key])||0

    }));

    showWorkspace(`

      <div class="toolbar">

        <button onclick="showHome()">
          Home
        </button>

        <button onclick="openDesigner()">
          Floor Plan
        </button>

        <button onclick="SWHardware.download()">
          Export Shopping List
        </button>

      </div>

      <h2>Hardware & Accessories</h2>

      <p>
        ${escapeHTML(activeProject.name)}
      </p>

      <div class="panel">

        <h3>Estimated Hardware Total</h3>

        <h2 id="swHardwareTotal">
          $0.00
        </h2>

        <p>
          Editable estimated hardware prices.
          Not supplier quotations.
        </p>

      </div>

      <div class="panel">

        <h3>Hardware Shopping List</h3>

        ${rows.length ? rows.map((r,i)=>`

          <div style="
            padding:16px 0;
            border-bottom:1px solid #555;
          ">

            <h3>${escapeHTML(r.name)}</h3>

            <label>Quantity (${r.unit})</label>

            <input
              type="number"
              min="0"
              step="any"
              value="${r.qty}"
              onchange="
                SWHardware.change(
                  ${i},'qty',this.value
                )
              "
            >

            <label>Unit Price ($)</label>

            <input
              type="number"
              min="0"
              step="0.01"
              value="${r.price}"
              onchange="
                SWHardware.change(
                  ${i},'price',this.value
                )
              "
            >

            <p id="swHardwareLine${i}">
              ${money(r.qty*r.price)}
            </p>

          </div>

        `).join('') : '<p>No hardware calculated.</p>'}

      </div>

      <div class="panel">

        <h3>Add Manual Hardware</h3>

        <label>Hardware Name</label>

        <input id="swHardwareName"
          placeholder="Coat rod, brackets, etc.">

        <label>Quantity</label>

        <input id="swHardwareQty"
          type="number" min="0.01"
          step="any" value="1">

        <label>Unit Price ($)</label>

        <input id="swHardwarePrice"
          type="number" min="0"
          step="0.01" value="0">

        <button class="action primary"
          onclick="SWHardware.addManual()">
          Add Hardware
        </button>

        <div id="swManualHardware"></div>

      </div>

      <div class="panel">

        <h3>Engineering Review</h3>

        ${result.warnings.map(w=>`

          <p style="color:#dfb784">
            ${escapeHTML(w)}
          </p>

        `).join('')}

        <p>
          Verify all hardware specifications
          before purchasing or machining.
        </p>

      </div>

    `);

    updateTotal();

  }

  function updateTotal(){

    const total = rows.reduce(
      (sum,r)=>sum+r.qty*r.price,0
    );

    const el = document.getElementById(
      'swHardwareTotal'
    );

    if(el){

      el.textContent = money(total);

    }

    rows.forEach((r,i)=>{

      const line = document.getElementById(
        'swHardwareLine'+i
      );

      if(line){

        line.textContent =
          money(r.qty*r.price);

      }

    });

  }

  function change(index,field,value){

    const r = rows[index];
    const n = Number(value);

    if(
      !r ||
      !['qty','price'].includes(field) ||
      !Number.isFinite(n) ||
      n<0
    ) return;

    r[field] = n;

    if(field==='price' && r.key!=='manual'){

      const cost = prices();

      cost[r.key] = n;

      try{

        localStorage.setItem(
          STORAGE,
          JSON.stringify(cost)
        );

      }catch(error){

        alert('Unable to save hardware price.');

      }

    }

    updateTotal();

  }

  function addManual(){

    const name = document.getElementById(
      'swHardwareName'
    ).value.trim();

    const qty = Number(
      document.getElementById(
        'swHardwareQty'
      ).value
    );

    const price = Number(
      document.getElementById(
        'swHardwarePrice'
      ).value
    );

    if(
      !name ||
      !Number.isFinite(qty) ||
      qty<=0 ||
      !Number.isFinite(price) ||
      price<0
    ){

      alert('Enter valid hardware details.');
      return;

    }

    rows.push({
      key:'manual',
      name,qty,price,
      unit:'unit'
    });

    const list = document.getElementById(
      'swManualHardware'
    );

    const item = document.createElement('p');

    item.textContent =
      name+' × '+qty+
      ' — '+money(qty*price);

    list.appendChild(item);

    document.getElementById(
      'swHardwareName'
    ).value = '';

    updateTotal();

  }

  function download(){

    function csv(value){

      let str = String(value);

      if(/^[=+@-]/.test(str)){

        str = "'"+str;

      }

      return '"'+
        str.replace(/"/g,'""')+
        '"';

    }

    const lines = [

      [
        'Hardware',
        'Quantity',
        'Unit',
        'Unit Price',
        'Total'
      ],

      ...rows.map(r=>[
        r.name,
        r.qty,
        r.unit,
        r.price.toFixed(2),
        (r.qty*r.price).toFixed(2)
      ]),

      [
        'PROJECT TOTAL','','','',
        rows.reduce(
          (sum,r)=>sum+r.qty*r.price,0
        ).toFixed(2)
      ]

    ];

    const content = lines.map(
      line=>line.map(csv).join(',')
    ).join('\r\n');

    const blob = new Blob(
      [content],
      {type:'text/csv;charset=utf-8'}
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;

    link.download =
      'Saucy_Woods_Hardware_List.csv';

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(()=>{
      URL.revokeObjectURL(url);
    },1000);

  }

  return {
    open,
    calculate,
    change,
    addManual,
    download
  };

})();

function openHardware(){

  SWHardware.open();

}

/* END ALPHA 12 - HARDWARE ENGINE */
