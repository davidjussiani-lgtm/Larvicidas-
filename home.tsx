import { useState, useMemo } from "react";
import { loadProducers, saveProducers, getRoutes } from "@/lib/producerStore";
import type { Producer } from "@/lib/producerStore";
import { loadPhoto, savePhoto } from "@/lib/photoStore";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ManageModal from "@/components/ManageModal";
import PhotoModal from "@/components/PhotoModal";
import OfflineBanner from "@/components/OfflineBanner";
import InstallPrompt from "@/components/InstallPrompt";
import {
  Search, Map as MapIcon, Users, FilterX,
  CheckCircle2, XCircle, List, Settings,
  Download, FileText, FileDown, Camera,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { exportToPdf, exportToDoc } from "@/lib/exportUtils";

type View = "lista" | "mapa";
type DeliveryStatus = "entregue" | "nao_entregue" | null;

function statusKey(route: string, name: string) { return `delivery:${route}:${name}`; }

function loadStatus(route: string, name: string): DeliveryStatus {
  try {
    const val = localStorage.getItem(statusKey(route, name));
    if (val === "entregue" || val === "nao_entregue") return val;
  } catch {}
  return null;
}
function saveStatus(route: string, name: string, status: DeliveryStatus) {
  try {
    const key = statusKey(route, name);
    if (status === null) localStorage.removeItem(key);
    else localStorage.setItem(key, status);
  } catch {}
}

function initStatuses(list: Producer[]) {
  const init: Record<string, DeliveryStatus> = {};
  list.forEach((p) => { init[statusKey(p.route, p.name)] = loadStatus(p.route, p.name); });
  return init;
}
function initPhotos(list: Producer[]) {
  const init: Record<string, string | null> = {};
  list.forEach((p) => { init[`${p.route}:${p.name}`] = loadPhoto(p.route, p.name); });
  return init;
}

export default function Home() {
  const [view, setView] = useState<View>("lista");
  const [search, setSearch] = useState("");
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);
  const [showManage, setShowManage] = useState(false);
  const [showDownload, setShowDownload] = useState(false);
  const [photoTarget, setPhotoTarget] = useState<Producer | null>(null);

  const [producers, setProducers] = useState<Producer[]>(() => loadProducers());
  const routes = useMemo(() => getRoutes(producers), [producers]);

  const [statuses, setStatuses] = useState<Record<string, DeliveryStatus>>(() => initStatuses(loadProducers()));
  const [photos, setPhotos] = useState<Record<string, string | null>>(() => initPhotos(loadProducers()));

  const exportData = { producers, statuses, photos };

  const handleUpdateProducers = (updated: Producer[]) => {
    saveProducers(updated);
    setProducers(updated);
    setStatuses(initStatuses(updated));
    setPhotos(initPhotos(updated));
    setSelectedRoute(null);
  };

  const toggleStatus = (route: string, name: string, status: DeliveryStatus) => {
    const key = statusKey(route, name);
    const next = statuses[key] === status ? null : status;
    saveStatus(route, name, next);
    setStatuses((prev) => ({ ...prev, [key]: next }));
  };

  const handlePhotoSave = (producer: Producer, dataUrl: string | null) => {
    savePhoto(producer.route, producer.name, dataUrl);
    setPhotos((prev) => ({ ...prev, [`${producer.route}:${producer.name}`]: dataUrl }));
  };

  const totalProducers = producers.length;
  const totalRoutes = routes.length;
  const totalEntregue = Object.values(statuses).filter((s) => s === "entregue").length;
  const totalNaoEntregue = Object.values(statuses).filter((s) => s === "nao_entregue").length;

  const filteredProducers = useMemo(() => {
    return producers.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.route.toLowerCase().includes(search.toLowerCase());
      const matchesRoute = selectedRoute ? p.route === selectedRoute : true;
      return matchesSearch && matchesRoute;
    });
  }, [search, selectedRoute, producers]);

  const groupedProducers = useMemo(() => {
    const groups = filteredProducers.reduce((acc, producer) => {
      if (!acc[producer.route]) acc[producer.route] = [];
      acc[producer.route].push(producer);
      return acc;
    }, {} as Record<string, Producer[]>);
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredProducers]);

  return (
    <div className="min-h-[100dvh] w-full bg-background flex flex-col font-sans">

      {/* Header */}
      <header className="bg-primary text-primary-foreground py-6 px-4 md:px-8 shadow-sm">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Larvicida — Produtores</h1>
              <p className="text-primary-foreground/80 mt-1">Gestao de campo e roteirizacao</p>
              {/* View toggle */}
              <div className="flex gap-1 mt-3 bg-primary-foreground/10 p-1 rounded-lg w-fit">
                <button
                  onClick={() => setView("lista")}
                  data-testid="btn-view-lista"
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-semibold transition-all",
                    view === "lista"
                      ? "bg-primary-foreground text-primary shadow-sm"
                      : "text-primary-foreground/70 hover:text-primary-foreground"
                  )}
                >
                  <List className="h-4 w-4" /> Lista
                </button>
                <button
                  onClick={() => setView("mapa")}
                  data-testid="btn-view-mapa"
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-semibold transition-all",
                    view === "mapa"
                      ? "bg-primary-foreground text-primary shadow-sm"
                      : "text-primary-foreground/70 hover:text-primary-foreground"
                  )}
                >
                  <MapIcon className="h-4 w-4" /> Mapa
                </button>
              </div>
            </div>

            <div className="flex flex-col items-end gap-3">
              {/* Action buttons */}
              <div className="flex items-center gap-2">
                {/* Download dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowDownload((v) => !v)}
                    data-testid="btn-download"
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-foreground/15 hover:bg-primary-foreground/25 text-primary-foreground text-sm font-semibold transition-all border border-primary-foreground/20"
                  >
                    <Download className="h-4 w-4" />
                    Baixar
                  </button>
                  {showDownload && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setShowDownload(false)}
                      />
                      <div className="absolute right-0 top-full mt-2 z-40 w-52 bg-card border border-border rounded-xl shadow-xl overflow-hidden">
                        <div className="px-3 py-2 border-b border-border">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Exportar lista</p>
                        </div>
                        <button
                          onClick={() => { exportToPdf(exportData); setShowDownload(false); }}
                          data-testid="btn-download-pdf"
                          className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-foreground hover:bg-red-50 hover:text-red-700 transition-colors"
                        >
                          <FileText className="h-4 w-4 text-red-500 flex-shrink-0" />
                          <div className="text-left">
                            <p className="font-semibold">Baixar PDF</p>
                            <p className="text-xs text-muted-foreground">Impressao / A4</p>
                          </div>
                        </button>
                        <button
                          onClick={() => { exportToDoc(exportData); setShowDownload(false); }}
                          data-testid="btn-download-doc"
                          className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-foreground hover:bg-blue-50 hover:text-blue-700 transition-colors border-t border-border/50"
                        >
                          <FileDown className="h-4 w-4 text-blue-500 flex-shrink-0" />
                          <div className="text-left">
                            <p className="font-semibold">Baixar DOC</p>
                            <p className="text-xs text-muted-foreground">Microsoft Word</p>
                          </div>
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Manage button */}
                <button
                  onClick={() => setShowManage(true)}
                  data-testid="btn-manage"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-foreground/15 hover:bg-primary-foreground/25 text-primary-foreground text-sm font-semibold transition-all border border-primary-foreground/20"
                >
                  <Settings className="h-4 w-4" />
                  Gerenciar Lista
                </button>
              </div>

              {/* Stats */}
              <div className="flex flex-wrap gap-3">
                <div className="bg-primary-foreground/10 px-4 py-2 rounded-lg flex items-center gap-3" data-testid="summary-producers">
                  <Users className="h-5 w-5 text-primary-foreground/70" />
                  <div>
                    <p className="text-xs text-primary-foreground/70 font-medium uppercase tracking-wider">Produtores</p>
                    <p className="text-xl font-semibold leading-none">{totalProducers}</p>
                  </div>
                </div>
                <div className="bg-primary-foreground/10 px-4 py-2 rounded-lg flex items-center gap-3" data-testid="summary-routes">
                  <MapIcon className="h-5 w-5 text-primary-foreground/70" />
                  <div>
                    <p className="text-xs text-primary-foreground/70 font-medium uppercase tracking-wider">Rotas</p>
                    <p className="text-xl font-semibold leading-none">{totalRoutes}</p>
                  </div>
                </div>
                <div className="bg-green-700/60 px-4 py-2 rounded-lg flex items-center gap-3" data-testid="summary-entregue">
                  <CheckCircle2 className="h-5 w-5 text-green-200" />
                  <div>
                    <p className="text-xs text-green-200 font-medium uppercase tracking-wider">Entregue</p>
                    <p className="text-xl font-semibold leading-none">{totalEntregue}</p>
                  </div>
                </div>
                <div className="bg-red-700/40 px-4 py-2 rounded-lg flex items-center gap-3" data-testid="summary-nao-entregue">
                  <XCircle className="h-5 w-5 text-red-200" />
                  <div>
                    <p className="text-xs text-red-200 font-medium uppercase tracking-wider">Nao Entregue</p>
                    <p className="text-xl font-semibold leading-none">{totalNaoEntregue}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Map View */}
      {view === "mapa" && (
        <div className="flex-1 w-full" data-testid="view-mapa">
          <iframe
            src="https://www.google.com/maps/d/embed?mid=1yiG2ygwUOYI9sT_4bdHn-MM5dxUNrz4"
            title="Mapa de Produtores — Larvicida"
            className="w-full"
            style={{ height: "calc(100vh - 180px)", border: "none" }}
            allowFullScreen
            loading="lazy"
          />
        </div>
      )}

      {/* List View */}
      {view === "lista" && (
        <main className="flex-1 max-w-6xl w-full mx-auto p-4 md:p-8 flex flex-col md:flex-row gap-8">

          {/* Sidebar */}
          <aside className="md:w-56 flex-shrink-0 space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground/80 uppercase tracking-wide">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Nome ou rota..."
                  className="pl-9 bg-card border-border/50 shadow-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  data-testid="input-search"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground/80 uppercase tracking-wide">Filtro de Rotas</label>
                {selectedRoute && (
                  <button
                    onClick={() => setSelectedRoute(null)}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                    data-testid="button-clear-route"
                  >
                    <FilterX className="h-3 w-3" /> Limpar
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <Button
                  variant={selectedRoute === null ? "default" : "ghost"}
                  className={cn("justify-start text-left h-auto py-2.5 transition-all",
                    selectedRoute === null ? "font-semibold shadow-sm" : "text-muted-foreground hover:text-foreground")}
                  onClick={() => setSelectedRoute(null)}
                  data-testid="button-route-all"
                >
                  Todas as Rotas
                </Button>
                {routes.map((route) => (
                  <Button
                    key={route}
                    variant={selectedRoute === route ? "default" : "ghost"}
                    className={cn("justify-start text-left h-auto py-2.5 transition-all",
                      selectedRoute === route ? "font-semibold shadow-sm" : "text-muted-foreground hover:text-foreground")}
                    onClick={() => setSelectedRoute(route)}
                    data-testid={`button-route-${route}`}
                  >
                    <span className="truncate">{route}</span>
                  </Button>
                ))}
              </div>
            </div>
          </aside>

          {/* List */}
          <section className="flex-1 space-y-8 min-w-0">
            {/* Column header */}
            <div className="hidden sm:grid grid-cols-[2.5rem_1fr_6rem_6rem] gap-x-2 items-center px-4 pb-1">
              <div />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pl-3">Produtor</p>
              <p className="text-xs font-semibold text-green-700 uppercase tracking-wider text-center">Entregue</p>
              <p className="text-xs font-semibold text-red-600 uppercase tracking-wider text-center">Nao Entregue</p>
            </div>

            {groupedProducers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground bg-card rounded-xl border border-dashed shadow-sm">
                <Users className="h-12 w-12 mb-4 opacity-20" />
                <p className="text-lg font-medium text-foreground">Nenhum produtor encontrado</p>
                <p className="text-sm mt-1">Tente ajustar a busca ou filtro de rotas.</p>
              </div>
            ) : (
              groupedProducers.map(([route, routeProducers]) => (
                <div key={route} className="space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both">
                  <div className="flex items-center gap-3 pb-2 border-b border-border/60">
                    <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                      <MapIcon className="h-5 w-5 text-primary" />
                      {route}
                    </h2>
                    <Badge variant="secondary" className="bg-primary/10 text-primary font-bold">
                      {routeProducers.length}
                    </Badge>
                  </div>

                  <div className="grid gap-2">
                    {routeProducers.map((producer, index) => {
                      const sKey = statusKey(producer.route, producer.name);
                      const status = statuses[sKey];
                      const photo = photos[`${producer.route}:${producer.name}`] ?? null;
                      return (
                        <div
                          key={`${producer.route}-${producer.name}-${index}`}
                          className={cn(
                            "group grid grid-cols-[2.5rem_1fr_6rem_6rem] gap-x-2 items-center px-3 py-2.5 bg-card rounded-lg border shadow-sm transition-all",
                            status === "entregue" && "border-green-400/60 bg-green-50/50",
                            status === "nao_entregue" && "border-red-400/60 bg-red-50/50",
                            !status && "border-border/40 hover:shadow-md hover:border-primary/20"
                          )}
                          data-testid={`card-producer-${producer.route}-${index}`}
                        >
                          {/* Photo button */}
                          <button
                            onClick={() => setPhotoTarget(producer)}
                            title="Adicionar/ver foto"
                            className={cn(
                              "w-9 h-9 rounded-full overflow-hidden flex items-center justify-center border-2 transition-all flex-shrink-0",
                              photo
                                ? "border-primary/40 hover:border-primary"
                                : "border-dashed border-border hover:border-primary/50 bg-muted/40"
                            )}
                          >
                            {photo
                              ? <img src={photo} alt="foto" className="w-full h-full object-cover" />
                              : <Camera className="h-4 w-4 text-muted-foreground/50" />
                            }
                          </button>

                          {/* Name */}
                          <div className="min-w-0 flex items-center border-l border-border/40 pl-2">
                            <p className="font-medium text-foreground truncate uppercase text-sm">
                              {producer.name}
                            </p>
                          </div>

                          {/* Entregue */}
                          <div className="flex justify-center">
                            <button
                              onClick={() => toggleStatus(producer.route, producer.name, "entregue")}
                              data-testid={`btn-entregue-${producer.route}-${index}`}
                              className={cn(
                                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all border",
                                status === "entregue"
                                  ? "bg-green-600 text-white border-green-700 shadow-sm"
                                  : "bg-transparent text-green-700 border-green-300 hover:bg-green-100"
                              )}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Entregue</span>
                            </button>
                          </div>

                          {/* Nao Entregue */}
                          <div className="flex justify-center">
                            <button
                              onClick={() => toggleStatus(producer.route, producer.name, "nao_entregue")}
                              data-testid={`btn-nao-entregue-${producer.route}-${index}`}
                              className={cn(
                                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all border",
                                status === "nao_entregue"
                                  ? "bg-red-600 text-white border-red-700 shadow-sm"
                                  : "bg-transparent text-red-600 border-red-300 hover:bg-red-100"
                              )}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Nao Entregue</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </section>
        </main>
      )}

      {/* Manage Modal */}
      {showManage && (
        <ManageModal
          producers={producers}
          onUpdate={handleUpdateProducers}
          onClose={() => setShowManage(false)}
        />
      )}

      {/* Photo Modal */}
      {photoTarget && (
        <PhotoModal
          producerName={photoTarget.name}
          currentPhoto={photos[`${photoTarget.route}:${photoTarget.name}`] ?? null}
          onSave={(dataUrl) => handlePhotoSave(photoTarget, dataUrl)}
          onClose={() => setPhotoTarget(null)}
        />
      )}

      {/* Offline & Install */}
      <OfflineBanner />
      <InstallPrompt />
    </div>
  );
}
