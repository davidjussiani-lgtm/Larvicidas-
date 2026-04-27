import { useState, useRef } from "react";
import { X, Upload, FilePlus, Pencil, Trash2, Plus, Save, AlertCircle, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { parseKml, getRoutes } from "@/lib/producerStore";
import type { Producer } from "@/lib/producerStore";

type Tab = "kml" | "manual";

interface Props {
  producers: Producer[];
  onUpdate: (producers: Producer[]) => void;
  onClose: () => void;
}

export default function ManageModal({ producers, onUpdate, onClose }: Props) {
  const [tab, setTab] = useState<Tab>("kml");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-2xl bg-card rounded-2xl shadow-2xl border border-border overflow-hidden flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-primary/5">
          <h2 className="text-lg font-bold text-foreground">Gerenciar Lista de Produtores</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted transition-colors" data-testid="btn-manage-close">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border">
          <button
            onClick={() => setTab("kml")}
            data-testid="tab-kml"
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-all border-b-2",
              tab === "kml"
                ? "border-primary text-primary bg-primary/5"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
            )}
          >
            <Upload className="h-4 w-4" />
            Atualizar via KML
          </button>
          <button
            onClick={() => setTab("manual")}
            data-testid="tab-manual"
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-all border-b-2",
              tab === "manual"
                ? "border-primary text-primary bg-primary/5"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
            )}
          >
            <Pencil className="h-4 w-4" />
            Editar Manualmente
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {tab === "kml" ? (
            <KmlTab producers={producers} onUpdate={onUpdate} onClose={onClose} />
          ) : (
            <ManualTab producers={producers} onUpdate={onUpdate} onClose={onClose} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── KML Tab ─── */
function KmlTab({ producers, onUpdate, onClose }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<Producer[] | null>(null);

  const handleFile = (file: File) => {
    if (!file.name.endsWith(".kml") && !file.name.endsWith(".xml")) {
      setStatus("error");
      setMessage("Selecione um arquivo .kml valido.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const parsed = parseKml(text);
      if (!parsed) {
        setStatus("error");
        setMessage("Nao foi possivel ler o arquivo KML. Verifique se ele e valido.");
        setPreview(null);
        return;
      }
      setStatus("success");
      setMessage(`${parsed.length} produtores encontrados em ${getRoutes(parsed).length} rotas.`);
      setPreview(parsed);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleConfirm = () => {
    if (!preview) return;
    onUpdate(preview);
    onClose();
  };

  return (
    <div className="p-6 space-y-5">
      <p className="text-sm text-muted-foreground">
        Faca o upload de um novo arquivo KML exportado do Google My Maps para substituir a lista atual de produtores.
      </p>

      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => fileRef.current?.click()}
        className="border-2 border-dashed border-border rounded-xl p-10 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all"
        data-testid="kml-dropzone"
      >
        <Upload className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
        <p className="text-sm font-semibold text-foreground">Arraste o arquivo KML aqui</p>
        <p className="text-xs text-muted-foreground mt-1">ou clique para selecionar</p>
        <input
          ref={fileRef}
          type="file"
          accept=".kml,.xml"
          className="hidden"
          data-testid="kml-file-input"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />
      </div>

      {/* Feedback */}
      {status !== "idle" && (
        <div className={cn(
          "flex items-start gap-3 rounded-lg px-4 py-3 text-sm",
          status === "success" ? "bg-green-50 text-green-800 border border-green-200" : "bg-red-50 text-red-800 border border-red-200"
        )}>
          {status === "success"
            ? <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" />
            : <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />}
          <span>{message}</span>
        </div>
      )}

      {/* Preview summary by route */}
      {preview && (
        <div className="border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-2 bg-muted/50 border-b border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pre-visualizacao</p>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-border/50">
            {getRoutes(preview).map((route) => {
              const count = preview.filter((p) => p.route === route).length;
              return (
                <div key={route} className="flex items-center justify-between px-4 py-2 text-sm">
                  <span className="font-medium text-foreground">{route}</span>
                  <span className="text-muted-foreground">{count} produtores</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 justify-end pt-2">
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted transition-colors"
        >
          Cancelar
        </button>
        <button
          onClick={handleConfirm}
          disabled={!preview}
          data-testid="btn-confirm-kml"
          className={cn(
            "px-5 py-2 rounded-lg text-sm font-semibold transition-all",
            preview
              ? "bg-primary text-primary-foreground hover:opacity-90 shadow-sm"
              : "bg-muted text-muted-foreground cursor-not-allowed"
          )}
        >
          Confirmar e Atualizar Lista
        </button>
      </div>
    </div>
  );
}

/* ─── Manual Tab ─── */
function ManualTab({ producers, onUpdate, onClose }: Props) {
  const [list, setList] = useState<Producer[]>([...producers]);
  const [newName, setNewName] = useState("");
  const [newRoute, setNewRoute] = useState("");
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editRoute, setEditRoute] = useState("");
  const [expandedRoutes, setExpandedRoutes] = useState<Set<string>>(new Set(getRoutes(producers)));

  const existingRoutes = getRoutes(list);

  const toggleRoute = (route: string) => {
    setExpandedRoutes((prev) => {
      const next = new Set(prev);
      if (next.has(route)) next.delete(route);
      else next.add(route);
      return next;
    });
  };

  const addProducer = () => {
    const name = newName.trim();
    const route = newRoute.trim();
    if (!name || !route) return;
    const updated = [...list, { route, name }];
    setList(updated);
    setNewName("");
    setNewRoute("");
    setExpandedRoutes((prev) => new Set([...prev, route]));
  };

  const removeProducer = (idx: number) => {
    setList((prev) => prev.filter((_, i) => i !== idx));
    if (editingIdx === idx) setEditingIdx(null);
  };

  const startEdit = (idx: number) => {
    setEditingIdx(idx);
    setEditName(list[idx].name);
    setEditRoute(list[idx].route);
  };

  const saveEdit = () => {
    if (editingIdx === null) return;
    const name = editName.trim();
    const route = editRoute.trim();
    if (!name || !route) return;
    setList((prev) => prev.map((p, i) => i === editingIdx ? { name, route } : p));
    setEditingIdx(null);
  };

  const handleSave = () => {
    onUpdate(list);
    onClose();
  };

  const grouped = existingRoutes.map((route) => ({
    route,
    items: list.map((p, idx) => ({ ...p, idx })).filter((p) => p.route === route),
  }));

  return (
    <div className="p-6 space-y-5">
      {/* Add new */}
      <div className="border border-border rounded-xl p-4 space-y-3 bg-muted/30">
        <p className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Plus className="h-4 w-4 text-primary" /> Adicionar Produtor
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome do produtor"
            data-testid="input-new-name"
            className="flex-1 text-sm border border-border rounded-lg px-3 py-2 bg-background outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            onKeyDown={(e) => { if (e.key === "Enter") addProducer(); }}
          />
          <input
            type="text"
            value={newRoute}
            onChange={(e) => setNewRoute(e.target.value)}
            placeholder="Rota"
            list="route-options"
            data-testid="input-new-route"
            className="w-40 text-sm border border-border rounded-lg px-3 py-2 bg-background outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            onKeyDown={(e) => { if (e.key === "Enter") addProducer(); }}
          />
          <datalist id="route-options">
            {existingRoutes.map((r) => <option key={r} value={r} />)}
          </datalist>
          <button
            onClick={addProducer}
            disabled={!newName.trim() || !newRoute.trim()}
            data-testid="btn-add-producer"
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all",
              newName.trim() && newRoute.trim()
                ? "bg-primary text-primary-foreground hover:opacity-90"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            )}
          >
            <Plus className="h-4 w-4" /> Adicionar
          </button>
        </div>
      </div>

      {/* Producer list grouped by route */}
      <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
        {grouped.map(({ route, items }) => (
          <div key={route} className="border border-border rounded-xl overflow-hidden">
            <button
              onClick={() => toggleRoute(route)}
              className="w-full flex items-center justify-between px-4 py-3 bg-muted/40 hover:bg-muted/70 transition-colors"
              data-testid={`toggle-route-${route}`}
            >
              <span className="font-semibold text-sm text-foreground">{route}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{items.length} produtores</span>
                {expandedRoutes.has(route) ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
              </div>
            </button>

            {expandedRoutes.has(route) && (
              <div className="divide-y divide-border/50">
                {items.map(({ idx, name }) => (
                  <div key={idx} className="px-4 py-2">
                    {editingIdx === idx ? (
                      <div className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          data-testid={`input-edit-name-${idx}`}
                          className="flex-1 text-sm border border-primary rounded-lg px-2 py-1.5 bg-background outline-none focus:ring-2 focus:ring-primary/30"
                          onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); }}
                          autoFocus
                        />
                        <input
                          type="text"
                          value={editRoute}
                          onChange={(e) => setEditRoute(e.target.value)}
                          list="route-options"
                          data-testid={`input-edit-route-${idx}`}
                          className="w-36 text-sm border border-primary rounded-lg px-2 py-1.5 bg-background outline-none focus:ring-2 focus:ring-primary/30"
                          onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); }}
                        />
                        <button onClick={saveEdit} className="p-1.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-all" data-testid={`btn-save-edit-${idx}`}>
                          <Save className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => setEditingIdx(null)} className="p-1.5 rounded-md border border-border hover:bg-muted transition-all">
                          <X className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <p className="flex-1 text-sm text-foreground uppercase font-medium">{name}</p>
                        <button onClick={() => startEdit(idx)} className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all" data-testid={`btn-edit-${idx}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => removeProducer(idx)} className="p-1.5 rounded-md text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-all" data-testid={`btn-delete-${idx}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <p className="text-xs text-muted-foreground">{list.length} produtores no total</p>
        <div className="flex gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted transition-colors">
            Cancelar
          </button>
          <button
            onClick={handleSave}
            data-testid="btn-save-manual"
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 shadow-sm transition-all"
          >
            <Save className="h-4 w-4" /> Salvar Alteracoes
          </button>
        </div>
      </div>
    </div>
  );
}
