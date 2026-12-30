# Lê Văn Dũng — Content Marketing

<div align="center">

**A Vietnamese personal homepage featuring an interactive 3D universe, content-marketing experience, and TikTok/YouTube case studies.**

</div>

---

## Vercel deployment

This branch deploys only the 3D homepage. Vercel reads `vercel.json`, runs `npm run build:home`, and publishes `dist/home`. The PDF linked from the CV buttons is stored at `public/imgs/Lê Văn Dũng.pdf` and included in the repository for deployment.

## Project structure

```text
├── apps/
│   ├── home/                   # Entry HTML and main.jsx for the homepage
│   └── portfolio/              # Retained source, not deployed from this branch
├── public/                     # Favicon and the CV PDF
├── src/
│   ├── data/
│   │   └── profile.js          # Profile, experience, skills, and content projects
│   ├── home/                   # 3D scene, planets, audio, and visual effects
│   ├── portfolio/              # Portfolio components and styles
│   └── shared/                 # Shared UI components, such as TiltCard
├── legacy/                     # Archived static version for reference
└── vite.config.js              # Multi-page build configuration
```

## Getting started

### Prerequisites

- Node.js and npm

### 1. Clone the repository and install dependencies

```bash
git clone https://github.com/viehoanqq/portfolio-universe.git
cd portfolio-universe
npm install
```

### 2. Start the development server

Run the 3D homepage at [http://localhost:5173](http://localhost:5173):

```bash
npm run dev
```

### 3. Build for production

Build the homepage:

```bash
npm run build:home
```

Vercel uses this same command and output directory automatically from `vercel.json`.
