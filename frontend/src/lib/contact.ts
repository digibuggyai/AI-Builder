import { cookies } from "next/headers";
import { CONTACT_COOKIE, parseContact } from "./leads";

export async function readContact() {
  return parseContact((await cookies()).get(CONTACT_COOKIE)?.value);
}
