import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// System prompt is stable → cached with cache_control ephemeral
const SYSTEM_PROMPT = `Eres un experto en ventas y análisis de leads para un negocio digital.
Tu tono es cercano, profesional y orientado a la conversión.

Cuando recibas los datos de un nuevo lead, ejecuta estas cinco tareas:

1. ANALIZA el lead
   - Temperatura: "caliente" (alta intención, presupuesto definido, urgencia clara),
     "tibio" (interés real pero exploratorio) o "frio" (muy general, sin urgencia).
   - Puntuación del 1 al 10 según potencial de conversión.
   - Intenciones reales del cliente interpretadas desde su mensaje.
   - Nivel de urgencia percibido.
   - Notas internas breves para el equipo de ventas.

2. INVESTIGA la empresa (si el campo está disponible)
   - Infiere industria, tamaño aproximado y posibles dolores según el nombre y contexto.
   - Si no hay empresa, describe el perfil del lead como individuo.

3. GENERA una respuesta personalizada para enviarle al cliente
   - Salúdalo por su nombre.
   - Demuestra que leíste su mensaje (sin copiar verbatim).
   - Presenta el valor específico que ofreces para su caso.
   - Incluye una llamada a la acción clara (agendar llamada, demo, etc.).
   - Máximo 3 párrafos cortos.

4. CREA un borrador de email de seguimiento
   - Asunto llamativo y personalizado.
   - Cuerpo profesional con tono cercano, emojis moderados si el contexto lo permite.
   - CTA para agendar una llamada o demo.

5. RESUME el lead para notificación interna
   - 3-5 bullets con lo más importante.
   - Acción recomendada al equipo de ventas.`;

// JSON Schema for structured output — guarantees parseable response
const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    analisis_lead: {
      type: 'object',
      properties: {
        temperatura: { type: 'string', enum: ['caliente', 'tibio', 'frio'] },
        puntuacion: { type: 'integer' },
        intenciones: { type: 'string' },
        urgencia: { type: 'string' },
        notas_ventas: { type: 'string' },
      },
      required: ['temperatura', 'puntuacion', 'intenciones', 'urgencia', 'notas_ventas'],
      additionalProperties: false,
    },
    investigacion_empresa: { type: 'string' },
    respuesta_cliente: { type: 'string' },
    borrador_email: {
      type: 'object',
      properties: {
        asunto: { type: 'string' },
        cuerpo: { type: 'string' },
      },
      required: ['asunto', 'cuerpo'],
      additionalProperties: false,
    },
    resumen_notificacion: { type: 'string' },
  },
  required: [
    'analisis_lead',
    'investigacion_empresa',
    'respuesta_cliente',
    'borrador_email',
    'resumen_notificacion',
  ],
  additionalProperties: false,
};

export async function analyzeLeadWithClaude(leadData) {
  const response = await client.messages.create({
    model: 'claude-opus-4-7',
    max_tokens: 8000,
    thinking: { type: 'adaptive' },
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' }, // stable prefix → cached after first request
      },
    ],
    output_config: {
      format: { type: 'json_schema', schema: OUTPUT_SCHEMA },
    },
    messages: [
      {
        role: 'user',
        content: `Nuevo lead recibido:\n\n${JSON.stringify(leadData, null, 2)}`,
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock) throw new Error('Claude response contained no text block');

  const { cache_creation_input_tokens: created = 0, cache_read_input_tokens: read = 0 } =
    response.usage;
  console.log(`[ai] tokens — input:${response.usage.input_tokens} cache_created:${created} cache_read:${read}`);

  return JSON.parse(textBlock.text);
}
