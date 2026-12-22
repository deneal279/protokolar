import QRCode from "qrcode";
import { siteUrl } from "@/config/app";

/** QR kód pro toho, kdo web čte na počítači a chce aplikaci do telefonu. Bez veřejné adresy se nezobrazí. */
export async function InstallQr() {
  const base = siteUrl();
  if (base.includes("localhost")) return null;
  const svg = await QRCode.toString(`${base}/aplikace`, { type: "svg", margin: 0, color: { dark: "#0b1f3a", light: "#ffffff" } });
  return (
    <div className="mt-8 hidden items-center gap-5 lg:flex">
      <div className="size-32 rounded-xl bg-white p-3" role="img" aria-label="QR kód s odkazem na aplikaci" dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="max-w-52 text-primary-100">Čtete na počítači? Namiřte na kód fotoaparát telefonu.</p>
    </div>
  );
}
