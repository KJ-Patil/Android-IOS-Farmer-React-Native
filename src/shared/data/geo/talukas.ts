/**
 * Global Talukas / Tehsils / Sub-districts / Townships mapping
 * Structured as Country -> State -> District -> Talukas[]
 */
export const GLOBAL_TALUKAS: Record<string, Record<string, Record<string, string[]>>> = {
  India: {
    Maharashtra: {
      Pune: [
        'Haveli', 'Baramati', 'Shirur', 'Khed', 'Ambegaon', 'Junnar',
        'Maval', 'Mulshi', 'Velhe', 'Bhor', 'Purandar', 'Daund',
        'Indapur', 'Pune City',
      ],
      Nashik: [
        'Dindori', 'Niphad', 'Sinnar', 'Kalwan', 'Baglan', 'Malegaon',
        'Chandwad', 'Yeola', 'Nandgaon', 'Igatpuri', 'Trimbakeshwar',
        'Surgana', 'Peth', 'Deola', 'Nashik',
      ],
      Ahmednagar: [
        'Akole', 'Sangamner', 'Kopargaon', 'Rahata', 'Shrirampur',
        'Nevasa', 'Shevgaon', 'Pathardi', 'Jamkhed', 'Karjat',
        'Shrigonda', 'Parner', 'Nagar', 'Rahuri',
      ],
      Satara: [
        'Satara', 'Karad', 'Wai', 'Mahabaleshwar', 'Phaltan',
        'Koregaon', 'Khatav', 'Man', 'Patan', 'Jaoli', 'Khandala',
      ],
      Solapur: [
        'North Solapur', 'South Solapur', 'Barshi', 'Pandharpur', 'Akkalkot',
        'Mohol', 'Karmala', 'Madha', 'Malshiras', 'Sangola', 'Mangalwedha',
      ],
      Kolhapur: [
        'Karvir', 'Panhala', 'Shahuwadi', 'Kagal', 'Hatkanangale',
        'Shirol', 'Radhanagari', 'Gaganbawda', 'Bhudargad', 'Gadhinglaj',
        'Chandgad', 'Ajara',
      ],
      Sangli: [
        'Miraj', 'Tasgaon', 'Walwa', 'Shirala', 'Khanapur',
        'Atpadi', 'Jat', 'Kadegaon', 'Palus', 'Kavathe Mahankal',
      ],
      'Chhatrapati Sambhajinagar': [
        'Aurangabad', 'Paithan', 'Gangapur', 'Vaijapur', 'Kannad',
        'Khuldabad', 'Sillod', 'Soegaon', 'Phulambri',
      ],
      Thane: [
        'Thane', 'Kalyan', 'Murbad', 'Bhiwandi', 'Shahapur', 'Ulhasnagar', 'Ambarnath',
      ],
      Palghar: [
        'Palghar', 'Vada', 'Vikramgad', 'Jawhar', 'Mokhada', 'Dahanu', 'Talasari', 'Vasai',
      ],
      Raigad: [
        'Alibag', 'Pen', 'Murud', 'Panvel', 'Uran', 'Karjat', 'Khalapur',
        'Mangaon', 'Roha', 'Sudhagad', 'Tala', 'Mahad', 'Poladpur', 'Shrivardhan', 'Mhasla',
      ],
      Nagpur: [
        'Nagpur Urban', 'Nagpur Rural', 'Kamptee', 'Hingna', 'Katol',
        'Narkhed', 'Savner', 'Kalmeshwar', 'Ramtek', 'Parseoni', 'Mouda', 'Umred', 'Kuhi', 'Bhiwapur',
      ],
      Amravati: [
        'Amravati', 'Bhatkuli', 'Nandgaon Khandeshwar', 'Dharni', 'Chikhaldara',
        'Achalpur', 'Chandurbazar', 'Morshi', 'Warud', 'Daryapur', 'Anjangaon Surji', 'Chandur Railway', 'Dhamangaon Railway', 'Tiosa',
      ],
      Nanded: [
        'Nanded', 'Ardhapur', 'Mudkhed', 'Bhokar', 'Umri', 'Loha', 'Kandhar',
        'Kinwat', 'Himayatnagar', 'Hadgaon', 'Mahoor', 'Deglur', 'Mukhed', 'Dharmabad', 'Biloli', 'Naigaon',
      ],
      Jalgaon: [
        'Jalgaon', 'Bhusawal', 'Yawal', 'Raver', 'Muktainagar', 'Bodwad',
        'Varangaon', 'Erandol', 'Dharangaon', 'Amalner', 'Parola', 'Chopda', 'Pachora', 'Bhadgaon', 'Chalisgaon', 'Jamner',
      ],
      Dhule: ['Dhule', 'Sakri', 'Sindkheda', 'Shirpur'],
    },
    Gujarat: {
      Ahmedabad: [
        'Daskroi', 'Sanand', 'Dholka', 'Viramgam', 'Bavla',
        'Mandal', 'Detroj', 'Dhandhuka', 'Ahmedabad City',
      ],
      Surat: [
        'Choryasi', 'Olpad', 'Bardoli', 'Kamrej', 'Mangrol',
        'Mandvi', 'Palsana', 'Mahuva', 'Umarpada', 'Surat City',
      ],
      Rajkot: [
        'Rajkot', 'Lodhika', 'Kotda Sangani', 'Jasdan', 'Gondal',
        'Jamkandorna', 'Upleta', 'Dhoraji', 'Jetpur', 'Paddhari',
      ],
      Vadodara: [
        'Vadodara', 'Padra', 'Karjan', 'Sinor', 'Dabhoi', 'Waghodia', 'Savli', 'Desar',
      ],
      Gandhinagar: ['Gandhinagar', 'Kalol', 'Dehgam', 'Mansa'],
    },
    Karnataka: {
      'Bengaluru Urban': [
        'Bangalore North', 'Bangalore South', 'Bangalore East', 'Anekal',
      ],
      Mysuru: [
        'Mysore', 'Hunsur', 'Nanjangud', 'T. Narasipura', 'K.R. Nagar', 'Piriyapatna', 'Heggadadevankote',
      ],
      Belagavi: [
        'Belgaum', 'Chikkodi', 'Athani', 'Gokak', 'Hukkeri', 'Khanapur', 'Bailhongal', 'Saundatti', 'Ramdurg', 'Raybag',
      ],
    },
    'Uttar Pradesh': {
      Lucknow: ['Lucknow', 'Bakshi Ka Talab', 'Malihabad', 'Mohanlalganj', 'Sarojini Nagar'],
      Varanasi: ['Varanasi', 'Pindra', 'Raja Talab'],
      Agra: ['Agra', 'Etmadpur', 'Fatehabad', 'Bah', 'Kheragarh', 'Kiraoli'],
    },
    Punjab: {
      Ludhiana: ['Ludhiana East', 'Ludhiana West', 'Jagraon', 'Khanna', 'Payal', 'Raikot', 'Samrala'],
      Amritsar: ['Amritsar-I', 'Amritsar-II', 'Ajnala', 'Baba Bakala', 'Majitha'],
    },
    Haryana: {
      Gurugram: ['Gurugram', 'Sohna', 'Pataudi', 'Farrukhnagar', 'Badshahpur'],
      Karnal: ['Karnal', 'Indri', 'Nilokheri', 'Gharaunda', 'Assandh'],
    },
  },

  'United States': {
    California: {
      'Los Angeles': [
        'San Fernando Valley', 'San Gabriel Valley', 'Westside',
        'South Bay', 'Central Los Angeles', 'Antelope Valley',
        'Santa Clarita Valley', 'Gateway Cities',
      ],
      Orange: [
        'North Orange County', 'Central Orange County', 'South Orange County',
      ],
      'Santa Clara': [
        'North County (Palo Alto/Mountain View)', 'Central County (San Jose/Santa Clara)', 'South County (Gilroy/Morgan Hill)',
      ],
      Fresno: ['Fresno Metropolitan', 'Clovis Area', 'Reedley Area', 'Coalinga Area'],
    },
    Texas: {
      Harris: ['Downtown Houston', 'North Harris', 'South Harris', 'East Harris', 'West Harris'],
      Dallas: ['North Dallas', 'Central Dallas', 'South Dallas', 'Irving / Grand Prairie', 'Garland / Mesquite'],
      Travis: ['Central Austin', 'North Travis', 'South Travis', 'Westlake / Lake Travis'],
    },
    'New York': {
      'New York (Manhattan)': ['Downtown', 'Midtown', 'Upper East Side', 'Upper West Side', 'Harlem / Heights'],
      'Kings (Brooklyn)': ['North Brooklyn', 'Central Brooklyn', 'South Brooklyn', 'East Brooklyn'],
      Westchester: ['White Plains Area', 'Yonkers Area', 'New Rochelle Area', 'Northern Westchester'],
    },
  },

  'United Kingdom': {
    England: {
      'Greater London': [
        'City of Westminster', 'Camden', 'Kensington and Chelsea', 'Greenwich',
        'Hackney', 'Hammersmith and Fulham', 'Islington', 'Lambeth', 'Southwark', 'Tower Hamlets',
      ],
      'Greater Manchester': [
        'Manchester City', 'Salford', 'Bolton', 'Bury', 'Oldham', 'Rochdale', 'Stockport', 'Trafford', 'Wigan',
      ],
      'West Midlands': [
        'Birmingham Central', 'Coventry', 'Dudley', 'Sandwell', 'Solihull', 'Walsall', 'Wolverhampton',
      ],
    },
    Scotland: {
      'City of Glasgow': ['Glasgow Central', 'Glasgow West End', 'Glasgow South', 'Glasgow North', 'Glasgow East'],
      'City of Edinburgh': ['Old Town / New Town', 'Leith', 'Corstorphine', 'Morningside', 'Portobello'],
    },
  },

  Canada: {
    Ontario: {
      Peel: ['Mississauga', 'Brampton', 'Caledon'],
      York: ['Markham', 'Vaughan', 'Richmond Hill', 'Newmarket', 'Aurora', 'Whitchurch-Stouffville'],
      Toronto: ['Old Toronto', 'North York', 'Scarborough', 'Etobicoke', 'York', 'East York'],
    },
    'British Columbia': {
      'Metro Vancouver': ['Vancouver', 'Burnaby', 'Richmond', 'Surrey', 'Coquitlam', 'North Vancouver', 'Langley'],
    },
  },

  Australia: {
    'New South Wales': {
      'Greater Sydney': [
        'City of Sydney', 'Northern Beaches', 'Parramatta', 'Canterbury-Bankstown',
        'Blacktown', 'Penrith', 'Sutherland Shire', 'The Hills Shire',
      ],
      Hunter: ['Newcastle', 'Lake Macquarie', 'Maitland', 'Cessnock', 'Port Stephens'],
    },
    Victoria: {
      'Greater Melbourne': [
        'City of Melbourne', 'Monash', 'Whitehorse', 'Boroondara', 'Casey', 'Wyndham', 'Greater Dandenong',
      ],
    },
  },

  'United Arab Emirates': {
    Dubai: {
      Jumeirah: ['Jumeirah 1', 'Jumeirah 2', 'Jumeirah 3', 'City Walk'],
      'Downtown Dubai': ['Burj Khalifa District', 'Old Town', 'The Dubai Mall Area'],
      Deira: ['Al Rigga', 'Al Muraqqabat', 'Naif', 'Al Sabkha', 'Port Saeed'],
      'Bur Dubai': ['Al Fahidi', 'Al Karama', 'Al Mankhool', 'Oud Metha'],
      'Dubai Marina': ['Marina Promenade', 'JBR (Jumeirah Beach Residence)', 'Marina Walk'],
    },
    'Abu Dhabi': {
      'Abu Dhabi City': ['Corniche Area', 'Al Khalidiyah', 'Al Bateen', 'Al Mushrif', 'Madinat Zayed'],
      'Al Ain': ['Al Jimi', 'Al Muwaiji', 'Al Jahili', 'Zakhir', 'Al Maqam'],
    },
  },

  Kenya: {
    Nairobi: {
      Westlands: ['Kitisuru', 'Parklands / Highridge', 'Karura', 'Kangemi', 'Mountain View'],
      Dagoretti: ['Kawangware', 'Gatina', 'Riruta', 'Uthiru / Ruthimitu', 'Waithaka'],
      Langata: ['Karen', 'Nairobi West', 'Mugumo-ini', 'South C', 'Nyayo Highrise'],
    },
    Kiambu: {
      Thika: ['Township', 'Kamenu', 'Hospital', 'Gatuanyaga', 'Ngoliba'],
      Ruiru: ['Gitothua', 'Biashara', 'Gatongora', 'Kahawa Sukari', 'Kahawa Wendani', 'Kiuu', 'Mwiki', 'Mwihoko'],
    },
  },

  Nigeria: {
    Lagos: {
      Ikeja: ['Alausa', 'Agidingbi', 'Opebi', 'GRA Ikeja', 'Oregun', 'Anifowoshe'],
      'Lagos Island': ['Isale Eko', 'Olowogbowo', 'Marina', 'Idumota', 'Obalende'],
      Alimosho: ['Egbeda', 'Idimu', 'Ipaja', 'Ayobo', 'Igando', 'Ikotun'],
    },
  },

  Pakistan: {
    Punjab: {
      Lahore: ['Ravi Town', 'Shalimar Town', 'Wahga Town', 'Aziz Bhatti Town', 'Data Gunj Bakhsh Town', 'Gulberg Town', 'Samanabad Town', 'Iqbal Town', 'Nishtar Town', 'Cantonment'],
      Faisalabad: ['Lyallpur Town', 'Madina Town', 'Jinnah Town', 'Iqbal Town', 'Chak Jhumra', 'Jaranwala', 'Samundri', 'Tandlianwala'],
    },
  },

  Bangladesh: {
    Dhaka: {
      Dhaka: ['Dhanmondi', 'Gulshan', 'Banani', 'Uttara', 'Mirpur', 'Mohammadpur', 'Tejgaon', 'Motijheel', 'Old Dhaka', 'Badda'],
      Gazipur: ['Gazipur Sadar', 'Kaliakair', 'Kapasia', 'Sreepur', 'Kaliganj'],
    },
  },

  Nepal: {
    'Bagmati Province': {
      Kathmandu: ['Kathmandu Metropolitan', 'Kirtipur', 'Budhanilkantha', 'Chandragiri', 'Tokha', 'Tarakeshwar', 'Gokarneshwar', 'Nagarjun', 'Shankharapur', 'Dakshinkali'],
      Lalitpur: ['Lalitpur Metropolitan', 'Mahalaxmi', 'Godawari', 'Konjyosom', 'Bagmati', 'Mahankal'],
    },
  },

  Singapore: {
    'Central Region': {
      'Downtown Core': ['Bayfront', 'Bugis', 'Cecil', 'City Hall', 'Marina Centre', 'Maxwell', 'Raffles Place', 'Tanjong Pagar'],
      Orchard: ['Boulevard', 'Somerset', 'Tanglin'],
    },
    'East Region': {
      Bedok: ['Bayshore', 'Bedok North', 'Bedok Reservoir', 'Bedok South', 'Frankel', 'Kaki Bukit', 'Siglap'],
      Tampines: ['Tampines North', 'Tampines East', 'Tampines West', 'Tampines Changkat', 'Simei'],
    },
  },
};
