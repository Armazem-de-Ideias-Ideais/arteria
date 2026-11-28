import Link from "next/link";
import { Symbol } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 pt-20 text-center">
      <Symbol className="w-14 h-14 mx-auto" />
      <h1 className="font-display font-extrabold text-[30px] mt-4">Página não encontrada</h1>
      <p className="text-muted mt-2">Esse evento pode ter sido removido. / This page doesn’t exist.</p>
      <Link href="/" className="inline-block mt-6 rounded-full bg-brandred text-paper font-bold px-5 py-3">
        Descobrir
      </Link>
    </div>
  );
}
