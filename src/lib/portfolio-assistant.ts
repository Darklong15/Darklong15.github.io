import { credentials, profile, stack } from '../data/profile.ts';
import { featuredProject } from '../data/projects.ts';

interface AnswerLink {
  label: string;
  url: `https://${string}` | `/${string}`;
}

interface Answer {
  text: string;
  links?: readonly AnswerLink[];
}

const projectLink = { label: 'ia-personal en GitHub', url: featuredProject.url } as const;
const projectsLink = { label: 'Ver proyectos', url: '/#proyectos' } as const;
const logLink = {
  label: 'Leer la bitácora',
  url: '/bitacora/dogfooding-ia-personal-v0-4-0/',
} as const;
const { github, linkedin } = profile.links;

const topics: readonly (Answer & { keywords: RegExp })[] = [
  {
    keywords: /\b(fail[ -]?closed|bloque\w*|block\w*|validadores|validators)\b/,
    text: 'La API interna de ia-personal solo permite solicitudes que superan la validación. Por ejemplo, el orquestador bloquea una ejecución en la rama protegida main y registra el bloqueo en la auditoría.',
    links: [logLink, projectsLink],
  },
  {
    keywords: /\b(ia[ -]?personal|v?0\.4\.0|agent skills?|repositorio del proyecto|project repo)\b/,
    text: `${featuredProject.name} ${featuredProject.version} es un asistente de IA local-first con consola web offline y núcleo en Python. La versión incluye 7 Agent Skills y 368 pruebas.`,
    links: [projectLink, projectsLink],
  },
  {
    keywords: /\b(contact\w*|correo|e[ -]?mail|colabora\w*|collaborat\w*|hire|reach)\b/,
    text: `Puedes contactar a ${profile.name} por LinkedIn y consultar su trabajo público en GitHub.`,
    links: [linkedin, github],
  },
  {
    keywords: /\b(linkedin|github|repos?|repositorios?|repositories)\b/,
    text: `Estos son los perfiles públicos de ${profile.name}.`,
    links: [github, linkedin, projectsLink],
  },
  {
    keywords: /\b(stack|tecnologias?|technologies|credenciales?|credentials?|estudios|degree|ccna|cisco|cucei|formacion|education)\b/,
    text: `Su stack incluye Python, Astro, TypeScript, SQL y redes IP. Su formación incluye ${credentials.map(({ name, issuer }) => `${name} (${issuer})`).join(' y ')}.`,
    links: [{ label: 'Stack y credenciales', url: '/#stack' }],
  },
  {
    keywords: /\b(astro|typescript|frontend|css|static|estatic\w*)\b/,
    text: `El portafolio está construido con ${stack[1].topics.join(', ')}. Astro genera las páginas estáticas y TypeScript añade las interacciones en el navegador.`,
    links: [projectsLink],
  },
  {
    keywords: /\b(bitacora|dogfooding|blog|journal|logbook|devlog)\b/,
    text: 'La bitácora cuenta cómo Eriberto usó ia-personal v0.4.0 para retomar el trabajo entre sesiones y organizar las tareas del portafolio.',
    links: [logLink],
  },
  {
    keywords: /\b(troko|widget|asistentes?|assistants?|offline)\b/,
    text: 'Troko es la guía local de este portafolio. Responde preguntas en el navegador y toma su nombre del simulador de rostro, Pomodoro y tareas que puedes explorar en la portada.',
    links: [projectsLink],
  },
  {
    keywords: /\b(perfil|profile|eriberto|orozco|darklong15|quien|who|about|portafolio|portfolio|ubicacion|location|guadalajara)\b/,
    text: `${profile.name} (@${profile.username}) trabaja en desarrollo full-stack con IA local-first e infraestructura segura desde ${profile.location}.`,
    links: [github, linkedin],
  },
  {
    keywords: /\b(proyectos?|projects?)\b/,
    text: 'La sección de proyectos incluye la ficha de ia-personal y la lista de repositorios públicos.',
    links: [projectsLink],
  },
];

const fallback: Answer = {
  text: 'Prueba con una consulta rápida o pregunta por ia-personal, Troko, el stack, la bitácora o los perfiles públicos.',
};

export function answerPortfolioQuestion(question: string): Answer {
  const normalized = question.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const topic = topics.find(({ keywords }) => keywords.test(normalized));
  return topic ? { text: topic.text, links: topic.links } : fallback;
}

function setAssistantOpen(
  open: boolean,
  trigger: HTMLButtonElement,
  label: HTMLElement,
  panel: HTMLElement,
  close: HTMLButtonElement,
) {
  panel.hidden = !open;
  trigger.setAttribute('aria-expanded', String(open));
  label.textContent = open ? 'Cerrar' : 'Pregúntale a Troko';
  (open ? close : trigger).focus();
}

export function mountPortfolioAssistant(root: HTMLElement) {
  const trigger = root.querySelector<HTMLButtonElement>('[data-assistant-toggle]');
  const label = root.querySelector<HTMLElement>('[data-assistant-label]');
  const panel = root.querySelector<HTMLElement>('[data-assistant-panel]');
  const close = root.querySelector<HTMLButtonElement>('[data-assistant-close]');
  const form = root.querySelector<HTMLFormElement>('[data-assistant-form]');
  const input = root.querySelector<HTMLInputElement>('[data-assistant-input]');
  const response = root.querySelector<HTMLElement>('[data-assistant-answer]');
  const links = root.querySelector<HTMLElement>('[data-assistant-links]');
  if (!trigger || !label || !panel || !close || !form || !input || !response || !links) return;

  const updateOpen = (open: boolean) => setAssistantOpen(open, trigger, label, panel, close);
  const showAnswer = (question: string) => {
    const answer = answerPortfolioQuestion(question);
    response.textContent = answer.text;
    links.replaceChildren(...(answer.links ?? []).map(({ label, url }) => {
      const link = root.ownerDocument.createElement('a');
      link.textContent = label;
      link.href = url;
      link.addEventListener('click', () => updateOpen(false));
      return link;
    }));
    response.parentElement?.focus();
  };

  trigger.addEventListener('click', () => updateOpen(Boolean(panel.hidden)));
  close.addEventListener('click', () => updateOpen(false));
  root.ownerDocument.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || panel.hidden) return;
    event.preventDefault();
    updateOpen(false);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-assistant-question]').forEach((button) => {
    button.addEventListener('click', () => showAnswer(button.textContent ?? ''));
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    showAnswer(input.value.trim());
  });

  root.hidden = false;
}
