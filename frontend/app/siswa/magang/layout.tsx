import { KategoriPklLayout } from "@/components/magang/KategoriPklLayout";

export default function SiswaMagangLayout({ children }: { children: React.ReactNode }) {
  return <KategoriPklLayout role="siswa">{children}</KategoriPklLayout>;
}
