import { redirect } from "next/navigation";

export default function ClimaDengueRedirect() {
  redirect("/clima?aba=serie");
}
