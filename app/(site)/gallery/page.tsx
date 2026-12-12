"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon, Upload, X } from "lucide-react";
import type { GallerySubmissionRow } from "@/types/db";
import DomeGallery from "@/components/gallery/DomeGallery";

export default function GalleryPage() {
  const [images, setImages] = useState<GallerySubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitterName, setSubmitterName] = useState("");
  const [altText, setAltText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    fetch("/api/gallery")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setImages(json.data as GallerySubmissionRow[]);
        setLoading(false);
      });
  }, []);

  const handleFileSelect = (selected: File | null) => {
    setFile(selected);
    setPreview(selected ? URL.createObjectURL(selected) : "");
  };

  const submit = async () => {
    if (!file || !altText.trim()) return;
    setUploading(true);
    setFeedback("");

    try {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("alt_text", altText.trim());
      if (submitterName.trim()) fd.append("submitter_name", submitterName.trim());

      const res = await fetch("/api/gallery", { method: "POST", body: fd });
      const result = await res.json();

      if (result.success) {
        setFeedback("Submitted! It will appear here once approved by an admin.");
        setAltText("");
        setSubmitterName("");
        handleFileSelect(null);
      } else {
        setFeedback(result.error ?? "Upload failed");
      }
    } catch {
      setFeedback("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const submissionPanel = showForm && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl">
      <div className="premium-card relative w-full max-w-md p-6">
        <button onClick={() => setShowForm(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-white">
          <X className="h-5 w-5" />
        </button>
        <h2 className="text-xl font-bold text-white mb-2">Submit an Image</h2>
        <p className="text-zinc-400 text-sm mb-4">
          Anyone can submit images. They&apos;ll be reviewed by an admin before appearing in the gallery.
        </p>
        <div className="space-y-4">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
            className="w-full text-white text-sm"
          />
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Preview" className="w-full h-48 object-cover rounded-md border border-zinc-700" />
          )}
          <input
            type="text"
            value={submitterName}
            onChange={(e) => setSubmitterName(e.target.value)}
            placeholder="Your name (optional)"
            className="field-control"
          />
          <input
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Describe your image..."
            className="field-control"
          />
          {feedback && <p className="text-sm text-primary">{feedback}</p>}
          <button
            onClick={submit}
            disabled={uploading || !file || !altText.trim()}
            className="premium-button w-full disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Submit for Review"}
          </button>
        </div>
      </div>
    </div>
  );

  const submitButton = (
    <button
      onClick={() => setShowForm(true)}
      className="premium-button fixed top-20 right-4 z-40"
    >
      <Upload className="h-4 w-4" /> Submit an Image
    </button>
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4" />
          <p>Loading gallery...</p>
        </div>
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center text-white">
        {submissionPanel}
        <div className="text-center px-4">
          <ImageIcon className="h-16 w-16 mx-auto mb-4 text-zinc-700" />
          <h2 className="text-xl font-semibold mb-2">No Images Yet</h2>
          <p className="text-zinc-400 mb-6">Approved images will appear here</p>
          <button
            onClick={() => setShowForm(true)}
            className="premium-button mx-auto"
          >
            <Upload className="h-4 w-4" /> Submit an Image
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full bg-black">
      {submitButton}
      {submissionPanel}
      <DomeGallery
        images={images.map((image) => ({ src: `/api/gallery/image/${image.id}`, alt: image.alt_text }))}
        fit={0.8}
        grayscale={false}
        dragDampening={5}
        autoRotateSpeed={0.05}
      />
      <div className="premium-card fixed bottom-4 left-4 z-30 p-3 text-xs text-white">
        Showing {images.length} image{images.length !== 1 ? "s" : ""} — drag to rotate, click to enlarge
      </div>
    </div>
  );
}
