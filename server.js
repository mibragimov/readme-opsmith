import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import sanitizeHtml from 'sanitize-html';
import JSZip from 'jszip';
import { analyzeReadme, generateStarterPack } from './src/analyzer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.json({ limit: '2mb' }));
app.use('/public', express.static(path.join(__dirname, 'public')));

app.get('/', (_req, res) => {
  res.render('index', { sample: SAMPLE_README });
});

app.post('/analyze', (req, res) => {
  const raw = typeof req.body.readme === 'string' ? req.body.readme : '';
  const readme = raw.trim();

  if (!readme) {
    return res.status(400).render('index', {
      sample: SAMPLE_README,
      error: 'Paste a README.md first.'
    });
  }

  const report = analyzeReadme(readme);
  // Store sanitized input for display only
  const safeMarkdown = sanitizeHtml(readme, { allowedTags: [], allowedAttributes: {} });

  res.render('result', {
    report,
    safeMarkdown
  });
});

app.post('/download-starter-pack.zip', async (req, res) => {
  const raw = typeof req.body.readme === 'string' ? req.body.readme : '';
  const readme = raw.trim();
  if (!readme) return res.status(400).send('Missing readme');

  const projectName = (req.body.projectName || 'my-project').toString().slice(0, 80);
  const options = {
    includeCodeOfConduct: req.body.includeCodeOfConduct !== 'false',
    includeSecurityPolicy: req.body.includeSecurityPolicy !== 'false',
    includeContributing: req.body.includeContributing !== 'false',
    includeIssueTemplates: req.body.includeIssueTemplates !== 'false'
  };

  const pack = generateStarterPack({ readme, projectName, options });

  const zip = new JSZip();
  for (const [filePath, content] of Object.entries(pack)) {
    zip.file(filePath, content);
  }

  const out = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${projectName}-starter-pack.zip"`);
  res.send(out);
});

app.get('/healthz', (_req, res) => res.status(200).send('ok'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`README Opsmith listening on :${PORT}`);
});

const SAMPLE_README = `# Awesome Project\n\nA tiny one-liner about what this does.\n\n## Install\n\n\`\`\`bash\nnpm i awesome-project\n\`\`\`\n\n## Usage\n\n\`\`\`bash\nawesome-project --help\n\`\`\`\n\n## License\n\nMIT\n`;
