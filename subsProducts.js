//
// **********************
// * loadSampleProducts *
// **********************
// a const samples[] will be an array that holds clsProducts that are
// 'hardcoded' as samples just to populate the Products table
//
// after creating the objects, a flag is set to indicate to the user that
// a SAVE needs to be performed
//
// the global Products[] are assigned whatever is in samples

function loadSampleProducts() {
  const samples = [
    new clsProduct({
      key: 'P099',
      provider: 'Home Depot',
      type: 'default 1x6',
      nominalThickness: 1,
      nominalWidth: 6,
      length: 96,
      cost: 10.24,
      preference: 'Preferred',
      notes: 'Good for face frames',
      isLimited: false,
      material: 'pine',
      lookupURL:
        'https://www.homedepot.com/p/1-in-x-6-in-x-8-ft-Premium-Kiln-Dried-Square-Edge-Whitewood-Common-Softwood-Boards-Board-914770/100028725',
    }),
    new clsProduct({
      key: 'P022',
      provider: 'Menards',
      type: 'default 2x6',
      nominalThickness: 2,
      nominalWidth: 6,
      length: 96,
      cost: 61.4,
      preference: 'Avoid',
      notes: 'Rough grain',
      isLimited: false,
      limitNumber: 0,
      material: 'oak',
      lookupURL:
        'https://www.menards.com/main/building-materials/lumber-boards/hardwood-lumber-boards/mastercraft-reg-2-x-6-red-oak-lumber/1048870/p-1444421987140-c-10067.htm',
    }),
    new clsProduct({
      key: 'P001',
      provider: 'Lowes',
      type: 'default 1x2',
      nominalThickness: 1,
      nominalWidth: 2,
      length: 96,
      cost: 10.99,
      preference: 'Neutral',
      notes: 'Stable stock',
      isLimited: false,
      material: 'maple',
      lookupURL:
        'https://www.lowes.com/pd/Ornamental-Common-1-in-x-2-in-x-8-ft-Actual-0-4375-in-x-1-5-in-x-8-ft-Maple-Board/1000746484',
    }),
  ];
  // make the assignment to global and set flag to save
  products = samples; // or push into your working collection
  console.log(`🧪 Created ${products.length} sample products`);
  sortProducts();
  librarySaveEligible = true;
}

function loadProductLibrary() {
  console.log('🔧 in loadProductLibrary');

  // Helper: Convert plain objects to clsProduct instances
  const hydrateProducts = (data) =>
    data
      .map((obj, idx) => {
        try {
          const p = new clsProduct();
          Object.assign(p, obj);
          return p;
        } catch (err) {
          console.warn(`❌ Skipping product at index ${idx}: ${err.message}`);
          return null;
        }
      })
      .filter((p) => p !== null);

  // 1. Try localStorage
  const data = localStorage.getItem('products');
  if (data) {
    const parsed = JSON.parse(data);
    products = hydrateProducts(parsed);
    console.log(`✅ Loaded ${products.length} products from localStorage`);
    reKeyProducts(products, 'PR', 'productKey');
    console.log('🔑 Rekeyed products loaded from localStorage');
    sortProducts();
    return;
  }

  // 2. Try products.json
  console.log('⚠️ No products in localStorage — trying products.json');
  fetch('products.json')
    .then((res) => {
      if (!res.ok) throw new Error('products.json not found');
      return res.json();
    })
    .then((json) => {
      products = hydrateProducts(json);
      console.log(`📁 Loaded ${products.length} products from products.json`);
      reKeyProducts(products, 'PR', 'productKey');
      console.log('🔑 Rekeyed products loaded from products.json');
    })
    .catch((err) => {
      console.warn('❌ Failed to load from products.json. Using sample data.');
      //wmAlert('No saved products found. Loading sample data.');
      loadSampleProducts();
      console.log(`🧪 Loaded ${products.length} sample products`);
      reKeyProducts(products, 'PR', 'productKey');
      console.log('🔑 Rekeyed products loaded from sample products');
      sortProducts();
    });

  if (products.length > 0) {
    sortProducts();
  }
}

function isStrandedProduct(product, pieces = []) {
  const hasType =
    typeof product.productType === 'string' &&
    product.productType.trim() !== '';
  const hasMaterial =
    typeof product.productMaterial === 'string' &&
    product.productMaterial.trim() !== '';
  const hasNominals =
    typeof product.nominalThickness === 'number' &&
    typeof product.nominalWidth === 'number';

  // Fully unusable: no type and no material
  if (!hasType && !hasMaterial)
    return '❌ Missing both type and material — cannot be matched';

  // Material is missing — warn now
  if (!hasMaterial)
    return '⚠️ Missing material — will only match pieces with no material';

  // Nominals missing — soft warning, still usable
  if (!hasNominals)
    return '⚠️ Missing nominal dimensions — will match only on type + material';

  // Everything important is present
  return null;
}
