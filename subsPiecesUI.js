function pieceConfigUI() {
  numberPieces = pieces.length;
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
      btnManager.hideGroup('productFileActions');
      //
      //
      if (statePieceUI === 'new') {
        /*******/
        /* new */
        /*******/
        //
        // Unlock the piece input fields
        pieceLockFields(false);
        //
        // Lock the filters during new and edit
        pieceLockFilters(true);

        //
        // Navigation buttons, Piece file action buttons and Model Save/Cancel buttons are hidden and disabled
        btnManager.showGroup('modelNavButtons');
        btnManager.showGroup('pieceFileActions');
        btnManager.showGroup('modelSaveCancel');
        btnManager.disableGroup('modelNavButtons');
        btnManager.disableGroup('pieceFileActions');
        btnManager.disableGroup('modelSaveCancel');
        //
        // piece buttons for OK and Cancel shown and enabled
        btnManager.showGroup('pieceOKCancel');
        //
        // piece button for New, Edit, Delete, and Delete All are hidden and disabled
        btnManager.hideGroup('pieceActions');
        //
        // the piece table and filters should be disabled
        pieceTableEnabled(false);
        //
        // show the copy button
        btnManager.buttonON('btnPieceCopy');
        // only show the paste button if there's something in pieceCopied
        if (pieceCopied !== null) {
          btnManager.buttonON('btnPiecePaste');
        } else {
          btnManager.buttonOFF('btnPiecePaste');
        }
        //
        //
      } else if (statePieceUI === 'edit') {
        /********/
        /* edit */
        /********/
        //
        // Unlock the piece input fields
        pieceLockFields(false);
        //
        // Lock the filters during new and edit
        pieceLockFilters(true);
        //
        // Navigation buttons, Piece file action buttons and Model Save/Cancel buttons are hidden and disabled
        btnManager.showGroup('modelNavButtons');
        btnManager.showGroup('pieceFileActions');
        btnManager.showGroup('modelSaveCancel');
        btnManager.disableGroup('modelNavButtons');
        btnManager.disableGroup('pieceFileActions');
        btnManager.disableGroup('modelSaveCancel');
        //
        // piece buttons for OK and Cancel shown and enabled
        btnManager.showGroup('pieceOKCancel');
        //
        // piece button for New, Edit, Delete, and Delete All are hidden and disabled
        btnManager.hideGroup('pieceActions');
        //
        // the piece table and filters should be disabled
        pieceTableEnabled(false);
        //
        // show the copy button
        btnManager.buttonON('btnPieceCopy');
        // only show the paste button if there's something in pieceCopied
        if (pieceCopied !== null) {
          btnManager.buttonON('btnPiecePaste');
        } else {
          btnManager.buttonOFF('btnPiecePaste');
        }
        //
        //
      } else if (statePieceUI === 'delete') {
        /**********/
        /* delete */
        /**********/
        //
        // placeholder for delete logic (if needed)
        //
      } else if (statePieceUI === 'waiting') {
        /***********/
        /* waiting */
        /***********/
        //alert('in pieceConfigUI with statePieceUI = waiting');
        //
        // Lock the piece input fields
        pieceLockFields(true);
        //
        // unloock the filters while waiting
        pieceLockFilters(false);

        // Navigation buttons, Piece file action buttons and Model Save/Cancel buttons are shown and enabled
        btnManager.showGroup('modelNavButtons');
        btnManager.showGroup('pieceFileActions');
        btnManager.enableGroup('modelNavButtons');
        btnManager.enableGroup('pieceFileActions');
        // Save enabement depends on whether or not
        btnManager.showGroup('modelSaveCancel');
        btnManager.enableGroup('modelSaveCancel');
        if (modelSaveEligible === true) {
          btnManager.enableButton('btnSaveModel');
        } else {
          btnManager.disableButton('btnSaveModel');
        }
        //
        // piece buttons for OK and Cancel hidden and disabled
        btnManager.hideGroup('pieceOKCancel');
        //
        // piece button for New, Edit, Delete, and Delete All are shown and enabled
        btnManager.showGroup('pieceActions');
        //
        // Edit and Delete depend on selection
        if (pieceSelected === null) {
          btnManager.buttonOFF('btnPieceEdit');
          btnManager.buttonOFF('btnPieceDelete');
        } else {
          btnManager.buttonON('btnPieceEdit');
          btnManager.buttonON('btnPieceDelete');
        }
        //
        // Delete All depends on piece count only
        if (numberPieces === 0) {
          btnManager.buttonOFF('btnPieceDeleteAll');
        } else {
          btnManager.buttonON('btnPieceDeleteAll');
        }
        // the copy button should only be shown if a piece is selected
        if (pieceSelected === null) {
          btnManager.buttonOFF('btnPieceCopy');
        } else {
          btnManager.buttonON('btnPieceCopy');
        }
        // the paste button should always be off while waiting
        btnManager.buttonOFF('btnPiecePaste');
        //
        //
        // the piece table and filters should be enabled
        pieceTableEnabled(true);
        //
        // if 'waiting' update the table and filters
        ignorePieceFilterEvents = true;
        populatePieceFilters(); // causes the filter event to fire
        ignorePieceFilterEvents = false;

        updatePieceTable();
        //
      }
      //
      // if control reaches here there was an invalid statePieceUI
      else {
        wmAlert(
          'invalid statePieceUI of ' + statePieceUI + ' in pieceConfigUI'
        );
        //
      }

      break; // end switch on usePurpose

    default:
      //
      wmAlert('invalid value of usePurpose in pieceConfigUI of ' + usePurpose);
    //
  }
}

function pieceNew() {
  // clear and unlock the piece input fields
  clearPieceInputs();
  pieceLockFields(false);
  // put the pieceUI into a state of new and reconfigure the UI
  statePieceUI = 'new';
  pieceConfigUI();
}

function pieceEdit() {
  // unlock the piece input fields
  pieceLockFields(false);
  // put the pieceUI into a state of edit and reconfigure the UI
  statePieceUI = 'edit';
  pieceConfigUI();
}

async function pieceOK() {
  // Step 1: Build a proposed piece object from inputs
  const proposedPiece = buildPieceFromInputs(); // returns a standalone object

  // Step 2: Validate the piece
  if (!pieceIsValid(proposedPiece)) {
    return; // Validation failed; error was shown inside pieceIsValid
  }

  // Step 3: Check for duplicates (with optional override)
  const excludeKey = statePieceUI === 'edit' ? pieceSelected?.key : null;
  if (isDuplicatePieceRecord(proposedPiece, pieces, excludeKey)) {
    const response = await wmConfirmX({
      title: '⚠️ Duplicate Piece Detected',
      message: `
        <p>This piece <strong>duplicates an existing record</strong>.</p>
        <p>Do you still want to save it as-is?</p>
      `,
      buttons: { yes: 'Save Anyway', no: 'Go Back' },
      which: 'yesno',
      returnFlag: 'buttons',
    });

    if (response !== 'Save Anyway') return;
  }

  // Step 4: Warn if filters are active and piece might not be visible
  if (pieceFiltersAreActive() && !piecePassesFilter(proposedPiece)) {
    const response = await wmConfirmX({
      title: '⚠️ Piece May Not Be Visible',
      message: `
        <p>The current filter settings may <strong>hide this piece</strong> after saving.</p>
        <p>Continue anyway?</p>
      `,
      buttons: { yes: 'Yes', no: 'Cancel' },
      which: 'yesno',
      returnFlag: 'buttons',
    });

    if (response !== 'Yes') return;
  }

  // Step 5: Save changes
  if (statePieceUI === 'edit') {
    if (!pieceSelected) {
      wmAlert('No piece is selected to update.');
      return;
    }

    // Preserve key and replace the existing piece in the array
    proposedPiece.key = pieceSelected.key;

    const index = pieces.findIndex((p) => p.key === pieceSelected.key);
    if (index !== -1) {
      pieces[index] = proposedPiece;
      pieceSelected = proposedPiece;
      pieceSelectedKey = proposedPiece.key;
      modelSaveEligible = true;
    } else {
      wmAlert('Unable to find the selected piece in the list.');
      return;
    }
  } else if (statePieceUI === 'new') {
    // Assign the next available key
    proposedPiece.key = generateNewPieceKey(pieces, 'PI', 'missing');
    pieces.push(proposedPiece);
    pieceSelected = proposedPiece;
    pieceSelectedKey = proposedPiece.key;
  } else {
    wmAlert(`Unexpected piece UI state: ${statePieceUI}`);
    return;
  }

  // Step 6: Reset UI state
  statePieceUI = 'waiting';
  piecesProvisionable();
  modelSaveEligible = true;
  sortPieces();
  pieceLockFields(true);
  pieceConfigUI();
}

function pieceIsValid(prod) {
  // TODO: implement real validation checks
  return true;
}

function buildPieceFromInputs() {
  const proposedPiece = new clsPiece();

  // Assign basic fields from inputs
  proposedPiece.key = document.getElementById('inpPieceKey').value.trim();

  proposedPiece.pieceType = document
    .getElementById('inpPieceType')
    .value.trim();

  proposedPiece.pieceMaterial = document
    .getElementById('inpPieceMaterial')
    .value.trim();

  const rawNumReq = document
    .getElementById('inpPieceNumberRequired')
    .value.trim();
  proposedPiece.pieceNumberRequired = Number.parseInt(rawNumReq || '0', 10);

  proposedPiece.pieceName = document
    .getElementById('inpPieceName')
    .value.trim();

  proposedPiece.pieceNotes = document
    .getElementById('inpPieceNotes')
    .value.trim();

  // Convert length-related fields using length utilities
  const rawLength = document.getElementById('inpPieceLength').value.trim();
  const rawWidth = document.getElementById('inpPieceNomWid').value.trim();
  const rawThk = document.getElementById('inpPieceNomThk').value.trim();

  const lenObj = parseLengthFromText(rawLength);
  const widObj = parseLengthFromText(rawWidth);
  const thkObj = parseLengthFromText(rawThk);

  // Optional: insert validation here (if lenObj.errorFlag, etc.)
  proposedPiece.pieceLength = convertToInches(lenObj);
  proposedPiece.nominalWidth = convertToInches(widObj);
  proposedPiece.nominalThickness = convertToInches(thkObj);

  return proposedPiece;
}

async function pieceDelete() {
  if (!pieceSelected) {
    wmAlert('No piece is selected to delete.');
    return;
  }

  const pieceType = pieceSelected.pieceType || '[unknown]';

  const confirmMsg = `
    <p>You are about to delete a Piece of Type:</p>
    <p><strong>${pieceType}</strong></p>
    <p>If you're sure, click <strong>Delete</strong>. Otherwise, click Cancel.</p>
  `;

  const confirmed = await wmConfirmX({
    title: '🗑️ Confirm Piece Deletion',
    message: confirmMsg,
    buttons: { yes: 'Delete', no: 'Cancel' },
    which: 'yesno',
    returnFlag: 'buttons',
  });

  if (confirmed === 'Delete') {
    // Perform the delete
    pieces = pieces.filter((piece) => piece.key !== pieceSelected.key);

    pieceSelected = null;
    pieceSelectedKey = '';
    modelSaveEligible = true;
    clearPieceInputs();
    pieceLockFields(true);
    sortPieces();
    statePieceUI = 'waiting';
    piecesProvisionable();
    updatePieceTable();
    pieceConfigUI();
  }
}

async function pieceDeleteAll() {
  const filtersActive = pieceFiltersAreActive();
  const totalCount = pieces.length;
  const filtered = pieces.filter(piecePassesFilter);
  const filteredCount = filtered.length;

  let choice;

  if (filtersActive) {
    const msg = `
      <p>You are about to delete <strong>${filteredCount}</strong> piece${
      filteredCount === 1 ? '' : 's'
    } currently visible.</p>
      <p>There are <strong>${totalCount}</strong> pieces total.</p>
      <p>Do you want to delete only the <strong>filtered</strong> pieces, <strong>all</strong> pieces, or cancel?</p>
    `;

    choice = await wmConfirmX({
      title: '🗑️ Delete Pieces',
      message: msg,
      buttons: { yes: 'Filtered', no: 'All', cancel: 'Cancel' },
      which: 'yesnocancel',
      returnFlag: 'buttons',
    });
  } else {
    choice = await wmConfirmX({
      title: '🗑️ Delete All Pieces',
      message: `<p>You are about to delete <strong>all ${totalCount}</strong> pieces.</p><p>Are you sure?</p>`,
      buttons: { yes: 'Delete', no: 'Cancel' },
      which: 'yesno',
      returnFlag: 'buttons',
    });
  }

  if (choice === 'Filtered') {
    pieces = pieces.filter((p) => !piecePassesFilter(p));
  } else if (choice === 'All' || choice === 'Delete') {
    pieces = [];
  } else {
    return; // Cancelled
  }

  pieceSelected = null;
  pieceSelectedKey = '';
  modelSaveEligible = true;
  sortPieces();
  clearPieceInputs();
  pieceLockFields(true);
  statePieceUI = 'waiting';
  piecesProvisionable();
  updatePieceTable();
  pieceConfigUI();
}

function pieceCancel() {
  // if we're in 'new' clear the input fields
  if (statePieceUI === 'new') {
    clearPieceInputs();
  }
  // if a piece is selected then populate the fields
  if (pieceSelected !== null) {
    populatePieceFields(pieceSelected);
  }
  // the pieceUI goes into waiting state, lock the input fields, and we reconfigure the UI
  pieceLockFields(true);
  statePieceUI = 'waiting';
  pieceConfigUI();
}

function populatePieceFilters() {
  const types = new Set();
  const materials = new Set();

  pieces.forEach((piece) => {
    if (piece.pieceType) types.add(piece.pieceType);
    if (piece.pieceMaterial) materials.add(piece.pieceMaterial);
  });

  fillSelect('filterPieceType', types);
  fillSelect('filterPieceMaterial', materials);
}

function updatePieceTable() {
  const tbody = document.querySelector('#pieceTable tbody');
  tbody.innerHTML = '';

  const typeFilter = document.getElementById('filterPieceType').value;
  const materialFilter = document.getElementById('filterPieceMaterial').value;

  pieces.forEach((piece, index) => {
    if (
      (typeFilter !== 'All' && piece.pieceType !== typeFilter) ||
      (materialFilter !== 'All' && piece.pieceMaterial !== materialFilter)
    )
      return;

    const row = document.createElement('tr');
    row.dataset.index = index;
    row.dataset.key = piece.key;

    row.innerHTML = `
      <td class="piece-key">${piece.key ?? ''}</td>
      <td class="piece-type">${piece.pieceType ?? ''}</td>
      <td class="piece-name">${piece.pieceName ?? ''}</td>
      <td class="piece-required">${piece.pieceNumberRequired ?? 0}</td>
      <td class="piece-length">
        ${reformatLength(String(piece.pieceLength ?? 0), 'ft in /best')}
      </td>
      <td class="piece-material">${piece.pieceMaterial ?? ''}</td>
      <td class="piece-ok">
        ${piece.pieceIsMatchable ? '✔︎' : '✖'}
      </td>
    `;

    row.addEventListener('click', () => handlePieceRowClick(piece, index));
    tbody.appendChild(row);
  });

  if (pieceSelected !== null) {
    const selectedIndex = pieces.findIndex((p) => p === pieceSelected);
    if (selectedIndex !== -1) highlightSelectedPieceRow(selectedIndex);
  }

  updatePiecesDisplayMessage();
}

function pieceTableRowFROMIndex(index) {
  return document.querySelector(`#pieceTable tbody tr[data-index="${index}"]`);
}

function handlePieceRowClick(piece, index) {
  // alert('In handler function, just got new piece and index = ' + index);

  populatePieceFields(piece);
  // alert('still in handler... just got back from populatePieceFields');
  highlightSelectedPieceRow(index);

  // Set global state
  pieceSelected = piece;
  pieceSelectedKey = piece.key;
  // configure the screen
  pieceConfigUI();
  // Scroll so the top of the page (or a specific container) is visible
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // console.log(`Row ${index} clicked. Selected Piece Key: ${pieceSelectedKey}`);
}

function highlightSelectedPieceRow(index) {
  // Remove highlight from all rows
  document.querySelectorAll('#pieceTable tbody tr').forEach((row) => {
    row.classList.remove('selected-row');
    row.style.backgroundColor = ''; // clear any inline style
  });

  const selectedRow = pieceTableRowFROMIndex(index);

  if (selectedRow) {
    // alert('ready to color selected row in highlightSelectedPieceRow');
    // Fallback to inline style instead of relying on CSS class
    selectedRow.style.backgroundColor = '#ffffcc';
    console.log('✔️ Background color set directly');
  }
}

function populatePieceFields(piece) {
  // Key
  var el = document.getElementById('inpPieceKey');
  if (el) el.value = piece && piece.key != null ? String(piece.key) : '';

  // Name
  el = document.getElementById('inpPieceName');
  if (el) el.value = piece && piece.pieceName ? piece.pieceName : '';

  // Type (your logical type like 'stile', 'rail', etc.)
  el = document.getElementById('inpPieceType');
  if (el) el.value = piece && piece.pieceType ? piece.pieceType : '';

  // Material
  el = document.getElementById('inpPieceMaterial');
  if (el) el.value = piece && piece.pieceMaterial ? piece.pieceMaterial : '';

  // # Required  (matches your input ID used elsewhere)
  el = document.getElementById('inpPieceNumberRequired');
  if (el) {
    if (piece && piece.pieceNumberRequired != null) {
      el.value = String(piece.pieceNumberRequired);
    } else {
      el.value = '';
    }
  }

  // Nominal Thickness
  el = document.getElementById('inpPieceNomThk');
  if (el) {
    if (piece && piece.nominalThickness != null) {
      el.value = reformatLength(String(piece.nominalThickness), 'ft in /best');
    } else {
      el.value = '';
    }
  }

  // Nominal Width
  el = document.getElementById('inpPieceNomWid');
  if (el) {
    if (piece && piece.nominalWidth != null) {
      el.value = reformatLength(String(piece.nominalWidth), 'ft in /best');
    } else {
      el.value = '';
    }
  }

  // Length
  el = document.getElementById('inpPieceLength');
  if (el) {
    if (piece && piece.pieceLength != null) {
      el.value = reformatLength(String(piece.pieceLength), 'ft in /best');
    } else {
      el.value = '';
    }
  }

  // Notes
  el = document.getElementById('inpPieceNotes');
  if (el) el.value = piece && piece.pieceNotes ? piece.pieceNotes : '';
}

function updatePiecesDisplayMessage() {
  const msgEl = document.getElementById('piecesDisplayedMsg');
  const tableBody = document.querySelector('#pieceTable tbody');
  if (!msgEl || !tableBody) return;

  const visibleCount = tableBody.rows.length;
  const totalCount = pieces.length;

  if (totalCount === 0) {
    msgEl.textContent = 'No pieces available.';
  } else if (visibleCount === totalCount) {
    msgEl.textContent = `Showing all ${totalCount} pieces.`;
  } else {
    msgEl.textContent = `Showing ${visibleCount} of ${totalCount} pieces.`;
  }
}

function pieceLockFields(lock) {
  const fields = [
    'inpPieceKey', // always locked
    'inpPieceName',
    'inpPieceMaterial',
    'inpPieceNumberRequired',
    'inpPieceType',
    'inpPieceNomThk',
    'inpPieceNomWid',
    'inpPieceLength',
    'inpPieceNotes',
  ];

  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;

    if (id === 'inpPieceKey') {
      el.disabled = true;
    } else {
      el.disabled = !!lock;
    }
  });
}

function pieceLockFilters(lock) {
  const filterIDs = ['filterPieceType', 'filterPieceMaterial'];

  filterIDs.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.disabled = lock;
  });
}

function resetPieceFiltersAndSelection() {
  pieceSelected = null;
  pieceSelectedKey = '';
  updatePieceTable();
}

function handlePieceFilterChange() {
  // ignorePieceFilterEvents is set true during programmatic filter changes
  // to prevent unwanted table refreshes
  if (ignorePieceFilterEvents) {
    // alert('ignored filter event'); // debug only
    return;
  }
  resetPieceFiltersAndSelection(); // clears selection and refreshes table
}

function clearPieceInputs() {
  document.getElementById('inpPieceKey').value = '';
  document.getElementById('inpPieceType').value = '';
  document.getElementById('inpPieceMaterial').value = '';
  document.getElementById('inpPieceName').value = '';
  document.getElementById('inpPieceLength').value = '';
  document.getElementById('inpPieceNomWid').value = '';
  document.getElementById('inpPieceNomThk').value = '';
  document.getElementById('inpPieceNotes').value = '';
  document.getElementById('inpPieceNumberRequired').value = '';
}

function sortPieces() {
  pieces.sort(comparePieces);
}

function numOrInf(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : Infinity; // missing values sink to bottom
}

function comparePieces(a, b) {
  // Thickness, Width, Length (ascending)
  const thk = numOrInf(a.nominalThickness) - numOrInf(b.nominalThickness);
  if (thk) return thk;

  const wid = numOrInf(a.nominalWidth) - numOrInf(b.nominalWidth);
  if (wid) return wid;

  const len = numOrInf(a.pieceLength) - numOrInf(b.pieceLength);
  if (len) return len;

  // Material (alpha)
  const matA = normalizeText(a.pieceMaterial || '');
  const matB = normalizeText(b.pieceMaterial || '');
  const mat = matA.localeCompare(matB);
  if (mat) return mat;

  // Optional: name, then key as final tiebreakers
  const name = (a.pieceName || '').localeCompare(b.pieceName || '');
  if (name) return name;

  return (a.key || '').localeCompare(b.key || '');
}

function pieceCopy() {
  pieceCopied = { ...buildPieceFromInputs() };
}

function piecePaste() {
  if (!pieceCopied) {
    wmAlert('Nothing has been copied yet.');
    return;
  }

  if (statePieceUI !== 'edit' && statePieceUI !== 'new') {
    wmAlert('Paste is only available while adding or editing a piece.');
    return;
  }

  // Skip the key field

  if (document.getElementById('inpPieceType').value === '') {
    document.getElementById('inpPieceType').value = pieceCopied.pieceType || '';
  }

  if (document.getElementById('inpPieceNumberRequired').value === '') {
    document.getElementById('inpPieceNumberRequired').value =
      pieceCopied.pieceNumberRequired || '';
  }

  if (document.getElementById('inpPieceMaterial').value === '') {
    document.getElementById('inpPieceMaterial').value =
      pieceCopied.pieceMaterial || '';
  }

  if (document.getElementById('inpPieceName').value === '') {
    document.getElementById('inpPieceName').value = pieceCopied.pieceName || '';
  }

  if (document.getElementById('inpPieceLength').value === '') {
    document.getElementById('inpPieceLength').value =
      reformatLength(String(pieceCopied.pieceLength), 'ft in /best') || '';
  }

  if (document.getElementById('inpPieceNomWid').value === '') {
    document.getElementById('inpPieceNomWid').value =
      reformatLength(String(pieceCopied.nominalWidth), 'ft in /best') || '';
  }

  if (document.getElementById('inpPieceNomThk').value === '') {
    document.getElementById('inpPieceNomThk').value =
      reformatLength(String(pieceCopied.nominalThickness), 'ft in /best') || '';
  }

  if (document.getElementById('inpPieceNotes').value === '') {
    document.getElementById('inpPieceNotes').value =
      pieceCopied.pieceNotes || ''; // ✅ fixed
  }
}

function pieceTableEnabled(enabled) {
  // Enable/disable filter dropdowns
  document.querySelectorAll('#pieceFilters select').forEach((el) => {
    el.disabled = !enabled;
  });

  // Enable/disable table interaction and style
  const table = document.getElementById('pieceTable');
  if (!table) return;

  if (enabled) {
    table.classList.remove('table-disabled');
  } else {
    table.classList.add('table-disabled');
  }
}

function piecesProvisionable() {
  const usableCutoff = Number.isFinite(Number(cutoff)) ? Number(cutoff) : 0.25;

  if (pieces.length === 0 || products.length === 0) {
    return;
  }

  // what if there are no product preferences selected - then everything is ok.
  let noProductPreferences = false;
  if (
    !productPreferences.preferred &&
    !productPreferences.neutral &&
    !productPreferences.avoid &&
    !productPreferences.exclude
  ) {
    noProductPreferences = true;
  }

  for (let iPiece = 0; iPiece < pieces.length; iPiece++) {
    const piece = pieces[iPiece];

    const pW = Number(piece.nominalWidth);
    const pT = Number(piece.nominalThickness);
    const pL = Number(piece.pieceLength);
    const pMat = normalizeText(piece.pieceMaterial);

    piece.pieceIsMatchable = false; // default before inner loop

    for (let i = 0; i < products.length; i++) {
      const prod = products[i];
      const pref = (
        prod.productPreference ||
        prod.productPreferred ||
        ''
      ).toLowerCase();

      let productPreferenceOK = false;
      if (productPreferences.preferred === true && pref === 'preferred') {
        productPreferenceOK = true;
      }
      if (
        productPreferences.neutral === true &&
        (pref === 'neutral' || pref === '')
      ) {
        productPreferenceOK = true;
      }
      if (productPreferences.avoid === true && pref === 'avoid') {
        productPreferenceOK = true;
      }
      if (productPreferences.exclude === true && pref === 'exclude') {
        productPreferenceOK = true;
      }

      if (
        (productPreferenceOK === true || noProductPreferences === true) &&
        Number(prod.nominalWidth) === pW &&
        Number(prod.nominalThickness) === pT &&
        normalizeText(prod.productMaterial) === pMat &&
        Number(prod.productLength) - usableCutoff >= pL
      ) {
        piece.pieceIsMatchable = true;
        break; // stop checking more products for this piece
      }
    }
  }
}
