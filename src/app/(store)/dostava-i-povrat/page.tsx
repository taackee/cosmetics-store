import { ContentPage, pageMetadata } from "@/lib/pages";

export const generateMetadata = () => pageMetadata("dostava-i-povrat");
export default function Page() {
  return <ContentPage slug="dostava-i-povrat" eyebrow="Pomoć" />;
}
