import { AlertTriangle, Inbox } from "lucide-react";
import Button from "./Button";

export function SplashScreen({ fading = false }) {
  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white px-6 transition-opacity duration-300 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="text-center select-none animate-pulse">
        <h1 className="font-display text-4xl font-black tracking-tight text-[#07152F] sm:text-5xl">
          Challa Brothers
        </h1>
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.32em] text-slate-400 sm:text-xs">
          TOUR &amp; TRAVELS
        </p>
      </div>
    </div>
  );
}

export function LoadingState({ message, label, fullScreen = false }) {
  const subtitle = message || label;
  return (
    <div
      className={`flex flex-col items-center justify-center bg-white px-6 text-center select-none ${
        fullScreen ? "fixed inset-0 z-50" : "min-h-[45vh] py-16"
      }`}
    >
      <div className="animate-pulse">
        <p className="font-display text-3xl font-black tracking-tight text-[#07152F] sm:text-4xl">
          Challa Brothers
        </p>
        <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-slate-400">
          TOUR &amp; TRAVELS
        </p>
      </div>
      {subtitle && (
        <p className="mt-4 text-xs font-medium text-slate-400">{subtitle}</p>
      )}
    </div>
  );
}

export function EmptyState({
  title = "Nothing found",
  description = "Try adjusting your search criteria or filters.",
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-500">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="outline" className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message = "An unexpected error occurred.",
  onRetry,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center">
      <AlertTriangle className="mb-3 h-7 w-7 text-rose-600" />
      <h3 className="text-base font-semibold text-rose-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-rose-700">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" className="mt-4">
          Try Again
        </Button>
      )}
    </div>
  );
}
