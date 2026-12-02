import serverless from 'serverless-http';
import http from 'http';
import dotenv from 'dotenv';
import app from './app';
import { verifySupabaseConnection } from './utils/supabase';

dotenv.config();

const port = Number(process.env.PORT ?? 3000);

if (process.env.NODE_ENV === 'local' || require.main === module) {
  verifySupabaseConnection().then((ok) => {
    if (!ok) {
      console.warn('Supabase env not configured yet. Copy .env.example to .env.');
    }
    http.createServer(app).listen(port, () => {
      console.log(`ShareKey backend listening on port ${port}`);
    });
  });
}

export const handler = serverless(app);
