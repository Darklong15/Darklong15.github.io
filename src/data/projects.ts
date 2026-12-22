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
  description: 'Asistente de IA local-first con consola web offline y un núcleo en Python sin dependencias externas obligatorias.',
  version: 'v0.4.0',
  license: 'MIT',
  metrics: [
    { value: 0, label: 'dependencias externas en el núcleo' },
    { value: 368, label: 'pruebas' },
    { value: 7, label: 'Agent Skills' },
    { value: 4, label: 'proveedores' },
  ],
  features: [
    { name: 'chat-ui', detail: 'Organiza el contexto y las tareas por workspace.' },
    { name: 'API interna', detail: 'Bloquea solicitudes que no superan la validación.' },
    { name: 'brief / rescue', detail: 'Recupera el contexto y encuentra el siguiente paso.' },
    { name: 'Voz local', detail: 'Procesa la voz en RAM con pulsar para hablar.' },
  ],
} as const satisfies FeaturedProject;

export const fallbackRepositories: readonly Repository[] = [
  {
    name: featuredProject.name,
    url: featuredProject.url,
    description: 'Núcleo local-first en Python con validadores fail-closed, 7 Agent Skills y 368 pruebas.',
    language: featuredProject.language,
  },
  {
    name: 'Darklong15.github.io',
    url: 'https://github.com/Darklong15/Darklong15.github.io',
    description: 'Código fuente de este portafolio técnico estático.',
    language: 'Astro',
  },
];
