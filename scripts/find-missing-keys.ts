
//for run : npx tsx scripts/find-missing-keys.ts

import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load environment variables from .env file BEFORE importing lib/admin
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const IGNORED_DIRS = ['node_modules', '.next', '.git', 'dist', 'build', 'coverage', 'scripts'];
const FILE_EXTENSIONS = ['.ts', '.tsx'];
const OUTPUT_FILE = 'missing-keys.json';

// Helper: Set a value in a nested object based on dot-notation path
function setNested(obj: any, pathStr: string, value: any) {
    const keys = pathStr.split('.');
    let current = obj;
    
    for (let i = 0; i < keys.length - 1; i++) {
        const key = keys[i];
        if (current[key] === undefined) {
            current[key] = {};
        }
        if (typeof current[key] !== 'object' || current[key] === null) {
            return;
        }
        current = current[key];
    }
    
    const lastKey = keys[keys.length - 1];
    if (current[lastKey] === undefined) {
        current[lastKey] = value;
    }
}

// Function to flatten nested object keys
function flattenKeys(obj: Record<string, any>, prefix = ''): Set<string> {
    const keys = new Set<string>();
    for (const key in obj) {
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        const nested = flattenKeys(obj[key], `${prefix}${key}.`);
        nested.forEach(k => keys.add(k));
      } else {
        keys.add(`${prefix}${key}`);
      }
    }
    return keys;
}

// Function to scan files and extract keys with namespace awareness
function scanForKeys(dir: string, foundKeys: Set<string>) {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    if (IGNORED_DIRS.includes(file)) continue;

    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      scanForKeys(fullPath, foundKeys);
    } else if (FILE_EXTENSIONS.includes(path.extname(file))) {
      const content = fs.readFileSync(fullPath, 'utf-8');

      // 1. Detect Namespaces defined in the file
      // Matches: const t = await getTranslations('Namespace') OR const t = useTranslations('Namespace')
      // Also supports: const commonT = ... and lowercase namespaces like 'deliverables'
      // Regex groups: 1=variableName (t), 2=Namespace (Footer or deliverables)
      const nsRegex = /(?:const|let|var)\s+(\w+)\s*=\s*(?:await\s+)?(?:getTranslations|useTranslations)\s*\(\s*(?:\{\s*locale:\s*\w+,\s*)?namespace:\s*['"]([^'"]+)['"]|(?:const|let|var)\s+(\w+)\s*=\s*(?:await\s+)?(?:getTranslations|useTranslations)\s*\(\s*['"]([^'"]+)['"]/g;
      
      const variableToNamespace: Record<string, string> = {};
      let nsMatch;
      while ((nsMatch = nsRegex.exec(content)) !== null) {
          const varName = nsMatch[1] || nsMatch[3];
          const namespace = nsMatch[2] || nsMatch[4];
          if (varName && namespace) {
              variableToNamespace[varName] = namespace;
          }
      }
      
      // 2. Find usage of t('key') or variableName('key')
      // Matches: t('key') or t("key") or variableName('key')
      // Also matches: t('nested.key.with.dots') for dynamic key patterns
      const keyRegex = /\b(\w+)\s*\(\s*(['"])((?:[^'"]*(?:\.[^'"]*)*)?)\2/g;
      
      let keyMatch;
      while ((keyMatch = keyRegex.exec(content)) !== null) {
          const varName = keyMatch[1]; // e.g. "t" or "commonT"
          const keyRaw = keyMatch[3];  // e.g. "project" or "outputs.title" or "deliverables.items.${id}.title"

          // If standard function call like t(...) and we have a namespace for 't'
          if (variableToNamespace[varName]) {
              const namespace = variableToNamespace[varName];
              foundKeys.add(`${namespace}.${keyRaw}`);
          } 
          // Special case: if t() is used but no namespace detected for 't', maybe it is 't' from props? 
          // Ignoring for now to verify if strict check is enough.
          // Fallback: If varName is 't' and no namespace found, assume it might be a global or dynamic, OR check if it was 'commonT' etc.
          // BUT, we also want to catch standard unwrapped usage if possible? 
          // Actually, many times t is passed down. This script limits to direct getTranslations usage.
      }
    }
  }
}

async function main() {
  console.log('--- Starting Missing Keys Scan & Generation (Namespace Aware) ---');
  
  console.log('Fetching translations from Firestore (en)...');
  try {
    const { adminDb } = await import('../lib/admin');
    const doc = await adminDb.collection('i18n').doc('en').get();
    
    if (!doc.exists) {
        console.error('Firestore document i18n/en does not exist.');
        process.exit(1);
    }
    
    const data = doc.data();
    const messages = JSON.parse(JSON.stringify(data?.messages || {}));
    const existingFlatKeys = flattenKeys(messages);
    
    console.log(`Initial DB Keys: ${existingFlatKeys.size}`);

    console.log('Scanning codebase for usage...');
    const usedKeys = new Set<string>();
    scanForKeys(process.cwd(), usedKeys);
    console.log(`Found ${usedKeys.size} unique keys usage in code.`);

    let missingCount = 0;
    usedKeys.forEach(key => {
        if (key.includes('${') || key.includes(' + ')) return;

        if (!existingFlatKeys.has(key)) {
            setNested(messages, key, `[MISSING] ${key}`);
            missingCount++;
        }
    });

    console.log(`Merged ${missingCount} missing keys into the structure.`);

    const outputPath = path.resolve(process.cwd(), OUTPUT_FILE);
    fs.writeFileSync(outputPath, JSON.stringify(messages, null, 2), 'utf-8');
    
    console.log(`\n✅ Successfully generated '${OUTPUT_FILE}'`);
    process.exit(0);

  } catch (error) {
    console.error('Error running script:', error);
    process.exit(1);
  }
}

main();
