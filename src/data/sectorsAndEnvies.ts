import {
  CommuneCoord,
  DepartmentCode,
  DiplomaLevel,
  EnviePathway,
  ProfessionalSector,
} from '../types/orientation';

export interface DepartmentMeta {
  code: DepartmentCode;
  name: string;
  academie: string;
  region: string;
  center: [number, number];
  zoom: number;
}

export const DEPARTMENTS: DepartmentMeta[] = [
  {
    code: '02',
    name: 'Aisne',
    academie: "Académie d'Amiens",
    region: 'Hauts-de-France',
    center: [49.56, 3.55],
    zoom: 9,
  },
  {
    code: '51',
    name: 'Marne',
    academie: 'Académie de Reims',
    region: 'Grand Est',
    center: [48.95, 4.18],
    zoom: 9,
  },
  {
    code: '60',
    name: 'Oise',
    academie: "Académie d'Amiens",
    region: 'Hauts-de-France',
    center: [49.41, 2.43],
    zoom: 9,
  },
  {
    code: '77',
    name: 'Seine-et-Marne',
    academie: 'Académie de Créteil',
    region: 'Île-de-France',
    center: [48.62, 2.95],
    zoom: 9,
  },
  {
    code: '80',
    name: 'Somme',
    academie: "Académie d'Amiens",
    region: 'Hauts-de-France',
    center: [49.95, 2.28],
    zoom: 9,
  },
];

export const ALL_SECTORS: ProfessionalSector[] = [
  'Agriculture, animaux',
  'Armée, sécurité',
  'Arts, culture, artisanat',
  'Commerce, marketing, vente',
  'Construction, architecture, travaux publics',
  'Électricité, électronique, robotique',
  'Environnement, énergies, propreté',
  'Gestion des entreprises, comptabilité',
  'Hôtellerie-restauration, tourisme',
  'Information-communication, audiovisuel',
  'Informatique, Internet',
  'Lettres, langues, enseignement',
  'Logistique, transport',
  'Matières premières, fabrication, industries',
  'Mécanique',
  'Santé, social, sport',
  'Sciences',
];

export const ALL_DIPLOMAS: DiplomaLevel[] = [
  'CAP',
  'CAPa',
  'Bac professionnel',
  'Bac technologique',
  'Bac général',
  'Bac français international',
  'BMA / BNMA',
  'BPJEPS',
];

export const ALL_LANGUAGES: string[] = [
  'Anglais',
  'Allemand',
  'Espagnol',
  'Italien',
  'Portugais',
  'Chinois',
  'Japonais',
  'Russe',
  'Arabe',
  'Coréen',
  'Américain',
  'Langue des signes française (LSF)',
  'Picard',
  'Latin (LCA)',
  'Grec ancien (LCA)',
];

export const ALL_SPORT_SECTIONS: string[] = [
  'Section sportive',
];

export const ALL_SPECIAL_OPTIONS: string[] = [
  'Section européenne',
  'Section internationale',
  'Section arts',
  'Section théâtre',
  'Section sportive',
  'Lycée des métiers',
  'Lycée agricole',
  'Maison familiale rurale (alternance)',
  'EREA (enseignement adapté)',
  'École de production',
  'Micro-lycée (raccrochage)',
];

export const ENVIE_PATHWAYS: EnviePathway[] = [
  {
    id: 'animaux-nature',
    label: "J'aime les animaux et la nature",
    shortDesc: 'Élevage, soins animaliers, chevaux, agriculture, forêt, aménagements paysagers',
    sectors: ['Agriculture, animaux', 'Environnement, énergies, propreté'],
    suggestedCareers: [
      { label: 'Élevage / Agriculture', searchTerm: 'agricole' },
      { label: 'Métiers du cheval / hippique', searchTerm: 'hippique' },
      { label: 'Palefrenier / Lad-cavalier', searchTerm: 'palefrenier' },
      { label: 'Jardinier-paysagiste', searchTerm: 'paysag' },
      { label: 'Forêt / Sylviculture', searchTerm: 'forêt' },
    ],
    diplomas: ['CAPa', 'Bac professionnel', 'Bac technologique'],
  },
  {
    id: 'mecanique-auto',
    label: "J'aime démonter, réparer et la mécanique",
    shortDesc: 'Automobile, moto, carrosserie, agroéquipement, maintenance industrielle, aéronautique',
    sectors: ['Mécanique', 'Matières premières, fabrication, industries'],
    suggestedCareers: [
      { label: 'Maintenance des véhicules (auto/moto)', searchTerm: 'véhicules' },
      { label: 'Carrosserie / Réparation', searchTerm: 'carrossier' },
      { label: 'Maintenance des matériels (agricoles/TP)', searchTerm: 'matériels' },
      { label: 'Maintenance industrielle / systèmes', searchTerm: 'maintenance' },
      { label: 'Aéronautique', searchTerm: 'aéronautique' },
    ],
    diplomas: ['CAP', 'Bac professionnel', 'Bac technologique'],
  },
  {
    id: 'batiment-construction',
    label: "J'aime construire et travailler de mes mains",
    shortDesc: 'Menuiserie, électricité, plomberie, maçonnerie, peinture, couverture, architecture',
    sectors: ['Construction, architecture, travaux publics', 'Électricité, électronique, robotique'],
    suggestedCareers: [
      { label: 'Menuisier / Agencement / Bois', searchTerm: 'menuisier' },
      { label: 'Électricien / Électrotechnique', searchTerm: 'électric' },
      { label: 'Maçon / Gros œuvre', searchTerm: 'maçon' },
      { label: 'Chauffage / Plomberie / Climatisation', searchTerm: 'thermique' },
      { label: 'Peintre / Finition du bâtiment', searchTerm: 'peintre' },
      { label: 'Architecture / Études du bâtiment', searchTerm: 'bâtiment' },
    ],
    diplomas: ['CAP', 'Bac professionnel', 'Bac technologique'],
  },
  {
    id: 'cuisine-accueil',
    label: "J'aime cuisiner, pâtisser et accueillir",
    shortDesc: 'Cuisine, pâtisserie, boulangerie, service en restaurant, hôtellerie, alimentation',
    sectors: ['Hôtellerie-restauration, tourisme'],
    suggestedCareers: [
      { label: 'Cuisinier', searchTerm: 'cuisine' },
      { label: 'Pâtissier / Boulanger', searchTerm: 'pâtissier' },
      { label: 'Commercialisation et service en restauration', searchTerm: 'restauration' },
      { label: 'Hôtellerie / Accueil', searchTerm: 'hôtellerie' },
    ],
    diplomas: ['CAP', 'Bac professionnel', 'Bac technologique'],
  },
  {
    id: 'numerique-info',
    label: "J'aime l'informatique, les réseaux et la technologie",
    shortDesc: 'Cybersécurité, réseaux, systèmes numériques, STI2D, électronique, audiovisuel',
    sectors: ['Informatique, Internet', 'Électricité, électronique, robotique'],
    suggestedCareers: [
      { label: 'Cybersécurité, informatique et réseaux (CIEL)', searchTerm: 'cybersécurité' },
      { label: 'Systèmes numériques / Électronique', searchTerm: 'numérique' },
      { label: 'Bac techno STI2D (innovation & numérique)', searchTerm: 'STI2D' },
      { label: 'Métiers de l’audiovisuel / graphique', searchTerm: 'graphique' },
    ],
    diplomas: ['Bac professionnel', 'Bac technologique', 'Bac général'],
  },
  {
    id: 'sante-entraide',
    label: "J'aime aider, soigner et m'occuper des autres",
    shortDesc: 'Petite enfance, soins à la personne, animation, sanitaire et social (ASSP, ST2S)',
    sectors: ['Santé, social, sport'],
    suggestedCareers: [
      { label: 'Accompagnant éducatif petite enfance (AEPE)', searchTerm: 'petite enfance' },
      { label: 'Accompagnement, soins et services à la personne', searchTerm: 'soins' },
      { label: 'Services aux personnes (SAPAT / SAPVER)', searchTerm: 'services aux personnes' },
      { label: 'Bac techno ST2S (santé et social)', searchTerm: 'ST2S' },
    ],
    diplomas: ['CAP', 'CAPa', 'Bac professionnel', 'Bac technologique'],
  },
  {
    id: 'arts-spectacle',
    label: "J'aime créer, dessiner, le bois d'art ou la scène",
    shortDesc: 'Ébénisterie, céramique, gravure, mode, design, STD2A, sections arts & théâtre',
    sectors: ['Arts, culture, artisanat', 'Information-communication, audiovisuel'],
    suggestedCareers: [
      { label: 'Ébénisterie / Métiers d’art du bois', searchTerm: 'ébénist' },
      { label: 'Arts graphiques / Communication visuelle', searchTerm: 'graphique' },
      { label: 'Mode / Métiers du vêtement', searchTerm: 'vêtement' },
      { label: 'Bac techno STD2A (design et arts appliqués)', searchTerm: 'STD2A' },
      { label: 'Céramique / Gravure / Staff', searchTerm: 'céramique' },
    ],
    diplomas: ['CAP', 'BMA / BNMA', 'Bac professionnel', 'Bac technologique'],
  },
  {
    id: 'commerce-gestion',
    label: "J'aime conseiller, vendre ou gérer une entreprise",
    shortDesc: 'Commerce, vente, accueil, comptabilité, gestion-administration, STMG',
    sectors: ['Commerce, marketing, vente', 'Gestion des entreprises, comptabilité'],
    suggestedCareers: [
      { label: 'Métiers du commerce et de la vente', searchTerm: 'commerce' },
      { label: 'Équipier polyvalent du commerce', searchTerm: 'équipier polyvalent' },
      { label: 'Assistance à la gestion (AGOrA)', searchTerm: 'gestion' },
      { label: 'Métiers de l’accueil', searchTerm: 'accueil' },
      { label: 'Bac techno STMG', searchTerm: 'STMG' },
    ],
    diplomas: ['CAP', 'Bac professionnel', 'Bac technologique'],
  },
  {
    id: 'transport-securite',
    label: "J'aime la logistique, conduire ou la sécurité",
    shortDesc: 'Conduite routière, logistique, transport, sécurité, prévention, animation',
    sectors: ['Logistique, transport', 'Armée, sécurité'],
    suggestedCareers: [
      { label: 'Conducteur transport routier', searchTerm: 'conducteur' },
      { label: 'Opérateur / Technicien logistique', searchTerm: 'logistique' },
      { label: 'Métiers de la sécurité / Agent de sécurité', searchTerm: 'sécurité' },
      { label: 'Animateur socio-éducatif (BPJEPS)', searchTerm: 'animateur' },
    ],
    diplomas: ['CAP', 'Bac professionnel', 'BPJEPS'],
  },
  {
    id: 'sciences-general',
    label: "J'aime les sciences, les langues et les études générales",
    shortDesc: 'Bac général, Bac français international (BFI), STL sciences de laboratoire, langues rares',
    sectors: ['Lettres, langues, enseignement', 'Sciences'],
    suggestedCareers: [
      { label: 'Voie générale (Bac général)', searchTerm: 'bac général' },
      { label: 'Bac français international (BFI)', searchTerm: 'international' },
      { label: 'Sciences et technologies de laboratoire (STL)', searchTerm: 'STL' },
      { label: 'Bio-industries / Laboratoire', searchTerm: 'laboratoire' },
    ],
    diplomas: ['Bac général', 'Bac français international', 'Bac technologique'],
  },
];

export const COMMUNE_COORDS: CommuneCoord[] = [
  // 80 Somme
  { name: 'Amiens', postalCode: '80000', department: '80', lat: 49.8941, lng: 2.2958 },
  { name: 'Abbeville', postalCode: '80100', department: '80', lat: 50.1055, lng: 1.8368 },
  { name: 'Péronne', postalCode: '80200', department: '80', lat: 49.9296, lng: 2.9365 },
  { name: 'Albert', postalCode: '80300', department: '80', lat: 50.0026, lng: 2.6524 },
  { name: 'Montdidier', postalCode: '80500', department: '80', lat: 49.6485, lng: 2.5701 },
  { name: 'Doullens', postalCode: '80600', department: '80', lat: 50.1567, lng: 2.3404 },
  { name: 'Rue', postalCode: '80120', department: '80', lat: 50.2719, lng: 1.6678 },
  { name: 'Cottenchy', postalCode: '80440', department: '80', lat: 49.8112, lng: 2.3821 },
  // 02 Aisne
  { name: 'Saint-Quentin', postalCode: '02100', department: '02', lat: 49.8471, lng: 3.2874 },
  { name: 'Laon', postalCode: '02000', department: '02', lat: 49.5641, lng: 3.6199 },
  { name: 'Soissons', postalCode: '02200', department: '02', lat: 49.3817, lng: 3.3236 },
  { name: 'Château-Thierry', postalCode: '02400', department: '02', lat: 49.0462, lng: 3.4027 },
  { name: 'Chauny', postalCode: '02300', department: '02', lat: 49.6156, lng: 3.2191 },
  { name: 'Hirson', postalCode: '02500', department: '02', lat: 49.9219, lng: 4.0842 },
  { name: 'Vervins', postalCode: '02140', department: '02', lat: 49.8351, lng: 3.9089 },
  // 60 Oise
  { name: 'Beauvais', postalCode: '60000', department: '60', lat: 49.4295, lng: 2.0807 },
  { name: 'Compiègne', postalCode: '60200', department: '60', lat: 49.4178, lng: 2.8261 },
  { name: 'Creil', postalCode: '60100', department: '60', lat: 49.2583, lng: 2.4833 },
  { name: 'Nogent-sur-Oise', postalCode: '60180', department: '60', lat: 49.2751, lng: 2.4677 },
  { name: 'Senlis', postalCode: '60300', department: '60', lat: 49.2069, lng: 2.5858 },
  { name: 'Chantilly', postalCode: '60500', department: '60', lat: 49.1939, lng: 2.4708 },
  { name: 'Clermont', postalCode: '60600', department: '60', lat: 49.3788, lng: 2.4128 },
  { name: 'Noyon', postalCode: '60400', department: '60', lat: 49.5812, lng: 3.0001 },
  // 51 Marne
  { name: 'Reims', postalCode: '51100', department: '51', lat: 49.2583, lng: 4.0317 },
  { name: 'Châlons-en-Champagne', postalCode: '51000', department: '51', lat: 48.9567, lng: 4.3631 },
  { name: 'Épernay', postalCode: '51200', department: '51', lat: 49.0402, lng: 3.9592 },
  { name: 'Vitry-le-François', postalCode: '51300', department: '51', lat: 48.7254, lng: 4.5855 },
  { name: 'Avize', postalCode: '51190', department: '51', lat: 48.9718, lng: 4.0094 },
  { name: 'Sézanne', postalCode: '51120', department: '51', lat: 48.7235, lng: 3.7231 },
  { name: 'Sainte-Menehould', postalCode: '51800', department: '51', lat: 49.0902, lng: 4.8975 },
  // 77 Seine-et-Marne
  { name: 'Melun', postalCode: '77000', department: '77', lat: 48.5396, lng: 2.6606 },
  { name: 'Meaux', postalCode: '77100', department: '77', lat: 48.9602, lng: 2.8788 },
  { name: 'Fontainebleau', postalCode: '77300', department: '77', lat: 48.4047, lng: 2.7016 },
  { name: 'Chelles', postalCode: '77500', department: '77', lat: 48.8789, lng: 2.5931 },
  { name: 'Torcy', postalCode: '77200', department: '77', lat: 48.8499, lng: 2.6508 },
  { name: 'Provins', postalCode: '77160', department: '77', lat: 48.5608, lng: 3.2994 },
  { name: 'Coulommiers', postalCode: '77120', department: '77', lat: 48.8147, lng: 3.0844 },
  { name: 'Montereau-Fault-Yonne', postalCode: '77130', department: '77', lat: 48.3854, lng: 2.9502 },
  { name: 'Brie-Comte-Robert', postalCode: '77170', department: '77', lat: 48.6924, lng: 2.6114 },
  { name: 'Serris', postalCode: '77700', department: '77', lat: 48.8458, lng: 2.7875 },
];
