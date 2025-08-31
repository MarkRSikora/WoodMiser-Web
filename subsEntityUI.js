function entityConfigUI() {
  numberEntitys = entitys.length;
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
      if (stateEntityUI === 'new') {
        /*******/
        /* new */
        /*******/
        //
        // Unlock the entity input fields
        entityLockFields(false);
        //
        // Lock the filters during new and edit
        entityLockFilters(true);

        //
        // Navigation buttons, Entity file action buttons and Model Save/Cancel buttons are hidden and disabled
        btnManager.showGroup('modelNavButtons');
        btnManager.showGroup('entityFileActions');
        btnManager.showGroup('modelSaveCancel');
        btnManager.disableGroup('modelNavButtons');
        btnManager.disableGroup('entityFileActions');
        btnManager.disableGroup('modelSaveCancel');
        //
        // entity buttons for OK and Cancel shown and enabled
        btnManager.showGroup('entityOKCancel');
        //
        // entity button for New, Edit, Delete, and Delete All are hidden and disabled
        btnManager.hideGroup('entityActions');
        //
        // the entity table and filters should be disabled
        entityTableEnabled(false);
        //
        // show the copy button
        btnManager.buttonON('btnEntityCopy');
        // only show the paste button if there's something in entityCopied
        if (entityCopied !== null) {
          btnManager.buttonON('btnEntityPaste');
        } else {
          btnManager.buttonOFF('btnEntityPaste');
        }
        //
        //
      } else if (stateEntityUI === 'edit') {
        /********/
        /* edit */
        /********/
        //
        // Unlock the entity input fields
        entityLockFields(false);
        //
        // Lock the filters during new and edit
        entityLockFilters(true);
        //
        // Navigation buttons, Entity file action buttons and Model Save/Cancel buttons are hidden and disabled
        btnManager.showGroup('modelNavButtons');
        btnManager.showGroup('entityFileActions');
        btnManager.showGroup('modelSaveCancel');
        btnManager.disableGroup('modelNavButtons');
        btnManager.disableGroup('entityFileActions');
        btnManager.disableGroup('modelSaveCancel');
        //
        // entity buttons for OK and Cancel shown and enabled
        btnManager.showGroup('entityOKCancel');
        //
        // entity button for New, Edit, Delete, and Delete All are hidden and disabled
        btnManager.hideGroup('entityActions');
        //
        // the entity table and filters should be disabled
        entityTableEnabled(false);
        //
        // show the copy button
        btnManager.buttonON('btnEntityCopy');
        // only show the paste button if there's something in entityCopied
        if (entityCopied !== null) {
          btnManager.buttonON('btnEntityPaste');
        } else {
          btnManager.buttonOFF('btnEntityPaste');
        }
        //
        //
      } else if (stateEntityUI === 'delete') {
        /**********/
        /* delete */
        /**********/
        //
        // placeholder for delete logic (if needed)
        //
      } else if (stateEntityUI === 'waiting') {
        /***********/
        /* waiting */
        /***********/
        //alert('in entityConfigUI with stateEntityUI = waiting');
        //
        // Lock the entity input fields
        entityLockFields(true);
        //
        // unloock the filters while waiting
        entityLockFilters(false);

        // Navigation buttons, Entity file action buttons and Model Save/Cancel buttons are shown and enabled
        btnManager.showGroup('modelNavButtons');
        btnManager.showGroup('entityFileActions');
        btnManager.enableGroup('modelNavButtons');
        btnManager.enableGroup('entityFileActions');
        // Save enabement depends on whether or not
        btnManager.showGroup('modelSaveCancel');
        btnManager.enableGroup('modelSaveCancel');
        if (modelSaveEligible === true) {
          btnManager.enableButton('btnSaveModel');
        } else {
          btnManager.disableButton('btnSaveModel');
        }
        //
        // entity buttons for OK and Cancel hidden and disabled
        btnManager.hideGroup('entityOKCancel');
        //
        // entity button for New, Edit, Delete, and Delete All are shown and enabled
        btnManager.showGroup('entityActions');
        //
        // Edit and Delete depend on selection
        if (entitySelected === null) {
          btnManager.buttonOFF('btnEntityEdit');
          btnManager.buttonOFF('btnEntityDelete');
        } else {
          btnManager.buttonON('btnEntityEdit');
          btnManager.buttonON('btnEntityDelete');
        }
        //
        // Delete All depends on entity count only
        if (numberEntitys === 0) {
          btnManager.buttonOFF('btnEntityDeleteAll');
        } else {
          btnManager.buttonON('btnEntityDeleteAll');
        }
        // the copy button should only be shown if a entity is selected
        if (entitySelected === null) {
          btnManager.buttonOFF('btnEntityCopy');
        } else {
          btnManager.buttonON('btnEntityCopy');
        }
        // the paste button should always be off while waiting
        btnManager.buttonOFF('btnEntityPaste');
        //
        //
        // the entity table and filters should be enabled
        entityTableEnabled(true);
        //
        // if 'waiting' update the table and filters
        ignoreEntityFilterEvents = true;
        populateEntityFilters(); // causes the filter event to fire
        ignoreEntityFilterEvents = false;

        updateEntityTable();
        //
      }
      //
      // if control reaches here there was an invalid stateEntity
      else {
        wmAlert('invalid stateEntity of ' + stateEntity + ' in entityConfigUI');
        //
      }

      break; // end switch on usePurpose

    default:
      //
      wmAlert('invalid value of usePurpose in entityConfigUI of ' + usePurpose);
    //
  }
}

function projectConfigUI() {
  // hide all fileactions
  btnManager.hideGroup('entityFileActions');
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

function entityNew() {
  // clear and unlock the entity input fields
  clearEntityInputs();
  entityLockFields(false);
  // put the entityUI into a state of new and reconfigure the UI
  stateEntityUI = 'new';
  entityConfigUI();
}

function entityEdit() {
  // unlock the entity input fields
  entityLockFields(false);
  // put the entityUI into a state of new and reconfigure the UI
  stateEntityUI = 'edit';
  entityConfigUI();
}

async function entityOK() {
  // Step 1: Build a proposed entity object from inputs
  const proposedEntity = buildEntityFromInputs(); // returns a standalone object

  // Step 2: Validate the entity
  if (!entityIsValid(proposedEntity)) {
    return; // Validation failed; error was shown inside entityIsValid
  }

  // Step 3: Check for duplicates (with optional override)
  const excludeKey =
    stateEntityUI === 'edit' ? entitySelected?.entityKey : null;
  if (isDuplicateEntityRecord(proposedEntity, entitys, excludeKey)) {
    const response = await wmConfirmX({
      title: '⚠️ Duplicate Entity Detected',
      message: `
        <p>This entity <strong>duplicates an existing record</strong>.</p>
        <p>Do you still want to save it as-is?</p>
      `,
      buttons: { yes: 'Save Anyway', no: 'Go Back' },
      which: 'yesno',
      returnFlag: 'buttons',
    });

    if (response !== 'Save Anyway') return;
  }

  // Step 4: Warn if filters are active and entity might not be visible
  if (entityFiltersAreActive() && !entityPassesFilter(proposedEntity)) {
    const response = await wmConfirmX({
      title: '⚠️ Entity May Not Be Visible',
      message: `
        <p>The current filter settings may <strong>hide this entity</strong> after saving.</p>
        <p>Continue anyway?</p>
      `,
      buttons: { yes: 'Yes', no: 'Cancel' },
      which: 'yesno',
      returnFlag: 'buttons',
    });

    if (response !== 'Yes') return;
  }

  // Step 5: Save changes
  if (stateEntityUI === 'edit') {
    if (!entitySelected) {
      wmAlert('No entity is selected to update.');
      return;
    }

    // Preserve key and replace the existing entity in the array
    proposedEntity.entityKey = entitySelected.entityKey;

    const index = entitys.findIndex(
      (p) => p.entityKey === entitySelected.entityKey
    );
    if (index !== -1) {
      entitys[index] = proposedEntity;
      entitySelected = proposedEntity;
      entitySelectedKey = proposedEntity.entityKey;
      modelSaveEligible = true;
    } else {
      wmAlert('Unable to find the selected entity in the list.');
      return;
    }
  } else if (stateEntityUI === 'new') {
    // Assign the next available entityKey
    proposedEntity.entityKey = generateNewEntityKey(entitys, 'PX', 'missing');
    entitys.push(proposedEntity);
    entitySelected = proposedEntity;
    entitySelectedKey = proposedEntity.entityKey;
  } else {
    wmAlert(`Unexpected entity UI state: ${stateEntityUI}`);
    return;
  }

  // Step 6: Reset UI state
  stateEntityUI = 'waiting';
  modelSaveEligible = true;
  sortEntitys();
  entityLockFields(true);
  entityConfigUI();
}

function entityIsValid(prod) {
  // TODO: implement real validation checks
  return true;
}

function buildEntityFromInputs() {
  const proposedEntity = new clsEntity();

  // Assign basic fields from inputs
  proposedEntity.entityKey = document
    .getElementById('inpEntityKey')
    .value.trim();
  proposedEntity.entityType = document
    .getElementById('inpEntityType')
    .value.trim();
  proposedEntity.entityMaterial = document
    .getElementById('inpEntityMaterial')
    .value.trim();
  proposedEntity.entityProvider = document
    .getElementById('inpEntitySupplier')
    .value.trim();
  proposedEntity.entityCost =
    parseFloat(document.getElementById('inpEntityCost').value) || 0;
  proposedEntity.entityLookupURL = document
    .getElementById('inpEntityLookupURL')
    .value.trim();
  proposedEntity.entityNotes = document
    .getElementById('inpEntityNotes')
    .value.trim();
  proposedEntity.entityPreferred = document
    .getElementById('inpEntityPreference')
    .value.trim();
  proposedEntity.entityIsLimited =
    document.getElementById('inpEntityIsLimited').checked;
  proposedEntity.entityLimitNumber =
    parseInt(document.getElementById('inpEntityLimitNumber').value) || null;

  // Convert length-related fields using length utilities
  const rawLength = document.getElementById('inpEntityLength').value.trim();
  const rawWidth = document.getElementById('inpEntityNomWid').value.trim();
  const rawThk = document.getElementById('inpEntityNomThk').value.trim();

  const lenObj = parseLengthFromText(rawLength);
  const widObj = parseLengthFromText(rawWidth);
  const thkObj = parseLengthFromText(rawThk);

  // Optional: insert validation here (if lenObj.errorFlag, etc.)
  proposedEntity.entityLength = convertToInches(lenObj);
  proposedEntity.nominalWidth = convertToInches(widObj);
  proposedEntity.nominalThickness = convertToInches(thkObj);

  return proposedEntity;
}

function parseLengthInput(id) {
  const raw = document.getElementById(id).value.trim();
  const result = parseLength(raw);
  return result?.totalInches ?? null; // or 0 if you prefer
}

async function entityDelete() {
  if (!entitySelected) {
    wmAlert('No entity is selected to delete.');
    return;
  }

  const entityType = entitySelected.entityType || '[unknown]';

  const confirmMsg = `
    <p>You are about to delete a Entity of Type:</p>
    <p><strong>${entityType}</strong></p>
    <p>If you're sure, click <strong>Delete</strong>. Otherwise, click Cancel.</p>
  `;

  const confirmed = await wmConfirmX({
    title: '🗑️ Confirm Entity Deletion',
    message: confirmMsg,
    buttons: { yes: 'Delete', no: 'Cancel' },
    which: 'yesno',
    returnFlag: 'buttons',
  });

  if (confirmed === 'Delete') {
    // Perform the delete
    entitys = entitys.filter(
      (prod) => prod.entityKey !== entitySelected.entityKey
    );

    entitySelected = null;
    entitySelectedKey = '';
    modelSaveEligible = true;
    clearEntityInputs();
    entityLockFields(true);
    sortEntitys();
    stateEntityUI = 'waiting';
    updateEntityTable();
    entityConfigUI();
  }
}

async function entityDeleteAll() {
  const filtersActive = entityFiltersAreActive();
  const totalCount = entitys.length;
  const filtered = entitys.filter(entityPassesFilter);
  const filteredCount = filtered.length;

  let choice;

  if (filtersActive) {
    const msg = `
      <p>You are about to delete <strong>${filteredCount}</strong> entity${
      filteredCount === 1 ? '' : 's'
    } currently visible.</p>
      <p>There are <strong>${totalCount}</strong> entitys total.</p>
      <p>Do you want to delete only the <strong>filtered</strong> entitys, <strong>all</strong> entitys, or cancel?</p>
    `;

    choice = await wmConfirmX({
      title: '🗑️ Delete Entitys',
      message: msg,
      buttons: { yes: 'Filtered', no: 'All', cancel: 'Cancel' },
      which: 'yesnocancel',
      returnFlag: 'buttons',
    });
  } else {
    choice = await wmConfirmX({
      title: '🗑️ Delete All Entitys',
      message: `<p>You are about to delete <strong>all ${totalCount}</strong> entitys.</p><p>Are you sure?</p>`,
      buttons: { yes: 'Delete', no: 'Cancel' },
      which: 'yesno',
      returnFlag: 'buttons',
    });
  }

  if (choice === 'Filtered') {
    entitys = entitys.filter((p) => !entityPassesFilter(p));
  } else if (choice === 'All' || choice === 'Delete') {
    entitys = [];
  } else {
    return; // Cancelled
  }

  entitySelected = null;
  entitySelectedKey = '';
  modelSaveEligible = true;
  sortEntitys();
  clearEntityInputs();
  entityLockFields(true);
  stateEntityUI = 'waiting';
  updateEntityTable();
  entityConfigUI();
}

function entityCancel() {
  // if we're in 'new' clear the input fields
  if (stateEntityUI === 'new') {
    clearEntityInputs();
  }
  // if a entity is selected then populate the fields
  if (entitySelected !== null) {
    populateEntityFields(entitySelected);
  }
  // the entityUI goes into waiting state, lock the input fields, and we reconfigure the UI
  entityLockFields(true);
  stateEntityUI = 'waiting';
  entityConfigUI();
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

function populateEntityFilters() {
  const types = new Set();
  const materials = new Set();
  const suppliers = new Set();

  entitys.forEach((prod) => {
    if (prod.entityType) types.add(prod.entityType);
    if (prod.entityMaterial) materials.add(prod.entityMaterial);
    if (prod.entityProvider) suppliers.add(prod.entityProvider);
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

function updateEntityTable() {
  const tbody = document.querySelector('#entityTable tbody');
  tbody.innerHTML = ''; // clear existing rows

  const typeFilter = document.getElementById('filterType').value;
  const materialFilter = document.getElementById('filterMaterial').value;
  const supplierFilter = document.getElementById('filterSupplier').value;

  entitys.forEach((prod, index) => {
    // Filter check
    if (
      (typeFilter !== 'All' && prod.entityType !== typeFilter) ||
      (materialFilter !== 'All' && prod.entityMaterial !== materialFilter) ||
      (supplierFilter !== 'All' && prod.entityProvider !== supplierFilter)
    ) {
      return;
    }

    const row = document.createElement('tr');
    row.dataset.index = index;
    row.dataset.key = prod.entityKey; // helpful for debugging or future use

    row.innerHTML = `
      <td class="prod-key">${prod.entityKey}</td>
      <td class="prod-type">${prod.entityType}</td>
      <td class="prod-material">${prod.entityMaterial}</td>
      <td class="prod-supplier">${prod.entityProvider}</td>
      <td class="prod-cost">${formatCurrency(prod.entityCost)}</td>
      <td>${reformatLength(prod.entityLength.toString(), ' ft. in. /best')}</td>
      <td class="prod-preference">${prod.entityPreferred}</td>
      <td class="prod-limited">${prod.entityIsLimited ? 'Yes' : ''}</td>
    `;

    // 👉 Use a named function for clarity and debugging
    row.addEventListener('click', () => handleEntityRowClick(prod, index));

    tbody.appendChild(row);
  });
  // finally check for the need to highlight the selected entity in the table and
  // update the status of the number of records displayed
  if (entitySelected !== null) {
    const selectedIndex = entitys.findIndex((p) => p === entitySelected);
    if (selectedIndex !== -1) {
      highlightSelectedEntityRow(selectedIndex);
    }
  }
  updateEntitysDisplayMessage();
}

function entityTableRowFROMIndex(index) {
  return document.querySelector(`#entityTable tbody tr[data-index="${index}"]`);
}

function entityTableRowFROMIndex(index) {
  return document.querySelector(`#entityTable tbody tr[data-index="${index}"]`);
}

function handleEntityRowClick(prod, index) {
  // alert('In handler function, just got new prod and index = ' + index);

  populateEntityFields(prod);
  // alert('still in handler... just got back from populateEntityFields');
  highlightSelectedEntityRow(index);

  // Set global state
  entitySelected = prod;
  entitySelectedKey = prod.entityKey;
  // configure the screen
  entityConfigUI();
  // Scroll so the top of the page (or a specific container) is visible
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // console.log(`Row ${index} clicked. Selected Key: ${entitySelectedKey}`);
}

function highlightSelectedEntityRow(index) {
  // Remove highlight from all rows
  document.querySelectorAll('#entityTable tbody tr').forEach((row) => {
    row.classList.remove('selected-row');
    row.style.backgroundColor = ''; // clear any inline style
  });

  const selectedRow = entityTableRowFROMIndex(index);

  if (selectedRow) {
    // alert('ready to color selected row in highlightSelectedEntityRow');
    // Fallback to inline style instead of relying on CSS class
    selectedRow.style.backgroundColor = '#ffffcc';
    console.log('✔️ Background color set directly');
  }
}

function populateEntityFields(prod) {
  document.getElementById('inpEntityKey').value = prod.entityKey || '';
  document.getElementById('inpEntityType').value = prod.entityType || '';

  // calling sequence
  // function reformatLength(inputString, formatSpec = 'SQ DQ /best')
  // HTML
  // <label for="inpEntityNomThk">Nominal Thickness</label>
  // <input id="inpEntityNomThk" type="text" style="width: 75px" />
  //document.getElementById('inpEntityNomThk').value = prod.nominalThickness || '';
  // document.getElementById('inpEntityNomThk').value = prod.nominalThickness
  //   ? reformatLength(prod.nominalThickness, 'SQ DQ /best')
  //   : '';
  document.getElementById('inpEntityNomThk').value =
    prod.nominalThickness != null
      ? reformatLength(String(prod.nominalThickness), 'ft in /best')
      : '';

  //document.getElementById('inpEntityNomWid').value = prod.nominalWidth || '';
  document.getElementById('inpEntityNomWid').value =
    prod.nominalWidth != null
      ? reformatLength(String(prod.nominalWidth), 'ft in /best')
      : '';

  // document.getElementById('inpEntityLength').value = prod.entityLength || '';
  document.getElementById('inpEntityLength').value =
    prod.entityLength != null
      ? reformatLength(String(prod.entityLength), 'ft in /best')
      : '';

  document.getElementById('inpEntityMaterial').value =
    prod.entityMaterial || '';
  document.getElementById('inpEntitySupplier').value =
    prod.entityProvider || '';
  document.getElementById('inpEntityCost').value =
    prod.entityCost.toFixed(2) || '';
  document.getElementById('inpEntityPreference').value =
    prod.entityPreferred || '';
  document.getElementById('inpEntityLookupURL').value =
    prod.entityLookupURL || '';
  document.getElementById('inpEntityNotes').value = prod.entityNotes || '';

  // New fields
  document.getElementById('inpEntityIsLimited').checked =
    !!prod.entityIsLimited;
  document.getElementById('inpEntityLimitNumber').value =
    prod.entityLimitNumber || '';
}

function entityTableEnabled(enabled) {
  // Enable/disable filter dropdowns
  document.querySelectorAll('#entityFilters select').forEach((el) => {
    el.disabled = !enabled;
  });

  // Enable/disable table interaction and style
  const table = document.getElementById('entityTable');
  if (enabled) {
    table.classList.remove('table-disabled');
  } else {
    table.classList.add('table-disabled');
  }
}

function updateEntitysDisplayMessage() {
  const msgEl = document.getElementById('entitysDisplayedMsg');
  const tableBody = document.querySelector('#entityTable tbody');
  if (!msgEl || !tableBody) return;

  const visibleCount = tableBody.rows.length;
  const totalCount = entitys.length;

  if (totalCount === 0) {
    msgEl.textContent = 'No entitys available.';
  } else if (visibleCount === totalCount) {
    msgEl.textContent = `Showing all ${totalCount} entitys.`;
  } else {
    msgEl.textContent = `Showing ${visibleCount} of ${totalCount} entitys.`;
  }
}
function entityLockFields(lock) {
  const fields = [
    'inpEntityKey',
    'inpEntityName',
    'inpEntityType',
    'inpEntityMaterial',
    'inpEntitySupplier',
    'inpEntityIsLimited',
    'inpEntityLimitNumber',
    'inpEntityLength',
    'inpEntityNomThk',
    'inpEntityNomWid',
    'inpEntityNominalThk',
    'inpEntityNominalWid',
    'inpEntityCost',
    'inpEntityPreference',
    'inpEntityNotes',
    'inpEntityLookupURL',
  ];

  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;

    // Always keep entity key field locked
    if (id === 'inpEntityKey') {
      el.disabled = true;
    } else {
      el.disabled = lock;
    }
  });

  // Handle Lookup button logic
  const lookupBtn = document.getElementById('btnEntityLookup');
  if (lookupBtn) {
    // Enable unless we're in 'waiting' AND no entity is selected
    const shouldDisable = stateEntityUI === 'waiting' && entitySelected == null;

    lookupBtn.disabled = shouldDisable;
  }
}

function entityLockFilters(lock) {
  const filterIDs = ['filterType', 'filterMaterial', 'filterSupplier'];

  filterIDs.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.disabled = lock;
  });
}

function handleEntityLookup() {
  const urlInput = document.getElementById('inpEntityLookupURL');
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

function resetEntityFiltersAndSelection() {
  entitySelected = null;
  entitySelectedKey = '';
  updateEntityTable();
}

function handleEntityFilterChange() {
  if (ignoreEntityFilterEvents) {
    alert('ignored filter event');
    return;
  }
  resetEntityFiltersAndSelection(); // Clears selection and table
  //alert('performed filter event');
}

function clearEntityInputs() {
  document.getElementById('inpEntityKey').value = '';
  document.getElementById('inpEntityType').value = '';
  document.getElementById('inpEntityMaterial').value = '';
  document.getElementById('inpEntitySupplier').value = '';
  document.getElementById('inpEntityLength').value = '';
  document.getElementById('inpEntityNomWid').value = '';
  document.getElementById('inpEntityNomThk').value = '';
  document.getElementById('inpEntityCost').value = '';
  document.getElementById('inpEntityLookupURL').value = '';
  document.getElementById('inpEntityNotes').value = '';
  document.getElementById('inpEntityPreference').value = '';
  document.getElementById('inpEntityIsLimited').checked = false;
  document.getElementById('inpEntityLimitNumber').value = '';
}

function sortEntitys() {
  entitys.sort(compareEntitys);
}

function compareEntitys(a, b) {
  const thkA = Number(a.nominalThickness);
  const thkB = Number(b.nominalThickness);
  if (thkA !== thkB) return thkA - thkB;

  const widA = Number(a.nominalWidth);
  const widB = Number(b.nominalWidth);
  if (widA !== widB) return widA - widB;

  const lenA = Number(a.entityLength);
  const lenB = Number(b.entityLength);
  if (lenA !== lenB) return lenA - lenB;

  const matA = normalizeText(a.entityMaterial);
  const matB = normalizeText(b.entityMaterial);
  if (matA !== matB) return matA.localeCompare(matB);

  const provA = normalizeText(a.entityProvider);
  const provB = normalizeText(b.entityProvider);
  return provA.localeCompare(provB);
}

function handleEntityLookup() {
  let url = '';

  if (stateEntityUI === 'edit' || stateEntityUI === 'new') {
    url = document.getElementById('inpEntityLookupURL').value;
  } else if (stateEntityUI === 'waiting' && entitySelected) {
    url = entitySelected.entityLookupURL || '';
  }

  if (!url || url.trim().length === 0) {
    url = 'https://www.google.com';
  }

  window.open(url, '_blank');
}

function entityCopy() {
  entityCopied = buildEntityFromInputs();
}

function entityPaste() {
  // pastes the content in entityCopied object into the input fields
  //
  if (!entityCopied) {
    wmAlert('Nothing has been copied yet.');
    return;
  }

  if (stateEntityUI !== 'edit' && stateEntityUI !== 'new') {
    wmAlert('Paste is only available while adding or editing a entity.');
    return;
  }

  // Skip the key field

  if (document.getElementById('inpEntityType').value === '') {
    document.getElementById('inpEntityType').value =
      entityCopied.entityType || '';
  }

  if (document.getElementById('inpEntityMaterial').value === '') {
    document.getElementById('inpEntityMaterial').value =
      entityCopied.entityMaterial || '';
  }

  if (document.getElementById('inpEntitySupplier').value === '') {
    document.getElementById('inpEntitySupplier').value =
      entityCopied.entityProvider || '';
  }
  // special handling with length function
  if (document.getElementById('inpEntityLength').value === '') {
    document.getElementById('inpEntityLength').value =
      reformatLength(String(entityCopied.entityLength), 'ft in /best') || '';
  }

  // special handling with length function
  if (document.getElementById('inpEntityNomWid').value === '') {
    document.getElementById('inpEntityNomWid').value =
      reformatLength(String(entityCopied.nominalWidth), 'ft in /best') || '';
  }

  // special handling with length function
  if (document.getElementById('inpEntityNomThk').value === '') {
    document.getElementById('inpEntityNomThk').value =
      reformatLength(String(entityCopied.nominalThickness), 'ft in /best') ||
      '';
  }

  if (document.getElementById('inpEntityCost').value === '') {
    document.getElementById('inpEntityCost').value =
      entityCopied.entityCost || '';
  }

  if (document.getElementById('inpEntityLookupURL').value === '') {
    document.getElementById('inpEntityLookupURL').value =
      entityCopied.entityLookupURL || '';
  }

  if (document.getElementById('inpEntityNotes').value === '') {
    document.getElementById('inpEntityNotes').value =
      entityCopied.entityNotes || '';
  }

  if (document.getElementById('inpEntityPreference').value === '') {
    document.getElementById('inpEntityPreference').value =
      entityCopied.entityPreferred || '';
  }

  // Special case: checkbox
  const check = document.getElementById('inpEntityIsLimited');
  if (check && !check.checked && entityCopied.entityIsLimited === true) {
    check.checked = true;
  }

  // Special case: limit number
  const limitInput = document.getElementById('inpEntityLimitNumber');
  if (limitInput && limitInput.value === '') {
    limitInput.value = entityCopied.entityLimitNumber || '';
  }
}
