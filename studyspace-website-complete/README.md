# Study Space — Public Website

Official public-facing website for Study Space, an Eswatini learning platform.

## Local preview

This is a lightweight static site. Open `index.html` in a browser or serve the repository with any static web server.

## Publish with GitHub Pages

The website now publishes automatically through the repository-owned GitHub Actions workflow:

- Workflow: `.github/workflows/deploy.yml`
- Every push to `main` runs all website checks (`node --test "scripts/*.test.mjs"`), assembles the public HTML/CSS/JS and legal pages, and deploys the artifact to GitHub Pages.
- Pull requests run validation but do not publish.
- A manual deployment can be started from **Actions → Deploy Study Space public website → Run workflow**.

The deployment must complete successfully before a change is treated as live. The public URL is https://mayendzeke.github.io/studyspace-website/.

## Key destinations

- Student app: https://mayendzeke.github.io/planner/
- Monitor app: https://mayendzeke.github.io/studyspace-monitor/
- WhatsApp: https://wa.me/26879940955

## Design and accessibility

Night-navy liquid-glass design that matches the student app (violet `#927df5`, mint `#5ee2bb`, DM Sans). Responsive mobile-first layout, the Study Space graduation-cap identity with the pencil-drawn splash that flies into the header, glass surfaces with `prefers-reduced-transparency` and no-`backdrop-filter` fallbacks, light pointer and scroll effects, reduced-motion support, semantic sections, an accessible tab pattern, a keyboard-accessible mobile drawer, native FAQ disclosures, structured data (organisation, website, FAQ), canonical URLs, sitemap and robots.

## Images and fonts

Everything is hosted in this repository, with no third-party image or font requests.

- `assets/app/*.webp` are cropped previews of the student app. They show the main content area only, so no learner names, IDs or photos appear. Replace them as the app changes.
- `assets/og-study-space.png` is the 1200×630 social sharing image.
- `assets/fonts/` holds DM Sans (SIL Open Font License, see the licence file).
- There are no stock photographs. When you have real, licensed photos of Eswatini learners, add them as optimised WebP files under `assets/photos/` with width, height and descriptive alt text.

## Development standard

All changes must follow [STUDYSPACE_DEVELOPMENT_STANDARD.md](STUDYSPACE_DEVELOPMENT_STANDARD.md). The pull-request template includes the required visual consistency, accessibility and verification checklist.
