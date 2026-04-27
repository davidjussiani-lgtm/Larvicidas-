import { useRef, useState } from "react";
import { X, Camera, ImagePlus, Trash2, Check, AlertCircle } from "lucide-react";
import { resizeImage } from "@/lib/photoStore";
import { cn } from "@/lib/utils";

interface Props {
  producerName: string;
  currentPhoto: string | null;
  onSave: (dataUrl: string | null) => void;
  onClose: () => void;
}

export default function PhotoModal({ producerName, currentPhoto, onSave, onClose }: Props) {
  const [preview, setPreview] = useState<string | null>(currentPhoto);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) { setError("Selecione uma imagem valida."); return; }
    setError("");
    setLoading(true);
    try {
      const resized = await resizeImage(file);
      setPreview(resized);
    } catch {
      setError("Nao foi possivel processar a imagem.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    onSave(preview);
    onClose();
  };

  const handleDelete = () => {
    setPreview(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-sm bg-card rounded-2xl shadow-2xl border border-border overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-primary/5">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-foreground">Foto do Produtor</h2>
            <p className="text-xs text-muted-foreground truncate mt-0.5">{producerName}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted transition-colors flex-shrink-0">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Photo preview */}
          <div className={cn(
            "relative w-full aspect-square rounded-xl overflow-hidden border-2 border-dashed flex items-center justify-center bg-muted/30",
            preview ? "border-primary/30" : "border-border"
          )}>
            {loading ? (
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                <p className="text-xs">Processando...</p>
              </div>
            ) : preview ? (
              <>
                <img src={preview} alt="Foto do produtor" className="w-full h-full object-cover" />
                <button
                  onClick={handleDelete}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-red-600 transition-colors"
                  title="Remover foto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground/50 select-none">
                <Camera className="h-12 w-12" />
                <p className="text-sm font-medium">Nenhuma foto</p>
              </div>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Capture buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => cameraRef.current?.click()}
              className="flex flex-col items-center gap-2 py-3 rounded-xl border border-border bg-muted/30 hover:bg-primary/5 hover:border-primary/40 transition-all"
            >
              <Camera className="h-5 w-5 text-primary" />
              <span className="text-xs font-semibold text-foreground">Tirar Foto</span>
            </button>
            <button
              onClick={() => galleryRef.current?.click()}
              className="flex flex-col items-center gap-2 py-3 rounded-xl border border-border bg-muted/30 hover:bg-primary/5 hover:border-primary/40 transition-all"
            >
              <ImagePlus className="h-5 w-5 text-primary" />
              <span className="text-xs font-semibold text-foreground">Galeria</span>
            </button>
          </div>

          {/* Hidden inputs */}
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
          />
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
          />

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 shadow-sm transition-all"
            >
              <Check className="h-4 w-4" /> Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
