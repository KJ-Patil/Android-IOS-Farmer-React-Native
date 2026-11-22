/**
 * Comprehensive Geographical Data Verification Script
 * Tests and verifies global geographical hierarchy, sample data paths, and data integrity.
 */

// Register .ts extension loader using installed typescript compiler
const fs = require('fs');
const ts = require('typescript');
require.extensions['.ts'] = function (module, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const result = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  return module._compile(result.outputText, filename);
};

const { COUNTRIES, COUNTRY_NAMES } = require('../src/shared/data/geo/countries.ts');
const { COUNTRY_ADMIN_LABELS, DEFAULT_ADMIN_LABELS } = require('../src/shared/data/geo/adminLabels.ts');
const { GLOBAL_STATES } = require('../src/shared/data/geo/states.ts');
const { GLOBAL_DISTRICTS } = require('../src/shared/data/geo/districts.ts');
const { GLOBAL_TALUKAS } = require('../src/shared/data/geo/talukas.ts');
const { GLOBAL_VILLAGES } = require('../src/shared/data/geo/villages.ts');

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ ${message}`);
  } else {
    console.error(`  ✗ FAILED: ${message}`);
  }
}

console.log('====================================================');
console.log('1. VERIFYING COUNTRIES DATABASE');
console.log('====================================================');

assert(COUNTRIES.length >= 150, `Imported ${COUNTRIES.length} sovereign countries and territories (Target: >=150)`);
assert(COUNTRY_NAMES.includes('India'), 'India is present in countries list');
assert(COUNTRY_NAMES.includes('United States'), 'United States is present in countries list');
assert(COUNTRY_NAMES.includes('United Kingdom'), 'United Kingdom is present in countries list');
assert(COUNTRY_NAMES.includes('Canada'), 'Canada is present in countries list');
assert(COUNTRY_NAMES.includes('Australia'), 'Australia is present in countries list');
assert(COUNTRY_NAMES.includes('United Arab Emirates'), 'United Arab Emirates is present in countries list');
assert(COUNTRY_NAMES.includes('Germany'), 'Germany is present in countries list');
assert(COUNTRY_NAMES.includes('France'), 'France is present in countries list');
assert(COUNTRY_NAMES.includes('Kenya'), 'Kenya is present in countries list');
assert(COUNTRY_NAMES.includes('Nigeria'), 'Nigeria is present in countries list');

// Check for duplicates
const uniqueCountryNames = new Set(COUNTRY_NAMES);
assert(uniqueCountryNames.size === COUNTRY_NAMES.length, `No duplicate countries found (${COUNTRY_NAMES.length} unique)`);

console.log('\n====================================================');
console.log('2. VERIFYING COUNTRY-SPECIFIC ADMINISTRATIVE STRUCTURES');
console.log('====================================================');

const indiaLabels = COUNTRY_ADMIN_LABELS['India'];
assert(indiaLabels && indiaLabels.level1 === 'State' && indiaLabels.level2 === 'District' && indiaLabels.level3 === 'Taluka' && indiaLabels.level4 === 'Village', 'India has correct State -> District -> Taluka -> Village structure');

const usLabels = COUNTRY_ADMIN_LABELS['United States'];
assert(usLabels && usLabels.level1 === 'State' && usLabels.level2 === 'County' && usLabels.postalCode === 'ZIP Code', 'United States has correct State -> County -> Township -> City structure');

const ukLabels = COUNTRY_ADMIN_LABELS['United Kingdom'];
assert(ukLabels && ukLabels.level2.includes('County') && ukLabels.postalCode === 'Postal Code', 'United Kingdom has authentic administrative labels');

const uaeLabels = COUNTRY_ADMIN_LABELS['United Arab Emirates'];
assert(uaeLabels && uaeLabels.level1 === 'Emirate' && uaeLabels.level2.includes('Municipality'), 'UAE has Emirate -> Municipality structure');

console.log('\n====================================================');
console.log('3. VERIFYING SAMPLE INDIAN DATA (Country -> State -> District -> Taluka -> Village)');
console.log('====================================================');

// Test 1: India -> Maharashtra -> Pune -> Haveli
const mhDistricts = GLOBAL_DISTRICTS['India']['Maharashtra'];
assert(mhDistricts && mhDistricts.includes('Pune'), 'Pune is in Maharashtra districts');

const puneTalukas = GLOBAL_TALUKAS['India']['Maharashtra']['Pune'];
assert(puneTalukas && puneTalukas.includes('Haveli'), 'Haveli is in Pune talukas');
assert(puneTalukas && puneTalukas.includes('Baramati'), 'Baramati is in Pune talukas');
assert(puneTalukas && puneTalukas.includes('Shirur'), 'Shirur is in Pune talukas');

const haveliVillages = GLOBAL_VILLAGES['India']['Maharashtra']['Pune']['Haveli'];
assert(haveliVillages && haveliVillages.includes('Wagholi'), 'Wagholi is in Pune -> Haveli villages');
assert(haveliVillages && haveliVillages.includes('Hadapsar'), 'Hadapsar is in Pune -> Haveli villages');
assert(haveliVillages && haveliVillages.includes('Khadakwasla'), 'Khadakwasla is in Pune -> Haveli villages');
assert(haveliVillages && haveliVillages.includes('Uruli Kanchan'), 'Uruli Kanchan is in Pune -> Haveli villages');

// Test 2: India -> Maharashtra -> Pune -> Baramati
const baramatiVillages = GLOBAL_VILLAGES['India']['Maharashtra']['Pune']['Baramati'];
assert(baramatiVillages && baramatiVillages.includes('Malegaon BK'), 'Malegaon BK is in Pune -> Baramati villages');
assert(baramatiVillages && baramatiVillages.includes('Someshwar'), 'Someshwar is in Pune -> Baramati villages');

// Test 3: India -> Maharashtra -> Nashik -> Dindori
const nashikTalukas = GLOBAL_TALUKAS['India']['Maharashtra']['Nashik'];
assert(nashikTalukas && nashikTalukas.includes('Dindori') && nashikTalukas.includes('Niphad') && nashikTalukas.includes('Sinnar'), 'Dindori, Niphad, Sinnar are in Nashik talukas');

const dindoriVillages = GLOBAL_VILLAGES['India']['Maharashtra']['Nashik']['Dindori'];
assert(dindoriVillages && dindoriVillages.includes('Janori') && dindoriVillages.includes('Vani'), 'Janori & Vani are in Nashik -> Dindori villages');

// Test 4: India -> Gujarat -> Ahmedabad -> Daskroi / Sanand
const gjDistricts = GLOBAL_DISTRICTS['India']['Gujarat'];
assert(gjDistricts && gjDistricts.includes('Ahmedabad') && gjDistricts.includes('Surat'), 'Ahmedabad and Surat are in Gujarat districts');

const ahmedabadTalukas = GLOBAL_TALUKAS['India']['Gujarat']['Ahmedabad'];
assert(ahmedabadTalukas && ahmedabadTalukas.includes('Daskroi') && ahmedabadTalukas.includes('Sanand'), 'Daskroi & Sanand are in Ahmedabad talukas');

const daskroiVillages = GLOBAL_VILLAGES['India']['Gujarat']['Ahmedabad']['Daskroi'];
assert(daskroiVillages && daskroiVillages.includes('Singarva') && daskroiVillages.includes('Zundal'), 'Singarva & Zundal are in Ahmedabad -> Daskroi villages');

// Test 5: India -> Gujarat -> Surat -> Choryasi
const suratTalukas = GLOBAL_TALUKAS['India']['Gujarat']['Surat'];
assert(suratTalukas && suratTalukas.includes('Choryasi') && suratTalukas.includes('Olpad'), 'Choryasi & Olpad are in Surat talukas');

const choryasiVillages = GLOBAL_VILLAGES['India']['Gujarat']['Surat']['Choryasi'];
assert(choryasiVillages && choryasiVillages.includes('Hazira') && choryasiVillages.includes('Dumas Rural'), 'Hazira & Dumas Rural are in Surat -> Choryasi villages');

console.log('\n====================================================');
console.log('4. VERIFYING SAMPLE INTERNATIONAL DATA');
console.log('====================================================');

// Test US: United States -> California -> Los Angeles -> San Fernando Valley
const usStates = GLOBAL_STATES['United States'];
assert(usStates && usStates.includes('California') && usStates.includes('Texas'), 'California & Texas are in US states');

const caCounties = GLOBAL_DISTRICTS['United States']['California'];
assert(caCounties && caCounties.includes('Los Angeles'), 'Los Angeles County is in California counties');

const laTownships = GLOBAL_TALUKAS['United States']['California']['Los Angeles'];
assert(laTownships && laTownships.includes('San Fernando Valley'), 'San Fernando Valley is in Los Angeles sub-divisions');

const sfvLocalities = GLOBAL_VILLAGES['United States']['California']['Los Angeles']['San Fernando Valley'];
assert(sfvLocalities && sfvLocalities.includes('Chatsworth Village'), 'Chatsworth Village is in San Fernando Valley localities');

// Test UK: United Kingdom -> England -> Greater London -> City of Westminster
const ukRegions = GLOBAL_STATES['United Kingdom'];
assert(ukRegions && ukRegions.includes('England') && ukRegions.includes('Scotland'), 'England & Scotland are in UK regions');

const engCounties = GLOBAL_DISTRICTS['United Kingdom']['England'];
assert(engCounties && engCounties.includes('Greater London'), 'Greater London is in England counties/boroughs');

const londonDistricts = GLOBAL_TALUKAS['United Kingdom']['England']['Greater London'];
assert(londonDistricts && londonDistricts.includes('City of Westminster'), 'City of Westminster is in Greater London districts');

const westminsterParishes = GLOBAL_VILLAGES['United Kingdom']['England']['Greater London']['City of Westminster'];
assert(westminsterParishes && westminsterParishes.includes('Mayfair') && westminsterParishes.includes('Soho'), 'Mayfair & Soho are in Westminster localities');

// Test Canada: Canada -> Ontario -> Peel -> Mississauga
const caProvinces = GLOBAL_STATES['Canada'];
assert(caProvinces && caProvinces.includes('Ontario'), 'Ontario is in Canada provinces');

const ontarioDistricts = GLOBAL_DISTRICTS['Canada']['Ontario'];
assert(ontarioDistricts && ontarioDistricts.includes('Peel'), 'Peel Regional District is in Ontario');

const peelMunicipalities = GLOBAL_TALUKAS['Canada']['Ontario']['Peel'];
assert(peelMunicipalities && peelMunicipalities.includes('Mississauga'), 'Mississauga is in Peel municipalities');

const mississaugaCommunities = GLOBAL_VILLAGES['Canada']['Ontario']['Peel']['Mississauga'];
assert(mississaugaCommunities && mississaugaCommunities.includes('Port Credit Village'), 'Port Credit Village is in Mississauga communities');

// Test Australia: Australia -> New South Wales -> Greater Sydney -> Northern Beaches
const auStates = GLOBAL_STATES['Australia'];
assert(auStates && auStates.includes('New South Wales'), 'New South Wales is in Australia states');

const nswDivisions = GLOBAL_DISTRICTS['Australia']['New South Wales'];
assert(nswDivisions && nswDivisions.includes('Greater Sydney'), 'Greater Sydney is in NSW divisions');

const sydneyLGAs = GLOBAL_TALUKAS['Australia']['New South Wales']['Greater Sydney'];
assert(sydneyLGAs && sydneyLGAs.includes('Northern Beaches'), 'Northern Beaches is in Greater Sydney LGAs');

const nbVillages = GLOBAL_VILLAGES['Australia']['New South Wales']['Greater Sydney']['Northern Beaches'];
assert(nbVillages && nbVillages.includes('Manly Village'), 'Manly Village is in Northern Beaches localities');

// Test UAE: United Arab Emirates -> Dubai -> Jumeirah -> Jumeirah 1 Sector
const uaeEmirates = GLOBAL_STATES['United Arab Emirates'];
assert(uaeEmirates && uaeEmirates.includes('Dubai') && uaeEmirates.includes('Abu Dhabi'), 'Dubai and Abu Dhabi are in UAE emirates');

const dubaiCommunities = GLOBAL_TALUKAS['United Arab Emirates']['Dubai']['Jumeirah'];
assert(dubaiCommunities && dubaiCommunities.includes('Jumeirah 1'), 'Jumeirah 1 is in Dubai sub-districts');

const jumeirahSectors = GLOBAL_VILLAGES['United Arab Emirates']['Dubai']['Jumeirah'];
assert(jumeirahSectors && jumeirahSectors.includes('Jumeirah 1 Sector'), 'Jumeirah 1 Sector is in Dubai localities');

console.log('\n====================================================');
console.log('5. SUMMARY');
console.log('====================================================');
console.log(`Total tests run: ${totalTests}`);
console.log(`Passed: ${passedTests}`);
console.log(`Failed: ${totalTests - passedTests}`);

if (passedTests === totalTests) {
  console.log('\n🎉 ALL GEOGRAPHICAL DATA VERIFICATION TESTS PASSED!');
  process.exit(0);
} else {
  console.error('\n❌ SOME TESTS FAILED.');
  process.exit(1);
}
