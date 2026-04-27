import type { Producer } from "@/lib/producerStore";
import { getRoutes } from "@/lib/producerStore";

type DeliveryStatus = "entregue" | "nao_entregue" | null;

interface ExportData {
  producers: Producer[];
  statuses: Record<string, DeliveryStatus>;
  photos: Record<string, string | null>;
}

function statusKey(route: string, name: string) { return `delivery:${route}:${name}`; }

function statusLabel(status: DeliveryStatus): string {
  if (status === "entregue") return "Entregue";
  if (status === "nao_entregue") return "Nao Entregue";
  return "—";
}

function buildTableRows(producers: Producer[], statuses: Record<string, DeliveryStatus>, photos: Record<string, string | null>, route: string) {
  return producers
    .filter((p) => p.route === route)
    .map((p, i) => {
      const st = statuses[statusKey(p.route, p.name)] ?? null;
      const photo = photos[`${p.route}:${p.name}`] ?? null;
      const statusColor =
        st === "entregue" ? "#166534" :
        st === "nao_entregue" ? "#991b1b" :
        "#6b7280";
      const photoCell = photo
        ? `<img src="${photo}" style="width:48px;height:48px;object-fit:cover;border-radius:50%;display:block;margin:0 auto;border:2px solid #d1fae5" alt="foto" />`
        : `<div style="width:40px;height:40px;border-radius:50%;background:#f3f4f6;border:2px dashed #d1d5db;margin:0 auto"></div>`;
      return `
        <tr style="background:${i % 2 === 0 ? "#f9fafb" : "#ffffff"}">
          <td style="padding:6px 8px;text-align:center;width:56px">${photoCell}</td>
          <td style="padding:6px 10px;font-size:13px;font-weight:500;text-transform:uppercase">${p.name}</td>
          <td style="padding:6px 10px;text-align:center;font-size:12px;font-weight:600;color:${statusColor}">${statusLabel(st)}</td>
        </tr>`;
    })
    .join("");
}

function buildHtml({ producers, statuses, photos }: ExportData, forPrint: boolean): string {
  const routes = getRoutes(producers);
  const date = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const totalEntregue = Object.values(statuses).filter((s) => s === "entregue").length;
  const totalNao = Object.values(statuses).filter((s) => s === "nao_entregue").length;
  const totalFotos = Object.values(photos).filter(Boolean).length;

  const sections = routes.map((route) => {
    const count = producers.filter((p) => p.route === route).length;
    return `
      <div style="margin-bottom:28px;page-break-inside:avoid">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;border-bottom:2px solid #15803d;padding-bottom:6px">
          <span style="font-size:15px;font-weight:700;color:#14532d">${route}</span>
          <span style="font-size:12px;color:#15803d;background:#dcfce7;padding:2px 8px;border-radius:999px;font-weight:600">${count} produtores</span>
        </div>
        <table style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif">
          <thead>
            <tr style="background:#15803d;color:#ffffff">
              <th style="padding:7px 8px;text-align:center;font-size:11px;width:56px">Foto</th>
              <th style="padding:7px 10px;text-align:left;font-size:11px">Produtor</th>
              <th style="padding:7px 10px;text-align:center;font-size:11px;width:110px">Status</th>
            </tr>
          </thead>
          <tbody>
            ${buildTableRows(producers, statuses, photos, route)}
          </tbody>
        </table>
      </div>`;
  }).join("");

  const printCss = forPrint ? `
    @media print {
      body { margin: 0; }
      .no-print { display: none !important; }
      @page { margin: 18mm 15mm; size: A4; }
    }
    @media screen {
      body { background: #f3f4f6; }
      .page { max-width: 800px; margin: 24px auto; background: #fff; padding: 32px; box-shadow: 0 2px 16px rgba(0,0,0,.12); border-radius: 8px; }
    }` : "";

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Larvicida — Produtores</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111827; font-size: 13px; }
    ${printCss}
  </style>
</head>
<body>
<div class="page">
  <div style="background:#14532d;color:#ffffff;padding:20px 24px;border-radius:8px;margin-bottom:20px">
    <div style="font-size:22px;font-weight:700;letter-spacing:-0.3px">Larvicida — Produtores</div>
    <div style="font-size:12px;opacity:.8;margin-top:4px">Gestao de campo e roteirizacao &nbsp;·&nbsp; Emitido em ${date}</div>
    <div style="display:flex;gap:16px;margin-top:14px;flex-wrap:wrap">
      <div style="background:rgba(255,255,255,.15);padding:8px 14px;border-radius:6px">
        <div style="font-size:10px;opacity:.75;text-transform:uppercase;letter-spacing:.5px">Produtores</div>
        <div style="font-size:18px;font-weight:700">${producers.length}</div>
      </div>
      <div style="background:rgba(255,255,255,.15);padding:8px 14px;border-radius:6px">
        <div style="font-size:10px;opacity:.75;text-transform:uppercase;letter-spacing:.5px">Rotas</div>
        <div style="font-size:18px;font-weight:700">${routes.length}</div>
      </div>
      <div style="background:rgba(22,101,52,.7);padding:8px 14px;border-radius:6px">
        <div style="font-size:10px;opacity:.75;text-transform:uppercase;letter-spacing:.5px">Entregue</div>
        <div style="font-size:18px;font-weight:700">${totalEntregue}</div>
      </div>
      <div style="background:rgba(153,27,27,.5);padding:8px 14px;border-radius:6px">
        <div style="font-size:10px;opacity:.75;text-transform:uppercase;letter-spacing:.5px">Nao Entregue</div>
        <div style="font-size:18px;font-weight:700">${totalNao}</div>
      </div>
      <div style="background:rgba(255,255,255,.15);padding:8px 14px;border-radius:6px">
        <div style="font-size:10px;opacity:.75;text-transform:uppercase;letter-spacing:.5px">Com Foto</div>
        <div style="font-size:18px;font-weight:700">${totalFotos}</div>
      </div>
    </div>
  </div>
  ${sections}
</div>
${forPrint ? `<div class="no-print" style="text-align:center;padding:16px"><button onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:10px 24px;border-radius:6px;font-size:14px;font-weight:600;cursor:pointer">Imprimir / Salvar PDF</button></div>` : ""}
</body>
</html>`;
}

export function exportToPdf(data: ExportData): void {
  const html = buildHtml(data, true);
  const win = window.open("", "_blank");
  if (!win) { alert("Permita popups para exportar o PDF."); return; }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.onload = () => win.print();
}

export function exportToDoc(data: ExportData): void {
  const html = buildHtml(data, false);
  const blob = new Blob(
    ["\ufeff", html],
    { type: "application/vnd.ms-word;charset=utf-8" }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `larvicida-produtores-${new Date().toISOString().slice(0, 10)}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
