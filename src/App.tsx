import { useEffect, useState } from "react";
import UploadPage from "./pages/UploadPage";
import PreviewPage from "./pages/PreviewPage";
import ReviewPage from "./pages/ReviewPage";
import type { ReviewResult } from "./types/ReviewResult";
import type { ReportMetadata } from "./services/pdfReviewClient";
import type { UploadedFile } from "./types/UploadedFile";
import { getReview, pruneExpired } from "./services/reviewHistoryStore";

type Page = "upload" | "preview" | "review";

export default function App() {
  const [page, setPage] = useState<Page>("upload");
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [metadata, setMetadata] = useState<ReportMetadata[] | undefined>(undefined);
  const [correlationId, setCorrelationId] = useState<string | undefined>(undefined);
  const [model, setModel] = useState<string | undefined>(undefined);

  useEffect(() => {
    pruneExpired().catch((e) =>
      console.warn("[history] prune failed:", e),
    );
  }, []);

  const resetToDashboard = () => {
    files.forEach((f) => f.objectUrl && URL.revokeObjectURL(f.objectUrl));
    setFiles([]);
    setResult(null);
    setMetadata(undefined);
    setCorrelationId(undefined);
    setModel(undefined);
    setPage("upload");
  };

  const openStoredReview = async (id: string) => {
    const stored = await getReview(id);
    if (!stored) return;
    // Revoke any object URLs from a previous session before swapping.
    files.forEach((f) => f.objectUrl && URL.revokeObjectURL(f.objectUrl));
    const restored: UploadedFile[] = stored.files.map((f) => {
      const file = new File([f.blob], f.name, { type: f.type });
      return {
        id: f.id,
        file,
        name: f.name,
        size: f.size,
        objectUrl: URL.createObjectURL(f.blob),
      };
    });
    setFiles(restored);
    setResult(stored.result);
    setPage("review");
  };

  return (
    <div className="min-h-screen font-sans antialiased">
      {page === "upload" && (
        <UploadPage
          onPreview={(f) => { setFiles(f); setPage("preview"); }}
          onOpenStoredReview={openStoredReview}
        />
      )}
      {page === "preview" && (
        <PreviewPage
          files={files}
          onBack={() => setPage("upload")}
          onResult={(r, meta, cid, mdl) => { setResult(r); setMetadata(meta); setCorrelationId(cid); setModel(mdl); setPage("review"); }}
        />
      )}
      {page === "review" && result && (
        <ReviewPage
          files={files}
          result={result}
          metadata={metadata}
          correlationId={correlationId}
          model={model}
          onBack={resetToDashboard}
        />
      )}
    </div>
  );
}