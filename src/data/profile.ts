interface SocialLink {
  label: string;
  url: `https://${string}`;
}

interface Profile {
  name: string;
  username: string;
  focus: string;
  location: string;
  status: string;
  links: Record<'github' | 'linkedin', SocialLink>;
}

interface StackArea {
  name: string;
  topics: readonly string[];
}

interface Credential {
  name: string;
  issuer: string;
}

export const profile = {
  name: 'Eriberto Orozco',
  username: 'Darklong15',
  focus: 'Desarrollo aplicaciones full-stack con IA local-first e infraestructura segura.',
  location: 'Guadalajara, MX',
  status: 'Disponible para proyectos y colaboraciones',
  links: {
    github: { label: 'GitHub', url: 'https://github.com/Darklong15' },
    linkedin: {
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/eriberto-orozco-rosas-853858314',
    },
  },
} as const satisfies Profile;

export const stack = [
  { name: 'Backend e IA', topics: ['Python', 'APIs REST', 'IA local-first', 'Agent Skills'] },
  { name: 'Frontend y web', topics: ['Astro', 'TypeScript', 'HTML semántico', 'CSS'] },
  { name: 'Bases de datos', topics: ['SQL', 'Modelado relacional'] },
  {
    name: 'Redes, seguridad e infraestructura',
    topics: ['Redes IP', 'Conmutación y enrutamiento', 'HMAC-SHA-256', 'GitHub Actions'],
  },
] as const satisfies readonly StackArea[];

export const credentials = [
  { name: 'Ingeniería Informática', issuer: 'CUCEI · Universidad de Guadalajara' },
  { name: 'Cisco CCNA', issuer: 'Cisco' },
] as const satisfies readonly Credential[];
