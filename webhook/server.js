import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { analyzeLeadWithClaude } from './ai.js';
import { initSheet, saveLeadToSheets } from './sheets.js';
import { sendLeadNotification } from './mailer.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/webhook/lead', async (req, res) => {
  const lead = req.body;

  if (!lead?.nombre || !lead?.email || !lead?.mensaje) {
    return res.status(400).json({ error: 'Required fields: nombre, email, mensaje' });
  }

  // Acknowledge immediately so the browser doesn't hang
  res.status(202).json({ status: 'processing' });

  try {
    console.log(`\n[lead] ── Incoming: ${lead.email}`);

    // Steps 1-5: Claude analysis (analyze + research + response + email draft + summary)
    const analysis = await analyzeLeadWithClaude(lead);
    console.log(`[lead] AI done — temperatura:${analysis.analisis_lead.temperatura} score:${analysis.analisis_lead.puntuacion}`);

    // Step 4 (CRM): save structured row to Google Sheets
    const rowId = await saveLeadToSheets(lead, analysis);

    // Step 6: send notification email with full summary
    await sendLeadNotification(lead, analysis, rowId);

    console.log(`[lead] ── Done: ${lead.email} → row ${rowId}\n`);
  } catch (err) {
    console.error(`[lead] Error processing ${lead.email}:`, err.message);
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
  console.log(`Webhook server listening on http://localhost:${PORT}`);
  try {
    await initSheet();
  } catch (err) {
    console.warn('[sheets] Could not init headers (check GOOGLE_SERVICE_ACCOUNT_KEY):', err.message);
  }
});
