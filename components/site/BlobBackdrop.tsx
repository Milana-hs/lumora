export default function BlobBackdrop({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute ${className}`} aria-hidden>
      <div className="w-full h-full bg-linear-to-br from-primary/80 to-secondary/70 blur-3xl opacity-70 animate-blob-morph" />
    </div>
  );
}
