import { useState, useEffect } from "react";
import { WifiOff, Wifi } from "lucide-react";
import { cn } from "@/lib/utils";

export default function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showBack, setShowBack] = useState(false);

  useEffect(() => {
    const handleOnline = () => { setIsOnline(true); setShowBack(true); setTimeout(() => setShowBack(false), 3000); };
    const handleOffline = () => { setIsOnline(false); setShowBack(false); };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => { window.removeEventListener("online", handleOnline); window.removeEventListener("offline", handleOffline); };
  }, []);

  if (isOnline && !showBack) return null;

  return (
    <div
      className={cn(
        "fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-5 py-3 rounded-full shadow-xl text-sm font-semibold transition-all",
        isOnline
          ? "bg-green-600 text-white"
          : "bg-gray-900 text-white"
      )}
    >
      {isOnline
        ? <><Wifi className="h-4 w-4" /> Conexao restaurada</>
        : <><WifiOff className="h-4 w-4" /> Sem conexao — usando dados locais</>
      }
    </div>
  );
}
