import type { RequestOptions, Send, WriteOptions } from "./transport.js";

export const SDK_VERSION = "1.3.0";
export const API_VERSION = "2.0.0";

/** Known values, plus any the API adds later. */
export type Open<Known extends string> = Known | (string & {});

/** Extras an order can carry. */
export type AddOn = "additional_protection" | "flexible_cancellation";

/** `waiting_for_courier`: the courier has not confirmed yet, so nothing is refunded yet. */
export type CancellationState = "done" | "waiting_for_courier";

/** Reason for export. */
export type ContentsType = "sale_of_goods" | "gift" | "commercial_sample" | "returned_goods" | "personal_effects" | "temporary_export" | "not_sold" | "intra_company_transfer";

/** Where an order stands on its customs declaration. */
export type CustomsStatus = "not_required" | "missing" | "complete";

/** Who pays import taxes and duties: `dap` the consignee on delivery, `ddp` the shipper with the order. */
export type Incoterm = "dap" | "ddp";

/** File type of a label. `qr` is the code that is scanned when you drop off without a printer. */
export type LabelFormat = "pdf" | "zpl" | "qr";

/** Paper size of a PDF label. */
export type LabelSize = "A4" | "A5" | "A6";

/** Where an order was made. */
export type OrderSource = "web" | "api" | "woocommerce" | "prestashop" | "shopify" | "etsy" | "bigcommerce" | "odoo" | "ebay" | "magento" | "opencart" | "wix";

/** Where an order stands. `draft` is not paid yet, `in_queue` is paid and being booked, `new` is booked. */
export type OrderStatus = "draft" | "in_queue" | "new" | "in_transit" | "partially_completed" | "completed" | "rejected" | "cancelled" | "refunded";

/** What is sent. */
export type PackageType = "parcel" | "pallet";

/** Where one parcel stands. `delivery_ready` is out for delivery; `completed` is delivered. */
export type ParcelStatus = "draft" | "in_queue" | "new" | "prepared" | "accepted" | "in_transit" | "delivery_ready" | "completed" | "cancelled" | "refunded" | "problem" | "refund_failed";

/** Where refunded money goes: the Ecoparcel balance, or the card that paid. */
export type RefundTo = "balance" | "card";

/** Kind of service point. */
export type ServicePointType = "locker" | "shop" | "post_office" | "warehouse";

/** The version of a service: the cheapest, the fast one, or the one that needs no printer. */
export type ServiceVariant = "economy" | "express" | "no_printer";

/** Kind of tax identifier. */
export type TaxIdType = "eori" | "vat" | "ioss" | "voec" | "personal_id";

/** How the parcel is handed over and delivered. A locker is any self-service locker or parcel shop. */
export type TransportationType = "door_to_door" | "door_to_locker" | "locker_to_locker" | "locker_to_door";

/** Why a transportation type is missing from a quote. */
export type UnavailableReason = "route_not_served" | "postcode_not_served" | "too_heavy" | "too_large" | "too_many_parcels" | "package_type_not_served" | "business_only";

/** Events a webhook endpoint can receive. */
export type WebhookEventType = "order.paid" | "order.booked" | "label.ready" | "tracking.updated" | "order.delivered" | "order.cancelled" | "order.refunded" | "surcharge.added";

/** An address to save in My Addresses. */
export interface AddressCreate {
  /** Street, house and flat in one line. */
  address: string;
  /** City. */
  city: string;
  /** Person the courier asks for. */
  contact_name: string;
  /** Two-letter country code. */
  country: string;
  /** Email address. */
  email: string;
  /** Phone number. Without a country code it is read as a number of `country`. */
  phone: string;
  /** Postcode as written locally. */
  postcode: string;
  /** Company name. */
  company?: string | null;
  /** County or region, where the country uses one. */
  county?: string | null;
  /** Mark it as the default recipient. The one before stops being it. */
  is_default_recipient?: boolean | null;
  /** Make it the sender of every order that names none. The one before stops being it. */
  is_default_sender?: boolean | null;
}

/** What to change on a saved address. What you leave out stays; an empty text clears `company` or `county`. */
export interface AddressUpdate {
  /** Street, house and flat in one line. */
  address?: string | null;
  /** City. */
  city?: string | null;
  /** Company name. */
  company?: string | null;
  /** Person the courier asks for. */
  contact_name?: string | null;
  /** Two-letter country code. */
  country?: string | null;
  /** County or region, where the country uses one. */
  county?: string | null;
  /** Email address. */
  email?: string | null;
  /** `true` marks it as the default recipient. The one before stops being it. */
  is_default_recipient?: boolean | null;
  /** `true` makes it the sender of every order that names none. The one before stops being it. */
  is_default_sender?: boolean | null;
  /** Phone number. Without a country code it is read as a number of `country`. */
  phone?: string | null;
  /** Postcode as written locally. */
  postcode?: string | null;
}

/** The whole declaration. It replaces an earlier one. */
export interface CustomsInput {
  /** The importer. */
  consignee: CustomsPartyInput;
  /**  */
  contents_type: ContentsType;
  /** Every kind of goods. */
  items: ReadonlyArray<CustomsItemInput>;
  /** The exporter. */
  shipper: CustomsPartyInput;
  /** Who pays import taxes and duties. */
  incoterm?: Incoterm;
}

/** One kind of goods in one parcel. */
export interface CustomsItemInput {
  /** What it is, in English. */
  description: string;
  /** Customs tariff number of 6, 8 or 10 digits. */
  hs_code: string;
  /** Weight of all pieces in kilograms, without packaging. */
  net_weight: number;
  /** Where the goods were made. */
  origin_country: string;
  /** Number of pieces. */
  quantity: number;
  /** Value of one piece, in the `currency` of the call. Without one it is EUR. */
  unit_value: string;
  /** Barcode number (EAN, UPC). */
  gtin?: string | null;
  /** The maker's product number. */
  manufacturer_product_id?: string | null;
  /** Your own product number. */
  merchant_product_id?: string | null;
  /** Which parcel holds it, counted from 0. */
  parcel_index?: number;
}

/** What customs must know about the shipper or the consignee. */
export interface CustomsPartyInput {
  /** True for a company, false for a private person. */
  is_company: boolean;
  /** Tax numbers of this party. Left out for the shipper: the ones saved on your account. An empty list declares none. */
  tax_ids?: ReadonlyArray<TaxIdInput>;
}

/** A product to send. Weight, sizes and value are of one piece. */
export interface Item {
  /** Its name. The names of the products in a parcel become its `description`. */
  name: string;
  /** How many pieces. */
  quantity: number;
  /** Weight of one piece in kilograms. */
  weight: number;
  /** Height of one piece in centimetres. */
  height?: number | null;
  /** Length of one piece in centimetres. */
  length?: number | null;
  /** Value of one piece, in the `currency` of the call. Without one it is EUR. */
  value?: string | null;
  /** Width of one piece in centimetres. */
  width?: number | null;
}

/** The products of one shipment. */
export interface ItemsToPack {
  /** Every product of the shipment. */
  items: ReadonlyArray<Item>;
  /** Currency of every `value` in this call and in its answer. Nothing is converted. Empty means EUR. */
  currency?: string | null;
}

/** One end of a shipment. The sender needs every field but `company` and `county`. So does the recipient when the order is paid; an unpaid order can do with the country. */
export interface OrderAddress {
  /** Two-letter country code. */
  country: string;
  /** Street, house and flat in one line. */
  address?: string;
  /** City. */
  city?: string;
  /** Company name. */
  company?: string | null;
  /** Person the courier asks for. */
  contact_name?: string;
  /** County or region, where the country uses one. */
  county?: string | null;
  /** Gets the tracking messages. */
  email?: string;
  /** Phone number. Without a country code it is read as a number of `country`. */
  phone?: string;
  /** Postcode as written locally. */
  postcode?: string;
}

/** An empty body cancels and refunds to the balance. */
export interface OrderCancel {
  /** The fee you agreed to, in EUR. If it is another one now, nothing is cancelled. */
  expected_fee?: string | null;
  /** Where the money goes. */
  refund_to?: RefundTo;
}

/** A new order. Sender and parcels can be left out when you have a default for them. */
export interface OrderCreate {
  /** Who receives. Without `pay` the country is enough and the rest can come later. */
  consignee: OrderAddress;
  /** Extras to buy with the order. */
  add_ons?: ReadonlyArray<AddOn>;
  /** Pickup day. Empty means the first possible one. */
  collection_date?: string | null;
  /** Currency of this call: of every `value` of `parcels` and `unit_value` of `customs`. We turn them into EUR at our daily rate. Empty means EUR. Prices, `expected_total` and every charge stay in EUR. */
  currency?: string | null;
  /** Declaration for a route out of the EU. Needed before the order is paid. */
  customs?: CustomsInput | null;
  /** The total you showed your customer, in EUR. If the price is no longer this, nothing is charged. */
  expected_total?: string | null;
  /** File type of `label`. */
  label_format?: LabelFormat;
  /** Paper size of `label`. Empty means your account's setting. */
  label_size?: LabelSize | null;
  /** Parcels or pallets. */
  package_type?: PackageType;
  /** One entry for every parcel or pallet, at most 20. Needed unless you have a default package in My Packages. */
  parcels?: ReadonlyArray<Parcel> | null;
  /** Pay now: from your balance, and from your saved card what the balance does not cover. Without it the order is saved unpaid and nothing is charged. */
  pay?: boolean;
  /** Your own number for the order. It works wherever the order id does, and stops double orders. */
  reference?: string | null;
  /** Who sends. Needed unless you have a default sender in My Addresses. */
  shipper?: OrderAddress | null;
  /** How the parcel travels. */
  transportation_type?: TransportationType;
  /** `economy` is the cheapest. */
  variant?: ServiceVariant;
  /** Wait up to 60 seconds for the label. Send false to get the answer at once and the label later. */
  wait_for_label?: boolean;
}

/** How to pay an unpaid order. An empty body pays it as it is. */
export interface OrderPay {
  /** Where the parcel is collected: an `id` from `GET /service-points`. */
  consignee_point?: string | null;
  /** The total you showed your customer, in EUR. If the price is no longer this, nothing is charged. */
  expected_total?: string | null;
  /** File type of `label`. */
  label_format?: LabelFormat;
  /** Paper size of `label`. Empty means your account's setting. */
  label_size?: LabelSize | null;
  /** Where the parcel is dropped off: an `id` from `GET /service-points`. */
  shipper_point?: string | null;
  /** Wait up to 60 seconds for the label. Send false to get the answer at once and the label later. */
  wait_for_label?: boolean;
}

/** What to change on an unpaid order. What you leave out stays. */
export interface OrderUpdate {
  /** Replaces the extras; an empty list removes them. */
  add_ons?: ReadonlyArray<AddOn> | null;
  /** Pickup day. */
  collection_date?: string | null;
  /** Replaces the whole address. */
  consignee?: OrderAddress | null;
  /** Where the parcel is collected: an `id` from `GET /service-points`. */
  consignee_point?: string | null;
  /** Currency of this call: of every `value` of `parcels` and `unit_value` of `customs`. We turn them into EUR at our daily rate. Empty means EUR. Prices, `expected_total` and every charge stay in EUR. */
  currency?: string | null;
  /** Replaces the whole declaration. */
  customs?: CustomsInput | null;
  /** Parcels or pallets. Send `parcels` to match. */
  package_type?: PackageType | null;
  /** Replaces every parcel. */
  parcels?: ReadonlyArray<Parcel> | null;
  /** Your own number for the order. */
  reference?: string | null;
  /** Replaces the whole address. */
  shipper?: OrderAddress | null;
  /** Where the parcel is dropped off: an `id` from `GET /service-points`. */
  shipper_point?: string | null;
  /** How the parcel travels. */
  transportation_type?: TransportationType | null;
  /** `economy` is the cheapest. */
  variant?: ServiceVariant | null;
}

/** A package to save in My Packages. */
export interface PackageCreate {
  /** Height in centimetres. */
  height: number;
  /** Length in centimetres. */
  length: number;
  /** Its name. */
  name: string;
  /** Weight in kilograms, used when a call names none. At least 1. */
  weight: number;
  /** Width in centimetres. */
  width: number;
  /** Make it the default package. The one before stops being it. */
  is_default?: boolean | null;
  /** Percent of the volume kept for packing material, 0 to 50. Empty means 10. */
  packing_share?: number | null;
  /** Value in EUR, used when a call names none. Empty means 1.00. */
  value?: string | null;
}

/** What to change on a package. What you leave out stays. */
export interface PackageUpdate {
  /** Height in centimetres. */
  height?: number | null;
  /** `true` makes it the default package. The one before stops being it. */
  is_default?: boolean | null;
  /** Length in centimetres. */
  length?: number | null;
  /** Its name. */
  name?: string | null;
  /** Percent of the volume kept for packing material, 0 to 50. */
  packing_share?: number | null;
  /** Value in EUR, used when a call names none. */
  value?: string | null;
  /** Weight in kilograms, used when a call names none. At least 1. */
  weight?: number | null;
  /** Width in centimetres. */
  width?: number | null;
}

/** One parcel or pallet, packaging included. What you leave out comes from your default package in My Packages. */
export interface Parcel {
  /** What is inside, in a few words. */
  description?: string | null;
  /** Height in centimetres. */
  height?: number | null;
  /** Length in centimetres. */
  length?: number | null;
  /** Value of the contents, in the `currency` of the call. Without one it is EUR. */
  value?: string | null;
  /** Weight in kilograms. */
  weight?: number | null;
  /** Width in centimetres. */
  width?: number | null;
}

/** One end of a shipment. For a price the country is enough, and a postcode makes it exact. */
export interface QuoteAddress {
  /** Two-letter country code. */
  country: string;
  /** Street, house and flat in one line. */
  address?: string | null;
  /** City. */
  city?: string | null;
  /** Company name. */
  company?: string | null;
  /** Person the courier asks for. */
  contact_name?: string;
  /** County or region, where the country uses one. */
  county?: string | null;
  /** Gets the tracking messages. */
  email?: string;
  /** Phone number. Without a country code it is read as a number of `country`. */
  phone?: string;
  /** Postcode as written locally. */
  postcode?: string | null;
}

/** What is sent, from where to where. */
export interface QuoteCreate {
  /** Where the parcel goes. */
  consignee: QuoteAddress;
  /** Pickup day. Empty means the first possible one. */
  collection_date?: string | null;
  /** Currency of this call, at our daily rate: every `value` you send is in it, and so are the prices of the answer. Empty means EUR. `expected_total` of an order and every charge are in EUR. */
  currency?: string | null;
  /** Parcels or pallets. */
  package_type?: PackageType;
  /** One entry for every parcel or pallet, at most 20. Needed unless you have a default package in My Packages. */
  parcels?: ReadonlyArray<Parcel> | null;
  /** Where it is sent from. Needed unless you have a default sender in My Addresses. */
  shipper?: QuoteAddress | null;
  /** Only this service. Empty returns all of them. */
  transportation_type?: TransportationType | null;
}

/** A tax identifier of one party. */
export interface TaxIdInput {
  /** Kind of number. */
  type: TaxIdType;
  /** The number itself. */
  value: string;
}

/** Where to send events. */
export interface WebhookCreate {
  /** Events to receive. */
  events: ReadonlyArray<WebhookEventType>;
  /** Public HTTPS address of your server. */
  url: string;
}

/** One end of an order. */
export interface Address {
  /** Person the courier asks for. */
  contact_name: string;
  /** Two-letter country code. */
  country: string;
  /** Email address. */
  email: string;
  /** Phone number. */
  phone: string;
  /** Street, house and flat. */
  address?: string | null;
  /** City. */
  city?: string | null;
  /** Company name. */
  company?: string | null;
  /** County or region. */
  county?: string | null;
  /** Postcode. */
  postcode?: string | null;
}

/** Money on the account. */
export interface Balance {
  /** Current balance; negative while an overdraft is used. */
  balance: Money;
  /** What a payment can use now: the balance plus an unused overdraft. */
  spendable: Money;
}

/** What cancelling costs now. */
export interface CancelTerms {
  /** What cancelling costs. */
  fee: Money;
  /** What you get back. */
  refund: Money;
}

/** What came of a cancellation. */
export interface Cancellation {
  /** `waiting_for_courier`: send the same call later to get the refund. */
  cancellation: Open<CancellationState>;
  /** What was kept back. */
  fee: Money;
  /** Order id. */
  id: string;
  /** What you got back. Empty while nothing was refunded. */
  refund?: Money | null;
  /** Where the money went. A card refund that is not possible stays on the balance. */
  refunded_to?: Open<RefundTo> | null;
}

/** A parcel your products travel in. Send its size, weight, `description` and `value` as one entry of `parcels` in a price or an order, with the same `currency`. */
export interface EstimatedParcel {
  /** Height in centimetres. */
  height: number;
  /** Length in centimetres. */
  length: number;
  /** Weight of all its products in kilograms. */
  weight: number;
  /** Width in centimetres. */
  width: number;
  /** What is inside, from the names of the products. */
  description?: string | null;
  /** Name of that package. */
  name?: string | null;
  /** Id of the package of My Packages it is in. Empty for a size of its own. */
  package?: string | null;
  /** Value of all its products, in the `currency` of the call. Without one it is EUR. When no product has a value above 0 it is the one of your default package, or empty: the order then fills it in. */
  value?: string | null;
}

/** How we would pack your products. */
export interface EstimatedParcels {
  /** Every parcel of the shipment. */
  parcels: Array<EstimatedParcel>;
}

/** An address on the map. What the map does not know is empty. */
export interface FoundAddress {
  /** The whole address in one line, to show in a list. */
  label: string;
  /** Latitude. */
  latitude: number;
  /** Longitude. */
  longitude: number;
  /** Street and number. */
  address?: string | null;
  /** City. */
  city?: string | null;
  /** Two-letter country code. */
  country?: string | null;
  /** Postcode. */
  postcode?: string | null;
}

/** The addresses that match, best match first. */
export interface FoundAddresses {
  /** Best match first. Empty when nothing matches. */
  items: Array<FoundAddress>;
}

/** The label can be downloaded. */
export interface LabelReadyEvent {
  /** The order after the change. */
  data: Order;
  /** When it happened. */
  timestamp: string;
  /** Event type. */
  type: "label.ready";
}

/** An amount with its currency. */
export interface Money {
  /** Decimal string with two decimals. */
  amount: string;
  /** ISO 4217 currency code. Prices and payments are in EUR. */
  currency: string;
}

/** The full order. */
export interface Order {
  /** Extras bought with the order. */
  add_ons: Array<Open<AddOn>>;
  /** Who receives. */
  consignee: Address;
  /** When the order was made. */
  created_at: string;
  /** `missing` means the order needs `customs` before it can be paid. */
  customs_status: Open<CustomsStatus>;
  /** Order id. */
  id: string;
  /** True when the label can be downloaded. */
  is_label_ready: boolean;
  /** True once the order is paid. */
  is_paid: boolean;
  /** Parcels or pallets. */
  package_type: Open<PackageType>;
  /** Every parcel. */
  parcels: Array<OrderParcel>;
  /** Total with extras and fees. */
  price: Price;
  /** Who sends. */
  shipper: Address;
  /** Where the order stands. */
  status: Open<OrderStatus>;
  /** How the parcel travels. */
  transportation_type: Open<TransportationType>;
  /** Version of the service. An express order reads as `economy`. */
  variant: Open<ServiceVariant>;
  /** What cancelling costs now. Empty when the order cannot be cancelled. */
  cancel: CancelTerms | null;
  /** Pickup or drop-off day. */
  collection_date: string | null;
  /** Only for an unpaid order: the days the courier can come. Change `collection_date` to one of them. */
  collection_dates: Array<string>;
  /** Only when the recipient uses a locker or parcel shop: where to collect it. */
  consignee_point: OrderPoint | null;
  /** Expected delivery day. */
  estimated_delivery_date: string | null;
  /** Your own number for the order. */
  reference: string | null;
  /** Only when the sender uses a locker or parcel shop: where to drop the parcel off. */
  shipper_point: OrderPoint | null;
  /** Only for a paid order: the tracking page to share with the recipient. */
  tracking_url: string | null;
  /** Only when there is something to know about the call you just made. */
  warnings: Array<string>;
}

/** An order was booked. */
export interface OrderBookedEvent {
  /** The order after the change. */
  data: Order;
  /** When it happened. */
  timestamp: string;
  /** Event type. */
  type: "order.booked";
}

/** An order was cancelled. */
export interface OrderCancelledEvent {
  /** The order after the change. */
  data: Order;
  /** When it happened. */
  timestamp: string;
  /** Event type. */
  type: "order.cancelled";
}

/** Every parcel of the order was delivered. */
export interface OrderDeliveredEvent {
  /** The tracking after the change. */
  data: Tracking;
  /** When it happened. */
  timestamp: string;
  /** Event type. */
  type: "order.delivered";
}

/** An order was paid. */
export interface OrderPaidEvent {
  /** The order after the change. */
  data: Order;
  /** When it happened. */
  timestamp: string;
  /** Event type. */
  type: "order.paid";
}

/** One parcel of an order. */
export interface OrderParcel {
  /** What is inside. */
  description: string;
  /** Height in centimetres. */
  height: number;
  /** Parcel id. It can be tracked too. */
  id: string;
  /** Length in centimetres. */
  length: number;
  /** Where the parcel stands. */
  status: Open<ParcelStatus>;
  /** Value of the contents. */
  value: Money;
  /** Weight in kilograms. */
  weight: number;
  /** Width in centimetres. */
  width: number;
  /** Code that opens the locker for the sender. */
  dropoff_code?: string | null;
}

/** The locker or parcel shop of an order. */
export interface OrderPoint {
  /** The whole address in one line. */
  address: string;
  /** Its id. */
  id: string;
  /** Its name. */
  name: string;
}

/** What you need after creating or paying an order. The rest is in `GET /orders/{order}`. */
export interface OrderReceipt {
  /** Order id. */
  id: string;
  /** True once the order is paid. */
  is_paid: boolean;
  /** Total with extras and fees. */
  price: Price;
  /** Where the order stands. */
  status: Open<OrderStatus>;
  /** Pickup or drop-off day. */
  collection_date: string | null;
  /** Only for an unpaid order: the days the courier can come. Change `collection_date` to one of them. */
  collection_dates: Array<string>;
  /** Only when the recipient uses a locker or parcel shop: where to collect it. */
  consignee_point: OrderPoint | null;
  /** The label file as base64. Only for a paid order whose label was ready in time: later it is in `GET /orders/{order}/label`. */
  label: string | null;
  /** Your own number for the order. */
  reference: string | null;
  /** Only when the sender uses a locker or parcel shop: where to drop the parcel off. */
  shipper_point: OrderPoint | null;
  /** Only for a paid order: the tracking page to share with the recipient. */
  tracking_url: string | null;
  /** Only when there is something to know about the call you just made. */
  warnings: Array<string>;
}

/** Money for an order was paid back. */
export interface OrderRefundedEvent {
  /** The refund. */
  data: Refund;
  /** When it happened. */
  timestamp: string;
  /** Event type. */
  type: "order.refunded";
}

/** An order as a list shows it. */
export interface OrderSummary {
  /** When the order was made. */
  created_at: string;
  /** Country it is sent to. */
  destination_country: string;
  /** Order id. */
  id: string;
  /** True once the order is paid. */
  is_paid: boolean;
  /** Total with extras and fees. */
  price: Price;
  /** Where the order was made. */
  source: Open<OrderSource>;
  /** Where the order stands. */
  status: Open<OrderStatus>;
  /** How the parcel travels. */
  transportation_type: Open<TransportationType>;
  /** Pickup or drop-off day. */
  collection_date?: string | null;
  /** Who receives. */
  consignee_name?: string | null;
  /** Your own number for the order. */
  reference?: string | null;
}

/** A package of My Packages. */
export interface Package {
  /** Height in centimetres. */
  height: number;
  /** Package id. */
  id: string;
  /** True for the default package. */
  is_default: boolean;
  /** Length in centimetres. */
  length: number;
  /** Its name. */
  name: string;
  /** Percent of the volume kept for packing material. */
  packing_share: number;
  /** Value in EUR, used when a call names none. */
  value: string;
  /** Weight in kilograms, used when a call names none. */
  weight: number;
  /** Width in centimetres. */
  width: number;
}

/** Every package of the account. */
export interface PackageList {
  /** The default one first, then the newest. */
  items: Array<Package>;
}

/** One page of a list of OrderSummary. */
export interface PagedOrderSummary {
  /** Rows that match in total, not only on this page. */
  count: number;
  /** The rows of this page. */
  items: Array<OrderSummary>;
}

/** One page of a list of SavedAddress. */
export interface PagedSavedAddress {
  /** Rows that match in total, not only on this page. */
  count: number;
  /** The rows of this page. */
  items: Array<SavedAddress>;
}

/** The way of one parcel. */
export interface ParcelTracking {
  /** Newest first. */
  events: Array<TrackingEvent>;
  /** Parcel id. */
  parcel_id: string;
  /** Where the parcel stands. */
  status: Open<ParcelStatus>;
}

/** A price with its VAT shown apart. */
export interface Price {
  /** Price without VAT. */
  net: string;
  /** What is charged: net plus VAT. */
  total: string;
  /** VAT part of the total. */
  vat: string;
  /** ISO 4217 currency code. */
  currency: string;
}

/** The prices of this moment. No order is made. */
export interface Quote {
  /** True when the order will need `customs`. */
  customs_required: boolean;
  /** Cheapest first. */
  services: Array<QuotedService>;
  /** What this shipment cannot be sent with, and why. */
  unavailable: Array<UnavailableService>;
}

/** An extra and its price for this shipment. */
export interface QuotedAddOn {
  /** Send this in `add_ons` of the order. */
  code: Open<AddOn>;
  /** Name to show. */
  name: string;
  /** Price for the whole shipment. */
  price: Price;
}

/** One service with its full price. */
export interface QuotedService {
  /** Extras you can add to the order. */
  add_ons: Array<QuotedAddOn>;
  /** Expected delivery when collected on that day. */
  estimated_delivery_date: string;
  /** First day we can take the parcels. */
  first_collection_date: string;
  /** Who can pay import taxes. Empty when the route needs no customs. */
  incoterms: Array<Open<Incoterm>>;
  /** Price of all parcels, without extras. */
  price: Price;
  /** True when the sender must print a label. */
  printer_required: boolean;
  /** Most working days on the way. */
  transit_days_max: number;
  /** Fewest working days on the way. */
  transit_days_min: number;
  /** Send this in the order. */
  transportation_type: Open<TransportationType>;
  /** Send this in the order. `economy` is the cheapest. */
  variant: Open<ServiceVariant>;
}

/** Money of one parcel that was paid back. */
export interface Refund {
  /** Order id. */
  order_id: string;
  /** The refunded parcel. */
  parcel_id: string;
  /** What was paid back, before the fee. */
  refund: Money;
  /** The cancellation fee, taken from the balance. Empty when there was none. */
  fee?: Money | null;
}

/** An address of My Addresses. */
export interface SavedAddress {
  /** Street, house and flat. */
  address: string;
  /** City. */
  city: string;
  /** Person the courier asks for. */
  contact_name: string;
  /** Two-letter country code. */
  country: string;
  /** Email address. */
  email: string;
  /** Address id. */
  id: string;
  /** True for the default recipient. */
  is_default_recipient: boolean;
  /** True for the sender of every order that names none. */
  is_default_sender: boolean;
  /** Phone number. */
  phone: string;
  /** Postcode. */
  postcode: string;
  /** Company name. */
  company?: string | null;
  /** County or region. */
  county?: string | null;
}

/** A locker or parcel shop. */
export interface ServicePoint {
  /** Street and number. */
  address: string;
  /** City. */
  city: string;
  /** Two-letter country code. */
  country: string;
  /** Send this as `shipper_point` or `consignee_point`. */
  id: string;
  /** Latitude. */
  latitude: number;
  /** Longitude. */
  longitude: number;
  /** Its name. */
  name: string;
  /** Postcode. */
  postcode: string;
  /** Kind of point. */
  type: Open<ServicePointType>;
  /** Often opening hours or how to find it. */
  description?: string | null;
  /** Kilometres from the address of the order, or from the spot you sent. */
  distance_km?: number | null;
}

/** The points this order can use, nearest first. A side where the courier comes to the door is empty, and so is one without an address. */
export interface ServicePoints {
  /** Where the recipient can collect it. */
  consignee_points: Array<ServicePoint>;
  /** Where the sender can drop the parcel off. */
  shipper_points: Array<ServicePoint>;
}

/** An extra charge for a parcel heavier than declared. */
export interface Surcharge {
  /** Order id. */
  order_id: string;
  /** Weight that was measured, in kilograms. */
  audited_weight?: number | null;
  /** Weight in the order, in kilograms. */
  declared_weight?: number | null;
  /** The surcharge with VAT. */
  total?: Money | null;
}

/** A weight surcharge was added to an order. */
export interface SurchargeAddedEvent {
  /** The surcharge. */
  data: Surcharge;
  /** When it happened. */
  timestamp: string;
  /** Event type. */
  type: "surcharge.added";
}

/** Where a shipment is. Holds no names or street addresses. */
export interface Tracking {
  /** Country it is sent to. */
  destination_country: string;
  /** Order id. */
  order_id: string;
  /** Country it is sent from. */
  origin_country: string;
  /** Every parcel. */
  parcels: Array<ParcelTracking>;
  /** Where the order stands. */
  status: Open<OrderStatus>;
  /** Planned pickup day. */
  collection_date?: string | null;
  /** Expected delivery day. */
  estimated_delivery_date?: string | null;
}

/** One scan or status change. */
export interface TrackingEvent {
  /** Ecoparcel event code, the same for every service. */
  code: string;
  /** The event in words. */
  description: string;
  /** When it happened. */
  occurred_at: string;
  /** Parcel status after this event. */
  status: Open<ParcelStatus>;
  /** City, when known. */
  city?: string | null;
  /** A note on the event. Only for your own orders. */
  comment?: string | null;
  /** Where it happened. */
  country?: string | null;
}

/** A parcel's tracking status changed. */
export interface TrackingUpdatedEvent {
  /** The tracking after the change. */
  data: Tracking;
  /** When it happened. */
  timestamp: string;
  /** Event type. */
  type: "tracking.updated";
}

/** A service this shipment cannot be sent with. */
export interface UnavailableService {
  /** Why, in words. */
  message: string;
  /** Why, as a code. */
  reason: Open<UnavailableReason>;
  /** The service; empty means all of them. */
  transportation_type?: Open<TransportationType> | null;
}

/** An address events are sent to. */
export interface Webhook {
  /** When it was made. */
  created_at: string;
  /** Events it receives. */
  events: Array<Open<WebhookEventType>>;
  /** False once it failed for days in a row and was switched off. Delete it and create it again. */
  is_active: boolean;
  /** Address events are sent to. */
  url: string;
}

/** Every webhook of the account. */
export interface WebhookList {
  /** Newest first. */
  items: Array<Webhook>;
}

/** A new webhook with its signing secret, which is shown only this once. */
export interface WebhookWithSecret {
  /** When it was made. */
  created_at: string;
  /** Events it receives. */
  events: Array<Open<WebhookEventType>>;
  /** False once it failed for days in a row and was switched off. Delete it and create it again. */
  is_active: boolean;
  /** Signs every event by the Standard Webhooks scheme. Keep it on your server. */
  secret: string;
  /** Address events are sent to. */
  url: string;
}

/** Options of listAddresses. */
export interface ListAddressesQuery {
  /** Rows per page, at most 100. */
  limit?: number;
  /** Rows to skip, at most 100000. */
  offset?: number;
}

/** Options of findAddresses. */
export interface FindAddressesQuery {
  /** Only addresses in this country: a two-letter code. */
  country?: string | null;
  /** Most addresses to return. */
  limit?: number;
}

/** Options of listOrders. */
export interface ListOrdersQuery {
  /** Text in the id, reference, names or cities. */
  search?: string | null;
  /** Any of these; repeat the parameter. */
  status?: ReadonlyArray<"draft" | "in_queue" | "new" | "in_transit" | "partially_completed" | "completed" | "rejected" | "cancelled" | "refunded">;
  /** `true` for paid orders only, `false` for unpaid ones only. */
  is_paid?: boolean | null;
  /** Only orders made here. */
  source?: OrderSource | null;
  /** Made on this day (UTC) or later. */
  created_from?: string | null;
  /** Made on this day (UTC) or earlier. */
  created_to?: string | null;
  /** Rows per page, at most 100. */
  limit?: number;
  /** Rows to skip, at most 100000. */
  offset?: number;
}

/** Options of getLabel. */
export interface GetLabelQuery {
  /** `zpl` is for label printers, `qr` for drop-off without a printer. */
  format?: "pdf" | "zpl" | "qr";
  /** Paper size. Empty means your account's setting. */
  size?: LabelSize | null;
  /** More orders for the same file; repeat the parameter. */
  orders?: ReadonlyArray<string>;
  /** `customs_invoice` is the paper that travels with a parcel across the EU border. */
  document?: "label" | "customs_invoice";
}

/** Options of listServicePoints. */
export interface ListServicePointsQuery {
  /** Look around this spot, not around the address. Send it with `longitude`. */
  latitude?: number | null;
  /** Look around this spot, not around the address. Send it with `latitude`. */
  longitude?: number | null;
  /** Most points for each side. */
  limit?: number;
}

/** Options of getTracking. */
export interface GetTrackingQuery {
  /** Postcode of either address. Only for a shipment that is not yours. */
  postcode?: string | null;
}

/** Every event of this version. Later versions add types: keep a default branch. */
export type WebhookEvent =
  | LabelReadyEvent
  | OrderBookedEvent
  | OrderCancelledEvent
  | OrderDeliveredEvent
  | OrderPaidEvent
  | OrderRefundedEvent
  | SurchargeAddedEvent
  | TrackingUpdatedEvent;

/** What the fields read as that the API leaves out when they do not apply. */
const absent = {
  Order: () => ({ cancel: null, collection_date: null, collection_dates: [], consignee_point: null, estimated_delivery_date: null, reference: null, shipper_point: null, tracking_url: null, warnings: [] }),
  OrderReceipt: () => ({ collection_date: null, collection_dates: [], consignee_point: null, label: null, reference: null, shipper_point: null, tracking_url: null, warnings: [] }),
};

/** The same for the `data` of an event. */
export const absentInEvents: Record<string, (() => object) | undefined> = {
  "label.ready": absent.Order,
  "order.booked": absent.Order,
  "order.cancelled": absent.Order,
  "order.paid": absent.Order,
};

/** One method per operation. */
export class Operations {
  constructor(protected readonly send: Send) {}

  /**
   * List saved addresses.
   *
   * The addresses of My Addresses, the default sender first, then the newest. To send from one, put it in `shipper` of a price or an order.
   */
  listAddresses(query: ListAddressesQuery = {}, options?: RequestOptions): Promise<PagedSavedAddress> {
    return this.send("GET", "/api/v2/addresses", "json", { query, options });
  }

  /**
   * Save an address.
   *
   * Add an address to My Addresses. One you already have is not saved twice: the answer is the saved one.
   */
  createAddress(body: AddressCreate, options?: RequestOptions): Promise<SavedAddress> {
    return this.send("POST", "/api/v2/addresses", "json", { body, options });
  }

  /**
   * Find an address.
   *
   * Addresses that match a text, with their coordinates: for a search box above a map of lockers. Data © OpenStreetMap contributors.
   */
  findAddresses(query: string, filters: FindAddressesQuery = {}, options?: RequestOptions): Promise<FoundAddresses> {
    return this.send("GET", "/api/v2/addresses/search", "json", { query: { query, ...filters }, options });
  }

  /**
   * Delete a saved address.
   *
   * Take an address out of My Addresses. Orders you already made keep their addresses.
   */
  deleteAddress(address_id: string, options?: RequestOptions): Promise<void> {
    return this.send("DELETE", "/api/v2/addresses/{address_id}", "nothing", { path: [address_id], options });
  }

  /**
   * Change a saved address.
   *
   * Send only what changes. Orders you already made keep their addresses.
   */
  updateAddress(address_id: string, body: AddressUpdate = {}, options?: RequestOptions): Promise<SavedAddress> {
    return this.send("PUT", "/api/v2/addresses/{address_id}", "json", { path: [address_id], body, options });
  }

  /**
   * Get the balance.
   *
   * Your balance and what a payment can use now.
   */
  getBalance(options?: RequestOptions): Promise<Balance> {
    return this.send("GET", "/api/v2/balance", "json", { options });
  }

  /**
   * List orders.
   *
   * Your orders, newest first, wherever they were made: the API, the website or a shop.
   */
  listOrders(query: ListOrdersQuery = {}, options?: RequestOptions): Promise<PagedOrderSummary> {
    return this.send("GET", "/api/v2/orders", "json", { query, options });
  }

  /**
   * Create an order.
   *
   * Send who sends, who receives and one entry for every parcel. With `pay: true` the answer is the paid order with its `label`.
   *
   * - **Without `pay`** the order is saved unpaid, with the status `draft`, and nothing is charged. Its answer has no `label` and no `tracking_url`.
   *   An order nobody pays is deleted after 14 days.
   * - **Recipient not known yet:** without `pay` a `consignee` with only its `country` is enough. Send the rest with `PUT /orders/{order}`; the price can
   *   change with the postcode. Until the recipient is complete paying is a 409, and `errors` names every missing field.
   * - **Left out:** `shipper` comes from your default sender in My Addresses, and `parcels`, or part of a parcel, from your default package in
   *   My Packages. Without that default the order is refused, nothing is saved or charged, and the error names every missing field.
   * - **No double orders:** the same `reference` again returns the first order and charges nothing, while that order is unpaid or waits for the courier.
   *   Its label comes along when it is ready. With another recipient, address, parcel or service the same `reference` is a 409. Once the first order
   *   is on its way, cancelled or refunded, the `reference` can start a new order. Without a `reference` every call is a new order.
   * - **Lockers:** send a `transportation_type` with a locker and the nearest points are taken. To let your customer pick, save the order
   *   without `pay`, show the points of `GET /service-points` and pay with the chosen ones. With no point nearby the order is saved without one,
   *   and it cannot be paid until it has a point or a door service.
   * - **Balance and card are not enough:** a 402. Nothing is saved or charged.
   * - **202:** the payment is not confirmed yet and the order is kept. Do not pay again, read the order.
   * - **The answer is short.** Everything else about the order is in `GET /orders/{order}`.
   */
  createOrder(body: OrderCreate, options?: WriteOptions): Promise<OrderReceipt> {
    return this.send("POST", "/api/v2/orders", "json", { body, absent: absent.OrderReceipt(), keyed: true, options });
  }

  /**
   * Get an order.
   *
   * The full order. `cancel` says what cancelling costs now.
   */
  getOrder(order: string, options?: RequestOptions): Promise<Order> {
    return this.send("GET", "/api/v2/orders/{order}", "json", { path: [order], absent: absent.Order(), options });
  }

  /**
   * Change an unpaid order.
   *
   * Send only what changes. The answer is the order with its new price. A paid order cannot be changed.
   *
   * When the address or the parcels leave an order without a service, its next change needs a `transportation_type`.
   */
  updateOrder(order: string, body: OrderUpdate = {}, options?: RequestOptions): Promise<Order> {
    return this.send("PUT", "/api/v2/orders/{order}", "json", { path: [order], body, absent: absent.Order(), options });
  }

  /**
   * Cancel an order.
   *
   * A paid order is cancelled and refunded in the same call, less the fee. `cancel` of the order shows the fee and the refund before you call.
   *
   * - **An unpaid order** is deleted.
   * - **`waiting_for_courier`:** the courier has not confirmed yet, so nothing is refunded yet. Send the same call later to get the refund.
   * - **An order the courier cancelled** is refunded with this call.
   */
  cancelOrder(order: string, body: OrderCancel = {}, options?: WriteOptions): Promise<Cancellation> {
    return this.send("POST", "/api/v2/orders/{order}/cancel", "json", { path: [order], body, keyed: true, options });
  }

  /**
   * Download the label.
   *
   * The label of every parcel of the order in one file. Name more orders in `orders` to print them together.
   */
  getLabel(order: string, query: GetLabelQuery = {}, options?: RequestOptions): Promise<Uint8Array> {
    return this.send("GET", "/api/v2/orders/{order}/label", "file", { path: [order], query, options });
  }

  /**
   * Pay an unpaid order.
   *
   * Pay from your balance, and from your saved card what the balance does not cover. The answer is the paid order with its `label`.
   *
   * - **Lockers:** send the points your customer chose as `shipper_point` and `consignee_point`. An order that needs a point and has none is a 409.
   * - **An incomplete order** is a 409, and `errors` names every missing or wrong field.
   * - **A refused payment** is a 402: nothing is charged, and the order stays unpaid with the chosen points.
   * - **202:** the payment is not confirmed yet. Do not pay again, read the order.
   */
  payOrder(order: string, body: OrderPay = {}, options?: WriteOptions): Promise<OrderReceipt> {
    return this.send("POST", "/api/v2/orders/{order}/pay", "json", { path: [order], body, absent: absent.OrderReceipt(), keyed: true, options });
  }

  /**
   * List packages.
   *
   * The packages of My Packages. `POST /packages/estimate` packs your products into them.
   */
  listPackages(options?: RequestOptions): Promise<PackageList> {
    return this.send("GET", "/api/v2/packages", "json", { options });
  }

  /**
   * Save a package.
   *
   * Add a package to My Packages.
   */
  createPackage(body: PackageCreate, options?: RequestOptions): Promise<Package> {
    return this.send("POST", "/api/v2/packages", "json", { body, options });
  }

  /**
   * Estimate the parcels.
   *
   * Which parcels your products travel in: send the products, and use the answer as `parcels` of a price or an order, with the same `currency`.
   * Nothing is saved.
   *
   * - **The package:** the smallest one of My Packages that holds all products by volume, less its `packing_share`, and is as long as the longest one.
   * - **More than one parcel:** when no package holds them all, the largest is filled first. A parcel weighs at most 30 kg, unless one product alone is
   *   heavier. A product that fits no package is a parcel of its own size.
   * - **No packages in My Packages:** the products are stacked, and each parcel has the size of its stack, up to 30 kg.
   * - **A product without all three sizes:** all products are one parcel in your default package. Without a default package that is a 422.
   */
  estimateParcels(body: ItemsToPack, options?: RequestOptions): Promise<EstimatedParcels> {
    return this.send("POST", "/api/v2/packages/estimate", "json", { body, readOnly: true, options });
  }

  /**
   * Delete a package.
   *
   * Take a package out of My Packages. Orders you already made keep their parcels.
   */
  deletePackage(package_id: string, options?: RequestOptions): Promise<void> {
    return this.send("DELETE", "/api/v2/packages/{package_id}", "nothing", { path: [package_id], options });
  }

  /**
   * Change a package.
   *
   * Send only what changes. Orders you already made keep their parcels.
   */
  updatePackage(package_id: string, body: PackageUpdate = {}, options?: RequestOptions): Promise<Package> {
    return this.send("PUT", "/api/v2/packages/{package_id}", "json", { path: [package_id], body, options });
  }

  /**
   * Get a price.
   *
   * What a shipment costs with each service that can take it, cheapest first. No order is made.
   *
   * A country and a postcode are enough as an address. Works without a key too, at the price for a private customer: then send `shipper` and
   * `parcels`, because a visitor has no defaults.
   */
  getQuote(body: QuoteCreate, options?: RequestOptions): Promise<Quote> {
    return this.send("POST", "/api/v2/quotes", "json", { body, readOnly: true, options });
  }

  /**
   * Find lockers for an order.
   *
   * The lockers and parcel shops this order can use, within 10 km of each address, nearest first. Send the chosen `id`s when you pay.
   *
   * With `latitude` and `longitude` both sides are searched around that spot, for example one from `GET /addresses/search`.
   */
  listServicePoints(order: string, options?: RequestOptions, query: ListServicePointsQuery = {}): Promise<ServicePoints> {
    return this.send("GET", "/api/v2/service-points", "json", { query: { order, ...query }, options });
  }

  /**
   * Track a parcel.
   *
   * Where a shipment is, parcel by parcel. Your own order needs only its code. For any other shipment, or without a key, add the `postcode` of either address.
   */
  getTracking(code: string, query: GetTrackingQuery = {}, options?: RequestOptions): Promise<Tracking> {
    return this.send("GET", "/api/v2/tracking/{code}", "json", { path: [code], query, options });
  }

  /**
   * Delete a webhook.
   *
   * Stop sending events to an address.
   */
  deleteWebhook(url: string, options?: RequestOptions): Promise<void> {
    return this.send("DELETE", "/api/v2/webhooks", "nothing", { query: { url }, options });
  }

  /**
   * List webhooks.
   *
   * Every address that receives events, newest first.
   */
  listWebhooks(options?: RequestOptions): Promise<WebhookList> {
    return this.send("GET", "/api/v2/webhooks", "json", { options });
  }

  /**
   * Create a webhook.
   *
   * We POST an event to your address when something happens to an order. The answer holds the signing secret, shown only this once.
   *
   * - **Answer with a 2xx within 10 seconds.** Anything else is tried again, up to five more times.
   * - **Check the signature** before you trust an event. It follows [Standard Webhooks](https://www.standardwebhooks.com/), with the headers
   *   `webhook-id`, `webhook-timestamp` and `webhook-signature`. Every SDK checks it in one call.
   * - **The same event can arrive twice.** Its `webhook-id` is the same both times.
   * - **To change the events** of an address, delete its webhook and create it again.
   */
  createWebhook(body: WebhookCreate, options?: RequestOptions): Promise<WebhookWithSecret> {
    return this.send("POST", "/api/v2/webhooks", "json", { body, options });
  }
}
