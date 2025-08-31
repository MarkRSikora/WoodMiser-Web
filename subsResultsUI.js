// functions for Results UI
function resultsConfigUI() {
  buildResultsTable();
  const compareBtn = document.getElementById('btnCompare');
  const reportBtn = document.getElementById('btnReport');

  if (!compareBtn) return;
  if (!reportBtn) return;

  if (selectedSolutionKeys.length === 1) {
    reportBtn.style.display = 'inline-block';
  } else {
    reportBtn.style.display = 'none';
  }

  if (selectedSolutionKeys.length >= 2) {
    compareBtn.style.display = 'inline-block';
  } else {
    compareBtn.style.display = 'none';
  }

  const selStatus = document.getElementById('resultsSelStatus');
  const selectedCount = selectedSolutionKeys.length;
  const totalCount = document.querySelectorAll('#resultsTable tbody tr').length;

  // use global
  const metricText = currentResultsMetric;

  let msg = `Results displayed by ${metricText}. `;

  if (selectedCount === 0) {
    msg += 'Click one or more solutions for single or comparison report.';
  } else if (selectedCount === 1) {
    msg += '1 solution selected. Click Report for a detailed report.';
  } else {
    msg += `${selectedCount} solutions selected. Click Compare to see a comparison report.`;
  }

  selStatus.textContent = msg;
}

document.querySelectorAll('input[name="resultsMetric"]').forEach((radio) => {
  radio.addEventListener('change', (e) => {
    currentResultsMetric = e.target.value;
    buildResultsTable(); // rebuild rows & highlight
    resultsConfigUI(); // update status line & button visibility
  });
});

function buildResultsTable() {
  const tableBody = document.querySelector('#resultsTable tbody');
  tableBody.innerHTML = ''; // clear previous rows
  if (!Array.isArray(window.selectedSolutionKeys))
    window.selectedSolutionKeys = [];

  // Helper to create a row
  function createRow(label, sol) {
    const row = document.createElement('tr');

    // Label column (Top, Top-1, ..., Bottom-1, Bottom)
    const labelCell = document.createElement('td');
    labelCell.textContent = label;
    row.appendChild(labelCell);

    // Solution Key
    const keyCell = document.createElement('td');
    keyCell.textContent = sol.solutionKey || '';
    row.appendChild(keyCell);

    // Cost
    const costCell = document.createElement('td');
    costCell.textContent = `$${sol.totalCost.toFixed(0)}`;
    costCell.classList.add('col-cost');
    if (currentResultsMetric === 'cost')
      costCell.classList.add('active-metric');
    row.appendChild(costCell);

    // Efficiency
    const effCell = document.createElement('td');
    const effPct = Number.isFinite(Number(sol.efficiency))
      ? Number(sol.efficiency) * 100
      : 0;
    effCell.textContent = `${effPct.toFixed(0)}%`;
    effCell.classList.add('col-eff');
    if (currentResultsMetric === 'efficiency')
      effCell.classList.add('active-metric');
    row.appendChild(effCell);

    // Preference
    const prefCell = document.createElement('td');
    prefPct = Number.isFinite(Number(sol.preference))
      ? Number(sol.preference) * 100
      : 0;
    prefCell.textContent = `${prefPct.toFixed(0)}%`;
    prefCell.classList.add('col-pref');
    if (currentResultsMetric === 'preference')
      prefCell.classList.add('active-metric');
    row.appendChild(prefCell);

    // Attach key + click
    row.dataset.solutionKey = sol.solutionKey;
    row.addEventListener('click', handleSolutionRowClick);

    tableBody.appendChild(row);
  }

  // === Top N ===
  const topArr =
    currentResultsMetric === 'cost'
      ? topCostSolutions
      : currentResultsMetric === 'efficiency'
      ? topEfficiencySolutions
      : topPreferenceSolutions;

  const topCount = Math.min(ctl.nKeepTop, topArr.length);

  for (let i = 0; i < topCount; i++) {
    const sol = topArr[i];
    // Label uses the *real* count, not the configured one
    createRow(i === 0 ? 'Top' : `Top - ${i + 1}`, sol);
  }

  // Spacer row
  const spacerRow = document.createElement('tr');
  const spacerCell = document.createElement('td');
  spacerCell.colSpan = 5;
  spacerCell.innerHTML = '&nbsp;';
  spacerRow.appendChild(spacerCell);
  tableBody.appendChild(spacerRow);

  // === Bottom N (label anchored at the bottom row) ===
  const bottomArr =
    currentResultsMetric === 'cost'
      ? bottomCostSolutions
      : currentResultsMetric === 'efficiency'
      ? bottomEfficiencySolutions
      : bottomPreferenceSolutions;

  const bottomCount = Math.min(ctl.nKeepBottom, bottomArr.length);

  for (let i = 0; i < bottomCount; i++) {
    const sol = bottomArr[i];
    // Use the *real* count so a single row is labeled "Bottom" (not "Bottom - 4")
    const isBottomRow = i === bottomCount - 1;
    const label = isBottomRow ? 'Bottom' : `Bottom - ${bottomCount - i}`;
    createRow(label, sol);
  }

  // === Restore selection highlight after rebuild ===
  document.querySelectorAll('#resultsTable tbody tr').forEach((row) => {
    const key = row.dataset.solutionKey;
    if (key && selectedSolutionKeys.includes(key)) {
      row.classList.add('selected');
    }
  });
}

function handleSolutionRowClick(event) {
  const tr = event.currentTarget;
  const key = tr.dataset.solutionKey;

  if (!key) return; // skip spacer rows

  // 🔎 get the label from the first cell
  const labelCell = tr.querySelector('td:first-child');
  const labelText = labelCell ? labelCell.textContent.trim() : '';

  //console.log('Row label:', labelText); // e.g., "Top - 4"

  if (event.ctrlKey || event.metaKey) {
    // Ctrl (or ⌘ on Mac): toggle selection
    const idx = selectedSolutionKeys.indexOf(key);
    if (idx >= 0) {
      selectedSolutionKeys.splice(idx, 1); // remove
      tr.classList.remove('selected');
    } else {
      selectedSolutionKeys.push(key); // add
      tr.classList.add('selected');
    }
  } else {
    // Regular click: clear all and select this one
    document
      .querySelectorAll('#resultsTable tbody tr.selected')
      .forEach((r) => r.classList.remove('selected'));
    selectedSolutionKeys = [key];
    tr.classList.add('selected');
  }

  // store globally if you want to use it in reports
  window.selectedSolutionLabel = labelText;
  selectedSolutionLabel = labelText;
  updateSolutionSummary();
  resultsConfigUI();
}

function findSolutionByKey(key) {
  return solutions.find((sol) => sol.solutionKey === key) || null;
}

//reformatLength(String(prod.productLength), 'ft in /best');

function renderCollapsibleSection(id, title, innerHTML, open = false) {
  return `
    <details class="wm-collapsible" ${open ? 'open' : ''} data-section="${esc(
    id
  )}">
      <summary>${esc(title)}</summary>
      <div class="wm-collapsible-body">
        ${innerHTML}
      </div>
    </details>`;
}

// Attach one-time handlers for expand/collapse all
function attachSummaryPanelEvents(panel) {
  if (panel.__wmSummaryBound) return;
  panel.__wmSummaryBound = true;

  panel.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const details = panel.querySelectorAll('details.wm-collapsible');
    if (action === 'expand-all') details.forEach((d) => (d.open = true));
    if (action === 'collapse-all') details.forEach((d) => (d.open = false));
  });
}

function updateSolutionSummary() {
  const panel = document.getElementById('solutionSummaryContent');

  if (
    !Array.isArray(window.selectedSolutionKeys) ||
    selectedSolutionKeys.length === 0
  ) {
    panel.innerHTML =
      '<div class="summary-placeholder">No solution selected.</div>';
    return;
  }

  // Build controls + cards for each selected solution
  const controlsHTML = `
    <div class="summary-controls">
      <button type="button" data-action="expand-all" title="Expand all sections">Expand all</button>
      <button type="button" data-action="collapse-all" title="Collapse all sections">Collapse all</button>
    </div>`;

  const cardsHTML =
    selectedSolutionKeys
      .map((k) => findSolutionByKey(k))
      .filter(Boolean)
      .map((sol) => buildSolutionSummaryHTML(sol))
      .join('') ||
    '<div class="summary-placeholder">No matching solutions.</div>';

  panel.innerHTML = controlsHTML + cardsHTML;
  attachSummaryPanelEvents(panel);
}

function money(n) {
  return (Number(n) || 0).toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
  });
}

function fmt(num, digits = 2) {
  return (Number(num) || 0).toFixed(digits);
}

function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (m) => {
    switch (m) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      default:
        return m;
    }
  });
}

function buildSolutionSummaryHTML(sol) {
  const purchases = Array.isArray(sol.purchases) ? sol.purchases.slice() : [];

  // ---- Metrics section
  const metricsSectionHTML = `
    <ul class="metrics-list">
      <li><strong>Total Cost:</strong> ${money(sol.totalCost)}</li>
      <li><strong>Efficiency:</strong> ${fmt(sol.efficiency * 100, 0)}%</li>
      <li><strong>Preference Score:</strong> ${fmt(
        sol.preference * 100,
        0
      )}%</li>
      <li><strong>Length Used:</strong> ${fmt(sol.totalLengthUsed, 0)} in</li>
      <li><strong>Length Purchased:</strong> ${fmt(
        sol.totalLengthPurchased,
        0
      )} in</li>
      <li><strong>Waste:</strong> ${fmt(
        (sol.totalLengthPurchased || 0) - (sol.totalLengthUsed || 0),
        0
      )} in</li>
    </ul>`;

  // ---- Purchases section (GROUPED by provider, material, thickness, width, length)
  function makeGroupKey(p) {
    const prod = p.product || {};
    const provider = (prod.productProvider || '').trim().toLowerCase();
    const material = (prod.productMaterial || '').trim().toLowerCase();
    const t = Number(prod.nominalThickness) || 0;
    const w = Number(prod.nominalWidth) || 0;
    const len = Number(prod.productLength) || 0;
    return [provider, material, t, w, len].join('|');
  }

  // group purchases
  const groups = new Map();
  for (const p of purchases) {
    const k = makeGroupKey(p);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }

  // sort groups by provider → material → thickness → width → length
  const sortedGroups = Array.from(groups.values()).sort((ga, gb) => {
    const pa = ga[0]?.product || {},
      pb = gb[0]?.product || {};
    const prov = (pa.productProvider || '').localeCompare(
      pb.productProvider || '',
      undefined,
      { sensitivity: 'base' }
    );
    if (prov) return prov;
    const mat = (pa.productMaterial || '').localeCompare(
      pb.productMaterial || '',
      undefined,
      { sensitivity: 'base' }
    );
    if (mat) return mat;
    const t =
      (Number(pa.nominalThickness) || 0) - (Number(pb.nominalThickness) || 0);
    if (t) return t;
    const w = (Number(pa.nominalWidth) || 0) - (Number(pb.nominalWidth) || 0);
    if (w) return w;
    return (Number(pa.productLength) || 0) - (Number(pb.productLength) || 0);
  });

  // render grouped rows (no pieces / no per-board breakdown here)
  const purchasesHTML = sortedGroups
    .map((g) => {
      const p0 = g[0];
      const prod = p0.product || {};

      const provider = esc((prod.productProvider || '').trim() || 'Unknown');
      const type = esc(prod.productType || '?');
      const lengthStr = reformatLength(
        String(prod.productLength || 0),
        'ft. in. /best'
      );
      const material = esc(prod.productMaterial || '?');

      // preference: ensure at most one set of parens
      const rawPref = String(prod.productPreferred || '').trim();
      const prefClean = rawPref.replace(/^\((.*)\)$/, '$1');
      const pref = prefClean ? `(${esc(prefClean)})` : '';

      const unitPrice = Number(prod.productCost) || 0;
      const qtyBoards = g.length; // number of purchases in this group
      const totalPrice = unitPrice * qtyBoards;

      return `
      <li>
        ${provider} (${type}) ${lengthStr} ${material}, qty ${qtyBoards} @ ${money(
        unitPrice
      )} = ${money(totalPrice)} ${pref}
      </li>`;
    })
    .join('');

  const purchasesSectionHTML = purchasesHTML
    ? `<ul class="simple-list">${purchasesHTML}</ul>`
    : `<div>No purchases recorded.</div>`;

  // ---- Assemble card (only Metrics + Purchases)
  return `
    <div class="summary-card" data-solution="${esc(
      sol.solutionKey || sol.key || ''
    )}">
      <div class="summary-header">
        <div class="summary-title">Solution ${esc(
          sol.solutionKey || sol.key || ''
        )}</div>
        <div class="summary-sub">Provider → Material → Thickness → Width → Length</div>
      </div>

      ${renderCollapsibleSection(
        'metrics',
        'Metrics',
        metricsSectionHTML,
        true
      )}
      ${renderCollapsibleSection(
        'purchases',
        'Purchases by Provider',
        purchasesSectionHTML,
        true
      )}
    </div>`;
}
