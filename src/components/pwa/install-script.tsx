/** Zachytí nabídku instalace co nejdřív (viz use-install.ts). */
const CODE = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installEvent=e;window.dispatchEvent(new Event("installchange"))});window.addEventListener("appinstalled",function(){window.__installEvent=null;window.dispatchEvent(new Event("installchange"))});`;

export function InstallScript() {
  return <script dangerouslySetInnerHTML={{ __html: CODE }} />;
}
