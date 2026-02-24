import { marked } from 'marked';

const DEFAULT_SECTIONS = [
  { key: 'install', title: 'Install', patterns: [/^install(ation)?$/i, /^setup$/i, /^getting started$/i] },
  { key: 'usage', title: 'Usage', patterns: [/^usage$/i, /^examples?$/i, /^quickstart$/i] },
  { key: 'features', title: 'Features', patterns: [/^features?$/i] },
  { key: 'config', title: 'Configuration', patterns: [/^config(uration)?$/i, /^options?$/i] },
  { key: 'api', title: 'API', patterns: [/^api$/i, /^endpoints?$/i] },
  { key: 'contributing', title: 'Contributing', patterns: [/^contributing$/i, /^development$/i] },
  { key: 'license', title: 'License', patterns: [/^license$/i] },
  { key: 'security', title: 'Security', patterns: [/^security$/i, /^reporting security issues$/i] }
];

const BADGE_HINTS = [
  { name: 'CI', re: /(github\.com\/.*\/actions\/workflows|badge\/build|circleci|travis|build status)/i },
  { name: 'License', re: /(license|img\.shields\.io\/badge\/license)/i },
  { name: 'npm', re: /(npmjs\.com|badge\/npm|img\.shields\.io\/npm)/i },
  { name: 'Docker', re: /(docker\.com|hub\.docker\.com|badge\/docker)/i }
];

export function analyzeReadme(markdown) {
  const tokens = marked.lexer(markdown);

  const headings = tokens
    .filter(t => t.type === 'heading')
    .map(t => ({ depth: t.depth, text: (t.text || '').trim() }))
    .filter(h => h.text);

  const topTitle = headings.find(h => h.depth === 1)?.text || null;
  const headingTexts = headings.map(h => h.text);

  const missingSections = DEFAULT_SECTIONS
    .filter(s => !headingTexts.some(ht => s.patterns.some(p => p.test(ht))))
    .map(s => s.title);

  const hasCodeBlock = tokens.some(t => t.type === 'code');
  const hasLinks = /\[[^\]]+\]\([^\)]+\)/.test(markdown);
  const wordCount = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]+`/g, ' ')
    .replace(/[#>*_\-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;

  const badgeCoverage = BADGE_HINTS
    .map(b => ({ name: b.name, present: b.re.test(markdown) }))
    .filter(b => b.present)
    .map(b => b.name);

  const score = scoreReadme({
    topTitle,
    wordCount,
    hasCodeBlock,
    hasLinks,
    missingSectionsCount: missingSections.length,
    hasLicense: headingTexts.some(h => /^license$/i.test(h)) || /\bmit\b|\bapache\b|\bgpl\b|\blicense\b/i.test(markdown),
    hasInstall: headingTexts.some(h => /^install(ation)?$/i.test(h)),
    hasUsage: headingTexts.some(h => /^usage$/i.test(h))
  });

  const suggestions = buildSuggestions({ topTitle, hasCodeBlock, hasLinks, missingSections, badgeCoverage, score });

  return {
    score,
    topTitle,
    wordCount,
    headings,
    badgeCoverage,
    missingSections,
    suggestions
  };
}

function scoreReadme(input) {
  let s = 0;

  if (input.topTitle) s += 15;
  if (input.wordCount >= 120) s += 10;
  if (input.wordCount >= 300) s += 5;
  if (input.hasLinks) s += 10;
  if (input.hasCodeBlock) s += 15;
  if (input.hasInstall) s += 15;
  if (input.hasUsage) s += 15;
  if (input.hasLicense) s += 10;

  const missingPenalty = Math.min(25, input.missingSectionsCount * 4);
  s -= missingPenalty;

  return Math.max(0, Math.min(100, s));
}

function buildSuggestions({ topTitle, hasCodeBlock, hasLinks, missingSections, badgeCoverage, score }) {
  const out = [];

  if (!topTitle) {
    out.push({
      title: 'Add a clear H1 title',
      detail: 'Start README with a single # ProjectName. This helps GitHub previews and makes the repo look “real”.'
    });
  }

  if (!hasCodeBlock) {
    out.push({
      title: 'Add a copy-pasteable usage example',
      detail: 'Include at least one fenced code block under Usage (commands + expected output).'
    });
  }

  if (!hasLinks) {
    out.push({
      title: 'Add links (docs, demo, related repos)',
      detail: 'A couple of links improves trust and navigability. Even just “Docs” and “Report bugs”.'
    });
  }

  if (missingSections.length) {
    out.push({
      title: `Fill missing sections (${missingSections.length})`,
      detail: `Missing: ${missingSections.join(', ')}.`
    });
  }

  if (badgeCoverage.length === 0) {
    out.push({
      title: 'Add 1-2 badges (CI + license)',
      detail: 'Badges are optional, but CI+license badges quickly communicate maturity.'
    });
  }

  if (score < 60) {
    out.push({
      title: 'Aim for a “good first impression” README',
      detail: 'A strong README is a portfolio multiplier: clear purpose → install → usage → contributing → license.'
    });
  }

  return out;
}

export function generateStarterPack({ readme, projectName, options }) {
  const files = {};

  files['README.md'] = readme;

  if (options.includeContributing) {
    files['CONTRIBUTING.md'] = renderContributing({ projectName });
  }

  if (options.includeCodeOfConduct) {
    files['CODE_OF_CONDUCT.md'] = renderCodeOfConduct({ projectName });
  }

  if (options.includeSecurityPolicy) {
    files['SECURITY.md'] = renderSecurity({ projectName });
  }

  if (options.includeIssueTemplates) {
    files['.github/ISSUE_TEMPLATE/bug_report.md'] = renderBugTemplate({ projectName });
    files['.github/ISSUE_TEMPLATE/feature_request.md'] = renderFeatureTemplate({ projectName });
    files['.github/ISSUE_TEMPLATE/config.yml'] = renderIssueConfig();
  }

  files['.github/PULL_REQUEST_TEMPLATE.md'] = renderPrTemplate({ projectName });

  return files;
}

function renderContributing({ projectName }) {
  return `# Contributing to ${projectName}\n\nThanks for taking the time to contribute!\n\n## Development\n\n1. Fork and clone the repo\n2. Create a branch: \`git checkout -b feat/my-change\`\n3. Install deps\n4. Run locally\n5. Open a PR\n\n## PR Checklist\n\n- [ ] Clear description + screenshots (if UI)\n- [ ] Tests updated (if applicable)\n- [ ] No secrets committed\n- [ ] Docs/README updated\n\n## Code Style\n\nKeep changes small and focused. Prefer readable code over clever code.\n`;
}

function renderCodeOfConduct({ projectName }) {
  return `# Code of Conduct\n\nThis project (${projectName}) follows a simple standard: be respectful, assume good intent, and avoid harassment.\n\n## Our Pledge\n\nWe pledge to make participation in our community a harassment-free experience for everyone.\n\n## Enforcement\n\nIf you experience or witness unacceptable behavior, please open an issue (or contact maintainers privately).\n`;
}

function renderSecurity({ projectName }) {
  return `# Security Policy\n\n## Reporting a Vulnerability\n\nIf you believe you found a security issue in **${projectName}**, please do not open a public issue.\n\nInstead, contact the maintainers privately (or open a draft issue clearly marked as **SECURITY**).\n\nWe will respond as soon as possible and coordinate a fix + disclosure timeline.\n`;
}

function renderBugTemplate({ projectName }) {
  return `---\nname: Bug report\ndescription: Report a reproducible bug\nlabels: [bug]\n---\n\n## What happened?\n\n## Expected behavior\n\n## Steps to reproduce\n\n1. \n2. \n3. \n\n## Environment\n\n- ${projectName} version:\n- OS:\n- Node/Python/etc:\n\n## Logs\n\n\`\`\`\nPaste logs here\n\`\`\`\n`;
}

function renderFeatureTemplate({ projectName }) {
  return `---\nname: Feature request\ndescription: Suggest an idea\nlabels: [enhancement]\n---\n\n## Problem\n\n## Proposed solution\n\n## Alternatives\n\n## Additional context\n\n(Optional) mockups, links, prior art.\n`;
}

function renderIssueConfig() {
  return `blank_issues_enabled: true\ncontact_links:\n  - name: Security report\n    url: https://github.com\n    about: Please report security issues privately (see SECURITY.md).\n`;
}

function renderPrTemplate({ projectName }) {
  return `## Summary\n\n## Checklist\n\n- [ ] Tests added/updated (if applicable)\n- [ ] Docs updated (README, inline comments)\n- [ ] No secrets committed\n\n## Screenshots (if UI)\n\n## Notes\n\nThanks for contributing to ${projectName}!\n`;
}
