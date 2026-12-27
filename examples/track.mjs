/** Usage: `node track.mjs K7M2QX [postcode]`. The postcode is for shipments of others. */
import { Ecoparcel } from "@ecoparcel/sdk";

const [code = "", postcode] = process.argv.slice(2);
const client = new Ecoparcel({ apiKey: process.env.ECOPARCEL_API_KEY });
const { parcels } = await client.getTracking(code, { postcode });
for (const { parcel_id, status, events } of parcels) {
  console.log(`${parcel_id} ${status}: ${events[0]?.description ?? "No events yet"}`);
}
