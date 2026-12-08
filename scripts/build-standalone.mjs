import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(distDir, 'assets');

const assetFiles = fs.readdirSync(assetsDir);
const cssFile = assetFiles.find((f) => f.endsWith('.css'));
const jsFile = assetFiles.find((f) => f.endsWith('.js'));

if (!cssFile || !jsFile) {
  throw new Error('Nie znaleziono zbudowanych plików JS/CSS w dist/assets.');
}

const cssContent = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');
const jsContent = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');
const iconSvg = fs.readFileSync(path.join(rootDir, 'public', 'icon.svg'), 'utf8');
const iconDataUri = `data:image/svg+xml;utf8,${encodeURIComponent(iconSvg)}`;

// Bezpieczne osadzenie kodu JS wewnątrz tagu <script> bez ryzyka przedwczesnego zamknięcia </script>
const safeJs = jsContent.replace(/<\/script/gi, '<\\/script');

const standaloneHtml = `<!doctype html>
<html lang="pl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, viewport-fit=cover" />
    <meta name="theme-color" content="#0F172A" />
    <meta name="description" content="Kaizen.io – Mobilne Audyty Produkcji i 5S na halach produkcyjnych" />
    <link rel="icon" type="image/svg+xml" href="${iconDataUri}" />
    <title>Kaizen.io — Mobilne Audyty Produkcji i 5S</title>
    <style>${cssContent}</style>
  </head>
  <body class="bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#0F172A] selection:text-white">
    <div id="root"></div>
    <script type="module">${safeJs}</script>
  </body>
</html>
`;

const outPath = path.join(rootDir, 'Kaizen_io_Aplikacja.html');
fs.writeFileSync(outPath, standaloneHtml, 'utf8');
console.log('Wygenerowano samodzielny plik aplikacji:', outPath);
