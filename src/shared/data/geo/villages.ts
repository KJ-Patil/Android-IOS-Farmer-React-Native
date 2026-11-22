/**
 * Global Villages / Towns / Localities / Communities mapping
 * Structured as Country -> State -> District -> Taluka -> Village[]
 */
export const GLOBAL_VILLAGES: Record<string, Record<string, Record<string, Record<string, string[]>>>> = {
  India: {
    Maharashtra: {
      Pune: {
        Haveli: [
          'Wagholi', 'Hadapsar', 'Khadakwasla', 'Uruli Kanchan', 'Loni Kalbhor',
          'Manjari', 'Fursungi', 'Pisoli', 'Undri', 'Kondhwa Budruk',
          'Keshavnagar', 'Theur', 'Sortapwadi', 'Donje', 'Khanapur',
          'Kirkatwadi', 'Nanded Village', 'Shivane', 'Dhayari Rural',
          'Gorhe Budruk', 'Sinhagad', 'Kolwadi', 'Kadamwakvasti',
          'Gujar Nimbalkarwadi', 'Mangdewadi', 'Ambegaon Budruk',
        ],
        Baramati: [
          'Malegaon BK', 'Someshwar', 'Shirsuphal', 'Baramati Rural', 'Supe',
          'Morgaon', 'Songaon', 'Pandare', 'Katewadi', 'Bhavaninagar',
          'Undawadi', 'Korhale BK', 'Jalochi', 'Dorlewadi', 'Rui',
          'Sangavi', 'Gunawadi', 'Shirawali',
        ],
        Ambegaon: [
          'Manchar', 'Ghodegaon', 'Avsari', 'Dimbhe', 'Shinoli',
          'Pargaon', 'Kalamb', 'Landewadi', 'Chas', 'Mahalunge',
          'Borghar', 'Gangapur', 'Kolwadi', 'Tirpad',
        ],
        Junnar: [
          'Narayangaon', 'Junnar Rural', 'Alephata', 'Otur', 'Rajur',
          'Aptale', 'Dingore', 'Belhe', 'Shiroli', 'Madh', 'Pimpalgaon Joga',
        ],
        Khed: [
          'Chakan Rural', 'Rajgurunagar', 'Alandi Rural', 'Khed', 'Shelgaon',
          'Kadus', 'Kuruli', 'Medankarwadi', 'Rohkal', 'Pait',
        ],
        Shirur: [
          'Shirur Rural', 'Shikrapur', 'Sanaswadi', 'Ranjangaon',
          'Talegaon Dhamdhere', 'Mandavgan Pharata', 'Nighoj',
          'Koregaon Bhima', 'Pabal', 'Karde',
        ],
        Daund: [
          'Daund Rural', 'Patas', 'Yavat', 'Kedgaon', 'Boribhadak',
          'Kashti', 'Rahu', 'Varvand', 'Khamgaon',
        ],
        Indapur: [
          'Indapur Rural', 'Bawda', 'Nimgaon Ketki', 'Anthurne',
          'Bhigwan', 'Walchandnagar', 'Shelgaon', 'Palsi',
        ],
        Maval: [
          'Talegaon Dabhade', 'Lonavala Rural', 'Vadgaon Maval', 'Kamshet',
          'Kusgaon', 'Dehu Rural', 'Somatane', 'Urse',
        ],
      },
      Nashik: {
        Dindori: [
          'Dindori Rural', 'Janori', 'Vani', 'Nanashi', 'Umrale',
          'Khedgaon', 'Mohadi', 'Kochargaon', 'Karanjwan',
          'Talegaon Dindori', 'Nilwandi', 'Golshi',
        ],
        Niphad: [
          'Lasalgaon', 'Pimpalgaon Baswant', 'Ranwad', 'Ozar', 'Niphad Rural',
          'Kundewadi', 'Sukene', 'Saikheda', 'Chandori', 'Ugaon', 'Devgaon',
        ],
        Sinnar: [
          'Musalgaon', 'Wavi', 'Baragaon Pimpri', 'Pangri', 'Sinnar Rural',
          'Dodi BK', 'Pandhurli', 'Naygaon', 'Gonde', 'Shah', 'Sonari',
        ],
        Igatpuri: [
          'Igatpuri Rural', 'Ghoti', 'Kasara Ghat Area', 'Kavnai',
          'Taked', 'Awal Khed', 'Bhavali',
        ],
        Trimbakeshwar: [
          'Trimbak Rural', 'Anjaneri', 'Torangan', 'Pegadwadi', 'Harsul',
        ],
        Kalwan: [
          'Kalwan Rural', 'Abhona', 'Kanashi', 'Manur', 'Bej',
        ],
      },
      Ahmednagar: {
        Sangamner: [
          'Sangamner Rural', 'Ashwi', 'Talegaon Dighe', 'Sakur',
          'Ghargaon', 'Jawale Baleshwar', 'Samnapur',
        ],
        Kopargaon: [
          'Kopargaon Rural', 'Puntamba', 'Pohegaon', 'Kolpewadi', 'Rawande',
        ],
        Rahata: [
          'Rahata Rural', 'Shirdi Rural', 'Sakuri', 'Loni BK', 'Loni KD',
        ],
        Shrirampur: [
          'Shrirampur Rural', 'Belapur', 'Taklibhan', 'Undirgaon',
        ],
      },
      Satara: {
        Karad: [
          'Karad Rural', 'Ond', 'Shenoli', 'Kole', 'Umbraj', 'Masur', 'Wing',
        ],
        Wai: [
          'Wai Rural', 'Bhuinj', 'Dhom', 'Bhilawadi', 'Menavali',
        ],
      },
      Solapur: {
        Pandharpur: [
          'Pandharpur Rural', 'Kasegaon', 'Bhalwani', 'Tungat', 'Korti', 'Wakhari',
        ],
        Barshi: [
          'Barshi Rural', 'Vairag', 'Pangri', 'Gaudgaon', 'Korphale',
        ],
      },
      Kolhapur: {
        Karvir: [
          'Karvir Rural', 'Uchgaon', 'Shiroli', 'Gandhinagar', 'Mudshingi', 'Vadanage',
        ],
        Hatkanangale: [
          'Hatkanangale Rural', 'Hupari', 'Ichalkaranji Rural', 'Rukadi', 'Pattankodoli',
        ],
      },
    },
    Gujarat: {
      Ahmedabad: {
        Daskroi: [
          'Ghatlodiya Rural', 'Singarva', 'Bopal Village', 'Zundal',
          'Bareja', 'Kuha', 'Gatrad', 'Geratpur', 'Lambha', 'Aslali',
        ],
        Sanand: [
          'Rampur', 'Chekhla', 'Nidhrad', 'Khoraj', 'Changodar',
          'Moraiya', 'Vasna Chacharvadi', 'Kundal', 'Sanand Rural', 'Shela',
        ],
        Dholka: [
          'Dholka Rural', 'Koth', 'Chaloda', 'Pisawada', 'Rupgadh',
        ],
      },
      Surat: {
        Choryasi: [
          'Bhatpore', 'Magdalla', 'Dumas Rural', 'Hazira', 'Icchapore',
          'Gaviyar', 'Sultanabad', 'Bhimpore', 'Mora', 'Kawas',
        ],
        Olpad: [
          'Karanj', 'Kim Village', 'Sayan', 'Kudsad', 'Masma',
          'Saras', 'Anita', 'Hathisa', 'Syadla', 'Veluk',
        ],
        Bardoli: [
          'Bardoli Rural', 'Babla', 'Ten', 'Afwa', 'Bamroli', 'Isroli',
        ],
      },
    },
    Karnataka: {
      'Bengaluru Urban': {
        'Bangalore North': ['Yelahanka Rural', 'Hesaraghatta', 'Jala', 'Chikkabanavara', 'Kudur'],
        'Bangalore South': ['Kengeri Rural', 'Uttarahalli', 'Begur', 'Tavarekere'],
        Anekal: ['Anekal Rural', 'Attibele', 'Sarjapura', 'Jigani', 'Chandapura'],
      },
    },
    'Uttar Pradesh': {
      Lucknow: {
        'Bakshi Ka Talab': ['Bhaisamau', 'Kathwara', 'Usmanpur', 'Asthona', 'Bargadi'],
        Malihabad: ['Malihabad Rural', 'Kasmandi Kalan', 'Saspan', 'Mirzapur'],
      },
    },
    Punjab: {
      Ludhiana: {
        Jagraon: ['Jagraon Rural', 'Sidhwan Bet', 'Swaddi Khas', 'Akhara'],
        Khanna: ['Khanna Rural', 'Alour', 'Bhadla', 'Libra'],
      },
    },
    Haryana: {
      Gurugram: {
        Sohna: ['Sohna Rural', 'Kasan', 'Rithoj', 'Damdama', 'Silani'],
        Pataudi: ['Pataudi Rural', 'Haily Mandi', 'Jatauli', 'Inchhapuri'],
      },
    },
  },

  'United States': {
    California: {
      'Los Angeles': {
        'San Fernando Valley': ['Chatsworth Village', 'Woodland Hills', 'Tarzana', 'Encino', 'Van Nuys'],
        'San Gabriel Valley': ['Pasadena Locality', 'Arcadia Village', 'San Marino', 'Alhambra', 'Monrovia'],
        Westside: ['Santa Monica Locality', 'Culver City', 'Brentwood Village', 'Pacific Palisades', 'Malibu Village'],
      },
      Orange: {
        'North Orange County': ['Fullerton Town', 'Anaheim Hills', 'Brea Village', 'Placentia'],
        'South Orange County': ['San Clemente Village', 'Dana Point', 'Laguna Beach', 'San Juan Capistrano'],
      },
    },
    Texas: {
      Harris: {
        'Downtown Houston': ['Market Square', 'Theater District', 'Skyline District', 'Midtown Locality'],
        'North Harris': ['Spring Village', 'Klein Locality', 'Tomball Rural', 'Cypress Community'],
      },
    },
  },

  'United Kingdom': {
    England: {
      'Greater London': {
        'City of Westminster': ['Mayfair', 'Soho', 'Covent Garden', 'Marylebone', 'Paddington'],
        Greenwich: ['Greenwich Village', 'Blackheath', 'Eltham', 'Woolwich', 'Charlton'],
      },
      'Greater Manchester': {
        'Manchester City': ['Castlefield', 'Northern Quarter', 'Ancoats', 'Didsbury Village', 'Chorlton'],
      },
    },
  },

  Canada: {
    Ontario: {
      Peel: {
        Mississauga: ['Port Credit Village', 'Streetsville Village', 'Meadowvale', 'Clarkson', 'Cooksville'],
        Brampton: ['Downtown Brampton', 'Bramalea', 'Mount Pleasant Village', 'Fletcher\'s Meadow'],
        Caledon: ['Bolton Village', 'Caledon East', 'Inglewood', 'Cheltenham', 'Belfountain'],
      },
    },
  },

  Australia: {
    'New South Wales': {
      'Greater Sydney': {
        'Northern Beaches': ['Manly Village', 'Avalon Beach', 'Dee Why', 'Newport', 'Mona Vale'],
        'Sutherland Shire': ['Cronulla Village', 'Miranda', 'Caringbah', 'Sutherland Town', 'Bundeena Village'],
      },
    },
  },

  'United Arab Emirates': {
    Dubai: {
      Dubai: {
        Jumeirah: ['Jumeirah 1 Sector', 'Jumeirah 2 Sector', 'Jumeirah 3 Sector', 'La Mer Area'],
        'Downtown Dubai': ['Burj Plaza', 'The Old Town Island', 'South Ridge', 'Boulevard Point'],
        Deira: ['Gold Souk Area', 'Al Ras Village', 'Fish Market Area', 'Corniche Deira'],
      },
    },
  },

  Kenya: {
    Nairobi: {
      Nairobi: {
        Westlands: ['Lower Kabete Village', 'Spring Valley', 'Loresho', 'Kyuna'],
      },
    },
    Kiambu: {
      Kiambu: {
        Thika: ['Makongeni', 'Landless', 'Kiganjo', 'Section 9'],
      },
    },
  },
};
