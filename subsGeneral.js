const btnManager = (() => {
  // =====================================================================
  // btnManager
  // ---------------------------------------------------------------------
  // A utility module that registers and manages all buttons in the app.
  // - Tracks each button's default display style
  // - Provides safe methods to show/hide or enable/disable buttons or groups
  // - Ensures consistent display behavior (e.g., flex vs inline-block)
  // - Groups can be declared using btnManager.addGroup()
  //
  // Should be called at startup using:
  //     btnManager.initializeButtonCache()
  //
  // Example usage:
  //     btnManager.buttonON('btnSaveModel');
  //     btnManager.disableGroup('modelSaveCancel');
  //
  // This file is a good home because the logic is general-purpose
  // and used across multiple WoodMiser sections.
  // =====================================================================
  const displayCache = new Map();
  const buttonGroups = new Map();

  // 🧠 Get true default display for a button
  function getDefaultDisplay(el) {
    const temp = el.cloneNode(true);
    temp.style.display = '';
    temp.style.visibility = 'hidden';
    temp.style.position = 'absolute';
    temp.style.top = '-9999px';
    document.body.appendChild(temp);
    const computed = window.getComputedStyle(temp).display;
    document.body.removeChild(temp);
    return computed === 'none' ? 'inline-block' : computed;
  }

  // 🔁 Called at startup to remember display values
  function initializeButtonCache() {
    const allButtons = document.querySelectorAll('button[id]');
    allButtons.forEach((btn) => {
      const display = getDefaultDisplay(btn);
      displayCache.set(btn.id, display);
    });
  }

  // ➕ Register a new button dynamically
  function registerButton(btnElement) {
    if (btnElement && btnElement.tagName === 'BUTTON' && btnElement.id) {
      const display = getDefaultDisplay(btnElement);
      displayCache.set(btnElement.id, display);
    }
  }

  // ✅ Show a button based on cached value
  function buttonON(id) {
    const btn = document.getElementById(id);
    if (!btn) return;
    const display = displayCache.get(id) || 'inline-block';
    btn.style.display = display;
  }

  // 🚫 Hide a button
  function buttonOFF(id) {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.style.display = 'none';
  }

  // 🧯 Disable a button
  function disableButton(id) {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = true;
  }

  // 🚀 Enable a button
  function enableButton(id) {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = false;
  }

  // 📦 Group registration
  function addGroup(groupName, idArray) {
    buttonGroups.set(groupName, idArray);
  }

  // ✅ Show all buttons in a group
  function showGroup(groupName) {
    const ids = buttonGroups.get(groupName) || [];
    ids.forEach(buttonON);
  }

  // 🚫 Hide all buttons in a group
  function hideGroup(groupName) {
    const ids = buttonGroups.get(groupName) || [];
    ids.forEach(buttonOFF);
  }

  // 🔒 Disable all buttons in a group
  function disableGroup(groupName) {
    const ids = buttonGroups.get(groupName) || [];
    ids.forEach(disableButton);
  }

  // 🔓 Enable all buttons in a group
  function enableGroup(groupName) {
    const ids = buttonGroups.get(groupName) || [];
    ids.forEach(enableButton);
  }

  // 🔍 Get number of cached buttons
  function getButtonCount() {
    return displayCache.size;
  }

  // 🔓 Public API
  return {
    buttonON,
    buttonOFF,
    enableButton,
    disableButton,
    showGroup,
    hideGroup,
    enableGroup,
    disableGroup,
    addGroup,
    registerButton,
    initializeButtonCache,
    getButtonCount,
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  initializeButtonGroups();
  initializeButtonGroups();
});

//////////////
// Products //
///////////////
function initializeButtonGroups() {
  btnManager.addGroup('productFileActions', [
    'btnImportProducts',
    'btnAppendProducts',
    'btnExportProducts',
  ]);

  btnManager.addGroup('modelSaveCancel', ['btnSaveModel', 'btnCancelModel']);

  btnManager.addGroup('modelNavButtons', [
    'btnNavProducts',
    'btnNavPieces',
    'btnNavProject',
    'btnNavResults',
    'btnNavSolutionReport',
    'btnNavComparisonReport',
  ]);

  btnManager.addGroup('productOKCancel', ['btnProductOK', 'btnProductCancel']);

  btnManager.addGroup('productActions', [
    'btnProductNew',
    'btnProductEdit',
    'btnProductDelete',
    'btnProductDeleteAll',
  ]);

  //////////////
  // Pieces   //
  //////////////

  btnManager.addGroup('pieceFileActions', [
    'btnImportPieces',
    'btnAppendPieces',
    'btnExportPieces',
  ]);

  btnManager.addGroup('pieceOKCancel', ['btnPieceOK', 'btnPieceCancel']);

  btnManager.addGroup('pieceActions', [
    'btnPieceNew',
    'btnPieceEdit',
    'btnPieceDelete',
    'btnPieceDeleteAll',
  ]);

  console.log('✅ Button groups initialized (via btnManager)');
}

function initWoodMiser() {
  hideAllSections();
  document.getElementById('navBar').style.display = 'none';
  document.getElementById('startupScreen').style.display = 'block';
}

function parseLengthInput(id) {
  const raw = document.getElementById(id).value.trim();
  const result = parseLength(raw);
  return result?.totalInches ?? null; // or 0 if you prefer
}

function startWoodMiser(purpose) {
  console.log(`🚀 Starting WoodMiser in mode: ${purpose}`);
  usePurpose = purpose;

  btnManager.initializeButtonCache();
  console.log('btnManager initialized');
  console.log(`🔍 Cached ${btnManager.getButtonCount()} buttons`);

  // ✅ Optional: reset filters & selection only at first launch
  resetProductFiltersAndSelection();

  if (purpose === 'saved') {
    triggerModelImport(() => {
      configUI(); // only run AFTER import is successful
    });
  } else {
    configUI(); // all other cases
  }
}

function wmAlert(message) {
  //console.log('wmAlert was called with message', message);
  document.getElementById('wmAlertMessage').innerHTML = message;
  document.getElementById('wmAlert').style.display = 'flex';
}

function closeWMAlert() {
  document.getElementById('wmAlert').style.display = 'none';
}

function showWMConfirm(message, onYes, onNo, onCancel) {
  const modal = document.getElementById('wmConfirm');
  document.getElementById('wmConfirmMessage').innerText = message;

  modal.classList.add('show'); // show it

  document.getElementById('wmConfirmYes').onclick = () => {
    closeWMConfirm();
    if (onYes) onYes();
  };

  document.getElementById('wmConfirmNo').onclick = () => {
    closeWMConfirm();
    if (onNo) onNo();
  };

  document.getElementById('wmConfirmCancel').onclick = () => {
    closeWMConfirm();
    if (onCancel) onCancel();
  };
}

function closeWMConfirm() {
  document.getElementById('wmConfirm').classList.remove('show');
}

function hideAllSections() {
  const sectionIds = [
    'startupScreen',
    // 'navBar',
    'modeWarning',
    'productsSection',
    'piecesSection',
    'projectSection',
    'resultsSection',
    'solutionReportSection',
    'comparisonReportSection',
    // 'alertsSection',
    // 'debugPanel',
    // 'footer',
  ];

  sectionIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

function showSection(id) {
  hideAllSections();
  const el = document.getElementById(id);
  if (el) el.style.display = 'block';
  activeSection = id;

  // 🧠 Trigger the right configuration logic for that section
  switch (id) {
    case 'productsSection':
      stateProductUI = 'waiting';
      productSelected = null;
      productSelectedKey = '';
      productRowSelected = -1;
      piecesProvisionable();
      productConfigUI();
      break;
    case 'projectSection':
      projectConfigUI();
      break;
    case 'piecesSection':
      // pieceConfigUI(); // when ready
      statePieceUI = 'waiting';
      piecesProvisionable();
      pieceSelected = null;
      pieceSelectedKey = '';
      pieceConfigUI();
      break;
    case 'resultsSection':
      resultsConfigUI();
      break;
    // You can add more here as needed
  }
}

function updateModeLabel() {
  // console.log('updating modelLabel');
  const label = document.getElementById('modeLabel');
  const warning = document.getElementById('modeWarning');

  switch (usePurpose) {
    case 'library':
      label.textContent = 'Product Library Maintenance';
      warning.textContent =
        '⚠️ You are editing the default Product Library. Changes made here will affect all future new models.';
      warning.style.display = 'block';
      break;

    case 'new':
      label.textContent = 'New Project';
      warning.textContent =
        '🛈 You are editing products for this new model only. Changes will not affect the default Product Library.';
      warning.style.display = 'block';
      break;

    case 'last':
      label.textContent = 'Last Project';
      warning.textContent =
        '🛈 You are editing products for a previously saved model. Changes here remain in this model only.';
      warning.style.display = 'block';
      break;

    case 'saved':
      label.textContent = 'Saved Project';
      warning.textContent =
        '🛈 You are editing a saved project. Changes stay within this model only and do not affect the Product Library.';
      warning.style.display = 'block';
      break;

    default:
      label.textContent = 'TBD';
      warning.style.display = 'none';
  }
}

function configUI() {
  // ************
  // * configUI *
  // ************
  console.log(`🎛️ configUI() for purpose = '${usePurpose}'`);
  let targetSectionName = '';

  const hasPurpose = typeof usePurpose === 'string' && usePurpose.length > 0;

  // sort data elements if they exist
  if (products.length > 0) {
    sortProducts();
  }

  // 1) Start clean
  hideAllSections();

  // Helpers
  const $ = (id) => document.getElementById(id);
  const setDisplay = (id, value) => {
    const el = $(id);
    if (el) el.style.display = value;
  };

  // 2) If no purpose selected yet, show startup and bail
  if (!hasPurpose) {
    setDisplay('startupScreen', 'block');
    return;
  }

  // 3) Common UI shown after a mode is chosen
  setDisplay('navBar', 'flex');

  // 4) Update mode label text
  const modeLabel = $('modeLabel');
  if (modeLabel) {
    switch (usePurpose) {
      // case 'library':
      //   modeLabel.textContent = 'Product Library Maintenance';
      //   targetSectionName = 'productsSection';
      //   break;
      case 'new':
        modeLabel.textContent = 'New Model';
        targetSectionName = 'projectSection';
        break;
      case 'last':
        modeLabel.textContent = 'Last Model';
        targetSectionName = 'projectSection';
        break;
      case 'saved':
        alert('working with a saved model');
        modeLabel.textContent = 'Saved Model';
        targetSectionName = 'projectSection';
        break;
      default:
        modeLabel.textContent = 'Unknown Mode';
        break;
    }
  }

  // 5) Perform section configurations
  modelSaveEligible = false;
  initAllSectionEvents(); // ✅ One-time section event wiring

  switch (targetSectionName) {
    case 'productsSection':
      productConfigUI();
      break;
    case 'projectSection':
      projectConfigUI();
      break;
    case 'piecesSection':
      // TODO: pieceConfigUI();
      break;
    case 'resultsSection':
      resultsConfigUI;
      break;
  }

  // 6) Show mode warning content if applicable
  switch (usePurpose) {
    case 'library':
      showModeWarning(
        '⚠️ You are editing the default Product Library. Changes here affect all future NEW models.'
      );

      break;

    case 'new':
    case 'last':
    case 'saved':
      // No warning needed
      break;

    default:
      // Fallback if purpose is invalid
      setDisplay('startupScreen', 'block');
      setDisplay('navBar', 'none');
      showModeWarning('');
      break;
  }

  // 7) Optional: show global sections like alerts/debug/footer
  // setDisplay('alertsSection', 'block');
  // setDisplay('footer', 'block');

  // Upon exiting, call the right section
  showSection(targetSectionName);
}

function showModeWarning(message) {
  const banner = document.getElementById('modeWarning');
  if (!banner) return;

  if (message && message.trim().length) {
    banner.textContent = message;
    banner.style.display = 'block';
  } else {
    banner.textContent = '';
    banner.style.display = 'none';
  }
  // ****************
  // * end configUI *
  // ****************
}

function generateNewProductKey(elements, prefix = 'PR', keyType = 'missing') {
  const usedNums = new Set();

  // Extract numeric suffixes
  for (const el of elements) {
    const key = el.productKey || '';
    if (key.startsWith(prefix)) {
      const num = parseInt(key.slice(prefix.length), 10);
      if (!isNaN(num)) usedNums.add(num);
    }
  }

  if (keyType === 'missing') {
    // Find the first missing number in sequence starting from 1
    let i = 1;
    while (usedNums.has(i)) i++;
    return prefix + String(i).padStart(3, '0');
  }

  if (keyType === 'last') {
    // Get the max and add 1
    const max = [...usedNums].reduce((a, b) => Math.max(a, b), 0);
    return prefix + String(max + 1).padStart(3, '0');
  }

  console.warn(`Unknown keyType: '${keyType}'`);
  return null;
}

function generateNewPieceKey(elements, prefix = 'PI', keyType = 'missing') {
  const usedNums = new Set();

  // Extract numeric suffixes
  for (const el of elements) {
    const key = el.key || '';
    if (key.startsWith(prefix)) {
      const num = parseInt(key.slice(prefix.length), 10);
      if (!isNaN(num)) usedNums.add(num);
    }
  }

  if (keyType === 'missing') {
    // Find the first missing number in sequence starting from 1
    let i = 1;
    while (usedNums.has(i)) i++;
    return prefix + String(i).padStart(3, '0');
  }

  if (keyType === 'last') {
    // Get the max and add 1
    const max = [...usedNums].reduce((a, b) => Math.max(a, b), 0);
    return prefix + String(max + 1).padStart(3, '0');
  }

  console.warn(`Unknown keyType: '${keyType}'`);
  return null;
}

function generateNewPurchaseKey(elements, prefix = 'PU', keyType = 'missing') {
  const usedNums = new Set();

  // Extract numeric suffixes from either .purchaseKey or .key
  for (const el of elements) {
    const rawKey = el.purchaseKey || el.key || '';
    if (rawKey.startsWith(prefix)) {
      const num = parseInt(rawKey.slice(prefix.length), 10);
      if (!isNaN(num)) usedNums.add(num);
    }
  }

  if (keyType === 'missing') {
    // First missing number in sequence starting at 1
    let i = 1;
    while (usedNums.has(i)) i++;
    return prefix + String(i).padStart(3, '0');
  }

  if (keyType === 'last') {
    // Highest number + 1
    const max = [...usedNums].reduce((a, b) => Math.max(a, b), 0);
    return prefix + String(max + 1).padStart(3, '0');
  }

  console.warn(`Unknown keyType: '${keyType}'`);
  return null;
}

function generateNewSolutionKey(elements, prefix = 'SO', keyType = 'missing') {
  const usedNums = new Set();

  // Extract numeric suffixes from either .solutionKey or .key
  for (const el of elements) {
    const rawKey = el.solutionKey || el.key || '';
    if (rawKey.startsWith(prefix)) {
      const num = parseInt(rawKey.slice(prefix.length), 10);
      if (!isNaN(num)) usedNums.add(num);
    }
  }

  if (keyType === 'missing') {
    // First missing number in sequence starting at 1
    let i = 1;
    while (usedNums.has(i)) i++;
    return prefix + String(i).padStart(3, '0');
  }

  if (keyType === 'last') {
    // Highest number + 1
    const max = [...usedNums].reduce((a, b) => Math.max(a, b), 0);
    return prefix + String(max + 1).padStart(3, '0');
  }

  console.warn(`Unknown keyType: '${keyType}'`);
  return null;
}

function reKeyProducts(elements, prefix = 'PR', keyProp = 'productKey') {
  elements.forEach((el, index) => {
    el[keyProp] = `${prefix}${String(index + 1).padStart(3, '0')}`;
  });
}

function reKeyPieces(elements, prefix = 'PI', keyProp = 'Key') {
  elements.forEach((el, index) => {
    el[keyProp] = `${prefix}${String(index + 1).padStart(3, '0')}`;
  });
}

function formatCurrency(val) {
  return typeof val === 'number' ? `$${val.toFixed(2)}` : val || '';
}

function initAllSectionEvents() {
  initializeProductsEvents();
  initializePiecesEvents();
  // Add more as needed
}

let productEventsInitialized = false;

function initializeProductsEvents() {
  if (productEventsInitialized) return;
  productEventsInitialized = true;

  // List of filter dropdown IDs
  const filterIds = ['filterType', 'filterMaterial', 'filterSupplier'];

  // Wire up change event to each filter
  filterIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', handleProductFilterChange);
    } else {
      console.warn(`⚠️ Filter element not found: #${id}`);
    }
  });

  console.log('✅ Product filter events initialized');
}

let pieceEventsInitialized = false;

function initializePiecesEvents() {
  if (pieceEventsInitialized) return;
  pieceEventsInitialized = true;

  // List of filter dropdown IDs
  const filterIds = ['filterPieceType', 'filterPieceMaterial'];

  // Wire up change event to each filter
  filterIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', handlePieceFilterChange);
    } else {
      console.warn(`⚠️ Filter element not found: #${id}`);
    }
  });

  console.log('✅ Pieces filter events initialized');
}

function wmConfirmYesNoCancel(message) {
  return new Promise((resolve) => {
    const modal = document.getElementById('wmConfirm');
    const msg = document.getElementById('wmConfirmMessage');
    const btnYes = document.getElementById('wmConfirmYes');
    const btnNo = document.getElementById('wmConfirmNo');
    const btnCancel = document.getElementById('wmConfirmCancel');

    msg.innerHTML = message;
    modal.classList.add('show');

    // Clear any prior handlers
    btnYes.onclick = null;
    btnNo.onclick = null;
    btnCancel.onclick = null;

    // Wire up buttons
    btnYes.onclick = () => {
      modal.classList.remove('show');
      resolve('yes');
    };

    btnNo.onclick = () => {
      modal.classList.remove('show');
      resolve('no');
    };

    btnCancel.onclick = () => {
      modal.classList.remove('show');
      resolve('cancel');
    };
  });
}

function wmKeyConfirmYesNoCancel(message) {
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

    function handleOk() {
      const response = inputField.value.trim().toLowerCase();
      if (['yes', 'no', 'cancel'].includes(response)) {
        close(response);
      } else {
        alert('❗ Please enter "yes", "no", or "cancel".');
      }
    }

    function handleCancel() {
      close('cancel');
    }

    function handleKeydown(e) {
      if (e.key === 'Enter') handleOk();
      if (e.key === 'Escape') handleCancel();
    }

    function close(result) {
      modal.style.display = 'none';
      inputField.removeEventListener('keydown', handleKeydown);
      okButton.removeEventListener('click', handleOk);
      cancelButton.removeEventListener('click', handleCancel);
      resolve(result);
    }

    inputField.addEventListener('keydown', handleKeydown);
    okButton.addEventListener('click', handleOk);
    cancelButton.addEventListener('click', handleCancel);
  });
}

function wmPromptForFilename(defaultName = 'products') {
  return new Promise((resolve) => {
    const modal = document.getElementById('wmPromptFilename');
    const input = document.getElementById('wmPromptFilenameInput');
    const btnOk = document.getElementById('wmPromptFilenameOk');
    const btnCancel = document.getElementById('wmPromptFilenameCancel');

    input.value = defaultName;

    modal.style.display = 'flex';
    input.focus();
    input.select();

    function close(result) {
      modal.style.display = 'none';
      input.removeEventListener('keydown', handleKeydown);
      btnOk.removeEventListener('click', handleOk);
      btnCancel.removeEventListener('click', handleCancel);
      resolve(result);
    }

    function handleOk() {
      let filename = input.value.trim();
      if (!filename) {
        alert('Please enter a valid filename.');
        return;
      }
      if (!filename.toLowerCase().endsWith('.json')) {
        filename += '.json';
      }
      close(filename);
    }

    function handleCancel() {
      close(null);
    }

    function handleKeydown(e) {
      if (e.key === 'Enter') handleOk();
      if (e.key === 'Escape') handleCancel();
    }

    input.addEventListener('keydown', handleKeydown);
    btnOk.addEventListener('click', handleOk);
    btnCancel.addEventListener('click', handleCancel);
  });
}

//////////////////////////////////
// Modal Multi-, Variable-count //
//////////////////////////////////
/**
 * Displays a customizable modal confirmation dialog using a Promise.
 * Supports 1, 2, or 3 buttons (Yes, No, Cancel) with custom labels.
 * Caller can choose to receive boolean results or button label text.
 *
 * @param {Object} options - Configuration options
 * @param {string} options.message - HTML-formatted body content
 * @param {string} [options.title='Confirm'] - Optional modal title
 * @param {Object} [options.buttons={}] - Button label overrides, e.g.,
 *        { yes: 'Continue', no: 'Stop', cancel: 'Cancel' }
 * @param {string} [options.which='yesno'] - Which buttons to show: 'yes', 'yesno', 'yesnocancel'
 * @param {string} [options.returnFlag='default'] - Determines return value:
 *        'default' returns true / false / null
 *        'buttons' returns button label text
 *
 * @returns {Promise<boolean|string|null>} Resolves to:
 *          true | false | null (default) — or —
 *          'Button Label' if returnFlag is 'buttons'
 *
 * @example
 * const result = await wmConfirmX({
 *   title: "Confirm Deletion",
 *   message: "Are you sure you want to delete this file?",
 *   buttons: { yes: "Delete", no: "Keep", cancel: "Cancel" },
 *   which: "yesnocancel",
 *   returnFlag: "buttons"
 * });
 */
function wmConfirmX({
  message = '',
  title = 'Confirm',
  buttons = {},
  which = 'yesno',
  returnFlag = 'default',
} = {}) {
  return new Promise((resolve) => {
    // Set modal content
    document.getElementById('wmModalTitle').textContent = title;
    document.getElementById('wmModalBody').innerHTML = message;

    // Get button elements
    const btnYes = document.getElementById('btnModalYes');
    const btnNo = document.getElementById('btnModalNo');
    const btnCancel = document.getElementById('btnModalCancel');

    // Apply labels (with fallbacks)
    btnYes.textContent = buttons.yes || 'Yes';
    btnNo.textContent = buttons.no || 'No';
    btnCancel.textContent = buttons.cancel || 'Cancel';

    // Show/hide buttons based on "which"
    btnYes.style.display = which.includes('yes') ? 'inline-block' : 'none';
    btnNo.style.display = which.includes('no') ? 'inline-block' : 'none';
    btnCancel.style.display = which.includes('cancel')
      ? 'inline-block'
      : 'none';

    // Show the modal
    document.getElementById('wmModal').style.display = 'flex';

    // Clear previous event handlers
    btnYes.onclick = btnNo.onclick = btnCancel.onclick = null;

    // Handle clicks based on returnFlag
    btnYes.onclick = () => {
      document.getElementById('wmModal').style.display = 'none';
      resolve(returnFlag === 'buttons' ? btnYes.textContent : true);
    };
    btnNo.onclick = () => {
      document.getElementById('wmModal').style.display = 'none';
      resolve(returnFlag === 'buttons' ? btnNo.textContent : false);
    };
    btnCancel.onclick = () => {
      document.getElementById('wmModal').style.display = 'none';
      resolve(returnFlag === 'buttons' ? btnCancel.textContent : null);
    };
  });
}

function wmModalAlert(message, title = 'Alert') {
  return new Promise((resolve) => {
    document.getElementById('wmModalTitle').textContent = title;
    document.getElementById('wmModalBody').textContent = message;

    const btn = document.getElementById('btnModalYes');
    btn.textContent = 'OK';
    btn.style.display = 'inline-block';
    document.getElementById('btnModalNo').style.display = 'none';
    document.getElementById('btnModalCancel').style.display = 'none';
    // console.log('Step 2 - wmAlert sets up wmModal before displaying it.');

    document.getElementById('wmModal').style.display = 'flex';

    btn.onclick = () => {
      document.getElementById('wmModal').style.display = 'none';
      resolve();
      // console.log('Step 3: User clicked OK - JS now continues.');
    };
  });
}
