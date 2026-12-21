export interface Repository {
  name: string;
  url: `https://github.com/${string}`;
  description?: string;
  language?: string;
  updatedAt?: string;
}

interface FeaturedProject extends Repository {
  version: string;
  license: string;
  metrics: readonly { value: number; label: string }[];
  features: readonly { name: string; detail: string }[];
}

export const featuredProject = {
  name: 'ia-personal',
  url: 'https://github.com/Darklong15/ia-personal',
  language: 'Python',
  description: 'Asistente de IA local-first con consola web offline y un núcleo en Python.',
  version: 'v0.4.0',
  license: 'MIT',
  metrics: [
    { value: 0, label: 'dependencias externas obligatorias en el núcleo' },
    { value: 368, label: 'pruebas en Python 3.11 / 3.12 / 3.13' },
    { value: 7, label: 'Agent Skills' },
    { value: 4, label: 'proveedores' },
  ],
  features: [
    { name: 'chat-ui', detail: 'Consola web offline con Workspaces.' },
    { name: 'brief / rescue', detail: 'Flujos de trabajo integrados en el asistente.' },
    { name: 'API interna', detail: 'Autenticación HMAC-SHA-256 y comportamiento fail-safe.' },
    { name: 'Voz local', detail: 'Pipeline de voz que se ejecuta en RAM.' },
  ],
} as const satisfies FeaturedProject;

export const fallbackRepositories: readonly Repository[] = [
  {
    name: featuredProject.name,
    url: featuredProject.url,
    description: featuredProject.description,
    language: featuredProject.language,
  },
  {
    name: 'Darklong15.github.io',
    url: 'https://github.com/Darklong15/Darklong15.github.io',
    description: 'Código fuente de este portafolio técnico estático.',
    language: 'Astro',
  },
];
