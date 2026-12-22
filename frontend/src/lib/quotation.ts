export const QUOTE_TERMS = {
  delivery: [
    "Windows 10 / Windows 11 Professional x64 (official trial version) will be installed.",
    "All necessary hardware drivers will be installed.",
    "Complete system functionality will be tested and verified.",
    "Every PC undergoes a 24–48 hour stress test to ensure performance, thermal stability and build quality.",
    "Dispatch within 48 hours after order confirmation, subject to component availability.",
    "Dispatch is initiated only after full payment is received.",
    "Shipping charges are extra, as applicable.",
    "Optional home delivery available only in Delhi NCR.",
    "In case of part unavailability, equivalent alternatives will be provided only after mutual approval.",
  ],
  warranty: [
    "Warranty coverage: motherboard, graphics card, cabinet, PSU, processor, SSD and other components are covered under at least a 3-year warranty, while RAM comes with a 10-year or lifetime warranty.",
    "All components are 100% brand new, sourced from authorised brand distributors.",
    "Brand-wise warranties apply as per manufacturer policy (typically 3–5 years).",
    "Components are opened in front of you, either in store or via a Live Build video call.",
    "Warranty claims can be raised directly at the nearest authorised service centre.",
    "We also assist with warranty coordination to ensure a smooth after-sales experience.",
    "Products under warranty will be repaired or replaced as per manufacturer/supplier policy.",
    "Original invoices and warranty documents will be provided for all components.",
  ],
  exclusions: [
    "Damage caused by impacts, liquids, fire, rain, lightning, or natural/man-made disasters.",
    "Damage due to misuse, abuse, or mishandling.",
    "Unauthorised system modifications or use of local/unbranded peripherals.",
    "Damage due to voltage fluctuations, power surges, direct wall plugging without UPS, or inadequate earthing.",
    "Such cases are treated as Customer-Induced Damage and are not covered under standard warranty.",
    "Damage or malfunction arising from the installation or use of pirated, cracked, unlicensed, or unauthorised software, including operating systems, drivers, or applications. Such cases will be treated as Customer-Induced Damage and are not covered under standard warranty.",
  ],
  addOns: [
    "Free Live PC Build Experience (on request).",
    "Free Timelapse Build Video (subject to availability).",
    "Free Online Tech Support from expert technicians.",
  ],
  payment: [
    "10% of the quotation value to be paid as a booking amount.",
    "Remaining 90% payment must be completed before dispatch.",
    "Paying the 10% booking amount locks your PC price at current rates.",
    "Booking is valid for 15 days only.",
    "After 30 days, prices will be revised as per current market rates.",
    "Prices include 18% GST.",
    "Accepted modes: NEFT / RTGS / IMPS / UPI.",
    "Credit/debit card payments will attract an additional 2.5% surcharge.",
    "Bajaj EMI is not available, as Bajaj does not support EMI on custom PC components.",
    "Once a Purchase Order (PO) is received, the order cannot be cancelled.",
    "Any cancellation after confirmation will attract a 15% cancellation fee on the total order value.",
    "Quotation prices are valid for 24 hours only.",
    "Prices may vary due to currency fluctuations (USD/INR), component price changes, or customs duty revisions.",
  ],
};

export const BANK = [
  ["Company name", "Digibuggy Global Technologies LLP"],
  ["Bank name", "Kotak Mahindra Bank"],
  ["Branch", "Nehru Place Branch"],
  ["Account number", "9949634840"],
  ["Account type", "Current"],
  ["IFSC code", "KKBK0000201"],
  ["GST number", "07AAWFD4871C1Z6"],
  ["UPI ID", "0790201A0178379.bqr@kotak"],
] as const;

export const QUOTE_VALID_HOURS = 24;

export function quotationId(now: Date) {
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const ymd = ist.toISOString().slice(2, 10).replaceAll("-", "");
  const tail = crypto.randomUUID().replaceAll("-", "").slice(0, 4).toUpperCase();
  return `DGB-${ymd}-${tail}`;
}

export const istDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
export const istDateTime = (d: Date) =>
  d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
