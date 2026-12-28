/** Order, pay and save the label. Real with a production key. */

// quickstart:start
import { writeFile } from "node:fs/promises";
import { Ecoparcel } from "@ecoparcel/sdk";

const client = new Ecoparcel({ apiKey: process.env.ECOPARCEL_API_KEY });
const order = await client.createOrder({
  shipper: {
    contact_name: "Carlos Moreno",
    address: "Calle Mayor 5",
    city: "Madrid",
    postcode: "28013",
    country: "ES",
    phone: "+34910000000",
    email: "shop@example.com",
  },
  consignee: {
    contact_name: "Erika Mustermann",
    address: "Invalidenstr. 117",
    city: "Berlin",
    postcode: "10115",
    country: "DE",
    phone: "+4930000000",
    email: "erika@example.com",
  },
  parcels: [{ weight: 2, length: 30, width: 20, height: 10, description: "Books", value: "45.00" }],
  currency: "EUR",
  reference: "1042",
  pay: true,
});
if (order.label) await writeFile(`${order.id}.pdf`, order.label, "base64");
console.log(order.id, order.status, order.price.total, order.tracking_url);
// quickstart:end
