const fs = require('fs');
const path = require('path');

const ENDPOINTS_DIR = path.join(__dirname, '../src/ENDPOINTS');
const OUTPUT_FILE = path.join(__dirname, '../../frontend/src/app/core/constants/ENDPOINTS.ts');

function findTsFiles(dir) {
  let results = [];
  if (!fs.existsSync(dir)) {
    console.warn(`[Ostrzeżenie] Katalog nie istnieje: ${dir}`);
    return results;
  }
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(findTsFiles(filePath));
    } else if (filePath.endsWith('.ts')) {
      results.push(filePath);
    }
  }
  return results;
}

const regex =
  /defineEndpoint[\s\S]*?\{[\s\S]*?method:\s*['"]([A-Z]+)['"][\s\S]*?path:\s*['"]([^'"]+)['"]/g;

function generate() {
  const files = findTsFiles(ENDPOINTS_DIR);
  const routes = { GET: {}, POST: {}, PUT: {}, PATCH: {}, DELETE: {} };

  files.forEach((file) => {
    const content = fs.readFileSync(file, 'utf-8');
    let match;

    while ((match = regex.exec(content)) !== null) {
      const method = match[1];
      const apiPath = match[2];

      if (!routes[method]) routes[method] = {};

      const paramsMatch = apiPath.match(/:([a-zA-Z0-9_]+)/g);

      if (paramsMatch) {
        const params = paramsMatch.map((p) => p.substring(1));
        const args = params.map((p) => `${p}: string | number`).join(', ');
        const templateStr = apiPath.replace(/:([a-zA-Z0-9_]+)/g, '${$1}');

        // Dodanie wstrzyknięcia ${BASE_PATH} do funkcji strzałkowej
        routes[method][apiPath] = `(${args}) => \`\${BASE_PATH}${templateStr}\``;
      } else {
        // Dodanie wstrzyknięcia ${BASE_PATH} do zwykłego endpointu
        routes[method][apiPath] = `\`\${BASE_PATH}${apiPath}\``;
      }
    }
  });

  // Dodanie stałej BASE_PATH na początku wygenerowanego pliku
  let outputTS = `// File generated automatically. Do not edit\n`;
  outputTS += '// import { environment } from "src/environments/environment";\n\n';
  // outputTS +=
  //   'export const BASE_PATH = `${environment.BACKEND_PATH}:${environment.BACKEND_PORT}`;\n\n';
  outputTS += 'export const BASE_PATH = `http://localhost:5000`;\n\n';
  outputTS += `export const ENDPOINTS = {\n`;

  for (const [method, paths] of Object.entries(routes)) {
    if (Object.keys(paths).length === 0) continue;

    outputTS += `  ${method}: {\n`;
    for (const [apiPath, val] of Object.entries(paths)) {
      outputTS += `    '${apiPath}': ${val},\n`;
    }
    outputTS += `  },\n`;
  }
  outputTS += `} as const;\n`;

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, outputTS);
  console.log(`Zakończono. Wygenerowano definicje tras w: ${OUTPUT_FILE}`);
}

generate();
