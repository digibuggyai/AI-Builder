import { BANK } from "./quotation";

const bank = new Map<string, string>(BANK);

export const UPI = { id: bank.get("UPI ID")!, payee: bank.get("Company Name")! };

export function upiPayLink(rupees: number, note: string) {
  const fields = {
    ver: "01",
    mode: "02",
    orgId: "00079",
    tr: "2528843A",
    tn: note,
    pa: UPI.id,
    pn: UPI.payee,
    mc: "5045",
    am: rupees.toFixed(2),
    cu: "INR",
    mid: "0790201A0178379",
    mtid: "2528843A",
    qrMedium: "04",
  };
  return `upi://pay?${Object.entries(fields)
    .map(([k, v]) => `${k}=${k === "pa" ? v : encodeURIComponent(v)}`)
    .join("&")}`;
}

export const cleanUtr = (v: string) => {
  const digits = v.replace(/\D/g, "");
  return digits.length === 12 && !/^(\d)\1{11}$/.test(digits) && digits !== "123456789012" ? digits : null;
};
