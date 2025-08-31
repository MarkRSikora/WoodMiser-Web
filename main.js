//
// **********
// * onload *
// **********
// On loading the application, we need to load products regardless of which mode the user will select
window.onload = () => {
  console.log('🌱 WoodMiser is initializing...');
  loadProductLibrary(); // ✅ This loads products from localStorage, file, or fallback
  loadPieceLibrary();
  initWoodMiser(); // brings up the main screen
};
//
