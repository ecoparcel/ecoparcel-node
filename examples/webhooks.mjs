/** Check the signature and handle each event once. Needs `ECOPARCEL_WEBHOOK_SECRET`. */
import { createServer } from "node:http";
import { buffer } from "node:stream/consumers";
import { WebhookVerificationError, verifyWebhook } from "@ecoparcel/sdk";

const secret = process.env.ECOPARCEL_WEBHOOK_SECRET ?? "";
/** Keep these in your database: the same event can arrive more than once, also after a restart. */
const handledIds = new Set();

/**
 * Act on the events you need and ignore the rest.
 * @param {import("@ecoparcel/sdk").WebhookEvent} event
 */
async function handleEvent(event) {
  switch (event.type) {
    case "label.ready":
      return console.log(`${event.data.id}: the label can be downloaded`);
    case "tracking.updated":
      return console.log(`${event.data.order_id}: ${event.data.status}`);
    case "order.delivered":
      return console.log(`${event.data.order_id}: delivered`);
  }
}

/**
 * 400 for anything forged and 200 for the rest, within 10 seconds. The same steps fit any framework that gives you the raw body.
 * @param {Uint8Array} body
 * @param {Record<string, string | string[] | undefined>} headers
 */
async function receive(body, headers) {
  try {
    const event = await verifyWebhook(body, headers, secret);
    const webhookId = headers["webhook-id"];
    if (!handledIds.has(webhookId)) await handleEvent(event);
    handledIds.add(webhookId);
    return 200;
  } catch (error) {
    if (error instanceof WebhookVerificationError) return 400;
    console.error(error);
    return 500;
  }
}

createServer(async (request, response) => {
  response.writeHead(await receive(await buffer(request), request.headers)).end();
}).listen(8000, "127.0.0.1");
