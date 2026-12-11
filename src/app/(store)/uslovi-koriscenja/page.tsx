import { ContentPage, pageMetadata } from "@/lib/pages";

export const generateMetadata = () => pageMetadata("uslovi-koriscenja");
export default function Page() {
  return <ContentPage slug="uslovi-koriscenja" eyebrow="Pravne informacije" />;
}
