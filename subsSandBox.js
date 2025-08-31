function productConfigUI() {
  numberProducts = products.length;
  //
  // Switch control based on usePurpose
  switch (usePurpose) {
    //
    case 'library':
      break;

    case 'new':
    case 'last':
    case 'saved':
      ////////////////////
      // *** new      *** //
      // *** last     *** //
      // *** saved    *** //
      ////////////////////
      //
      // turn off other file actions
      btnManager.hideGroup('pieceFileActions');
      //
      //
      if (stateProductUI === 'new') {
        /*******/
        /* new */
        /*******/
        //
        // Unlock the product input fields
        productLockFields(false);
        //
        // Lock the filters during new and edit
        productLockFilters(true);

        //
        // Navigation buttons, Product file action buttons and Model Save/Cancel buttons are hidden and disabled
        btnManager.showGroup('modelNavButtons');
        btnManager.showGroup('productFileActions');
        btnManager.showGroup('modelSaveCancel');
        btnManager.disableGroup('modelNavButtons');
        btnManager.disableGroup('productFileActions');
        btnManager.disableGroup('modelSaveCancel');
        //
        // product buttons for OK and Cancel shown and enabled
        btnManager.showGroup('productOKCancel');
        //
        // product button for New, Edit, Delete, and Delete All are hidden and disabled
        btnManager.hideGroup('productActions');
        //
        // the product table and filters should be disabled
        productTableEnabled(false);
        //
        // show the copy button
        btnManager.buttonON('btnProductCopy');
        // only show the paste button if there's something in productCopied
        if (productCopied !== null) {
          btnManager.buttonON('btnProductPaste');
        } else {
          btnManager.buttonOFF('btnProductPaste');
        }
        //
        //
      } else if (stateProductUI === 'edit') {
        /********/
        /* edit */
        /********/
        //
        // Unlock the product input fields
        productLockFields(false);
        //
        // Lock the filters during new and edit
        productLockFilters(true);
        //
        // Navigation buttons, Product file action buttons and Model Save/Cancel buttons are hidden and disabled
        btnManager.showGroup('modelNavButtons');
        btnManager.showGroup('productFileActions');
        btnManager.showGroup('modelSaveCancel');
        btnManager.disableGroup('modelNavButtons');
        btnManager.disableGroup('productFileActions');
        btnManager.disableGroup('modelSaveCancel');
        //
        // product buttons for OK and Cancel shown and enabled
        btnManager.showGroup('productOKCancel');
        //
        // product button for New, Edit, Delete, and Delete All are hidden and disabled
        btnManager.hideGroup('productActions');
        //
        // the product table and filters should be disabled
        productTableEnabled(false);
        //
        // show the copy button
        btnManager.buttonON('btnProductCopy');
        // only show the paste button if there's something in productCopied
        if (productCopied !== null) {
          btnManager.buttonON('btnProductPaste');
        } else {
          btnManager.buttonOFF('btnProductPaste');
        }
        //
        //
      } else if (stateProductUI === 'delete') {
        /**********/
        /* delete */
        /**********/
        //
        // placeholder for delete logic (if needed)
        //
      } else if (stateProductUI === 'waiting') {
        /***********/
        /* waiting */
        /***********/
        //alert('in productConfigUI with stateProductUI = waiting');
        //
        // Lock the product input fields
        productLockFields(true);
        //
        // unloock the filters while waiting
        productLockFilters(false);

        // Navigation buttons, Product file action buttons and Model Save/Cancel buttons are shown and enabled
        btnManager.showGroup('modelNavButtons');
        btnManager.showGroup('productFileActions');
        btnManager.enableGroup('modelNavButtons');
        btnManager.enableGroup('productFileActions');
        // Save enabement depends on whether or not
        btnManager.showGroup('modelSaveCancel');
        btnManager.enableGroup('modelSaveCancel');
        if (modelSaveEligible === true) {
          btnManager.enableButton('btnSaveModel');
        } else {
          btnManager.disableButton('btnSaveModel');
        }
        //
        // product buttons for OK and Cancel hidden and disabled
        btnManager.hideGroup('productOKCancel');
        //
        // product button for New, Edit, Delete, and Delete All are shown and enabled
        btnManager.showGroup('productActions');
        //
        // Edit and Delete depend on selection
        if (productSelected === null) {
          btnManager.buttonOFF('btnProductEdit');
          btnManager.buttonOFF('btnProductDelete');
        } else {
          btnManager.buttonON('btnProductEdit');
          btnManager.buttonON('btnProductDelete');
        }
        //
        // Delete All depends on product count only
        if (numberProducts === 0) {
          btnManager.buttonOFF('btnProductDeleteAll');
        } else {
          btnManager.buttonON('btnProductDeleteAll');
        }
        // the copy button should only be shown if a product is selected
        if (productSelected === null) {
          btnManager.buttonOFF('btnProductCopy');
        } else {
          btnManager.buttonON('btnProductCopy');
        }
        // the paste button should always be off while waiting
        btnManager.buttonOFF('btnProductPaste');
        //
        //
        // the product table and filters should be enabled
        productTableEnabled(true);
        //
        // if 'waiting' update the table and filters
        ignoreProductFilterEvents = true;
        populateProductFilters(); // causes the filter event to fire
        ignoreProductFilterEvents = false;

        updateProductTable();
        //
      }
      //
      // if control reaches here there was an invalid stateProduct
      else {
        wmAlert(
          'invalid stateProduct of ' + stateProduct + ' in productConfigUI'
        );
        //
      }

      break; // end switch on usePurpose

    default:
      //
      wmAlert(
        'invalid value of usePurpose in productConfigUI of ' + usePurpose
      );
    //
  }
}

function projectConfigUI() {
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

function productNew() {
  // clear and unlock the product input fields
  clearProductInputs();
  productLockFields(false);
  // put the productUI into a state of new and reconfigure the UI
  stateProductUI = 'new';
  productConfigUI();
}

function productEdit() {
  // unlock the product input fields
  productLockFields(false);
  // put the productUI into a state of new and reconfigure the UI
  stateProductUI = 'edit';
  productConfigUI();
}

async function productOK() {
  // Step 1: Build a proposed product object from inputs
  const proposedProduct = buildProductFromInputs(); // returns a standalone object

  // Step 2: Validate the product
  if (!productIsValid(proposedProduct)) {
    return; // Validation failed; error was shown inside productIsValid
  }

  // Step 3: Check for duplicates (with optional override)
  const excludeKey =
    stateProductUI === 'edit' ? productSelected?.productKey : null;
  if (isDuplicateProductRecord(proposedProduct, products, excludeKey)) {
    const response = await wmConfirmX({
      title: '⚠️ Duplicate Product Detected',
      message: `
        <p>This product <strong>duplicates an existing record</strong>.</p>
        <p>Do you still want to save it as-is?</p>
      `,
      buttons: { yes: 'Save Anyway', no: 'Go Back' },
      which: 'yesno',
      returnFlag: 'buttons',
    });

    if (response !== 'Save Anyway') return;
  }

  // Step 4: Warn if filters are active and product might not be visible
  if (productFiltersAreActive() && !productPassesFilter(proposedProduct)) {
    const response = await wmConfirmX({
      title: '⚠️ Product May Not Be Visible',
      message: `
        <p>The current filter settings may <strong>hide this product</strong> after saving.</p>
        <p>Continue anyway?</p>
      `,
      buttons: { yes: 'Yes', no: 'Cancel' },
      which: 'yesno',
      returnFlag: 'buttons',
    });

    if (response !== 'Yes') return;
  }

  // Step 5: Save changes
  if (stateProductUI === 'edit') {
    if (!productSelected) {
      wmAlert('No product is selected to update.');
      return;
    }

    // Preserve key and replace the existing product in the array
    proposedProduct.productKey = productSelected.productKey;

    const index = products.findIndex(
      (p) => p.productKey === productSelected.productKey
    );
    if (index !== -1) {
      products[index] = proposedProduct;
      productSelected = proposedProduct;
      productSelectedKey = proposedProduct.productKey;
      modelSaveEligible = true;
    } else {
      wmAlert('Unable to find the selected product in the list.');
      return;
    }
  } else if (stateProductUI === 'new') {
    // Assign the next available productKey
    proposedProduct.productKey = generateNewProductKey(
      products,
      'PR',
      'missing'
    );
    products.push(proposedProduct);
    productSelected = proposedProduct;
    productSelectedKey = proposedProduct.productKey;
  } else {
    wmAlert(`Unexpected product UI state: ${stateProductUI}`);
    return;
  }

  // Step 6: Reset UI state
  stateProductUI = 'waiting';
  modelSaveEligible = true;
  sortProducts();
  productLockFields(true);
  productConfigUI();
}

function productIsValid(prod) {
  // TODO: implement real validation checks
  return true;
}

function buildProductFromInputs() {
  const proposedProduct = new clsProduct();

  // Assign basic fields from inputs
  proposedProduct.productKey = document
    .getElementById('inpProductKey')
    .value.trim();
  proposedProduct.productType = document
    .getElementById('inpProductType')
    .value.trim();
  proposedProduct.productMaterial = document
    .getElementById('inpProductMaterial')
    .value.trim();
  proposedProduct.productProvider = document
    .getElementById('inpProductSupplier')
    .value.trim();
  proposedProduct.productCost =
    parseFloat(document.getElementById('inpProductCost').value) || 0;
  proposedProduct.productLookupURL = document
    .getElementById('inpProductLookupURL')
    .value.trim();
  proposedProduct.productNotes = document
    .getElementById('inpProductNotes')
    .value.trim();
  proposedProduct.productPreferred = document
    .getElementById('inpProductPreference')
    .value.trim();
  proposedProduct.productIsLimited = document.getElementById(
    'inpProductIsLimited'
  ).checked;
  proposedProduct.productLimitNumber =
    parseInt(document.getElementById('inpProductLimitNumber').value) || null;

  // Convert length-related fields using length utilities
  const rawLength = document.getElementById('inpProductLength').value.trim();
  const rawWidth = document.getElementById('inpProductNomWid').value.trim();
  const rawThk = document.getElementById('inpProductNomThk').value.trim();

  const lenObj = parseLengthFromText(rawLength);
  const widObj = parseLengthFromText(rawWidth);
  const thkObj = parseLengthFromText(rawThk);

  // Optional: insert validation here (if lenObj.errorFlag, etc.)
  proposedProduct.productLength = convertToInches(lenObj);
  proposedProduct.nominalWidth = convertToInches(widObj);
  proposedProduct.nominalThickness = convertToInches(thkObj);

  return proposedProduct;
}

function parseLengthInput(id) {
  const raw = document.getElementById(id).value.trim();
  const result = parseLength(raw);
  return result?.totalInches ?? null; // or 0 if you prefer
}

async function productDelete() {
  if (!productSelected) {
    wmAlert('No product is selected to delete.');
    return;
  }

  const productType = productSelected.productType || '[unknown]';

  const confirmMsg = `
    <p>You are about to delete a Product of Type:</p>
    <p><strong>${productType}</strong></p>
    <p>If you're sure, click <strong>Delete</strong>. Otherwise, click Cancel.</p>
  `;

  const confirmed = await wmConfirmX({
    title: '🗑️ Confirm Product Deletion',
    message: confirmMsg,
    buttons: { yes: 'Delete', no: 'Cancel' },
    which: 'yesno',
    returnFlag: 'buttons',
  });

  if (confirmed === 'Delete') {
    // Perform the delete
    products = products.filter(
      (prod) => prod.productKey !== productSelected.productKey
    );

    productSelected = null;
    productSelectedKey = '';
    modelSaveEligible = true;
    clearProductInputs();
    productLockFields(true);
    sortProducts();
    stateProductUI = 'waiting';
    updateProductTable();
    productConfigUI();
  }
}

async function productDeleteAll() {
  const filtersActive = productFiltersAreActive();
  const totalCount = products.length;
  const filtered = products.filter(productPassesFilter);
  const filteredCount = filtered.length;

  let choice;

  if (filtersActive) {
    const msg = `
      <p>You are about to delete <strong>${filteredCount}</strong> product${
      filteredCount === 1 ? '' : 's'
    } currently visible.</p>
      <p>There are <strong>${totalCount}</strong> products total.</p>
      <p>Do you want to delete only the <strong>filtered</strong> products, <strong>all</strong> products, or cancel?</p>
    `;

    choice = await wmConfirmX({
      title: '🗑️ Delete Products',
      message: msg,
      buttons: { yes: 'Filtered', no: 'All', cancel: 'Cancel' },
      which: 'yesnocancel',
      returnFlag: 'buttons',
    });
  } else {
    choice = await wmConfirmX({
      title: '🗑️ Delete All Products',
      message: `<p>You are about to delete <strong>all ${totalCount}</strong> products.</p><p>Are you sure?</p>`,
      buttons: { yes: 'Delete', no: 'Cancel' },
      which: 'yesno',
      returnFlag: 'buttons',
    });
  }

  if (choice === 'Filtered') {
    products = products.filter((p) => !productPassesFilter(p));
  } else if (choice === 'All' || choice === 'Delete') {
    products = [];
  } else {
    return; // Cancelled
  }

  productSelected = null;
  productSelectedKey = '';
  modelSaveEligible = true;
  sortProducts();
  clearProductInputs();
  productLockFields(true);
  stateProductUI = 'waiting';
  updateProductTable();
  productConfigUI();
}

function productCancel() {
  // if we're in 'new' clear the input fields
  if (stateProductUI === 'new') {
    clearProductInputs();
  }
  // if a product is selected then populate the fields
  if (productSelected !== null) {
    populateProductFields(productSelected);
  }
  // the productUI goes into waiting state, lock the input fields, and we reconfigure the UI
  productLockFields(true);
  stateProductUI = 'waiting';
  productConfigUI();
}

function navbarConfigUI() {
  if (canShowNavButtons) {
    btnGroups.showGroup('navLeft');
    btnGroups.enableGroup('navLeft');
    if (modelSaveEligible) {
      btnGroups.showGroup('modelNav');
      btnGroups.enableGroup('modelNav');
    } else {
      btnGroups.hideGroup('modelNav');
      btnGroups.disableGroup('modelNav');
    }
  } else {
    btnGroups.hideGroup('modelNav');
    btnGroups.disableGroup('modelNav');
    btnGroups.hideGroup('navLeft');
    btnGroups.disableGroup('navLeft');
  }
}

function populateProductFilters() {
  const types = new Set();
  const materials = new Set();
  const suppliers = new Set();

  products.forEach((prod) => {
    if (prod.productType) types.add(prod.productType);
    if (prod.productMaterial) materials.add(prod.productMaterial);
    if (prod.productProvider) suppliers.add(prod.productProvider);
  });

  fillSelect('filterType', types);
  fillSelect('filterMaterial', materials);
  fillSelect('filterSupplier', suppliers);
}

function fillSelect(selectId, valuesSet) {
  const select = document.getElementById(selectId);
  if (!select) return;

  const previousValue = select.value;

  // Clear existing non-default options
  while (select.options.length > 1) {
    select.remove(1);
  }

  Array.from(valuesSet)
    .sort()
    .forEach((value) => {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = value;
      select.appendChild(opt);
    });

  // Restore selection if it still exists in the new list
  if (previousValue !== 'All' && [...valuesSet].includes(previousValue)) {
    select.value = previousValue;
  } else {
    select.value = 'All'; // fallback to default
  }
}

function updateProductTable() {
  const tbody = document.querySelector('#productTable tbody');
  tbody.innerHTML = ''; // clear existing rows

  const typeFilter = document.getElementById('filterType').value;
  const materialFilter = document.getElementById('filterMaterial').value;
  const supplierFilter = document.getElementById('filterSupplier').value;

  products.forEach((prod, index) => {
    // Filter check
    if (
      (typeFilter !== 'All' && prod.productType !== typeFilter) ||
      (materialFilter !== 'All' && prod.productMaterial !== materialFilter) ||
      (supplierFilter !== 'All' && prod.productProvider !== supplierFilter)
    ) {
      return;
    }

    const row = document.createElement('tr');
    row.dataset.index = index;
    row.dataset.key = prod.productKey; // helpful for debugging or future use

    row.innerHTML = `
      <td class="prod-key">${prod.productKey}</td>
      <td class="prod-type">${prod.productType}</td>
      <td class="prod-material">${prod.productMaterial}</td>
      <td class="prod-supplier">${prod.productProvider}</td>
      <td class="prod-cost">${formatCurrency(prod.productCost)}</td>
      <td>${reformatLength(
        prod.productLength.toString(),
        ' ft. in. /best'
      )}</td>
      <td class="prod-preference">${prod.productPreferred}</td>
      <td class="prod-limited">${prod.productIsLimited ? 'Yes' : ''}</td>
    `;

    // 👉 Use a named function for clarity and debugging
    row.addEventListener('click', () => handleProductRowClick(prod, index));

    tbody.appendChild(row);
  });
  // finally check for the need to highlight the selected product in the table and
  // update the status of the number of records displayed
  if (productSelected !== null) {
    const selectedIndex = products.findIndex((p) => p === productSelected);
    if (selectedIndex !== -1) {
      highlightSelectedProductRow(selectedIndex);
    }
  }
  updateProductsDisplayMessage();
}

function productTableRowFROMIndex(index) {
  return document.querySelector(
    `#productTable tbody tr[data-index="${index}"]`
  );
}

function productTableRowFROMIndex(index) {
  return document.querySelector(
    `#productTable tbody tr[data-index="${index}"]`
  );
}

function handleProductRowClick(prod, index) {
  // alert('In handler function, just got new prod and index = ' + index);

  populateProductFields(prod);
  // alert('still in handler... just got back from populateProductFields');
  highlightSelectedProductRow(index);

  // Set global state
  productSelected = prod;
  productSelectedKey = prod.productKey;
  // configure the screen
  productConfigUI();
  // Scroll so the top of the page (or a specific container) is visible
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // console.log(`Row ${index} clicked. Selected Key: ${productSelectedKey}`);
}

function highlightSelectedProductRow(index) {
  // Remove highlight from all rows
  document.querySelectorAll('#productTable tbody tr').forEach((row) => {
    row.classList.remove('selected-row');
    row.style.backgroundColor = ''; // clear any inline style
  });

  const selectedRow = productTableRowFROMIndex(index);

  if (selectedRow) {
    // alert('ready to color selected row in highlightSelectedProductRow');
    // Fallback to inline style instead of relying on CSS class
    selectedRow.style.backgroundColor = '#ffffcc';
    console.log('✔️ Background color set directly');
  }
}

function populateProductFields(prod) {
  document.getElementById('inpProductKey').value = prod.productKey || '';
  document.getElementById('inpProductType').value = prod.productType || '';

  // calling sequence
  // function reformatLength(inputString, formatSpec = 'SQ DQ /best')
  // HTML
  // <label for="inpProductNomThk">Nominal Thickness</label>
  // <input id="inpProductNomThk" type="text" style="width: 75px" />
  //document.getElementById('inpProductNomThk').value = prod.nominalThickness || '';
  // document.getElementById('inpProductNomThk').value = prod.nominalThickness
  //   ? reformatLength(prod.nominalThickness, 'SQ DQ /best')
  //   : '';
  document.getElementById('inpProductNomThk').value =
    prod.nominalThickness != null
      ? reformatLength(String(prod.nominalThickness), 'ft in /best')
      : '';

  //document.getElementById('inpProductNomWid').value = prod.nominalWidth || '';
  document.getElementById('inpProductNomWid').value =
    prod.nominalWidth != null
      ? reformatLength(String(prod.nominalWidth), 'ft in /best')
      : '';

  // document.getElementById('inpProductLength').value = prod.productLength || '';
  document.getElementById('inpProductLength').value =
    prod.productLength != null
      ? reformatLength(String(prod.productLength), 'ft in /best')
      : '';

  document.getElementById('inpProductMaterial').value =
    prod.productMaterial || '';
  document.getElementById('inpProductSupplier').value =
    prod.productProvider || '';
  document.getElementById('inpProductCost').value =
    prod.productCost.toFixed(2) || '';
  document.getElementById('inpProductPreference').value =
    prod.productPreferred || '';
  document.getElementById('inpProductLookupURL').value =
    prod.productLookupURL || '';
  document.getElementById('inpProductNotes').value = prod.productNotes || '';

  // New fields
  document.getElementById('inpProductIsLimited').checked =
    !!prod.productIsLimited;
  document.getElementById('inpProductLimitNumber').value =
    prod.productLimitNumber || '';
}

function productTableEnabled(enabled) {
  // Enable/disable filter dropdowns
  document.querySelectorAll('#productFilters select').forEach((el) => {
    el.disabled = !enabled;
  });

  // Enable/disable table interaction and style
  const table = document.getElementById('productTable');
  if (enabled) {
    table.classList.remove('table-disabled');
  } else {
    table.classList.add('table-disabled');
  }
}

function updateProductsDisplayMessage() {
  const msgEl = document.getElementById('productsDisplayedMsg');
  const tableBody = document.querySelector('#productTable tbody');
  if (!msgEl || !tableBody) return;

  const visibleCount = tableBody.rows.length;
  const totalCount = products.length;

  if (totalCount === 0) {
    msgEl.textContent = 'No products available.';
  } else if (visibleCount === totalCount) {
    msgEl.textContent = `Showing all ${totalCount} products.`;
  } else {
    msgEl.textContent = `Showing ${visibleCount} of ${totalCount} products.`;
  }
}
function productLockFields(lock) {
  const fields = [
    'inpProductKey',
    'inpProductName',
    'inpProductType',
    'inpProductMaterial',
    'inpProductSupplier',
    'inpProductIsLimited',
    'inpProductLimitNumber',
    'inpProductLength',
    'inpProductNomThk',
    'inpProductNomWid',
    'inpProductNominalThk',
    'inpProductNominalWid',
    'inpProductCost',
    'inpProductPreference',
    'inpProductNotes',
    'inpProductLookupURL',
  ];

  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;

    // Always keep product key field locked
    if (id === 'inpProductKey') {
      el.disabled = true;
    } else {
      el.disabled = lock;
    }
  });

  // Handle Lookup button logic
  const lookupBtn = document.getElementById('btnProductLookup');
  if (lookupBtn) {
    // Enable unless we're in 'waiting' AND no product is selected
    const shouldDisable =
      stateProductUI === 'waiting' && productSelected == null;

    lookupBtn.disabled = shouldDisable;
  }
}

function productLockFilters(lock) {
  const filterIDs = ['filterType', 'filterMaterial', 'filterSupplier'];

  filterIDs.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.disabled = lock;
  });
}

function handleProductLookup() {
  const urlInput = document.getElementById('inpProductLookupURL');
  if (!urlInput) return;

  const url = urlInput.value.trim();

  // If the field contains a URL, open it
  if (url) {
    window.open(url, '_blank');
  } else {
    // No URL specified — open Google as a starting point
    window.open('https://www.google.com', '_blank');
  }
}

function resetProductFiltersAndSelection() {
  productSelected = null;
  productSelectedKey = '';
  updateProductTable();
}

function handleProductFilterChange() {
  if (ignoreProductFilterEvents) {
    alert('ignored filter event');
    return;
  }
  resetProductFiltersAndSelection(); // Clears selection and table
  //alert('performed filter event');
}

function clearProductInputs() {
  document.getElementById('inpProductKey').value = '';
  document.getElementById('inpProductType').value = '';
  document.getElementById('inpProductMaterial').value = '';
  document.getElementById('inpProductSupplier').value = '';
  document.getElementById('inpProductLength').value = '';
  document.getElementById('inpProductNomWid').value = '';
  document.getElementById('inpProductNomThk').value = '';
  document.getElementById('inpProductCost').value = '';
  document.getElementById('inpProductLookupURL').value = '';
  document.getElementById('inpProductNotes').value = '';
  document.getElementById('inpProductPreference').value = '';
  document.getElementById('inpProductIsLimited').checked = false;
  document.getElementById('inpProductLimitNumber').value = '';
}

function sortProducts() {
  products.sort(compareProducts);
}

function compareProducts(a, b) {
  const thkA = Number(a.nominalThickness);
  const thkB = Number(b.nominalThickness);
  if (thkA !== thkB) return thkA - thkB;

  const widA = Number(a.nominalWidth);
  const widB = Number(b.nominalWidth);
  if (widA !== widB) return widA - widB;

  const lenA = Number(a.productLength);
  const lenB = Number(b.productLength);
  if (lenA !== lenB) return lenA - lenB;

  const matA = normalizeText(a.productMaterial);
  const matB = normalizeText(b.productMaterial);
  if (matA !== matB) return matA.localeCompare(matB);

  const provA = normalizeText(a.productProvider);
  const provB = normalizeText(b.productProvider);
  return provA.localeCompare(provB);
}

function handleProductLookup() {
  let url = '';

  if (stateProductUI === 'edit' || stateProductUI === 'new') {
    url = document.getElementById('inpProductLookupURL').value;
  } else if (stateProductUI === 'waiting' && productSelected) {
    url = productSelected.productLookupURL || '';
  }

  if (!url || url.trim().length === 0) {
    url = 'https://www.google.com';
  }

  window.open(url, '_blank');
}

function productCopy() {
  productCopied = buildProductFromInputs();
}

function productPaste() {
  // pastes the content in productCopied object into the input fields
  //
  if (!productCopied) {
    wmAlert('Nothing has been copied yet.');
    return;
  }

  if (stateProductUI !== 'edit' && stateProductUI !== 'new') {
    wmAlert('Paste is only available while adding or editing a product.');
    return;
  }

  // Skip the key field

  if (document.getElementById('inpProductType').value === '') {
    document.getElementById('inpProductType').value =
      productCopied.productType || '';
  }

  if (document.getElementById('inpProductMaterial').value === '') {
    document.getElementById('inpProductMaterial').value =
      productCopied.productMaterial || '';
  }

  if (document.getElementById('inpProductSupplier').value === '') {
    document.getElementById('inpProductSupplier').value =
      productCopied.productProvider || '';
  }
  // special handling with length function
  if (document.getElementById('inpProductLength').value === '') {
    document.getElementById('inpProductLength').value =
      reformatLength(String(productCopied.productLength), 'ft in /best') || '';
  }

  // special handling with length function
  if (document.getElementById('inpProductNomWid').value === '') {
    document.getElementById('inpProductNomWid').value =
      reformatLength(String(productCopied.nominalWidth), 'ft in /best') || '';
  }

  // special handling with length function
  if (document.getElementById('inpProductNomThk').value === '') {
    document.getElementById('inpProductNomThk').value =
      reformatLength(String(productCopied.nominalThickness), 'ft in /best') ||
      '';
  }

  if (document.getElementById('inpProductCost').value === '') {
    document.getElementById('inpProductCost').value =
      productCopied.productCost || '';
  }

  if (document.getElementById('inpProductLookupURL').value === '') {
    document.getElementById('inpProductLookupURL').value =
      productCopied.productLookupURL || '';
  }

  if (document.getElementById('inpProductNotes').value === '') {
    document.getElementById('inpProductNotes').value =
      productCopied.productNotes || '';
  }

  if (document.getElementById('inpProductPreference').value === '') {
    document.getElementById('inpProductPreference').value =
      productCopied.productPreferred || '';
  }

  // Special case: checkbox
  const check = document.getElementById('inpProductIsLimited');
  if (check && !check.checked && productCopied.productIsLimited === true) {
    check.checked = true;
  }

  // Special case: limit number
  const limitInput = document.getElementById('inpProductLimitNumber');
  if (limitInput && limitInput.value === '') {
    limitInput.value = productCopied.productLimitNumber || '';
  }
}
