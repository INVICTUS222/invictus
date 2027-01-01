// Step 28: Subject & Subject Combination Management.
// IMPORTANT HONESTY RULE: this catalogue is a customisable starting
// list only. It is NOT verified against any board/college rule book,
// it does not state compulsory/optional requirements for any board,
// and official board/college requirements always win. Students can
// add unlimited custom subjects and change every field.
const SUBJECT_BOARDS = [
  'Maharashtra State Board', 'CBSE', 'ICSE / ISC',
  'Other Indian State Board', 'International Board', 'University / College',
  'Other / Custom',
];
const SUBJECT_STREAMS = [
  'Commerce', 'Science', 'Arts / Humanities', 'General / Other',
  'Vocational', 'Skill-based', 'Languages',
];
const SUBJECT_LEVELS = [
  'Class 1-5', 'Class 6-8', 'Class 9', 'Class 10', 'Class 11', 'Class 12',
  'Diploma', 'Undergraduate Year 1', 'Undergraduate Year 2',
  'Undergraduate Year 3', 'Undergraduate Year 4', 'Postgraduate', 'Other',
];
const SUBJECT_SELECTION_TYPES = ['compulsory', 'optional', 'elective'];
const SUBJECT_EXAM_TYPES = ['Theory', 'Practical', 'Theory + Practical', 'Internal', 'Project', 'Viva', 'Other'];

// [name, streams, category] — suggested grouping only, unverified.
const SUBJECT_CATALOGUE_RAW = [
  // Commerce
  ['Accountancy', ['Commerce'], 'Commerce'], ['Book Keeping & Accountancy', ['Commerce'], 'Commerce'],
  ['Business Studies', ['Commerce'], 'Commerce'], ['Organisation of Commerce & Management', ['Commerce'], 'Commerce'],
  ['Economics', ['Commerce', 'Arts / Humanities', 'Science'], 'Commerce'],
  ['Secretarial Practice', ['Commerce'], 'Commerce'], ['Marketing', ['Commerce', 'Vocational'], 'Commerce'],
  ['Entrepreneurship', ['Commerce', 'Skill-based'], 'Commerce'], ['Business Mathematics', ['Commerce'], 'Commerce'],
  ['Statistics', ['Commerce', 'Science', 'Arts / Humanities'], 'Commerce'],
  ['Finance', ['Commerce'], 'Commerce'], ['Banking', ['Commerce', 'Vocational'], 'Commerce'],
  ['Insurance', ['Commerce', 'Vocational'], 'Commerce'], ['Taxation', ['Commerce'], 'Commerce'],
  ['Cost Accounting', ['Commerce'], 'Commerce'], ['Financial Accounting', ['Commerce'], 'Commerce'],
  ['Business Law', ['Commerce'], 'Commerce'], ['Auditing', ['Commerce'], 'Commerce'],
  // Science
  ['Physics', ['Science'], 'Science'], ['Chemistry', ['Science'], 'Science'],
  ['Biology', ['Science'], 'Science'], ['Mathematics', ['Science', 'Commerce', 'General / Other'], 'Science'],
  ['Computer Science', ['Science', 'Skill-based'], 'Science'], ['Information Technology', ['Science', 'Skill-based', 'Vocational'], 'Science'],
  ['Biotechnology', ['Science'], 'Science'], ['Environmental Science', ['Science', 'General / Other'], 'Science'],
  ['Geology', ['Science'], 'Science'], ['Astronomy', ['Science'], 'Science'],
  ['Electronics', ['Science', 'Vocational'], 'Science'], ['Botany', ['Science'], 'Science'],
  ['Zoology', ['Science'], 'Science'], ['Microbiology', ['Science'], 'Science'],
  ['Biochemistry', ['Science'], 'Science'], ['Agriculture', ['Science', 'Vocational'], 'Science'],
  ['Home Science', ['Science', 'Arts / Humanities'], 'Science'], ['Physical Education', ['General / Other', 'Skill-based'], 'General'],
  // Arts / Humanities
  ['History', ['Arts / Humanities'], 'Humanities'], ['Geography', ['Arts / Humanities', 'Science'], 'Humanities'],
  ['Political Science', ['Arts / Humanities'], 'Humanities'], ['Sociology', ['Arts / Humanities'], 'Humanities'],
  ['Psychology', ['Arts / Humanities', 'Science'], 'Humanities'], ['Philosophy', ['Arts / Humanities'], 'Humanities'],
  ['Logic', ['Arts / Humanities'], 'Humanities'], ['Education', ['Arts / Humanities'], 'Humanities'],
  ['Public Administration', ['Arts / Humanities'], 'Humanities'], ['Defence Studies', ['Arts / Humanities'], 'Humanities'],
  ['Music', ['Arts / Humanities', 'Skill-based'], 'Arts'], ['Fine Arts', ['Arts / Humanities', 'Skill-based'], 'Arts'],
  ['Drawing & Painting', ['Arts / Humanities', 'Skill-based'], 'Arts'], ['Dance', ['Arts / Humanities', 'Skill-based'], 'Arts'],
  ['Drama / Theatre', ['Arts / Humanities', 'Skill-based'], 'Arts'], ['Journalism & Mass Communication', ['Arts / Humanities', 'Vocational'], 'Humanities'],
  ['Library Science', ['Arts / Humanities', 'Vocational'], 'Humanities'], ['Social Work', ['Arts / Humanities', 'Vocational'], 'Humanities'],
  // General
  ['General Knowledge', ['General / Other'], 'General'], ['Moral Science / Value Education', ['General / Other'], 'General'],
  ['Environmental Education', ['General / Other'], 'General'], ['Health & Physical Education', ['General / Other'], 'General'],
  ['Art Education', ['General / Other'], 'General'], ['Work Education', ['General / Other', 'Skill-based'], 'General'],
  ['Life Skills', ['General / Other', 'Skill-based'], 'General'], ['Career Guidance', ['General / Other'], 'General'],
  // Vocational
  ['Retail Management', ['Vocational', 'Commerce'], 'Vocational'], ['Tourism & Hospitality', ['Vocational'], 'Vocational'],
  ['Healthcare / Nursing Assistant', ['Vocational'], 'Vocational'], ['Automobile Technology', ['Vocational'], 'Vocational'],
  ['Electrical Technology', ['Vocational'], 'Vocational'], ['Mechanical Technology', ['Vocational'], 'Vocational'],
  ['Civil Construction', ['Vocational'], 'Vocational'], ['Food Production', ['Vocational'], 'Vocational'],
  ['Fashion Design', ['Vocational', 'Skill-based'], 'Vocational'], ['Beauty & Wellness', ['Vocational', 'Skill-based'], 'Vocational'],
  ['Media & Entertainment', ['Vocational'], 'Vocational'], ['Logistics', ['Vocational'], 'Vocational'],
  ['Agriculture & Allied', ['Vocational'], 'Vocational'], ['Apparel & Textiles', ['Vocational'], 'Vocational'],
  // Skill-based
  ['Coding / Programming', ['Skill-based', 'Science'], 'Skill'], ['Web Development', ['Skill-based'], 'Skill'],
  ['Data Science Basics', ['Skill-based'], 'Skill'], ['Artificial Intelligence Basics', ['Skill-based'], 'Skill'],
  ['Digital Literacy', ['Skill-based', 'General / Other'], 'Skill'], ['Financial Literacy', ['Skill-based', 'Commerce'], 'Skill'],
  ['Design Thinking', ['Skill-based'], 'Skill'], ['Photography', ['Skill-based'], 'Skill'],
  ['Video Editing', ['Skill-based'], 'Skill'], ['Public Speaking', ['Skill-based'], 'Skill'],
  ['Yoga', ['Skill-based', 'General / Other'], 'Skill'], ['Sports', ['Skill-based', 'General / Other'], 'Skill'],
  // Languages
  ['English', ['Languages', 'General / Other'], 'Language'], ['Hindi', ['Languages'], 'Language'],
  ['Marathi', ['Languages'], 'Language'], ['Sanskrit', ['Languages'], 'Language'],
  ['Urdu', ['Languages'], 'Language'], ['Gujarati', ['Languages'], 'Language'],
  ['Bengali', ['Languages'], 'Language'], ['Tamil', ['Languages'], 'Language'],
  ['Telugu', ['Languages'], 'Language'], ['Kannada', ['Languages'], 'Language'],
  ['Malayalam', ['Languages'], 'Language'], ['Punjabi', ['Languages'], 'Language'],
  ['Odia', ['Languages'], 'Language'], ['Assamese', ['Languages'], 'Language'],
  ['French', ['Languages'], 'Language'], ['German', ['Languages'], 'Language'],
  ['Spanish', ['Languages'], 'Language'], ['Japanese', ['Languages'], 'Language'],
  ['Chinese (Mandarin)', ['Languages'], 'Language'], ['Arabic', ['Languages'], 'Language'],
  ['Persian', ['Languages'], 'Language'], ['Pali', ['Languages'], 'Language'],
  ['Ardhamagadhi', ['Languages'], 'Language'], ['Sindhi', ['Languages'], 'Language'],
  ['Konkani', ['Languages'], 'Language'], ['Nepali', ['Languages'], 'Language'],
];
// Step 41: world subject catalogue. Several hundred subjects across
// school, college, university, professional, vocational, skill, arts
// and sports study. Still an unverified starting list for board rules:
// it never states what any board/college requires.
const SUBJECT_WORLD_STREAMS = {
  Language: ['Languages'], Mathematics: ['Science', 'Commerce', 'General / Other'],
  Science: ['Science'], 'Computer Science & IT': ['Science', 'Skill-based'],
  Engineering: ['Science', 'Vocational'], 'Medicine & Health': ['Science', 'Vocational'],
  Commerce: ['Commerce'], 'Business & Management': ['Commerce', 'Vocational'],
  'Finance & Accounting': ['Commerce'], Law: ['Arts / Humanities', 'Vocational'],
  Humanities: ['Arts / Humanities'], 'Social Sciences': ['Arts / Humanities'],
  'Arts & Design': ['Arts / Humanities', 'Skill-based'], 'Media & Communication': ['Arts / Humanities', 'Vocational'],
  'Music & Performing Arts': ['Arts / Humanities', 'Skill-based'], Agriculture: ['Science', 'Vocational'],
  'Vocational & Trades': ['Vocational'], 'Sports & Physical Education': ['General / Other', 'Skill-based'],
  'Home Science': ['Science', 'Arts / Humanities'], Education: ['Arts / Humanities'],
  'Philosophy & Religious Studies': ['Arts / Humanities'], General: ['General / Other'],
  Skill: ['Skill-based'],
};
const SUBJECT_WORLD_RAW = {
  Language: 'English Literature|English Language|Hindi Literature|Marathi Literature|Sanskrit Literature|Urdu Literature|Bengali Literature|Tamil Literature|Telugu Literature|Kannada Literature|Malayalam Literature|Punjabi Literature|Gujarati Literature|Odia Literature|Assamese Literature|Maithili|Bhojpuri|Rajasthani|Haryanvi|Chhattisgarhi|Dogri|Kashmiri|Manipuri|Bodo|Santali|Tulu|Kodava|French Literature|German Literature|Spanish Literature|Portuguese|Italian|Russian|Dutch|Swedish|Norwegian|Danish|Finnish|Polish|Czech|Slovak|Hungarian|Romanian|Bulgarian|Greek|Latin|Turkish|Persian Literature|Pashto|Hebrew|Yiddish|Armenian|Georgian|Azerbaijani|Kazakh|Uzbek|Tajik|Kyrgyz|Turkmen|Mongolian|Tibetan|Dzongkha|Sinhala|Burmese|Thai|Vietnamese|Khmer|Lao|Malay|Indonesian|Tagalog|Japanese Literature|Korean|Chinese Literature|Cantonese|Amharic|Swahili|Hausa|Yoruba|Igbo|Zulu|Xhosa|Afrikaans|Somali|Sign Language|Braille Literacy|Linguistics|Translation Studies|Creative Writing|Public Speaking and Debate',
  Mathematics: 'Arithmetic|Algebra|Geometry|Trigonometry|Calculus|Pre-Calculus|Linear Algebra|Abstract Algebra|Number Theory|Probability|Statistics and Probability|Discrete Mathematics|Differential Equations|Integral Calculus|Multivariable Calculus|Real Analysis|Complex Analysis|Topology|Graph Theory|Combinatorics|Mathematical Logic|Set Theory|Vector Calculus|Numerical Methods|Operations Research|Actuarial Mathematics|Financial Mathematics|Applied Mathematics|Pure Mathematics|Further Mathematics|Mental Mathematics|Vedic Mathematics|Mathematical Modelling|Optimization|Cryptography Mathematics|Fractal Geometry|Non-Euclidean Geometry',
  Science: 'Physics|Chemistry|Biology|General Science|Integrated Science|Earth Science|Environmental Studies|Astronomy|Astrophysics|Geology|Geography and Earth Science|Oceanography|Meteorology|Climate Science|Ecology|Botany|Zoology|Microbiology|Biochemistry|Biotechnology|Genetics|Molecular Biology|Cell Biology|Human Anatomy|Human Physiology|Organic Chemistry|Inorganic Chemistry|Physical Chemistry|Analytical Chemistry|Quantum Physics|Classical Mechanics|Thermodynamics|Electromagnetism|Optics|Nuclear Physics|Particle Physics|Relativity|Materials Science|Nanotechnology|Forensic Science|Food Science|Nutrition Science|Soil Science|Water Science|Renewable Energy|Space Science|Planetary Science|Evolutionary Biology|Marine Biology|Entomology|Ornithology|Herpetology|Ichthyology|Parasitology|Virology|Immunology|Pharmacology|Toxicology|Paleontology|Archaeological Science|Cognitive Science|Neuroscience|Quantum Chemistry|Polymer Science|Textile Science|Dairy Science|Poultry Science|Fisheries Science|Sericulture|Apiculture|Horticulture Science',
  'Computer Science & IT': 'Computer Science|Information Technology|Information and Communication Technology|Programming|Python Programming|Java Programming|C Programming|C++ Programming|JavaScript|Web Development|Mobile App Development|Data Structures|Algorithms|Database Management|Operating Systems|Computer Networks|Cyber Security|Ethical Hacking|Artificial Intelligence|Machine Learning|Deep Learning|Data Science|Big Data|Cloud Computing|Internet of Things|Blockchain Technology|Robotics|Computer Graphics|Human Computer Interaction|Software Engineering|Software Testing|DevOps|System Administration|Network Administration|Digital Forensics|Cryptography|Quantum Computing|Natural Language Processing|Computer Vision|Game Development|UI UX Design|Graphic Design Technology|Animation Technology|Multimedia Technology|E-Commerce Technology|Information Systems|Management Information Systems|Computer Applications|Computer Fundamentals|Digital Literacy|Coding and Robotics|Data Analytics|Business Analytics|Geographic Information Systems|Embedded Systems|VLSI Design|Microprocessors|Digital Electronics|Analog Electronics|Signal Processing|Image Processing|Speech Processing|Compiler Design|Theory of Computation|Distributed Systems|Parallel Computing',
  Engineering: 'Civil Engineering|Mechanical Engineering|Electrical Engineering|Electronics Engineering|Electronics and Telecommunication Engineering|Computer Engineering|Chemical Engineering|Biomedical Engineering|Aerospace Engineering|Aeronautical Engineering|Automobile Engineering|Marine Engineering|Mining Engineering|Petroleum Engineering|Metallurgical Engineering|Materials Engineering|Industrial Engineering|Production Engineering|Manufacturing Engineering|Structural Engineering|Geotechnical Engineering|Transportation Engineering|Environmental Engineering|Water Resources Engineering|Power Systems Engineering|Control Systems Engineering|Instrumentation Engineering|Mechatronics Engineering|Robotics Engineering|Agricultural Engineering|Food Technology Engineering|Textile Engineering|Polymer Engineering|Ceramic Engineering|Nuclear Engineering|Renewable Energy Engineering|Construction Engineering|Surveying|Engineering Drawing|Engineering Mechanics|Thermodynamics Engineering|Fluid Mechanics|Strength of Materials|Machine Design|Heat Transfer|Refrigeration and Air Conditioning|Internal Combustion Engines|Electrical Machines|Power Electronics|Digital Signal Processing Engineering|VLSI Engineering|Embedded Engineering|Safety Engineering|Fire Engineering|Railway Engineering|Bridge Engineering|Dam Engineering|Irrigation Engineering|Coastal Engineering|Ocean Engineering|Systems Engineering|Quality Engineering|Reliability Engineering',
  'Medicine & Health': 'Medicine|Anatomy|Physiology|Biochemistry Medicine|Pathology|Microbiology Medicine|Pharmacology Medicine|Forensic Medicine|Community Medicine|Internal Medicine|Surgery|Pediatrics|Obstetrics and Gynecology|Orthopedics|Ophthalmology|ENT|Dermatology|Psychiatry|Radiology|Anesthesiology|Emergency Medicine|Cardiology|Neurology|Nephrology|Gastroenterology|Pulmonology|Endocrinology|Oncology|Hematology|Rheumatology|Urology|Neurosurgery|Plastic Surgery|Dental Surgery|Dentistry|Orthodontics|Prosthodontics|Periodontics|Oral Surgery|Nursing|Midwifery|Pharmacy|Pharmaceutics|Pharmaceutical Chemistry|Pharmacognosy|Physiotherapy|Occupational Therapy|Speech Therapy|Audiology|Optometry|Radiography|Medical Laboratory Technology|Operation Theatre Technology|Dialysis Technology|Respiratory Therapy|Nutrition and Dietetics|Public Health|Epidemiology|Health Administration|Hospital Administration|Ayurveda|Homeopathy|Unani Medicine|Siddha Medicine|Yoga Therapy|Naturopathy|Veterinary Medicine|Animal Husbandry|Dental Hygiene|Emergency Medical Technology|Paramedical Science|Biomedical Science|Clinical Psychology|Health Education|First Aid',
  Commerce: 'Accountancy|Book Keeping and Accountancy|Book Keeping|Business Studies|Organisation of Commerce and Management|Secretarial Practice|Economics|Business Economics|Microeconomics|Macroeconomics|International Economics|Development Economics|Agricultural Economics|Industrial Economics|Labour Economics|Public Finance|Monetary Economics|Econometrics|Commerce|Trade and Commerce|Business Organisation|Business Management|Office Management|Stenography|Typewriting|Shorthand|Commercial Arithmetic|Business Communication|Commercial Law|Company Law|Contract Law|Consumer Protection|Marketing Management|Sales Management|Retail Management|Wholesale Trade|Import Export|Foreign Trade|Logistics Management|Supply Chain Management|Inventory Management|Entrepreneurship Development|Small Business Management|Co-operative Studies|Banking and Finance|Insurance Studies|Stock Market|Share Market|Mutual Funds|Investment Management|Personal Finance|Business Ethics|Corporate Governance|Business Statistics|Quantitative Techniques|Operations Management|Production Management|Quality Management|Project Management|Event Management|Tourism Management|Hotel Management|Hospitality Management|Aviation Management|Shipping Management|Real Estate Management',
  'Business & Management': 'Management|Principles of Management|Human Resource Management|Marketing|Digital Marketing|Brand Management|Advertising|Public Relations|Customer Relationship Management|Business Administration|International Business|Strategic Management|Organizational Behaviour|Leadership Studies|Entrepreneurship|Innovation Management|Technology Management|Knowledge Management|Change Management|Conflict Management|Time Management|Stress Management|Negotiation Skills|Business Analytics Management|Retail Business|E-Business|Family Business Management|Non-Profit Management|Sports Management|Healthcare Management|Education Management|Agribusiness Management|Rural Management|Urban Management|Disaster Management|Risk Management|Insurance Management|Bank Management|Financial Management|Working Capital Management|Capital Budgeting|Corporate Finance|International Finance|Behavioural Finance|Microfinance|Rural Banking|Co-operative Banking|Central Banking|Investment Banking|Portfolio Management|Derivatives|Futures and Options|Commodity Markets|Foreign Exchange|Treasury Management|Credit Management|Loan Management',
  'Finance & Accounting': 'Financial Accounting|Cost Accounting|Management Accounting|Corporate Accounting|Partnership Accounting|Company Accounts|Bank Accounting|Insurance Accounting|Taxation|Income Tax|Goods and Services Tax|Indirect Tax|Direct Tax|International Taxation|Auditing|Internal Audit|Statutory Audit|Forensic Accounting|Accounting Standards|Financial Reporting|Financial Statement Analysis|Ratio Analysis|Cash Flow Management|Fund Flow Analysis|Budgeting|Cost Control|Standard Costing|Marginal Costing|Activity Based Costing|Payroll Accounting|Tally Accounting|Computerised Accounting|Accounting Software|Chartered Accountancy Studies|Cost and Management Accountancy|Company Secretary Studies|Actuarial Science|Financial Planning|Wealth Management|Retirement Planning|Estate Planning',
  Law: 'Law|Constitutional Law|Criminal Law|Civil Law|Contract Law Studies|Company Law Studies|Labour Law|Industrial Law|Tax Law|International Law|Human Rights Law|Environmental Law|Consumer Law|Intellectual Property Law|Cyber Law|Family Law|Property Law|Administrative Law|Jurisprudence|Legal Studies|Business Law Studies|Banking Law|Insurance Law|Competition Law|Arbitration Law|Maritime Law|Aviation Law|Space Law|Media Law|Medical Law|Sports Law|Real Estate Law|Immigration Law|Criminal Procedure|Civil Procedure|Evidence Law|Legal Drafting|Legal Research|Moot Court|Alternative Dispute Resolution',
  Humanities: 'History|Ancient History|Medieval History|Modern History|Indian History|World History|Art History|Cultural History|Military History|Economic History|Geography|Physical Geography|Human Geography|Political Geography|Urban Geography|Rural Geography|Political Science|International Relations|Public Administration|Governance Studies|Sociology|Anthropology|Archaeology|Philosophy|Ethics|Logic|Psychology|Education|Library and Information Science|Museology|Heritage Studies|Cultural Studies|Gender Studies|Women Studies|Dalit Studies|Tribal Studies|Peace Studies|Conflict Studies|Development Studies|Rural Development|Urban Studies|Population Studies|Demography|Social Work|Community Development|Human Rights Studies|Journalism|Mass Communication|Media Studies|Film Studies|Literature|Comparative Literature|English Literature Studies|Hindi Literature Studies|Marathi Literature Studies|Classical Studies|Religious Studies|Theology|Islamic Studies|Hindu Studies|Buddhist Studies|Jain Studies|Sikh Studies|Christian Studies|Comparative Religion|Mythology|Folklore Studies',
  'Social Sciences': 'Sociology Studies|Social Psychology|Industrial Psychology|Clinical Psychology Studies|Counselling Psychology|Child Psychology|Educational Psychology|Organizational Psychology|Behavioural Science|Criminology|Penology|Victimology|Forensic Psychology|Political Economy|Public Policy|Social Policy|Welfare Studies|Child Development|Family Studies|Gerontology|Disability Studies|Migration Studies|Refugee Studies|Security Studies|Strategic Studies|Defence Studies|Military Science|Police Science|Fire Safety Studies|Disaster Studies|Environmental Studies Social|Climate Policy|Sustainable Development|Gender and Development|Rural Sociology|Urban Sociology|Industrial Sociology|Medical Sociology|Political Sociology|Sociology of Education|Research Methodology|Social Research|Survey Methods|Qualitative Research|Quantitative Research',
  'Arts & Design': 'Fine Arts|Drawing|Painting|Sculpture|Printmaking|Ceramics|Pottery|Textile Design|Fashion Design|Interior Design|Product Design|Industrial Design|Graphic Design|Visual Communication|Illustration|Animation|Photography|Videography|Film Making|Cinematography|Video Editing|Audio Editing|Sound Design|Web Design|Game Design|User Experience Design|User Interface Design|Design Thinking|Architecture|Landscape Architecture|Urban Design|Town Planning|Regional Planning|Fashion Technology|Garment Construction|Pattern Making|Jewellery Design|Accessory Design|Furniture Design|Toy Design|Packaging Design|Exhibition Design|Stage Design|Costume Design|Makeup Artistry|Hair Styling|Beauty Culture|Calligraphy|Typography|Cartooning|Comic Art|Digital Art|3D Modelling|Visual Effects|Motion Graphics',
  'Media & Communication': 'Journalism Studies|Print Journalism|Broadcast Journalism|Digital Journalism|Photo Journalism|Sports Journalism|Business Journalism|Political Journalism|Television Production|Radio Production|Podcast Production|Content Writing|Copywriting|Script Writing|Screenwriting|Advertising Studies|Public Relations Studies|Corporate Communication|Development Communication|Health Communication|Science Communication|Social Media Management|Influencer Marketing|Search Engine Optimization|Content Marketing|Email Marketing|Affiliate Marketing|Media Management|Media Law Studies|Media Ethics|Communication Skills|Interpersonal Communication|Mass Media|New Media|Documentary Film|Short Film Making|News Anchoring|Radio Jockeying|Voice Over Artistry|Dubbing Artistry',
  'Music & Performing Arts': 'Music|Vocal Music|Instrumental Music|Classical Music|Hindustani Classical Music|Carnatic Music|Western Classical Music|Folk Music|Popular Music|Music Theory|Music Composition|Music Production|Sound Engineering|Audio Engineering|Tabla|Harmonium|Piano|Guitar|Violin|Flute|Sitar|Veena|Mridangam|Keyboard Instruments|Drums|Singing|Dance|Classical Dance|Bharatanatyam|Kathak|Kathakali|Kuchipudi|Odissi|Manipuri Dance|Mohiniyattam|Folk Dance|Contemporary Dance|Hip Hop Dance|Ballet|Drama|Theatre|Acting|Direction|Stagecraft|Puppetry|Mime|Stand-up Comedy|Magic Performance|Circus Arts',
  Agriculture: 'Agriculture|Agronomy|Horticulture|Plant Breeding|Plant Pathology|Entomology Agriculture|Soil Science Agriculture|Irrigation Science|Crop Production|Vegetable Science|Fruit Science|Floriculture|Plantation Crops|Seed Technology|Agricultural Economics Studies|Agricultural Extension|Agricultural Marketing|Agribusiness|Farm Management|Organic Farming|Natural Farming|Precision Farming|Smart Farming|Hydroponics|Aquaponics|Mushroom Cultivation|Beekeeping|Sericulture Studies|Dairy Farming|Poultry Farming|Goat Farming|Fish Farming|Aquaculture|Animal Nutrition|Animal Breeding|Veterinary Science|Forestry|Agroforestry|Silviculture|Wood Science|Agricultural Biotechnology|Agricultural Engineering Studies|Food Processing|Post Harvest Technology|Cold Storage Management',
  'Vocational & Trades': 'Electrician Trade|Fitter Trade|Welder Trade|Plumber Trade|Carpenter Trade|Mason Trade|Painter Trade|Mechanic Motor Vehicle|Mechanic Diesel|Refrigeration Mechanic|Air Conditioning Mechanic|Electronics Mechanic|Instrument Mechanic|Turner Trade|Machinist Trade|Tool and Die Making|Sheet Metal Work|Foundry Technology|Blacksmithing|Tailoring|Cutting and Sewing|Embroidery|Weaving|Knitting|Leather Technology|Footwear Technology|Printing Technology|Book Binding|Paper Technology|Rubber Technology|Plastic Technology|Paint Technology|Chemical Plant Operation|Petroleum Refining|Mining Technology|Surveying Trade|Draftsmanship|Civil Drafting|Mechanical Drafting|Electrical Drafting|Computer Operator|Data Entry Operation|Stenography English|Stenography Hindi|Secretarial Practice Vocational|Office Assistant|Front Office Management|Housekeeping|Food and Beverage Service|Bakery and Confectionery|Cookery|Catering Technology|Bartending|Travel Agency Operation|Tour Guiding|Ticketing|Logistics Operation|Warehouse Management|Retail Sales|Customer Service|Call Centre Operation|Beauty Therapy|Hair Dressing|Spa Therapy|Fitness Training|Yoga Instruction|Driving|Heavy Vehicle Driving|Crane Operation|Forklift Operation|Welding Inspection|Quality Inspection|Safety Supervision|Fire Fighting|Security Services',
  'Sports & Physical Education': 'Physical Education|Sports Science|Sports Coaching|Athletics|Cricket|Football|Basketball|Volleyball|Badminton|Table Tennis|Tennis|Hockey|Kabaddi|Kho Kho|Wrestling|Boxing|Judo|Karate|Taekwondo|Kung Fu|Martial Arts|Swimming|Diving|Rowing|Canoeing|Sailing|Surfing|Skating|Ice Skating|Skiing|Mountaineering|Rock Climbing|Trekking|Cycling|Running|Marathon Training|Weightlifting|Powerlifting|Bodybuilding|Gymnastics|Yoga Studies|Meditation|Chess|Carrom|Bridge Card Game|Esports|Sports Nutrition|Sports Psychology|Sports Medicine|Sports Management Studies|Sports Journalism Studies|Adventure Sports|Archery|Shooting Sport|Fencing|Golf|Rugby|Baseball|Softball|Handball|Netball|Squash|Billiards|Snooker|Bowling',
  'Home Science': 'Home Science|Food and Nutrition|Human Development|Family Resource Management|Textiles and Clothing|Home Management|Child Care|Early Childhood Care|Parenting Education|Consumer Education|Interior Decoration|Meal Planning|Diet Planning|Food Preservation|Food Safety|Household Management|Laundry Science|Garment Care|Embroidery and Needlework|Knitting and Crochet|Home Nursing|First Aid Home|Family Health|Adolescent Health|Women Health|Elderly Care|Disability Care|Community Nutrition|Public Nutrition|Clinical Nutrition|Sports Nutrition Studies',
  Education: 'Education Studies|Early Childhood Education|Primary Education|Secondary Education|Higher Education|Special Education|Inclusive Education|Adult Education|Distance Education|Online Education|Educational Technology|Curriculum Studies|Pedagogy|Teaching Methodology|Classroom Management|Educational Psychology Studies|Educational Administration|Educational Leadership|Teacher Education|Physical Education Teaching|Language Teaching|Mathematics Teaching|Science Teaching|Social Science Teaching|Computer Education|Value Education|Moral Education|Environmental Education Studies|Health Education Studies|Art Education Studies|Music Education|Vocational Education|Technical Education|Professional Education|Research in Education|Educational Measurement|Educational Evaluation|Guidance and Counselling|Career Counselling|School Counselling',
  'Philosophy & Religious Studies': 'Philosophy Studies|Indian Philosophy|Western Philosophy|Ethics Studies|Logic Studies|Metaphysics|Epistemology|Aesthetics|Political Philosophy|Philosophy of Science|Philosophy of Mind|Philosophy of Language|Existentialism|Vedanta|Yoga Philosophy|Samkhya Philosophy|Nyaya Philosophy|Vaisheshika Philosophy|Mimamsa Philosophy|Charvaka Philosophy|Buddhist Philosophy|Jain Philosophy|Sikh Philosophy|Islamic Philosophy|Christian Philosophy|Theology Studies|Comparative Theology|Spirituality Studies|Meditation Studies|Mindfulness Studies',
  General: 'General Knowledge Studies|Current Affairs|Aptitude Studies|Reasoning Ability|Logical Reasoning|Verbal Reasoning|Non-Verbal Reasoning|Quantitative Aptitude|Data Interpretation|General Studies|Civil Services Studies|Competitive Exam Studies|Olympiad Studies|Scholarship Exam Studies|Entrance Exam Studies|Interview Skills|Group Discussion|Personality Development|Communication Skills Studies|Soft Skills|Life Skills Studies|Study Skills|Memory Techniques|Speed Reading|Handwriting Improvement|Typing Skills|Computer Typing|General Awareness|Environmental Awareness|Digital Awareness|Financial Awareness|Legal Awareness|Health Awareness',
  Skill: 'Coding|Programming Skills|Web Development Skills|App Development Skills|Data Analysis Skills|Artificial Intelligence Skills|Machine Learning Skills|Digital Marketing Skills|Content Creation|Video Creation|Photo Editing|Graphic Designing|Presentation Skills|Excel Skills|Spreadsheet Skills|Word Processing|PowerPoint Skills|Internet Skills|Online Safety|Cyber Safety|Entrepreneurship Skills|Business Skills|Sales Skills|Marketing Skills|Leadership Skills|Teamwork Skills|Problem Solving|Critical Thinking|Creative Thinking|Design Thinking Skills|Innovation Skills|Research Skills|Writing Skills|Reading Skills|Listening Skills|Speaking Skills|Debate Skills|Negotiation Skills Studies|Cooking Skills|Baking Skills|Gardening Skills|Home Repair Skills|Car Maintenance|Bike Maintenance|First Aid Skills|Swimming Skills|Driving Skills',
};
const SUBJECT_WORLD_ALIASES = {
  'Book Keeping & Accountancy': ['BK', 'Book Keeping', 'Accounts', 'Bookkeeping'],
  'Organisation of Commerce & Management': ['OC', 'OCM', 'Organisation of Commerce'],
  'Secretarial Practice': ['SP', 'Secretarial'],
  'Computer Science': ['CS', 'Comp Sci'],
  'Information Technology': ['IT', 'Info Tech'],
  'Mathematics': ['Maths', 'Math'],
  'Physical Education': ['PE', 'PT', 'Physical Training'],
  'Environmental Science': ['EVS', 'Environment'],
  'Business Studies': ['BS', 'Business'],
  'Accountancy': ['Accounts', 'Acc'],
  'Economics': ['Eco', 'Econ'],
  'English': ['Eng'],
  'Hindi': ['Hin'],
  'Marathi': ['Mar'],
  'Artificial Intelligence': ['AI'],
  'Machine Learning': ['ML'],
  'Data Science': ['DS'],
  'Goods and Services Tax': ['GST'],
  'Income Tax': ['IT Tax', 'Tax'],
  'Human Resource Management': ['HR', 'HRM'],
  'UI UX Design': ['UI/UX', 'UX', 'UI'],
  'Search Engine Optimization': ['SEO'],
  'General Knowledge': ['GK'],
  'Information and Communication Technology': ['ICT'],
  'Electronics and Telecommunication Engineering': ['ENTC', 'E&TC', 'EXTC'],
  'Obstetrics and Gynecology': ['OBGY', 'Gynaecology'],
  'Ear Nose Throat': ['ENT'],
  'ENT': ['Ear Nose Throat'],
  'Chartered Accountancy Studies': ['CA'],
  'Company Secretary Studies': ['CS Course'],
  'Cost and Management Accountancy': ['CMA'],
};
const SUBJECT_CATALOGUE = (() => {
  const byName = new Map();
  const add = (name, streams, category) => {
    const key = subjectNormalizeName(name);
    if (!key) return;
    const aliases = SUBJECT_WORLD_ALIASES[name] || [];
    if (byName.has(key)) {
      const entry = byName.get(key);
      entry.streams = [...new Set([...entry.streams, ...streams])];
      entry.aliases = [...new Set([...(entry.aliases || []), ...aliases])];
      return;
    }
    byName.set(key, { name, streams: [...streams], category, aliases: [...aliases],
      catalogueNote: 'Unverified starting list — check official rules.' });
  };
  SUBJECT_CATALOGUE_RAW.forEach(([name, streams, category]) => add(name, streams, category));
  Object.entries(SUBJECT_WORLD_RAW).forEach(([category, names]) => {
    names.split('|').forEach((name) => add(name.trim(), SUBJECT_WORLD_STREAMS[category] || ['General / Other'], category));
  });
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
})();
function subjectCatalogueCategories() {
  return [...new Set(SUBJECT_CATALOGUE.map((e) => e.category))].sort();
}
function subjectCatalogueEntry(name) {
  const key = subjectNormalizeName(name);
  return SUBJECT_CATALOGUE.find((e) => subjectNormalizeName(e.name) === key)
    || SUBJECT_CATALOGUE.find((e) => (e.aliases || []).some((a) => subjectNormalizeName(a) === key))
    || null;
}
function subjectResolveCatalogueName(name) {
  const entry = subjectCatalogueEntry(name);
  return entry ? entry.name : subjectClean(name, 120);
}
function subjectSearchCatalogue(query = '', { category = '', stream = '', limit = 80 } = {}) {
  const q = subjectNormalizeName(query);
  const scored = [];
  for (const entry of SUBJECT_CATALOGUE) {
    if (category && entry.category !== category) continue;
    if (stream && !entry.streams.includes(stream)) continue;
    if (!q) { scored.push([3, entry]); continue; }
    const name = subjectNormalizeName(entry.name);
    const aliases = (entry.aliases || []).map(subjectNormalizeName);
    let score = -1;
    if (name === q || aliases.includes(q)) score = 0;
    else if (name.startsWith(q) || aliases.some((a) => a.startsWith(q))) score = 1;
    else if (name.includes(q) || aliases.some((a) => a.includes(q))) score = 2;
    else if (subjectNormalizeName(entry.category).includes(q)) score = 3;
    if (score >= 0) scored.push([score, entry]);
  }
  return scored.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name))
    .slice(0, Math.max(1, limit)).map(([, entry]) => entry);
}
// Reuse by normalised name (alias-resolved), else create a real
// subject record. Never deletes or archives anything; selecting an
// archived subject unarchives it so it appears in My Subjects.
function subjectEnsureInState(state, rawName, idFactory) {
  const name = subjectResolveCatalogueName(rawName);
  if (!name || subjectNormalizeName(name) === 'general / no subject'
    || subjectNormalizeName(name) === 'general' || subjectNormalizeName(name) === 'no subject') {
    return { state, subject: null, created: false };
  }
  const next = JSON.parse(JSON.stringify(state));
  next.subjects = Array.isArray(next.subjects) ? next.subjects : [];
  let subject = next.subjects.find((s) => subjectNormalizeName(s.name) === subjectNormalizeName(name));
  let created = false;
  if (!subject) {
    const entry = subjectCatalogueEntry(name);
    subject = {
      id: idFactory(), name, note: '', attended: 0, total: 0, marks: [],
      chapters: [], archived: false, code: '',
      category: entry ? entry.category : 'Custom', teacher: '',
      description: '', credits: 0,
    };
    next.subjects.push(subject);
    created = true;
  } else if (subject.archived) {
    subject.archived = false;
  }
  return { state: next, subject, created };
}

function subjectNormalizeName(name) {
  return String(name || '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
}
function subjectClean(value, max = 300) {
  return String(value ?? '').trim().slice(0, max);
}
function subjectFilterCatalogue({ stream = '', query = '', category = '' } = {}) {
  return subjectSearchCatalogue(query, { stream, category, limit: 10000 });
}
function subjectValidateDraft(draft) {
  const errors = [];
  if (!subjectClean(draft.country)) errors.push('Select or type your country.');
  if (!subjectClean(draft.board)) errors.push('Select your board.');
  if (!subjectClean(draft.level)) errors.push('Select your class / level.');
  if (!subjectClean(draft.stream)) errors.push('Select your stream.');
  const picks = draft.picks || [];
  if (!picks.length) errors.push('Select at least one subject.');
  const seen = new Set();
  for (const pick of picks) {
    const key = subjectNormalizeName(pick.name);
    if (!key) errors.push('A selected subject has no name.');
    if (seen.has(key)) errors.push(`"${pick.name}" is selected twice.`);
    seen.add(key);
    if (!SUBJECT_SELECTION_TYPES.includes(pick.selectionType)) {
      errors.push(`Choose compulsory, optional or elective for "${pick.name}".`);
    }
  }
  return [...new Set(errors)];
}
// Build next state: reuse existing subjects by name (history kept),
// create new ones, archive previously-combined subjects now removed
// (never delete marks/notes/attendance/history).
function subjectApplyCombination(state, draft, idFactory) {
  const errors = subjectValidateDraft(draft);
  if (errors.length) return { errors, state: null };
  const next = JSON.parse(JSON.stringify(state));
  const previousIds = new Set(next.preferences?.subjectCombination?.subjectIds || []);
  const byName = new Map(next.subjects.map((s) => [subjectNormalizeName(s.name), s]));
  const subjectIds = [];
  const types = {};
  for (const pick of draft.picks) {
    let subject = byName.get(subjectNormalizeName(pick.name));
    if (!subject) {
      subject = {
        id: idFactory(), name: subjectClean(pick.name, 120), note: '',
        attended: 0, total: 0, marks: [], chapters: [], archived: false,
        code: '', category: subjectClean(pick.category || ''), teacher: '',
        description: '', credits: 0,
      };
      next.subjects.push(subject);
      byName.set(subjectNormalizeName(subject.name), subject);
    }
    subject.archived = false;
    subject.stream = subjectClean(draft.stream);
    subject.board = subjectClean(draft.board);
    subject.classYear = subjectClean(draft.level);
    subject.academicYear = subjectClean(draft.academicYear || '');
    subject.selectionType = pick.selectionType;
    if (pick.category && !subject.category) subject.category = subjectClean(pick.category);
    subjectIds.push(subject.id);
    types[subject.id] = pick.selectionType;
  }
  let archivedCount = 0;
  for (const subject of next.subjects) {
    if (previousIds.has(subject.id) && !subjectIds.includes(subject.id) && !subject.archived) {
      subject.archived = true; archivedCount += 1;
    }
  }
  const history = Array.isArray(next.preferences?.subjectCombination?.history)
    ? next.preferences.subjectCombination.history.slice(-9) : [];
  next.preferences = {
    ...next.preferences,
    subjectCombination: {
      country: subjectClean(draft.country), board: subjectClean(draft.board),
      institution: subjectClean(draft.institution || ''),
      level: subjectClean(draft.level), stream: subjectClean(draft.stream),
      academicYear: subjectClean(draft.academicYear || ''),
      subjectIds, types, history,
      catalogueVerified: false,
      updatedAt: new Date().toISOString(),
    },
  };
  next.profile = {
    ...next.profile,
    institution: subjectClean(draft.institution || '') || next.profile.institution,
    educationSystem: subjectClean(draft.board),
    className: subjectClean(draft.level),
    academicYear: subjectClean(draft.academicYear || '') || next.profile.academicYear,
    selectedSubjectIds: subjectIds.slice(0, 100),
  };
  return { errors: [], state: next, subjectIds, archivedCount };
}
function subjectArchiveYear(state, { academicYear = '', level = '' } = {}) {
  const next = JSON.parse(JSON.stringify(state));
  const combo = next.preferences?.subjectCombination || {};
  const ids = new Set(combo.subjectIds || []);
  let archivedCount = 0;
  for (const subject of next.subjects) {
    if ((ids.size ? ids.has(subject.id) : !subject.archived) && !subject.archived) {
      subject.archived = true; archivedCount += 1;
    }
  }
  const history = Array.isArray(combo.history) ? combo.history.slice(-9) : [];
  if (ids.size) history.push({ ...combo, history: undefined, archivedAt: new Date().toISOString() });
  next.preferences = {
    ...next.preferences,
    subjectCombination: {
      ...combo, subjectIds: [], types: {}, history,
      academicYear: subjectClean(academicYear), level: subjectClean(level) || combo.level || '',
      updatedAt: new Date().toISOString(),
    },
  };
  next.profile = {
    ...next.profile,
    academicYear: subjectClean(academicYear) || next.profile.academicYear,
    className: subjectClean(level) || next.profile.className,
    selectedSubjectIds: [],
  };
  return { state: next, archivedCount };
}
function subjectCombinationExport(state) {
  const combo = state.preferences?.subjectCombination || {};
  const byId = new Map((state.subjects || []).map((s) => [s.id, s]));
  return {
    app: 'INVICTUS', kind: 'subject-combination', version: 1,
    exportedAt: new Date().toISOString(), catalogueVerified: false,
    country: combo.country || '', board: combo.board || '',
    institution: combo.institution || '', level: combo.level || '',
    stream: combo.stream || '', academicYear: combo.academicYear || '',
    subjects: (combo.subjectIds || []).map((id) => byId.get(id)).filter(Boolean)
      .map((s) => ({
        name: s.name, code: s.code || '', category: s.category || '',
        stream: s.stream || '', board: s.board || '', classYear: s.classYear || '',
        semester: s.semester || '', credits: s.credits || 0,
        maxMarks: s.maxMarks ?? null, passMarks: s.passMarks ?? null,
        examType: s.examType || '', teacher: s.teacher || '',
        note: s.note || '', selectionType: s.selectionType || 'optional',
      })),
  };
}
function subjectParseCombinationImport(text) {
  let data;
  try { data = JSON.parse(text); } catch { return { errors: ['That file is not valid JSON.'] }; }
  if (!data || data.kind !== 'subject-combination' || !Array.isArray(data.subjects)) {
    return { errors: ['That file is not an INVICTUS subject-combination export.'] };
  }
  if (data.subjects.length > 200) return { errors: ['Too many subjects in that file (max 200).'] };
  const draft = {
    country: subjectClean(data.country), board: subjectClean(data.board),
    institution: subjectClean(data.institution), level: subjectClean(data.level),
    stream: subjectClean(data.stream), academicYear: subjectClean(data.academicYear),
    picks: data.subjects.map((s) => ({
      name: subjectClean(s?.name, 120), category: subjectClean(s?.category),
      selectionType: SUBJECT_SELECTION_TYPES.includes(s?.selectionType) ? s.selectionType : 'optional',
    })),
  };
  const errors = subjectValidateDraft(draft);
  return errors.length ? { errors } : { errors: [], draft };
}
// Local guidance only — no cloud AI, no invented board rules.
function subjectRecommendations(draft) {
  const picks = draft.picks || [];
  const byType = (t) => picks.filter((p) => p.selectionType === t).map((p) => p.name);
  const notes = [];
  notes.push(`Your combination: ${picks.length} subject${picks.length === 1 ? '' : 's'} for ${draft.level || 'your class'} · ${draft.stream || 'your stream'} · ${draft.board || 'your board'}.`);
  if (byType('compulsory').length) notes.push(`Marked compulsory by you: ${byType('compulsory').join(', ')}. Confirm these with your school/college — INVICTUS cannot verify board rules.`);
  else notes.push('No subject is marked compulsory yet. Check your official subject list and mark compulsory subjects yourself.');
  if (byType('optional').length) notes.push(`Optional: ${byType('optional').join(', ')}. Optional subjects are the easiest to change later; changing archives the old subject and keeps its history.`);
  if (byType('elective').length) notes.push(`Elective: ${byType('elective').join(', ')}. Electives are good for interest/skill pathways; check timetable clashes with your college.`);
  const names = picks.map((p) => subjectNormalizeName(p.name));
  const has = (n) => names.includes(subjectNormalizeName(n));
  if (has('Accountancy') || has('Book Keeping & Accountancy')) notes.push('Pathway idea: Accountancy + Economics + Business Studies is a common commerce direction toward B.Com / CA / finance study. This is general guidance, not an official requirement.');
  if (has('Physics') && has('Chemistry') && has('Biology')) notes.push('Pathway idea: Physics + Chemistry + Biology is a common direction toward medical/life-science study. Check official eligibility for any course you target.');
  if (has('Physics') && has('Chemistry') && has('Mathematics')) notes.push('Pathway idea: Physics + Chemistry + Mathematics is a common direction toward engineering/technology study. Check official eligibility for any course you target.');
  if (!picks.some((p) => p.category === 'Language')) notes.push('No language subject is selected. Many boards/colleges require a language — please check your official list before saving.');
  if (picks.length > 8) notes.push('That is a heavy load. Make sure your timetable can really fit every subject before saving.');
  notes.push('Official board/college requirements always override this local guidance. The catalogue is unverified and fully customisable.');
  return notes;
}
function subjectDashboardRows(state, todayKey = '') {
  const combo = state.preferences?.subjectCombination || {};
  const ids = new Set(combo.subjectIds || []);
  const selected = (state.subjects || []).filter((s) =>
    ids.size ? ids.has(s.id) && !s.archived : !s.archived);
  return selected.map((subject) => {
    const marks = subject.marks || [];
    const avg = marks.length
      ? Number((marks.reduce((sum, m) => sum + (m.max ? (m.score / m.max) * 100 : 0), 0) / marks.length).toFixed(1))
      : null;
    return {
      subject, avg,
      attendancePct: subject.total ? Math.round((subject.attended / subject.total) * 100) : null,
      homeworkPending: (state.homework || []).filter((t) => t.subjectId === subject.id && !t.done).length,
      timetableCount: (state.timetable || []).filter((e) => e.subjectId === subject.id).length,
      notesCount: (state.notes || []).filter((n) => n.subjectId === subject.id).length,
      upcomingExams: (state.events || []).filter((e) =>
        e.subjectId === subject.id && (!todayKey || String(e.date || '') >= todayKey)).length,
      chaptersDone: (subject.chapters || []).filter((c) => c.done).length,
      chaptersTotal: (subject.chapters || []).length,
    };
  });
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SUBJECT_BOARDS, SUBJECT_STREAMS, SUBJECT_LEVELS, SUBJECT_SELECTION_TYPES,
    SUBJECT_EXAM_TYPES, SUBJECT_CATALOGUE, subjectNormalizeName,
    subjectFilterCatalogue, subjectValidateDraft, subjectApplyCombination,
    subjectArchiveYear, subjectCombinationExport, subjectParseCombinationImport,
    subjectRecommendations, subjectDashboardRows, SUBJECT_WORLD_RAW,
    subjectCatalogueCategories, subjectCatalogueEntry,
    subjectResolveCatalogueName, subjectSearchCatalogue, subjectEnsureInState,
  };
}
