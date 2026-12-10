// Webhook mínimo de WhatsApp (Cloud API) para Vercel.
// GET  -> Meta valida la URL con tu token de verificación.
// POST -> Meta envía los mensajes entrantes; aquí respondemos con un texto fijo.

const GRAPH_VERSION = process.env.GRAPH_VERSION || "v23.0";

module.exports = async (req, res) => {
  // 1) Verificación del webhook
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === process.env.VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Token de verificación inválido");
  }

  // 2) Mensajes entrantes
  if (req.method === "POST") {
    try {
      const value = req.body?.entry?.[0]?.changes?.[0]?.value;
      const msg = value?.messages?.[0];

      // Solo respondemos a mensajes de texto (ignoramos estados de entrega, etc.)
      if (msg && msg.type === "text") {
        const from = msg.from; // número de quien escribió
        const texto = msg.text.body;

        const r = await fetch(
          `https://graph.facebook.com/${GRAPH_VERSION}/${process.env.PHONE_NUMBER_ID}/messages`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: from,
              type: "text",
              text: { body: `Hola, recibí tu mensaje: "${texto}"` },
            }),
          }
        );

        if (!r.ok) {
          console.error("Error al enviar:", r.status, await r.text());
        }
      }
    } catch (e) {
      console.error("Error en el webhook:", e);
    }
    // Meta necesita un 200 rápido, incluso si algo falló arriba
    return res.status(200).send("EVENT_RECEIVED");
  }

  return res.status(405).end();
};
