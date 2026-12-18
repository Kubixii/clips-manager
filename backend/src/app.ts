import { execSync } from 'child_process';
import fs from 'fs';

const isDocker = fs.existsSync('/.dockerenv');

if (!isDocker) execSync('node ./scripts/generate-endpoints.js', { stdio: 'inherit' });

require('./ENDPOINTS/index');
require('./utils/define-endpoint');
require('./config/server');
