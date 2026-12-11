import { existsSync } from 'fs';
import { createApp } from './app';

// Load settings (DATABASE_URL, JWT_SECRET, PORT) from backend/.env using Node's built-in loader.
// createApp() reads them when it is called below, so loading here is early enough.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const PORT = Number(process.env.PORT) || 4000;

createApp().listen(PORT, () => {
  console.log(`Evento API running on http://localhost:${PORT}`);
});
