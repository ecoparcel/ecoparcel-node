/** Prices for a parcel. No order is made. */
import { Ecoparcel } from "@ecoparcel/sdk";

const client = new Ecoparcel({ apiKey: process.env.ECOPARCEL_API_KEY });
const quote = await client.getQuote({
  shipper: { country: "LT", postcode: "07150" },
  consignee: { country: "DE", postcode: "10115" },
  parcels: [{ weight: 2, length: 30, width: 20, height: 10 }],
});
for (const { transportation_type, variant, price, transit_days_min, transit_days_max } of quote.services) {
  console.log(`${transportation_type} ${variant}: ${price.total} EUR, ${transit_days_min}-${transit_days_max} working days`);
}
for (const { transportation_type, message } of quote.unavailable) console.log(`${transportation_type ?? "Every service"}: ${message}`);
