import { createApp } from './app';

const PORT = Number(process.env.PORT) || 4000;

createApp().listen(PORT, () => {
  console.log(`Evento API running on http://localhost:${PORT}`);
});
