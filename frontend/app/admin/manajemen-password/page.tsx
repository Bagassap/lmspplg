import { redirect } from "next/navigation";

export default function ManajemenPasswordPage() {
  redirect("/admin/data-siswa?tab=password");
}
