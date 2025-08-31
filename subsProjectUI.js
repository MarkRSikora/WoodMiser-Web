function projectConfigUI(whatCalledMe = '') {
  //alert('projectConfigUI called with whatclicked = ' + whatclicked);

  if (whatCalledMe !== '') {
    modelSaveEligible = true;
  }

  // hide all fileactions
  btnManager.hideGroup('productFileActions');
  btnManager.hideGroup('pieceFileActions');

  // Show the model navigation buttons
  btnManager.showGroup('modelNavButtons');

  // Show the model Save/Cancel
  if (modelSaveEligible === true) {
    btnManager.showGroup('modelSaveCancel');
  } else {
    btnManager.hideGroup('modelSaveCancel');
  }
}

async function calculate() {
  projectConfigUI('calculate');

  if (isRunning) return;
  isRunning = true;
  setCalculating(true);

  try {
    ctl = new ProjectControls();
    readProjectControls();
    window.ctl = ctl;
    window.lastCtlUsed = structuredClone(ctl); // ✅ preserve a copy for reporting
    clearProjectWarnings();
    resetProductNumberUsed();
    updateProductPreferences();
    buildPossibleProducts();
    buildPrunedProducts();
    resetProductNumberUsed();
    buildProductCandidates();
    buildBaseWorkflow();

    if (projectWarningsFatal > 0) {
      wmAlert('Fatal errors prevented execution (see Warnings).');
      return;
    }

    if (projectWarningsNonFatal > 0) {
      const choice = await wmConfirmX({
        message:
          'There are non-fatal warnings. Do you want to continue with execution?',
        which: 'yesno',
        buttons: { yes: 'Proceed', no: 'Cancel' },
        returnFlag: 'buttons',
      });
      if (choice !== 'yes') return;
    }

    // --- AUTO calibration flow (transitory) ---
    if (inCalibration) {
      let nRecommended = 0,
        fit = null;
      try {
        ({ nRecommended, fit } = await manageCalibrations());
      } finally {
        inCalibration = false; // guaranteed reset
      }

      const suspected = Number.isFinite(fit?.Cinf)
        ? `$${fit.Cinf.toFixed(2)}`
        : '—';
      const accept = await wmConfirmX({
        message:
          `Recommended iterations: ${nRecommended}\n` +
          `Suspected best-cost goal: ${suspected}\n` +
          `Proceed?`,
        which: 'yesno',
        buttons: { yes: 'Accept & Run', no: 'Cancel' },
        returnFlag: 'default',
      });

      //alert('accept = >' + accept + '<');
      if (accept !== true) return;
      ctl.iterations = Math.ceil(nRecommended);
      const inp = document.getElementById('numIterations');
      if (inp) inp.value = String(ctl.iterations);
    }

    if (!Number.isFinite(ctl.iterations) || ctl.iterations <= 0) {
      logProjectWarning('fatal', 'Resolved iterations ≤ 0. Aborting.');
      return;
    }

    // Begin solutioning
    solutions = [];
    zeroSolutionBuckets();

    // --- RUN SOLVER (await it) ---
    await runSolver(ctl.iterations); // or await runSolver() if it reads ctl internally

    // Consolidate, select defaults, refresh UI
    consolidateUniqueSolutions();
    selectedSolutionKeys = [];
    currentResultsMetric = 'cost';
    const costRadio = document.querySelector(
      'input[name="resultsMetric"][value="cost"]'
    );
    if (costRadio) costRadio.checked = true;
    resultsConfigUI();

    console.log('Calculate: complete');
    alert('Calculations complete.');
    updateKPIs();
  } finally {
    isRunning = false;
    setCalculating(false);
  }
}

function setCalculating(isOn) {
  const btn = document.getElementById('btnCalculate');
  if (!btn) return;
  btn.classList.toggle('loading', isOn);
  btn.disabled = isOn;
  btn.setAttribute('aria-busy', isOn ? 'true' : 'false');
  const lbl = btn.querySelector('.label');
  if (lbl) lbl.textContent = isOn ? 'Working…' : 'Calculate';
}

// helper: micro-pause to let the UI breathe
const tick = () => new Promise((r) => setTimeout(r, 0)); // or requestAnimationFrame

async function runSolver() {
  const BATCH = 5000;

  // loop over the number of iterations
  for (let iteration = 1; iteration <= ctl.iterations; iteration++) {
    //alert('iteration' + iteration);

    // reset the purchases
    purchases = [];

    // get a new workflow (global variable) and execute the workflow
    getNewWorkflow();
    for (let wfStep = 0; wfStep < workflow.length; wfStep++) {
      let myPiece = workflow[wfStep];

      // build the purchase candidates for this piece
      buildPurchaseCandidates(myPiece);

      // provision the piece
      provisionPiece(myPiece);
    }
    //console.log(purchases);

    // loop over all the purchases and sort the provisioned pieces in descending order
    for (let iPurchase = 0; iPurchase < purchases.length; iPurchase++) {
      let myPurchase = purchases[iPurchase];
      myPurchase.piecesProvisioned = sortPiecesByLength(
        myPurchase.piecesProvisioned
      );
    }

    // now that the purchases have been made, create a new solution object and populate it
    const sol = new clsSolution();
    sol.solutionKey = generateNewSolutionKey(solutions, 'SO', 'last');
    sol.iterationNumber = iteration;

    // attach full purchase objects you just built
    sol.setPurchasesChrono(purchases);

    // loop over purchases to calculate metrics
    // init
    sol.totalCost = 0;
    sol.totalLengthPurchased = 0;
    sol.totalLengthUsed = 0;

    let prefScore = 0;
    let prefCount = 0;

    for (let i = 0; i < purchases.length; i++) {
      const pu = purchases[i];
      const prod = pu && pu.product ? pu.product : {};

      // totals
      sol.totalCost += Number(prod.productCost) || 0;
      sol.totalLengthPurchased += Number(prod.productLength) || 0;

      // used length
      const pcs = Array.isArray(pu.piecesProvisioned)
        ? pu.piecesProvisioned
        : [];
      for (let j = 0; j < pcs.length; j++) {
        sol.totalLengthUsed += Number(pcs[j]?.pieceLength) || 0;
      }

      // preference scoring (preferred=+2, neutral=+1, avoid=−1, exclude=−2)
      const pref = String(prod.productPreferred || '')
        .trim()
        .toLowerCase();
      if (pref === 'preferred') prefScore += 2;
      else if (pref === 'neutral') prefScore += 1;
      else if (pref === 'avoid') prefScore -= 1;
      else if (pref === 'exclude') prefScore -= 2;

      prefCount += 1;
    }

    // derived
    sol.totalLengthUnused = Math.max(
      0,
      sol.totalLengthPurchased - sol.totalLengthUsed
    );
    sol.efficiency =
      sol.totalLengthPurchased > 0
        ? sol.totalLengthUsed / sol.totalLengthPurchased
        : 0;

    // normalize preference avg [-2..+2] -> [0..1]
    const avgPref = prefCount ? prefScore / prefCount : 0;
    sol.preference = Math.min(1, Math.max(0, (avgPref + 2) / 4));

    // sort the purchases by provider->material->thickness->width->length
    sol._rebuildProviderOrder();

    // build the solution key based on the purchases within it
    sol.canonicalKey = buildSolutionSignature(sol.purchasesByProvider);
    sol.canonicalHash = hashCanonicalKey(sol.canonicalKey);

    // Insert solution into Leader / Loser Solutions
    // DEBUGGING
    // sol.totalCost = Math.round((50 + Math.random() * 50) * 100) / 100; // 50..100, 2dp
    // sol.efficiency = Math.round((50 + Math.random() * 50) * 100) / 10000; // 50..100, 2dp
    // sol.preference = Math.round((50 + Math.random() * 50) * 100) / 10000; // 50..100, 2dp

    solutionInsertion(sol);

    if (iteration % BATCH === 0) await tick(); // yield to avoid "page unresponsive"
  }

  // work on the next iteration
}

let _syncingProductPrefs = false;
let isRunning = false;

function updateProductPreferences(whoClickedMe = '') {
  if (_syncingProductPrefs) return;

  if (whoClickedMe !== '') {
    projectConfigUI(whoClickedMe);
  }

  const chkAll = document.getElementById('prefAll');
  const chkPreferred = document.getElementById('prefPreferred');
  const chkNeutral = document.getElementById('prefNeutral');
  const chkAvoid = document.getElementById('prefAvoid');
  const chkExclude = document.getElementById('prefExclude');

  _syncingProductPrefs = true;

  if (whoClickedMe === 'all') {
    // User toggled All — mirror to all individual boxes
    const v = chkAll.checked;
    chkPreferred.checked = v;
    chkNeutral.checked = v;
    chkAvoid.checked = v;
    chkExclude.checked = v;
  } else if (whoClickedMe !== '') {
    // User toggled an individual — adjust All accordingly
    const allFourChecked =
      chkPreferred.checked &&
      chkNeutral.checked &&
      chkAvoid.checked &&
      chkExclude.checked;

    if (chkAll.checked && !allFourChecked) {
      chkAll.checked = false;
    } else if (!chkAll.checked && allFourChecked) {
      chkAll.checked = true;
    }
  } else {
    // whoClickedMe === '' → programmatic update: leave current checks as-is
    // but still sync All from individuals
    chkAll.checked =
      chkPreferred.checked &&
      chkNeutral.checked &&
      chkAvoid.checked &&
      chkExclude.checked;
  }

  _syncingProductPrefs = false;

  // Sync global object
  productPreferences.preferred = chkPreferred.checked;
  productPreferences.neutral = chkNeutral.checked;
  productPreferences.avoid = chkAvoid.checked;
  productPreferences.exclude = chkExclude.checked;
  productPreferences.all = chkAll.checked;

  // Live update
  piecesProvisionable();
}

function passProductPreferenceCheck(myProduct) {
  // determines if myProduct passes the product preference selections from the user

  // if the myProduct is null or undefined, we have a real problem upstream so
  // throw a fatal warning
  if (!myProduct) {
    logProjectWarning(
      'fatal',
      'passProductPreferenceCheck called with undefined product.'
    );
    return false;
  }

  const pref = normalizeText(myProduct.productPreferred ?? '');

  if (
    pref !== 'preferred' &&
    pref !== 'avoid' &&
    pref !== 'neutral' &&
    pref !== 'exclude'
  ) {
    logProjectWarning(
      'fatal',
      `Invalid preference "${pref}" for product ${
        myProduct.key ?? '(unknown key)'
      }`
    );
    return false;
  }

  if (pref === 'preferred' && productPreferences.preferred) {
    return true;
  }
  if (pref === 'neutral' && productPreferences.neutral) {
    return true;
  }
  if (pref === 'avoid' && productPreferences.avoid) {
    return true;
  }
  if (pref === 'exclude' && productPreferences.exclude) {
    return true;
  }
  return false;
}

function logProjectWarning(severity, msg) {
  // default to nonfatal if severity isn't recognized
  const sev = severity === 'fatal' ? 'fatal' : 'nonfatal';
  projectWarnings.push({ severity: sev, msg: msg });

  // Update the UI every time a warning is logged
  renderProjectWarnings();
}

function renderProjectWarnings() {
  /**
   * Render all warnings from projectWarnings into the #warningsBox element.
   */
  const box = document.getElementById('warningsBox');
  if (!box) return;

  if (projectWarnings.length === 0) {
    box.innerHTML = "<div class='no-warnings'>No warnings.</div>";
    return;
  }

  // Build HTML for each warning
  box.innerHTML = projectWarnings
    .map(
      (w) => `
        <div class="warning ${w.severity}">
          <strong>${w.severity.toUpperCase()}:</strong> ${w.msg}
        </div>
      `
    )
    .join('');
}

function clearProjectWarnings() {
  projectWarnings = [];
  renderProjectWarnings();
}

function buildPossibleProducts() {
  // loops through all products[ ] and makes sure: 1) the product passed the preference check
  // and 2)has dimensions/material that can be used by at least 1 piece.

  // initialize possibleProducts
  possibleProducts = [];

  // loop over all products
  for (let iProduct = 0; iProduct < products.length; iProduct++) {
    const myProduct = products[iProduct];
    const prodWidth = Number(myProduct.nominalWidth);
    const prodThickness = Number(myProduct.nominalThickness);
    const prodMaterial = normalizeText(myProduct.productMaterial);
    const prodLength = Number(myProduct.productLength);

    // do we pass the product preference check?
    if (!passProductPreferenceCheck(myProduct)) {
      continue;
    }

    // Loop over all the pieces finding at least 1 piece that can be used for this product
    for (let iPiece = 0; iPiece < pieces.length; iPiece++) {
      const myPiece = pieces[iPiece];
      const pieceWidth = Number(myPiece.nominalWidth);
      const pieceThickness = Number(myPiece.nominalThickness);
      const pieceLength = Number(myPiece.pieceLength);
      const pieceMaterial = normalizeText(myPiece.pieceMaterial);

      if (
        prodWidth === pieceWidth &&
        prodThickness === pieceThickness &&
        prodMaterial === pieceMaterial &&
        prodLength - kerf >= pieceLength
      ) {
        possibleProducts.push(myProduct);
        break;
      }
    }
  }

  // ---- after the loop, check stranded count ----
  const strandedCount = products.length - possibleProducts.length;
  if (strandedCount > 0) {
    logProjectWarning(
      'nonfatal',
      `${strandedCount} product${
        strandedCount > 1 ? 's' : ''
      } stranded (no matching piece).`
    );
  }
}

function buildPrunedProducts() {
  // search through all possibleProducts[] to find identical products with respect to
  // dimensions and neglect those with a higher cost (only if unlimited)
  prunedProducts = [];

  if (!Array.isArray(possibleProducts) || possibleProducts.length === 0) return;

  const doPrune = !!(ctl && ctl.pruneProducts);

  for (let iProduct = 0; iProduct < possibleProducts.length; iProduct++) {
    const myProduct = possibleProducts[iProduct];
    const prodWidth = Number(myProduct.nominalWidth);
    const prodThickness = Number(myProduct.nominalThickness);
    const prodMaterial = normalizeText(myProduct.productMaterial);
    const prodLength = Number(myProduct.productLength);
    const prodCost = Number(myProduct.productCost);

    // === Fatal NaN trap ===
    if (
      !Number.isFinite(prodWidth) ||
      !Number.isFinite(prodThickness) ||
      !Number.isFinite(prodLength) ||
      !Number.isFinite(prodCost)
    ) {
      logProjectWarning(
        'fatal',
        `Invalid product data at index ${iProduct} (NaN in dimensions or cost): ${JSON.stringify(
          myProduct
        )}`
      );
      continue;
    }

    // See if this product is already included in prunedProducts[]
    let pruneFound = false;
    let pruneProduct = null;
    let pruneReplace = -1;

    for (let jProduct = 0; jProduct < prunedProducts.length; jProduct++) {
      pruneProduct = prunedProducts[jProduct];
      const pruneWidth = Number(pruneProduct.nominalWidth);
      const pruneThickness = Number(pruneProduct.nominalThickness);
      const pruneMaterial = normalizeText(pruneProduct.productMaterial);
      const pruneLength = Number(pruneProduct.productLength);

      if (
        pruneWidth === prodWidth &&
        pruneThickness === prodThickness &&
        pruneMaterial === prodMaterial &&
        pruneLength === prodLength
      ) {
        pruneFound = true;
        pruneReplace = jProduct;
        break;
      }
    }

    // If no identical-spec product found yet, just add it.
    if (!pruneFound) {
      prunedProducts.push(myProduct);
      continue;
    }

    // --- Minimal rule change starts here ---

    // If pruning is OFF, keep both.
    if (!doPrune) {
      prunedProducts.push(myProduct);
      continue;
    }

    // Prune ONLY when both are unlimited. If either is limited, keep both.
    const thisLimited = !!myProduct.productIsLimited;
    const otherLimited = !!pruneProduct.productIsLimited;

    if (thisLimited || otherLimited) {
      // Optional: warn if cheaper is limited and a pricier twin exists.
      if (thisLimited && prodCost < Number(pruneProduct.productCost)) {
        logProjectWarning(
          'nonfatal',
          `Not pruning ${pruneProduct.productKey} ($${
            Number(pruneProduct.productCost) || 0
          }) ` +
            `because cheaper ${myProduct.productKey} ($${prodCost}) is limited.`
        );
      } else if (otherLimited && Number(pruneProduct.productCost) < prodCost) {
        logProjectWarning(
          'nonfatal',
          `Not pruning ${myProduct.productKey} ($${prodCost}) ` +
            `because cheaper ${pruneProduct.productKey} ($${
              Number(pruneProduct.productCost) || 0
            }) is limited.`
        );
      }
      prunedProducts.push(myProduct); // keep fallback
      continue;
    }

    // Both unlimited and option is ON → apply cost rule.
    if (prodCost > Number(pruneProduct.productCost)) {
      continue; // drop higher-priced duplicate
    }

    if (prodCost === Number(pruneProduct.productCost)) {
      prunedProducts.push(myProduct); // allow equal-cost twins
      continue;
    }

    // myProduct is cheaper → replace existing entry
    prunedProducts[pruneReplace] = myProduct;
  }
}

function resetProductNumberUsed() {
  if (!Array.isArray(products)) return;

  for (const p of products) {
    p.productNumberUsed = 0;
  }
}

function readProjectControls() {
  if (!ctl) ctl = new projectControls();

  // Text
  ctl.projectName = document.getElementById('inpProjectName').value;

  // Checkboxes
  ctl.randomizeWorkflow = document.getElementById('chkRandomize').checked;
  ctl.pruneProducts = document.getElementById(
    'chkEliminateHigherPriced'
  ).checked;
  ctl.myShopPref = document.getElementById('chkUseMyShopFirst').checked;
  ctl.prefPreferred = document.getElementById('prefPreferred').checked;
  ctl.prefNeutral = document.getElementById('prefNeutral').checked;
  ctl.prefAvoid = document.getElementById('prefAvoid').checked;
  ctl.prefExclude = document.getElementById('prefExclude').checked;
  ctl.prefAll = document.getElementById('prefAll').checked;

  // Iterations: allow "auto" or non-negative integer
  const raw = (document.getElementById('numIterations').value || '').trim();
  ctl.iterationsRaw = raw;

  if (raw.toLowerCase() === 'auto') {
    ctl.isAutoIterations = true;
    // either keep the default already in ctl.iterations (e.g., 1000) ...
    // or set it explicitly here:
    // ctl.iterations = 1000;
    inCalibration = true;
  } else {
    ctl.isAutoIterations = false;
    const n = Number(raw.replace(/,/g, ''));
    if (Number.isFinite(n) && n >= 0) {
      ctl.iterations = Math.floor(n);
    } else {
      ctl.iterations = 0; // sentinel; your caller can bail if 0 is invalid
      logProjectWarning(
        'fatal',
        "Number of iterations is invalid. Please enter a non-negative integer or 'auto'."
      );
    }
  }

  // Numeric fields (accept commas; coerce NaN to 0)
  const assemblies = Number(
    document.getElementById('numAssemblies').value.replace(/,/g, '')
  );
  const kerfVal = Number(
    document.getElementById('numKerf').value.replace(/,/g, '')
  );
  const cutoffVal = Number(
    document.getElementById('numCutoff').value.replace(/,/g, '')
  );
  const keepTop = Number(
    document.getElementById('numSaveTop').value.replace(/,/g, '')
  );
  const keepBottom = Number(
    document.getElementById('numSaveBottom').value.replace(/,/g, '')
  );

  ctl.nAssemblies = Number.isFinite(assemblies) ? assemblies : 0;

  //ctl.kerf = Number.isFinite(kerfVal) ? kerfVal : 0;
  const rawkerf = document.getElementById('numKerf').value.trim();
  const lenkerf = parseLengthFromText(rawkerf);
  ctl.kerf = convertToInches(lenkerf);
  kerf = ctl.kerf;

  //ctl.cutoff = Number.isFinite(cutoffVal) ? cutoffVal : 0;
  const rawcutoff = document.getElementById('numCutoff').value.trim();
  const lencutoff = parseLengthFromText(rawcutoff);
  ctl.cutoff = convertToInches(lencutoff);
  cutoff = ctl.cutoff;

  ctl.nKeepTop = Number.isFinite(keepTop) ? keepTop : 0;
  ctl.nKeepBottom = Number.isFinite(keepBottom) ? keepBottom : 0;

  // Global mirrors if you still need them
  kerf = ctl.kerf;
  cutoff = ctl.cutoff;

  // Warnings / defaults for save counts (your choice to default to 5)
  if (ctl.nKeepTop === 0) {
    logProjectWarning(
      'nonfatal',
      'Top solutions count is 0 — will default to 5.'
    );
    ctl.nKeepTop = 5;
  }
  if (ctl.nKeepBottom === 0) {
    logProjectWarning(
      'nonfatal',
      'Bottom solutions count is 0 — will default to 5.'
    );
    ctl.nKeepBottom = 5;
  }

  ctl.userNotes = document.getElementById('txtNotes').value.trim();
}

function buildProductCandidates() {
  // prunedProducts is an array of product OBJECTS (pointers)
  for (let iPiece = 0; iPiece < pieces.length; iPiece++) {
    const piece = pieces[iPiece];
    piece.productCandidates = [];

    const pieceWidth = Number(piece.nominalWidth) || 0;
    const pieceThickness = Number(piece.nominalThickness) || 0;
    const pieceLength = Number(piece.pieceLength) || 0;
    const pieceMaterial = normalizeText(piece.pieceMaterial);

    for (let j = 0; j < prunedProducts.length; j++) {
      const prod = prunedProducts[j];

      const prodWidth = Number(prod.nominalWidth) || 0;
      const prodThickness = Number(prod.nominalThickness) || 0;
      const prodLength = Number(prod.productLength) || 0;
      const prodMaterial = normalizeText(prod.productMaterial);

      if (
        prodMaterial === pieceMaterial &&
        prodWidth === pieceWidth && // exact width match
        prodThickness === pieceThickness && // exact thickness match
        prodLength - cutoff >= pieceLength // length sufficient (cutoff accounted)
      ) {
        piece.productCandidates.push(prod); // keep product pointer
      }
    }

    piece.pieceIsMatchable = piece.productCandidates.length > 0;

    if (!piece.pieceIsMatchable) {
      logProjectWarning(
        'fatal',
        'no products can be used to provision piece key ' +
          (piece.key || '#' + iPiece)
      );
    }
  }
}

function buildPurchaseCandidates(myPiece) {
  // Gather purchases that can yield this piece with one cutoff.
  myPiece.purchaseCandidates = [];

  if (!Array.isArray(purchases) || purchases.length === 0) return;

  const pieceWidth = Number(myPiece.nominalWidth) || 0;
  const pieceThickness = Number(myPiece.nominalThickness) || 0;
  const pieceLength = Number(myPiece.pieceLength) || 0;
  const pieceMaterial = normalizeText(myPiece.pieceMaterial);

  const required = pieceLength + cutoff; // cutoff is global

  for (let j = 0; j < purchases.length; j++) {
    const purch = purchases[j];
    const prod = purch && purch.product;
    if (!prod) continue; // safety
    const prodWidth = Number(prod.nominalWidth) || 0;
    const prodThickness = Number(prod.nominalThickness) || 0;
    const lengthRemaining = Number(purch.lengthRemaining) || 0;
    const prodMaterial = normalizeText(prod.productMaterial);

    if (
      prodMaterial === pieceMaterial &&
      prodWidth === pieceWidth &&
      prodThickness === pieceThickness &&
      lengthRemaining >= required
    ) {
      myPiece.purchaseCandidates.push(purch); // keep purchase pointer
    }
  }
}

function buildBaseWorkflow() {
  baseWorkflow = [];
  for (let iPiece = 0; iPiece < pieces.length; iPiece++) {
    const myPiece = pieces[iPiece];
    const nreqd = myPiece.pieceNumberRequired;
    const totreqd = nreqd * ctl.nAssemblies;
    for (let j = 1; j <= totreqd; j++) {
      baseWorkflow.push(myPiece);
    }
  }
}

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min; // inclusive
}

function getNewWorkflow() {
  if (!ctl.randomizeWorkflow) {
    workflow = baseWorkflow.slice();
    return;
  }
  workflow = [];
  let copyWorkflow = baseWorkflow.slice();
  for (let i = baseWorkflow.length - 1; i >= 0; i--) {
    const randNumber = getRandomInt(0, i);
    workflow.push(copyWorkflow[randNumber]);
    copyWorkflow.splice(randNumber, 1);
  }
}

function chooseExistingPurchaseForPiece(piece) {
  var candidates = [];
  var i;

  // Defensive: make sure we have an array
  if (piece && Array.isArray(piece.purchaseCandidates)) {
    candidates = piece.purchaseCandidates;
  }

  // No existing boards fit → must buy new
  if (candidates.length === 0) {
    return null;
  }

  // If "My Shop first" is on, filter down to My Shop only (if any exist)
  var useMyShopFirst = !!(ctl && ctl.myShopPref);
  var myShopOnly = [];

  if (useMyShopFirst) {
    for (i = 0; i < candidates.length; i++) {
      if (isMyShop(candidates[i])) {
        myShopOnly.push(candidates[i]);
      }
    }
  }

  var pool;
  if (useMyShopFirst && myShopOnly.length > 0) {
    pool = myShopOnly;
  } else {
    pool = candidates;
  }

  // Random pick from the pool
  const idx = getRandomInt(0, pool.length - 1);
  return pool[idx] ?? null;
}

function isMyShop(purchase) {
  var supplier = '';
  if (purchase && purchase.product && purchase.product.productSupplier) {
    supplier = purchase.product.productSupplier;
  }
  supplier = String(supplier).trim().toLowerCase();
  return supplier === 'my shop';
}

function chooseNewProductForPiece(piece) {
  var tempCandidates = [];
  var myShopExists = false;
  var i;

  // 1) Defensive copy and filter out exhausted limited-qty products
  if (piece && Array.isArray(piece.productCandidates)) {
    for (i = 0; i < piece.productCandidates.length; i++) {
      var prod = piece.productCandidates[i];

      // Skip if limited and limit has been reached
      var isLimited = !!prod.productIsLimited;
      var limitNum =
        typeof prod.productLimitNumber === 'number'
          ? prod.productLimitNumber
          : undefined;
      var usedSoFar =
        typeof prod.productNumberUsed === 'number' ? prod.productNumberUsed : 0;

      if (isLimited && limitNum !== undefined && usedSoFar >= limitNum) {
        continue; // eliminate this product
      }

      // Track if "my shop" is present
      var provider = '';
      if (prod.productProvider) {
        provider = String(prod.productProvider).trim().toLowerCase();
      }
      if (provider === 'my shop') {
        myShopExists = true;
      }

      tempCandidates.push(prod);
    }
  }

  // 2) If prefMyShop and at least one "my shop" remains, restrict to only those
  var useMyShopFirst = !!(ctl && ctl.myShopPref);
  var pool;

  if (useMyShopFirst && myShopExists) {
    var myShopOnly = [];
    for (i = 0; i < tempCandidates.length; i++) {
      var prov = '';
      if (tempCandidates[i].productProvider) {
        prov = String(tempCandidates[i].productProvider).trim().toLowerCase();
      }
      if (prov === 'my shop') {
        myShopOnly.push(tempCandidates[i]);
      }
    }
    pool = myShopOnly;
  } else {
    pool = tempCandidates;
  }

  // 3) If nothing qualifies, return null
  if (!pool || pool.length === 0) {
    return null;
  }

  // 4) Random pick from the chosen pool
  var idx = Math.floor(Math.random() * pool.length);
  return pool[idx]; // pointer to the chosen Product
}

function provisionPiece(myPiece) {
  // first, try to find a purchase that can accommodate the piece
  // console.log('provisioning piece ' + myPiece.key);
  let myPurchase = chooseExistingPurchaseForPiece(myPiece);

  if (!myPurchase) {
    // If no existing purchase meets the piece requirement, we'll have to make a new purchase.
    // Which product do we purchase?
    const myProduct = chooseNewProductForPiece(myPiece);
    if (myProduct) {
      myPurchase = new clsPurchase();
      // Assign the next available purchaseKey
      myPurchase.piecesProvisioned = [];
      myPurchase.key = generateNewPurchaseKey(purchases, 'PU', 'last');
      myPurchase.product = myProduct;
      myPurchase.lengthUsed = 0;
      myPurchase.lengthRemaining = myProduct.productLength - cutoff;
      if (myProduct.productIsLimited) {
        myProduct.productNumberUsed++;
      }
      purchases.push(myPurchase);
    } else {
      // we have a real problem here
      logProjectWarning(
        'fatal',
        `Unable to provision piece ${myPiece.key} — no suitable purchase or product found.`
      );
      return;
    }
  }
  // allocate the piece to the purchase
  myPurchase.piecesProvisioned.push(myPiece);
  myPurchase.lengthRemaining =
    myPurchase.lengthRemaining - myPiece.pieceLength - kerf;
  myPurchase.lengthUsed = myPurchase.lengthUsed + myPiece.pieceLength;
}

function OLDsortPiecesByLength(pieces) {
  if (!Array.isArray(pieces)) return [];
  // descending order: longest first
  return pieces.slice().sort((a, b) => {
    const lenA = Number(a.pieceLength) || 0;
    const lenB = Number(b.pieceLength) || 0;
    return lenB - lenA;
  });
}

function sortPiecesByLength(pieces) {
  if (!Array.isArray(pieces)) return [];

  // Natural (numeric-aware) compare so PI2 < PI10
  const coll = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: 'base',
  });

  return pieces.slice().sort((a, b) => {
    const lenA = Number(a?.pieceLength) || 0;
    const lenB = Number(b?.pieceLength) || 0;

    // 1) Primary: length DESC
    if (lenB !== lenA) return lenB - lenA;

    // 2) Secondary: pieceKey ASC (fallback to pieceTag if needed)
    const keyA = a?.pieceKey ?? a?.pieceTag ?? '';
    const keyB = b?.pieceKey ?? b?.pieceTag ?? '';

    const hasA = keyA !== '';
    const hasB = keyB !== '';
    if (hasA && hasB) return coll.compare(String(keyA), String(keyB));
    if (hasA !== hasB) return hasA ? -1 : 1; // entries without keys go last

    // 3) Otherwise: keep existing relative order (modern V8 sort is stable)
    return 0;
  });
}

function buildSolutionSignature(purchases) {
  // input: purchases array (e.g., sol.purchasesByProvider)
  // output: "v1|qqq:PR001x2:[PI002,PI002];PR003:[PI001,PI001,...]"

  const byPR = new Map(); // PR -> { count, pieces[] }

  for (const pu of Array.isArray(purchases) ? purchases : []) {
    const pr = String(pu?.product?.key || pu?.product?.productKey || '').trim();
    if (!pr) continue;

    let entry = byPR.get(pr);
    if (!entry) {
      entry = { count: 0, pieces: [] };
      byPR.set(pr, entry);
    }
    entry.count += 1;

    const pcs = Array.isArray(pu?.piecesProvisioned)
      ? pu.piecesProvisioned
      : [];
    for (const pc of pcs) {
      const pi = String(pc?.key || '').trim();
      if (pi) entry.pieces.push(pi); // keep repeats
    }
  }

  const parts = [];
  for (const [pr, { count, pieces }] of Array.from(byPR.entries()).sort(
    (a, b) => a[0].localeCompare(b[0])
  )) {
    pieces.sort(); // deterministic within product
    parts.push(`${pr}${count > 1 ? `x${count}` : ''}:[${pieces.join(',')}]`);
  }

  return `v1|qqq:${parts.join(';')}`;
}

function hashCanonicalKey(key) {
  let h = 2166136261n; // offset basis (bigint)
  for (let i = 0; i < key.length; i++) {
    h ^= BigInt(key.charCodeAt(i));
    h = (h * 16777619n) & 0xffffffffn; // keep 32-bit
  }
  return Number(h); // or h.toString(16) for hex
}

function InsertIntoLeaderBoardAscending(
  board,
  candidate,
  metric,
  nKeep,
  purpose
) {
  // The purpose of this function is to test and insert a candidate solution into an
  // existing LeaderBoard which is stored in ascending order.

  let iTest = 0;
  let boardHash = '';
  let boardVal = 0;

  const candRaw = candidate[metric];
  const candVal = Number(candRaw);
  if (!Number.isFinite(candVal)) {
    logProjectWarning(
      'fatal',
      `LeaderAsc: invalid candidate ${metric}=${candRaw}`
    );
    return;
  }

  const candHash = candidate['canonicalHash'];
  let inserted = false;

  for (iTest = 0; iTest < board.length; iTest++) {
    // board value
    const br = board[iTest][metric];
    boardVal = Number(br);
    if (!Number.isFinite(boardVal)) {
      logProjectWarning(
        'fatal',
        `LeaderAsc: invalid board ${metric} at ${iTest} = ${br}`
      );
      return; // or return; pick one policy
    }

    // board hash
    boardHash = board[iTest]['canonicalHash'];
    // check for errors with the hash codes
    if (!candHash || !boardHash) {
      logProjectWarning(
        'fatal',
        `LeaderAsc: missing canonicalHash (i=${iTest})`
      );
      return; // or skip/continue per your policy
    }

    // if the candidate value is less than the existing board value
    // insert it into the board at the current position pushing everything
    // from and after this point to the right (or down)
    if (candVal < boardVal) {
      board.splice(iTest, 0, candidate);
      inserted = true;
      break;
    }
    // if the candidate value is equal to the board value and the hash is
    // equal, then we have a duplicate solution and we can return and the
    // candidate discarded.
    if (candVal === boardVal && candHash === boardHash) {
      return;
    }
    // if the candidate value is equal to the board value and the hashes
    // are different, then we have two unique solutions so the candidate
    // value is inserted
    else if (candVal === boardVal && candHash !== boardHash) {
      board.splice(iTest, 0, candidate);
      inserted = true;
      break;
    }
    // if the candidate value is greater than the board value, just check the next position
    else if (candVal > boardVal) {
      // do nothing
    }
  }
  // At this point we've either broken out of or looped out of the loop.
  // If we inserted the candidate, some board content may have graduated out of the
  // bottom of the array.
  //
  // Do we have a case where the board isn't full yet and we haven't inserted?
  // If so, simple append.
  if (board.length < nKeep && !inserted) {
    board.push(candidate);
    return;
  }
  // We're all done if nothing leaked out the bottom after we inserted
  if (board.length <= nKeep && inserted) return;
  //
  // We have an error if there's not been an insert and the board array is too long
  if (board.length > nKeep && !inserted) {
    const msg =
      ' in InsertIntoLeaderBoardAscending... board.length = ' +
      board.length +
      ', no insert, nKeep = ' +
      nKeep;
    logProjectWarning('fatal', msg);
    console.log(msg);
    return;
  }

  // We're all done if testing for migration from bottom loserboard
  // after we chop off the extra after nKeep
  const mode = String(purpose || '')
    .toLowerCase()
    .trim();
  if (board.length > nKeep && mode === 'migration') {
    board.length = nKeep;
    return;
  }

  // We need to buffer the last solution in board and return it so the control
  // function can check if it should be migrated to the loser board
  if (board.length > nKeep && inserted) {
    const overflowCount = board.length - nKeep;
    if (overflowCount > 1) {
      logProjectWarning(
        'fatal',
        `LeaderAsc: overflow ${overflowCount} (>1). Trimming to nKeep; using first overflow as displaced.`
      );
    }

    const pushedLeader = board[nKeep];
    board.length = nKeep;
    return pushedLeader;
  }
}

function InsertIntoLoserBoardAscending(
  board,
  candidate,
  metric,
  nKeep,
  purpose
) {
  // The purpose of this function is to test and insert a candidate solution into an
  // existing LoserBoard that is sorted in ascending order.

  let iTest = 0;
  let boardHash = '';
  let boardVal = 0;

  const candRaw = candidate[metric];
  const candVal = Number(candRaw);
  if (!Number.isFinite(candVal)) {
    logProjectWarning(
      'fatal',
      `LoserAsc: invalid candidate ${metric}=${candRaw}`
    );
    return;
  }

  const candHash = candidate['canonicalHash'];
  let inserted = false;

  for (iTest = board.length - 1; iTest >= 0; iTest--) {
    // board value
    const br = board[iTest][metric];
    boardVal = Number(br);
    if (!Number.isFinite(boardVal)) {
      logProjectWarning(
        'fatal',
        `LoserAsc: invalid board ${metric} at ${iTest} = ${br}`
      );
      return; // or return; pick one policy
    }

    // board hash
    boardHash = board[iTest]['canonicalHash'];
    // check for errors with the hash codes
    if (!candHash || !boardHash) {
      logProjectWarning(
        'fatal',
        `LoserAsc: missing canonicalHash (i=${iTest})`
      );
      return; // or skip/continue per your policy
    }

    // if the candidate value is greater than the existing board value
    // insert it into the board at the current position pushing everything
    // from and after this point to the right (or down)
    if (candVal > boardVal) {
      board.splice(iTest + 1, 0, candidate);
      inserted = true;
      break;
    }
    // if the candidate value is equal to the board value and the hash is
    // equal, then we have a duplicate solution and we can return and the
    // candidate discarded.
    if (candVal === boardVal && candHash === boardHash) {
      return;
    }
    // if the candidate value is equal to the board value and the hashes
    // are different, then we have two unique solutions so the candidate
    // value is inserted
    else if (candVal === boardVal && candHash !== boardHash) {
      board.splice(iTest + 1, 0, candidate);
      inserted = true;
      break;
    }
    // if the candidate value is less than the board value, just check the next position
    else if (candVal < boardVal) {
      // do nothing
    }
  }
  // At this point we've either broken out of or looped out of the loop.
  // If we inserted the candidate, some board content may have graduated out of the
  // top of the array.
  //
  // Do we have a case where the board isn't full yet and we haven't inserted?
  // If so, simple append.
  if (board.length < nKeep && !inserted) {
    board.unshift(candidate);
    return;
  }
  // We're all done if nothing leaked out the top after we inserted
  if (board.length <= nKeep && inserted) return;
  //
  // We have an error if there's not been an insert and the board array is too long
  if (board.length > nKeep && !inserted) {
    const msg =
      ' in InsertIntoLoserBoardAscending... board.length = ' +
      board.length +
      ', no insert, nKeep = ' +
      nKeep;
    logProjectWarning('fatal', msg);
    console.log(msg);
    return;
  }

  // We're all done if testing for migration from bottom leaderboard
  // after we chop off the extra before nKeep
  const mode = String(purpose || '')
    .toLowerCase()
    .trim();
  if (board.length > nKeep && mode === 'migration') {
    board.splice(0, board.length - nKeep);
    return;
  }

  // We need to buffer the last solution in board and return it so the control
  // function can check if it should be migrated to the leader board
  if (board.length > nKeep && inserted) {
    const overflowCount = board.length - nKeep;
    if (overflowCount > 1) {
      logProjectWarning(
        'fatal',
        `LoserAsc: overflow ${overflowCount} (>1). Trimming to nKeep; using first overflow as displaced.`
      );
    }

    const pushedLoser = board[0];
    board.splice(0, overflowCount);
    return pushedLoser;
  }
}

function InsertIntoLeaderBoardDescending(
  board,
  candidate,
  metric,
  nKeep,
  purpose
) {
  // The purpose of this function is to test and insert a candidate solution into an
  // existing LeaderBoard which is stored in descending order.

  let iTest = 0;
  let boardHash = '';
  let boardVal = 0;

  const candRaw = candidate[metric];
  const candVal = Number(candRaw);
  if (!Number.isFinite(candVal)) {
    logProjectWarning(
      'fatal',
      `LeaderDesc: invalid candidate ${metric}=${candRaw}`
    );
    return null;
  }

  const candHash = candidate['canonicalHash'];
  let inserted = false;

  for (iTest = 0; iTest < board.length; iTest++) {
    // board value
    const br = board[iTest][metric];
    boardVal = Number(br);
    if (!Number.isFinite(boardVal)) {
      logProjectWarning(
        'fatal',
        `LeaderDesc: invalid board ${metric} at ${iTest} = ${br}`
      );
      return null; // or return; pick one policy
    }

    // board hash
    boardHash = board[iTest]['canonicalHash'];
    // check for errors with the hash codes
    if (!candHash || !boardHash) {
      logProjectWarning(
        'fatal',
        `LeaderDesc: missing canonicalHash (i=${iTest})`
      );
      return null; // or skip/continue per your policy
    }

    // if the candidate value is greater than the existing board value
    // insert it into the board at the current position pushing everything
    // from and after this point to the right (or down)
    if (candVal > boardVal) {
      board.splice(iTest, 0, candidate);
      inserted = true;
      break;
    }
    // if the candidate value is equal to the board value and the hash is
    // equal, then we have a duplicate solution and we can return and the
    // candidate discarded.
    if (candVal === boardVal && candHash === boardHash) {
      return null;
    }
    // if the candidate value is equal to the board value and the hashes
    // are different, then we have two unique solutions so the candidate
    // value is inserted
    else if (candVal === boardVal && candHash !== boardHash) {
      board.splice(iTest, 0, candidate);
      inserted = true;
      break;
    }
    // if the candidate value is less than the board value, just check the next position
    else if (candVal < boardVal) {
      // do nothing
    }
  }

  // At this point we've either broken out of or looped out of the loop.
  // If we inserted the candidate, some board content may have graduated out of the
  // bottom of the array.
  //
  // Do we have a case where the board isn't full yet and we haven't inserted?
  // If so, simple append.
  if (board.length < nKeep && !inserted) {
    board.push(candidate);
    return null;
  }
  // We're all done if nothing leaked out the bottom after we inserted
  if (board.length <= nKeep && inserted) return null;
  //
  // We have an error if there's not been an insert and the board array is too long
  if (board.length > nKeep && !inserted) {
    const msg =
      ' in InsertIntoLeaderBoardDescending... board.length = ' +
      board.length +
      ', no insert, nKeep = ' +
      nKeep;
    logProjectWarning('fatal', msg);
    console.log(msg);
    return null;
  }

  // We're all done if testing for migration from bottom loserboard
  // after we chop off the extra after nKeep
  const mode = String(purpose || '')
    .toLowerCase()
    .trim();
  if (board.length > nKeep && mode === 'migration') {
    board.length = nKeep;
    return null;
  }

  // We need to buffer the last solution in board and return it so the control
  // function can check if it should be migrated to the loser board
  if (board.length > nKeep && inserted) {
    const overflowCount = board.length - nKeep;
    if (overflowCount > 1) {
      logProjectWarning(
        'fatal',
        `LeaderDesc: overflow ${overflowCount} (>1). Trimming to nKeep; using first overflow as displaced.`
      );
    }

    const pushedLeader = board[nKeep];
    board.length = nKeep;
    return pushedLeader;
  }
  return null;
}

function InsertIntoLoserBoardDescending(
  board,
  candidate,
  metric,
  nKeep,
  purpose
) {
  // The purpose of this function is to test and insert a candidate solution into an
  // existing LoserBoard that is sorted in descending order.

  let iTest = 0;
  let boardHash = '';
  let boardVal = 0;

  const candRaw = candidate[metric];
  const candVal = Number(candRaw);
  if (!Number.isFinite(candVal)) {
    logProjectWarning(
      'fatal',
      `LoserDesc: invalid candidate ${metric}=${candRaw}`
    );
    return null;
  }

  const candHash = candidate['canonicalHash'];
  let inserted = false;

  for (iTest = board.length - 1; iTest >= 0; iTest--) {
    // board value
    const br = board[iTest][metric];
    boardVal = Number(br);
    if (!Number.isFinite(boardVal)) {
      logProjectWarning(
        'fatal',
        `LoserDesc: invalid board ${metric} at ${iTest} = ${br}`
      );
      return null; // or return; pick one policy
    }

    // board hash
    boardHash = board[iTest]['canonicalHash'];
    // check for errors with the hash codes
    if (!candHash || !boardHash) {
      logProjectWarning(
        'fatal',
        `LoserDesc: missing canonicalHash (i=${iTest})`
      );
      return null; // or skip/continue per your policy
    }

    // if the candidate value is less than the existing board value
    // insert it into the board at the current position pushing everything
    // from and after this point to the right (or down)
    if (candVal < boardVal) {
      board.splice(iTest + 1, 0, candidate);
      inserted = true;
      break;
    }
    // if the candidate value is equal to the board value and the hash is
    // equal, then we have a duplicate solution and we can return and the
    // candidate discarded.
    if (candVal === boardVal && candHash === boardHash) {
      return null;
    }
    // if the candidate value is equal to the board value and the hashes
    // are different, then we have two unique solutions so the candidate
    // value is inserted
    else if (candVal === boardVal && candHash !== boardHash) {
      board.splice(iTest + 1, 0, candidate);
      inserted = true;
      break;
    }
    // if the candidate value is greater than the board value, just check the next position
    else if (candVal > boardVal) {
      // do nothing
    }
  }
  // At this point we've either broken out of or looped out of the loop.
  // If we inserted the candidate, some board content may have graduated out of the
  // top of the array.
  //
  // Do we have a case where the board isn't full yet and we haven't inserted?
  // If so, simple prepend.
  if (board.length < nKeep && !inserted) {
    board.unshift(candidate);
    return null;
  }
  // We're all done if nothing leaked out the top after we inserted
  if (board.length <= nKeep && inserted) return null;
  //
  // We have an error if there's not been an insert and the board array is too long
  if (board.length > nKeep && !inserted) {
    const msg =
      ' in InsertIntoLoserBoardDescending... board.length = ' +
      board.length +
      ', no insert, nKeep = ' +
      nKeep;
    logProjectWarning('fatal', msg);
    console.log(msg);
    return null;
  }

  // We're all done if testing for migration from bottom leaderboard
  // after we chop off the extra before nKeep
  const mode = String(purpose || '')
    .toLowerCase()
    .trim();
  if (mode === 'migration' && board.length > nKeep) {
    const overflow = board.length - nKeep;
    // optional: if (overflow > 1) log a warning
    board.splice(0, overflow); // drop best-of-losers
    return null;
  }

  // Buffer the best-of-losers (front item) before trimming;
  // return it so the control can consider migrating it to the leader board.
  if (board.length > nKeep && inserted) {
    const overflowCount = board.length - nKeep;
    if (overflowCount > 1) {
      logProjectWarning(
        'fatal',
        `LoserDesc: overflow ${overflowCount} (>1). Trimming to nKeep; using first overflow as displaced.`
      );
    }

    const pushedLoser = board[0];
    board.splice(0, overflowCount);
    return pushedLoser;
  }
  return null;
}

function solutionInsertion(sol) {
  // Leader Loser Board Insertion

  let displaced = null;

  //==================//
  //       Cost       //
  //==================//
  // Check for inclusion into Cost Leaderboard
  displaced = InsertIntoLeaderBoardAscending(
    topCostSolutions,
    sol,
    'totalCost',
    ctl.nKeepTop,
    'normal'
  );
  // Did a cost leaderboard solution just get displaced?
  if (displaced !== undefined && displaced !== null) {
    if (displaced instanceof clsSolution) {
      // safe to migrate
      InsertIntoLoserBoardAscending(
        bottomCostSolutions,
        displaced,
        'totalCost',
        ctl.nKeepBottom,
        'migration'
      );
    } else {
      logProjectWarning(
        'fatal',
        'LeaderAsc: displaced item is not a clsSolution'
      );
    }
  }

  // Always check for inclusion into Cost LoserBoard - even if insertion was successful
  // into Cost LeaderBoard.  The solution can live in both tables
  displaced = InsertIntoLoserBoardAscending(
    bottomCostSolutions,
    sol,
    'totalCost',
    ctl.nKeepBottom,
    'normal'
  );
  // Did a cost loserboard solution just get displaced?
  if (displaced !== undefined && displaced !== null) {
    if (displaced instanceof clsSolution) {
      // safe to migrate
      InsertIntoLeaderBoardAscending(
        topCostSolutions,
        displaced,
        'totalCost',
        ctl.nKeepTop,
        'migration'
      );
    } else {
      logProjectWarning(
        'fatal',
        'LoserAsc: displaced item is not a clsSolution'
      );
    }
  }

  //========================//
  //       Efficiency       //
  //========================//
  // Check for inclusion into Efficiency Leaderboard
  displaced = InsertIntoLeaderBoardDescending(
    topEfficiencySolutions,
    sol,
    'efficiency',
    ctl.nKeepTop,
    'normal'
  );
  // Did a efficiency leaderboard solution just get displaced?
  if (displaced !== undefined && displaced !== null) {
    if (displaced instanceof clsSolution) {
      // safe to migrate
      InsertIntoLoserBoardDescending(
        bottomEfficiencySolutions,
        displaced,
        'efficiency',
        ctl.nKeepBottom,
        'migration'
      );
    } else {
      logProjectWarning(
        'fatal',
        'LeaderDesc: displaced item is not a clsSolution'
      );
    }
  }

  // Always check for inclusion into Efficiency LoserBoard - even if insertion was successful
  // into Efficiency LeaderBoard.  The solution can live in both tables
  displaced = InsertIntoLoserBoardDescending(
    bottomEfficiencySolutions,
    sol,
    'efficiency',
    ctl.nKeepBottom,
    'normal'
  );
  // Did a efficiency loserboard solution just get displaced?
  if (displaced !== undefined && displaced !== null) {
    if (displaced instanceof clsSolution) {
      // safe to migrate
      InsertIntoLeaderBoardDescending(
        topEfficiencySolutions,
        displaced,
        'efficiency',
        ctl.nKeepTop,
        'migration'
      );
    } else {
      logProjectWarning(
        'fatal',
        'LoserDesc: displaced item is not a clsSolution'
      );
    }
  }

  //========================//
  //       Preference       //
  //========================//
  // Check for inclusion into Preference Leaderboard
  displaced = InsertIntoLeaderBoardDescending(
    topPreferenceSolutions,
    sol,
    'preference',
    ctl.nKeepTop,
    'normal'
  );
  // Did a preference leaderboard solution just get displaced?
  if (displaced !== undefined && displaced !== null) {
    if (displaced instanceof clsSolution) {
      // safe to migrate
      InsertIntoLoserBoardDescending(
        bottomPreferenceSolutions,
        displaced,
        'preference',
        ctl.nKeepBottom,
        'migration'
      );
    } else {
      logProjectWarning(
        'fatal',
        'LeaderDesc: displaced item is not a clsSolution'
      );
    }
  }

  // Always check for inclusion into Preference LoserBoard - even if insertion was successful
  // into Preference LeaderBoard.  The solution can live in both tables
  displaced = InsertIntoLoserBoardDescending(
    bottomPreferenceSolutions,
    sol,
    'preference',
    ctl.nKeepBottom,
    'normal'
  );
  // Did a preference loserboard solution just get displaced?
  if (displaced !== undefined && displaced !== null) {
    if (displaced instanceof clsSolution) {
      // safe to migrate
      InsertIntoLeaderBoardDescending(
        topPreferenceSolutions,
        displaced,
        'preference',
        ctl.nKeepTop,
        'migration'
      );
    } else {
      logProjectWarning(
        'fatal',
        'LoserDesc: displaced item is not a clsSolution'
      );
    }
  }
}

function consolidateUniqueSolutions() {
  console.log('consolidating solutions from t/bMetricSolutions to solutions[]');
  const leaderboards = [
    topCostSolutions,
    bottomCostSolutions,
    topEfficiencySolutions,
    bottomEfficiencySolutions,
    topPreferenceSolutions,
    bottomPreferenceSolutions,
  ];

  for (const board of leaderboards) {
    for (const sol of board) {
      // Check if this solution (by iteration) is already in the consolidated list
      const alreadyExists = solutions.some(
        (s) => s.iterationNumber === sol.iterationNumber
      );
      if (!alreadyExists) {
        // Assign a new unique key
        sol.solutionKey = generateNewSolutionKey(solutions, 'SO', 'last');

        // Add to the master solution list
        solutions.push(sol);
      }
    }
  }
  console.log('there are ' + solutions.length + ' consolidated solutions');
}

function zeroSolutionBuckets() {
  topCostSolutions = [];
  bottomCostSolutions = [];
  topEfficiencySolutions = [];
  bottomEfficiencySolutions = [];
  topPreferenceSolutions = [];
  bottomPreferenceSolutions = [];
}

function predictIterations(iters, bestCosts, options = {}) {
  // ---------------------------------------------
  // predictIterations(iters, bestCosts, options)
  // ---------------------------------------------
  // iters:      [5,10,20,50,...]
  // bestCosts:  [68,55,59,49,...]  (one best-cost per step)
  // options:    { tolerancePct?: number, toleranceDollar?: number }
  //
  // Returns: { nRecommended, fit: { Cinf, C0, k, sse } }
  // - If you already kept fitExpDecayFromMeans(), this will use it.
  // - Otherwise it falls back to an internal quick-fit.
  // ---------------------------------------------

  // basic validation
  if (
    !Array.isArray(iters) ||
    !Array.isArray(bestCosts) ||
    iters.length !== bestCosts.length ||
    iters.length < 3
  ) {
    return { nRecommended: 0, fit: { Cinf: NaN, C0: NaN, k: NaN, sse: NaN } };
  }

  // choose fitter
  let fit;
  if (typeof fitExpDecayFromMeans === 'function') {
    // Preferred: your robust fitter you already have.
    fit = fitExpDecayFromMeans(iters, bestCosts); // -> { Cinf, C0, k, sse }
  } else {
    // Fallback: quick linearized fit
    const Y = bestCosts.slice();
    const N = iters.slice();
    const minY = Math.min(...Y),
      maxY = Math.max(...Y);
    const span = Math.max(1e-9, maxY - minY);
    const Cinf = minY - Math.max(1e-6, 0.01 * span); // strictly below min(Y)
    const z = Y.map((v) => Math.log(Math.max(v - Cinf, 1e-9)));
    const { a, b } = (function linearFit(xs, ys) {
      const n = xs.length;
      let sx = 0,
        sy = 0,
        sxx = 0,
        sxy = 0;
      for (let i = 0; i < n; i++) {
        const x = xs[i],
          y = ys[i];
        sx += x;
        sy += y;
        sxx += x * x;
        sxy += x * y;
      }
      const denom = n * sxx - sx * sx || 1;
      const slope = (n * sxy - sx * sy) / denom;
      const intercept = (sy - slope * sx) / n;
      return { a: intercept, b: slope };
    })(N, z);
    const k = Math.max(0, -b); // decay rate should be > 0
    const C0 = Cinf + Math.exp(a);
    const sse = N.reduce((acc, n, i) => {
      const pred = Cinf + (C0 - Cinf) * Math.exp(-k * n);
      const e = Y[i] - pred;
      return acc + e * e;
    }, 0);
    fit = { Cinf, C0, k, sse };
  }

  // tolerance -> absolute epsilon in dollars
  const span = Math.max(0, fit.C0 - fit.Cinf);
  const tolPct = options.tolerancePct ?? 0.01; // default 1%
  const tolAbs = Math.max(options.toleranceDollar ?? 0, 0.01); // at least a penny
  const epsilon = Math.max(tolAbs, tolPct * span);

  // n >= (1/k) * ln((C0 - Cinf) / epsilon)
  let nRec = Infinity;
  if (fit.k > 0 && span > 0 && isFinite(span / epsilon) && span > epsilon) {
    nRec = Math.log(span / epsilon) / fit.k;
  } else {
    nRec = Math.max(...iters); // already close; just use the largest tested
  }

  const nRecommended = Math.min(1e7, Math.max(0, Math.ceil(nRec))); // practical bounds
  return { nRecommended, fit };
}

async function manageCalibrations() {
  // ----------------------------------------------------
  // manageCalibrations()
  // ----------------------------------------------------
  // Uses your global ctl, inCalibration, runSolver(), solutions,
  // topCostSolutions, bottomCostSolutions, zeroSolutionBuckets(),
  // resetProductNumberUsed(), etc.
  // Returns: { nRecommended, fit, steps: [{ n, best, worst }] }
  // ----------------------------------------------------

  // // TEMP STUB: force a 1000-iteration recommendation with a $0.01 “fit”.
  // // Remove or flip `useStub` when you’re ready to run the real calibration.
  // const useStub = true;
  // if (useStub) {
  //   return {
  //     nRecommended: 1000,
  //     fit: { Cinf: 0.01, C0: 1.0, k: 0.001, sse: 0, rmse: 0, stub: true },
  //     steps: [],
  //   };
  // }
  // //

  const steps =
    ctl && Array.isArray(ctl.calibrationSteps) && ctl.calibrationSteps.length
      ? ctl.calibrationSteps.slice()
      : [5, 10, 20, 50, 100, 1000];

  const prevInCalibration = inCalibration;
  inCalibration = true;

  const rows = [];

  try {
    for (const n of steps) {
      // isolate per-run state
      ctl.iterations = n;

      // clear state that accumulates within a run
      if (typeof resetProductNumberUsed === 'function')
        resetProductNumberUsed();
      if (typeof zeroSolutionBuckets === 'function') zeroSolutionBuckets();
      if (typeof resetSolutionKeyCounters === 'function')
        resetSolutionKeyCounters();
      if (typeof resetPurchasesCache === 'function') resetPurchasesCache();
      solutions = [];

      // run headless (solver should skip heavy UI work when inCalibration===true)
      await runSolver(); // reads ctl.iterations internally

      // extract best & worst cost for this step
      const bestCandidates = [];
      if (Array.isArray(topCostSolutions) && topCostSolutions.length) {
        // assume ascending by cost
        bestCandidates.push(topCostSolutions[0]?.totalCost);
      }
      if (Array.isArray(solutions) && solutions.length) {
        bestCandidates.push(...solutions.map((s) => Number(s.totalCost)));
      }
      const best = Math.min(...bestCandidates.filter(Number.isFinite));

      const worstCandidates = [];
      if (Array.isArray(bottomCostSolutions) && bottomCostSolutions.length) {
        // depending on your ordering, include ends to be safe
        worstCandidates.push(bottomCostSolutions[0]?.totalCost);
        worstCandidates.push(bottomCostSolutions.at(-1)?.totalCost);
      }
      if (Array.isArray(solutions) && solutions.length) {
        worstCandidates.push(...solutions.map((s) => Number(s.totalCost)));
      }
      const worst = Math.max(...worstCandidates.filter(Number.isFinite));

      rows.push({ n, best, worst });
    }
  } finally {
    inCalibration = prevInCalibration;
  }

  // fit on best series to get a recommendation
  const iterLevels = rows.map((r) => r.n);
  const bestSeries = rows.map((r) => r.best);

  const { nRecommended, fit } = predictIterations(iterLevels, bestSeries, {
    tolerancePct: ctl?.calibTolerancePct ?? 0.01, // 1% default
    toleranceDollar: ctl?.calibToleranceDollar ?? 0, // or absolute
  });

  // optional: stash for telemetry / UI
  ctl.lastCalibration = {
    steps: rows,
    fit,
    nRecommended,
    tolerancePct: ctl?.calibTolerancePct ?? 0.01,
    toleranceDollar: ctl?.calibToleranceDollar ?? 0,
    ts: Date.now(),
  };

  return { nRecommended, fit, steps: rows };
}

function fitExpDecayFromMeans(N, Y) {
  // ---------- EXPONENTIAL DECAY FIT ----------
  // Model: C(N) = Cinf + (C0 - Cinf) * exp(-k * N)
  // Trick: For a candidate Cinf, z = ln(y - Cinf) = ln(C0 - Cinf) - k*N
  //        => linear regression on (N, z) gives intercept a=ln(C0 - Cinf) and slope -k.

  if (N.length !== Y.length || N.length < 3) {
    throw new Error('Need >= 3 points to fit.');
  }

  const minY = Math.min(...Y);
  const maxY = Math.max(...Y);

  // Search Cinf slightly below min(Y) to just-below min(Y)
  const pad = Math.max(1e-6, 0.01 * (maxY - minY)); // small cushion
  const CinfLo = minY - 0.5 * (maxY - minY) - pad; // looser lower bound
  const CinfHi = minY - 1e-6; // must be strictly < every Y[i]

  // Two-stage grid search: coarse then refine
  const coarse = gridSearchCinf(N, Y, CinfLo, CinfHi, 60);
  const fine = gridSearchCinf(
    N,
    Y,
    Math.max(CinfLo, coarse.Cinf - 2 * coarse.step),
    Math.min(CinfHi, coarse.Cinf + 2 * coarse.step),
    80
  );

  const { Cinf, a, k, sse } = fine;
  const C0 = Cinf + Math.exp(a);
  const rmse = Math.sqrt(sse / (N.length - 3)); // 3 params

  return { Cinf, C0, k, sse, rmse };
}

function gridSearchCinf(N, Y, lo, hi, nPoints) {
  let best = {
    sse: Number.POSITIVE_INFINITY,
    Cinf: null,
    a: null,
    k: null,
    step: (hi - lo) / (nPoints - 1),
  };

  for (let i = 0; i < nPoints; i++) {
    const C = lo + i * best.step;

    // Validate all Y - C > 0
    let ok = true;
    for (let j = 0; j < Y.length; j++) {
      if (Y[j] - C <= 0) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;

    // z = ln(Y - C), regress z = a - k*N  (=> slope = -k)
    const z = Y.map((y) => Math.log(y - C));
    const { intercept: a, slope } = linearRegression(N, z);
    const k = -slope;

    if (!(k > 0)) continue; // we require decay rate > 0

    // Compute SSE in original space
    let sse = 0;
    for (let j = 0; j < N.length; j++) {
      const yhat = C + Math.exp(a) * Math.exp(-k * N[j]);
      const r = Y[j] - yhat;
      sse += r * r;
    }

    if (sse < best.sse) {
      best = { sse, Cinf: C, a, k, step: best.step };
    }
  }

  return best;
}

function linearRegression(x, y) {
  const n = x.length;
  let sx = 0,
    sy = 0,
    sxx = 0,
    sxy = 0;

  for (let i = 0; i < n; i++) {
    sx += x[i];
    sy += y[i];
    sxx += x[i] * x[i];
    sxy += x[i] * y[i];
  }

  const denom = n * sxx - sx * sx;
  if (Math.abs(denom) < 1e-12) {
    return { intercept: NaN, slope: NaN };
  }

  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;

  return { intercept, slope };
}

// ---------- PREDICTIONS & MILESTONES ----------
function predictCost(fit, N) {
  return fit.Cinf + (fit.C0 - fit.Cinf) * Math.exp(-fit.k * N);
}

function computeMilestones(fit) {
  const { Cinf, C0, k } = fit;
  const d0 = Math.max(1e-12, C0 - Cinf); // guard

  const N50 = Math.log(2) / k; // 50% of improvement achieved
  const N90 = Math.log(10) / k; // 90%
  const N95 = Math.log(20) / k; // 95%
  const N99 = Math.log(100) / k; // 99%

  // Example absolute tolerance(s). Adjust/add as you like:
  const tolerances = [1, 5, 10];
  const Ntau = {};
  for (const tau of tolerances) {
    if (tau > 0 && tau < d0) {
      Ntau[tau] = Math.log(d0 / tau) / k;
    } else {
      Ntau[tau] = Infinity; // unattainable or trivial
    }
  }

  return { N50, N90, N95, N99, Ntau, Cinf, C0, k, d0 };
}

function updateKPIs() {
  if (inCalibration) return; // optional: keep ribbon quiet during calibration

  // Best Cost
  const elBestCost = document.getElementById('kpiBestCost');
  const bestCost = topCostSolutions?.[0]?.totalCost;
  if (elBestCost) {
    elBestCost.textContent = Number.isFinite(bestCost)
      ? bestCost.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
      : '−';
  }

  // Highest Efficiency (ratio 0–1)
  const elEff = document.getElementById('kpiHighestEfficiency');
  const bestEff = topEfficiencySolutions?.[0]?.efficiency;
  if (elEff) {
    elEff.textContent = Number.isFinite(bestEff)
      ? bestEff.toLocaleString('en-US', {
          style: 'percent',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        })
      : '−';
  }

  // Best Preference (use your actual field name; try both)
  const elPref = document.getElementById('kpiBestPreference');
  const bestPref =
    topPreferenceSolutions?.[0]?.preferenceScore ??
    topPreferenceSolutions?.[0]?.preference;
  if (elPref) {
    // If stored as 0–1 ratio, this percent block is correct.
    elPref.textContent = Number.isFinite(bestPref)
      ? bestPref.toLocaleString('en-US', {
          style: 'percent',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        })
      : '−';
  }

  // // Unique Solutions (after consolidateUniqueSolutions())
  // const elUnique = document.getElementById('kpiUniqueSolutions');
  // const uniqueCount = Array.isArray(solutions) ? solutions.length : 0;
  // if (elUnique) elUnique.textContent = uniqueCount ? String(uniqueCount) : '−';
}

function populateProjectInputsFromCtl() {
  // Text/number fields
  document.getElementById('inpProjectName').value = ctl.projectName || '';
  document.getElementById('numIterations').value = ctl.iterations ?? '';
  document.getElementById('numAssemblies').value = ctl.nAssemblies ?? '';
  document.getElementById('numKerf').value = ctl.kerf ?? '';
  document.getElementById('numCutoff').value = ctl.cutoff ?? '';
  document.getElementById('numSaveTop').value = ctl.nKeepTop ?? '';
  document.getElementById('numSaveBottom').value = ctl.nKeepBottom ?? '';
  document.getElementById('txtNotes').value = ctl.projectNotes || '';

  // Preference checkboxes
  document.getElementById('prefPreferred').checked = ctl.prefPreferred;
  document.getElementById('prefNeutral').checked = ctl.prefNeutral;
  document.getElementById('prefAvoid').checked = ctl.prefAvoid;
  document.getElementById('prefExclude').checked = ctl.prefExclude;
  document.getElementById('prefAll').checked = ctl.prefAll;

  // Strategy checkboxes
  document.getElementById('chkRandomize').checked = ctl.randomizeWorkflow;
  document.getElementById('chkEliminateHigherPriced').checked =
    ctl.pruneProducts;
  document.getElementById('chkUseMyShopFirst').checked = ctl.myShopPreferred;

  // KPI's
  updateKPIs();

  // Final reset to avoid triggering save-eligible logic
  modelSaveEligible = false;
}
