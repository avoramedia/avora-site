import { redirect } from "next/navigation";

// Pricing lives in the Services section on the home page now (one place to compare and book).
export default function Pricing() {
  redirect("/#services");
}
