/** Handle each refusal by its class. Real with a production key. */
import { ApiError, Ecoparcel, PaymentError, PriceChangedError, RateLimitError, TransportError, ValidationError } from "@ecoparcel/sdk";

const client = new Ecoparcel({ apiKey: process.env.ECOPARCEL_API_KEY });

/**
 * What to do next. The client has already repeated what is safe to repeat.
 * @param {unknown} error
 */
function explain(error) {
  if (error instanceof ValidationError) return error.errors.map(({ field, message }) => `${field}: ${message}`).join("\n") || error.message;
  if (error instanceof PriceChangedError) return `Nothing was charged. The price is now ${error.details.total} EUR: ask before you pay it.`;
  if (error instanceof PaymentError) return `Not paid. ${error.message}`;
  if (error instanceof RateLimitError) return `Too many requests. Run this again in ${error.retryAfter ?? 60} seconds.`;
  if (error instanceof TransportError) return "No answer. Run this again: the same reference does not order twice.";
  if (error instanceof ApiError) return `${error.code}: ${error.message} Request id for support: ${error.requestId}`;
  throw error;
}

try {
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
    expected_total: "12.40",
    pay: true,
  });
  console.log(`${order.id} is ${order.status}.`);
} catch (error) {
  console.log(explain(error));
}
