import type { Metadata } from "next";
import RotinaApp from "@/components/RotinaApp";

export const metadata: Metadata = {
  title: "Ativar no celular • Rotina Divertida",
  robots: { index: false, follow: false },
};

export default function ActivatePage() {
  return <RotinaApp activating />;
}
