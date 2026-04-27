import { defaultProducers } from "@/data/producers";
import type { Producer } from "@/data/producers";

export type { Producer };

const STORE_KEY = "larvicida:producers";

export function loadProducers(): Producer[] {
  try {
    const stored = localStorage.getItem(STORE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Producer[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return defaultProducers;
}

export function saveProducers(producers: Producer[]): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(producers));
  } catch {}
}

export function resetProducers(): void {
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {}
}

export function getRoutes(producers: Producer[]): string[] {
  return [...new Set(producers.map((p) => p.route))];
}

export function parseKml(kmlText: string): Producer[] | null {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(kmlText, "text/xml");

    const parseError = doc.querySelector("parsererror");
    if (parseError) return null;

    const results: Producer[] = [];
    const folders = doc.querySelectorAll("Folder");

    folders.forEach((folder) => {
      const nameEls = folder.childNodes;
      let folderName = "Sem Rota";
      for (const node of nameEls) {
        if (node.nodeName === "name" && node.textContent) {
          folderName = node.textContent.trim();
          break;
        }
      }

      const placemarks = folder.querySelectorAll("Placemark");
      placemarks.forEach((pm) => {
        const pmName = pm.querySelector("name")?.textContent?.trim();
        if (pmName) {
          results.push({ route: folderName, name: pmName });
        }
      });
    });

    return results.length > 0 ? results : null;
  } catch {
    return null;
  }
}
