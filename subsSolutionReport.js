function showSolutionReportSection() {
  console.log('✅ ENTER showSolutionReportSection()');

  // 0) Make the section visible FIRST
  try {
    showSection('solutionReportSection'); // <-- ensure the correct section id
    console.log('🌟 showSection(solutionReportSection) called');
  } catch (e) {
    console.warn('showSection not available or failed:', e);
  }

  try {
    // 1) Identify selected solution
    const solutionKey = getSelectedSolutionKeySafe();
    if (!solutionKey) {
      console.warn('showSolutionReportSection: No solution selected.');
      alert('Select a solution in Results first.');
      return;
    }

    const sol =
      typeof solutions !== 'undefined'
        ? solutions.find((s) => String(s.solutionKey) === String(solutionKey))
        : null;

    if (!sol) {
      console.error(
        'showSolutionReportSection: Could not find solution:',
        solutionKey
      );
      alert('Could not find the selected solution object.');
      return;
    }

    // // 2) Build ephemeral reporting data
    // console.log('🔎 ephemeral reporting data');
    // const unitsExpanded = expandPurchases(sol); // -> flat array of purchased units
    // const unitsSorted = sortPurchasesForReporting(unitsExpanded);
    // assignMarks(unitsSorted); // sets .mark (1..n) and .displayLabel "<n>"

    unitsSorted = [];
    // const cutPlans = buildCutPlans(sol, unitsSorted, window.ctl || {});
    // const cutSequence = buildCutSequenceBySawStop(
    //   sol,
    //   unitsSorted,
    //   window.ctl || {}
    // );
    // const supplierRollups = computeSupplierRollups(unitsSorted, cutPlans);

    // 3) Prepare the report container
    const reportTarget = document.getElementById('solutionReportContent');
    if (!reportTarget) {
      console.error('❌ Cannot find #solutionReportContent');
      return;
    }
    reportTarget.innerHTML = ''; // Clear previous content
    console.log('📍 injecting into', reportTarget);

    console.log('🔎 ready to renderGeneral');
    const ctl = window.lastCtlUsed || {};
    renderGeneral(sol, ctl);
    console.log('🔎 Done with renderGeneral');
    console.log('🔎 ready to renderShopping');
    renderShopping(sol.purchases);
    console.log('🔎 Done with renderShopping');
    console.log('ready to instance reportPieces[]');
    instanceRptPieces();
    console.log('done with instanceRptPieces()');
    console.log('🔎 ready to renderMeasureMark');
    renderMandM(reportPieces);
    console.log('🔎 Done with renderMeasureMark');
    console.log('🔎 ready to renderCutting');
    renderCuttingTable();
    console.log('🔎 Done with renderCutting');

    // 4) Show the report screen
    if (typeof showSection === 'function') {
      showSection('solutionReportSection'); // matches your index.html container id
    } else {
      // Fallback: hide other screens and show this one
      document
        .querySelectorAll('.screen')
        .forEach((el) => (el.style.display = 'none'));
      const rpt = document.getElementById('solutionReportSection');
      if (rpt) rpt.style.display = 'block';
    }
  } catch (err) {
    console.error('showSolutionReportSection failed:', err);
    alert(
      'Sorry, failed to build the Solution Report. See console for details.'
    );
  }
}

/*****************************************
 * Safe helper: get selected solution key
 *****************************************/
function getSelectedSolutionKeySafe() {
  // Prefer an app-provided function if you already have one:
  if (typeof getSelectedSolutionKey === 'function') {
    try {
      return getSelectedSolutionKey();
    } catch {
      /* fallthrough */
    }
  }
  // Fallback: read the selected row from #resultsTable (first selected <tr>)
  const tbl = document.getElementById('resultsTable');
  if (!tbl) return null;
  const sel =
    tbl.querySelector('tbody tr.selected') ||
    tbl.querySelector("tbody tr[aria-selected='true']");
  if (!sel) return null;

  // Your Results columns are: Solution (rank) | Key | Cost | Eff | Pref
  // The "Key" is column index 1:
  const cells = sel.querySelectorAll('td');
  if (!cells || cells.length < 2) return null;
  return cells[1].textContent.trim();
}

/************************************
 * Data prep helpers (initial stubs)
 ************************************/
function toInches() {
  return 'xxx';
}

// Build the saw-stop outer-loop sequence used by "Cutting Sequence"
// Return array of rows sorted/grouped by saw setting:
// [{ sawSettingIn, purchaseMark, type, pieceLabel, lenBeforeIn, lenAfterIn }]
function buildCutSequenceBySawStop(sol, unitsSorted, ctl) {
  // Stub: empty sequence so renderer shows a polite placeholder.
  return [];
}

/********************
 * Renderers (stubs)
 ********************/
function getSolutionRankLabel(solutionKey) {
  const metric = currentResultsMetric || 'cost';
  const topList = window[`top${capitalize(metric)}Solutions`] || [];
  const bottomList = window[`bottom${capitalize(metric)}Solutions`] || [];

  const topIndex = topList.findIndex((sol) => sol.solutionKey === solutionKey);
  if (topIndex === 0) return 'Top';
  if (topIndex > 0) return `Top-${topIndex}`;

  const bottomIndex = bottomList.findIndex(
    (sol) => sol.solutionKey === solutionKey
  );
  if (bottomIndex === bottomList.length - 1) return 'Bottom';
  if (bottomIndex >= 0) return `Bottom-${bottomList.length - 1 - bottomIndex}`;

  return ''; // not in top or bottom
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function renderGeneral(sol, ctl) {
  const byId = (id) => document.getElementById(id);

  // Project name
  const elProjName = byId('repProjName');
  if (elProjName) {
    elProjName.textContent = ctl?.projectName ?? 'no project name';
  }

  // Solution key + metric + rank (e.g., SO001 — Cost (Top-1))
  const elSolKey = byId('repSolKey');
  if (elSolKey) {
    const key = sol.solutionKey || '—';

    const metricLabelMap = {
      cost: 'Cost',
      efficiency: 'Efficiency',
      preference: 'Preference',
    };
    const metric = metricLabelMap[currentResultsMetric] || '';

    const rank = selectedSolutionLabel || '';
    const label = metric + (rank ? ` (${rank})` : '');

    elSolKey.textContent = label ? `${key} — ${label}` : key;
  }

  // Total cost
  const elCost = byId('repTotalCost');
  if (elCost) {
    elCost.textContent = fmtMoney(sol.totalCost);
  }

  // Efficiency
  const elEff = byId('repEfficiency');
  if (elEff) {
    const eff = sol.metrics?.efficiency ?? sol.efficiency ?? null;
    elEff.textContent = eff !== null ? fmtPct(eff) : '—';
  }

  // Preference
  const elPref = byId('repPreference');
  if (elPref) {
    const pref = sol.metrics?.preference ?? sol.preference ?? null;
    elPref.textContent = pref !== null ? fmtPct(pref) : '—';
  }

  // Iterations
  const elIter = byId('repIter');
  if (elIter) {
    elIter.textContent = ctl?.iterations ?? sol.iterations ?? '—';
  }

  // Kerf
  const elKerf = byId('repKerf');
  if (elKerf) {
    const kerfVal = ctl?.kerf ?? ctl?.numKerf ?? null;
    elKerf.textContent = kerfVal !== null ? fmtInchesText(kerfVal) : '—';
  }

  // Cutoff
  const elCutoff = byId('repCutoff');
  if (elCutoff) {
    const cutoffVal = ctl?.cutoff ?? ctl?.numCutoff ?? null;
    elCutoff.textContent = cutoffVal !== null ? fmtInchesText(cutoffVal) : '—';
  }

  // Notes
  const elNotes = byId('repNotes');
  if (elNotes) {
    elNotes.textContent = ctl?.userNotes ?? sol.notes ?? '';
  }
}

function renderMeasureMark(cutPlans) {
  const host = document.getElementById('repMeasureMark');
  if (!host) return;

  if (!cutPlans || cutPlans.size === 0) {
    host.innerHTML = `<em>No measure/mark data available yet.</em>`;
    return;
  }

  let html = '';
  // Iterate by purchase mark order
  [...cutPlans.keys()]
    .sort((a, b) => a - b)
    .forEach((mark) => {
      const plan = cutPlans.get(mark);
      html += `
      <table class="mm-table" style="width:100%; border-collapse:collapse; margin-bottom:14px;">
        <thead>
          <tr>
            <th>Purchased Item ID</th>
            <th>Type</th>
            <th>Purchase Length</th>
            <th>Measure from Initial Cutoff End</th>
            <th>Mark as Piece ID</th>
            <th>In-Between Marks</th>
          </tr>
        </thead>
        <tbody>
          ${
            plan.cuts && plan.cuts.length
              ? plan.cuts
                  .map((c, idx) => {
                    const leading =
                      idx === 0
                        ? `<td>${escapeHtml(
                            plan.displayLabel
                          )}</td><td>${escapeHtml(
                            plan.type || ''
                          )}</td><td>${fmtFeetInches(
                            plan.purchaseLengthIn
                          )}</td>`
                        : `<td></td><td></td><td></td>`;
                    return `
                    <tr>
                      ${leading}
                      <td>${fmtInches(c.measureFromCutoffIn)}</td>
                      <td>${escapeHtml(c.pieceLabel || '')}</td>
                      <td>${fmtInches(c.inBetweenIn)}</td>
                    </tr>
                  `;
                  })
                  .join('')
              : `
                <tr>
                  <td>${escapeHtml(plan.displayLabel)}</td>
                  <td>${escapeHtml(plan.type || '')}</td>
                  <td>${fmtFeetInches(plan.purchaseLengthIn)}</td>
                  <td colspan="3"><em>No cuts assigned to this purchase yet.</em></td>
                </tr>
              `
          }
        </tbody>
      </table>
    `;
    });

  host.innerHTML = html;
}

function renderCutting(cutSequence) {
  const host = document.getElementById('repCutting');
  if (!host) return;

  if (!cutSequence || !cutSequence.length) {
    host.innerHTML = `<em>No cutting sequence available yet.</em>`;
    return;
  }

  // Group by sawSettingIn
  const groups = {};
  cutSequence.forEach((r) => {
    const key = String(r.sawSettingIn || '');
    (groups[key] ||= []).push(r);
  });

  let html = `
    <table class="cut-table" style="width:100%; border-collapse:collapse;">
      <thead>
        <tr>
          <th>Saw Length Setting</th>
          <th>Purchased Item ID</th>
          <th>Type</th>
          <th>Cut Piece Number</th>
          <th>Length Before Cut</th>
          <th>Length After Cut</th>
          <th>Done</th>
        </tr>
      </thead>
      <tbody>
  `;

  Object.keys(groups)
    .sort((a, b) => toNumber(a) - toNumber(b))
    .forEach((saw, idx) => {
      const rows = groups[saw];
      rows.forEach((r, i) => {
        const groupClass = i === 0 ? ` class="group-start"` : '';
        html += `
        <tr${groupClass}>
          <td>${i === 0 ? fmtInches(Number(saw)) : ''}</td>
          <td>${escapeHtml(
            r.displayLabel || (r.purchaseMark ? `<${r.purchaseMark}>` : '')
          )}</td>
          <td>${escapeHtml(r.type || '')}</td>
          <td>${escapeHtml(r.pieceLabel || '')}</td>
          <td>${fmtInches(r.lenBeforeIn)}</td>
          <td>${fmtInches(r.lenAfterIn)}</td>
          <td><input type="checkbox" class="done-check" /></td>
        </tr>
      `;
      });
    });

  html += `</tbody></table>`;
  host.innerHTML = html;
}

function triggerRenderSolutionReport() {
  const key = getSelectedSolutionKeySafe();
  console.log('🔎 selected key from getSelectedSolutionKeySafe:', key);
  if (!key) {
    wmAlert?.('Select a solution in Results first.');
    return;
  }
  showSection('solutionReportSection');
  renderSolutionReport(key);
}

/*****************
 * Small utilities
 *****************/
function toInchesSafe(maybeInches, text) {
  if (typeof maybeInches === 'number') return maybeInches;
  if (typeof maybeInches === 'string') return parseInchesLoose(maybeInches);
  if (typeof text === 'string') return parseInchesLoose(text);
  return 0;
}

function fmtMoney(v) {
  const n = Number(v) || 0;
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD' });
}
function fmtPct(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function fmtNumber(v) {
  const n = Number(v) || 0;
  return n.toFixed(2);
}
function fmtInches(v) {
  const n = Number(v) || 0;
  // simple decimal inches for now; plug in your fraction formatter later
  return `${n.toFixed(3).replace(/\.?0+$/, '')}"`;
}
function fmtFeetInches(inches) {
  const n = Number(inches) || 0;
  const ft = Math.floor(n / 12);
  const inch = n - ft * 12;
  if (ft <= 0) return fmtInches(inch);
  return `${ft}′ ${fmtInches(inch)}`;
}
function fmtInchesText(v) {
  if (typeof v === 'number') return fmtInches(v);
  if (typeof v === 'string') return v;
  return '—';
}
function toNumber(x) {
  const n = Number(x);
  return isNaN(n) ? 0 : n;
}
function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**********************************************
 * Export to global (if needed by inline HTML)
 **********************************************/
window.showSolutionReportSection = showSolutionReportSection;
window.renderSolutionReport = showSolutionReportSection;
window.triggerRenderSolutionReport = triggerRenderSolutionReport;

window.purchasesSelected = new Set();

///////////////////////////////
// * Shopping List Functions */
///////////////////////////////
function renderShopping(purchases) {
  if (!Array.isArray(purchases) || purchases.length === 0) return;

  // Step 1: Sort and annotate purchases with .tag, .mark, .groupKey
  sortedPurchases = buildSortedPurchasesForReport(purchases);

  // Step 2: Group sorted purchases by productKey
  groupPurchasesForShopping(sortedPurchases);

  // Step 3: Render the grouped shopping table with subtotals and totals
  renderShoppingTable(shoppingList, 'repShopping');
}

function clearHighlights() {
  purchasesSelected.clear();

  // Remove highlight class from all matching rows
  document.querySelectorAll('.highlighted').forEach((row) => {
    row.classList.remove('highlighted');
  });

  console.log('✨ Highlights cleared.');
}

function buildSortedPurchasesForReport(purchases) {
  // Clone the purchases array so we don't mutate the original
  const sorted = [...purchases];

  // Step 1: Sort purchases by product attributes
  sorted.sort(
    (a, b) =>
      a.product.productProvider.localeCompare(b.product.productProvider) ||
      normalizeText(a.product.productMaterial).localeCompare(
        normalizeText(b.product.productMaterial)
      ) ||
      a.product.nominalThickness - b.product.nominalThickness ||
      a.product.nominalWidth - b.product.nominalWidth ||
      a.product.productLength - b.product.productLength
  );

  // Step 2: Assign fresh mark/tag to each product, and groupKey to each purchase
  const seenProducts = new Set();
  let currentMark = 1;

  sorted.forEach((p) => {
    const prod = p.product;

    // Always assign fresh mark and tag to this purchase (not product) in this run
    p.mark = currentMark;
    p.tag = `<${currentMark}>`;
    seenProducts.add(prod);
    currentMark++;

    // Step 3: Assign groupKey to purchase for potential grouping downstream
    p.groupKey = [
      prod.productProvider,
      normalizeText(prod.productMaterial),
      prod.nominalThickness,
      prod.nominalWidth,
      prod.productLength,
    ].join('|');
  });

  return sorted;
}

function groupPurchasesForShopping(sortedPurchases) {
  shoppingList = [];
  let currentGroup = null;
  let startMark = null;
  let endMark = null;

  // Debug: list of incoming purchases
  console.log('🔍 Purchases entering groupPurchasesForShopping:');
  sortedPurchases.forEach((purchase, i) => {
    console.log(
      `${String(i + 1).padStart(2, '0')} | productKey=${
        purchase.product.productKey
      } | groupKey='${purchase.groupKey}' | mark=${purchase.mark}`
    );
  });

  for (const purchase of sortedPurchases) {
    const p = purchase.product;
    const groupKey = purchase.groupKey;

    if (!currentGroup || currentGroup.groupKey !== groupKey) {
      // Finalize and push previous group
      if (currentGroup) {
        finalizeShoppingGroup(currentGroup);
        shoppingList.push(currentGroup);
      }

      // Start new group
      currentGroup = {
        groupKey,
        sortedPurchases: [], // ← NEW: array of purchases in this group
        shoplistDOMptr: null, // ← NEW: pointer to <tr> created later in renderShopping

        productKey: p.productKey,
        supplier: p.productProvider || '',
        material: normalizeText(p.productMaterial || ''),
        materialText: p.productMaterial || '',
        type: p.productType || '',

        nominalThickness: p.nominalThickness || 0,
        nominalWidth: p.nominalWidth || 0,
        nominalThicknessText: p.nominalThickness?.text ?? '',
        nominalWidthText: p.nominalWidth?.text ?? '',
        productLength: p.productLength || 0,
        productLengthText: p.productLength?.text ?? '',

        unitCost: p.productCost || 0,
        unitCostText: fmtMoney(p.productCost || 0),
        limitNumber: p.productLimitNumber || 0,
        preference: p.productPreferred || '',
        notes: p.productNotes || '',

        quantity: 0,
        totalCost: 0,
        lengthPurchased: 0,
        lengthUsed: 0,
        lengthRemain: 0,

        tagText: '',
        purchaseKeys: new Set(),
      };

      // Initialize tag range
      startMark = endMark = purchase.mark;
      currentGroup.tagText = `<${startMark}>`;
    } else {
      // Continuing group → update tag range and tagText
      endMark = purchase.mark;
      currentGroup.tagText =
        startMark === endMark
          ? `<${startMark}>`
          : `<${startMark}> to <${endMark}>`;
    }

    // Accumulate quantities and totals
    currentGroup.quantity++;
    currentGroup.totalCost += p.productCost || 0;
    currentGroup.lengthPurchased += p.productLength;
    currentGroup.lengthUsed += purchase.lengthUsed || 0;
    currentGroup.lengthRemain += purchase.lengthRemaining || 0;

    if (purchase.purchaseKey) {
      currentGroup.purchaseKeys.add(purchase.purchaseKey);
    }

    // ⬇️ NEW: Link purchase back to group
    currentGroup.sortedPurchases.push(purchase);
    purchase.parentGroup = currentGroup;
  }

  // Final group
  if (currentGroup) {
    finalizeShoppingGroup(currentGroup);
    shoppingList.push(currentGroup);
  }

  // Debug: final groups
  console.log('🛒 Final Shopping List groups:');
  shoppingList.forEach((g, i) => {
    console.log(
      `${String(i + 1).padStart(2, '0')} | supplier='${
        g.supplier
      }' | groupKey='${g.groupKey}' | qty=${g.quantity} | tags=${g.tagText}`
    );
  });

  return shoppingList;
}

function finalizeShoppingGroup(group) {
  // Format all length-based fields using reformatLength
  group.lengthPurchasedText = reformatLength(
    String(group.lengthPurchased),
    ' ft. in. /best'
  );

  group.lengthUsedText = reformatLength(
    String(group.lengthUsed),
    ' ft. in. /best'
  );

  group.lengthRemainText = reformatLength(
    String(group.lengthRemain),
    ' ft. in. /best'
  );

  group.productLengthText = reformatLength(
    String(group.productLength),
    ' ft. in. /best'
  );

  // Cost and efficiency formatting
  group.totalCostText = fmtMoney(group.totalCost);

  group.useEfficiency = group.lengthPurchased
    ? group.lengthUsed / group.lengthPurchased
    : 0;
  group.useEfficiencyText = fmtPct(group.useEfficiency);

  // Remove legacy tag display formatting
  // group.tagText is already set during grouping

  // Optional type fallback
  group.type =
    group.type || `${group.nominalThicknessText}x${group.nominalWidthText}`;
}

function renderShoppingTable(groupedRows, hostId = 'repShopping') {
  const host = document.getElementById(hostId);
  if (!host || !Array.isArray(groupedRows)) return;

  if (groupedRows.length === 0) {
    host.innerHTML = `<em>No purchases to display.</em>`;
    return;
  }

  const table = document.createElement('table');
  table.classList.add('shopping-table');

  // Header row
  const header = document.createElement('tr');
  [
    'Supplier',
    'Type',
    'Material',
    'Length',
    'Limit',
    'Qty',
    'Unit Cost',
    'Subtotal',
    'Purchased Length',
    'Length Used',
    'Eff%',
    'Length Remain',
    'Tags',
    'Preference',
    'Notes',
  ].forEach((label) => {
    const th = document.createElement('th');
    th.textContent = label;
    header.appendChild(th);
  });
  table.appendChild(header);

  let currentSupplier = '';
  let subtotalQty = 0,
    subtotalCost = 0,
    subtotalPurchased = 0,
    subtotalUsed = 0,
    subtotalRemain = 0;

  let grandQty = 0,
    grandCost = 0,
    grandPurchased = 0,
    grandUsed = 0,
    grandRemain = 0;

  groupedRows.forEach((grp, idx) => {
    const isLastRow = idx === groupedRows.length - 1;
    const nextSupplier = isLastRow ? null : groupedRows[idx + 1].supplier;
    const isNewSupplier = grp.supplier !== currentSupplier;

    // compare normalized supplier names to avoid stray-space/casing splits
    const isLastOfSupplier =
      isLastRow ||
      normalizeText(nextSupplier || '') !== normalizeText(grp.supplier || '');

    // start/run tracking
    if (isNewSupplier) currentSupplier = grp.supplier;

    // accumulate subtotals and grand totals
    subtotalQty += grp.quantity || 0;
    subtotalCost += grp.totalCost || 0;
    subtotalPurchased += grp.lengthPurchased || 0;
    subtotalUsed += grp.lengthUsed || 0;
    subtotalRemain += grp.lengthRemain || 0;

    grandQty += grp.quantity || 0;
    grandCost += grp.totalCost || 0;
    grandPurchased += grp.lengthPurchased || 0;
    grandUsed += grp.lengthUsed || 0;
    grandRemain += grp.lengthRemain || 0;

    // render group row
    const row = document.createElement('tr');
    row.classList.add('shopping-row');
    row.dataset.productKey = grp.productKey;
    row.dataset.purchaseKeys = JSON.stringify([...grp.purchaseKeys]);

    row.innerHTML = `
      <td>${grp.supplier}</td>
      <td>${grp.type}</td>
      <td>${grp.materialText}</td>
      <td>${grp.productLengthText}</td>
      <td>${grp.limitNumber}</td>
      <td>${grp.quantity}</td>
      <td>${grp.unitCostText}</td>
      <td>${grp.totalCostText}</td>
      <td>${grp.lengthPurchasedText}</td>
      <td>${grp.lengthUsedText}</td>
      <td>${grp.useEfficiencyText}</td>
      <td>${grp.lengthRemainText}</td>
      <td>${grp.tagText || ''}</td>
      <td>${grp.preference}</td>
      <td>${grp.notes}</td>
    `;

    row.addEventListener('click', () => {
      handleShoppingRowClick(row);
    });

    table.appendChild(row);
    // Assign the row DOM pointer for group and all purchases
    grp.shoplistDOMptr = row;
    if (Array.isArray(grp.sortedPurchases)) {
      for (const purchase of grp.sortedPurchases) {
        purchase.shoplistDOMptr = row;
      }
    }

    // render supplier subtotal AFTER the last row for that supplier
    if (isLastOfSupplier) {
      const eff = subtotalPurchased ? subtotalUsed / subtotalPurchased : 0;
      const subtotalRow = document.createElement('tr');
      subtotalRow.classList.add('supplier-subtotal');
      subtotalRow.innerHTML = `
        <td colspan="5"><strong>${grp.supplier} Total</strong></td>
        <td>${subtotalQty}</td>
        <td></td>
        <td>${fmtMoney(subtotalCost)}</td>
        <td>${reformatLength(String(subtotalPurchased), ' ft. in. /best')}</td>
        <td>${reformatLength(String(subtotalUsed), ' ft. in. /best')}</td>
        <td>${fmtPct(eff)}</td>
        <td>${reformatLength(String(subtotalRemain), ' ft. in. /best')}</td>
        <td colspan="3"></td>
      `;
      table.appendChild(subtotalRow);

      // reset for next supplier run
      subtotalQty =
        subtotalCost =
        subtotalPurchased =
        subtotalUsed =
        subtotalRemain =
          0;
    }

    // grand total at the very end
    if (isLastRow) {
      const eff = grandPurchased ? grandUsed / grandPurchased : 0;
      const totalRow = document.createElement('tr');
      totalRow.classList.add('solution-total');
      totalRow.innerHTML = `
        <td colspan="5"><strong>Solution Total</strong></td>
        <td>${grandQty}</td>
        <td></td>
        <td>${fmtMoney(grandCost)}</td>
        <td>${reformatLength(String(grandPurchased), ' ft. in. /best')}</td>
        <td>${reformatLength(String(grandUsed), ' ft. in. /best')}</td>
        <td>${fmtPct(eff)}</td>
        <td>${reformatLength(String(grandRemain), ' ft. in. /best')}</td>
        <td colspan="3"></td>
      `;
      table.appendChild(totalRow);
    }
  });

  host.innerHTML = '';
  host.appendChild(table);
}

/////////////////////
// * Report Pieces //
/////////////////////
function instanceRptPieces() {
  reportPieces = [];
  let myRow = 0;

  // reset piece provisioning counters
  for (const p of pieces) {
    p.pieceNumberProvisioned = 0;
  }

  for (const sp of sortedPurchases) {
    sp.cutLengthRemaining = sp.product.productLength - cutoff;
    sp.rptPieces = [];
    sp.tempPiecesProvisioned = [];

    for (const piece of sp.piecesProvisioned) {
      piece.pieceNumberProvisioned++;

      const rpt = new clsReportPiece();
      Object.assign(rpt, piece); // OR use structuredClone(piece)
      const total = rpt.pieceTotalNumberRequired || rpt.pieceNumberRequired;
      rpt.tag = `${rpt.pieceName} ${piece.pieceNumberProvisioned} of ${total}`;

      console.log(
        `🔍 Instancing rptPiece for ${rpt.tag}: shoplistDOMptr =`,
        sp.shoplistDOMptr
      );
      rpt.shoplistDOMptr = sp.shoplistDOMptr;
      console.log('rpt.shoplistDOMptr = ' + rpt.shoplistDOMptr);

      reportPieces.push(rpt);
      sp.rptPieces.push(rpt);
      sp.tempPiecesProvisioned.push(rpt);

      //console.log('instanced rptPiece', rpt.tag);
    }

    // Calculations for measure and mark MandM for the sorted purchase object sp
    // imagine a line moving from front of piece (after cutoff) and moving
    // down the length for every rptPiece.  We want to know
    // measurement from cutoff end to beginning of piece
    // measurement from uncut end to beginning of piece
    // length of piece
    let lineLoc = 0;
    for (const rptPiece of sp.rptPieces) {
      rptPiece.MandMFromCutoff = lineLoc + rptPiece.pieceLength;
      rptPiece.MandMFromUncutoff = sp.cutLengthRemaining - lineLoc;
      lineLoc = lineLoc + rptPiece.pieceLength + kerf;
      console.log(
        'MandM for ' +
          ' type ' +
          rptPiece.pieceType +
          ', ' +
          rptPiece.tag +
          ', line at ' +
          rptPiece.MandMFromCutoff +
          ', from length of ' +
          sp.cutLengthRemaining +
          ', row ' +
          myRow
      );
    }
    myRow = myRow + 1;
  }
}

//////////////////////////
// * Measure and Mark * //
//////////////////////////
function renderMandM(reportPieces) {
  console.log('In renderMandM');
  if (!Array.isArray(sortedPurchases) || sortedPurchases.length === 0) return;

  renderMandMTable(sortedPurchases);
}

function renderMandMTable(sortedPurchases) {
  console.log('in renderMandMTable');
  const table = document.getElementById('repMeasureMark');
  if (!table) return;

  // Clear any existing content
  table.innerHTML = '';

  // --- Add Header ---
  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');

  const headers = [
    { html: 'Purchase Tag<br><span class="hdr-sub">Provider</span>' },
    {
      html: 'Piece Type<br><span class="hdr-sub">Purchase Length</span><span class="hdr-sub">Material</span>',
    },
    { text: 'Piece Tag' },
    { text: 'Piece Length' },
    { text: 'Mark from Cutoff' },
    { text: 'Mark from Uncut' },
  ];

  for (const h of headers) {
    const th = document.createElement('th');
    if (h.html) th.innerHTML = h.html;
    else th.textContent = h.text;
    headerRow.appendChild(th);
  }
  thead.appendChild(headerRow);
  table.appendChild(thead);

  // --- Add Body ---
  const tbody = document.createElement('tbody');

  for (const purchase of sortedPurchases) {
    let firstRow = true;

    for (const rptPiece of purchase.rptPieces) {
      const row = document.createElement('tr');
      rptPiece.MandMDOMptr = row;

      // ✅ Attach click event
      row.addEventListener('click', () => handleMandMRowClick(row));

      // Column 1: Purchase Tag + Provider (only on first row of a purchase group)
      const col1 = document.createElement('td');

      if (firstRow) {
        const tagSpan = document.createElement('span');
        tagSpan.textContent = purchase?.tag ?? '(no tag)';

        const br = document.createElement('br');

        const providerSpan = document.createElement('span');
        providerSpan.className = 'provider';
        providerSpan.textContent = purchase?.product?.productProvider ?? '';

        col1.append(tagSpan, br, providerSpan);
      } else {
        col1.textContent = ''; // keep grouped look
      }
      row.appendChild(col1);

      // Column 2: Piece Type (line 1) / Purchase Length (line 2) / Material (line 3)
      const col2 = document.createElement('td');

      // Try common field names, fall back gracefully
      const pieceTypeText = rptPiece?.pieceType ?? rptPiece?.type ?? '(type)';

      let purchaseLengthText = '';
      const rawLen = purchase?.product?.productLength;
      // If you already have a length-to-text helper, use it here:
      // e.g., purchaseLengthText = fmtInchesText(convertToInches(rawLen));
      if (typeof rawLen === 'string' || typeof rawLen === 'number') {
        purchaseLengthText = String(rawLen);
      } else if (rawLen && typeof rawLen === 'object') {
        // light fallback if your length object carries a text value
        purchaseLengthText = rawLen.text ?? '';
      }

      const materialText = purchase?.product?.productMaterial ?? '';

      // Build stacked lines
      const line1 = document.createElement('span');
      line1.textContent = pieceTypeText;

      const line2 = document.createElement('span');
      line2.className = 'sub';
      line2.textContent = purchaseLengthText;

      const line3 = document.createElement('span');
      line3.className = 'sub';
      line3.textContent = materialText;

      col2.append(
        line1,
        document.createElement('br'),
        line2,
        document.createElement('br'),
        line3
      );
      row.appendChild(col2);

      // Column 3: Piece Tag
      const col3 = document.createElement('td');
      col3.textContent = rptPiece.tag;
      row.appendChild(col3);

      // Column 4: Piece Length
      const col4 = document.createElement('td');
      col4.textContent = fmtInches(rptPiece.pieceLength);
      row.appendChild(col4);

      // Column 5: Measurement from Cutoff (inches on top, ft/in/best below)
      const cutoffInches =
        rptPiece?.MandMFromCutoff ?? rptPiece?.MandMFromCutoffInches ?? 0; // fallback names if needed
      row.appendChild(buildLengthCell(cutoffInches));

      // Column 6: Measurement from Uncut (inches on top, ft/in/best below)
      const uncutInches =
        rptPiece?.MandMFromUncut ??
        rptPiece?.MandMFromUncutoff ?? // handle your existing name
        rptPiece?.MandMFromUncutInches ??
        0;
      row.appendChild(buildLengthCell(uncutInches));

      tbody.appendChild(row);
      firstRow = false;
    }
  }

  table.appendChild(tbody);
}

function buildLengthCell(inchesVal) {
  const td = document.createElement('td');

  const raw = inchesVal ?? 0;
  const pretty = reformatLength(String(raw), 'ft. in. /best') || '';

  const top = document.createElement('span');
  top.className = 'len-inch';
  top.textContent = `${raw}"`;

  const bottom = document.createElement('span');
  bottom.className = 'len-pretty';
  bottom.textContent = pretty;

  td.append(top, bottom); // no <br>
  return td;
}

/////////////////////
/* Cutting Section */
/////////////////////
function getUniqueSortedLengths(pieces) {
  if (!Array.isArray(pieces)) return [];

  const seen = new Set();
  const unique = [];

  for (const p of pieces) {
    const len = Number(p.pieceLength);
    if (!seen.has(len)) {
      seen.add(len);
      unique.push(len);
    }
  }

  unique.sort((a, b) => b - a); // Descending
  return unique;
}

function prepCuttingData() {
  for (let isp = 0; isp < sortedPurchases.length; isp++) {
    const purchase = sortedPurchases[isp];

    if (
      !purchase ||
      !purchase.product ||
      typeof purchase.product.productLength !== 'number'
    ) {
      console.warn('Invalid purchase or missing product length at index', isp);
      continue;
    }

    purchase.cutLengthRemaining = purchase.product.productLength - cutoff;
    purchase.provisionedPiecesShadow = [...purchase.piecesProvisioned];
  }
}

function renderCuttingTable() {
  uniqueLengths = getUniqueSortedLengths(pieces);
  prepCuttingData();

  const tableContainer = document.getElementById('repCutting');
  tableContainer.innerHTML = '';
  const table = document.createElement('table');
  table.classList.add('cutting-table');

  // 🧩 Add thead with column headers
  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  const headers = [
    'Saw Setting',
    'Purchase Info',
    'Length Before Cut',
    'Piece Cut',
    'Length After Cut',
  ];
  headers.forEach((text) => {
    const th = document.createElement('th');
    th.textContent = text;
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);
  table.appendChild(thead);

  // 🧩 Add tbody
  const tbody = document.createElement('tbody');

  for (
    let iUniqueLength = 0;
    iUniqueLength < uniqueLengths.length;
    iUniqueLength++
  ) {
    const thisUniqueLength = uniqueLengths[iUniqueLength];
    let firstrowUniqueLength = true;

    for (let iPurch = 0; iPurch < sortedPurchases.length; iPurch++) {
      const thisPurch = sortedPurchases[iPurch];
      let firstrowPurch = true;
      const thisPurchTag = thisPurch.tag;

      for (let iPiece = 0; iPiece < thisPurch.rptPieces.length; iPiece++) {
        const thisPiece = thisPurch.rptPieces[iPiece];
        const thisPieceTag = thisPiece.tag;

        if (thisPiece.pieceLength > thisUniqueLength) continue;
        if (thisPiece.pieceLength < thisUniqueLength) break;

        const lengthBefore = thisPurch.cutLengthRemaining;
        const lengthAfter = lengthBefore - thisPiece.pieceLength - kerf;
        thisPurch.cutLengthRemaining = lengthAfter;

        const row = document.createElement('tr');
        row.classList.add('cutting-row');
        row.dataset.purchasekey = thisPurch.purchaseKey;
        row.dataset.piecekey = thisPiece.pieceKey;
        row._rptPiece = thisPiece;
        thisPiece.CuttingDOMptr = row;

        row.addEventListener('click', () => handleCuttingRowClick(row));

        // Column 1: Saw Setting
        const td1 = document.createElement('td');
        if (firstrowUniqueLength) {
          td1.innerHTML = `
            ${thisUniqueLength.toFixed(3)}"<br>
            ${reformatLength(String(thisUniqueLength), 'ft. in. \\best')}
          `;
          firstrowUniqueLength = false;
        } else {
          td1.innerHTML = '&nbsp;';
        }

        // Column 2: Purchase Info
        const td2 = document.createElement('td');
        if (firstrowPurch) {
          td2.innerHTML = `
            ${thisPurchTag}<br>
            <span class="provider">${thisPurch.product.productProvider}</span>
            <span class="sub">${
              thisPurch.product.productType +
              ', ' +
              thisPurch.product.productMaterial
            }</span>
            <span class="sub">${reformatLength(
              String(thisPurch.product.productLength),
              'ft. in. \\best'
            )}</span>
          `;
          firstrowPurch = false;
        } else {
          td2.innerHTML = '&nbsp;';
        }

        // Column 3: Length Before
        const td3 = buildLengthCell(lengthBefore);

        // Column 4: Piece Being Cut
        const td4 = document.createElement('td');
        td4.innerHTML = `
          ${thisPieceTag}<br>
          ${Number(thisPiece.pieceLength)
            .toFixed(3)
            .replace(/\.?0+$/, '')}"
        `;

        // Column 5: Length After
        const td5 = buildLengthCell(lengthAfter);

        row.append(td1, td2, td3, td4, td5);
        tbody.appendChild(row);
      }
    }
  }

  table.appendChild(tbody);
  tableContainer.appendChild(table);
}

//////////////////////////////////
// * table row click handlers * //
//////////////////////////////////
function clearTableHighlights() {
  // ✅ Clear MandM highlights
  document
    .querySelectorAll('#repMeasureMark tr')
    .forEach((r) => r.classList.remove('highlighted'));

  // ✅ Clear Shopping List highlights
  document
    .querySelectorAll('#repShopping table tr')
    .forEach((r) => r.classList.remove('highlighted'));

  // ✅ Clear Cutting Sequence highlights
  document
    .querySelectorAll('#repCutting table tr')
    .forEach((r) => r.classList.remove('highlighted'));
}

function handleShoppingRowClick(rowElement) {
  // 1) Clear existing highlights + select this row
  clearTableHighlights();
  rowElement.classList.add('highlighted');

  // 2) Resolve the clicked group
  const group = shoppingList?.find((g) => g.shoplistDOMptr === rowElement);
  if (!group) return;

  // 3) Highlight MandM rows provisioned to this group (existing)
  group.sortedPurchases.forEach((purchase) => {
    purchase.rptPieces.forEach((rptPiece) => {
      if (rptPiece.MandMDOMptr) {
        rptPiece.MandMDOMptr.classList.add('highlighted');
      }
    });
  });

  // 4) NEW: Highlight ALL matching rows in the Cutting table
  let anyCutRow = false;

  group.sortedPurchases.forEach((purchase) => {
    // prefer direct DOM pointers on each rptPiece
    purchase.rptPieces.forEach((rptPiece) => {
      if (rptPiece.CuttingDOMptr) {
        rptPiece.CuttingDOMptr.classList.add('highlighted');
        anyCutRow = true;
      }
    });

    // fallback: query by purchaseKey if pointers weren’t set
    if (!anyCutRow && purchase.purchaseKey != null) {
      const key = String(purchase.purchaseKey);
      const sel = `#repCutting table tr[data-purchasekey="${CSS.escape(key)}"]`;
      document.querySelectorAll(sel).forEach((tr) => {
        tr.classList.add('highlighted');
        anyCutRow = true;
      });
    }
  });

  // 5) Optional: keep first highlighted Cutting row in view
  if (anyCutRow) {
    const firstCut = document.querySelector('#repCutting tr.highlighted');
    if (firstCut)
      firstCut.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

function handleCuttingRowClick(rowElement) {
  console.log('called handleCuttingRowClick');
  clearTableHighlights();
  rowElement.classList.add('highlighted');

  // Prefer the direct pointer we attached during render
  let clickedRptPiece = rowElement._rptPiece || null;

  // Fallback: scan (in case a future refactor forgot to attach _rptPiece)
  if (!clickedRptPiece) {
    outerLoop: for (const group of shoppingList) {
      for (const purchase of group.sortedPurchases) {
        for (const rptPiece of purchase.rptPieces) {
          if (rptPiece.CuttingDOMptr === rowElement) {
            clickedRptPiece = rptPiece;
            break outerLoop;
          }
        }
      }
    }
  }

  if (!clickedRptPiece) {
    console.warn('Could not find rptPiece for clicked cutting row');
    return;
  }

  // 🎯 Highlight linked rows (Shopping + MandM) if pointers exist
  if (clickedRptPiece.shoplistDOMptr) {
    clickedRptPiece.shoplistDOMptr.classList.add('highlighted');
  }
  if (clickedRptPiece.MandMDOMptr) {
    clickedRptPiece.MandMDOMptr.classList.add('highlighted');
  }

  // Optional: keep the clicked row visible
  rowElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
