class clsProduct {
  // used to store information about Products that can be purchased from suppliers
  constructor({
    key = '',
    provider = '',
    type = '',
    nominalThickness = 0,
    nominalWidth = 0,
    length = 0,
    cost = 0.0,
    preference = 'Neutral',
    notes = '',
    isLimited = false,
    limitNumber = null,
    numberUsed = 0,
    material = '',
    lookupURL = '',
  } = {}) {
    this.productKey = key;
    this.productProvider = provider;
    this.productType = type;
    this.nominalThickness = nominalThickness;
    this.nominalWidth = nominalWidth;
    this.productLength = length;
    this.productCost = cost;
    this.productPreferred = preference;
    this.productNotes = notes;
    this.productIsLimited = isLimited;
    this.productLimitNumber = limitNumber;
    this.productNumberUsed = numberUsed;
    this.productMaterial = material;
    this.productLookupURL = lookupURL;
  }

  static fromJSON(obj, index = -1) {
    const requiredFields = {
      productKey: 'string',
      productProvider: 'string',
      productType: 'string',
      nominalThickness: 'number',
      nominalWidth: 'number',
      productLength: 'number',
      productCost: 'number',
      productPreferred: 'string',
      productNotes: 'string',
      productIsLimited: 'boolean',
      productLimitNumber: 'object', // null is valid
      productNumberUsed: 'number',
      productMaterial: 'string',
      productLookupURL: 'string',
    };

    for (const [field, type] of Object.entries(requiredFields)) {
      if (!(field in obj)) {
        throw new Error(`Missing required field '${field}'`);
      }

      if (field === 'productLimitNumber') {
        const isValid = obj[field] === null || typeof obj[field] === 'number';
        if (!isValid) {
          throw new Error(
            `Invalid type for field '${field}': expected null or number, got ${typeof obj[
              field
            ]}`
          );
        }
      } else {
        if (typeof obj[field] !== type) {
          throw new Error(
            `Invalid type for field '${field}': expected ${type}, got ${typeof obj[
              field
            ]}`
          );
        }
      }
    }

    // Remap fields to match constructor's parameter names
    const mapped = {
      key: obj.productKey,
      provider: obj.productProvider,
      type: obj.productType,
      nominalThickness: obj.nominalThickness,
      nominalWidth: obj.nominalWidth,
      length: obj.productLength,
      cost: obj.productCost,
      preference: obj.productPreferred,
      notes: obj.productNotes,
      isLimited: obj.productIsLimited,
      limitNumber: obj.productLimitNumber,
      numberUsed: obj.productNumberUsed,
      material: obj.productMaterial,
      lookupURL: obj.productLookupURL,
    };

    return new clsProduct(mapped);
  }
}

class clsPiece {
  constructor({
    key = '',
    name = '',
    type = '',
    length = 0,
    nominalWidth = 0,
    nominalThickness = 0,
    material = '',
    numberRequired = 0,
    notes = '',
    totalNumberRequired = 0,
    numberProvisioned = 0,
    numberCut = 0,
    isMatchable = true,
    purchase = null,
    purchaseKey = '',
    productCandidates = null, // optional incoming
    purchaseCandidates = null, // optional incoming
  } = {}) {
    this.key = key;
    this.pieceName = name;
    this.pieceType = type;
    this.pieceLength = length;
    this.nominalWidth = nominalWidth;
    this.nominalThickness = nominalThickness;
    this.pieceMaterial = material;
    this.pieceNumberRequired = numberRequired;
    this.pieceNotes = notes;
    this.pieceTotalNumberRequired = totalNumberRequired;
    this.pieceNumberProvisioned = numberProvisioned;
    this.pieceNumberCut = numberCut;
    this.pieceIsMatchable = isMatchable;
    this.piecePurchase = purchase; // usually null at init
    this.piecePurchaseKey = purchaseKey; // usually ''

    // Accept provided arrays if present, else []
    this.productCandidates = Array.isArray(productCandidates)
      ? productCandidates
      : [];
    this.purchaseCandidates = Array.isArray(purchaseCandidates)
      ? purchaseCandidates
      : [];
  }

  // If you want *renamed* fields in JSON, keep this.
  // If you don't care, delete toJSON() and let JSON.stringify use the actual property names.
  toJSON() {
    return {
      key: this.key,
      pieceName: this.pieceName,
      pieceType: this.pieceType,
      pieceLength: this.pieceLength,
      nominalWidth: this.nominalWidth,
      nominalThickness: this.nominalThickness,
      pieceMaterial: this.pieceMaterial,
      pieceNumberRequired: this.pieceNumberRequired,
      pieceNotes: this.pieceNotes,
      pieceTotalNumberRequired: this.pieceTotalNumberRequired,
      pieceNumberProvisioned: this.pieceNumberProvisioned,
      pieceNumberCut: this.pieceNumberCut,
      pieceIsMatchable: this.pieceIsMatchable,
      piecePurchase: this.piecePurchase, // ok if null
      piecePurchaseKey: this.piecePurchaseKey,

      // explicit JSON names
      pieceProductCandidates: this.productCandidates,
      piecePurchaseCandidates: this.purchaseCandidates,
    };
  }

  // Tolerant loader from legacy/plain objects
  static fromJSON(obj = {}) {
    const coalesce = (a, b, d) =>
      a !== undefined ? a : b !== undefined ? b : d;

    const mapped = {
      key: coalesce(obj.key, obj.pieceKey, ''),
      name: coalesce(obj.pieceName, obj.name, ''),
      type: coalesce(obj.pieceType, obj.type, ''),
      length: coalesce(obj.pieceLength, obj.length, 0),
      nominalWidth: coalesce(obj.nominalWidth, obj.width, 0),
      nominalThickness: coalesce(obj.nominalThickness, obj.thickness, 0),
      material: coalesce(obj.pieceMaterial, obj.material, ''),
      numberRequired: coalesce(obj.pieceNumberRequired, obj.numberRequired, 0),
      notes: coalesce(obj.pieceNotes, obj.notes, ''),
      totalNumberRequired: coalesce(
        obj.pieceTotalNumberRequired,
        obj.totalNumberRequired,
        0
      ),
      numberProvisioned: coalesce(
        obj.pieceNumberProvisioned,
        obj.numberProvisioned,
        0
      ),
      numberCut: coalesce(obj.pieceNumberCut, obj.numberCut, 0),
      isMatchable: coalesce(obj.pieceIsMatchable, obj.isMatchable, true),
      purchase: coalesce(obj.piecePurchase, obj.purchase, null),
      purchaseKey: coalesce(obj.piecePurchaseKey, obj.purchaseKey, ''),

      // read both the explicit JSON names and direct property names
      productCandidates: Array.isArray(obj.pieceProductCandidates)
        ? obj.pieceProductCandidates
        : Array.isArray(obj.productCandidates)
        ? obj.productCandidates
        : [],

      purchaseCandidates: Array.isArray(obj.piecePurchaseCandidates)
        ? obj.piecePurchaseCandidates
        : Array.isArray(obj.purchaseCandidates)
        ? obj.purchaseCandidates
        : [],
    };

    return new clsPiece(mapped);
  }
}

// ==========================
// ButtonGroupManager Class
// ==========================
class ButtonGroupManager {
  constructor() {
    this.groups = {};
  }

  addGroup(name, buttonIds) {
    this.groups[name] = buttonIds;
  }

  showGroup(name) {
    // First show the parent container if it exists
    const container = document.getElementById(name);
    if (container) container.style.display = 'flex'; // or 'block' if not using Flexbox

    // Then show all the buttons in the group
    const group = this.groups[name];
    if (!group) return;
    group.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'inline-block';
    });
  }

  hideGroup(name) {
    // First hide the parent container if it exists
    const container = document.getElementById(name);
    if (container) container.style.display = 'none';

    // Then hide all the buttons in the group
    const group = this.groups[name];
    if (!group) return;
    group.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
  }

  enableGroup(name) {
    const group = this.groups[name];
    if (!group) return;
    group.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.disabled = false;
    });
  }

  disableGroup(name) {
    const group = this.groups[name];
    if (!group) return;
    group.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.disabled = true;
    });
  }

  _setGroupDisplay(name, displayValue) {
    const ids = this.groups[name] || [];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = displayValue;
    });
  }

  _setGroupDisabled(name, disabledValue) {
    const ids = this.groups[name] || [];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.disabled = disabledValue;
    });
  }
}

// ==========================
// End ButtonGroupManager
// ==========================

class ProjectControls {
  constructor() {
    // --- Project identity ---
    this.projectName = '';

    // --- Solver controls ---
    this.iterations = 1000; // resolved integer you actually run
    this.randomizeWorkflow = true;
    this.nAssemblies = 1;

    // --- Product preference filters ---
    this.prefPreferred = true;
    this.prefNeutral = true;
    this.prefAvoid = false;
    this.prefExclude = false;
    this.prefAll = false;

    // --- Strategy toggles ---
    this.pruneProducts = true;
    this.myShopPref = false;

    // --- Cut parameters (inches) ---
    this.kerf = 0.125;
    this.cutoff = 0.5;

    // --- Leaderboard controls ---
    this.nKeepTop = 5;
    this.nKeepBottom = 5;

    // --- Results summary (persisted; write-only from solver -> UI) ---
    this.nUniqueSolutions = 0;
    this.bestCost = 0;
    this.bestEfficiency = 0;
    this.bestPreference = 0;

    // --- Messaging ---
    this.warnings = [];
    this.userNotes = '';

    // --- NEW: iterations input bookkeeping (no methods) ---
    this.iterationsRaw = String(this.iterations); // exactly what the user typed ("auto", "3,000", etc.)
    this.isAutoIterations = false; // true iff iterationsRaw was "auto"
  }

  toJSON() {
    return { ...this };
  }

  fromJSON(jsonLike) {
    if (!jsonLike) return;
    try {
      const obj =
        typeof jsonLike === 'string' ? JSON.parse(jsonLike) : jsonLike;
      for (const k of Object.keys(this)) {
        if (Object.prototype.hasOwnProperty.call(obj, k)) this[k] = obj[k];
      }
    } catch (err) {
      console.error('ProjectControls.fromJSON failed:', err);
    }
  }

  resetToDefaults() {
    Object.assign(this, new ProjectControls());
  }
}

// If you need it globally (non-module setup), uncomment:
// window.ProjectControls = ProjectControls;

class ProductPreferences {
  constructor() {
    this.preferred = false;
    this.neutral = false;
    this.avoid = false;
    this.exclude = false;
  }
}

// ***********************
// * CLASS: clsPurchase  *
// ***********************
class clsPurchase {
  constructor({
    key = '', // purchaseKey, e.g. "PU001"
    product = null, // pointer to clsProduct (not serialized)
    usedLength = 0,
    lengthRemaining = 0,
    cutLengthRemaining = 0, // used for reporting

    // provisioning records
    assignedPieceKeys = [], // keys of pieces provisioned
    // pointers (not serialized)
    piecesProvisioned = [], // pointers to clsPiece

    // signatures / "hash codes"
    productKey = '', // your ProductKey
    piecesKey = '', // your PiecesKey

    // bookkeeping
    mark = 0, // used for reporting
  } = {}) {
    // pointers
    this.product = product; // pointer (kept in-memory only)
    this.piecesProvisioned = Array.isArray(piecesProvisioned)
      ? piecesProvisioned
      : [];

    // keys
    this.purchaseKey = key;
    this.assignedProductKey = product
      ? product.productKey || product.key || ''
      : '';

    // lengths
    this.usedLength = Number(usedLength) || 0;
    this.lengthRemaining =
      Number(lengthRemaining) ||
      (product ? Number(product.productLength) || 0 : 0);
    this.cutLengthRemaining =
      Number(cutLengthRemaining) ||
      Math.max(0, this.lengthRemaining - (Number(cutoff) || 0));

    // provisioned piece keys
    this.assignedPieceKeys = Array.isArray(assignedPieceKeys)
      ? assignedPieceKeys
      : [];

    // signatures
    this.productKey = productKey || this.assignedProductKey;
    this.piecesKey = piecesKey || '';

    // misc
    this.mark = Number(mark) || 0;
  }

  // Keep JSON clean and cycle-free (omit pointers)
  toJSON() {
    return {
      purchaseKey: this.purchaseKey,
      assignedProductKey: this.assignedProductKey,

      usedLength: this.usedLength,
      lengthRemaining: this.lengthRemaining,
      cutLengthRemaining: this.cutLengthRemaining,

      assignedPieceKeys: this.assignedPieceKeys.slice(),

      productKey: this.productKey,
      piecesKey: this.piecesKey,

      mark: this.mark,

      // pointers intentionally omitted:
      // product, piecesProvisioned
    };
  }

  // Tolerant loader (mirrors clsPiece.fromJSON style)
  static fromJSON(obj = {}) {
    const coalesce = (a, b, d) =>
      a !== undefined ? a : b !== undefined ? b : d;

    const mapped = {
      key: coalesce(obj.purchaseKey, obj.key, ''),
      // accept either explicit 'assignedProductKey' or older 'productKey'
      assignedProductKey: coalesce(obj.assignedProductKey, obj.productKey, ''),

      usedLength: Number(coalesce(obj.usedLength, obj.used, 0)),
      lengthRemaining: Number(coalesce(obj.lengthRemaining, obj.remaining, 0)),
      cutLengthRemaining: Number(
        coalesce(obj.cutLengthRemaining, obj.cutRemaining, 0)
      ),

      assignedPieceKeys: Array.isArray(obj.assignedPieceKeys)
        ? obj.assignedPieceKeys
        : Array.isArray(obj.pieceKeys)
        ? obj.pieceKeys
        : [],

      productKey: coalesce(obj.productKey, obj.productSignature, ''),
      piecesKey: coalesce(obj.piecesKey, obj.piecesSignature, ''),

      mark: Number(coalesce(obj.mark, obj.flag, 0)),
    };

    // Pointers (product/piecesProvisioned) are NOT reconstructed here.
    // You can relink later by scanning your in-memory arrays if you want.
    return new clsPurchase(mapped);
  }
}

class clsSolution {
  // clsSolution.js
  // Assumes clsPurchase exposes: toJSON() and static fromJSON(obj)
  // and each purchase has: key, product{ productSupplier, productMaterial, nominalThickness, nominalWidth, productLength }, piecesProvisioned[] (already sorted DESC by piece length when finalized)

  constructor() {
    // Identity & provenance
    this.solutionKey = ''; // e.g., "SO001"
    this.iterationNumber = 0;
    this.createdAt = new Date().toISOString();

    // Canonical identity (built elsewhere, then set here)
    this.canonicalKey = ''; // e.g., "V1|...||002:PR017;[...]||001:PR021;[...]"
    this.canonicalHash = ''; // optional

    // Metrics (cached)
    this.totalCost = 0;
    this.totalLengthPurchased = 0;
    this.totalLengthUsed = 0;
    this.totalLengthUnused = 0; // = purchased - used (≥ 0)
    this.efficiency = 0;
    this.preference = 0;

    // Purchases (full objects in memory)
    this.purchases = []; // chronological provisioning order
    this.purchasesByProvider = []; // shopping order (same object refs, different order)

    // Persisted helper: order of purchasesByProvider as indices into `purchases`
    // (avoids duplicating purchase payloads in JSON)
    this._providerOrderIdx = []; // [int,...]
  }

  // ---- Optional helper to set both purchase arrays safely ----
  setPurchasesChrono(purchaseObjects) {
    this.purchases = Array.isArray(purchaseObjects)
      ? purchaseObjects.slice()
      : [];
    this._rebuildProviderOrder();
  }

  // Resort purchasesByProvider from `purchases` (no cloning; same objects)
  _rebuildProviderOrder() {
    const withIdx = this.purchases.map((pu, i) => ({ pu, i }));
    withIdx.sort((A, B) => {
      const a = A.pu?.product || {};
      const b = B.pu?.product || {};

      const sA = String(a.productSupplier || '').toLowerCase();
      const sB = String(b.productSupplier || '').toLowerCase();
      if (sA !== sB) return sA < sB ? -1 : 1;

      const mA = String(a.productMaterial || '').toLowerCase();
      const mB = String(b.productMaterial || '').toLowerCase();
      if (mA !== mB) return mA < mB ? -1 : 1;

      const tA = Number(a.nominalThickness) || 0;
      const tB = Number(b.nominalThickness) || 0;
      if (tA !== tB) return tA - tB;

      const wA = Number(a.nominalWidth) || 0;
      const wB = Number(b.nominalWidth) || 0;
      if (wA !== wB) return wA - wB;

      const lA = Number(a.productLength) || 0;
      const lB = Number(b.productLength) || 0;
      return lA - lB;
    });

    this._providerOrderIdx = withIdx.map((x) => x.i);
    this.purchasesByProvider = withIdx.map((x) => x.pu); // same objects, sorted
  }

  // ---- Serialization ----
  toJSON() {
    return {
      // identity & provenance
      solutionKey: this.solutionKey,
      iterationNumber: this.iterationNumber,
      createdAt: this.createdAt,

      // canonical
      canonicalKey: this.canonicalKey,
      canonicalHash: this.canonicalHash,

      // metrics
      totalCost: this.totalCost,
      totalLengthPurchased: this.totalLengthPurchased,
      totalLengthUsed: this.totalLengthUsed,
      totalLengthUnused: this.totalLengthUnused,
      efficiency: this.efficiency,
      preference: this.preference,

      // purchases payload (chronological) + shopping-order indices
      purchases: this.purchases.map((pu) => pu.toJSON()),
      providerOrderIdx: this._providerOrderIdx.slice(),
    };
  }

  static fromJSON(o, { PurchaseClass }) {
    // `PurchaseClass` should be your clsPurchase (with fromJSON)
    const s = new clsSolution();

    // identity & provenance
    s.solutionKey = o?.solutionKey ?? '';
    s.iterationNumber = Number(o?.iterationNumber) || 0;
    s.createdAt = o?.createdAt || new Date().toISOString();

    // canonical
    s.canonicalKey = o?.canonicalKey ?? '';
    s.canonicalHash = o?.canonicalHash ?? '';

    // metrics
    s.totalCost = Number(o?.totalCost) || 0;
    s.totalLengthPurchased = Number(o?.totalLengthPurchased) || 0;
    s.totalLengthUsed = Number(o?.totalLengthUsed) || 0;
    s.totalLengthUnused = Number(o?.totalLengthUnused) || 0;
    s.efficiency = Number(o?.efficiency) || 0;
    s.preference = Number(o?.preference) || 0;

    // purchases: rebuild full objects from JSON
    const rawPurchases = Array.isArray(o?.purchases) ? o.purchases : [];
    s.purchases = rawPurchases.map((dto) => PurchaseClass.fromJSON(dto));

    // restore shopping-order view (same objects, re-ordered)
    s._providerOrderIdx = Array.isArray(o?.providerOrderIdx)
      ? o.providerOrderIdx.slice()
      : [];
    if (
      s._providerOrderIdx.length === s.purchases.length &&
      s.purchases.length > 0
    ) {
      s.purchasesByProvider = s._providerOrderIdx
        .map((i) => s.purchases[i])
        .filter(Boolean);
    } else {
      // fallback: recompute if indices missing/mismatched
      s._rebuildProviderOrder();
    }

    return s;
  }
}

//export default clsSolution;

class clsReportPiece {
  constructor() {
    // Core identity
    this.key = ''; // original piece key
    this.pieceName = '';
    this.pieceType = '';
    this.pieceMaterial = '';
    this.pieceLength = 0;
    this.nominalWidth = 0;
    this.nominalThickness = 0;

    // Provisioning info
    this.pieceNumberRequired = 0;
    this.pieceTotalNumberRequired = 0;
    this.pieceNumberProvisioned = 0;
    this.pieceNumberCut = 0;

    // Traceability
    this.piecePurchaseKey = '';
    this.pieceNotes = '';

    // Extra fields used only during reporting
    this.tag = '';
    this.shoplistDOMptr = null;
    this.MandMDOMptr = null;

    // For Measure and Mark (MandM)
    this.MandMFromCutoff = 0;
    this.MandMFromUncutoff = 0;
  }
}
