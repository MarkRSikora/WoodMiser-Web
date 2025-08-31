//
// ***********
// * Globals *
// ***********

// globals related to state of program and control
let modelSaveEligible = false;
let canShowNavButtons = true; // a flag indicating whether or not the section nav buttons and save/cancel can be displayed
let usePurpose = ''; // Global application state, "library", "new", "last", "saved"
let userSelectedLibrary = false; // flag indicating if user selected Library Only mode
let activeSection = 'startupScreen'; // tracks current visible UI section
//
// globals related to Products
let products = []; // ⬅️ Main array holding all clsProduct objects
let productSelected = null; // ⬅️ Reference to the currently selected product object in products[] (used for edit, delete, etc.)
let productSelectedKey = ''; // ⬅️ Key of the currently selected product (useful for lookups or comparisons)
let productCopied = null; // the fields of a product which is copied and can be pasted
let productRowSelected = -1; // ⬅️ Row index in the table that’s currently selected (used for UI highlighting)
let stateProductUI = ''; // ⬅️ Current UI mode for the Products section: 'add', 'edit', or 'waiting'
let numberProducts = 0; // ⬅️ Convenience count of the current number of products (kept updated via products.length)
let librarySaveEligible = false; // ⬅️ Flag indicating whether a change was made that makes the product library eligible to be saved
let ignoreProductFilterEvents = false; // flag indicating whether to ignore filter clicking or not
let productPreferences = new ProductPreferences();
//
// globals related to Pieces
let pieces = []; // array of clsPiece
let pieceSelected = null;
let pieceSelectedKey = null;
let pieceCopied = null;
let statePieceUI = '';
let numberPieces = 0;
let ignorePieceFilterEvents = false;
//
// globals related to Project
let cutoff = 0.25;
let kerf = 0.125;
let projectWarnings = []; // array of { severity, msg }
let projectWarningsFatal = 0;
let projectWarningsNonFatal = 0;
let ctl = new ProjectControls();
let baseWorkflow = [];
let workflow = [];

// globals related to Purchases
let purchases = []; // array of clsPurchase
let purchaseSelected = null;
let purchaseSelectedKey = null;
//
// globals related to Solutions
let solutions = []; // array of clsSolution
let solutionSelected = null;
let solutionSelectedKey = null;
let possibleProducts = [];
let prunedProducts = [];
let topCostSolutions = [];
let bottomCostSolutions = [];
let topEfficiencySolutions = [];
let bottomEfficiencySolutions = [];
let topPreferenceSolutions = [];
let bottomPreferenceSolutions = [];
let currentResultsMetric = 'cost'; // default
let selectedSolutionKeys = [];
let selectedSolutionLabel = '';
let inCalibration = false;
let calibrationIterations = 5;
let calibrationSteps = [5, 10, 20, 100, 1000, 10000];
let sortedPurchases = [];
let shoppingList = [];
let reportPieces = [];
let uniqueLengths = [];

//
// ****************
// * App metadata *
// ****************
const debugMode = false; // are we debugging
const appVersion = '1.0.0';
const appStartedAt = new Date().toISOString();

//
// *************
// * Constants *
// *************
const modeLabelMap = {
  // for indicating which mode application is running in - displayed in navBar label
  library: 'Library Only Mode',
  new: 'New Model',
  last: 'Last Model',
  saved: 'Existing Saved Model',
};
const btnGroups = new ButtonGroupManager(); // Button Group Management
