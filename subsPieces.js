//
// *********************
// * loadSamplePieces *
// *********************
// a const samples[] will be an array that holds clsPieces that are
// 'hardcoded' as samples just to populate the Pieces table
//
// after creating the objects, a flag is set to indicate to the user that
// a SAVE needs to be performed
//
// the global Pieces[] are assigned whatever is in samples

function loadSamplePieces() {
  const samples = [
    new clsPiece({
      key: 'P001',
      name: 'stile stock',
      type: '1x2',
      material: 'maple',
      nominalThickness: 1,
      nominalWidth: 2,
      length: 30,
      numberRequired: 3,
      notes: 'Stable stock',
    }),
    new clsPiece({
      key: 'P002',
      name: 'rail stock',
      type: '1x6',
      material: 'pine',
      nominalThickness: 1,
      nominalWidth: 6,
      length: 36,
      numberRequired: 2,
      notes: 'notes for rail stock',
    }),
    new clsPiece({
      key: 'P003',
      name: 'apron',
      type: '2x6',
      material: 'oak',
      nominalThickness: 2,
      nominalWidth: 6,
      length: 48,
      numberRequired: 1,
      notes: 'notes for apron',
    }),
  ];

  pieces = samples;
  console.log('🧪 Sample pieces loaded:', pieces);

  // make the assignment to global and set flag to save
  pieces = samples; // or push into your working collection
  console.log(`🧪 Created ${pieces.length} sample pieces`);
  console.log('🧪 Sample pieces loaded:', pieces);
  sortPieces();
}

// Helper: Convert plain objects to clsPiece instances
const hydratePieces = (arr) =>
  arr
    .map((obj, idx) => {
      try {
        return typeof clsPiece.fromJSON === 'function'
          ? clsPiece.fromJSON(obj)
          : new clsPiece(obj); // ensures numeric coercions run
      } catch (err) {
        console.warn(`❌ Skipping piece at index ${idx}: ${err.message}`);
        return null;
      }
    })
    .filter(Boolean);

function loadPieceLibrary() {
  console.log('🔧 in loadPieceLibrary');

  // 1. Try localStorage
  const stored = localStorage.getItem('pieces');
  if (stored) {
    const parsed = JSON.parse(stored);
    pieces = hydratePieces(parsed);
    console.log(`✅ Loaded ${pieces.length} pieces from localStorage`);
    reKeyPieces(pieces, 'PI', 'key');
    console.log('🔑 ReKeyed pieces loaded from localStorage');
    sortPieces();
    return;
  }

  // 2. Try pieces.json
  console.log('⚠️ No pieces in localStorage — trying pieces.json');
  fetch('pieces.json')
    .then((res) => {
      if (!res.ok) throw new Error('pieces.json not found');
      return res.json();
    })
    .then((json) => {
      pieces = hydratePieces(json);
      console.log(`📁 Loaded ${pieces.length} pieces from pieces.json`);
      reKeyPieces(pieces, 'PI', 'key');
      console.log('🔑 ReKeyed pieces loaded from pieces.json');
      sortPieces();
    })
    .catch((err) => {
      console.warn('❌ Failed to load from pieces.json. Using sample data.');
      //wmAlert('No saved pieces found. Loading sample data.');
      loadSamplePieces();
      console.log(`🧪 Loaded ${pieces.length} sample pieces`);
      reKeyPieces(pieces, 'PI', 'key');
      console.log('🔑 ReKeyed pieces loaded from sample pieces');
      sortPieces();
    });

  if (pieces.length > 0) {
    sortPieces();
  }
}

// Checks whether a piece is "stranded" (no matching product long enough to provision it)
function isStrandedPiece(piece, products = [], options = {}) {
  const {
    kerfInches = 0, // allowance per cut
    trimAllowanceInches = 0, // extra margin for safety
    requireType = false, // require matching type as well as material/dims
    nominalTolerance = 0, // allow wiggle room for nominal dimensions
  } = options;

  // --- basic field checks ---
  const type = piece?.pieceType?.trim?.() ?? '';
  const mat = piece?.material?.trim?.() ?? ''; // <-- was piece.pieceMaterial
  const thk = Number(piece?.nominalThickness);
  const wid = Number(piece?.nominalWidth);
  const need = Number(piece?.pieceLength ?? 0); // <-- drop piece.length fallback

  const hasType = type.length > 0;
  const hasMaterial = mat.length > 0;
  const hasNominals = Number.isFinite(thk) && Number.isFinite(wid);
  const hasLength = Number.isFinite(need) && need > 0;

  if (!hasMaterial && !hasType)
    return '❌ Piece missing both type and material — cannot be matched';

  if (!hasMaterial)
    return '⚠️ Piece missing material — will only match products with no material';

  if (!hasNominals)
    return (
      '⚠️ Piece missing nominal dimensions — match limited to material' +
      (requireType ? ' + type' : '')
    );

  if (!hasLength)
    return '⚠️ Piece length missing or invalid — cannot verify provisioning';

  // --- match products by metadata ---
  const metaMatch = (prod) => {
    const pType = prod?.productType?.trim?.() ?? '';
    const pMat = prod?.productMaterial?.trim?.() ?? '';
    const pThk = Number(prod?.nominalThickness);
    const pWid = Number(prod?.nominalWidth);

    const typeOK = requireType ? pType === type : true;
    const matOK = pMat === mat;
    const thkOK =
      Number.isFinite(pThk) && Math.abs(pThk - thk) <= nominalTolerance;
    const widOK =
      Number.isFinite(pWid) && Math.abs(pWid - wid) <= nominalTolerance;

    return typeOK && matOK && thkOK && widOK;
  };

  const candidates = products.filter(metaMatch);
  if (candidates.length === 0)
    return (
      '🚫 No products share the same material and nominal dimensions' +
      (requireType ? ' (and type)' : '')
    );

  // --- length sufficiency check ---
  const neededWithOverhead = need + kerfInches + trimAllowanceInches;

  const canProvision = candidates.some((prod) => {
    const pLen = Number(prod?.productLength ?? prod?.length ?? 0);
    return Number.isFinite(pLen) && pLen >= neededWithOverhead;
  });

  if (!canProvision) {
    const best = Math.max(
      ...candidates
        .map((p) => Number(p?.productLength ?? p?.length ?? 0))
        .filter(Number.isFinite)
    );
    return `⛔ No product is long enough. Need ≥ ${neededWithOverhead.toFixed(
      2
    )}", best available is ${
      isFinite(best) ? best.toFixed(2) + '"' : 'unknown length'
    }.`;
  }

  // All good
  return null;
}
