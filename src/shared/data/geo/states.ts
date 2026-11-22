import { INDIAN_STATES } from '../indianStates';

/**
 * Global States / Provinces / Regions mapping (Country -> Level 1 Admin Units)
 */
export const GLOBAL_STATES: Record<string, string[]> = {
  India: INDIAN_STATES,
  'United States': [
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California',
    'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia',
    'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
    'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland',
    'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri',
    'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey',
    'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
    'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina',
    'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont',
    'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
    'District of Columbia', 'Puerto Rico',
  ],
  'United Kingdom': [
    'England', 'Scotland', 'Wales', 'Northern Ireland',
    'Greater London', 'South East', 'North West', 'West Midlands',
    'Yorkshire and the Humber', 'East Midlands', 'South West',
    'East of England', 'North East',
  ],
  Canada: [
    'Ontario', 'Quebec', 'British Columbia', 'Alberta',
    'Manitoba', 'Saskatchewan', 'Nova Scotia', 'New Brunswick',
    'Newfoundland and Labrador', 'Prince Edward Island',
    'Northwest Territories', 'Yukon', 'Nunavut',
  ],
  Australia: [
    'New South Wales', 'Victoria', 'Queensland',
    'Western Australia', 'South Australia', 'Tasmania',
    'Australian Capital Territory', 'Northern Territory',
  ],
  'United Arab Emirates': [
    'Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman',
    'Umm Al-Quwain', 'Ras Al Khaimah', 'Fujairah',
  ],
  Germany: [
    'Bavaria', 'Baden-Württemberg', 'North Rhine-Westphalia', 'Hesse',
    'Lower Saxony', 'Saxony', 'Rhineland-Palatinate', 'Berlin',
    'Schleswig-Holstein', 'Brandenburg', 'Saxony-Anhalt', 'Thuringia',
    'Hamburg', 'Mecklenburg-Vorpommern', 'Saarland', 'Bremen',
  ],
  France: [
    'Île-de-France', 'Auvergne-Rhône-Alpes', 'Nouvelle-Aquitaine',
    'Occitanie', 'Hauts-de-France', 'Provence-Alpes-Côte d\'Azur',
    'Grand Est', 'Pays de la Loire', 'Brittany', 'Normandy',
    'Bourgogne-Franche-Comté', 'Centre-Val de Loire', 'Corsica',
  ],
  Japan: [
    'Tokyo', 'Kanagawa', 'Osaka', 'Aichi', 'Saitama',
    'Chiba', 'Hyogo', 'Hokkaido', 'Fukuoka', 'Shizuoka',
    'Ibaraki', 'Hiroshima', 'Kyoto', 'Miyagi', 'Niigata',
    'Nagano', 'Gifu', 'Gunma', 'Tochigi', 'Okayama',
    'Kumamoto', 'Kagoshima', 'Okinawa',
  ],
  China: [
    'Guangdong', 'Jiangsu', 'Shandong', 'Zhejiang', 'Henan',
    'Sichuan', 'Hubei', 'Hunan', 'Hebei', 'Anhui',
    'Fujian', 'Shaanxi', 'Jiangxi', 'Liaoning', 'Yunnan',
    'Guangxi', 'Shanxi', 'Guizhou', 'Chongqing', 'Jilin',
    'Heilongjiang', 'Xinjiang', 'Gansu', 'Hainan', 'Beijing',
    'Tianjin', 'Shanghai',
  ],
  Brazil: [
    'São Paulo', 'Rio de Janeiro', 'Minas Gerais', 'Bahia',
    'Paraná', 'Rio Grande do Sul', 'Pernambuco', 'Ceará',
    'Pará', 'Santa Catarina', 'Maranhão', 'Goiás',
    'Amazonas', 'Espírito Santo', 'Paraíba', 'Mato Grosso',
    'Distrito Federal', 'Mato Grosso do Sul',
  ],
  'South Africa': [
    'Gauteng', 'KwaZulu-Natal', 'Western Cape', 'Eastern Cape',
    'Limpopo', 'Mpumalanga', 'North West', 'Free State', 'Northern Cape',
  ],
  Kenya: [
    'Nairobi', 'Mombasa', 'Kiambu', 'Nakuru', 'Kisumu',
    'Uasin Gishu', 'Machakos', 'Meru', 'Kilifi', 'Kakamega',
    'Nyeri', 'Kajiado', 'Murang\'a', 'Kisii', 'Bungoma',
    'Kericho', 'Homa Bay', 'Garissa', 'Kitui', 'Laikipia',
  ],
  Nigeria: [
    'Lagos', 'Kano', 'Rivers', 'Kaduna', 'Oyo',
    'Katsina', 'Delta', 'Ogun', 'Anambra', 'Edo',
    'Imo', 'Borno', 'Plateau', 'Bauchi', 'Ondo',
    'Akwa Ibom', 'Benue', 'Niger', 'Enugu', 'Osun', 'FCT Abuja',
  ],
  Pakistan: [
    'Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan',
    'Islamabad Capital Territory', 'Gilgit-Baltistan', 'Azad Jammu and Kashmir',
  ],
  Bangladesh: [
    'Dhaka', 'Chittagong', 'Rajshahi', 'Khulna',
    'Barisal', 'Sylhet', 'Rangpur', 'Mymensingh',
  ],
  Nepal: [
    'Koshi Province', 'Madhesh Province', 'Bagmati Province',
    'Gandaki Province', 'Lumbini Province', 'Karnali Province',
    'Sudurpashchim Province',
  ],
  'Sri Lanka': [
    'Western Province', 'Central Province', 'Southern Province',
    'Northern Province', 'Eastern Province', 'North Western Province',
    'North Central Province', 'Uva Province', 'Sabaragamuwa Province',
  ],
  Indonesia: [
    'Jakarta', 'West Java', 'Central Java', 'East Java',
    'Banten', 'North Sumatra', 'South Sumatra', 'Riau',
    'Bali', 'West Nusa Tenggara', 'South Sulawesi', 'Yogyakarta',
  ],
  Malaysia: [
    'Selangor', 'Johor', 'Sabah', 'Sarawak', 'Perak',
    'Kedah', 'Penang', 'Kelantan', 'Pahang', 'Terengganu',
    'Negeri Sembilan', 'Malacca', 'Kuala Lumpur',
  ],
  Singapore: [
    'Central Region', 'East Region', 'North Region', 'North-East Region', 'West Region',
  ],
  'New Zealand': [
    'Auckland', 'Canterbury', 'Wellington', 'Waikato',
    'Bay of Plenty', 'Manawatu-Wanganui', 'Otago', 'Hawke\'s Bay',
  ],
  Mexico: [
    'Mexico City', 'Jalisco', 'Nuevo León', 'State of Mexico',
    'Puebla', 'Guanajuato', 'Veracruz', 'Baja California',
    'Chihuahua', 'Sonora', 'Yucatán', 'Querétaro',
  ],
  Italy: [
    'Lombardy', 'Lazio', 'Campania', 'Veneto', 'Sicily',
    'Piedmont', 'Emilia-Romagna', 'Puglia', 'Tuscany', 'Liguria',
  ],
  Spain: [
    'Andalusia', 'Catalonia', 'Community of Madrid', 'Valencian Community',
    'Galicia', 'Castile and León', 'Basque Country', 'Canary Islands',
  ],
  Netherlands: [
    'South Holland', 'North Holland', 'North Brabant', 'Gelderland',
    'Utrecht', 'Overijssel', 'Limburg', 'Friesland', 'Groningen',
  ],
  Switzerland: [
    'Zurich', 'Bern', 'Vaud', 'Aargau', 'St. Gallen',
    'Geneva', 'Lucerne', 'Ticino', 'Valais', 'Basel',
  ],
  Turkey: [
    'Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya',
    'Adana', 'Konya', 'Gaziantep', 'Sanliurfa', 'Kocaeli',
  ],
  Egypt: [
    'Cairo', 'Giza', 'Alexandria', 'Dakahlia', 'Red Sea',
    'Beheira', 'Faiyum', 'Gharbia', 'Ismailia', 'Suez', 'Aswan',
  ],
  Argentina: [
    'Buenos Aires', 'Córdoba', 'Santa Fe', 'Mendoza', 'Tucumán',
    'Entre Ríos', 'Salta', 'Misiones', 'Autonomous City of Buenos Aires',
  ],
  Philippines: [
    'Metro Manila', 'Calabarzon', 'Central Luzon', 'Central Visayas',
    'Western Visayas', 'Davao Region', 'Ilocos Region', 'Bicol Region',
  ],
  Thailand: [
    'Bangkok', 'Chiang Mai', 'Nakhon Ratchasima', 'Nonthaburi',
    'Chonburi', 'Surat Thani', 'Khon Kaen', 'Phuket',
  ],
  Vietnam: [
    'Hanoi', 'Ho Chi Minh City', 'Da Nang', 'Hai Phong', 'Can Tho',
    'Binh Duong', 'Dong Nai', 'Quang Ninh', 'Lam Dong',
  ],
  'Saudi Arabia': [
    'Riyadh', 'Makkah', 'Eastern Province', 'Madinah', 'Asir',
    'Tabuk', 'Al-Qassim', 'Hail', 'Jazan', 'Najran',
  ],
};
