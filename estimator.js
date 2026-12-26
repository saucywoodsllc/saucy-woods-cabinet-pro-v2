
// SAUCY WOODS CABINET PRO 2.0
// ALPHA 6 - PROJECT ESTIMATOR

const SWEstimator = (() => {

  const defaults = [
    ['Cabinet plywood', 'sheet', 0, 150],
    ['Back plywood', 'sheet', 0, 65],
    ['Hardwood', 'board ft', 0, 9],
    ['Door panels', 'sheet', 0, 85],
    ['Drawer plywood', 'sheet', 0, 100],
    ['Blum drawer slides', 'pair', 0, 35],
    ['Hinges', 'each', 0, 6],
    ['Handles and knobs', 'each', 0, 8],
    ['BIN shellac primer', 'gallon', 0, 100],
    ['Gallery Series paint', 'gallon', 0, 130],
    ['Stain and clear finish', 'lot', 0, 0],
    ['Shop consumables', 'lot', 1, 150],
    ['Design labor', 'hour', 0, 75],
    ['Fabrication labor', 'hour', 0, 85],
    ['Finishing labor', 'hour', 0, 85],
    ['Installation labor', 'hour', 0, 85],
    ['Delivery', 'lot', 0, 0],
    ['Shop overhead', 'lot', 0, 0]
  ];

  let estimate = null;

  function money(n) {
    return Number(n || 0).toLocaleString(
      'en-US', {
        style: 'currency',
        currency: 'USD'
      }
    );
  }

  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function number(value) {
    const n = Number(value);
    return Number.isFinite(n)
      ? Math.max(0, n) : 0;
  }

  function fresh() {
    return {
      rows: defaults.map(r => ({
        name: r[0],
        unit: r[1],
        qty: r[2],
        price: r[3]
      })),
      margin: 25,
      contingency: 5,
      tax: 0,
      deposit: 50,
      notes: '',
      itemized: false
    };
  }

  function totals() {

    const cost = estimate.rows.reduce(
      (sum, r) =>
        sum + number(r.qty) * number(r.price),
      0
    );

    const contingency =
      cost * number(estimate.contingency) / 100;

    const totalCost = cost + contingency;

    const margin = Math.min(
      95, number(estimate.margin)
    ) / 100;

    const selling = totalCost / (1 - margin);

    const profit = selling - totalCost;

    const tax =
      selling * number(estimate.tax) / 100;

    const total = selling + tax;

    const deposit =
      total * Math.min(
        100, number(estimate.deposit)
      ) / 100;

    return {
      cost,
      contingency,
      totalCost,
      selling,
      profit,
      tax,
      total,
      deposit,
      balance: total - deposit
    };
  }

  function save(notify = false) {

    if (!activeProject || !estimate) return;

    activeProject.estimate = estimate;

    saveProject(false);

    if (notify) {
      alert('Project estimate saved.');
    }
  }

  function open() {

    if (!activeProject) {
      alert('Open or create a project first.');
      showProjects();
      return;
    }

    estimate = activeProject.estimate || fresh();

    render();
  }

  function render() {

    showWorkspace(`

      <div class="toolbar">

        <button class="action"
          onclick="SWEstimator.save();showHome()">
          Home
        </button>

        <button class="action"
          onclick="SWEstimator.save();openDesigner()">
          Room Designer
        </button>

        <button class="primary"
          onclick="SWEstimator.save(true)">
          Save Estimate
        </button>

        <button class="action"
          onclick="SWEstimator.proposal()">
          Customer Proposal
        </button>

      </div>

      <h1>Project Estimator</h1>

      <p>${esc(activeProject.name)}</p>

      <div class="panel">

        <h2>Engineering Materials</h2>

        <p>
          Import calculated material quantities
          from your cabinet engineering engine.
        </p>

        <button class="primary"
          onclick="SWEstimator.importMaterials()">
          Import Project Materials
        </button>

        <p id="est-import-status"></p>

      </div>

      <div class="panel">

        <h2>Materials & Labor</h2>

        <div style="overflow-x:auto">

          <table style="
            width:100%;
            min-width:680px;
            border-collapse:collapse;
          ">

            <thead>
              <tr>
                <th>Item</th>
                <th>Unit</th>
                <th>Qty</th>
                <th>Unit Cost</th>
                <th>Total</th>
                <th></th>
              </tr>
            </thead>

            <tbody>

              ${estimate.rows.map((r,i) => `

                <tr>

                  <td>
                    <input
                      style="width:180px"
                      value="${esc(r.name)}"
                      onchange="SWEstimator.edit(
                        ${i},'name',this.value
                      )">
                  </td>

                  <td>
                    <input
                      style="width:85px"
                      value="${esc(r.unit)}"
                      onchange="SWEstimator.edit(
                        ${i},'unit',this.value
                      )">
                  </td>

                  <td>
                    <input type="number"
                      min="0" step="0.01"
                      style="width:75px"
                      value="${number(r.qty)}"
                      oninput="SWEstimator.edit(
                        ${i},'qty',this.value
                      )">
                  </td>

                  <td>
                    <input type="number"
                      min="0" step="0.01"
                      style="width:95px"
                      value="${number(r.price)}"
                      oninput="SWEstimator.edit(
                        ${i},'price',this.value
                      )">
                  </td>

                  <td id="est-row-${i}">
                    ${money(r.qty * r.price)}
                  </td>

                  <td>
                    <button class="danger"
                      onclick="SWEstimator.remove(${i})">
                      ×
                    </button>
                  </td>

                </tr>

              `).join('')}

            </tbody>

          </table>

        </div>

        <br>

        <button class="action"
          onclick="SWEstimator.add()">
          + Add Custom Item
        </button>

      </div>

      <div class="panel">

        <h2>Pricing Strategy</h2>

        <div class="form-grid">

          ${setting('Profit margin (%)',
            'margin', 95)}

          ${setting('Contingency (%)',
            'contingency', 100)}

          ${setting('Effective sales tax (%)',
            'tax', 100)}

          ${setting('Deposit (%)',
            'deposit', 100)}

        </div>

        <p style="opacity:.7">
          Profit margin is calculated as a
          percentage of selling price, not
          as a markup on cost.
          Enter tax only as applicable.
        </p>

      </div>

      <div class="panel">

        <h2>Financial Summary</h2>

        <div id="est-summary"></div>

      </div>

      <div class="panel">

        <h2>Proposal Settings</h2>

        <label>

          <input type="checkbox"
            ${estimate.itemized ? 'checked' : ''}
            onchange="SWEstimator.option(
              'itemized',this.checked
            )">

          Show itemized pricing to customer

        </label>

        <br><br>

        <label>Project scope and notes</label>

        <textarea
          style="width:100%;min-height:120px"
          onchange="SWEstimator.option(
            'notes',this.value
          )"
        >${esc(estimate.notes)}</textarea>

        <br><br>

        <button class="primary"
          onclick="SWEstimator.proposal()">
          Generate Customer Proposal
        </button>

      </div>

    `);

    update();
  }

  function setting(label,key,max) {

    return `

      <label>

        ${label}

        <input type="number"
          min="0"
          max="${max}"
          step="0.1"
          value="${number(estimate[key])}"
          oninput="SWEstimator.option(
            '${key}',this.value
          )">

      </label>

    `;
  }

  function edit(i,key,value) {

    if (!estimate.rows[i]) return;

    estimate.rows[i][key] =
      key === 'qty' || key === 'price'
        ? number(value) : value;

    const row = estimate.rows[i];

    const cell = document.getElementById(
      'est-row-' + i
    );

    if (cell) {
      cell.textContent =
        money(row.qty * row.price);
    }

    update();
    save();
  }

  function option(key,value) {

    estimate[key] =
      key === 'notes' || key === 'itemized'
        ? value : number(value);

    update();
    save();
  }

  function add() {

    estimate.rows.push({
      name: 'Custom item',
      unit: 'each',
      qty: 1,
      price: 0
    });

    save();
    render();
  }

  function remove(i) {

    estimate.rows.splice(i,1);

    save();
    render();
  }

  function update() {

    const t = totals();

    const el = document.getElementById(
      'est-summary'
    );

    if (!el) return;

    const lines = [

      ['Direct project cost', t.cost],
      ['Contingency allowance', t.contingency],
      ['Total estimated cost', t.totalCost],
      ['Estimated profit', t.profit],
      ['Selling price before tax', t.selling],
      ['Sales tax', t.tax],
      ['Customer deposit', t.deposit],
      ['Remaining balance', t.balance]

    ];

    el.innerHTML = `

      ${lines.map(r => `

        <div style="
          display:flex;
          justify-content:space-between;
          gap:12px;
          padding:12px 0;
          border-bottom:1px solid #555;
        ">

          <span>${r[0]}</span>

          <strong>${money(r[1])}</strong>

        </div>

      `).join('')}

      <h2 style="color:#dfb784">
        Project Total: ${money(t.total)}
      </h2>

      <p>
        Estimated profit margin:
        ${t.selling > 0
          ? (t.profit / t.selling * 100)
              .toFixed(1)
          : '0.0'}%
      </p>

    `;
  }

  function importMaterials() {

    try {

      if (typeof SWEngineering === 'undefined') {
        throw new Error(
          'Engineering engine not loaded.'
        );
      }

      const result =
        SWEngineering.calculateProject(
          activeProject
        );

      let materials =
        result?.materials ||
        result?.materialSummary ||
        result?.summary?.materials;

      if (!materials && result?.parts) {

        materials = SWEngineering.materials(
          result.parts,
          activeProject.settings
        );
      }

      if (materials?.items) {
        materials = materials.items;
      }

      if (!materials ||
          typeof materials !== 'object') {

        throw new Error(
          'Material summary format not recognized.'
        );
      }

      const list = Array.isArray(materials)
        ? materials
        : Object.entries(materials).map(
            ([key,value]) => ({
              name:key,
              ...(typeof value === 'object'
                ? value : {})
            })
          );

      const aliases = [
        [/cabinet.*plywood|carcass/i,
          'Cabinet plywood'],
        [/back.*plywood/i,
          'Back plywood'],
        [/hardwood|solid wood/i,
          'Hardwood'],
        [/door.*panel/i,
          'Door panels'],
        [/drawer.*plywood/i,
          'Drawer plywood']
      ];

      let imported = 0;

      for (const item of list) {

        if (!item) continue;

        const name = String(
          item.name ||
          item.label ||
          item.material ||
          item.type ||
          ''
        );

        const match = aliases.find(
          a => a[0].test(name)
        );

        if (!match) continue;

        const qty = Number(
          match[1] === 'Hardwood'
            ? item.boardFeet ??
              item.bf ??
              item.quantity ??
              item.qty
            : item.sheets ??
              item.quantity ??
              item.qty
        );

        if (!Number.isFinite(qty) ||
            qty < 0) continue;

        let row = estimate.rows.find(
          r => r.name === match[1]
        );

        if (!row) {

          const d = defaults.find(
            r => r[0] === match[1]
          );

          row = {
            name:d[0],
            unit:d[1],
            qty:0,
            price:d[3]
          };

          estimate.rows.push(row);
        }

        row.qty = qty;

        imported++;
      }

      if (!imported) {
        throw new Error(
          'No compatible material quantities found.'
        );
      }

      save();
      render();

      document.getElementById(
        'est-import-status'
      ).textContent =
        imported +
        ' material entries imported. Verify quantities.';

    } catch(error) {

      alert(
        'Automatic import unavailable: ' +
        error.message +
        ' You can still enter quantities manually.'
      );

    }
  }

  function proposal() {

    save();

    const t = totals();

    const factor = t.cost > 0
      ? t.selling / t.cost : 0;

    const groups = [
      {name:'Materials and hardware', amount:0},
      {name:'Finishing', amount:0},
      {name:'Design and fabrication', amount:0},
      {name:'Installation and delivery', amount:0},
      {name:'Other project expenses', amount:0}
    ];

    estimate.rows.forEach(r => {

      let i = 0;

      if (/primer|paint|stain|finish/i.test(r.name))
        i = 1;

      else if (/design|fabrication/i.test(r.name))
        i = 2;

      else if (/installation|delivery/i.test(r.name))
        i = 3;

      else if (/overhead|consumable/i.test(r.name))
        i = 4;

      groups[i].amount +=
        number(r.qty) * number(r.price) * factor;
    });

    showWorkspace(`

      <div class="toolbar" id="proposal-tools">

        <button class="action"
          onclick="SWEstimator.open()">
          Back to Estimate
        </button>

        <button class="primary"
          onclick="window.print()">
          Print / Save PDF
        </button>

      </div>

      <style>

        @media print {

          body * {
            visibility:hidden;
          }

          #sw-proposal,
          #sw-proposal * {
            visibility:visible;
          }

          #sw-proposal {
            position:absolute;
            left:0;
            top:0;
            width:100%;
            box-sizing:border-box;
          }

          #proposal-tools {
            display:none !important;
          }

        }

      </style>

      <div id="sw-proposal" style="
        background:#fff;
        color:#30231c;
        padding:28px;
        border-radius:8px;
        margin:16px auto;
        max-width:850px;
        line-height:1.6;
      ">

        <div style="
          text-align:center;
          border-bottom:2px solid #a77b4e;
          padding-bottom:20px;
        ">

          <h1 style="color:#30231c">
            SAUCY WOODS LLC
          </h1>

          <p>
            Custom Cabinetry & Furniture
          </p>

          <em>
            Rooted in Faith. Built with Purpose.
          </em>

        </div>

        <h2 style="color:#30231c">
          Project Proposal
        </h2>

        <p>
          <strong>Project:</strong>
          ${esc(activeProject.name)}
        </p>

        <p>
          <strong>Prepared for:</strong>
          ${esc(activeProject.customer ||
            'Customer')}
        </p>

        <p>
          <strong>Date:</strong>
          ${new Date().toLocaleDateString()}
        </p>

        <h3>Project Scope</h3>

        <p style="white-space:pre-wrap">
          ${esc(estimate.notes ||
            'Custom cabinetry as outlined in the approved project design.')}
        </p>

        <h3>Project Investment</h3>

        ${estimate.itemized
          ? groups.filter(g => g.amount > 0)
              .map(g => `

                <div style="
                  display:flex;
                  justify-content:space-between;
                  gap:12px;
                  padding:10px 0;
                  border-bottom:1px solid #ddd;
                ">

                  <span>${g.name}</span>
                  <strong>${money(g.amount)}</strong>

                </div>

              `).join('')
          : ''}

        <p>
          Subtotal: ${money(t.selling)}
        </p>

        ${t.tax > 0
          ? `<p>Tax: ${money(t.tax)}</p>`
          : ''}

        <h2 style="color:#30231c">
          Total Investment: ${money(t.total)}
        </h2>

        <hr>

        <h3>Payment Summary</h3>

        <p>
          Proposed deposit:
          ${money(t.deposit)}
        </p>

        <p>
          Remaining balance:
          ${money(t.balance)}
        </p>

        <p style="font-size:13px">
          Preliminary proposal subject to final
          measurements, approved drawings,
          material selections and written agreement.
        </p>

        <br>

        <p>
          Customer signature:
          ______________________
        </p>

        <p>
          Date: __________________
        </p>

        <hr>

        <div style="text-align:center">
          Saucy Woods LLC<br>
          Friendswood, Texas<br>
          @saucywoods_llc
        </div>

      </div>

    `);
  }

  return {
    open,
    save,
    edit,
    option,
    add,
    remove,
    importMaterials,
    proposal
  };

})();

function openEstimator() {
  SWEstimator.open();
}

// END ALPHA 6 PROJECT ESTIMATOR
