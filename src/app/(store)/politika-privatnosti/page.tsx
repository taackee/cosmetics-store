import { ContentPage, pageMetadata } from "@/lib/pages";

export const generateMetadata = () => pageMetadata("politika-privatnosti");
export default function Page() {
  return <ContentPage slug="politika-privatnosti" eyebrow="Pravne informacije" />;
}
