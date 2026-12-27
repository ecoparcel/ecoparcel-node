/** Order, pay and save the label. Real with a production key. */

// quickstart:start
import { writeFile } from "node:fs/promises";
import { Ecoparcel } from "@ecoparcel/sdk";

const client = new Ecoparcel({ apiKey: process.env.ECOPARCEL_API_KEY });
const order = await client.createOrder({
  shipper: {
    contact_name: "Jonas Jonaitis",
    address: "Ozo g. 25",
    city: "Vilnius",
    postcode: "07150",
    country: "LT",
    phone: "+37060000000",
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
  reference: "1042",
  pay: true,
});
if (order.label) await writeFile(`${order.id}.pdf`, order.label, "base64");
console.log(order.id, order.status, order.price.total, order.tracking_url);
// quickstart:end
