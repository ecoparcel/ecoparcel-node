[![Ecoparcel](https://raw.githubusercontent.com/ecoparcel/ecoparcel-node/main/.github/ecoparcel.png)](https://www.ecoparcel.eu/)

# Ecoparcel for TypeScript and JavaScript

[![CI](https://github.com/ecoparcel/ecoparcel-node/actions/workflows/ci.yml/badge.svg)](https://github.com/ecoparcel/ecoparcel-node/actions/workflows/ci.yml) [![Licence: MIT](https://img.shields.io/badge/licence-MIT-green.svg)](https://github.com/ecoparcel/ecoparcel-node/blob/main/LICENSE)

[Ecoparcel](https://www.ecoparcel.eu/) · [Developer docs](https://www.ecoparcel.eu/docs/) · [API reference](https://www.ecoparcel.eu/docs/api/) · [All SDKs](https://www.ecoparcel.eu/docs/sdk/)

Ecoparcel is a courier for parcels and pallets across Europe. This SDK has one method for each of the 24 calls of the Ecoparcel API v2. Node 20 or newer, ESM only, no dependencies.

```bash
npm install @ecoparcel/sdk
```

## Quickstart

One call creates the order, pays for it and returns the label.

```js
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
```

- **Key.** Create it on ecoparcel.eu under My Integrations, API, and keep it on your server.
- **Sandbox key** (`ecp_test_...`): every call answers with an example. Nothing is booked or charged. Start here.
- **Production key** (`ecp_live_...`): this order is real, and it is paid from your balance, then from your saved card.
- **No double orders.** The same `reference` again returns the first order and charges nothing.
- **Defaults.** You may leave out the sender when your account has a default one in My Addresses, and the parcels, or part of a parcel, when it has a default package in My Packages. Without that default the error names what is missing.

## Calls

Wherever a call takes an `order`, pass our order id or your own `reference`.

| Call | What it does |
|---|---|
| `client.getQuote({...})` | Get a price. No order is made |
| `client.createOrder({...})` | Create an order, and pay for it with `pay: true` |
| `client.getOrder(order)` | Get one order |
| `client.listOrders({...})` | List and search orders |
| `client.cancelOrder(order)` | Cancel an order and refund it |
| `client.getLabel(order)` | Download the label file |
| `client.getTracking(code)` | Track a shipment |
| `client.listServicePoints(order)` | Lockers and parcel shops for an order |
| `client.findAddresses(query)` | Find an address and its coordinates |
| `client.updateOrder(order, {...})` | Change an unpaid order |
| `client.payOrder(order, {...})` | Pay an unpaid order |
| `client.listPackages()` | List the packages of My Packages |
| `client.createPackage({...})` | Save a package |
| `client.updatePackage(package_id, {...})` | Change a package |
| `client.deletePackage(package_id)` | Delete a package |
| `client.estimateParcels({ items })` | Which parcels your products travel in |
| `client.listAddresses({...})` | List the addresses of My Addresses |
| `client.createAddress({...})` | Save an address |
| `client.updateAddress(address_id, {...})` | Change a saved address |
| `client.deleteAddress(address_id)` | Delete a saved address |
| `client.getBalance()` | Your balance and what a payment can use |
| `client.listWebhooks()` | List webhooks |
| `client.createWebhook({ url, events })` | Add a webhook. Its `secret` is shown once |
| `client.deleteWebhook(url)` | Remove a webhook |

## Recipes

Each file runs on its own and reads the key from `ECOPARCEL_API_KEY`, for example `node examples/quote.mjs`.

- [quickstart](https://github.com/ecoparcel/ecoparcel-node/blob/main/examples/quickstart.mjs): create an order, pay for it and save the label
- [quote](https://github.com/ecoparcel/ecoparcel-node/blob/main/examples/quote.mjs): a price without an order
- [parcel_locker](https://github.com/ecoparcel/ecoparcel-node/blob/main/examples/parcel_locker.mjs): let your customer pick a locker
- [track](https://github.com/ecoparcel/ecoparcel-node/blob/main/examples/track.mjs): where a shipment is
- [webhooks](https://github.com/ecoparcel/ecoparcel-node/blob/main/examples/webhooks.mjs): check the signature and handle each event once
- [errors](https://github.com/ecoparcel/ecoparcel-node/blob/main/examples/errors.mjs): what to do after each refusal

## Good to know

- **Input and answers.** Plain typed objects. Field names are the API's own, in snake case.
- **Label.** `order.label` is the PDF as base64. An unpaid order has no label, and a paid one has none when the label took longer than 60 seconds: then call `client.getLabel(order.id)` later.
- **Currency.** Values are in EUR unless the call names another currency: `currency: "PLN"` on a quote, an order or a parcel estimate means every value sent in that call is in that currency, and a quote answers its prices in it too. Payments are always in EUR.
- **Errors.** Every refusal is an `ApiError` with `code`, `message`, `field`, `errors`, `details`, `status` and `requestId`. `errors` lists every wrong or missing field. Check the class (`ValidationError`, `PriceChangedError`, `PaymentError`, `RateLimitError`) or compare `code`. A call that got no answer rejects with `TransportError`.
- **Retries.** A failed call is sent again up to two times, only where that is safe: nothing is ordered or charged twice. Each attempt waits up to 90 seconds, because an order waits up to 60 for its label. Change both with `new Ecoparcel({ apiKey, timeoutMs, retries })`, or for one call in its last argument.
- **Lists.** `paginate((page) => client.listOrders({ is_paid: true, ...page }))` walks every page.
- **Webhooks.** `await verifyWebhook(body, headers, secret)` checks the signature and returns the event. Give it the raw request body, not parsed JSON. A message older than five minutes is refused.
- **Browsers.** Keep the key on your server: the API refuses a key that a web page sends.
- **Anything else.** `client.request("GET", "/api/v2/...")` calls a path this version does not know yet.
