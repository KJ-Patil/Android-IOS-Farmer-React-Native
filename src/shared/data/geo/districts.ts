import { INDIAN_DISTRICTS } from '../indianDistricts';

/**
 * Global Districts / Counties / Level 2 Admin Units mapping
 * Structured as Country -> State -> District[]
 */
export const GLOBAL_DISTRICTS: Record<string, Record<string, string[]>> = {
  India: INDIAN_DISTRICTS,

  'United States': {
    California: [
      'Los Angeles', 'San Diego', 'Orange', 'Riverside', 'San Bernardino',
      'Santa Clara', 'Alameda', 'Sacramento', 'Contra Costa', 'Fresno',
      'Kern', 'San Francisco', 'Ventura', 'San Joaquin', 'Stanislaus',
      'Sonoma', 'Tulare', 'Santa Barbara', 'Monterey', 'Solano',
    ],
    Texas: [
      'Harris', 'Dallas', 'Tarrant', 'Bexar', 'Travis',
      'Collin', 'Denton', 'Hidalgo', 'El Paso', 'Fort Bend',
      'Montgomery', 'Williamson', 'Cameron', 'Nueces', 'Brazoria',
    ],
    'New York': [
      'New York (Manhattan)', 'Kings (Brooklyn)', 'Queens', 'Bronx', 'Richmond (Staten Island)',
      'Nassau', 'Suffolk', 'Westchester', 'Erie', 'Monroe',
      'Onondaga', 'Orange', 'Rockland', 'Albany', 'Dutchess',
    ],
    Florida: [
      'Miami-Dade', 'Broward', 'Palm Beach', 'Hillsborough', 'Orange',
      'Pinellas', 'Duval', 'Lee', 'Polk', 'Brevard', 'Volusia',
    ],
    Illinois: [
      'Cook', 'DuPage', 'Lake', 'Will', 'Kane',
      'McHenry', 'Winnebago', 'Madison', 'St. Clair', 'Champaign',
    ],
    Washington: [
      'King', 'Pierce', 'Snohomish', 'Spokane', 'Clark',
      'Thurston', 'Kitsap', 'Yakima', 'Whatcom', 'Benton',
    ],
  },

  'United Kingdom': {
    England: [
      'Greater London', 'Greater Manchester', 'West Midlands', 'West Yorkshire',
      'Hampshire', 'Surrey', 'Kent', 'Essex', 'Lancashire',
      'Merseyside', 'South Yorkshire', 'Tyne and Wear', 'Hertfordshire',
      'Norfolk', 'North Yorkshire', 'Devon', 'Staffordshire', 'Nottinghamshire',
    ],
    Scotland: [
      'City of Glasgow', 'City of Edinburgh', 'Fife', 'North Lanarkshire',
      'South Lanarkshire', 'Aberdeenshire', 'Highland', 'Aberdeen City',
      'Renfrewshire', 'Falkirk', 'Dumfries and Galloway', 'Dundee City',
    ],
    Wales: [
      'Cardiff', 'Swansea', 'Rhondda Cynon Taf', 'Carmarthenshire',
      'Caerphilly', 'Flintshire', 'Newport', 'Bridgend', 'Neath Port Talbot',
    ],
    'Northern Ireland': [
      'Belfast', 'Armagh City, Banbridge and Craigavon', 'Derry City and Strabane',
      'Newry, Mourne and Down', 'Lisburn and Castlereagh', 'Antrim and Newtownabbey',
    ],
  },

  Canada: {
    Ontario: [
      'Toronto', 'Peel', 'York', 'Ottawa', 'Durham',
      'Halton', 'Waterloo', 'Simcoe', 'Niagara', 'Hamilton',
      'Middlesex', 'Essex', 'Haliburton', 'Hastings', 'Sudbury',
    ],
    Quebec: [
      'Montreal', 'Quebec City', 'Laval', 'Gatineau', 'Longueuil',
      'Sherbrooke', 'Saguenay', 'Levis', 'Trois-Rivieres', 'Terrebonne',
    ],
    'British Columbia': [
      'Metro Vancouver', 'Capital', 'Fraser Valley', 'Central Okanagan',
      'Nanaimo', 'Thompson-Nicola', 'Cowichan Valley', 'Prince George',
    ],
    Alberta: [
      'Calgary Region', 'Edmonton Region', 'Red Deer County',
      'Strathcona County', 'Rocky View County', 'Wood Buffalo',
    ],
  },

  Australia: {
    'New South Wales': [
      'Greater Sydney', 'Hunter', 'Illawarra', 'Central Coast',
      'Riverina', 'Mid North Coast', 'New England', 'Southern Highlands',
    ],
    Victoria: [
      'Greater Melbourne', 'Geelong', 'Ballarat', 'Bendigo',
      'Shepparton', 'Latrobe Valley', 'Mildura', 'Warrnambool',
    ],
    Queensland: [
      'Brisbane', 'Gold Coast', 'Sunshine Coast', 'Townsville',
      'Cairns', 'Toowoomba', 'Mackay', 'Rockhampton',
    ],
    'Western Australia': [
      'Perth Metropolitan', 'South West', 'Peel', 'Pilbara',
      'Goldfields-Esperance', 'Mid West', 'Kimberley', 'Wheatbelt',
    ],
  },

  'United Arab Emirates': {
    Dubai: [
      'Deira', 'Bur Dubai', 'Jumeirah', 'Downtown Dubai',
      'Business Bay', 'Dubai Marina', 'Al Barsha', 'Dubai South',
      'Hatta', 'Jebel Ali', 'Al Qusais', 'Nad Al Sheba',
    ],
    'Abu Dhabi': [
      'Abu Dhabi City', 'Al Ain', 'Al Dhafra', 'Yas Island',
      'Al Reem Island', 'Musaffah', 'Khalifa City', 'Madinat Zayed',
    ],
    Sharjah: [
      'Sharjah City', 'Khor Fakkan', 'Kalba', 'Al Dhaid',
      'Dibba Al-Hisn', 'Al Hamriyah', 'Al Madam',
    ],
    Ajman: ['Ajman City', 'Masfout', 'Al Manama'],
    'Ras Al Khaimah': ['RAK City', 'Al Nakheel', 'Al Hamra', 'Digdaga'],
    Fujairah: ['Fujairah City', 'Dibba Al-Fujairah', 'Al Bithnah'],
    'Umm Al-Quwain': ['UAQ City', 'Falaj Al Mualla'],
  },

  Germany: {
    Bavaria: [
      'Munich', 'Nuremberg', 'Augsburg', 'Regensburg', 'Ingolstadt',
      'Würzburg', 'Erlangen', 'Bamberg', 'Bayreuth', 'Landshut',
      'Passau', 'Aschaffenburg', 'Kempten', 'Rosenheim',
    ],
    'Baden-Württemberg': [
      'Stuttgart', 'Karlsruhe', 'Mannheim', 'Freiburg', 'Heidelberg',
      'Ulm', 'Heilbronn', 'Pforzheim', 'Reutlingen', 'Esslingen',
      'Ludwigsburg', 'Tübingen', 'Konstanz', 'Ravensburg',
    ],
    'North Rhine-Westphalia': [
      'Cologne', 'Düsseldorf', 'Dortmund', 'Essen', 'Duisburg',
      'Bochum', 'Wuppertal', 'Bielefeld', 'Bonn', 'Münster',
    ],
    Hesse: [
      'Frankfurt am Main', 'Wiesbaden', 'Kassel', 'Darmstadt',
      'Offenbach', 'Hanau', 'Gießen', 'Marburg', 'Fulda',
    ],
  },

  France: {
    'Île-de-France': [
      'Paris', 'Seine-et-Marne', 'Yvelines', 'Essonne',
      'Hauts-de-Seine', 'Seine-Saint-Denis', 'Val-de-Marne', 'Val-d\'Oise',
    ],
    'Auvergne-Rhône-Alpes': [
      'Rhône (Lyon)', 'Isère (Grenoble)', 'Haute-Savoie (Annecy)', 'Loire (Saint-Étienne)',
      'Puy-de-Dôme (Clermont-Ferrand)', 'Ain', 'Drôme', 'Savoie (Chambéry)',
    ],
    'Provence-Alpes-Côte d\'Azur': [
      'Bouches-du-Rhône (Marseille)', 'Alpes-Maritimes (Nice)', 'Var (Toulon)',
      'Vaucluse (Avignon)', 'Hautes-Alpes', 'Alpes-de-Haute-Provence',
    ],
  },

  Kenya: {
    Nairobi: ['Westlands', 'Dagoretti', 'Langata', 'Kibra', 'Roysambu', 'Kasarani', 'Embakasi', 'Starehe'],
    Kiambu: ['Thika', 'Ruiru', 'Juja', 'Githunguri', 'Kiambu Town', 'Limuru', 'Kikuyu', 'Kabete'],
    Nakuru: ['Nakuru Town East', 'Nakuru Town West', 'Naivasha', 'Gilgil', 'Molo', 'Rongai', 'Subukia'],
    Mombasa: ['Mvita', 'Nyali', 'Changamwe', 'Jomvu', 'Kisauni', 'Likoni'],
    Kisumu: ['Kisumu Central', 'Kisumu East', 'Kisumu West', 'Seme', 'Nyando', 'Muhoroni'],
  },

  Nigeria: {
    Lagos: [
      'Ikeja', 'Lagos Island', 'Lagos Mainland', 'Surulere', 'Alimosho',
      'Eti-Osa', 'Kosofe', 'Oshodi-Isolo', 'Apapa', 'Ikorodu', 'Badagry', 'Epe',
    ],
    Kano: [
      'Kano Municipal', 'Dala', 'Fagge', 'Gwale', 'Nassarawa', 'Tarauni',
    ],
    Rivers: [
      'Port Harcourt', 'Obio-Akpor', 'Eleme', 'Ikwerre', 'Oyigbo', 'Bonny',
    ],
  },

  Pakistan: {
    Punjab: [
      'Lahore', 'Faisalabad', 'Rawalpindi', 'Gujranwala', 'Multan',
      'Sialkot', 'Bahawalpur', 'Sargodha', 'Sheikhupura', 'Sahiwal', 'Jhang', 'Kasur',
    ],
    Sindh: [
      'Karachi Central', 'Karachi East', 'Karachi South', 'Karachi West', 'Malir', 'Korangi',
      'Hyderabad', 'Sukkur', 'Larkana', 'Mirpur Khas',
    ],
    'Khyber Pakhtunkhwa': [
      'Peshawar', 'Mardan', 'Abbottabad', 'Swat', 'Dera Ismail Khan', 'Kohat', 'Bannu',
    ],
  },

  Bangladesh: {
    Dhaka: [
      'Dhaka', 'Gazipur', 'Narayanganj', 'Tangail', 'Manikganj',
      'Munshiganj', 'Narsingdi', 'Faridpur', 'Gopalganj', 'Kishoreganj',
    ],
    Chittagong: [
      'Chittagong', 'Cox\'s Bazar', 'Comilla', 'Noakhali', 'Brahmanbaria',
      'Chandpur', 'Feni', 'Khagrachhari', 'Rangamati', 'Bandarban',
    ],
  },

  Nepal: {
    'Bagmati Province': [
      'Kathmandu', 'Lalitpur', 'Bhaktapur', 'Kavrepalanchok', 'Sindhupalchok',
      'Makwanpur', 'Chitwan', 'Nuwakot', 'Dhading', 'Ramechhap',
    ],
    'Gandaki Province': [
      'Kaski (Pokhara)', 'Tanahun', 'Syangja', 'Gorkha', 'Lamjung', 'Nawalpur',
    ],
    'Koshi Province': [
      'Morang (Biratnagar)', 'Sunsari (Dharan)', 'Jhapa', 'Ilam', 'Dhankuta',
    ],
  },

  'Sri Lanka': {
    'Western Province': ['Colombo', 'Gampaha', 'Kalutara'],
    'Central Province': ['Kandy', 'Matale', 'Nuwara Eliya'],
    'Southern Province': ['Galle', 'Matara', 'Hambantota'],
  },

  Singapore: {
    'Central Region': ['Downtown Core', 'Marina East', 'Marina South', 'Museum', 'Newton', 'Orchard', 'Outram', 'River Valley', 'Rochor', 'Singapore River', 'Straits View', 'Tanglin'],
    'East Region': ['Bedok', 'Changi', 'Pasir Ris', 'Paya Lebar', 'Tampines'],
    'North Region': ['Central Water Catchment', 'Lim Chu Kang', 'Mandai', 'Sembawang', 'Simpang', 'Sungei Kadut', 'Woodlands', 'Yishun'],
    'North-East Region': ['Ang Mo Kio', 'Hougang', 'North-Eastern Islands', 'Punggol', 'Seletar', 'Sengkang', 'Serangoon'],
    'West Region': ['Boon Lay', 'Bukit Batok', 'Bukit Panjang', 'Choa Chu Kang', 'Clementi', 'Jurong East', 'Jurong West', 'Pioneer', 'Tengah', 'Tuas', 'Western Islands', 'Western Water Catchment'],
  },
};
