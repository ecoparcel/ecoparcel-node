/** The customer picks the lockers. Real with a production key. */
import { Ecoparcel } from "@ecoparcel/sdk";

const client = new Ecoparcel({ apiKey: process.env.ECOPARCEL_API_KEY });
const draft = await client.createOrder({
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
  transportation_type: "locker_to_locker",
});

// Your customer picks here; the nearest comes first.
const { shipper_points: [shipperPoint], consignee_points: [consigneePoint] } = await client.listServicePoints(draft.id);

const order = await client.payOrder(draft.id, {
  shipper_point: shipperPoint?.id,
  consignee_point: consigneePoint?.id,
  expected_total: draft.price.total,
});
console.log(`${order.id} ${order.status}: to ${consigneePoint?.name}, ${consigneePoint?.address}, ${consigneePoint?.city}`);
