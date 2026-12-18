import { CLIPS_BASE_PATH, CLIPS_BASE_PATH_EXTERNAL } from '../models/consts';
import express, { Request, Response } from 'express';
import { startClipsWatcher, syncExistingClips } from '../utils/clips.watcher';

import dotenv from 'dotenv';
import { getAllEndpoints } from '../utils/define-endpoint';

const cors = require('cors');

dotenv.config();

const app = express();
const PORT: number = parseInt(process.env.PORT ?? '8000', 10);
app.use(express.json());

app.use(cors());

app.use(CLIPS_BASE_PATH_EXTERNAL, express.static(CLIPS_BASE_PATH));

app.use((req: Request, res: Response, next: any) => {
  console.log(`\n[LOG] === NOWE ZAPYTANIE ===`);
  console.log(`[LOG] Metoda: ${req.method}`);
  console.log(`[LOG] Ścieżka: ${req.originalUrl}`);
  console.log(`[LOG] IP Adres: ${req.ip}`);
  next();
});

function registerAllEndpoints() {
  const endpoints = getAllEndpoints();
  endpoints.forEach((endpoint) => {
    switch (endpoint.method) {
      case 'GET':
        app.get(endpoint.path, endpoint.callback);
        break;
      case 'POST':
        app.post(endpoint.path, endpoint.callback);
        break;
      case 'PUT':
        app.put(endpoint.path, endpoint.callback);
        break;
      case 'DELETE':
        app.delete(endpoint.path, endpoint.callback);
        break;
      case 'PATCH':
        app.patch(endpoint.path, endpoint.callback);
        break;
    }
  });
}

registerAllEndpoints();

async function bootstrap() {
  await syncExistingClips();
  const clipsWatcher = startClipsWatcher();

  const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log('-----------------------------------------');
  });

  let isShuttingDown = false;

  const shutdown = async () => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.log('\nZamykanie aplikacji...');

    const forceExitTimer = setTimeout(() => {
      console.warn('Wymuszam wyjście po przekroczeniu czasu zamykania.');
      process.exit(1);
    }, 10_000);
    forceExitTimer.unref();

    try {
      await clipsWatcher.close();
    } catch (err) {
      console.error('Błąd przy zamykaniu watchera:', err);
    }

    server.close(() => {
      clearTimeout(forceExitTimer);
      console.log('Serwer Express wyłączony.');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('Błąd podczas uruchamiania aplikacji:', err);
  process.exit(1);
});
