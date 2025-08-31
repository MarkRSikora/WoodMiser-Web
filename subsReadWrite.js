///////////////////////////////////
// * Product                   * //
// * Modified append functions * //
///////////////////////////////////

async function triggerProductExport() {
  if (!Array.isArray(products) || products.length === 0) {
    wmAlert('⚠️ No products to export.');
    return;
  }

  const filtersActive = productFiltersAreActive();
  let recordsToExport = [];

  if (!filtersActive) {
    recordsToExport = [...products];
  } else {
    const filtered = getFilteredProducts();

    const decision = await wmKeyConfirmAllFilteredCancel(
      `📦 <strong>${filtered.length}</strong> of <strong>${products.length}</strong> products are currently visible due to filters.<br><br>` +
        `Type <strong>all</strong> to export all ${products.length} products,<br>` +
        `Type <strong>filtered</strong> to export only the ${filtered.length} visible products,<br>` +
        `Or type <strong>cancel</strong> to abort.`
    );

    if (decision === 'cancel') return;

    recordsToExport = decision === 'all' ? [...products] : filtered;
  }

  const filename = await wmPromptForFilename('products');
  if (!filename) {
    wmAlert('❌ Export canceled by user.');
    return;
  }

  const dataStr = JSON.stringify(recordsToExport, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();

  URL.revokeObjectURL(url);

  setTimeout(() => {
    wmAlert(
      `✅ Export complete.<br><br>` +
        `The file <strong>${filename}</strong> was saved to your Downloads folder. ` +
        `To use it as the default product library for new models, ` +
        `copy it to the same folder where WoodMiser is located.`
    );
  }, 100);

  stateProductUI = 'waiting';
  productConfigUI();

  console.log(
    `💾 Exported ${recordsToExport.length} products to file "${filename}"`
  );
}

function getFilteredProducts() {
  return products.filter(productPassesFilter);
}

function wmKeyConfirmAllFilteredCancel(message) {
  return new Promise((resolve) => {
    const modal = document.getElementById('wmConfirmKey');
    const msgContainer = document.getElementById('wmConfirmKeyMessage');
    const inputField = document.getElementById('wmConfirmKeyInput');
    const okButton = document.getElementById('wmConfirmKeyOk');
    const cancelButton = document.getElementById('wmConfirmKeyCancel');

    msgContainer.innerHTML = message;
    inputField.value = '';

    modal.style.display = 'flex';
    inputField.focus();
    inputField.select();

    function closeModal(result) {
      modal.style.display = 'none';
      cleanup();
      resolve(result);
    }

    function handleOk() {
      const response = inputField.value.trim().toLowerCase();
      if (['all', 'filtered', 'cancel'].includes(response)) {
        closeModal(response);
      } else {
        alert('❗ Please enter "all", "filtered", or "cancel".');
      }
    }

    function handleCancel() {
      closeModal('cancel');
    }

    function handleKey(e) {
      if (e.key === 'Enter') handleOk();
      if (e.key === 'Escape') handleCancel();
    }

    function cleanup() {
      okButton.removeEventListener('click', handleOk);
      cancelButton.removeEventListener('click', handleCancel);
      inputField.removeEventListener('keydown', handleKey);
    }

    okButton.addEventListener('click', handleOk);
    cancelButton.addEventListener('click', handleCancel);
    inputField.addEventListener('keydown', handleKey);
  });
}

//////////////////////////
// * Product          * //
// * Import functions * //
//////////////////////////
function triggerProductImport() {
  //
  // // debugging //
  // //librarySaveEligible = false;
  // productRowSelected = -1;
  // modelSaveEligible = true;
  // productConfigUI();
  // return;
  // //

  document.getElementById('fileProductImportInput').click();
}

document
  .getElementById('fileProductImportInput')
  .addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const rawData = JSON.parse(e.target.result);

        if (!Array.isArray(rawData)) {
          wmAlert('❌ File must contain an array of product objects.');
          return;
        }

        const newProducts = rawData.map((obj, i) => {
          try {
            return clsProduct.fromJSON(obj, i);
          } catch (err) {
            throw new Error(`Error at index ${i}: ${err.message}`);
          }
        });

        // Successful import
        console.log(
          `📥 Imported ${newProducts.length} products from file '${file.name}'. Some imported products may not show up in the product table due to filter criteria.`
        );

        products = newProducts;
        reKeyProducts(products, 'PR', 'productKey');
        console.log(
          `🔑 Rekeyed all imported products with new sequential productKeys`
        );
        // updateProductTable is handled by productConfigUI
        wmAlert(
          `✅ Imported ${products.length} products from <strong>${file.name}</strong>.<br><br>⚠️ Some imported products may not be visible due to filter settings.`
        );
        modelSaveEligible = true;

        // Get ready to configure the product screen
        modelSaveEligible = true;
        sortProducts();
        productSelected = null;
        productSelectedKey = '';
        stateProductUI = 'waiting';
        productConfigUI();

        //
        // unsuccessful import
      } catch (err) {
        wmAlert(`❌ Import failed: ${err.message}`);
      }
      // 🟡 Always clear the input so the same file can be selected again
      event.target.value = '';
    };

    reader.readAsText(file);
    piecesProvisionable();
  });

///////////////////////////////////
// * Product                   * //
// * Modified append functions * //
///////////////////////////////////

function triggerProductAppend() {
  document.getElementById('fileProductAppendInput').click();
}

document
  .getElementById('fileProductAppendInput')
  .addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const rawData = JSON.parse(e.target.result);

        if (!Array.isArray(rawData)) {
          wmAlert('❌ File must contain an array of product objects.');
          return;
        }

        const parsedProducts = rawData.map((obj, i) => {
          try {
            return clsProduct.fromJSON(obj, i);
          } catch (err) {
            throw new Error(`Error at index ${i}: ${err.message}`);
          }
        });

        // 🔁 Use smart append logic with user dialogs and summary
        // console.log(
        //   'triggerProductAppend and .getElementByID generated parsedProducts[ ] of length ' +
        //     parsedProducts.length
        // );
        appendProductRecords(parsedProducts, file.name);
        // console.log('back from call to appendProductRecords');
      } catch (err) {
        wmAlert(`❌ Append failed: ${err.message}`);
      }

      // 🟡 Reset input so same file can be selected again
      event.target.value = '';
    };

    reader.readAsText(file);
    piecesProvisionable();
  });

function normalizeText(text) {
  // Helper to safely trim and lowercase a string
  return (text || '').trim().toLowerCase();
}

function productFiltersAreActive() {
  const type = document.getElementById('filterType')?.value || 'All';
  const material = document.getElementById('filterMaterial')?.value || 'All';
  const supplier = document.getElementById('filterSupplier')?.value || 'All';

  return type !== 'All' || material !== 'All' || supplier !== 'All';
}

async function appendProductRecords(allProducts, sourceFileName = '') {
  const originalCount = allProducts.length;
  let productsToAppend = [];
  let filteredRecordCount = 0;

  // Step 1: Apply filters
  const filtersActive = productFiltersAreActive();
  if (filtersActive) {
    for (let i = 0; i < allProducts.length; i++) {
      const prod = allProducts[i];
      if (productPassesFilter(prod)) {
        productsToAppend.push(prod);
      } else {
        filteredRecordCount++;
      }
    }

    // Ask user if they want to override the filters
    const decisionFilter = await wmConfirmX({
      title: '🔍 Filter Exclusion',
      message:
        `<strong>${filteredRecordCount}</strong> product${
          filteredRecordCount === 1 ? '' : 's'
        } were excluded by the current filters.<br><br>` +
        `Click <strong>Yes</strong> to append <strong>all ${originalCount}</strong> products,<br>` +
        `<strong>No</strong> to append only the <strong>${productsToAppend.length}</strong> that match the filter,<br>` +
        `or <strong>Cancel</strong> to abort the operation.`,
      buttons: ['Yes', 'No', 'Cancel'],
      returnFlag: 'buttons',
    });

    if (decisionFilter === 'Cancel') return;
    if (decisionFilter === 'Yes') {
      productsToAppend = [...allProducts]; // Include all
    }
    // If "No", we already have the filtered list
  } else {
    productsToAppend = [...allProducts]; // No filters active
  }

  // Step 2: Detect duplicates
  const dedupedProducts = [];
  let duplicateCount = 0;

  const existingProducts = [...products]; // Snapshot

  for (let i = 0; i < productsToAppend.length; i++) {
    const prod = productsToAppend[i];

    if (isDuplicateProductRecord(prod, existingProducts)) {
      duplicateCount++;
      continue;
    }

    dedupedProducts.push(prod);
  }

  // Step 3: Ask user what to do about duplicates
  if (duplicateCount > 0) {
    // console.log(`🟡 ${duplicateCount} duplicates found. Prompting user...`);

    const decisionDuplicate = await wmConfirmX({
      title: '♻️ Duplicate Products Found',
      message:
        `<strong>${duplicateCount}</strong> product${
          duplicateCount === 1 ? '' : 's'
        } appear to be duplicates of existing records.<br><br>` +
        `Click <strong>Yes</strong> to append <strong>all ${productsToAppend.length}</strong> products,<br>` +
        `<strong>No</strong> to skip the duplicates and append only the <strong>${dedupedProducts.length}</strong> new ones,<br>` +
        `Or <strong>Cancel</strong> to abort.`,
      buttons: ['Yes', 'No', 'Cancel'],
      returnFlag: 'buttons',
    });

    // console.log(`🟢 User selected: ${decisionDuplicate}`);

    if (decisionDuplicate === 'Cancel') return;

    if (decisionDuplicate === 'Yes') {
      dedupedProducts.length = 0;
      for (let i = 0; i < productsToAppend.length; i++) {
        dedupedProducts.push(productsToAppend[i]);
      }
    }
    // If "No", we keep dedupedProducts list as-is
  }

  // Step 4: Append and rekey
  if (dedupedProducts.length === 0) {
    wmAlert('No products were appended.');
    return;
  }

  for (let i = 0; i < dedupedProducts.length; i++) {
    products.push(dedupedProducts[i]);
  }

  rekeyAppendedProducts(dedupedProducts);

  // Step 5: Final UI updates
  wmAlert(
    `📥 Appended ${dedupedProducts.length} product${
      dedupedProducts.length === 1 ? '' : 's'
    } from file '${sourceFileName || 'input file'}'.<br><br>` +
      `Some appended products may not show up in the product table due to filter criteria.`
  );

  console.log(
    `✅ Appended ${dedupedProducts.length} products from "${
      sourceFileName || 'input file'
    }"`
  );

  modelSaveEligible = true;

  productSelected = null;
  productSelectedKey = '';
  stateProductUI = 'waiting';
  piecesProvisionable();
  sortProducts();

  updateProductTable();
  productConfigUI();
}

function isDuplicateProductRecord(prod, existingList, excludeKey = null) {
  for (let i = 0; i < existingList.length; i++) {
    const existing = existingList[i];

    // Skip comparing the product to itself (when editing)
    if (excludeKey && existing.productKey === excludeKey) continue;

    const sameMaterial =
      normalizeText(existing.productMaterial) ===
      normalizeText(prod.productMaterial);
    const sameProvider =
      normalizeText(existing.productProvider) ===
      normalizeText(prod.productProvider);
    const sameThickness =
      Number(existing.nominalThickness) === Number(prod.nominalThickness);
    const sameWidth =
      Number(existing.nominalWidth) === Number(prod.nominalWidth);
    const sameLength =
      Number(existing.productLength) === Number(prod.productLength);

    const match =
      sameMaterial && sameProvider && sameThickness && sameWidth && sameLength;

    if (match) {
      console.warn('❗ Duplicate detected:', prod);
      return true;
    }
  }

  return false;
}

function rekeyAppendedProducts(appendedList) {
  if (!Array.isArray(appendedList) || appendedList.length === 0) return;

  // Determine the highest product number already in use
  let maxKeyNum = 0;

  for (let i = 0; i < products.length; i++) {
    const match = /^P(\d+)$/.exec(products[i].productKey);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxKeyNum) {
        maxKeyNum = num;
      }
    }
  }

  // Assign new keys to appended products
  for (let i = 0; i < appendedList.length; i++) {
    maxKeyNum++;
    appendedList[i].productKey = `P${String(maxKeyNum).padStart(3, '0')}`;
  }

  console.log(
    '🔑 Rekeyed all appended products with new sequential productKeys'
  );
}

function productPassesFilter(prod) {
  const typeFilter = document.getElementById('filterType').value;
  const materialFilter = document.getElementById('filterMaterial').value;
  const supplierFilter = document.getElementById('filterSupplier').value;

  return (
    (typeFilter === 'All' || prod.productType === typeFilter) &&
    (materialFilter === 'All' || prod.productMaterial === materialFilter) &&
    (supplierFilter === 'All' || prod.productProvider === supplierFilter)
  );
}

//////////////////////////
// * Piece            * //
// * Import functions * //
//////////////////////////
function triggerPieceImport() {
  const el = document.getElementById('filePieceImportInput');
  if (!el) {
    wmAlert('Import input not found.');
    return;
  }
  el.click();
}

document
  .getElementById('filePieceImportInput')
  .addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const raw = JSON.parse(e.target.result);

        if (!Array.isArray(raw)) {
          wmAlert('❌ File must contain an array of Piece objects.');
          return;
        }

        // Parse each object via your class helper
        const importedPieces = raw.map((obj, i) => clsPiece.fromJSON(obj, i));

        console.log(
          `📥 Imported ${importedPieces.length} pieces from '${file.name}'. ` +
            `Some may be hidden by current filters.`
        );

        // Replace current model with imported data
        pieces = importedPieces;

        // Sort first, then rekey so keys match the visible order
        sortPieces();
        reKeyPieces(pieces, 'PI', 'key');
        console.log('🔑 Rekeyed imported pieces sequentially (P001, P002, …)');

        // Reset selection/state and refresh UI
        pieceSelected = null;
        pieceSelectedKey = '';
        statePieceUI = 'waiting';
        pieceConfigUI?.(); // should rebuild the table & messages

        // Mark dirty once
        modelSaveEligible = true;

        wmAlert(
          `✅ Imported ${pieces.length} pieces from <strong>${file.name}</strong>.<br><br>` +
            `⚠️ Some imported pieces may not be visible due to filter settings.`
        );
      } catch (err) {
        wmAlert(`❌ Import failed: ${err.message}`);
      } finally {
        // Allow re-selecting the same file
        event.target.value = '';
      }
    };

    reader.readAsText(file);
    piecesProvisionable();
  });

function triggerPieceAppend() {
  document.getElementById('filePieceAppendInput').click();
}

document
  .getElementById('filePieceAppendInput')
  .addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const rawData = JSON.parse(e.target.result);

        if (!Array.isArray(rawData)) {
          wmAlert('❌ File must contain an array of Piece objects.');
          return;
        }

        const parsedPieces = rawData.map((obj, i) => clsPiece.fromJSON(obj, i));
        await appendPieceRecords(parsedPieces, file.name);
      } catch (err) {
        wmAlert(`❌ Append failed: ${err.message}`);
      }
      event.target.value = ''; // allow re-select
    };

    reader.readAsText(file);
    piecesProvisionable();
  });

function pieceFiltersAreActive() {
  const type = document.getElementById('filterPieceType')?.value || 'All';
  const material =
    document.getElementById('filterPieceMaterial')?.value || 'All';
  return type !== 'All' || material !== 'All';
}
//////////////////////////
// * Piece            * //
// * Append functions * //
//////////////////////////
async function appendPieceRecords(allPieces, sourceFileName = '') {
  const originalCount = allPieces.length;
  let piecesToAppend = [];
  let filteredCount = 0;

  // Step 1: Apply filters
  if (pieceFiltersAreActive()) {
    for (let p of allPieces) {
      if (piecePassesFilter(p)) {
        piecesToAppend.push(p);
      } else {
        filteredCount++;
      }
    }

    const decisionFilter = await wmConfirmX({
      title: '🔍 Filter Exclusion',
      message:
        `<strong>${filteredCount}</strong> piece${
          filteredCount === 1 ? '' : 's'
        } excluded by current filters.<br><br>` +
        `Click <strong>Yes</strong> to append all ${originalCount} pieces,<br>` +
        `<strong>No</strong> to append only the ${piecesToAppend.length} that match filters,<br>` +
        `<strong>Cancel</strong> to abort.`,
      buttons: ['Yes', 'No', 'Cancel'],
      returnFlag: 'buttons',
    });

    if (decisionFilter === 'Cancel') return;
    if (decisionFilter === 'Yes') {
      piecesToAppend = [...allPieces];
    }
  } else {
    piecesToAppend = [...allPieces];
  }

  // Step 2: Detect duplicates
  const dedupedPieces = [];
  let duplicateCount = 0;

  for (let p of piecesToAppend) {
    if (isDuplicatePieceRecord(p, pieces)) {
      duplicateCount++;
    } else {
      dedupedPieces.push(p);
    }
  }

  // Step 3: Ask about duplicates
  if (duplicateCount > 0) {
    const decisionDuplicate = await wmConfirmX({
      title: '♻️ Duplicate Pieces Found',
      message:
        `<strong>${duplicateCount}</strong> duplicate piece${
          duplicateCount === 1 ? '' : 's'
        } found.<br><br>` +
        `Click <strong>Yes</strong> to append all ${piecesToAppend.length},<br>` +
        `<strong>No</strong> to append only ${dedupedPieces.length} new ones,<br>` +
        `<strong>Cancel</strong> to abort.`,
      buttons: ['Yes', 'No', 'Cancel'],
      returnFlag: 'buttons',
    });

    if (decisionDuplicate === 'Cancel') return;
    if (decisionDuplicate === 'Yes') {
      dedupedPieces.splice(0, dedupedPieces.length, ...piecesToAppend);
    }
  }

  // Step 4: Append
  if (dedupedPieces.length === 0) {
    wmAlert('No pieces were appended.');
    return;
  }

  pieces.push(...dedupedPieces);
  rekeyAppendedPieces(dedupedPieces);

  wmAlert(
    `📥 Appended ${dedupedPieces.length} piece${
      dedupedPieces.length === 1 ? '' : 's'
    } from <strong>${sourceFileName}</strong>.<br><br>` +
      `⚠️ Some may not appear due to filter settings.`
  );

  modelSaveEligible = true;
  pieceSelected = null;
  pieceSelectedKey = '';
  statePieceUI = 'waiting';
  piecesProvisionable();
  sortPieces();
  updatePieceTable();
  pieceConfigUI();
}

function isDuplicatePieceRecord(piece, existingList, excludeKey = null) {
  for (let existing of existingList) {
    if (excludeKey && existing.key === excludeKey) continue;

    const sameMaterial =
      normalizeText(existing.material) === normalizeText(piece.material);
    const sameThk =
      Number(existing.nominalThickness) === Number(piece.nominalThickness);
    const sameWid =
      Number(existing.nominalWidth) === Number(piece.nominalWidth);
    const sameLength =
      Number(existing.pieceLength) === Number(piece.pieceLength);
    const sameType =
      normalizeText(existing.pieceType) === normalizeText(piece.pieceType);

    if (sameMaterial && sameThk && sameWid && sameLength && sameType) {
      console.warn('❗ Duplicate detected:', piece);
      return true;
    }
  }
  return false;
}

function rekeyAppendedPieces(appendedList) {
  let maxKeyNum = 0;
  for (let p of pieces) {
    const match = /^P(\d+)$/.exec(p.key);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxKeyNum) {
        maxKeyNum = num;
      }
    }
  }
  for (let p of appendedList) {
    maxKeyNum++;
    p.key = `P${String(maxKeyNum).padStart(3, '0')}`;
  }
}

function piecePassesFilter(piece) {
  const typeFilter = document.getElementById('filterPieceType').value;
  const materialFilter = document.getElementById('filterPieceMaterial').value;
  return (
    (typeFilter === 'All' || piece.pieceType === typeFilter) &&
    (materialFilter === 'All' || piece.material === materialFilter)
  );
}

//////////////////////////
// * Piece            * //
// * Export functions * //
//////////////////////////

// normalize anything in `pieces` to a persisted JSON object
function pieceToJSON(p, index = -1) {
  if (p && typeof p.toJSON === 'function') return p.toJSON();
  try {
    return clsPiece.fromJSON(p || {}, index).toJSON();
  } catch (e) {
    console.warn(`Skipping piece at index ${index}: ${e.message}`, p);
    return null; // filtered out below
  }
}

async function exportPieceLibrary() {
  if (!Array.isArray(pieces) || pieces.length === 0) {
    wmAlert('⚠️ No pieces to export.');
    return;
  }

  const filtersActive = pieceFiltersAreActive();
  let recordsToExport = [];

  if (!filtersActive) {
    recordsToExport = pieces.map((p, i) => pieceToJSON(p, i)).filter(Boolean);
  } else {
    const filteredPieces = getFilteredPieces();
    const filteredJSON = filteredPieces
      .map((p, i) => pieceToJSON(p, i))
      .filter(Boolean);

    const decision = await wmKeyConfirmAllFilteredCancel(
      `📦 <strong>${filteredJSON.length}</strong> of <strong>${pieces.length}</strong> pieces are currently visible due to filters.<br><br>` +
        `Type <strong>all</strong> to export all ${pieces.length} pieces,<br>` +
        `Type <strong>filtered</strong> to export only the ${filteredJSON.length} visible pieces,<br>` +
        `Or type <strong>cancel</strong> to abort.`
    );
    if (decision === 'cancel') return;

    recordsToExport =
      decision === 'all'
        ? pieces.map((p, i) => pieceToJSON(p, i)).filter(Boolean)
        : filteredJSON;
  }

  let filename = await wmPromptForFilename('pieces');
  if (!filename) {
    wmAlert('❌ Export canceled by user.');
    return;
  }
  if (!filename.toLowerCase().endsWith('.json')) filename += '.json';

  const blob = new Blob([JSON.stringify(recordsToExport, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  setTimeout(() => {
    wmAlert(
      `✅ Export complete.<br><br>` +
        `The file <strong>${filename}</strong> was saved to your Downloads folder. ` +
        `To use it as the default piece library for new models, copy it next to your WoodMiser files.`
    );
  }, 100);

  statePieceUI = 'waiting';
  pieceConfigUI?.();

  console.log(
    `💾 Exported ${recordsToExport.length} pieces to file "${filename}"`
  );
}

function getFilteredPieces() {
  return pieces.filter(piecePassesFilter);
}

/////////////////////////
// Saving Entire Model //
/////////////////////////
function triggerModelExport() {
  const model = {
    project: ctl,
    products: products,
    pieces: pieces,
    results: {
      allSolutions: solutions,
      topCost: topCostSolutions,
      bottomCost: bottomCostSolutions,
      topEfficiency: topEfficiencySolutions,
      bottomEfficiency: bottomEfficiencySolutions,
      topPreference: topPreferenceSolutions,
      bottomPreference: bottomPreferenceSolutions,
    },
    timestamp: new Date().toISOString(),
  };

  const defaultName = ctl.projectName || 'WoodMiserModel';
  let fileName = prompt(
    'Enter a filename for your exported model:',
    defaultName
  );

  if (!fileName) {
    console.log('Export cancelled by user.');
    return;
  }

  // Sanitize and normalize the filename
  fileName = fileName.trim().replace(/[/\\?%*:|"<>]/g, '-');
  if (!fileName.toLowerCase().endsWith('.json')) {
    fileName += '.json';
  }

  const jsonString = JSON.stringify(model, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.download = fileName;
  link.href = url;
  link.click();

  pieceConfigUI();
  productConfigUI();
  projectConfigUI();

  modelSaveEligible = false;

  URL.revokeObjectURL(url);
}

function triggerModelImport(callback) {
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.json';
  fileInput.style.display = 'none';

  fileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) {
      console.log('📁 No file selected for import.');
      return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const importedData = JSON.parse(e.target.result);

        // --- Debug: inspect structure ---
        console.log('🔎 root keys:', Object.keys(importedData));
        console.log(
          '🔎 results keys:',
          Object.keys(importedData.results || {})
        );
        console.log('🔎 samples:', {
          project: typeof importedData.project,
          productsIsArray: Array.isArray(importedData.products),
          piecesIsArray: Array.isArray(importedData.pieces),
        });

        // --- Validate structure (tolerant to naming) ---
        const resultsBlock = importedData.results || {};
        const rawSolutions =
          (Array.isArray(resultsBlock.solutions) && resultsBlock.solutions) ||
          (Array.isArray(resultsBlock.allSolutions) &&
            resultsBlock.allSolutions) ||
          (Array.isArray(importedData.solutions) && importedData.solutions) ||
          null;

        if (!importedData.project) {
          wmAlert('Invalid model file: missing "project".');
          return;
        }
        if (!Array.isArray(importedData.products)) {
          wmAlert('Invalid model file: "products" is not an array.');
          return;
        }
        if (!Array.isArray(importedData.pieces)) {
          wmAlert('Invalid model file: "pieces" is not an array.');
          return;
        }
        if (!Array.isArray(rawSolutions)) {
          wmAlert(
            'Invalid model file: could not find solutions array (expected results.solutions or results.allSolutions).'
          );
          return;
        }

        // --- Rehydrate from JSON ---
        ctl = new ProjectControls();
        ctl.fromJSON(importedData.project);

        products = importedData.products.map(clsProduct.fromJSON);
        pieces = importedData.pieces.map(clsPiece.fromJSON);
        solutions = rawSolutions.map((obj) =>
          clsSolution.fromJSON(obj, { PurchaseClass: clsPurchase })
        );

        console.log(
          `✅ parsed counts → products:${products.length}, pieces:${pieces.length}, solutions:${solutions.length}`
        );

        // --- Map saved leaderboards to hydrated solution instances ---
        const bySolutionKey = new Map(solutions.map((s) => [s.solutionKey, s]));
        const byCanonicalKey = new Map(
          solutions.map((s) => [s.canonicalKey, s])
        );
        const mapToHydrated = (list) => {
          if (!Array.isArray(list)) return [];
          return list
            .map(
              (s) =>
                bySolutionKey.get(s.solutionKey) ||
                byCanonicalKey.get(s.canonicalKey)
            )
            .filter(Boolean);
        };

        topCostSolutions = mapToHydrated(resultsBlock.topCost);
        bottomCostSolutions = mapToHydrated(resultsBlock.bottomCost);
        topEfficiencySolutions = mapToHydrated(resultsBlock.topEfficiency);
        bottomEfficiencySolutions = mapToHydrated(
          resultsBlock.bottomEfficiency
        );
        topPreferenceSolutions = mapToHydrated(resultsBlock.topPreference);
        bottomPreferenceSolutions = mapToHydrated(
          resultsBlock.bottomPreference
        );

        // --- Fallbacks if any board missing ---
        const keepTop = ctl.nKeepTop || 5;
        const keepBottom = ctl.nKeepBottom || 5;
        if (topCostSolutions.length === 0)
          topCostSolutions = [...solutions]
            .sort((a, b) => a.totalCost - b.totalCost)
            .slice(0, keepTop);
        if (bottomCostSolutions.length === 0)
          bottomCostSolutions = [...solutions]
            .sort((a, b) => b.totalCost - a.totalCost)
            .slice(0, keepBottom);
        if (topEfficiencySolutions.length === 0)
          topEfficiencySolutions = [...solutions]
            .sort((a, b) => b.efficiency - a.efficiency)
            .slice(0, keepTop);
        if (bottomEfficiencySolutions.length === 0)
          bottomEfficiencySolutions = [...solutions]
            .sort((a, b) => a.efficiency - b.efficiency)
            .slice(0, keepBottom);
        if (topPreferenceSolutions.length === 0)
          topPreferenceSolutions = [...solutions]
            .sort((a, b) => b.preference - a.preference)
            .slice(0, keepTop);
        if (bottomPreferenceSolutions.length === 0)
          bottomPreferenceSolutions = [...solutions]
            .sort((a, b) => a.preference - b.preference)
            .slice(0, keepBottom);

        // --- Optional: relink purchases -> products/pieces ---
        if (typeof relinkSolutionPointers === 'function') {
          relinkSolutionPointers({ products, pieces, solutions });
        }

        // --- UI/state cleanup ---
        selectedSolutionKeys = [];
        modelSaveEligible = false;
        statePieceUI = 'waiting';
        stateProductUI = 'waiting';

        if (typeof productConfigUI === 'function') productConfigUI();
        if (typeof pieceConfigUI === 'function') pieceConfigUI();
        if (typeof projectConfigUI === 'function') projectConfigUI();
        if (typeof resultsConfigUI === 'function') resultsConfigUI();

        populateProjectInputsFromCtl();

        console.log('✅ Model successfully imported.');
        if (typeof callback === 'function') callback();
      } catch (err) {
        console.error('Error reading model file:', err);
        wmAlert('Error reading model file: ' + (err.message || err));
      }
    };

    reader.readAsText(file);
  });

  document.body.appendChild(fileInput);
  fileInput.click();
  document.body.removeChild(fileInput);
}

function relinkSolutionPointers({ products, pieces, solutions }) {
  const productMap = new Map(products.map((p) => [p.productKey, p]));
  const pieceMap = new Map(pieces.map((pc) => [pc.key, pc]));

  let missingProducts = 0,
    missingPieces = 0;

  for (const sol of solutions) {
    for (const pu of sol.purchases) {
      const pKey = pu.assignedProductKey || pu.productKey || '';
      const prod = productMap.get(pKey) || null;
      if (!prod) missingProducts++;
      pu.product = prod;

      pu.piecesProvisioned = (pu.assignedPieceKeys || [])
        .map((k) => {
          const pc = pieceMap.get(k);
          if (!pc) missingPieces++;
          return pc || null;
        })
        .filter(Boolean);
    }

    if (typeof sol._rebuildProviderOrder === 'function') {
      sol._rebuildProviderOrder();
    } else if (
      Array.isArray(sol._providerOrderIdx) &&
      sol._providerOrderIdx.length === sol.purchases.length
    ) {
      sol.purchasesByProvider = sol._providerOrderIdx
        .map((i) => sol.purchases[i])
        .filter(Boolean);
    } else {
      sol.purchasesByProvider = sol.purchases.slice();
    }
  }

  console.log(
    `🔗 Relinked pointers. Missing → products:${missingProducts}, pieces:${missingPieces}`
  );
}
