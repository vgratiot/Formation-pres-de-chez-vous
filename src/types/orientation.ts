export type DepartmentCode = '02' | '51' | '60' | '77' | '80';

export type EstablishmentCategory = 'lycee_gt' | 'lycee_pro' | 'cfa' | 'mixte';

export type EstablishmentFilterGroup = 'Lycée' | 'CFA' | 'Mixte';

export type EstablishmentSubType = string;

export type EstablishmentStatus = 'Public' | 'Privé';

export type InternatStatus = 'Oui' | 'Non' | 'Indéterminé';

export type TrainingModality = 'Voie scolaire' | 'Apprentissage';

export type DiplomaLevel =
  | 'CAP'
  | 'CAPa'
  | 'Bac professionnel'
  | 'Bac technologique'
  | 'Bac général'
  | 'Bac français international'
  | 'BMA / BNMA'
  | 'BPJEPS';

export type ProfessionalSector =
  | 'Agriculture, animaux'
  | 'Armée, sécurité'
  | 'Arts, culture, artisanat'
  | 'Commerce, marketing, vente'
  | 'Construction, architecture, travaux publics'
  | 'Électricité, électronique, robotique'
  | 'Environnement, énergies, propreté'
  | 'Gestion des entreprises, comptabilité'
  | 'Hôtellerie-restauration, tourisme'
  | 'Information-communication, audiovisuel'
  | 'Informatique, Internet'
  | 'Lettres, langues, enseignement'
  | 'Logistique, transport'
  | 'Matières premières, fabrication, industries'
  | 'Mécanique'
  | 'Santé, social, sport'
  | 'Sciences';

export interface Formation {
  id: string;
  title: string;
  sector: ProfessionalSector;
  sectors: ProfessionalSector[];
  subSectors: string[];
  careers: string[];
  diploma: DiplomaLevel;
  qualificationLevel: string;
  duration: string;
  modalities: TrainingModality[];
  voieScolaireNote?: string;
  apprentissageNote?: string;
  specialitePrecision?: string;
  admission: string;
  onisepUrl: string;
}

export interface Establishment {
  id: string;
  uai: string;
  siret?: string;
  name: string;
  rawType?: string;
  category: EstablishmentCategory;
  filterGroup: EstablishmentFilterGroup;
  subType: EstablishmentSubType;
  status: EstablishmentStatus;
  statusDetail?: string;
  ministere?: string;
  address: string;
  postalCode: string;
  commune: string;
  department: DepartmentCode;
  academie?: string;
  lat: number;
  lng: number;
  isApproxCoords?: boolean;
  phone: string;
  email?: string;
  website: string;
  onisepUrl?: string;
  internat: InternatStatus;
  internatDetails?: string;
  accessibility: string;
  restauration: string;
  transport: string;
  jpoInfo?: string;
  miniStageInfo?: string;
  languages: string[];
  specialSections: string[];
  sportSections: string[];
  specialties?: string[];
  modalities: TrainingModality[];
  formations: Formation[];
  source: string;
  lastVerified: string;
  reliability: string;
}

export interface SearchFilters {
  query: string;
  department: DepartmentCode | 'all';
  filterGroup: EstablishmentFilterGroup | 'all';
  status: EstablishmentStatus | 'all';
  internat: InternatStatus | 'all';
  diploma: DiplomaLevel | 'all';
  modality: TrainingModality | 'all';
  sector: ProfessionalSector | 'all';
  sectors?: ProfessionalSector[];
  career: string;
  language: string;
  sportSection: string;
  specialOption: string;
  homeLocation: string;
  radiusKm: number | null;
}

export interface CommuneCoord {
  name: string;
  postalCode: string;
  department: DepartmentCode;
  lat: number;
  lng: number;
}

export interface EnviePathway {
  id: string;
  label: string;
  shortDesc: string;
  sectors: ProfessionalSector[];
  suggestedCareers: Array<{ label: string; searchTerm: string }>;
  diplomas: DiplomaLevel[];
}

export interface SelectionEntry {
  establishmentId: string;
  formationIds: string[] | null;
}

