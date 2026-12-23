import { redirect } from "next/navigation";

// Layout /ruangan mengalihkan tamu ke /login.
export default function HomePage() {
  redirect("/ruangan");
}
