import path from 'path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import routes from './routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import pool from './config/db';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 8088);

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS ok');
    res.json({ code: 0, data: { server: 'ok', db: rows } });
  } catch (err) {
    res.status(500).json({ code: 500, message: (err as Error).message });
  }
});

app.use('/api', routes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`[order-demo] server running at http://localhost:${PORT}`);
  console.log(`[order-demo] customer page: http://localhost:${PORT}/`);
  console.log(`[order-demo] admin page:    http://localhost:${PORT}/admin.html`);
});
