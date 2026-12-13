<div align="center">

# Vitalia

Plataforma integral de bienestar físico, mental y nutricional con recomendaciones personalizadas.

[![Deploy on Vercel](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel&logoColor=white)](https://vitalia-selfcare.vercel.app/)
[![Stack](https://img.shields.io/badge/Stack-Next.js%20%7C%20React%20%7C%20TypeScript-purple)](#tecnologías)
[![Firebase Auth](https://img.shields.io/badge/Auth-Firebase-orange?logo=firebase&logoColor=white)](#tecnologías)
[![License](https://img.shields.io/badge/Licencia-Propietaria-334155)](#licencia)

<img src="/public/assets/images/ui/og-vitalia.jpg" alt="Vista previa de Vitalia" width="800" />

**[vitalia-selfcare.vercel.app](https://vitalia-selfcare.vercel.app/)**

</div>

---

## Descripción

**Vitalia** centraliza recursos de salud física, mental y nutricional en un espacio personalizado. A partir de un cuestionario inicial sobre hábitos, actividad física, alimentación, sueño y objetivos, el backend ([`vitalia-core-api`](https://github.com/jossmarsala/vitalia-core-api)) calcula recomendaciones curadas de artículos, rutinas y planes alimenticios que se almacenan en Firestore y se muestran en el panel privado **Mi Espacio**.

La plataforma está diseñada para cualquier persona que quiera mejorar sus hábitos de forma integral, incluyendo rutinas accesibles adaptadas para movilidad reducida y uso de silla de ruedas.

## Características principales

- **Autenticación y perfil:** Registro con formulario de bienestar, inicio de sesión con Firebase Authentication, resumen de perfil y rutas protegidas client-side (`AuthGuard`) para *Mi Espacio*, *Perfil*, *Rutinas*, *Dietas* y *Meditaciones*.
- **Motor de recomendaciones:** Integración con `vitalia-core-api` (Render) para generar y regenerar recomendaciones personalizadas persistidas en Cloud Firestore.
- **Rutinas interactivas:** Visor basado en máquina de estados (`vista previa → calentamiento → ejercicio → descanso → finalización`) con temporizador, videos demostrativos, guía por voz (Text-to-Speech en español), ejercicio de respiración cuadrada en SVG y rutinas inclusivas en silla de ruedas.
- **Planes alimenticios:** Catálogo dinámico de dietas y recetas organizadas por objetivo y necesidades (vegetarianas, sin lácteos, energéticas, manejo de ansiedad, días ocupados).
- **Meditaciones guiadas:** Reproductor de audio personalizado en *Mi Espacio* con 8 sesiones originales y barra de progreso interactiva.
- **Blog de bienestar:** Artículos en cuatro categorías (*Productividad*, *Salud Mental*, *Hábitos Alimenticios* y *Actividad Física*) con búsqueda en tiempo real, debounce y normalización de acentos.
- **Tema claro y oscuro:** Soporte completo para modos *Sistema*, *Claro* y *Oscuro* con detección de `prefers-color-scheme`, persistencia respetando el consentimiento de cookies y carga inicial sin parpadeo.
- **SEO y rendimiento:** Implementado con Next.js App Router (renderizado híbrido SSR/SSG/CSR), `sitemap.xml`, `robots.txt`, Vercel Analytics y Speed Insights.

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19 |
| Lenguaje | TypeScript, JavaScript (ES6+) |
| Estilos | CSS Modules, CSS Variables |
| Animaciones y 3D | Framer Motion, GSAP 3, Three.js |
| Autenticación y datos | Firebase Authentication, Cloud Firestore |
| Backend de recomendaciones | API externa en Render (`vitalia-core-api`) |
| Iconografía y tipografía | `@animateicons/react` (Lucide animado), Google Fonts (`next/font`) |
| Documentación UI | Storybook 11, `@storybook/addon-a11y`, Chromatic |
| Despliegue y analítica | Vercel, Vercel Analytics, Speed Insights |

## Instalación y desarrollo local

### Prerrequisitos

- [Node.js](https://nodejs.org/) v18 o superior
- [pnpm](https://pnpm.io/) (recomendado; versión definida en `package.json`: `12.26.0`)

### Configuración

1. Clonar el repositorio e instalar dependencias:

   ```bash
   git clone https://github.com/gracimarch/Vitalia.git
   cd Vitalia
   pnpm install
   ```

2. Crear `.env.local` a partir de `.env.example` con las credenciales de Firebase:

   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=tu_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_auth_domain
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=tu_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=tu_app_id
   ```

3. Iniciar el servidor de desarrollo:

   ```bash
   pnpm dev
   ```

   La aplicación estará disponible en `http://localhost:3000`.

### Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `pnpm dev` | Inicia el servidor de desarrollo de Next.js |
| `pnpm dev:both` | Ejecuta `./start-both.sh` para levantar frontend y backend en conjunto |
| `pnpm build` | Genera la compilación de producción |
| `pnpm start` | Sirve la compilación de producción |
| `pnpm lint` | Ejecuta ESLint sobre el proyecto |
| `pnpm voice:check` | Verifica que existan todos los clips de voz de las rutinas |
| `pnpm voice:generate` | Genera los clips que falten para Dalia y Jorge (`--force` para regenerar todo) |
| `pnpm storybook` | Inicia Storybook en el puerto `6006` para explorar y probar componentes UI |
| `pnpm build-storybook` | Genera la compilación estática de Storybook |

### Modo de desarrollo local (pruebas)

El modo de pruebas está estrictamente aislado y solo se activa con
`NODE_ENV=development` y la variable `NEXT_PUBLIC_LOCAL_DEV_MODE="true"` (la
definen en `.env.local`). En ese modo:

- La aplicación se autentica siempre como el usuario fijo `dev`; los
  formularios de `/crear-cuenta` e `/iniciar-sesion` ignoran el correo y la
  contraseña introducidos.
- El usuario `dev` tiene preferencias por defecto fijas y sus cambios se
  guardan en el dispositivo (localStorage).
- Cualquier cambio en preferencias del perfil (`/perfil`) regenera el plan
  personalizado automáticamente.
- No se toca Firebase Authentication ni Firestore para el usuario `dev`.

Nunca actives `NEXT_PUBLIC_LOCAL_DEV_MODE` en producción.

### Voces de las rutinas

La guía por voz usa clips MP3 pregrabados (`public/assets/audios/voces/`), no
`speechSynthesis`, para que Dalia y Jorge suenen igual en cualquier navegador.
El texto hablado vive en `lib/routine-speech.ts`; si se añade o cambia una
frase, ejecuta `pnpm voice:generate`. El generador usa Azure Speech si defines
`AZURE_SPEECH_KEY` y `AZURE_SPEECH_REGION`, o el CLI `edge-tts` en su defecto.

## Estructura del proyecto

```text
Vitalia/
├── app/                  # App Router: páginas, layouts y estilos por ruta
│   ├── blog/             # Blog y artículos dinámicos
│   ├── crear-cuenta/     # Registro y formulario inicial de bienestar
│   ├── dietas/           # Catálogo y visor de planes alimenticios
│   ├── iniciar-sesion/   # Inicio de sesión
│   ├── meditaciones/     # Sección de meditaciones guiadas
│   ├── mi-espacio/       # Dashboard privado con recomendaciones
│   ├── perfil/           # Perfil y datos del usuario
│   └── rutinas/          # Visor interactivo de rutinas
├── components/           # Componentes reutilizables de UI
├── lib/                  # Configuración de Firebase, contexto de auth y utilidades
├── public/               # Recursos estáticos (imágenes, videos, audios, favicons)
├── styles/               # Estilos globales y variables del sistema de diseño
├── types/                # Definiciones de tipos TypeScript
├── .env.example          # Plantilla de variables de entorno
├── next.config.ts        # Configuración de Next.js
└── package.json          # Dependencias y scripts
```

## Roadmap

- [x] **Edición de perfil:** Permitir actualizar los datos de bienestar y regenerar recomendaciones.
- [ ] **Protección server-side:** Migrar `AuthGuard` a Next.js Middleware mediante cookies HTTP-only verificadas en el servidor.
- [ ] **Plan premium y pagos:** Integración de suscripciones con procesador de pagos y custom claims en Firestore.
- [ ] **Soporte PWA:** Instalación y capacidades offline progresivas.

## Autoras y contacto

| Nombre | GitHub | LinkedIn |
| --- | --- | --- |
| Graciana March | [@gracimarch](https://github.com/gracimarch) | [gracimarch](https://www.linkedin.com/in/gracimarch/) |
| Josefina Marsala | [@jossmarsala](https://github.com/jossmarsala) | [josmarsala](https://www.linkedin.com/in/josmarsala/) |

- **Email:** [vitalia.selfcare@gmail.com](mailto:vitalia.selfcare@gmail.com)
- **Instagram:** [@vitalia.web](https://www.instagram.com/vitalia.web/)

### Repositorios relacionados

| Repositorio | Descripción | Stack |
| --- | --- | --- |
| **Vitalia** (este repositorio) | Frontend web | Next.js, React, TypeScript, CSS |
| [vitalia-core-api](https://github.com/jossmarsala/vitalia-core-api) | Backend y motor de recomendaciones | Python, FastAPI, Firebase |

## Licencia

Proyecto **propietario**. Todos los derechos reservados © 2026 Graciana March & Josefina Marsala.  
No está permitida su reproducción, distribución ni modificación sin autorización expresa de las autoras. Ver [LICENSE](./LICENSE) para más detalles.
