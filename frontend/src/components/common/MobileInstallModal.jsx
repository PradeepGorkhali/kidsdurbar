import { Smartphone, CheckCircle2, X, Share, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useStore } from '../../context/StoreContext.jsx';
import { usePWAInstall } from '../../hooks/usePWAInstall.js';

export default function MobileInstallModal() {
  const { installModalOpen, setInstallModalOpen, settings } = useStore();
  const { canPromptPwa, isInstalled, isIOS, installPwa } = usePWAInstall();

  if (!installModalOpen) return null;

  const handleDirectInstall = async () => {
    if (canPromptPwa) {
      const ok = await installPwa();
      if (ok) {
        toast.success('Kids Durbar installed successfully!');
        setInstallModalOpen(false);
      }
    } else {
      toast('Tap your browser menu (⋮ or Share) and select "Add to Home Screen".', { icon: '💡', duration: 5000 });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-900 text-white shadow-md">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Install {settings?.storeName || 'Kids Durbar'}</h2>
              <p className="text-xs text-slate-500">Fast Progressive Web App · v{settings?.apkVersion || '1.0.0'}</p>
            </div>
          </div>
          <button onClick={() => setInstallModalOpen(false)} aria-label="Close modal" className="rounded-lg p-2 text-slate-500 hover:bg-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-900">
            <Sparkles className="h-8 w-8" />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">One-Tap Home Screen Installation</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Enjoy offline shopping, instant push notifications, and full-screen catalog browsing right from your device home screen.
            </p>
          </div>

          {isInstalled ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 flex items-center justify-center gap-2 text-xs text-emerald-900 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              <span>Kids Durbar is already installed on this device!</span>
            </div>
          ) : (
            <button
              onClick={handleDirectInstall}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-900 py-3 px-4 text-sm font-semibold text-white hover:bg-emerald-800 shadow-lg shadow-emerald-900/20 transition-all"
            >
              <Smartphone className="h-4 w-4" />
              <span>Install App Now</span>
            </button>
          )}

          {isIOS && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 flex items-center justify-center gap-2">
              <Share className="h-4 w-4 text-emerald-900 shrink-0" />
              <span>In Safari, tap the Share button and select <strong>Add to Home Screen</strong>.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
