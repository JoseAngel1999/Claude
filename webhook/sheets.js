import { google } from 'googleapis';
import { readFileSync } from 'fs';

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID;
const SHEET_NAME = process.env.GOOGLE_SHEET_NAME || 'Leads';

const HEADERS = [
  'ID',
  'Fecha',
  'Nombre',
  'Apellido',
  'Email',
  'Empresa',
  'Teléfono',
  'Servicio',
  'Presupuesto',
  'Mensaje',
  'Temperatura',
  'Puntuación (1-10)',
  'Intenciones',
  'Urgencia',
  'Notas Ventas',
  'Investigación Empresa',
  'Respuesta para Cliente',
  'Email Asunto',
  'Email Cuerpo',
  'Resumen Notificación',
  'Estado',
];

function getSheetsClient() {
  const credentials = JSON.parse(
    readFileSync(process.env.GOOGLE_SERVICE_ACCOUNT_KEY, 'utf8'),
  );
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return google.sheets({ version: 'v4', auth });
}

// Creates the header row on first run if the sheet is empty
export async function initSheet() {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_NAME}!A1:A1`,
  });

  if (!res.data.values?.length) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `${SHEET_NAME}!A1`,
      valueInputOption: 'RAW',
      requestBody: { values: [HEADERS] },
    });
    console.log('[sheets] Header row created');
  }
}

export async function saveLeadToSheets(leadData, analysis) {
  const sheets = getSheetsClient();
  const id = Date.now().toString();
  const fecha = new Date().toLocaleString('es-MX', {
    timeZone: process.env.TIMEZONE || 'America/Mexico_City',
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const { analisis_lead: al } = analysis;

  const row = [
    id,
    fecha,
    leadData.nombre ?? '',
    leadData.apellido ?? '',
    leadData.email ?? '',
    leadData.empresa ?? '',
    leadData.telefono ?? '',
    leadData.servicio ?? '',
    leadData.presupuesto ?? '',
    leadData.mensaje ?? '',
    al.temperatura,
    al.puntuacion,
    al.intenciones,
    al.urgencia,
    al.notas_ventas,
    analysis.investigacion_empresa,
    analysis.respuesta_cliente,
    analysis.borrador_email.asunto,
    analysis.borrador_email.cuerpo,
    analysis.resumen_notificacion,
    'Nuevo',
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_NAME}!A:U`,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [row] },
  });

  console.log(`[sheets] Row saved — id:${id}`);
  return id;
}
