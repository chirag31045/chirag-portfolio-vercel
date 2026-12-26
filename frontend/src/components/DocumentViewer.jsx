import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export function fileUrl(file, action) {
  if (!file) return "";
  return file + (file.includes("?") ? "&" : "?") + action + "=1";
}
export function adminEducationUrl(file) {
  return (
    file?.replace("/api/education-files/", "/api/admin/education-files/") || ""
  );
}

/** Native first-party PDF/image preview, never sends documents to an external viewer. */
export default function DocumentViewer({
  title,
  documents = [],
  onClose,
  privateDocument = false,
}) {
  const [index, setIndex] = useState(0);
  const closeRef = useRef(null);
  const doc = documents[index] || documents[0];
  const url = doc && fileUrl(doc.file, "preview");
  useEffect(() => {
    const active = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const keyboard = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("keydown", keyboard);
      document.body.style.overflow = previousOverflow;
      active?.focus?.();
    };
  }, [onClose]);
  const [privateUrl, setPrivateUrl] = useState(""),
    [previewError, setPreviewError] = useState("");
  // Private preview bytes stay in this modal and its temporary object URL.
  useEffect(() => {
    setPreviewError("");
    setPrivateUrl("");
    if (!privateDocument || !url) return;
    const controller = new AbortController();
    let objectUrl = "";
    fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            "Document unavailable. Check your admin or vault session.",
          );
        const type = response.headers.get("content-type") || "";
        if (!type.startsWith("image/") && !type.includes("application/pdf"))
          throw new Error("Unable to preview this document.");
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setPrivateUrl(objectUrl);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setPreviewError(e.message);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [privateDocument, url]);
  const src = privateDocument ? privateUrl : url;
  return createPortal(
    <div
      className="document-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="document-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="document-header">
          <div>
            <span className="document-kicker">
              {privateDocument ? "PRIVATE DOCUMENT" : "DOCUMENT PREVIEW"}
            </span>
            <h2>{title}</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="document-close"
            aria-label="Close document viewer"
            onClick={onClose}
          >
            <X size={23} />
          </button>
        </header>
        {documents.length > 1 && (
          <div className="document-tabs" aria-label="Available documents">
            {documents.map((d, i) => (
              <button
                type="button"
                key={d.id || d.file + i}
                className={index === i ? "active" : ""}
                onClick={() => setIndex(i)}
              >
                {d.mime?.startsWith("image/") ? (
                  <ImageIcon size={16} />
                ) : (
                  <FileText size={16} />
                )}
                <span>{d.title}</span>
              </button>
            ))}
          </div>
        )}
        {doc ? (
          <>
            <div className="document-toolbar">
              <div className="document-current">
                <strong>{doc.title}</strong>
                <small>
                  {doc.mime?.startsWith("image/") ? "Image" : "PDF document"}
                </small>
              </div>
              <div className="document-toolbar-actions">
                {!privateDocument && (
                  <a
                    className="document-secondary"
                    href={fileUrl(doc.file, "preview")}
                    rel="noreferrer"
                  >
                    <ExternalLink size={16} /> Open
                  </a>
                )}
                <a
                  className="document-download"
                  href={fileUrl(doc.file, "download")}
                  download
                >
                  <Download size={17} /> Download
                </a>
              </div>
            </div>
            <div
              className={
                "document-preview " +
                (doc.mime?.startsWith("image/")
                  ? "document-image"
                  : "document-pdf")
              }
            >
              {previewError ? (
                <p className="document-empty">{previewError}</p>
              ) : !src ? (
                <p className="document-empty">Loading secure preview…</p>
              ) : doc.mime?.startsWith("image/") ? (
                <img
                  src={src}
                  alt={doc.title}
                  onError={() =>
                    setPreviewError(
                      "Image preview could not load. Try the download button.",
                    )
                  }
                />
              ) : (
                <iframe
                  key={src}
                  title={doc.title + " PDF preview"}
                  src={src + "#view=FitH"}
                  referrerPolicy="no-referrer"
                />
              )}
            </div>
            {documents.length > 1 && (
              <footer className="document-pagination">
                <button
                  type="button"
                  className="document-secondary"
                  disabled={index === 0}
                  onClick={() => setIndex((i) => i - 1)}
                >
                  <ChevronLeft size={17} /> Previous
                </button>
                <span>
                  {index + 1} / {documents.length}
                </span>
                <button
                  type="button"
                  className="document-secondary"
                  disabled={index === documents.length - 1}
                  onClick={() => setIndex((i) => i + 1)}
                >
                  Next <ChevronRight size={17} />
                </button>
              </footer>
            )}
            <p className="document-help">
              {privateDocument
                ? "Only a signed-in, authorized admin can retrieve this file."
                : "If the PDF preview is not supported on your device, use Open or Download."}
            </p>
          </>
        ) : (
          <div className="document-empty">
            <FileText size={40} />
            <h3>No documents available</h3>
            <p>Documents will appear here when they are published.</p>
          </div>
        )}
      </section>
    </div>,
    document.body,
  );
}
