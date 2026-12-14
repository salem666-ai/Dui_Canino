export interface DepartmentCatalog {
  name: string;
  municipalities: string[];
}

export const EL_SALVADOR_DEPARTMENTS: DepartmentCatalog[] = [
  {
    name: 'La Libertad',
    municipalities: [
      'Colón / Lourdes',
      'Santa Tecla',
      'Antiguo Cuscatlán',
      'Nuevo Cuscatlán',
      'Zaragoza',
      'San Juan Opico',
      'Quezaltepeque',
      'La Libertad (Puerto)',
      'Ciudad Arce',
    ],
  },
  {
    name: 'San Salvador',
    municipalities: [
      'San Salvador',
      'Soyapango',
      'Mejicanos',
      'Ilopango',
      'Apopa',
      'San Marcos',
      'Cuscatancingo',
      'Ciudad Delgado',
      'Ayutuxtepeque',
      'Santo Tomás',
      'Tonacatepeque',
    ],
  },
  {
    name: 'Santa Ana',
    municipalities: ['Santa Ana', 'Chalchuapa', 'Metapán', 'Coatepeque', 'El Congo'],
  },
  {
    name: 'San Miguel',
    municipalities: ['San Miguel', 'Ciudad Barrios', 'Chinameca', 'El Tránsito', 'Moncagua'],
  },
  {
    name: 'Sonsonate',
    municipalities: ['Sonsonate', 'Sonzacate', 'Acajutla', 'Izalco', 'Juayúa', 'Nahuizalco'],
  },
  {
    name: 'Usulután',
    municipalities: ['Usulután', 'Jiquilisco', 'Santiago de María', 'Berlín', 'Alegría'],
  },
  {
    name: 'Ahuachapán',
    municipalities: ['Ahuachapán', 'Atiquizaya', 'Concepción de Ataco', 'Apaneca', 'Jujutla'],
  },
  {
    name: 'La Paz',
    municipalities: ['Zacatecoluca', 'Olocuilta', 'San Luis Talpa', 'Santiago Nonualco'],
  },
  {
    name: 'Cuscatlán',
    municipalities: ['Cojutepeque', 'Suchitoto', 'San Pedro Perulapán', 'San Rafael Cedros'],
  },
  {
    name: 'Chalatenango',
    municipalities: ['Chalatenango', 'Nueva Concepción', 'La Palma', 'Tejutla'],
  },
  {
    name: 'La Unión',
    municipalities: ['La Unión', 'Santa Rosa de Lima', 'Conchagua', 'Anamorós'],
  },
  {
    name: 'San Vicente',
    municipalities: ['San Vicente', 'San Sebastián', 'Tecoluca', 'Apastepeque'],
  },
  {
    name: 'Morazán',
    municipalities: ['San Francisco Gotera', 'Jocoro', 'Perquín', 'Corinto'],
  },
  {
    name: 'Cabañas',
    municipalities: ['Sensuntepeque', 'Ilobasco', 'Victoria', 'Tejutepeque'],
  },
];

export const COMMON_VACCINES: string[] = [
  'Séxtuple (Múltiple Canina)',
  'Rabia',
  'Triple Felina',
  'Bordetella (Tos de las perreras)',
  'Leucemia Felina (FeLV)',
  'Quíntuple Canina',
  'Giardia',
];

export const COMMON_ANTIPULGAS: string[] = [
  'NexGard',
  'Bravecto',
  'Simparica',
  'Desparasitación Interna',
  'Frontline Plus',
  'Revolution Plus',
];

export const HUELLACARE_SUPPORT_WHATSAPP = '50370001234';
